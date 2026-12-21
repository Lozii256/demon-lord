"""한 번의 명령으로 탐색, 후보 동결, 별도 검증. 게임·설정·원격 저장소를 변경하지 않는다."""
import argparse
import json
from pathlib import Path
import batch
import score

def run_stage(root, stage, selected=None):
    out=root/stage
    out.mkdir(parents=True,exist_ok=False)
    plan=dict(batch.PLAN, stage=stage)
    plan.pop('selected',None)
    if selected:
        plan['selected']=selected
    (out/'plan.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n')
    for job in batch.jobs(stage,selected):
        batch.execute(job,out,stage,selected)
    return score.main(out,stage,root/(stage+'.json'))

def run(root, archive=None):
    root.mkdir(parents=True,exist_ok=False)
    if archive:
        result=score.main(archive,'train',root/'train.json')
    else:
        result=run_stage(root,'train')
    # 검증 데이터 접근 전 동결. 검증 성적을 보고 재선정하지 않는다.
    selected=result['choice']
    (root/'selected.txt').write_text(selected+'\n')
    checked=run_stage(root,'holdout',selected)
    if not result['eligible'] or not checked['eligible']:
        print('안전성 검사 미충족. 수치 적용 보류.')
    return checked

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path,help='새 출력 폴더')
    parser.add_argument('--train-data',type=Path,help='이미 실행한 탐색 단계의 원자료 폴더')
    args=parser.parse_args()
    run(args.output,args.train_data)
