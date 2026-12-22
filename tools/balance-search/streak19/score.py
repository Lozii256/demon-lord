"""Choose before the holdout. Assign zero hearts to a missed checkpoint."""
import sys,csv,lzma,json,itertools
from pathlib import Path
if not __debug__:raise SystemExit('Assertions must be enabled')
root=Path(__file__).parent
plan=json.loads((root/'plan.json').read_text())
opts=json.loads((root/'options.json').read_text())
groups=plan['groups']
def ref(g):return g[-1]+'n/old/keep'
def arms(g):
    return ['/'.join(v) for v in itertools.product([str(i)+'n' for i in plan['quotas'][g]],opts['positions'],opts['hands'])]
def dump(path,rows):
    with path.open('w',newline='') as out:
        wr=csv.DictWriter(out,fieldnames=rows[0],lineterminator='\n')
        wr.writeheader()
        for row in rows:wr.writerow({k:round(v,5) if type(v)==float else v for k,v in row.items()})
# The first call of game.mjs rng, for the deterministic crossroads choice.
def draw(seed,stage,stream,limit):
    mask=(1<<32)-1
    a=((seed^(stage*1597334677)^(stream*3812015801))+0x6d2b79f5)&mask
    z=((a^(a>>15))*(a|1))&mask
    z^=(z+(z^(z>>7))*(z|61))&mask
    return ((z^(z>>14))*limit)>>32
def rescue(seed,r):
    i,j=divmod(r-1,20)
    return j==2+draw(seed,i+1,8119,2) and (draw(seed,0,8118,3)+i)%3==2
def load(src,phase,rules=None):
    with lzma.open(src/(phase+'.jsonl.xz')) as f:rows=list(map(json.loads,f))
    ids=plan['controls'] if phase=='mixed' else groups
    if phase=='applied':
        spans=json.loads((root/'applied.json').read_text())
        limits={g:spans['seeds' if g in groups else 'controls'] for g in groups+plan['controls']}
    else:
        seeds=json.loads((root/'confirm.json').read_text())['seeds'] if phase=='confirm' else plan['train' if phase=='heals' else phase]
        limits=dict.fromkeys(ids,seeds)
    assert [(x['id'],x['seed']) for x in rows]==[(g,i) for g,(lo,hi) in sorted(limits.items()) for i in range(lo,hi+1)]
    result={g:{} for g in limits}
    for x in rows:
        g=x['id']
        expanded=dict(x['rows'])
        for k,v in x['same'].items():
            assert k not in expanded and v in x['rows']
            expanded[k]=x['rows'][v]
        if phase=='applied':
            assert set(expanded)=={'base','guided'}
            if not x['trace']['moves'] and not any(not t[2] for t in x['trace']['training']):
                assert expanded['base']==expanded['guided']
        if phase=='train':assert set(expanded)==set(arms(g))
        if phase=='holdout':assert set(expanded)==set(rules[g]['test'])
        if phase=='mixed':assert expanded['base']==expanded['alt']
        if phase=='heals':
            assert set(expanded)=={*(str(i)+'n' for i in plan['quotas'][g]),g[-1]+'s',g[-1]+'o'}
        bosses={}
        for v in x['rows'].values():
            assert [w[0] for w in v['w']]==list(range(17,v['end']+1))
            assert v['clear']==(v['end']==60 and v['w'][-1][2])
            assert v['end']==60 or v['life']==0
            for i,w in enumerate(v['w']):
                r=w[0]
                assert len(w)==29 and w[18]==w[28] and 1<=w[3]<=3
                if i:
                    prev=v["w"][i-1]
                    gain=w[3]-prev[4]
                    assert gain==int(prev[2] and prev[4]<3 and rescue(x["seed"],r-1))
                if not w[2]:assert w[3]-1==w[4]
                assert bool(w[25])==(r%5==0)
                if w[25]:assert not w[8] and not w[9] and bosses.setdefault(r,w[25])==w[25]
                assert not w[8] or (17<=r<=19 and len(w[27])==8 and phase!='mixed')
                assert not w[6] or (not w[7] and w[5]==100)
                assert bool(w[9])==bool(w[6] and w[8])
        result[g][x['seed']]=expanded
    return result,rows
