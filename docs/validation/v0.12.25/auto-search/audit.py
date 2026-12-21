"""읽기 전용 교차 검산. python3 -B audit.py [원자료폴더] [집계JSON]. 시뮬레이터와 집계 도구는 불러오지 않는다."""
from pathlib import Path
import itertools as it, statistics as stat, sys, csv, json, math
from fractions import Fraction as F
from collections import Counter
from zipfile import ZipFile
if not __debug__:
    raise RuntimeError("검산에는 -O 없이 실행")
here = Path(__file__).resolve().parent
repo = here.parents[3]
src = Path(sys.argv[1]) if len(sys.argv)>1 else here/'training'
plan = json.loads((src/'plan.json').read_bytes())
stage=plan['stage']
train=stage=='train'
assert stage in ('train','holdout')
out = json.loads((Path(sys.argv[2]) if len(sys.argv)>2 else here/(stage+'.json')).read_bytes())
assert out['stage']==stage
if src.with_suffix('.zip').is_file():
    with ZipFile(src.with_suffix('.zip')) as zipfile:
        files=[n for n in zipfile.namelist() if not n.endswith('/')]
        assert len(files)==len(set(files))
        assert all((src/n).read_bytes()==zipfile.read(n) for n in files)
        print('압축 원본 대조',len(files))
policies=['-'.join(k) for k in it.product(['easy','normal'], ['simple','regular','expert'])]
comps=['six'+c for c in '01234']+['mix'+c for c in '01234']+['four'+a+b for a,b in it.combinations('01234',2)]
targets=dict(zip(policies,[(60,70),(80,90),(95,100),(0,5),(10,20),(35,50)]))
targets.update({'round-simple':(18,25),'round-regular':(35,45),'boss20':(35,45),'boss40':(35,45),'share':(20.3,20.3)})
assert plan['targets']=={k:list(v) for k,v in targets.items()}
assert plan['weights']=={'win':1,'round':1,'boss':1,'share':4}
assert (plan['basic'],plan['skill'],plan['proc'],plan['plaguePoison'])==([.56,.64,.74,.86],[.2,.34],[.48,.62],.34)
seed0,nbot,ncomp=(42001,20,4) if train else (43001,100,100)
assert plan[stage]==dict(first=seed0,policy=nbot,composition=ncomp)
seeds=[33001,33002,33004,33006,33013,33014,33026,33029] if train else [41001,41002,41003,41004,41005,41006,41007,41024]
phases={'pre1':0,'post2':1,'pre2':1,'judge':3,'plague':4}
encounters=set(it.product(['solo','packed','squad17','squad19'],seeds,range(4),phases))
grid={'current':(.34,)*4, 'C':(.56,.2,.2,.2)}
grid.update({f'p{i:02}':x+(.34,) for i,x in enumerate(it.product([.56,.64,.74,.86],[.2,.34],[.48,.62]),1)})
names=list(grid) if train else ['current','p09']
if not train:
    assert plan['selected']=='p09'
