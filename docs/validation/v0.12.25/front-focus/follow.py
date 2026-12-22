"""Recount the 59 target-matched 18R follow-up states. Read JSONL from stdin."""
import json,sys,csv,lzma
from pathlib import Path
from statistics import median
ids=['A','F','AF','A-noK','AF-noK','A-d20','AF-d20']
with lzma.open(Path(__file__).with_name('minimum.jsonl.xz'),'rt') as f:
    prior={x['seed']:x for x in map(json.loads,f) if x.get('actual')=='02600'}
data=list(map(json.loads,sys.stdin))
assert len(data)==len(prior)==59 and [r['seed'] for r in data]==sorted(prior)
for x in data:
    rows=x['results']
    assert list(rows)==ids
    for k,c in [('A','d30h2k15'),('A-noK','d30h2k0'),('A-d20','d20h2k15')]:
        assert rows[k]['v'][:12]==prior[x['seed']]['tests'][c][:12]
    for k,r in rows.items():
        w=r['v']
        assert len(w)==27 and w[26] and not w[23]
        if 'F' not in k: assert w[22]==0
        a,b=r['at'],r['after']
        assert bool(a)==(w[5] is not None) and (r['next'] is not None)==(w[7]>=2)
        if not a: assert not b;continue
        assert a[0]/20==w[5] and 0<=a[1]<=a[2]
        assert a[6]==w[13] and a[7]==w[12]
        assert bool(b)==(a[0]+60<=round(w[3]*20))
        if b: assert b[0]==a[0]+60
    rows['L']={'v':prior[x['seed']]['tests']['d0h0k0']}
def med(xs):
    vals=[v for v in xs if v is not None]
    return round(median(vals),3) if vals else ''
def lead(w):
    return w[5] is not None and (w[4] is None or w[5]<w[4])
def lossBeforeSecond(r):
    t=r['v'][4]
    return t is not None and (r['next'] is None or t<r['next'])
out=[]
for k in ids:
    allrows=[x['results'] for x in data]
    for scope,cond in [('all',lambda w:True),('win',lambda w:w[0]),('loss',lambda w:not w[0]),
                       ('lead-win',lambda w:w[0] and lead(w)),('lead-loss',lambda w:not w[0] and lead(w))]:
        selected=[x for x in allrows if cond(x[k]['v'])]
        if not selected:continue
        rs=[x[k] for x in selected]
        ws=[r['v'] for r in rs]
        moments=[r['at'] for r in rs if r['at']]
        later=[r for r in rs if r['after']]
        matched=k.replace('F','') or 'L'
        flips={}
        for name,key in [('A','A'),('AF','AF'),('matched',matched)]:
            flips['gainVs'+name]=sum(x[k]['v'][0]>x[key]['v'][0] for x in selected)
            flips['lossVs'+name]=sum(x[k]['v'][0]<x[key]['v'][0] for x in selected)
        out.append(dict(arm=k,subset=scope,n=len(rs),win=sum(w[0] for w in ws),**flips,
           beforeHand=sum(w[1] for w in ws),death5=sum(w[4] is not None and w[4]<=5 for w in ws),
           firstMed=med(w[5] for w in ws),downMed=med(w[4] for w in ws),durationMed=med(w[3] for w in ws),
           long40=sum(w[3]>=40 for w in ws),timeout=sum(w[3]>=60 for w in ws),
           killFirst=sum(map(lead,ws)),killed=len(moments),killedTwo=sum(r['next'] is not None for r in rs),
           firstBeforeSecond=sum(map(lossBeforeSecond,rs)),
           leadDownMed=med(w[4]-w[5] for w in ws if lead(w) and w[4] is not None),
           noDown=sum(w[4] is None for w in ws),firstFront=sum(w[24] in (13,33) for w in ws),
           firstBasic=sum(w[25]=='평타' for w in ws),firstIn8=sum(w[5] is not None and w[5]<=8 for w in ws),
           lowPair=sum(a[1]*2<a[2] for a in moments),
           nextGapMed=med(r['next']-r['v'][5] for r in rs if r['next'] is not None),
           frontMed=med(100*a[1]/a[2] for a in moments),frontPair=sum(a[3]==2 for a in moments),
           after=len(later),frontAfterMed=med(100*r['after'][1]/r['after'][2] for r in later),
           frontLost=sum(r['after'][3]<r['at'][3] for r in later),
           healersLost=sum(r['after'][5]<r['at'][5] for r in later),
           dmgFrontMed=med(r['after'][6]-r['at'][6] for r in later),
           dmgAllMed=med(r['after'][7]-r['at'][7] for r in later),
           healingMed=med(r['after'][8]-r['at'][8] for r in later),
           dealtMed=med(r['after'][9]-r['at'][9] for r in later)))
outstream=csv.DictWriter(sys.stdout,fieldnames=out[0].keys(),lineterminator='\n')
outstream.writeheader()
outstream.writerows(out)
