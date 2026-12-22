"""Rank only the frozen training set. Holdout rows are never used in selection."""
from pathlib import Path
from itertools import product
from statistics import median
import lzma, json, csv, sys

here=Path(__file__).resolve().parent
spec=json.loads((here/'plan.json').read_text())
axes=[spec[x] for x in ('defense','healing','offense')]
grid={f'd{d}h{h}k{k}':(d,h,k) for d,h,k in product(*axes)}
base=next(iter(grid))
def singles(c):
    return sum(n!=0 for n in grid[c])<=1
def load(p):
    with (lzma.open(p,'rt') if str(p).endswith('.xz') else open(p)) as f:
        return [json.loads(x) for x in f]
def save(p,rows):
    with open(p,'w') as out:
        w=csv.DictWriter(out,fieldnames=rows[0],lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
def stats(rows,arm,scope='broad'):
    def get(x):
        return x['rows'][arm if scope=='broad' or x['allRanged'] else base]
    xs=list(map(get,rows))
    wins=sum(x['win'] for x in xs)
    n=len(xs)
    gains=sum(not x['rows'][base]['win'] and get(x)['win'] for x in rows)
    lost=sum(x['rows'][base]['win'] and not get(x)['win'] for x in rows)
    assert wins==sum(x['rows'][base]['win'] for x in rows)+gains-lost
    def med(k):
        v=[x[k] for x in xs if x[k]!=None]
        return round(median(v),3) if v else ''
    d,h,k=grid[arm]
    return dict(id=arm,defensePct=d,healSteps=h,elfDamagePct=k,n=n,wins=wins,pct=round(100*wins/n,2),
        gain=gains,loss=lost,preHand=sum(x['before'] for x in xs),uses=sum(x['handAction'] not in (None,'hold') for x in xs),
        dead5=sum(x['firstDown'] is not None and x['firstDown']<=5 for x in xs),
        firstLossN=sum(x['firstDown']!=None for x in xs),firstLossMed=med('firstDown'),
        firstKillN=sum(x['firstKill']!=None for x in xs),firstKillMed=med('firstKill'),
        killBeforeLoss=sum(x['firstKill']!=None and (x['firstDown']==None or x['firstKill']<x['firstDown']) for x in xs),
        survivors=sum(x['alive'] for x in xs),killMed=med('kills'),casts=sum(x['casts'] for x in xs),
        healMed=med('heal'),absorbedMed=med('absorbed'),damageMed=med('damage'),takenMed=med('taken'),timeMed=med('t'))
def rank(x):
    steps=[a.index(z) for a,z in zip(axes,grid[x['id']])]
    low,high=spec['experimentalWinBand']
    n=x['n']; win=100*x['wins']
    return (x['loss'],max(0,low*n-win,win-high*n),sum(steps),max(steps),abs(50*n-win),x['id'])
def decide(tab):
    ordered=sorted(tab,key=rank)
    picked=list(dict.fromkeys([ordered[0]['id'],next(r['id'] for r in ordered if not singles(r['id'])),
        next(r['id'] for r in ordered if all(grid[r['id']]))]))
    assert base not in picked
    return ordered,picked
def select(rows,out):
    assert len(rows)==len({x['seed'] for x in rows})==140
    previous=load(here.parents[2]/'docs/validation/v0.12.25/frontline/ranged.jsonl.xz')
    expected={x['seed']:x['base'] for x in previous if x['r']==18}
    assert set(x['seed'] for x in rows)==set(expected)
    for x in rows:
        assert x['actual']==x['goal']=='04400' and x['allRanged'] and list(x['rows'])==list(grid)
        ref=expected[x['seed']]
        for k,v in x['rows'][base].items():
            if k in ref: assert ref[k]==v,(x['seed'],k)
    tab,picked=decide([stats(rows,c) for c in grid])
    save(out/'training.csv',tab)
    save(out/'training-split.csv',[dict(start=a,**stats([x for x in rows if a<=x['seed']<=b],c)) for a,b in spec['training'] for c in grid])
    (out/'selected.json').write_text(json.dumps({'selected':picked,
        'confirm':list(dict.fromkeys([c for c in grid if singles(c) and c!=base]+picked))},indent=2)+'\n')
    return picked
if __name__=='__main__':
    out=Path(sys.argv[2]);out.mkdir(exist_ok=True)
    print(*select(load(sys.argv[1]),out))