assert {d.name for d in (src/stage).iterdir()}==set(names)
assert len(out['reports'])==len(names)
reports={r['name']:r for r in out['reports']}
assert set(reports)==set(names)
all_runs={}; guards={}; fixed={}; risk={}; metric={}
def load_rows(file): return [json.loads(line) for line in file.read_bytes().splitlines()]
def same(a,b): assert math.isclose(a,b,abs_tol=1e-11,rel_tol=1e-12),(a,b)
def reader(path):
    with path.open() as stream: return list(csv.DictReader(stream))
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
    expected={k+'.jsonl' for k in policies+comps}|({'check.jsonl','replay.csv'} if train else {'holdout.jsonl'})
    assert {p.name for p in folder.iterdir()}==expected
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
    if train:
        prior=reader(repo/'docs/validation/v0.12.25/replay-60.csv')
        trial=reader(folder/'replay.csv')
        assert len(trial)==len(set(r['seed'] for r in trial))==94
        assert [r['seed'] for r in trial]==[r['seed'] for r in prior]
        if name=='current':
            assert all(list(r.values())[1:]==list(old.values())[5:13] for old,r in zip(prior,trial))
        totals={k:sum(int(r[k]) for r in trial) for k in ['priest','team','priest_hand_credit','team_hand_damage','win']}
        assert all(totals[k]==aux['fixed'][k] for k in totals)
        v['share']=perc(totals['priest'],totals['team'])
        same(v['share'],aux['fixed']['share'])
        same(perc(totals['priest']-totals['priest_hand_credit'],totals['team']-totals['team_hand_damage']),aux['fixed']['noHandShare'])
    metric[name]=v
    assert set(v)==set(rep['values'])==set(rep['gaps'])
    for k in v:
        same(v[k],rep['values'][k]); same(gaps(v)[k],rep['gaps'][k])
    same(score(v),rep['score'])
    fights=load_rows(folder/('check.jsonl' if train else 'holdout.jsonl'))
    kf=lambda x:(x['field'],x['seed'],x['g'],x['phase'])
    G=guards[name]={kf(x):x for x in fights}
    ref=guards['current']
    assert len(fights)==640 and set(G)==encounters
    for k,x in G.items():
        assert x['name']==name and phases[k[-1]]==x['job'] and x['win'] in (0,1)
        assert all(ref[k][t]==x[t] for t in ['mark','el','rune','abs','job'])
        if k[-1]=='pre1':assert {**x,'name':'current'}==ref[k]
    if name in ('current','C') and train:
        old=reader(repo/'docs/validation/v0.12.25/priest-review/combat'/('live.csv' if name=='current' else 'C.csv'))
        assert len(old)==640
        for x,y in zip(fights,old):assert all(str(x[k])==y[k] for k in x if k!='name')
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
    guard=rep['guard']
    assert guard['safe']==safe and guard['drops']==dict(down)
    assert len(guard['flipped'])==len(losses) and set(map(tuple,guard['flipped']))==losses
    assert guard['plague']==[pack('current'),pack(name)]
    risk[name]=safe
    print(name, float(score(v)),safe, sum(down.values()),len(losses),pack(name),aux['composition-wins'],aux['byGroup']['easy-simple'])
order=sorted(names,key=lambda n:(not risk[n],score(metric[n]),n))
if train: assert [r['name'] for r in out['reports']]==order
selected=next(n for n in order if n.startswith('p'))
assert out['choice']==selected and out['eligible']==risk[selected]
ok=[n for n in names if n.startswith('p') and risk[n]]
print('조건',len(names),'원정',len(names)*(6*nbot+20*ncomp),'전투',len(names)*640,'재생',len(names)*94*train,'통과',len(ok),'선정',selected)
print('전환',reports[selected]['changes'])
if train:
    for w in [0,1,2,4,8,9,12]:
        print('비중 가중치',w,sorted((float(score(metric[n],w)),n) for n in ok)[:2])
    stress=[]
    for s in range(seed0,seed0+nbot):
        scores=[]
        for n in ok:
            x,_=stats(all_runs[n],omit=s)
            x['share']=metric[n]['share']
            scores.append((score(x),n))
        stress.append(min(scores)[1])
    print('같은 시드 한 블록씩 제외',Counter(stress))
    v=metric[selected]
    q=score(v,0)
    bounds=(F(0),F(10**4))
    for n in ok:
        d=gaps(metric[n])['share']-gaps(v)['share']
        if d>0:bounds=(max(bounds[0],(q-score(metric[n],0))/d),bounds[1])
        if d<0:bounds=(bounds[0],min(bounds[1],(q-score(metric[n],0))/d))
    print('통과 후보 중 1위 가중치 경계',tuple(map(float,bounds)))
for name in ['current',selected]:
    print(name,'정책·보스 지표',{k:round(float(v),4) for k,v in metric[name].items()})
    print(name,'손',reports[name]['details']['simpleClear'])
    for c in ['six2','four24','mix2']:
        print(c,reports[name]['details']['byGroup'][c])
    print('목표 일치',sum(''.join(map(str,r['composition']))==r['goal'] for k in comps for r in all_runs[name][k].values()))
print('독립 검산 완료')
