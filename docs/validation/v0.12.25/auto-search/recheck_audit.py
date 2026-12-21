"""후속 17R 검증 독립 검산. python3 -B recheck_audit.py [압축해제 경로] [이전 증거 경로].
시뮬레이션이나 개발 집계기를 실행하지 않는다. --preflight는 이미 관찰한 반례와 최초 선정 근거만 대조한다.
"""
from pathlib import Path
import itertools as it, statistics as stat, sys, json, math
from fractions import Fraction as F
from collections import Counter
from zipfile import ZipFile
if not __debug__:
    raise RuntimeError("검산에는 -O 없이 실행")
here=Path(__file__).resolve().parent
src=Path(sys.argv[1]) if len(sys.argv)>1 else here/'reserve'
prev=Path(sys.argv[2]) if len(sys.argv)>2 else here
def load_rows(file): return [json.loads(line) for line in file.read_bytes().splitlines()]
def kf(x):return x['field'],x['seed'],x['g'],x['phase']
prior=json.loads((prev/'train.json').read_bytes())
focus=prev/'counterexample.jsonl'
if not focus.exists():focus=prev/'focus.jsonl'
observed=load_rows(focus)
focuskey=('squad17',41001,1,'judge')
assert len(observed)==18 and all(kf(x)==focuskey for x in observed)
obs={x['name']:x for x in observed}
assert len(obs)==18 and set(obs)=={r['name'] for r in prior['reports']}
with ZipFile(prev/'validation.zip') as z:
    archived={n:[json.loads(s) for s in z.read('holdout/'+n+'/holdout.jsonl').splitlines()] for n in ['current','p09']}
    primary=json.loads(z.read('plan.json'))
    formal=json.loads(z.read('results.json'))
    assert formal['choice']=='p09' and not formal['eligible']
    assert formal==json.loads((prev/'holdout.json').read_bytes())
    for n,v in archived.items():
        assert [x for x in v if kf(x)==focuskey]==[obs[n]]
assert obs['current']['win']==1 and obs['p09']['win']==0
passed=[r for r in prior['reports'] if r['name'].startswith('p') and r['guard']['safe']]
assert len(passed)==12
retained=sorted((r['score'],r['name']) for r in passed if obs[r['name']]['win'])
selected=retained[0][1]
remaining=[f'p{i}' for i in range(11,17)]
assert selected=='p13' and sorted(n for s,n in retained)==remaining
print('기존 반례를 통과한 탐색 안전 후보',retained,'사전 고정',selected)
if str(src)=='--preflight':sys.exit(0)
plan=json.loads((src/'plan.json').read_bytes())
expected={**primary,'selected':selected,'holdout':dict(first=44001,policy=100,composition=100),
          'recheck':dict(selected=selected,first=44001,others=[n for n in remaining if n!=selected])}
assert plan==expected
stage='holdout'
out=json.loads((src/'results.json').read_bytes())
checks=json.loads((src/'guards.json').read_bytes())
assert out['stage']==stage and out['choice']==selected
assert set(checks)=={'holdout','fresh'}
names=['current',selected]
fighters=['current']+remaining
assert all(set(v)==set(remaining) for v in checks.values())
reports={r['name']:r for r in out['reports']}
assert list(reports)==names and len(out['reports'])==2
policies=['-'.join(k) for k in it.product(['easy','normal'], ['simple','regular','expert'])]
comps=['six'+c for c in '01234']+['mix'+c for c in '01234']+['four'+a+b for a,b in it.combinations('01234',2)]
targets=dict(zip(policies,[(60,70),(80,90),(95,100),(0,5),(10,20),(35,50)]))
targets.update({'round-simple':(18,25),'round-regular':(35,45),'boss20':(35,45),'boss40':(35,45),'share':(20.3,20.3)})
assert plan['targets']=={k:list(v) for k,v in targets.items()}
assert plan['weights']=={'win':1,'round':1,'boss':1,'share':4}
assert (plan['basic'],plan['skill'],plan['proc'],plan['plaguePoison'])==([.56,.64,.74,.86],[.2,.34],[.48,.62],.34)

seed0,nbot,ncomp=44001,100,100
files={'plan.json','results.json','guards.json'}|{f'holdout/{n}/{k}.jsonl' for n in names for k in policies+comps}
files|={f'{s}/{n}/{s}.jsonl' for s in ['holdout','fresh'] for n in fighters}
assert len(files)==69 and {p.relative_to(src).as_posix() for p in src.rglob('*') if p.is_file()}==files
if src.with_suffix('.zip').exists():
    with ZipFile(src.with_suffix('.zip')) as z:
        listed=[n for n in z.namelist() if not n.endswith('/')]
        assert len(listed)==len(files) and set(listed)==files
        assert all(z.read(n)==(src/n).read_bytes() for n in files)
        print('압축 원본 일치',len(files))