def wave(v,r):
    return v['w'][r-17] if v['end']>=r else None
def loss(v,r):return v['end']>=r and not wave(v,r)[2]
def series(v):
    return sum(loss(v,r) and loss(v,r+1) for r in (17,18))
def life(v,r):return wave(v,r)[3] if v['end']>=r else 0
def summarize(vs):
    out=dict(n=len(vs),clear=sum(v['clear'] for v in vs),pairs=sum(series(v) for v in vs),
        streak=sum(series(v)>0 for v in vs),triple=sum(series(v)==2 for v in vs),
        noStreak20=sum(v['end']>=20 and series(v)==0 for v in vs))
    for j in [17,18,19,20,21,25,26,30,40,60]:
        vals=[life(v,j) for v in vs]
        ws=[wave(v,j) for v in vs if v['end']>=j]
        out['r'+str(j)]=len(ws)
        out['w'+str(j)]=sum(w[2] for w in ws)
        if j in (17,20,25):
            out['hp'+str(j)]=sum(vals)
            out.update({f'r{j}life{i}':vals.count(i) for i in (0,1,2,3)})
            out[f'avg{j}']=sum(vals)/len(ws) if ws else None
    return out
def rank(g,items):
    base=ref(g)
    raw={k:summarize([v[k] for v in items.values()]) for k in arms(g)}
    data=[]
    for k,row in raw.items():
        fail=[i for i in ('r17','r20','r25','clear') if row[i]<raw[base][i]]
        axes=''.join(c for c,a,b in zip('HPC',k.split('/'),base.split('/')) if a!=b)
        data.append(dict(group=g,key=k,axes=axes,reject=' '.join(fail),**row))
    def order(r):
        return (bool(r['reject']),*(-r[k] for k in ('hp20','r20','hp25','r25','clear')),
                r['pairs'],len(r['axes']),r['key']!=base,r['key'])
    return sorted(data,key=order)
def select(src,dest):
    data,_=load(src,'train')
    train,_=load(src,'heals')
    rules,ranking,healing={},[],[]
    for g,items in data.items():
        for seed,x in items.items():
            for h,v in train[g][seed].items():
                if h.endswith('n'):assert x[h+'/old/keep']==v
        for h in sorted(next(iter(train[g].values()))):
            healing.append(dict(group=g,job=h,**summarize([x[h] for x in train[g].values()])))
        board=rank(g,items)
        ranking.extend(board)
        base=ref(g)
        pick=board[0]['key']
        # Include a non-default single-axis comparison even when the winner uses the default.
        single={c:next(r['key'] for r in board if r['axes']==c) for c in 'HPC'}
        levels=[(a,b if b!=a else single[c].split('/')[i])
                for i,(c,a,b) in enumerate(zip('HPC',base.split('/'),pick.split('/')))]
        grid=['/'.join(x) for x in itertools.product(*levels)]
        test=list(dict.fromkeys([base,*grid,*single.values(),'2n/old/keep',g[-1]+'n/old/reserve',g[-1]+'n/back3/keep',
                            g[-1]+'n/old/save17',g[-1]+'n/old/bank',pick.split('/')[0]+'/back3/keep',
                            g[-1]+'n/back5/keep']))
        assert pick in test and len(set(grid))==8
        rules[g]=dict(base=base,pick=pick,single=single,grid=grid,test=test)
    dump(dest/'train.csv',ranking)
    dump(dest/'heals.csv',healing)
    (dest/'selection.json').write_text(json.dumps(rules,indent=2)+'\n')
    print({g:(v['pick'],v['single']) for g,v in rules.items()})
    return rules
if __name__=='__main__':select(*map(Path,sys.argv[1:]))
