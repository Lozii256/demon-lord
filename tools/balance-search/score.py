"""점수 계산은 원정과 독립적으로 다시 실행할 수 있다. 출력 수치는 반올림 전 값을 사용한다."""
import csv
import json
import statistics
import sys
from pathlib import Path

from batch import OPTIONS, POLICIES, BUILDS, PLAN

def require(ok, reason):
    if not ok:
        raise ValueError(reason)

def read_jsonl(file):
    return [json.loads(line) for line in file.read_text(encoding='utf8').splitlines()]

def pct(rows, success):
    require(len(rows)>0, '분모 0인 표본')
    return 100*sum(bool(success(r)) for r in rows)/len(rows)

def distance(value, bounds):
    low, high = bounds
    return max(low-value, value-high, 0)

def check_plan(root,stage):
    saved=json.loads((root/'plan.json').read_text())
    require(saved['stage']==stage, '시험 단계 불일치')
    require(all(saved[k]==PLAN[k] for k in ('basic','skill','proc','plaguePoison','train','holdout','targets','weights')),
            '실행 당시와 다른 계획')
    if stage=='holdout':
        require(saved['selected'] in OPTIONS and saved['selected'].startswith('p'), '검증 후보 오류')
    return saved

def campaigns(root,stage,name,settings=None):
    if settings is None:
        settings=PLAN[stage]
    data={}
    for task in POLICIES+BUILDS:
        rows=read_jsonl(root/stage/name/(task+'.jsonl'))
        size=settings['policy' if task in POLICIES else 'composition']
        require(sorted(r['seed'] for r in rows)==list(range(settings['first'],settings['first']+size)),task+' 시드 오류')
        for r in rows:
            mode,policy=task.split('-') if task in POLICIES else ('normal','expert')
            require((r['name'],r['mode'],r['policy'],r['task'])==(name,mode,policy,task),'정책 불일치')
            last=30 if mode=='easy' else 60
            require(0<r['r']<=last and r['win']==(r['r']==last and last not in r['losses']), '승패 불일치')
            require(r['losses']==r['heartLosses'] and (r['win'] or r['r'] in r['losses']),'생명 차감 또는 종료 오류')
            if task in BUILDS:
                require([wave[0] for wave in r['boss']]==list(range(20,r['r']+1,20)),'보스 기록 오류')
        data[task]=sorted(rows,key=lambda r:r['seed'])
    return data

def metrics(data):
    values={k:pct(data[k],lambda r:r['win']) for k in POLICIES}
    for policy in ('simple','regular'):
        values['round-'+policy]=statistics.median(r['r'] for r in data['normal-'+policy])
    fixed=[r for k in BUILDS for r in data[k]]
    aux={'composition-wins':sum(r['win'] for r in fixed),'composition-count':len(fixed),
         'byGroup':{k:[sum(r['win'] for r in data[k]),len(data[k])] for k in POLICIES+BUILDS}}
    for n in (20,40,60):
        reached=[r for r in fixed if r['r']>=n]
        key='boss'+str(n)
        aux[key]=[sum(n in r['losses'] for r in reached),len(reached)]
        if n!=60:
            values[key]=pct(reached,lambda r:n in r['losses'])
    wins=[r for r in data['easy-simple'] if r['win']]
    aux['simpleClear']={'count':len(wins),'maxLostOne':sum(len(r['heartLosses'])<=1 for r in wins),
                        'noReversal':sum(not r['reversals'] for r in wins)}
    aux['simpleClear']['meanReversalsAll']=statistics.mean(len(r['reversals']) for r in data['easy-simple'])
    aux['simpleClear']['meanReversalsWins']=statistics.mean(len(r['reversals']) for r in wins) if wins else None
    return values,aux

def read_guards(root,stage,name):
    task='check' if stage=='train' else stage
    rows=read_jsonl(root/stage/name/(task+'.jsonl'))
    by_key={(r['field'],r['seed'],r['g'],r['phase']):r for r in rows}
    require(len(rows)==len(by_key)==640 and all(r['name']==name for r in rows),'전투 표본 오류')
    seeds={r['seed'] for r in rows}
    expected={33001,33002,33004,33006,33013,33014,33026,33029} if stage=='train' else {*range(41001,41008),41024}
    if stage=='fresh':
        expected=set(range(45001,45009))
    require(seeds==expected,'전투 시드 오류')
    if stage=='train' and name in ('current','C'):
        archive=Path(__file__).resolve().parents[2]/'docs/validation/v0.12.25/priest-review/combat'
        with (archive/('live.csv' if name=='current' else 'C.csv')).open() as f:
            old=list(csv.DictReader(f))
        require(len(old)==len(rows) and all(str(r[k])==prev[k] for r,prev in zip(rows,old)
                for k in r if k!='name'),'기존 전투 기록과 불일치')
    require(set(by_key)=={(f,s,g,p) for f in ('solo','packed','squad17','squad19') for s in seeds
            for g in range(4) for p in ('pre1','post2','pre2','judge','plague')},'전투 누락')
    return by_key