all_runs={}; metric={}
grid={'current':(.34,)*4, 'C':(.56,.2,.2,.2)}
grid.update({f'p{i:02}':x+(.34,) for i,x in enumerate(it.product([.56,.64,.74,.86],[.2,.34],[.48,.62]),1)})
def same(a,b): assert math.isclose(a,b,abs_tol=1e-11,rel_tol=1e-12),(a,b)
def perc(k,n):return F(100*k,n)
def stats(runs,omit=None):
    def kept(k):return [r for s,r in runs[k].items() if s!=omit]
    v={k:perc(sum(r['win'] for r in kept(k)),len(kept(k))) for k in policies}
    for policy in ['simple','regular']:
        v['round-'+policy]=F(stat.median(r['r'] for r in kept('normal-'+policy)))
    detail={}
    for n in [20,40,60]:
        key='boss'+str(n)
        fought=[r for k in comps for r in kept(k) if n<=r['r']]
        detail[key]=[sum(n in r['heartLosses'] for r in fought),len(fought)]
        if n!=60:v[key]=perc(*detail[key])
    return v,detail
def gaps(values):
    return {k:abs(v-max(F(str(targets[k][0])), min(v,F(str(targets[k][1]))))) for k,v in values.items()}
def score(v,w=4):return sum(d*(w if k=='share' else 1) for k,d in gaps(v).items())
for name in names:
    folder=src/stage/name
    rep=reports[name]
    assert tuple(rep['params'][k] for k in ['basic','skill','proc','plaguePoison'])==grid[name]
    runs=all_runs[name]={}
    aux=rep['details']
    for k in policies+comps:
        group=load_rows(folder/(k+'.jsonl'))
        idx=runs[k]={r['seed']:r for r in group}
        n=nbot if k in policies else ncomp
        assert len(group)==n and sorted(idx)==list(range(seed0,seed0+n))
        mode,policy=k.split('-') if k in policies else ('normal','expert')
        last=60 if mode=='normal' else 30
        for r in group:
            assert (r['name'],r['task'],r['mode'],r['policy'])==(name,k,mode,policy)
            assert 1<=r['r']<=last and r['win'] is (r['r']==last and last not in r['losses'])
            assert r['losses']==r['heartLosses']==sorted(set(r['losses']))
            assert all(1<=n<=r['r'] for n in r['losses'])
            assert r['win'] or r['r'] in r['losses']
            assert set(r['reversals'])<=set(a[0] for a in r['handActions'])-set(r['losses'])
            if k in comps:
                assert [b[0] for b in r['boss']]==list(range(20,r['r']+1,20))
                assert all(0<=b[1]<=b[2] and 0<=b[3]<=b[2] for b in r['boss'])
                if k.startswith('six'):assert sorted(r['goal'])==list('00026') and r['goal'][int(k[-1])]=='6'
                if k.startswith('four'):assert r['goal']==''.join('4' if i in k else '0' for i in '01234')
                if k.startswith('mix'):assert r['goal']==''.join('0' if i in k else '2' for i in '01234')
        assert aux['byGroup'][k]==[sum(r['win'] for r in group),n]
        W=lambda condition: {s for s,r in all_runs[condition][k].items() if r['win']}
        assert rep['changes'][k]==[len(W('current')-W(name)),len(W(name)-W('current'))]
    assert aux['composition-wins']==sum(r['win'] for c in comps for r in runs[c].values())
    assert aux['composition-count']==len(comps)*ncomp
    simple=list(runs['easy-simple'].values());wins=[r for r in simple if r['win']]
    assert aux['simpleClear']=={'count':len(wins),'maxLostOne':sum(len(r['losses'])<2 for r in wins),'noReversal':sum(r['reversals']==[] for r in wins),'meanReversalsAll':sum(len(r['reversals']) for r in simple)/nbot,'meanReversalsWins':sum(len(r['reversals']) for r in wins)/len(wins) if wins else None}
    v,b=stats(runs)
    for k in b: assert aux[k]==b[k]
    metric[name]=v
    assert set(v)==set(rep['values'])==set(rep['gaps'])
    for k in v:
        same(v[k],rep['values'][k]); same(gaps(v)[k],rep['gaps'][k])
    same(score(v),rep['score'])

    print(name,'후속 거리',float(score(v)),'편성 승리',aux['composition-wins'],'20R',b['boss20'],'40R',b['boss40'])
    print('쉬움 단순 20·30R',[(n,sum(n in r['losses'] for r in simple),sum(r['r']>=n for r in simple)) for n in [20,30]])
    print('쉬움 단순 탈락 라운드',Counter(r['r'] for r in simple if not r['win']))
