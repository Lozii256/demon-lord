"""Within-seed outcomes when F or F2 is used only in the 18th battle."""
from pathlib import Path
from detail import read
from analyze import short,write
from collections import defaultdict
import sys

def carry(src,dest):
    by=defaultdict(list)
    source=read(src,'carry')
    tests=read(src,'second')
    assert len(source)==len(tests)==300
    paths=0
    for x,t in zip(source,tests):
        assert (x['id'],x['seed'])==(t['id'],t['seed'])
        rows=x['rows']
        assert set(rows)==({'A','AF','AF2'} if t['tests'] else {'A'})
        base=rows['A']
        assert (base['w'][1] if base['r']>=18 else None)==t['w']
        for k,v in rows.items():
            paths+=1
            assert len(v['w'])==max(0,v['r']-16) and v['w'][:1]==base['w'][:1]
            if t['tests']:
                assert short(v['w'][1])==t['tests'][k]
            for j,w in enumerate(v['w'],17):
                assert w[0]==j and (not w[40] or j==18 and k!='A') and not w[41]
                assert w[21]==int(j<=19 and w[44] and not w[27])
        for g in (x['id'],'all'):
            by[g].append(rows)
    table=[]
    for g,records in sorted(by.items()):
        for k in ['A','AF','AF2']:
            routes=[x.get(k,x['A']) for x in records]
            d=dict(group=g,arm=k,n=len(records),eligible=sum(len(x)>1 for x in records),
                   clear=sum(r['clear'] for r in routes),peak=max(r['r'] for r in routes))
            for j in (18,19,20,21,23,25,26,30,40,50,60):
                d['r'+str(j)]=sum(r['r']>=j for r in routes)
                d['win'+str(j)]=sum(r['w'][j-17][2] for r in routes if r['r']>=j)
                for ref in ('A','AF'):
                    pairs=[(r['r'],x.get(ref,x['A'])['r']) for r,x in zip(routes,records)]
                    d[f'gain{j}vs{ref}']=sum(a>=j>b for a,b in pairs)
                    d[f'drop{j}vs{ref}']=sum(b>=j>a for a,b in pairs)
            table.append(d)
    write(dest,'carry',table)
    print('Carry: matched 300 starts,',paths,'paths')
if __name__=='__main__':
    carry(*map(Path,sys.argv[1:]))
