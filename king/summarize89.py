"""Summarize paired audit89 JSONL shards. Run with the parent of old, candidate, low, high."""
import csv
import json
import statistics as st
import sys
from pathlib import Path

root = Path(sys.argv[1])
modes = {'easy':30,'normal':60,'hard':90}
policies = ['grade','kin','balance']
grades = ['일반','고급','희귀','전설','신화']
versions = {'old':'0.8.8','candidate':'실험 ×0.80','low':'실험 ×0.70','high':'0.8.9 ×0.84'}
summary, overview, records = [], [], []
keys = ['버전','난이도','정책']
def save(name, lines):
    with (root/name).open('w',encoding='utf-8-sig',newline='') as f:
        out = csv.DictWriter(f,lineterminator='\n',fieldnames=list(lines[0]))
        out.writeheader()
        out.writerows(lines)

def stats(items):
    return {name+' '+label:round(fn(v),5) if v else ''
            for name,v in items.items() for label,fn in [('평균',st.mean),('중앙값',st.median)]}

for folder,version in versions.items():
    runs = [json.loads(line) for path in sorted((root/folder).glob('[0-9]*')) for line in path.read_text().splitlines()]
    assert len(runs)==900
    assert {(r['mode'],r['policy'],r['seed']) for r in runs}=={(m,p,s) for m in modes for p in policies for s in range(7001,7101)}
    for r in runs:
        if r['clear']: assert r['round']==modes[r['mode']]
        for t in r['points']:
            metrics = {'소환':t['draw'],'성공':t['units'],'성공률%':t['success']*100,
                       **dict(zip(grades,t['grades'])),
                       **{g+'%':n*100/t['units'] if t['units'] else None for g,n in zip(grades,t['grades'])},
                       '강화':t['feeds'],'동족 전체':t['kin'],'동족만':t['kin']-t['match'],'동족+각인':t['match'],
                       '교체':t['swaps'],'2성':t['two'],'3성':t['three'],'첫3성R':t['first'],'MP':t['mp'],
                       '보스승리%':100*t['boss'],'도달자최종완주%':100*r['clear']}
            assert sum(t['grades'])==t['units'] and t['match']<=t['kin']<=t['feeds']
            t['metrics']=metrics
            records.append(dict(zip(keys,[version,r['mode'],r['policy']]))|{'시드':r['seed'],'R':t['round'],**metrics})
    for mode in [*modes,'all']:
        for policy in [*policies,'all']:
            group = [r for r in runs if (mode=='all' or mode==r['mode']) and (policy=='all' or policy==r['policy'])]
            header = dict(zip(keys,[version,mode,policy]))|{'시작':len(group)}
            first=[r['first'] for r in group if r['first']]
            overview.append(header|{'3성달성':len(first)}|stats({'첫3성R':first,'종료R':[r['round'] for r in group],'완주율%':[r['clear']*100 for r in group]}))
            for wave in [5,10,20,30,40,60,90]:
                pts = [t['metrics'] for r in group for t in r['points'] if t['round']==wave]
                if not pts: continue
                columns = {k:[d[k] for d in pts if d[k] is not None] for k in pts[0]}
                summary.append(header|{'R':wave,'도달':len(pts),'첫3성표본':len(columns['첫3성R']),
                    '시작대비승리%':round(sum(columns['보스승리%'])/len(group),5)}|stats(columns))
save('balance-089.csv',summary)
save('compare-089.csv',overview)
save('seeds-089.csv',records)
