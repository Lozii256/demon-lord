import json,sys,statistics as st,itertools
from collections import Counter
rows=[json.loads(l) for l in open(sys.argv[1])]
assert len(rows)==72 and len({(r['seed'],r['build'],len(r['nodes'])) for r in rows})==72
print('조합,노드,첫3성도달,첫3성중앙R,특화도달,목표달성,20R진입,40R진입,60R완주')
for b in ['four12','four02','mix4']:
 for n in [0,2,4,8]:
  group=[r for r in rows if r['build']==b and len(r['nodes'])==n]
  assert sorted(x['seed'] for x in group)==[1,2,3,71001,71002,71003]
  f=[r['first3'] for r in group if r['first3']]
  print(b,n,len(f),st.median(f) if f else '-',sum(bool(x['firstSpec']) for x in group),sum(bool(x['firstGoal']) for x in group),sum(x['r']>=20 for x in group),sum(x['r']>=40 for x in group),sum(x['win'] for x in group),sep=',')
for n in [0,2,4,8]:
 g=[r for r in rows if len(r['nodes'])==n]
 print(n, sum(x['win'] for x in g),sum(x['first3'] is not None for x in g),sum(bool(x['firstSpec']) for x in g),Counter(u[3] for r in g for u in r.get('at18',[]) if u[2]==3),file=sys.stderr)
