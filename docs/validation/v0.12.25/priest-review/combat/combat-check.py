# 9014a1f 기준 현행·개선안 C, 8시드×4등급×5상태×4전장 × 두 조건 검증
from pathlib import Path
import csv
from collections import Counter

here=Path(__file__).resolve().parent
arms=['live','C']
fields=['solo','packed','squad17','squad19']
phases=['pre1','post2','pre2','judge','plague']
seeds=[33001,33002,33004,33006,33013,33014,33026,33029]
pairs=[(s,g) for s in seeds for g in range(4)]
def read(arm):
    with (here/(arm+'.csv')).open(encoding='utf-8') as f:
        return [{k:v if k in ('arm','field','phase') else float(v or -1) for k,v in row.items()} for row in csv.DictReader(f)]

raw=[r for a in arms for r in read(a)]
runs={(r['arm'],r['field'],r['phase'],r['seed'],r['g']):r for r in raw}
assert len(raw)==len(runs)==1280
assert set(runs)=={(a,f,p,s,g) for a in arms for f in fields for p in phases for s,g in pairs}

def col(a,f,p,k):
    return [runs[a,f,p,s,g][k] for s,g in pairs]
def lower(x,y):
    return sum(i>j for i,j in zip(x,y))
def diff(x,y):
    return [lower(x,y),lower(y,x)]
for f in fields:
    print('전장',f)
    for p in phases:
        for key in ['seed','g','phase','mark','el','rune','abs','atk','job','targets']:
            assert col('live',f,p,key)==col('C',f,p,key)
        if p=='pre1':
            for s,g in pairs:
                assert dict(runs['live',f,p,s,g],arm='C')==runs['C',f,p,s,g]
        def stats(k):
            return tuple(int(sum(col(a,f,p,k))) for a in arms)
        print(p, {k:stats(k) for k in ['win','kills','total','basic','curse','judge','plague','poison','weak','mainHits','mainCasts'] if sum(stats(k))}, '승패 감소·증가',diff(*[col(a,f,p,'win') for a in arms]),'피해 감소·증가',diff(*[col(a,f,p,'total') for a in arms]))
    for a in arms:
        for p,q in [('pre1','post2'),('pre2','judge'),('pre2','plague')]:
            print(a,p,q,'전직 후 감소·증가',{k:diff(col(a,f,p,k),col(a,f,q,k)) for k in ['first','total','win']})
    for p in phases:
        for s,g in pairs:
            x,y=(runs[a,f,p,s,g] for a in arms)
            if x['win']!=y['win']:
                print('승패 반전',s,g,p,[(r['win'],r['total'],r['time']) for r in [x,y]])
