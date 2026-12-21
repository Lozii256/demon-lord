"""이전 목표와 가중치를 유지하고 전직 전투·원정·94편성의 표본을 분리한다."""
import itertools
import json
from pathlib import Path
from zipfile import ZipFile
import sys

import batch2 as b
import score
from score import require, read_jsonl

OLD=b.HERE.parents[2]/'docs/validation/v0.12.25/auto-search'
SEEDS={'check':[33001,33002,33004,33006,33013,33014,33026,33029],
       'holdout':[*range(41001,41008),41024],'fresh':list(range(45001,45009)),
       'new':b.PLAN['newGuardSeeds']}
CONTROL=['current','p13']

def plan_check(root):
    plan=json.loads((root/'plan.json').read_text())
    stage=plan['stage']
    require(stage in ('train','holdout'),'단계 불일치')
    normalize=lambda p:{k:v for k,v in p.items() if k not in ('stage','selected','comparison')}
    require(normalize(plan)==normalize(b.PLAN),'실험 계획 불일치')
    if stage=='holdout':
        require(plan.get('selected') in b.OPTIONS and plan['selected'].startswith('s'),'고정 후보 누락')
    return plan

def guards(root,stage,name,group):
    path=root/stage/name/(group+'.jsonl')
    rows=read_jsonl(path)
    bykey={(r['field'],r['seed'],r['g'],r['phase']):r for r in rows}
    expected=set(itertools.product(('solo','packed','squad17','squad19'),SEEDS[group],
                                   range(4),('pre1','post2','pre2','judge','plague')))
    require(len(rows)==len(expected) and bykey.keys()==expected and
            all(r['name']==name for r in rows),'전투 표본 오류 '+str(path))
    if name in CONTROL and group!='new':
        archive,base=('training','train') if group=='check' else ('reserve',group)
        with ZipFile(OLD/(archive+'.zip')) as z:
            require(path.read_bytes()==z.read(f'{base}/{name}/{group}.jsonl'),'1차 전투와 불일치')
    return bykey

def comparisons(control,trial):
    risk=score.risks(control,trial)
    duels=[k for k in control if k[0] in ('squad17','squad19') and k[3] in ('post2','judge','plague')]
    risk['gained']=[list(k) for k in duels if trial[k]['win']>control[k]['win']]
    risk['plagueReduced']=sum(trial[k]['total']<control[k]['total'] for k in control
                              if k[0]=='packed' and k[3]=='plague')
    return risk

def transitions(control,trial):
    changes={}
    for k in b.TASKS:
        pairs=[(a['win'],z['win']) for a,z in zip(control[k],trial[k],strict=True)]
        changes[k]=[pairs.count((True,False)),pairs.count((False,True))]
    return changes

def compare(root,plan,name,controls,guard_refs):
    stage=plan['stage']
    data=score.campaigns(root,stage,name,plan[stage])
    values,details=score.metrics(data)
    if stage=='train':
        details['fixed']=score.replay(root,name)
        values['share']=details['fixed']['share']
        if name in CONTROL:
            with ZipFile(OLD/'training.zip') as z:
                require(z.read(f'train/{name}/replay.csv')==(root/'train'/name/'replay.csv').read_bytes(),
                        '고정 재전 대조 실패')
    gaps={k:score.distance(x,score.PLAN['targets'][k]) for k,x in values.items()}
    def weight(k):
        key='win' if k in b.POLICIES else k.split('-')[0].rstrip('0123456789')
        return score.PLAN['weights'][key]
    checks={}
    for group,refs in guard_refs.items():
        sample=guards(root,stage,name,group)
        checks[group]=comparisons(refs['current'],sample)
        checks[group]['vsP13']=comparisons(refs['p13'],sample)
    return dict(name=name,params=b.OPTIONS[name],values=values,details=details,gaps=gaps,
                score=sum(d*weight(k) for k,d in gaps.items()),
                changes=transitions(controls['current'],data),vsP13=transitions(controls['p13'],data),
                guards=checks,safe=all(c['safe'] for c in checks.values()))

def main(root,dest):
    plan=plan_check(root)
    stage=plan['stage']
    names=list(b.OPTIONS) if stage=='train' else [*CONTROL,plan['selected'],*plan.get('comparison',[])]
    groups=b.OLD if stage=='train' else ['new']
    controls={n:score.campaigns(root,stage,n,plan[stage]) for n in CONTROL}
    ref={g:{n:guards(root,stage,n,g) for n in CONTROL} for g in groups}
    reports=[compare(root,plan,n,controls,ref) for n in names]
    reports.sort(key=lambda r:(not r['safe'],r['score'],r['name']))
    if stage=='train':
        best=next(r for r in reports if r['name'].startswith('s'))
    else:
        best=next(r for r in reports if r['name']==plan['selected'])
    out=dict(stage=stage,choice=best['name'],eligible=best['safe'],reports=reports)
    dest.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
    for r in reports:
        g=r['guards'].values()
        print(r['name'],round(r['score'],3),r['safe'],'하락',sum(sum(q['drops'].values()) for q in g),
              '승→패',sum(len(q['flipped']) for q in g),'쉬움 단순',r['values']['easy-simple'],
              '비중',round(r['values'].get('share',0),3) if stage=='train' else '제외')
    print(stage,best['name'],best['params'],'전직 검사',best['safe'])
    return out

if __name__=='__main__':
    main(Path(sys.argv[1]),Path(sys.argv[2]))
