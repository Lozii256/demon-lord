"""Pre-declared ranking. No holdout input is read during selection."""
import json,csv,lzma,sys
from pathlib import Path
from fractions import Fraction as F
from itertools import product

plan=json.loads(Path(__file__).with_name('plan.json').read_text())
base=plan['anchor']
grid=[f'g{g}d{d}h{h}{f}' for g,d,h,f in product(*(plan[k] for k in ('growth','front','heal','focus')))]

def read(src,phase):
    with lzma.open(src/(phase+'.jsonl.xz')) as f:
        return list(map(json.loads,f))

def write(path,rows):
    with path.open('w',newline='') as f:
        out=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        out.writeheader()
        for r in rows:
            out.writerow({k:round(float(x),5) if isinstance(x,(float,F)) else x for k,x in r.items()})

def options(phase,lead,pick):
    if phase=='train':return set(grid)
    if lead=='L':return {base,pick}
    return {base,pick,*[pick[:-1]+f for f in plan['focus']], 'g'+str(1-int(pick[1]))+pick[2:]}

def load(src,phase,pick=None):
    items=read(src,phase)
    lo,hi=plan[phase]
    ids=plan['controls'] if phase=='mixed' else plan['groups']+([plan['extra']] if phase=='test' else [])
    assert [(x['id'],x['seed']) for x in items]==[(g,s) for g in sorted(ids) for s in range(lo,hi+1)]
    data={}
    for x in items:
        assert set(x['paths'])=={'train':{'A'},'test':{'L','A'},'mixed':{'L'}}[phase]
        for lead,rows in x['paths'].items():
            ref=rows[base]
            assert set(rows)==(options(phase,lead,pick) if ref['r']>=21 else {base})
            for k,v in rows.items():
                start=17 if k==base else 21
                assert [w[0] for w in v['w']]==list(range(start,v['r']+1))
                assert v['clear']==(v['r']==60 and v['w'][-1][2])
                if k!=base:assert v['w'][0][4]==ref['w'][4][4]
                for w in v['w']:
                    j=w[0]
                    assert len(w)==(45 if j<21 else 56)
                    assert w[27]==(j%5==0)
                    assert w[44]==(not w[27] and not w[20] and sum(map(int,w[1]))==8)
                    assert w[21]==(lead=='A' and j<=19 and w[44])
                    assert not w[40] or j>=21 and w[44] and k[-1]!='N'
                    assert not w[41] or j>=21 and w[44] and 'd30' in k
                    if j>=21:
                        assert w[45]<=w[46] and w[48]==w[19] and w[51]==w[26]
                        assert not w[55] or (k[1]=='1' and not w[27])
                        if k[-1]=='R' and w[40]:assert w[54]>0
            data.setdefault((lead,x['id']),{})[x['seed']]=rows
    return data

def get(rows,k):
    if k not in rows:assert rows[base]['r']<21
    return rows.get(k,rows[base])

def post(v):
    return [w for w in v['w'] if w[0]>=21]

def measure(items,k):
    routes=[get(rows,k) for rows in items.values()]
    ws=[w for v in routes for w in post(v) if w[44]]
    return dict(n=len(routes),clear=sum(v['clear'] for v in routes),
        **{f'r{j}':sum(v['r']>=j for v in routes) for j in (23,27,30,40,60)},
        ordinary=len(ws),wins=sum(w[2] for w in ws),ticks=sum(round(w[6]*20) for w in ws))

def rank(src,dest):
    data=load(src,'train')
    refs={g:measure(data['A',g],base) for g in plan['groups']}
    lo,hi=plan['reference']
    scores=[]
    for k in grid:
        by={g:measure(data['A',g],k) for g in plan['groups']}
        sums={name:sum(v[name] for v in by.values()) for name in next(iter(by.values()))}
        pct={g:F(u['clear']*100,u['n']) for g,u in by.items()}
        fail=[g+'-30' for g,v in by.items() if v['r30']<refs[g]['r30']-2]
        fail.extend(g+'-high' for g,y in pct.items() if y>hi)
        if sums['wins']*100>95*sums['ordinary']:fail.append('too-easy')
        gap=sum(max(lo-y,y-hi,0) for y in pct.values())
        seconds=F(sums.pop('ticks'),20*sums['ordinary'])
        scores.append(dict(arm=k,reject=' '.join(fail),gap=gap,changes=sum(
            (k[1]!='0','d30' in k,'h2' in k,k[-1]!='N')),seconds=seconds,
            **sums,**{g+'_'+name:v for g,u in by.items() for name,v in u.items()}))
    scores.sort(key=lambda v:(bool(v['reject']),v['gap'],-v['r40'],-v['r30'],-v['r27'],
                               v['changes'],v['seconds'],v['arm']))
    write(dest/'rank.csv',scores)
    result=dict(base=plan['base'],train=plan['train'],pick=scores[0]['arm'],arms=len(scores),
                eligible=sum(not v['reject'] for v in scores),
                inBand=sum(not v['gap'] and not v['reject'] for v in scores))
    (dest/'selection.json').write_text(json.dumps(result,indent=2)+'\n')
    print(result)
    return result

if __name__=='__main__':rank(*map(Path,sys.argv[1:]))
