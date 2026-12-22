import json,sys,statistics
rows=list(map(json.loads,open(sys.argv[1])))
versions=list(dict.fromkeys(x['sha'] for x in rows))
assert len(versions)==2 and len(rows)==12
for r,s in [(10,3),(3,3),(10,1)]:
 group=[x for x in rows if x['r']==r and x['speed']==s]
 assert [x['sha'] for x in group]==versions+versions[::-1]
 assert len({x['history'] for x in group})==1
 assert all(not x['errors'] and x['frames']>0 for x in group)
 for sha in versions:
  tests=[x for x in group if x['sha']==sha]
  avg=lambda k:round(statistics.mean(x[k] for x in tests),4)
  count=lambda k:statistics.mean(x['changes'][k] for x in tests)
  print(r,s,sha[:8],{k:count(k) for k in tests[0]['changes']},{k:avg(k) for k in ['frames','p95','long','layout','style','script','task']})
  if sha==versions[1]:
   assert count('bossTrees')==0
   assert count('status')<statistics.mean(x['changes']['status'] for x in group if x['sha']==versions[0])
if len(sys.argv)>2:
 repeat=list(map(json.loads,open(sys.argv[2])))
 assert [x['sha'] for x in repeat]==versions[::-1]+versions
 combined=[x for x in rows if x['r']==10 and x['speed']==1]+repeat
 assert all(x['r']==10 and x['speed']==1 and not x['errors'] for x in combined)
 assert len({x['history'] for x in combined})==1
 for name,runs in [('repeat',repeat),('combined',combined)]:
  for sha in versions:
   group=[x for x in runs if x['sha']==sha]
   print(name,sha[:8],{k:round(statistics.mean(x[k] for x in group),4) for k in ['frames','p95','long','layout','script','task']},'status',statistics.mean(x['changes']['status'] for x in group))
