from pathlib import Path
import json,statistics,collections
root=Path(__file__).parent
read=lambda p:list(map(json.loads,p.read_text().splitlines()))
a=read(root/'pairs.jsonl')
key=lambda x:(x['seed'],x['pact'],x['focus'])
b={key(x):18 not in x['loss'] for x in read(root.parent/'front-path/check.jsonl') if x['seed'] in (93002,93005) and x['r']>=18}
assert len(a)==len(b) and {key(x):x['win'] for x in a}==b
for win in (True,False):
 g=[x for x in a if x['win']==win]
 print(win,len(g),sum(x['exact'] for x in g),sum(x['before'] for x in g),collections.Counter(x['handAction'] for x in g))
 print({k:statistics.median(x[k] for x in g) for k in ('down','heal','enemyKilled','t')})
