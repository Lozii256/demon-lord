import sys,json
def read(f):
    out={r['id']:r for r in map(json.loads,open(f))}
    for k,r in out.items():
        dist=[s[2] for s in r['rows']]
        print(k,r['sha'][:8],r['errors'],r['stats'],r['stale'],r['visible'],r['frames'],r['draws'],r['arrows'],min(dist,default=None),max(dist,default=None),dist.count(7),sum(1 for a,b in zip(dist,dist[1:]) if a==7 and b==-3))
    return out
a,b=map(read,sys.argv[1:])
assert a.keys()==b.keys()=={'pause','fast','reduced','skip'}
for k,r in b.items():
    old=a[k]
    assert not r['errors'] and not old['errors'] and not r['stale'] and not old['stale']
    assert old['historyHash']==r['historyHash'] and old['stats']==r['stats'] and r['expected']==r['stats'][:2]
    if k=='pause':assert r['paused']==r['held'] and r['draws']>r['paused'][1]>0
    if k=='skip':continue
    assert len(set(r['visible']))==8
    assert r['frames'] and r['arrows']
    if k=='reduced': assert max(x[2] for x in r['rows'])<7
    else:
        # Limb x = hand - bend - 3. Nock x = hand - 4 - 15*T, bend = 4 + 5*T.
        # Offset x_limb - x_nock therefore equals -3 + 10*T. Full tension -> relaxed.
        observed=0
        for u in r['visible']:
            seq=[(t,v) for i,t,v in r['rows'] if i==u]
            for (prev,x),(now,y) in zip(seq,seq[1:]):
                if x==7 and y==-3:
                    assert any(i==u and prev*20-1.01<=tick-5<=now*20+1.01 for i,tick in r['shots'])
                    observed+=1
        assert observed
        print(k,'fully drawn to released',observed)
print('PASS')
