"""python3 tools/qa27/timing-summary.py DIR > summary.json"""
import gzip, json, sys
from pathlib import Path
src=Path('docs/validation/v0.12.27')
def archive(name):
    with gzip.open(src/(name+'.jsonl.gz'),'rt') as f:
        return list(map(json.loads,f))
rows=[json.loads(line) for file in sorted(Path(sys.argv[1]).glob('*.jsonl')) for line in file.read_text().splitlines()]
assert len(rows)==180
db={(x['mode'],x['seed'],x['timing']):x for x in rows}
assert len(db)==180
for x in archive('strategy'):
    db[x['mode'],x['seed'],'early']=x
out={}
for mode,start,end in [('normal',1,100),('normal',401,430),('easy',1,20)]:
    pairs=[(db[mode,n,'early'],db[mode,n,'reserve']) for n in range(start,end+1)]
    result={'gain':[],'loss':[]}
    for a,b in pairs:
        assert a['seed']==b['seed'] and a['policy']==b['policy']=='expert'
        assert a['nodes']==b['nodes']==[] and a["pact"] is None and b["pact"] is None
        if a['win']!=b['win']:result['gain' if b['win'] else 'loss'].append(a['seed'])
        for r,dead,life,early,key in b['windows']:
            protect=[20,30] if mode=='easy' else [10,20,40,55,60]
            assert key==('hold' if dead==0 and life>1 and r not in protect else early)
    for label,runs in zip(['early','reserve'],zip(*pairs)):
        summary={k:sum(x[k] for x in runs) for k in ['win','spent','holds','life']}
        for r in ([18,19,20,40,55,60] if mode=='normal' else [20,30]):
            reached=[x for x in runs if x['r']>=r]
            summary[r]=[len(reached),sum(r not in x['losses'] for x in reached),sum(any(i==r and k!='hold' for i,k in x['handActions']) for x in reached)]
        result[label]=summary
    out[mode+str(start)]=result
data=archive('after')+archive('holdout')
for policy in ['simple','regular','expert']:
    stones=[x['stones'] for x in sorted(data,key=lambda x:x['seed']) if x['mode']=='normal' and x['policy']==policy]
    assert len(stones)==200
    runs={}
    for target in [430,560,570,580,1800]:
        ns=[]
        for i in range(200):
            bank=n=0
            while bank<target:
                bank+=stones[(i+n)%200]
                n+=1
            ns.append(n)
        runs[target]=sorted(ns)[99]
    out[policy]=runs
print(json.dumps(out,ensure_ascii=False,indent=2))
