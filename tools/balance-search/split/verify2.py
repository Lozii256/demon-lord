"""보관한 세부 결과를 새 임시 폴더에서 재집계하고 후보 고정 순서를 확인한다."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from hashlib import sha256
import sys
import score2
import diagnose
from score import require

EVIDENCE=Path(__file__).resolve().parents[3]/'docs/validation/v0.12.25/split-search'

def read(p):
    return json.loads(p.read_text())

def unpack(folder,root,filename):
    file=folder/(filename+'.zip')
    require(sha256(file.read_bytes()).hexdigest()==read(folder/'sha256.json')[file.name],file.name+' 무결성 오류')
    dest=root/filename
    with ZipFile(file) as archive:
        paths=archive.namelist()
        require(len(set(paths))==len(paths) and all((dest/n).resolve().is_relative_to(dest)
                for n in paths),'압축 원본 구성 오류')
        archive.extractall(dest)
    return dest

def verify(folder):
    with TemporaryDirectory() as tmp:
        root=Path(tmp)
        train=unpack(folder,root,'training')
        t=score2.main(train,root/'train.json')
        require(t==read(folder/'train.json'),'탐색 집계 불일치')
        test=unpack(folder,root,'validation')
        require(t['choice']==read(test/'plan.json')['selected'],'검증 후보 변경')
        others=[r['name'] for r in t['reports'] if r['safe'] and
                r['name'].startswith('s') and r['name']!=t['choice']]
        require(others==read(test/'plan.json')['comparison'],'추가 대조 후보 변경')
        h=score2.main(test,root/'holdout.json')
        require(h==read(folder/'holdout.json'),'독립 검증 집계 불일치')
        e=diagnose.main(test,root/'easy.json')
        require(e==read(folder/'easy.json'),'최종전 분석 불일치')
        print('2차 탐색·검증·쉬움 원자료 일치. 두 단계 전직 검사 동시 통과',t['eligible'] and h['eligible'])

if __name__=='__main__':
    verify(Path(sys.argv[1]) if len(sys.argv)>1 else EVIDENCE)
