"""Account for preceding losses and entry lives. Never count an arrival as a victory."""
import sys,json
from pathlib import Path
from rank import load,get,options,plan,base,write

def track(src,dest):
    pick=json.loads((src/'selection.json').read_text())['pick']
    data=load(src,'test',pick)
    out=[]
    for lead in ('L','A'):
        for arm in sorted(options('test',lead,pick)):
            paths=[]
            for g in plan['groups']:
                for seed,rows in data[lead,g].items():
                    v=get(rows,arm)
                    # The first 4 entries are common, including for pre-21 eliminations.
                    ws=rows[base]['w'][:4]+[w for w in v['w'] if w[0]>=21]
                    paths.append((v,{w[0]:w for w in ws}))
            for j in range(17,61):
                at=[(v,b) for v,b in paths if j in b]
                if not at:continue
                for key,select in [('all',lambda v,b:True),
                                   ('loss',lambda v,b:not b[j][2]),
                                   ('out',lambda v,b:v['r']==j and not v['clear'])]:
                    group=[b for v,b in at if select(v,b)]
                    if not group:continue
                    ws=[b[j] for b in group]
                    n=len(ws)
                    assert key!='out' or all((j==60 or w[4]==1) and not w[2] for w in ws)
                    out.append(dict(lead=lead,arm=arm,r=j,scope=key,n=n,
                        win=sum(w[2] for w in ws),noKill=sum(w[8] is None for w in ws),
                        beforeKill=sum(w[7] is not None and (w[8] is None or w[7]<w[8]) for w in ws),
                        noKillLoss=sum(w[8] is None and not w[2] for w in ws),
                        **{f'life{i}':sum(w[4]==i for w in ws) for i in (1,2,3)},
                        **{f'lost{i}':sum(not b[i][2] for b in group) if i<j else None
                           for i in range(17,60)}))
    write(dest/'lives.csv',out)
if __name__=='__main__':track(*map(Path,sys.argv[1:]))
