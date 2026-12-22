import sys,json,math
from collections import Counter
rows=list(map(json.loads,open(sys.argv[1])))
assert sorted((r['r'],r['speed'],r['fx'],r['reduced']) for r in rows)==[(6,1,True,False),(6,3,False,False),(6,3,True,False),(6,3,True,True),(11,1,True,False),(11,3,True,False)]
total=Counter()
for r in rows:
 assert [r['win'],r['t']]==r['expected'] and not r['errors'] and not r['stale'] and r['frames']>0
 if not r['fx'] or r['reduced']:
  assert not r['changes']
  continue
 style=r['styles']
 assert '255, 151, 133' in style['damageImpact'][3][1]
 assert '139, 255, 212' in style['mendImpact'][2][1]
 assert '140, 250, 255' in style['shieldImpact'][1][1]
 for k,b,sec in r['changes']:
  source={'shieldImpact':['보호막 흡수'],'damageImpact':['피해'],'mendImpact':['회복','흡수']}[k]
  # Playback time is displayed rounded to tenths of a second (two ticks).
  duration=math.ceil((4 if k=='damageImpact' else 6)*math.sqrt(r['speed']))
  assert any(ek in source and eb==b and -1.1<=sec*20-et<=duration+.1 for ek,et,eb,v in r['events']),[r['r'],k,b,sec]
  total[k]+=1
print('PASS',len(rows),'runs',sum(r['frames'] for r in rows),'frames',sum(total.values()),dict(total))
