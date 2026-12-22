"""Rebuild the extra 80% policy comparison against the 300 held-out starts."""
import json,lzma,sys
from pathlib import Path
sys.path.insert(0,'tools/balance-search/streak19')
from score import groups,ref,dump,summarize,life
if not __debug__:raise SystemExit('Assertions required')

src,dst=map(Path,sys.argv[1:3])
def read(name):
    with lzma.open(src/(name+'.jsonl.xz')) as f:
        rows=list(map(json.loads,f))
    result={(x['id'],x['seed']):x for x in rows}
    assert list(result)==sorted(result) and len(result)==len(rows)
    return result
refrows=read('holdout')
diff=read('hand80')
assert set(refrows)=={(g,i) for g in groups for i in range(82001,82101)}
assert not diff.keys()-refrows.keys()
def changes(w):
    if not w[8] or not w[9] or w[3]<2:return False
    action,dead,casting,hp,maxhp,alive=w[9]
    assert hp>=0 and maxhp==w[24]>0 and dead+alive==8
    return action!='hold' and hp*5>=4*maxhp
def validate(v,alternate):
    assert [w[0] for w in v['w']]==list(range(17,v['end']+1))
    assert v['clear']==(v['end']==60 and v['w'][-1][2])
    assert v['end']==60 or v['life']==0
    for i,w in enumerate(v['w']):
        assert len(w)==29 and 1<=w[3]<=3
        assert w[4]==w[3]-int(not w[2])
        if i:
            before=v['w'][i-1]
            assert w[3]==before[4] or (before[0] in (23,24,43,44) and before[2] and w[3]==before[4]+1)
        assert bool(w[25])==(w[0]%5==0)
        if w[25]:assert not w[8] and not w[9]
        if w[8]:assert 17<=w[0]<=19 and len(w[27])==8
        assert bool(w[9])==bool(w[6] and w[8])
        if w[9]:
            assert w[5]==100 and not w[7]
            expected='hold' if alternate and changes(w) else w[9][0]
            assert w[6]==expected
            if expected=='hold':assert not w[2]
paired={}
for key,x in refrows.items():
    k=ref(key[0])
    orig=x['rows'][x['same'].get(k,k)]
    validate(orig,False)
    first=next((i for i,w in enumerate(orig['w']) if changes(w)),None)
    assert (first!=None)==(key in diff)
    alt=orig
    if first!=None:
        alt=diff[key]['row']
        validate(alt,True)
        assert orig['w'][:first]==alt['w'][:first]
        a=orig['w'][first]
        b=alt['w'][first]
        assert a[6]!='hold' and b[6]=='hold'
        assert all(a[i]==b[i] for i in [0,1,3,5,7,8,9,10,11,12,22,23,24,26,27])
        assert [j for j in orig['jobs'] if j[0]<=a[0]]==[j for j in alt['jobs'] if j[0]<=a[0]]
        assert all(p[25]==q[25] for p,q in zip(orig['w'],alt['w']))
    paired[key]=(orig,alt)
summary=[]
for g in [*groups,'all']:
    links=[v for key,v in paired.items() if g=='all' or key[0]==g]
    for i,policy in enumerate(['keep','hold80']):
        vs=[pair[i] for pair in links]
        waves=[w for v in vs for w in v['w'] if w[8]]
        record=dict(group=g,policy=policy,replayed=i*sum(a is not b for a,b in links),
                    opportunities=sum(bool(w[9]) for w in waves),changes=i*sum(changes(w) for w in waves),
                    **summarize(vs))
        for r in (20,25,60):
            for label,more in [('gain',1),('drop',-1)]:
                pts=[(life(b,r),life(a,r)) for a,b in links]
                record[label+str(r)]=i*sum((int(y>0)-int(x>0))*more>0 for y,x in pts)
                record[label+'Hearts'+str(r)]=i*sum((y-x)*more>0 for y,x in pts)
            record['clearGain']=i*sum(b['clear']>a['clear'] for a,b in links)
            record['clearDrop']=i*sum(b['clear']<a['clear'] for a,b in links)
        summary.append(record)
dump(dst/'hand80.csv',summary)
for row in summary:
    print(*(row[k] for k in 'group policy replayed changes opportunities streak r20 hp20 r25 hp25 r60 clear'.split()))
print('Verified 300 paired starts')
