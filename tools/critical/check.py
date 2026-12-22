import sys,json,math
from collections import Counter
rows=list(map(json.loads,open(sys.argv[1])))
assert sorted((r['r'],r['speed'],r['fx'],r['reduced']) for r in rows)==[(3,1,True,False),(3,3,False,False),(3,3,True,False),(3,3,True,True),(14,3,True,False)]
total=Counter()
for r in rows:
 assert [r['win'],r['t']]==r['expected'] and not r['errors'] and not r['stale'] and r['frames']>0
 if not r['fx'] or r['reduced']:
  assert not r['changes'] and not r['sparks']
  continue
 assert any('2px' in x for x in r['styles']['damageImpact-IMG']['values'])
 if r['r']==3:
  assert r['sparks']==3 and '255, 189, 55' in r['flash']
  assert any('4px' in x for x in r['styles']['criticalImpact-IMG']['values'])
  assert sorted(b for k,b,t in r['changes'] if k=='criticalImpact')==[100,101,103]
 else:
  assert ['회복',153,2,104,True] in r['events'] and not r['sparks']
 for k,b,sec in r['changes']:
  duration=math.ceil((4 if k=='damageImpact' else 6)*math.sqrt(r['speed']))
  assert any(ek=='피해' and (k=='damageImpact' or crit) and v>0 and eb==b and -1.1<=sec*20-et<=duration+.1 for ek,et,eb,v,crit in r['events']),[r['r'],k,b,sec]
  total[k]+=1
print('PASS',len(rows),'runs',sum(r['frames'] for r in rows),'frames',sum(total.values()),dict(total))
