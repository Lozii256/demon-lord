"""Rebuild the independent skip-mode crisis tables. Run at repository root."""
from pathlib import Path
from collections import Counter
import csv,json,lzma,sys

if not __debug__:
    raise SystemExit('Assertions required')
src,dst=map(Path,sys.argv[1:3])
groups=['04400.2','02600.3','06200.2']
def rows(name):
    with lzma.open(src/(name+'.jsonl.xz')) as f:
        d=list(map(json.loads,f))
    assert [(x['seed'],x['id']) for x in d]==[(i,g) for i in range(81001,81025) for g in groups]
    return d
def table(name,records):
    with (dst/(name+'.csv')).open('w',newline='') as f:
        wr=csv.DictWriter(f,fieldnames=list(records[0]),lineterminator='\n')
        wr.writeheader()
        wr.writerows(records)
def raw(w):
    return [w['life'],w['before'],w['natural'],w['action'],w['final']]
def condition(w,p):
    if w['life']<2 or w['action'] in (None,'hold'):return False
    r=w['r']
    if p=='early':return r==16
    if p=='reserve':return r in (17,18)
    return 17<=r<=19 and w['hp']*100>=int(p)*w['max']
data=rows('hand')
rerun=rows('hand-save')
rules=['early','reserve','75','80']
for x,y in zip(data,rerun):
    assert len(x['rounds'])==min(x['r'],25)
    assert x['r']==60 or x['life']==0
    for i,w in enumerate(x['rounds'],1):
        assert w['r']==i and 0<=w['before']<=w['charge']<=100
        assert w['post']==(w['charge'] if w['action'] in (None,'hold') else 0)
        assert bool(w['action'])==(not w['natural'] and w['crisis'])
        if not 17<=i<=19:continue
        assert w['charge']==w['before'] and w['ranged']==(sum(int(w['actual'][k]) for k in (1,2))==8)
        if not w['crisis']:continue
        alts=w['probes']
        assert set(alts)=={'break','raise' if w['dead'] else 'guard','rage','hold'}
        assert w['charge']==100 and alts['hold'][0]==w['natural']
        assert alts[w['action'] or 'hold'][0]==w['final']
    for p in rules:
        first=next((w['r'] for w in x['rounds'] if condition(w,p)),None)
        assert bool(first)==(p in y['by'])
        if not first:continue
        a=y['by'][p]
        assert a['r']==60 or a['life']==0
        assert len(a['rounds'])==min(a['r'],25)
        assert a['rounds'][:first-1]==list(map(raw,x['rounds'][:first-1]))
        assert a['rounds'][first-1][3:] == ['hold',False]
        assert first==a['holds'][0] and all(16<=j<=19 and a['rounds'][j-1][3]=='hold' for j in a['holds'])
if len(sys.argv)>3:
    with lzma.open(sys.argv[3]) as f:
        reference={(x['seed'],x['id']):x for x in map(json.loads,f)}
    for x in data:
        root=reference[x['seed'],x['id']]
        y=root['rows'][x['id'].split('.')[1]+'n']
        assert (x['r'],x['clear'],x['life'])==(y['end'],y['clear'],y['life'])
        for z,w in zip(y['w'][:9],x['rounds'][16:],strict=True):
            assert z[0]==w['r'] and [z[3],z[5],z[7],z[6],z[2]]==raw(w)
            if z[0]<20:assert z[8]==w['ranged'] and z[1]==w['actual']
    print('72 exploration references matched')
situations=[]
for g in ['all',*groups]:
    for scope in ['target','ranged']:
        for r in (17,18,19):
            pairs=[(x,x['rounds'][r-1]) for x in data if x['r']>=r and g in ('all',x['id'])]
            if scope=='ranged':pairs=[(x,w) for x,w in pairs if w['ranged']]
            ws=[w for x,w in pairs]
            offered=[w for w in ws if w['action']]
            situations.append(dict(group=g,scope=scope,r=r,n=len(ws),
                full=sum(w['charge']==100 for w in ws),crisis=sum(w['crisis'] for w in ws),
                usedBefore17=sum(any(a['action'] not in (None,'hold') for a in x['rounds'][:16]) for x,w in pairs),
                natural=sum(w['natural'] for w in ws),skipPrompt=len(offered),
                final=sum(w['final'] for w in ws),
                possible=sum(any(v[0] for v in w['probes'].values()) for w in offered),
                **{k:sum(w['probes'][k][0] for w in offered if k in w['probes']) for k in ('break','raise','guard','rage','hold')}))
table('hand',situations)
metrics=[]
for g in ['all',*groups]:
    for p in ['expert',*rules]:
        joined=[]
        for x,y in zip(data,rerun):
            if g not in ('all',x['id']):continue
            b=dict(x,rounds=list(map(raw,x['rounds'])))
            joined.append((b,y['by'].get(p,b)))
        stats=dict(group=g,policy=p,n=len(joined),replayed=sum(a is not b for a,b in joined),
                   clear=sum(b['clear'] for a,b in joined))
        for j in (16,17,18,19,20,25):
            ws=[b['rounds'][j-1] for a,b in joined if b['r']>=j]
            stats.update({f'n{j}':len(ws),f'hearts{j}':sum(w[0] for w in ws),f'win{j}':sum(w[4] for w in ws),
                          f'gain{j}':sum(a['r']<j<=b['r'] for a,b in joined),f'drop{j}':sum(b['r']<j<=a['r'] for a,b in joined)})
        metrics.append(stats)
table('hand-save',metrics)
print('Pre-17 spends among 17 arrivals',Counter(w['r'] for x in data if x['r']>=17 for w in x['rounds'][:16] if w['action'] not in (None,'hold')))
for m in metrics[:5]:
    print(*(m[k] for k in 'policy replayed win16 win17 win18 win19 n20 hearts20 gain20 drop20 n25 hearts25 clear'.split()))
