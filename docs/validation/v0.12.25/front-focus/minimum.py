"""Read minimum.jsonl from stdin. Write summary CSV. Run from project root."""
import csv,json,lzma,sys
from statistics import median,mean
from pathlib import Path

base='d0h0k0'
A='d30h2k15'
arms=[base,'d30h2k0']+[f'd{d}h{h}k15' for d in (0,10,20,30) for h in (0,1,2)]
previous=Path('docs/validation/v0.12.25/ranged3/confirm.jsonl.xz')
with lzma.open(previous,'rt') as inp:
    prior={x['seed']:x['rows'].get('d30h2k15p0-keep',x['rows']['live']) for x in map(json.loads,inp)}
raw=list(map(json.loads,sys.stdin))
assert [r['seed'] for r in raw]==sorted(prior)==list(range(76001,76101))
for x in raw:
    before=prior[x['seed']]
    assert x['r']==before['r'] and ('tests' in x)==(x['r']>=18)
    if 'tests' not in x:
        continue
    w=before['w'][1]
    assert w[0]==18 and not w[27]
    assert (x['actual'],x['stars3'],x['life'])==(w[1],w[18],w[4])
    tests=x['tests']
    assert list(tests)==arms and all(len(t)==15 for t in tests.values())
    assert tests[A]==[w[i] for i in (2,3,5,6,7,8,9,10,12,13,14,15,17,21,25)]
    for key,v in tests.items():
        assert bool(v[13])==(key!=base and bool(w[21]))
        if not w[21]:assert v==tests[A]
        assert (v[5] is not None)==(v[7]>0)

def med(v):
    a=[n for n in v if n is not None]
    return round(median(a),3) if a else ''
def avg(v):
    return round(mean(v),3)
def exact(x):
    return x['actual']=='02600'
out=[]
for group,select in [
    ('all',lambda x:True),('ranged',lambda x:x['tests'][A][13]),
    ('exact',exact),('exact3',lambda x:exact(x) and x['healers']==3),
    ('mixed',lambda x:not x['tests'][A][13])]:
    runs=[x['tests'] for x in raw if 'tests' in x and select(x)]
    if not runs: continue
    for k in arms:
        waves=[x[k] for x in runs]
        gain=sum(x[k][0]>x[A][0] for x in runs)
        lost=sum(x[k][0]<x[A][0] for x in runs)
        wins=sum(v[0] for v in waves)
        assert wins==sum(x[A][0] for x in runs)+gain-lost
        out.append(dict(group=group,model=k,n=len(runs),wins=wins,pct=round(100*wins/len(runs),2),
             gainVsA=gain,lostVsA=lost,beforeHand=sum(v[1] for v in waves),
             first5=sum(v[4] is not None and v[4]<=5 for v in waves),
             downFirst=sum(v[4] is not None and (v[5] is None or v[4]<v[5]) for v in waves),
             lossesDownFirst=sum(not v[0] and v[4] is not None and (v[5] is None or v[4]<v[5]) for v in waves),
             lossesFirst5=sum(not v[0] and v[4] is not None and v[4]<=5 for v in waves),
             noKill=sum(v[5] is None for v in waves),downMed=med(v[4] for v in waves),
             killMed=med(v[5] for v in waves),timeMed=med(v[3] for v in waves),
             long40=sum(v[3]>=40 for v in waves),alive=avg(v[6] for v in waves),
             kills=avg(v[7] for v in waves),damage=avg(v[8] for v in waves),
             taken=avg(v[9] for v in waves),heal=avg(v[10] for v in waves),
             casts=avg(v[12] for v in waves),healPS=round(sum(v[10] for v in waves)/sum(v[3] for v in waves),3),
             active=sum(v[13] for v in waves)))
csvout=csv.DictWriter(sys.stdout,fieldnames=out[0].keys(),lineterminator='\n')
csvout.writeheader()
csvout.writerows(out)
