"""2성·3성 분리 탐색 통과 후보의 시드별 민감도와 17R 탈락 조건을 원자료로 재집계한다."""
from audit import *
from collections import defaultdict
train=Path(sys.argv[1])/'train'
fails=defaultdict(list)
injury=defaultdict(list)
for stage,seeds in list(sets.items())[:3]:
 ref=guards(data(train/'current'/(stage+'.jsonl')),'current',seeds)
 for n in grid:
  if not n.startswith('s'):continue
  g=guards(data(train/n/(stage+'.jsonl')),n,seeds)
  for k,r in g.items():
   f,s,a,p=k
   if p in ('pre1','pre2'):continue
   if f.startswith('squad'):
    if ref[k]['win']>r['win']:fails[k].append((n,r['mark'],ref[k]['total'],r['total'],ref[k]['teamKills'],r['teamKills']))
   else:
    before=g[f,s,a,'pre1' if p=='post2' else 'pre2']
    if r['total']<before['total'] or r['first']<before['first']:
     injury[(f,s,a,p,r['mark'])].append((n,before['first'],r['first'],before['total'],r['total']))
for k,v in fails.items():print('승→패',k,v)
for k,v in injury.items():print('전직 손실',k,v)
print('승→패·전직 손실 합계',sum(map(len,fails.values())),sum(map(len,injury.values())))
names=['p13','s13','s14']
assert sorted(set(x[0] for row in fails.values() for x in row))==sorted(set(grid)-set(names)-{'current'})
d={n:{k:data(train/n/(k+'.jsonl')) for k in policy+builds} for n in names}
def fixed(n):
 with (train/n/'replay.csv').open() as fp:return list(csv.DictReader(fp))
share={n:replay(fixed(n)) for n in names}
loso=[]
for remove in [None,*range(51001,51021)]:
 scores={}
 for n in names:
  m=metric({k:{x['seed']:x for x in rows if x['seed']!=remove} for k,rows in d[n].items()})
  scores[n]=distance(dict(m,share=share[n]))
 loso.append(min(names[1:],key=scores.get))
 if remove is None or loso[-1]!='s14':print(remove,scores)
print('동일 시드 한 블록씩 제외',Counter(loso[1:]))
for n in ['s13','s14']:
 a={t:{r['seed']:r['win'] for r in d['p13'][t]} for t in d[n]}
 y={t:[(r['seed'],r['win']) for r in d[n][t] if a[t][r['seed']]!=r['win']] for t in d[n]}
 print(n,'P13 대비 변경된 승패',{k:v for k,v in y.items() if v})
 b=fixed(n)
 q=fixed('p13')
 print(n,'94 P13 비교 결과 달라진 재전 수',sum(x!=y for x,y in zip(b,q)),'승→패',sum(x['win']<y['win'] for x,y in zip(b,q)),'패→승',sum(x['win']>y['win'] for x,y in zip(b,q)))
