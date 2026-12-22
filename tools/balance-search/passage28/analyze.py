"""Pair from 1R. Selection sees the 84001 series only. Reused paths are not new rolls."""
import csv, json, lzma, sys
from collections import Counter
from pathlib import Path
from statistics import mean
if not __debug__:raise SystemExit('Enable Python assertions.')
p=Path(__file__).resolve().parent
config=json.loads((p/'plan.json').read_text())
def read(q,file):
    with lzma.open(q/(file+'.jsonl.xz')) as f:
        rows=list(map(json.loads,f))
    ix={(x['seed'],x['id']):x for x in rows}
    assert len(ix)==len(rows)
    return ix
def csvout(f,rows):
    with f.open('w',newline='') as out:
        w=csv.DictWriter(out,fieldnames=rows[0],lineterminator='\n')
        w.writeheader()
        for row in rows:w.writerow({k:round(v,5) if type(v)==float else v for k,v in row.items()})
def key(l,o,h):
    return 'base' if l=='old' and h=='keep' else '/'.join([l,o,h])
def unpack(k):return ('old','tank','keep') if k=='base' else k.split('/')
grid=[key(l,o,h) for l in config['layout'] for o in (['tank'] if l=='old' else config['order']) for h in config['power']]
def fields(x):return [x['end'],x['life'],x['clear']]
def wave(x,r):return x['w'][r-17]
def life(x,r):return wave(x,r)['life'] if x['end']>=r else 0
def mid(x):return [w for w in x['w'] if 26<=w['r']<=28]
def expand(q,phase,keys):
    runs=read(q,'base-'+phase)
    arms=read(q,phase)
    lo,hi=config[phase]
    gs=config['groups' if phase!='control' else 'controls']
    assert runs.keys()=={(s,g) for s in range(lo,hi+1) for g in gs}
    assert arms.keys()=={i for i,r in runs.items() if r['rows']['base']['end']>=26}
    full={k:{} for k in keys}
    for i,source in runs.items():
        b=source['rows']['base']
        if i not in arms:
            for v in full.values():v[i]=b
            continue
        a=arms[i]
        assert set(a['rows']).isdisjoint(a['same']) and set(a['rows'])|set(a['same'])==set(keys)
        for k in keys:
            v=a['rows'][a['same'].get(k,k)]
            outside=not v['dice'] and not any(w['actual'] in ('04400','02600','06200') for w in mid(v))
            if k in a['same'] and not (a['same'][k]=='base' and outside):
                l,o,h=unpack(k)
                assert a['same'][k]==key(l,o,'keep') and h!='keep'
                assert not any(hp<100 and (h=='bank' or hp>=85) for _,hp,_ in v['dice'])
            if k=='base':
                assert fields(v)==fields(b) and v['dice']==b['dice']
                assert [dict(w,earlyKill=None) if 'earlyKill' in w else w for w in v['w']]==b['w'][9:]
            merged={**v,'w':b['w'][:9]+v['w']}
            assert all((w['earlyKill'] is None)==(w['kills']==0) for w in mid(merged))
            full[k][i]=merged
    for bucket in full.values():
        for v in bucket.values():
            assert v['clear']==int(v['end']==60 and v['w'][-1]['win'])
            assert len(v['w'])==max(0,v['end']-16)
            for r,w in enumerate(v['w'],17):
                assert w['r']==r and bool(w['boss'])==(r%5==0)
                assert not (w['moves'] and r not in [17,18,19,26,27,28])
                assert w['after']==w['life']-1+w['win']
                if r<v['end']:
                    inc=life(v,r+1)-w['after']
                    assert inc==0 or (inc==1 and r in [23,24,43,44])
    return full
def summary(bucket):
    vs=list(bucket.values())
    ws=[w for x in vs for w in mid(x)]
    d=dict(n=len(vs),clear=sum(x['clear'] for x in vs))
    for r in (25,26,27,28,29,30,40,60):
        got=[wave(x,r) for x in vs if x['end']>=r]
        d['r'+str(r)]=len(got)
        d['wins'+str(r)]=sum(w['win'] for w in got)
        d['hp'+str(r)]=sum(w['life'] for w in got)
    d.update(winMid=sum(w['win'] for w in ws),entered=len(ws),
        earlyDown=sum(w['first'] is not None and w['first']<=5 for w in ws),
        zeroKill=sum(not w['kills'] for w in ws),kills=sum(w['kills'] for w in ws),
        full=sum(w['hand']==100 for w in ws),prompts=sum(bool(w['handAction']) for w in ws),
        moves=sum(w['moves'] for w in ws),skip=sum(z[2] for x in vs for z in x['dice']))
    return d
def bygoal(rows):
    return {g:summary({i:x for i,x in rows.items() if i[1]==g}) for g in sorted(set(i[1] for i in rows))}
def rank(table):
    base=table['base']
    bg=bygoal(base)
    stats=[]
    for k,rows in table.items():
        s=summary(rows)
        g=bygoal(rows)
        dropped=[goal for goal in g if g[goal]['r30']<bg[goal]['r30']]
        if s['clear']<summary(base)['clear']:dropped.append('clear')
        stats.append(dict(key=k,blocked=' '.join(dropped),**s))
    def order(d):
        return (bool(d['blocked']),*(-d[n] for n in ('r30','hp30','clear','r29','winMid')),
                d['moves']+d['skip'],d['key']!='base',d['key'])
    stats.sort(key=order)
    best=stats[0]['key']
    pick=next(d['key'] for d in stats if d['key']!='base')
    def first(func):return next(d['key'] for d in stats if func(*unpack(d['key'])))
    singles=dict(layout=first(lambda l,o,h:l!='old' and o=='tank' and h=='keep'),
                 archer=first(lambda l,o,h:o=='archer' and h=='keep'),
                 cover=first(lambda l,o,h:o=='cover' and h=='keep'),
                 power=first(lambda l,o,h:l=='old' and h!='keep'))
    layout,order,power=unpack(pick)
    if layout=='old':layout=unpack(singles['layout'])[0]
    if order=='tank':order=next(unpack(v['key'])[1] for v in stats if unpack(v['key'])[1]!='tank')
    test=list(dict.fromkeys(['base',pick,*singles.values(),*[key(l,o,h) for l,o in [('old','tank'),(layout,'tank'),(layout,order)] for h in config['power']]]))
    # Put keep before any charge variant so unused choices can share its path.
    test.sort(key=lambda k:unpack(k)[2]!='keep')
    return stats,dict(best=best,pick=pick,singles=singles,test=test)
def select(q,dest):
    ranking,chosen=rank(expand(q,'train',grid))
    csvout(dest/'ranking.csv',ranking)
    (dest/'selection.json').write_text(json.dumps(chosen,indent=2)+'\n')
    print(chosen)
    return chosen
if __name__=='__main__': select(*map(Path,sys.argv[1:]))
