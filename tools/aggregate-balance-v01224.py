"""Verify campaign coverage; report pilot and final summary with conditional losses."""
import csv,glob,json,statistics as S,collections as C,sys,pathlib
src,out=map(pathlib.Path,sys.argv[1:3]);out.mkdir(parents=True,exist_ok=True)
plan=json.loads(pathlib.Path('tools/balance-v01224-plan.json').read_text())
groups=C.defaultdict(list); bots=C.defaultdict(list)
builds=['six'+str(a) for a in range(5)]+['four'+str(a)+str(b) for a in range(5) for b in range(a+1,5)]+['mix'+str(a) for a in range(5)]
for p in sorted(src.glob('*.jsonl')):
 variant,kind,*rest=p.stem.split('-')
 for line in p.open():
  r=json.loads(line);assert not r['nodes'] and r['pact'] is None
  assert r['r']<= (30 if r['mode']=='easy' else 60)
  if kind=='comp':
   assert r['mode']=='normal' and len(r['waves'])==r['r']
   assert r['losses']==[w['r'] for w in r['waves'] if not w['win']]
   assert r['win']==(r['r']==60 and r['waves'][-1]['win'])
   groups[variant,r['build']].append(r)
  else:bots[r['mode'],r['policy']].append(r)
def stat(keys,rs):
 d=dict(zip(['variant','group'],keys))
 d.update(n=len(rs),wins=sum(r['win'] for r in rs),median=S.median(r['r'] for r in rs),exact=sum(r['waves'][-1]['exact'] for r in rs),reversals=sum(r['reversed'] for r in rs))
 for n in (20,40,60):
  reached=sum(r['r']>=n for r in rs);loss=sum(n in r['losses'] for r in rs)
  d.update({f'R{n}_reached':reached,f'R{n}_losses':loss,f'R{n}_loss_pct':round(100*loss/reached,3) if reached else None,f'R{n}_terminal':sum(r['r']==n and not r['win'] for r in rs)})
 return d
variants=plan['variants'].keys() if plan['phase']=='pilot' else ['final']
seedN=plan['pilotSeeds'] if plan['phase']=='pilot' else 100
assert set(groups)=={(v,b) for v in variants for b in builds}
summary=[]
for v in variants:
 allrows=[]
 for b in builds:
  rs=groups[v,b];assert sorted(r['seed'] for r in rs)==list(range(1,seedN+1)),(v,b)
  summary.append(stat((v,b),rs));allrows.extend(rs)
 summary.append(stat((v,'ALL'),allrows))
def write(name,x):
 with (out/name).open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(x[0]));w.writeheader();w.writerows(x)
write('candidates.csv',summary)
if plan['phase']=='final':
 assert set(bots)=={(m,p) for m in ('easy','normal') for p in ('simple','regular','expert')}
 bsummary=[]
 for (mode,policy),rs in sorted(bots.items()):
  assert sorted(r['seed'] for r in rs)==list(range(1,101))
  bsummary.append(dict(mode=mode,policy=policy,n=len(rs),wins=sum(r['win'] for r in rs),median=S.median(r['r'] for r in rs),fail_median=S.median([r['r'] for r in rs if not r['win']]) if any(not r['win'] for r in rs) else None,rev=sum(r['reversed'] for r in rs),hearts0=sum(r['life']==0 for r in rs),hearts1=sum(r['life']==1 for r in rs),hearts2=sum(r['life']==2 for r in rs),hearts3=sum(r['life']==3 for r in rs)))
 write('bots-summary.csv',bsummary)
for r in summary:
 if r['group']=='ALL':print(r)
