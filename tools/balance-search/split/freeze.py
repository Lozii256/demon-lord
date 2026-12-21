"""현재 탐색을 재집계하고 별도 폴더에 검증용 계획을 생성한다. 자동 커밋이나 배포는 하지 않는다."""
import json
from pathlib import Path
import sys
import score2
from score import require

def freeze(source,dest):
    plan=score2.plan_check(source)
    require(plan['stage']=='train','탐색 원자료가 필요합니다')
    dest.mkdir(parents=True,exist_ok=False)
    report=score2.main(source,dest/'train.json')
    others=[r['name'] for r in report['reports'] if r['safe'] and
            r['name'].startswith('s') and r['name']!=report['choice']]
    plan.update(stage='holdout',selected=report['choice'],comparison=others)
    (dest/'plan.json').write_text(json.dumps(plan,indent=2)+'\n')
    if not report['eligible']:
        print('안전 조건을 충족한 후보가 없음. 후속 검증은 진단 전용.')

if __name__=='__main__':
    freeze(Path(sys.argv[1]),Path(sys.argv[2]))
