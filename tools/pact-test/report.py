import json,sys,itertools
rows=[json.loads(x) for x in open(sys.argv[1])]
assert len(rows)==162 and len({(x['seed'],x['id'],x['pact']) for x in rows})==162
print('pact,build,runs,battles,eligible,first3,spec,reach20,reach30,reach40,clear')
for pact in dict.fromkeys(x['pact'] for x in rows):
 for b in ['four12','four02','mix4','all']:
  g=[x for x in rows if x['pact']==pact and b in [x['id'],'all']]
  assert len(g)==(18 if b=='all' else 6)
  print(pact,b,len(g),sum(x['r'] for x in g),sum(c!='0' for x in g for c in x['counts']),sum(bool(x['stars']) for x in g),sum(bool(x['spec']) for x in g),*[sum(x['r']>=r for x in g) for r in (20,30,40)],sum(x['win'] for x in g),sep=',')