print('원정 전환',reports[selected]['changes'])
for name in ['current',selected]:
    print(name,'정책·보스 지표',{k:round(float(v),4) for k,v in metric[name].items()})
    print(name,'손',reports[name]['details']['simpleClear'])
    for c in ['six2','four24','mix2']:
        print(c,reports[name]['details']['byGroup'][c])
    print('목표 일치',sum(''.join(map(str,r['composition']))==r['goal'] for k in comps for r in all_runs[name][k].values()))

for k in policies+comps:
    regressed=[s for s,r in all_runs['current'][k].items() if r['win'] and not all_runs[selected][k][s]['win']]
    if regressed:print('원정 승→패',k,regressed)
phases={'pre1':0,'post2':1,'pre2':1,'judge':3,'plague':4}
risk={}
for split,seeds in [('holdout',[41001,41002,41003,41004,41005,41006,41007,41024]),('fresh',list(range(45001,45009)))]:
    guards={}
    encounters=set(it.product(['solo','packed','squad17','squad19'],seeds,range(4),phases))
    for name in fighters:
        fights=load_rows(src/split/name/(split+'.jsonl'))
        if split=='holdout':
            if name=='current':assert fights==archived[name]
            assert [x for x in fights if kf(x)==focuskey]==[obs[name]]
        G=guards[name]={kf(x):x for x in fights}
        ref=guards['current']
        assert len(fights)==640 and set(G)==encounters
        for k,x in G.items():
            assert x['name']==name and phases[k[-1]]==x['job'] and x['win'] in (0,1)
            assert all(ref[k][t]==x[t] for t in ['mark','el','rune','abs','job'])
            if k[-1]=='pre1':assert {**x,'name':'current'}==ref[k]
        losses=set()
        down=Counter()
        for key,x in G.items():
            field,seed,grade,phase=key
            if phase in ('pre1','pre2'): continue
            if field.startswith('squad'):
                if ref[key]['win'] and not x['win']:losses.add(key)
            else:
                prev=G[field,seed,grade,'pre1' if phase=='post2' else 'pre2']
                down[field+'-'+phase]+=int(min(x[m]-prev[m] for m in ['first','total'])<0)
        pack=lambda which: sum(guards[which]['packed',s,g,'plague']['total'] for s,g in it.product(seeds,range(4)))
        safe = not losses and sum(down.values())==0 and pack(name)>=pack('current')

        risk[split,name]=safe
        gain=sum(x['win']>ref[k]['win'] for k,x in G.items() if k[0].startswith('squad') and k[-1] in ['post2','judge','plague'])
        declines=sum(x['total']<ref[k]['total'] for k,x in G.items() if k[0]=='packed' and k[-1]=='plague')
        print(split,name,'통과',safe,'승급 하락',sum(down.values()),'역병형 5표적 합',pack(name),'개별 하락',declines,'패→승',gain,'승→패',sorted(losses))
        if name in names:
            for field in ['squad17','squad19']:
                print(field,name,{p:sum(G[field,s,g,p]['win'] for s,g in it.product(seeds,range(4))) for p in ['post2','judge','plague']})
        if name=='current':
            if split=='fresh':continue
            guard=reports[name]['guard']
        else:
            guard=checks[split][name]
            if name==selected and split=='holdout':assert guard==reports[name]['guard']
        assert guard['safe']==safe and guard['drops']==dict(down)
        assert len(guard['flipped'])==len(losses) and set(map(tuple,guard['flipped']))==losses
        assert guard['plague']==[pack('current'),pack(name)]

assert out['eligible']==risk['holdout',selected]
print('두 전투 묶음 모두 통과한 후보',[n for n in remaining if all(risk[block,n] for block in checks)])
print('p13 별도 45001~45008 검사 결과',risk['fresh',selected])
print('독립 검산 완료. 새 원정 5,200판, 전투 8,960건. 기존 시드 4,480건과 신규 시드 4,480건을 구분.')
