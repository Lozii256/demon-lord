"""Check actual S shots separately from N/B/R movement-tick decisions."""
import json,sys,lzma
from pathlib import Path
sys.path.insert(0,'tools/balance-search/growth26')
from rank import plan,base,post,load,get,write

def read(src):
    pick=json.loads((src/'selection.json').read_text())['pick'][:-1]
    lo,hi=plan['test']
    with lzma.open(src/'precise.jsonl.xz') as raw:items=list(map(json.loads,raw))
    assert [(x['id'],x['seed']) for x in items]==[(g,i) for g in sorted(plan['groups']) for i in range(lo,hi+1)]
    for x in items:
        v=x['row']
        assert x['k']==pick+'S' and [w[0] for w in v['w']]==list(range(17,v['r']+1))
        assert v['clear']==(v['r']==60 and v['w'][-1][2])
        for w,c in zip(post(v),x['log'],strict=True):
            assert len(w)==56 and c['r']==w[0] and c['scope']==w[44] and not w[40]
            assert w[27]==(w[0]%5==0)
            assert not w[27] or not any((w[41],w[44],w[55],c['shots']))
            assert c['scope'] or not c['shots']
            assert c['shots']==sum(c['lines'])+sum(c[k] for k in ('myth','taunt','range','valid'))
            assert 0<=c['changed']==sum(c['byOrigin'])<=c['valid']
            assert not c['outside'] and not c['protectedChanges']
    return pick,items

def shots(g,xs):
    waves=[c for x in xs for c in x['log']]
    return dict(group=g,n=len(xs),r21=sum(bool(x['log']) for x in xs),
        withChange=sum(any(c['changed'] for c in x['log']) for x in xs),
        boss=sum(c['r']%5==0 for c in waves),eligible=sum(c['scope'] for c in waves),
        changedWaves=sum(bool(c['changed']) for c in waves),
        **{k:sum(c[k] for c in waves) for k in ('shots','valid','changed','myth','taunt','range','protectedChanges','outside')},
        **{f'line{line}':sum(c['lines'][i] for c in waves) for i,line in enumerate([4,5,6,8])},
        **{f'changedOrigin{i}':sum(c['byOrigin'][i] for c in waves) for i in range(5)})

def paired(g,arm,pairs):
    d=dict(group=g,reference=arm,n=len(pairs),
        farther=sum(x['r']<y['r'] for x,y in pairs),shorter=sum(x['r']>y['r'] for x,y in pairs),
        tied=sum(x['r']==y['r'] for x,y in pairs))
    for j in (21,23,26,27,30,40,50,60,0):
        k=f'r{j}' if j else 'clear'
        def ok(v):return v['r']>=j if j else v['clear']
        d.update({k+'Ref':sum(ok(a) for a,b in pairs),k+'S':sum(ok(b) for a,b in pairs),
                  k+'Gain':sum(ok(a)<ok(b) for a,b in pairs),k+'Lost':sum(ok(a)>ok(b) for a,b in pairs)})
    for k,rows in [('Ref',[a for a,b in pairs]),('S',[b for a,b in pairs])]:
        ws=[w for r in rows for w in post(r) if w[44]]
        d[k+'Waves']=len(ws)
        d[k+'Wins']=sum(w[2] for w in ws)
    return d

def first_changed(xs,main):
    pair=[]
    for x in xs:
        i=next((i for i,c in enumerate(x['log']) if c['changed']),None)
        if i is None:continue
        a,b=post(main(x,'N'))[i],post(x['row'])[i]
        assert a[0:2]==b[0:2] and a[4]==b[4] and a[18:24]==b[18:24] and a[44:]==b[44:]
        pair.append((a,b))
    timed=[(a[8],b[8]) for a,b in pair if a[8] is not None and b[8] is not None]
    return dict(firstN=sum(a[2] for a,b in pair),firstS=sum(b[2] for a,b in pair),
        firstGain=sum(a[2]<b[2] for a,b in pair),firstLost=sum(a[2]>b[2] for a,b in pair),
        firstHandDiff=sum(a[5]!=b[5] for a,b in pair),bothKill=len(timed),
        newKill=sum(a[8] is None and b[8] is not None for a,b in pair),
        lostKill=sum(a[8] is not None and b[8] is None for a,b in pair),
        faster=sum(b<a for a,b in timed),slower=sum(b>a for a,b in timed),
        deltaKillSec=sum(b-a for a,b in timed)/len(timed) if timed else None)

def report(src,dest):
    prefix,items=read(src)
    groups={g:[x for x in items if x['id']==g] for g in plan['groups']}
    groups['all']=items
    data=load(src,'test',json.loads((src/'selection.json').read_text())['pick'])
    def main(x,arm):return get(data['A',x['id']][x['seed']],prefix+arm)
    for x in items:
        s=x['row']
        v=main(x,'N')
        baseline=data['A',x['id']][x['seed']][base]
        assert s['w'][:4]==baseline['w'][:4]
        assert (s['r']>=21)==(v['r']>=21)
        before=next((i for i,c in enumerate(x['log']) if c['changed']),None)
        if before is None:
            assert {**s,'w':post(s)}=={**v,'w':post(v)}
        else:
            assert post(s)[:before]==post(v)[:before]
    tally=[dict(**shots(g,xs),**first_changed(xs,main)) for g,xs in groups.items()]
    write(dest/'precise.csv',tally)
    print(tally[-1])
    pairs=[paired(g,arm,[(main(x,arm),x['row']) for x in xs]) for g,xs in groups.items() for arm in 'NRB']
    write(dest/'precise.pairs.csv',pairs)
    for d in pairs:
        print(*(d[key] for key in ('group','reference','r30Ref','r30S','r30Gain','r30Lost','clearRef','clearS')))

if __name__=='__main__':report(*map(Path,sys.argv[1:]))
