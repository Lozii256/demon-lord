"""Verify all eligible A paths in 77001..77100. Write paired and per-defender summaries."""
from pathlib import Path
from collections import defaultdict,Counter
import csv,json,lzma,sys
from statistics import mean,median
src,dest=map(Path,sys.argv[1:])
baseline=Path('docs/validation/v0.12.25/front-focus/new.jsonl.xz')
groups=['02600.3','04400.2','06200.2']
waves=[21,23,26]
ref={}
for x in map(json.loads,lzma.open(baseline)):
    if x['id'] not in groups:continue
    v=x['rows'].get('A',x['rows']['L'])
    ref[x['id'],x['seed']]=v
assert len(ref)==300
eligible={(g,i,w[0]) for (g,i),r in ref.items() for w in r['w'] if w[0] in waves and w[44]}
seen=set()
sets=defaultdict(list)
def short(w):return [w[i] for i in (2,3,5,6,7,8,9,10,12,13,14,15)]+w[30:]
def values(xs):return [x for x in xs if x is not None]
def med(xs):
    a=values(xs)
    return median(a) if a else None
def avg(xs):
    a=values(xs)
    return mean(a) if a else None
def save(name,rows):
    with (dest/(name+'.csv')).open('w',newline='') as f:
        out=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        out.writeheader()
        for row in rows:
            out.writerow({k:round(v,4) if isinstance(v,float) else v for k,v in row.items()})
def unit(u,t):
    hit=[(i,-n) for i,n,_ in u['events'] if n<0]
    heals=[(i,n) for i,n,_ in u['events'] if n>0]
    total=sum(n for i,n in hit)
    recovered=sum(n for i,n in heals)
    assert u['last'][2]-u['at'][2]==total
    assert u['last'][0]==u['at'][0]-total+recovered+u['other']
    assert all(t['kill']<i<=t['end'] and n!=0 for i,n,_ in u['events'])
    down=u.get('down')
    start=hit[0][0] if hit else None
    nextheal=next((i for i,n in heals if start!=None and i>=start and (down==None or i<down)),None)
    return dict(taken=total,heal=recovered,down=down!=None,hit=bool(hit),noheal=not heals,
        wait=(nextheal-start)/20 if nextheal!=None else None,unrecovered=bool(hit) and nextheal==None,
        killed=bool(hit) and nextheal==None and down!=None,other=u['other'])
def battle(t):
    w=t['v']
    assert len(w)==27 and w[26] and w[23]==w[22]==0
    k=t['kill']
    assert w[5]==(k/20 if k!=None else None)
    assert (t['next']!=None)==(w[7]>=2)
    down=None if w[4]==None else round(w[4]*20)
    if k==None:
        assert t['end']==None and t['front']==None and t['n']==0
        phase='noKill'
    elif down!=None and down<k:phase='downFirst'
    elif down==k:phase='tie'
    else:phase='lead'
    b=dict(win=w[0],time=w[3],guard=t['n']>0,phase=phase,hitCause=w[25],atFront=w[24] in [13,33],
       beforeSecond=down!=None and (t['next']==None or down<t['next']),units=[])
    if k==None:return b
    assert k<=t['end']<=k+60 and [u['pos'] for u in t['front']]==[13,33]
    full=t['end']==k+60
    for u in t['front']:
        info=unit(u,t)
        if u['at'][0]>0:b['units'].append(info)
    def hp(key):
        return 100*sum(u[key][0] for u in t['front'])/sum(u[key][1] for u in t['front'])
    b.update(full=full,at=hp('at'),last=hp('last'))
    return b
for item in map(json.loads,lzma.open(src)):
    g,i=item['id'],item['seed']
    assert item['r']==ref[g,i]['r']
    for j,p in item['tests'].items():
        r=int(j);key=(g,i,r)
        assert key not in seen and key in eligible
        seen.add(key)
        w=ref[g,i]['w'][r-17]
        assert [p[k] for k in ('actual','stars','rank','life')]==[w[k] for k in [1,18,19,4]]
        l,h=p['L'],p['G']
        assert l['n']==0 and l['v']==short(w) and l['kill']==h['kill']
        assert [u['at'] for u in l['front'] or []]==[u['at'] for u in h['front'] or []]
        if not h['n']:assert l==h
        pair={k:battle(p[k]) for k in ('L','G')}
        assert pair['L']['phase']==pair['G']['phase']
        for group in [g,'all']:
            for roundid in [r,0]:
                sets[group,roundid].append(pair)
assert eligible==seen and len(seen)==303
overview=[];detail=[]
for (g,r),tests in sorted(sets.items()):
    for k in ['L','G']:
        cases=[t[k] for t in tests]
        counts=Counter(b['phase'] for b in cases)
        overview.append(dict(group=g,r=r,arm=k,battles=len(cases),wins=sum(b['win'] for b in cases),
            guard=sum(b['guard'] for b in cases),gain=sum(t[k]['win']>t['L']['win'] for t in tests),
            loss=sum(t[k]['win']<t['L']['win'] for t in tests),timeMed=med(b['time'] for b in cases),
            **{p:counts[p] for p in ('noKill','downFirst','tie','lead')}))
        for phase in ['anyKill','lead']:
            for name,win in [('all',None),('win',True),('loss',False)]:
                bs=[b for b in cases if b['phase']!='noKill' and (phase=='anyKill' or b['phase']==phase) and (win==None or b['win']==win)]
                if not bs:continue
                full=[b for b in bs if b['full']]
                us=[u for b in full for u in b['units']]
                before=[b for b in bs if b['beforeSecond']]
                detail.append(dict(group=g,r=r,arm=k,phase=phase,result=name,n=len(bs),full3s=len(full),
                    beforeSecond=len(before),frontFirst=sum(b['atFront'] for b in before),
                    basicFirst=sum(b['hitCause']=='평타' for b in before),
                    hpAt=med(b['at'] for b in full),hpAfter=med(b['last'] for b in full),
                    avgTaken=avg(sum(u['taken'] for u in b['units']) for b in full),
                    avgHeal=avg(sum(u['heal'] for u in b['units']) for b in full),
                    anyDead3s=sum(any(u['down'] for u in b['units']) for b in full),
                    units=len(us),hit=sum(u['hit'] for u in us),noHeal=sum(u['noheal'] for u in us),
                    waited=sum(u['wait']!=None for u in us),waitMed=med(u['wait'] for u in us),
                    missed=sum(u['unrecovered'] for u in us),deadBeforeHeal=sum(u['killed'] for u in us),
                    dead=sum(u['down'] for u in us),otherHP=sum(u['other'] for u in us)))
save('gap',overview);save('gap-window',detail)
print('OK',len(eligible),'eligible fights,',len(eligible)*2,'replays,',len(overview),len(detail),'summary rows')
