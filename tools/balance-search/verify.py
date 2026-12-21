"""보관한 원자료의 해시, 첫 후보와 후속 후보 선택, 별도 검증 결과를 재계산한다."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from score import main, read_guards, read_jsonl, require

HERE = Path(__file__).resolve().parent
EVIDENCE = HERE.parents[1]/'docs/validation/v0.12.25/auto-search'

def read(path):
    return json.loads(path.read_text())

def extract(folder, archive, root):
    path = folder/archive
    require(sha256(path.read_bytes()).hexdigest()==read(folder/'sha256.json')[archive],
            archive+' 원자료 해시 불일치')
    with ZipFile(path) as raw:
        paths = raw.namelist()
        require(len(paths)==len(set(paths)) and all((root/p).resolve().is_relative_to(root)
            for p in paths),'압축 파일 경로 오류')
        raw.extractall(root)

def verify(folder):
    with TemporaryDirectory() as tmp:
        for stage, archive in [('train','training.zip'), ('holdout','validation.zip')]:
            root = Path(tmp)/stage
            extract(folder,archive,root)
            if stage=='holdout':
                require(read(root/'plan.json')['selected']==choice,'선정 후보 변경')
            filename = stage+'.json'
            report = main(root,stage,Path(tmp)/filename)
            require(report==read(folder/filename),stage+' 집계 불일치')
            if (root/'results.json').exists():
                require(report==read(root/'results.json'),'자동 집계 불일치')
            if stage=='train':
                choice = report['choice']
                training = report['reports']

        # 17R 실패를 재현한 단일 전투는 사후 진단에만 사용한다.
        focus = read_jsonl(folder/'counterexample.jsonl')
        rows = {r['name']:r for r in focus}
        require(len(rows)==len(focus)==len(training) and set(rows)=={r['name'] for r in training},
                '17R 표본 오류')
        key = ('squad17',41001,1,'judge')
        require(all(tuple(r[k] for k in ('field','seed','g','phase'))==key for r in focus),
                '반례 조건 오류')
        for n in ['current',choice]:
            require(read_guards(root,'holdout',n)[key]==rows[n],'반례 대조 실패')
        survivors = [r['name'] for r in training if r['name'].startswith('p')
                     and r['guard']['safe'] and rows[r['name']]['win']]
        reserve=Path(tmp)/'reserve'
        extract(folder,'reserve.zip',reserve)
        plan=read(reserve/'plan.json')
        require(plan['selected']==survivors[0] and
                set(plan['recheck']['others'])==set(survivors[1:]),'후속 후보 불일치')
        require(read_guards(root,'holdout','current')==read_guards(reserve,'holdout','current'),
                '현행 재실행 불일치')
        for n in survivors:
            require(read_guards(reserve,'holdout',n)[key]==rows[n],'후속 전투 불일치')
        subprocess.run([sys.executable,'-B',HERE/'cluster.py','verify',reserve],check=True)
        require(read(reserve/'results.json')==read(folder/'reserve.json') and
                read(reserve/'guards.json')==read(folder/'guards.json'),'후속 검증 집계 불일치')
        checks=read(reserve/'guards.json')
        passed=[n for n in survivors if all(checks[step][n]['safe'] for step in ('holdout','fresh'))]
        print('두 묶음의 전투 검사 모두 통과',passed)
        print('후속 원정 시험 후보',survivors[0], '전투 종합',survivors[0] in passed)
        print('원자료 해시, 후보 고정, 저장된 집계 일치. 게임 적용 여부는 별도 판단.')

if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',nargs='?',type=Path,default=EVIDENCE)
    verify(parser.parse_args().folder)
