import json,sys
rows=list(map(json.loads,open(sys.argv[1])))
assert sorted((r['r'],r['speed'],r['fx'],r['reduced']) for r in rows)==[(2,1,True,False),(2,3,False,False),(2,3,True,False),(2,3,True,True),(14,3,True,False)]
for r in rows:
 assert [r['win'],r['t']]==r['expected'] and not r['errors'] and not r['stale'] and r['frames']>0
 deaths={i:t for t,i,side in r['events'] if side}
 seen=set()
 for i,time,opacity,bar,hidden,pointer,progress,sparks in r['samples']:
  age=float(progress)*8
  assert i in deaths and 0<=age<8 and not bar and not hidden and sparks and pointer=='none'
  assert abs(opacity-1+float(progress))<.0001
  assert abs(min(r['t']*20,deaths[i]+age)-time*20)<=1.01,(i,time,age)
  seen.add(i)
 print(r['r'],r['speed'],r['fx'],r['reduced'],len(seen),len(deaths),r['frames'],len(r['samples']),r['peak'],len(r['ally']))
 if r['fx'] and not r['reduced']:
  assert seen==set(deaths)
  if r['r']==2:assert r['peak']>=2
  if r['r']==14:assert r['ally']
 else:assert not seen
if len(sys.argv)>2:
 def outcome(r):return tuple(r[k] for k in ('r','speed','fx','reduced','win','life','t','history'))
 assert sorted(map(outcome,rows))==sorted(map(outcome,map(json.loads,open(sys.argv[2]))))
 print('same results')
