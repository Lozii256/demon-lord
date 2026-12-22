"""Reconcile unmodified positions with archived grid rows, tabulate swaps and outcomes."""
from statistics import median
import csv, json, lzma, sys
from pathlib import Path
rows=list(map(json.loads,sys.stdin))
p=Path('docs/validation/v0.12.25/ranged18')
assert len(rows)==len({x['seed'] for x in rows})==213
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow('set,swaps,variant,n,wins,preHand,gain,loss,firstDown5,safer5,worse5,healerFirst,firstKillN,killBeforeFirst,alive,healMed,damageMed,timeMed'.split(','))
def early(r):return r['firstDown']!=None and r['firstDown']<=5
def first(r):return r['firstKill']!=None and (r['firstDown']==None or r['firstKill']<r['firstDown'])
for label,count in [('training',140),('holdout',73),('both',213)]:
 group=[x for x in rows if label=='both' or x['label']==label]
 assert len(group)==count
 if label!='both':
  refs={x['seed']:x['rows'] for x in map(json.loads,lzma.open(p/(label+'.jsonl.xz'))) if x['goal']=='04400'}
  assert set(refs)=={x['seed'] for x in group}
  for x in group:
   for i,key in [(0,'d0h0k0'),(2,'d30h2k15')]:
    assert {k:v for k,v in x['arms'][i].items() if k!='healerFirst'}=={k:v for k,v in refs[x['seed']][key].items() if k!='casts'}
 for swaps in ['all','moved','one','two']:
  data=[x for x in group if swaps=='all' or swaps=='moved' and x['plan'] or len(x['plan'])=={'one':1,'two':2}.get(swaps)]
  if not data:continue
  for i,arm in enumerate(['base','baseSwap','d30h2k15','d30h2k15Swap']):
   arr=[x['arms'][i] for x in data]
   pairs=[(x['arms'][i-i%2],x['arms'][i]) for x in data]
   out.writerow([label,swaps,arm,len(data),sum(a['win'] for a in arr),sum(a['before'] for a in arr),
     sum(not a['win'] and b['win'] for a,b in pairs),sum(a['win'] and not b['win'] for a,b in pairs),
     sum(map(early,arr)),sum(early(a) and not early(b) for a,b in pairs),sum(not early(a) and early(b) for a,b in pairs),
     sum(a['healerFirst'] for a in arr),sum(a['firstKill']!=None for a in arr),sum(map(first,arr)),sum(a['alive'] for a in arr),
     *(round(median(x[k] for x in arr),3) for k in ['heal','damage','t'])])
