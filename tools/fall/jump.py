import sys,json
def rows(path):
 return list(map(json.loads,open(path)))
def outcome(r):
 return r['win'],r['t'],r['life'],r['history']
ref=rows(sys.argv[1])[0]
print('before coverage',len(set(x[0] for x in ref['samples'])))
for path in sys.argv[2:]:
 for r in rows(path):
  assert not r['errors'] and not r['stale'] and outcome(ref)==outcome(r) and [r['win'],r['t']]==r['expected']
  targets={id for t,id,side in r['events'] if side}
  if not r['fx'] or r['reduced']:targets=set()
  primary={x[0] for x in r['samples']}
  seen=[x[0] for x in r['observed']]
  painted=[x[0] for x in r['painted']]
  print(r['sha'][:8],r['fx'],r['reduced'],primary,seen,painted,targets-primary-set(painted))
  assert len(seen)==len(set(seen)) and sorted(seen)==sorted(painted)
  assert all(x[2]=='none' for x in r['painted'])
  assert not primary.intersection(seen) and primary.union(painted)==targets
