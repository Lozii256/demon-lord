"""실험 조각 생성 및 실행. CLI 인수 없이 호출하면 현재 계획의 작업 목록을 반환한다."""
import csv, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
PLAN = json.loads((HERE/'plan.json').read_text())
STAGE = PLAN['stage']
CONFIG = PLAN[STAGE]
OPTIONS = json.loads(subprocess.check_output(['node', HERE/'run.mjs', 'list']))
POLICIES = [m+'-'+p for m in ('easy','normal') for p in ('simple','regular','expert')]
BUILDS = (['six'+str(o) for o in range(5)] +
          [f'four{a}{b}' for a in range(5) for b in range(a+1,5)] +
          ['mix'+str(o) for o in range(5)])

def validate():
    assert STAGE in ('train','holdout')
    ranges=[]
    for step in ('train','holdout'):
        cfg=PLAN[step]
        assert all(type(cfg[k])==int and cfg[k]>0 for k in ['first','policy','composition'])
        ranges.append(range(cfg['first'],cfg['first']+max(cfg['policy'],cfg['composition'])))
    assert not set(ranges[0]).intersection(ranges[1])
    assert len({tuple(p.values()) for p in OPTIONS.values()})==len(OPTIONS)
    if STAGE=='holdout':
        assert PLAN['selected'] in OPTIONS and PLAN['selected'].startswith('p')

def jobs():
    validate()
    if STAGE=='train':
        return {name:(name,POLICIES+BUILDS+['check','replay']) for name in OPTIONS}
    return {name+'-'+task:(name,[task]) for name in ('current',PLAN['selected'])
            for task in POLICIES+BUILDS+['holdout']}

def execute(job, out):
    name,tasks=jobs()[job]
    folder=Path(out)/STAGE/name
    folder.mkdir(parents=True,exist_ok=True)
    def perform(task):
        command=['node',HERE/'run.mjs',name,task]
        if task in ('check','holdout'):
            size=640
        elif task=='replay':
            size=95
        else:
            size=CONFIG['policy' if task in POLICIES else 'composition']
            command.extend([str(CONFIG['first']),str(CONFIG['first']+size-1)])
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
