from collections import Counter
import sys,json,math
for file in sys.argv[1:]:
 for line in open(file):
  x=json.loads(line)
  key={'shieldImpact':['보호막 흡수'],'damageImpact':['피해'],'mendImpact':['회복','흡수']}
  mismatches=[]
  for k,b,sec in x['changes']:
   if k not in key:continue
   if not any(ek in key[k] and eb==b and -1.1<=sec*20-et<=math.ceil((4 if k=='damageImpact' else 6)*math.sqrt(x['speed']))+.1 for ek,et,eb,v in x['events']):mismatches.append((k,b,sec))
  print(x['r'],x['speed'],x['fx'],x['reduced'],x['frames'],x['expected'],x['win'],x['t'],x['stale'],x['errors'],Counter(z[0] for z in x['changes']),len(mismatches),mismatches[:3])
