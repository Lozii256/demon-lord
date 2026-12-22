import json,sys
def rows(p):return {r['id']:r for r in map(json.loads,open(p))}
before,after=map(rows,sys.argv[1:])
for k,r in after.items():
 print(k,r['sha'][:8],r['errors'],r.get('stats'),r.get('arrival',{}).get('anim'),r.get('result',{}).get('anim'))
assert before.keys()==after.keys()=={'normal','play','skip','fast','off','reduced','loss'}
for k,r in after.items():
 b=before[k]
 assert not r['errors'] and not b['errors']
 assert r['expected']==r['stats'][:2] and r['stats']==b['stats'] and b['historyHash']==r['historyHash'],k
 arrive=k in ('play','skip','fast','loss')
 won=k in ('play','skip','fast')
 assert r['arrival']['intro']==arrive and r['result']['won']==won
 assert ('crownLine' in r['arrival']['anim'])==arrive
 assert ('crownRise' in r['result']['anim'])==won
 for name in ('arrival','start','result','tab','replay','reload'):
  if name not in r:continue
  info=r[name]
  assert all(v for _,v in info['hits']),(k,name,info['hits'])
  if name not in ('arrival','result'):assert not info['intro'] and not info['won']
 assert r.get('unchanged',True)
print('PASS',len(after),'cases')
