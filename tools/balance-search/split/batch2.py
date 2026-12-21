"""2차 실험. 각 작업이 이름이 겹치지 않는 파일에만 기록한다."""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from batch import POLICIES, BUILDS

PLAN=json.loads((HERE/'plan.json').read_text())
OPTIONS=json.loads(subprocess.check_output(['node',HERE/'run.mjs','list']))
OLD=['check','holdout','fresh']
TASKS=POLICIES+BUILDS

def jobs():
    stage=PLAN['stage']
    groups=[]
    for k in ('train','holdout'):
        p=PLAN[k]
        groups.append(set(range(p['first'],p['first']+max(p['policy'],p['composition']))))
    groups.append(set(PLAN['newGuardSeeds']))
    assert len(groups[2])==len(PLAN['newGuardSeeds']) and min(groups[2])>max(groups[1])
    assert len(set.union(*groups))==sum(map(len,groups))
    if stage=='train':
        return {n+'-'+key:(n,tasks) for n in OPTIONS for key,tasks in
                [('screen',OLD+['replay']),('runs',TASKS)]}
    choice=PLAN['selected']
    assert stage=='holdout' and choice in OPTIONS and choice.startswith('s')
    names=['current','p13',choice,*PLAN.get('comparison',[])]
    assert len(set(names))==len(names) and all(n in OPTIONS for n in names)
    return {n+'-'+k:(n,[k]) for n in names for k in TASKS+['trace','new']}

def execute(job,root):
    name,tasks=jobs()[job]
    run_tasks(root,PLAN['stage'],name,tasks)

def run_tasks(root,stage,name,tasks):
    dest=root/stage/name
    dest.mkdir(exist_ok=True,parents=True)
    def run(task):
        cmd=['node',HERE/'run.mjs',name,task]
        if task in OLD+['replay','new']:
            size={'replay':95,'new':80*len(PLAN['newGuardSeeds'])}.get(task,640)
            data=subprocess.check_output(cmd)
        else:
            cfg=PLAN[stage]
            size=cfg['composition' if task in BUILDS else 'policy']
            parts=3 if stage=='holdout' else 1
            starts=[cfg['first']+size*i//parts for i in range(parts+1)]
            chunks=[(a,b-1) for a,b in zip(starts,starts[1:]) if b>a]
            with ThreadPoolExecutor(max_workers=parts) as pool:
                data=b''.join(pool.map(lambda ab:subprocess.check_output([*cmd,*map(str,ab)]),chunks))
        assert len(data.splitlines())==size,(task,size)
        (dest/(task+('.csv' if task=='replay' else '.jsonl'))).write_bytes(data)
        print(name,task,size,flush=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(run,tasks))

if __name__=='__main__':
    if len(sys.argv)==1:
        print(json.dumps({'job':list(jobs())},separators=(',',':')))
    else:
        execute(sys.argv[1],Path(sys.argv[2]))