def risks(ref, trial):
    require(ref.keys()==trial.keys(),'대응 전투 누락')
    drops={}
    for key,r in trial.items():
        require(all(ref[key][k]==r[k] for k in ('abs','job','el','mark','rune')),'고정 편성 불일치')
        if key[-1]=='pre1':
            require(all(r[k]==ref[key][k] for k in r if k!='name'),'미전직 유닛 변경')
    for field in ('solo','packed'):
        for before, after in [('pre1','post2'),('pre2','judge'),('pre2','plague')]:
            drops[field+'-'+after]=sum(r['first']<trial[f,s,g,before]['first'] or r['total']<trial[f,s,g,before]['total']
                for (f,s,g,p),r in trial.items() if f==field and p==after)
    totals=lambda records:sum(r['total'] for (f,s,g,p),r in records.items() if f=='packed' and p=='plague')
    before,after=totals(ref),totals(trial)
    losses=[list(k) for k in trial if k[0] in ('squad17','squad19') and k[3] in ('post2','judge','plague')
            and trial[k]['win']<ref[k]['win']]
    return {'drops':drops,'flipped':losses,'plague':[before,after],
            'safe':not any(drops.values()) and not losses and after>=before}

def replay(root,name):
    with (root/'train'/name/'replay.csv').open() as stream:
        rows=list(csv.DictReader(stream))
    validation=Path(__file__).resolve().parents[2]/'docs/validation/v0.12.25'
    paths=json.loads((validation/'priority-1/paths.json').read_text())
    require(len(rows)==94 and [int(r['seed']) for r in rows]==[p[0] for p in paths],'고정 94편성 오류')
    sums={k:sum(int(r[k]) for r in rows) for k in ('priest','team','win','priest_hand_credit','team_hand_damage')}
    sums['share']=100*sums['priest']/sums['team']
    sums['noHandShare']=100*(sums['priest']-sums['priest_hand_credit'])/(sums['team']-sums['team_hand_damage'])
    return sums

def evaluate(root,stage,name,ref,base):
    data=campaigns(root,stage,name)
    values,aux=metrics(data)
    transitions={}
    for task in data:
        pairs=[(a['win'],b['win']) for a,b in zip(base[task],data[task])]
        transitions[task]=[pairs.count((True,False)),pairs.count((False,True))]
    if stage=='train':
        aux['fixed']=replay(root,name)
        values['share']=aux['fixed']['share']
    gap={k:distance(v,PLAN['targets'][k]) for k,v in values.items()}
    def weight(k):
        group='win' if k in POLICIES else k.split('-')[0].rstrip('0123456789')
        return PLAN['weights'][group]
    score=sum(weight(k)*v for k,v in gap.items())
    return dict(name=name,params=OPTIONS[name],score=score,gaps=gap,values=values,details=aux,changes=transitions,
                guard=risks(ref,read_guards(root,stage,name)))

def select(reports):
    choices=[r for r in reports if r['name'].startswith('p')]
    require(bool(choices),'비교 후보가 없음')
    return min(choices,key=lambda r:(not r['guard']['safe'],r['score'],r['name']))

def main(source,stage,dest):
    saved=check_plan(source,stage)
    ref=read_guards(source,stage,'current')
    base=campaigns(source,stage,'current')
    names=list(OPTIONS) if stage=='train' else ['current',saved['selected']]
    reports=[evaluate(source,stage,n,ref,base) for n in names]
    best=select(reports)
    if stage=='train':
        reports.sort(key=lambda r:(not r['guard']['safe'],r['score'],r['name']))
    output={'stage':stage,'choice':best['name'],'eligible':best['guard']['safe'],'reports':reports}
    dest.parent.mkdir(exist_ok=True,parents=True)
    dest.write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n')
    for r in reports:
        g=r['guard']
        print(r['name'], 'score',round(r['score'],3),'safe',g['safe'],'drops',sum(g['drops'].values()),
              'flips',len(g['flipped']),'plague',g['plague'][1],*[round(v,2) for v in r['values'].values()])
    print('선정' if stage=='train' else '검증', best['name'],best['params'],best['guard']['safe'])
    return output

if __name__=='__main__':
    main(Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3]))
