"""Aggregate the opening pair separately from later casts, from JSONL on stdin."""
import csv,json,sys
xs=list(map(json.loads,sys.stdin))
assert len(xs)==len(set(x['seed'] for x in xs))==140
pairs=[]
for x in xs:
    cs=x['casts']
    if len(cs)<2:continue
    a,b=cs[:2]
    if a['t']==b['t'] and a['b']==b['b'] and a['a']!=b['a']:
        assert a['now']==b['was']==b['now']
        pairs.append([a,b])
def row(name,hs):
    raw=sum(h['raw'] for h in hs)
    net=sum(h['net'] for h in hs)
    excess=sum(h['raw']-h['net'] for h in hs if not h['dead'])
    dead=sum(h['raw'] for h in hs if h['dead'])
    assert raw==net+excess+dead
    return [name,len(hs),sum(h['net']==h['raw'] for h in hs),
            sum(0<h['net']<h['raw'] for h in hs),sum(h['net']==0 and not h['dead'] for h in hs),
            sum(h['dead'] for h in hs),raw,net,round(100*net/raw,2),excess,dead,
            sum(h['now']>h['was'] for h in hs),sum(h['now']-h['was'] for h in hs)]
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow(['scope','casts','full','partial','cappedZero','deadZero','requested','effective','effectivePct','cappedAmount','deadAmount','shieldIncreaseN','shieldAdded'])
out.writerow(row('first',[a for a,b in pairs]))
out.writerow(row('second',[b for a,b in pairs]))
out.writerow(row('pair',[h for p in pairs for h in p]))
out.writerow(row('all',[h for x in xs for h in x['casts']]))
