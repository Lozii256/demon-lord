"""Usage: python3 tools/qa26/summary.py <directory containing the six JSONL files and probes.jsonl>"""
import sys, json, statistics, collections
from pathlib import Path
root=Path(sys.argv[1])
def rows(name):
 return [json.loads(line) for line in (root/(name+'.jsonl')).read_text().splitlines()]
output={}
bykey={}
for mode,final in [('easy',30),('normal',60)]:
 for policy in ['simple','regular','expert']:
  key=mode+'-'+policy
  a=rows(key)
  assert [x['seed'] for x in a]==list(range(1,101))
  for x in a:
   assert x['mode']==mode and x['policy']==policy and x['r']==x['fights']<=final and x['nodes']==[] and not x['pact']
   assert x['win']==(x['r']==final and final not in x['losses'])
   assert x['spent']+x['holds']==len(x['handActions'])
   bykey[mode,policy,x['seed']]=x
  sums={k:sum(x[k] for x in a) for k in ['win','fights','spent','reversed','holds','lossBefore']}
  end=collections.Counter(x['r'] for x in a if not x['win'])
  lost=collections.Counter(r for x in a for r in x['losses'])
  used=collections.Counter(k for x in a for r,k in x['handActions'])
  success=collections.Counter(k for x in a for r,k in x['handActions'] if r in x['reversals'])
  stage={r:dict(reached=sum(x['r']>=r for x in a),lost=lost[r],ended=end[r]) for r in range(1,final+1)}
  output[key]=dict(**sums,median=statistics.median(x['r'] for x in a),last=stage[final],spare=sum(x['life']>0 and not x['win'] for x in a),used=used,success=success,top_losses=lost.most_common(6),top_ends=end.most_common(6),rounds=stage)
data=rows('probes')
counts=collections.defaultdict(lambda:[0,0,0,0])
seen=set()
for x in data:
 key=(x['mode'],x['policy'],x['seed'])
 assert [x['r'],x['pick']] in bykey[key]['handActions']
 assert (*key,x['r']) not in seen
 seen.add((*key,x['r']))
 for power,alts in x['options'].items():
  ref=alts['base']
  for study,res in alts.items():
   if study=='base':continue
   row=counts[study]
   row[0]+=1;row[1]+=int(res!=ref);row[2]+=int(res[0] and not ref[0]);row[3]+=int(ref[0] and not res[0])
assert sum(len(a['handActions']) for k,a in bykey.items() if k[2]<=6)==len(data)
assert len(counts)==15
print(json.dumps(dict(cohorts=output,crises=len(data),studies=counts),ensure_ascii=False,indent=2))
