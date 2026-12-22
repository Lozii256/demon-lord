from pathlib import Path
from fractions import Fraction as F
import csv,json,lzma,itertools
from statistics import median
p=Path('docs/validation/v0.12.25/ranged18')
def load(key):return list(map(json.loads,lzma.open(p/(key+'.jsonl.xz'))))
def table(key):return list(csv.DictReader((p/(key+'.csv')).open()))
groups=['04400','02600','06200']; base='d0h0k0'; A='d30h2k15'; B='d40h2k0'
def index(data,key='goal'):
 a={(r[key],r['seed']):r for r in data};assert len(a)==len(data);return a
data=load('training')+load('multi')
assert len(index(data))==235 and all(r['actual']==r['goal'] and r['allRanged'] and len(r['rows'])==90 for r in data)
assert all((1<=r['seed']<=100 or 71001<=r['seed']<=71100) if r['goal']=='04400' else 73001<=r['seed']<=73100 for r in data)
scores=[]
for d,h,k in itertools.product(range(6),range(3),range(5)):
 arm=f'd{d*10}h{h}k{k*15}'
 lost=sum(r['rows'][base]['win'] and not r['rows'][arm]['win'] for r in data)
 gaps=[];wins=[]
 for g in groups:
  xs=[r['rows'][arm] for r in data if r['goal']==g]
  wins.append(sum(x['win'] for x in xs));q=F(wins[-1]*100,len(xs));gaps.append(max(0,q-55,45-q))
 scores.append((lost,max(gaps),sum(gaps),d+h+k,max(d,h,k),arm,wins))
scores.sort()
assert scores[0][5]==B==json.load((p/'multi-selected.json').open())['common']
assert len(table('multi'))==len(scores)==90
for r,z in zip(table('multi'),scores):
 assert r['id']==z[5] and int(r['lost'])==z[0] and float(r['maxGap'])==round(float(z[1]),3) and float(r['sumGap'])==round(float(z[2]),3)
 assert [int(r[g+'_wins']) for g in groups]==z[6]
print('ranking',scores[0],len(scores))
X=index(load('cross-b')); H=index([x for x in load('holdout') if x['goal']!='04400'])
assert X.keys()==H.keys()
for key,x in X.items():
 assert x['rows'][base]==H[key]['rows'][base] and x['allRanged']==H[key]['allRanged']
 assert 73001<=x['seed']<=73100
mixed=[x for x in X.values() if not x['allRanged']]
assert len(mixed)==415
print('mixed',len(mixed),'of',len(X),'broad pre/post',sum(x['rows'][base]['win'] for x in mixed),sum(x['rows'][B]['win'] for x in mixed))
for row in table('cross-b'):
 xs=[x for x in X.values() if x['goal']==row['goal'] and (row['subset']=='all' or row['subset']=='exact' and x['actual']==x['goal'] or row['subset']=='mixed' and not x['allRanged'])]
 def choice(x):return base if row['scope']=='base' or row['scope']=='ranged' and not x['allRanged'] else B
 ys=[x['rows'][choice(x)] for x in xs]
 assert len(ys)==int(row['n']) and sum(v['win'] for v in ys)==int(row['wins']) and sum(v['alive'] for v in ys)==int(row['survivors'])
 if row['subset']=='mixed' and row['scope']=='ranged':assert all(x['rows'][base]==y for x,y in zip(xs,ys))
P=index(load('fresh-base'),'id'); Q=index(load('fresh')); C=index(load('fresh-campaign')); assert P.keys()==C.keys()==set(itertools.product(groups,range(74001,74101)))
assert Q.keys()=={k for k,r in P.items() if r.get('exact')}
for key in C:
 row=C[key]; assert list(row['rows'])==[base,A,B]
 for c in [base,A,B]:
  z=row['rows'][c]
  w=z['rounds'][1]
  if not z['active']:assert z==row['rows'][base]
  assert bool(w)==(P[key]['r']==18)
  if key in Q:
   f=Q[key]['rows'][c]
   assert [f[k] for k in ('win','handAction','damage','taken','heal','t')]==[w[j] for j in (2,4,7,8,9,10)]
   if c==base:assert all(f[k]==P[key][k] for k in ('win','before','handAction','damage','taken','heal','t','firstDown','absorbed'))
for g in groups:
 for c in [base,A,B]:
  x=next(t for t in table('fresh') if t['goal']==g and t['id']==c)
  y=next(t for t in table('fresh-campaign') if t['goal']==g and t['id']==c)
  f=[r['rows'][c] for r in Q.values() if r['goal']==g]
  q=[r['rows'][c] for r in C.values() if r['goal']==g]
  a=[len(f),sum(r['win'] for r in f),sum(r['firstDown']!=None and r['firstDown']<=5 for r in f)]
  assert a==[int(x[k])for k in ('n','wins','dead5')]
  b=[sum(r['active'] for r in q),sum(r['r']>=18 for r in q),sum(bool(r['rounds'][1] and r['rounds'][1][2])for r in q),sum(bool(r['rounds'][2] and r['rounds'][2][2])for r in q),sum(r['r']>=20 for r in q),sum(bool(r['rounds'][3] and r['rounds'][3][2])for r in q),sum(r['win']for r in q)]
  assert b==[int(y[k]) for k in ('active','reach18','win18','win19','reach20','win20','clear')]
  print(g,c,a,b)
