"""실험 조각 생성 및 실행. CLI 인수 없이 호출하면 현재 계획의 작업 목록을 반환한다."""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
PLAN = json.loads((HERE/'plan.json').read_text())
OPTIONS = json.loads(subprocess.check_output(['node', HERE/'run.mjs', 'list']))
POLICIES = [m+'-'+p for m in ('easy','normal') for p in ('simple','regular','expert')]
BUILDS = (['six'+str(o) for o in range(5)] +
          [f'four{a}{b}' for a in range(5) for b in range(a+1,5)] +
          ['mix'+str(o) for o in range(5)])

def validate(stage,selected=None):
    if stage not in ('train','holdout'):
        raise ValueError('시험 단계 오류')
    ranges=[]
    for step in ('train','holdout'):
        cfg=PLAN[step]
        assert all(type(cfg[k])==int and cfg[k]>0 for k in ['first','policy','composition'])
        ranges.append(range(cfg['first'],cfg['first']+max(cfg['policy'],cfg['composition'])))
    assert not set(ranges[0]).intersection(ranges[1])
    assert len({tuple(p.values()) for p in OPTIONS.values()})==len(OPTIONS)
    if stage=='holdout' and (selected not in OPTIONS or not selected.startswith('p')):
        raise ValueError('탐색으로 선정한 후보가 필요합니다')

def jobs(stage=None,selected=None):
    stage=stage or PLAN['stage']
    selected=selected or PLAN.get('selected')
    validate(stage,selected)
    if stage=='train':
        return {name:(name,POLICIES+BUILDS+['check','replay']) for name in OPTIONS}
    return {name+'-'+task:(name,[task]) for name in ('current',selected)
            for task in POLICIES+BUILDS+['holdout']}

def execute(job, out, stage=None, selected=None):
    stage=stage or PLAN['stage']
    config=PLAN[stage]
    name,tasks=jobs(stage,selected)[job]
    folder=Path(out)/stage/name
    folder.mkdir(parents=True,exist_ok=True)
    def perform(task):
        command=['node',HERE/'run.mjs',name,task]
        if task in ('check','holdout'):
            size=640
        elif task=='replay':
            size=95
        else:
            size=config['policy' if task in POLICIES else 'composition']
            first=config['first']
            groups=3 if stage=='holdout' else 1
            bins=[(first+i*size//groups,first+(i+1)*size//groups-1) for i in range(groups)]
            with ThreadPoolExecutor(max_workers=groups) as runners:
                content=b''.join(runners.map(lambda pair: subprocess.check_output(
                    [*command,str(pair[0]),str(pair[1])]), [pair for pair in bins if pair[0]<=pair[1]]))
        if task in ('check','holdout','replay'):
            content=subprocess.check_output(command)
        assert len(content.splitlines())==size, (name, task, len(content.splitlines()))
        file=folder/(task+('.csv' if task=='replay' else '.jsonl'))
        file.write_bytes(content)
        print(file,size,flush=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(perform, tasks))

if __name__=='__main__':
    if len(sys.argv)==1:
        print(json.dumps({'job':list(jobs())},separators=(',',':')))
    else:
        execute(sys.argv[1],sys.argv[2])
