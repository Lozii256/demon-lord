"""Paired timing and a separate 18R replication for the second-target hypothesis."""
from analyze import load,write,short,summary,pct,groups
from collections import Counter,defaultdict
from statistics import median,mean
from pathlib import Path
import lzma, json, sys

def read(src,name):
    with lzma.open(src/(name+'.jsonl.xz')) as f:
        return list(map(json.loads,f))

def spread(hits,ticks,basic=False):
    by=Counter()
    for t,key,n,b in hits:
        if t<=ticks and (not basic or b):
            by[key]+=n
    return [len(by),sum(by.values()),max(by.values(),default=0)]

def window(src,dest):
    refs=load(src,'paired')
    data=read(src,'window')
    assert len(refs)==len(data)
    rows=defaultdict(list)
    for y,x in zip(data,refs):
        assert (y['id'],y['seed'])==(x['id'],x['seed']) and y['data'].keys()==x['tests'].keys()
        for r,events in y['data'].items():
            prior=x['tests'][r]
            assert set(events)=={'L','F','A','AF'}
            for k,hits in events.items():
                assert all(0<t<=100 and n>0 for t,key,n,b in hits)
                assert spread(hits,100)+spread(hits,100,True)==prior[k][16:22]
            for a,b in [('L','F'),('A','AF')]:
                cut=min([100]+[round(prior[k][5]*20)-1 for k in (a,b) if prior[k][5]!=None])
                assert cut>=0
                for g in [y['id'],'all']:
                    for flag in (False,True):
                        rows[g,int(r),a,b,flag].append((cut,spread(events[a],cut,flag),spread(events[b],cut,flag)))
    out=[]
    for (g,r,a,b,flag),cases in sorted(rows.items()):
        v=dict(group=g,r=r,base=a,test=b,basic=int(flag),n=len(cases),
               seconds=median(x[0]/20 for x in cases))
        both=[(x,y) for _,x,y in cases if x[1] and y[1]]
        v['both']=len(both)
        for i,k in [(0,'base'),(1,'test')]:
            x=[s[i] for s in both]
            v[k+'Targets']=mean(w[0] for w in x) if x else None
            v[k+'Damage']=sum(w[1] for w in x)
            v[k+'Share']=pct(sum(w[2] for w in x),v[k+'Damage'])
        v['more']=sum(y[2]*x[1]>x[2]*y[1] for x,y in both)
        v['less']=sum(y[2]*x[1]<x[2]*y[1] for x,y in both)
        out.append(v)
    write(dest,'window',out)
    print('Matched first-five-second records',sum(len(x["data"]) for x in data)*4)

def second(src,dest):
    items=read(src,'second')
    expected=sorted(set(groups)-{'02600.2'})
    assert [(x['id'],x['seed']) for x in items]==[(g,s) for g in expected for s in range(78001,78101)]
    rows=defaultdict(list)
    for x in items:
        w,tests=x['w'],x['tests']
        assert bool(tests)==bool(w and w[44])
        if not tests:continue
        assert w[0]==18 and tests['A']==short(w)
        assert tests['AF'][5]==tests['AF2'][5]
        for g in [x['id'],'all']:
            rows[g,'ranged'].append(tests)
            if x['id'].split('.')[0]==w[1]:
                rows[g,'exact'].append(tests)
    out=[]
    for (g,subset),records in sorted(rows.items()):
        for k in ('A','AF','AF2'):
            v=dict(group=g,scope=subset,arm=k,**summary([d[k] for d in records]))
            for ref in ('A','AF'):
                v['gainVs'+ref]=sum(d[k][0]>d[ref][0] for d in records)
                v['lossVs'+ref]=sum(d[k][0]<d[ref][0] for d in records)
            out.append(v)
    write(dest,'second',out)
    print('Second target eligible',len(rows['all','ranged']),'of',len(items))

if __name__=='__main__':
    src,dest=map(Path,sys.argv[1:3])
    if sys.argv[3:]!=['second']:window(src,dest)
    if sys.argv[3:]!=['window']:second(src,dest)
