"""Reuse only known seeds in round two. Rank by worst *group*, not pooled victories."""
import json,sys
from pathlib import Path
from fractions import Fraction
from score import axes,grid,stats,here,spec,save,base,load
second=json.loads((here/'multi.json').read_text())
groups=list(second['fit'])
def select_multi(src,out):
    data=load(src/'training.jsonl.xz')+load(src/'multi.jsonl.xz')
    prior=load(src/'holdout.jsonl.xz')
    def index(rows):
        arr={(x['goal'],x['seed']):x for x in rows}
        assert len(arr)==len(rows)
        return arr
    new=index([x for x in data if x['goal']!='04400'])
    seen=index([x for x in prior if x['goal'] in groups[1:] and x['goal']==x['actual']])
    assert new.keys()==seen.keys()
    for k,row in new.items():
        for arm,r in seen[k]['rows'].items():
            assert r==row['rows'][arm]
    assert len(index(data))==235
    for x in data:
        assert x['actual']==x['goal'] and x['allRanged'] and list(x['rows'])==list(grid)
    lo,hi=spec['experimentalWinBand']
    tab=[]
    for c,z in grid.items():
        a=[stats([x for x in data if x['goal']==g],c) for g in groups]
        ratios=[Fraction(100*v['wins'],v['n']) for v in a]
        gaps=[max(0,lo-v,v-hi) for v in ratios]
        steps=[axis.index(t) for axis,t in zip(axes,z)]
        lost=sum(v['loss'] for v in a)
        key=(lost,max(gaps),sum(gaps),sum(steps),max(steps),c)
        row=dict(id=c,lost=lost,maxGap=round(float(max(gaps)),3),sumGap=round(float(sum(gaps)),3),steps=sum(steps))
        for g,v in zip(groups,a):
            for k in ('n','wins','pct','dead5','casts','timeMed'):row[g+'_'+k]=v[k]
        tab.append((key,row))
    ranked=[x for _,x in sorted(tab)]
    save(out/'multi.csv',ranked)
    picked=ranked[0]['id']
    assert picked!=base
    (out/'multi-selected.json').write_text(json.dumps({'common':picked})+'\n')
    return picked
if __name__=='__main__':
    print(select_multi(Path(sys.argv[1]),Path(sys.argv[2])))
