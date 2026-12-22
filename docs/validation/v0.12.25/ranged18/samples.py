"""Validate full seed coverage, optionally check generated snapshots, summarize controls."""
import json,csv,hashlib,sys
from pathlib import Path
rows=[json.loads(line) for line in sys.stdin]
directory=Path(sys.argv[1]) if len(sys.argv)>1 else None
ids=['02600','06200','04220','04202','24200','flex']
assert len(rows)==600 and {(x['id'],x['seed']) for x in rows}=={(i,s) for i in ids for s in range(73001,73101)}
table=csv.writer(sys.stdout,lineterminator='\n')
table.writerow('id,seeds,reached18,exact,reachedRanged,wonBefore,won,exactWonBefore,exactWon,inexactWon,firstDownWithin5,handUsed,exactHandUsed'.split(','))
for id in ids:
 a=[x for x in rows if x['id']==id]
 b=[x for x in a if x['r']==18]
 c=[x for x in b if x['exact']]
 for x in a:
  assert 1<=x['r']<=18
  if x['r']<18:
   assert set(x)=={'id','seed','r'}
   if directory:assert not (directory/id/(str(x['seed'])+'-18.json')).exists()
   continue
  assert x['goal']==id or id=='flex'
  assert x['exact']==(x['actual']==x['goal'])
  assert len(x['sha256'])==64
  if directory:
   blob=(directory/id/(str(x['seed'])+'-18.json')).read_bytes()
   assert hashlib.sha256(blob).hexdigest()==x['sha256']
   rec=json.loads(blob);s,w=rec['s'],rec['w']
   assert s['seed']==x['seed'] and s['mode']=='normal' and s['r']==w['r']==18 and s['nodes']==[] and s['pact']==None
   assert all(w[k]==v for k,v in x.items() if k not in ('id','seed','sha256'))
   assert ''.join(str(sum(1 for u in s['army'] if u['origin']==j)) for j in range(5))==w['actual']
 def won(v):return sum(x['win'] for x in v)
 def before(v):return sum(x['before'] for x in v)
 def used(v):return sum(x['handAction'] not in (None,'hold') for x in v)
 table.writerow([id,len(a),len(b),len(c),sum(x['front']==0 for x in b),before(b),won(b),before(c),won(c),won(b)-won(c),sum(x['firstDown'] is not None and x['firstDown']<=5 for x in b),used(b),used(c)])
