"""Recount legal 17-19R layout changes relative to original deployed units."""
import csv,json,lzma,sys
from statistics import mean,median
from pathlib import Path
if not __debug__:raise SystemExit('Checks must be enabled')
p,dest=map(Path,sys.argv[1:])
rows=list(map(json.loads,lzma.open(p)))
goals=['02600.3','04400.2','06200.2']
assert [(x['id'],x['seed']) for x in rows]==[(id,s) for id in goals for s in range(81001,81025)]
ws=[]
for x in rows:
    assert len(set(w['r'] for w in x['waves']))==len(x['waves'])
    for w in x['waves']:
        assert 17<=w['r']<=min(x['last'],19)
        assert len(w['results'])==24 and 'old' in w['results']
        assert sum(map(int,w['actual']))==8
        assert 1<=w['hp']<=3
        for arm,v in w['results'].items():
            assert len(v)==12 and 0<=v[6]<=8
            assert v[3]>0 and ((v[5] is None)==(v[7]==0))
            if v[2]:assert not v[1]
            else:assert v[1]==v[0]
        ws.append(dict(**w,id=x['id'],seed=x['seed']))
policies=list(ws[0]['results'])
assert all(list(w['results'])==policies for w in ws)
result=[]
for id in ['all']+goals:
    for r in [0,17,18,19]:
        subset=[w for w in ws if (not r or r==w['r']) and (id=='all' or w['id']==id)]
        if not subset:continue
        for arm in policies:
            x=[w['results']['old'] for w in subset]
            y=[w['results'][arm] for w in subset]
            def avg(i):
                return round(mean(v[i] for v in y),3)
            result.append(dict(goal=id,r=r,arm=arm,n=len(y),seeds=len(set(w['seed'] for w in subset)),
                win=sum(v[0] for v in y),gain=sum(a[0]<b[0] for a,b in zip(x,y)),
                lost=sum(a[0]>b[0] for a,b in zip(x,y)),beforeHand=sum(v[1] for v in y),
                spent=sum(v[2] not in (None,'hold') for v in y),changedHand=sum(a[2]!=b[2] for a,b in zip(x,y)),
                down5=sum(v[4]!=None and v[4]<=5 for v in y),
                killFirst=sum(v[5]!=None and (v[4]==None or v[5]<v[4]) for v in y),
                noneKilled=sum(v[5]==None for v in y),
                seconds=avg(3),alive=avg(6),kills=avg(7),damage=avg(8),taken=avg(9),heal=avg(10),absorbed=avg(11)))
with (dest/'position.csv').open('w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(result[0]),lineterminator='\n')
    w.writeheader()
    w.writerows(result)
print('campaigns',len(rows),'with samples',sum(bool(x['waves']) for x in rows),'prepared',len(ws),'battles',len(ws)*len(policies))
for x in result[:len(policies)]:
    print(*(x[k] for k in ('arm','win','gain','lost','down5','killFirst','noneKilled','alive','kills','damage','heal')))
for j in [0,17,18,19]:
    sub=[w['results'] for w in ws if j==0 or w['r']==j]
    print(j,'states',len(sub),'any',sum(any(v[0] for v in r.values()) for r in sub),
          'no win',sum(not any(v[0] for v in r.values()) for r in sub),
          'any prehand',sum(any(v[1] for v in r.values()) for r in sub))
