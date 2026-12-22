"""Paired comparisons over all assigned seeds, with separate conditional battle tables."""
from pathlib import Path
from statistics import mean,median
from itertools import product
import json,sys
from rank import grid,base,load,get,post,options,write,plan

def pct(a,b):
    return 100*a/b if b else None

def avg(ws,i):
    vs=[w[i] for w in ws if w[i] is not None]
    return mean(vs) if vs else None

def battle_stats(ws):
    n=len(ws)
    health=sum(w[12] for w in ws)
    return dict(n=n,win=sum(w[2] for w in ws),preHand=sum(w[3] for w in ws),
        early=sum(w[7]!=None and w[7]<=5 for w in ws),
        downFirst=sum(w[7]!=None and (w[8]==None or w[7]<w[8]) for w in ws),
        noKill=sum(w[8]==None for w in ws),long40=sum(w[6]>=40 for w in ws),
        firstDown=avg(ws,7),firstKill=avg(ws,8),seconds=avg(ws,6),
        damage=avg(ws,12),taken=avg(ws,13),heal=avg(ws,14),alive=avg(ws,9),
        priestPct=pct(sum(w[16] for w in ws),health),casts=avg(ws,17),
        any3=sum(w[18]>0 for w in ws),stars3=avg(ws,18),rank=avg(ws,19),
        front5=avg(ws,33),topPct5=pct(sum(w[36] for w in ws),sum(w[35] for w in ws)),
        redirected=sum(bool(w[40]) for w in ws),guarded=sum(bool(w[41]) for w in ws),
        abs=avg(ws,45),level=avg(ws,46),bank=avg(ws,47),hp=avg(ws,49),atk=avg(ws,50),
        enemyHP=avg(ws,51),enemyATK=avg(ws,52),healers=avg(ws,53),biasRolls=sum(w[55] for w in ws))

def campaign(g,lead,k,rs):
    ordinary=[w for r in rs for w in post(r) if w[44]]
    c=dict(lead=lead,group=g,arm=k,n=len(rs),clear=sum(r['clear'] for r in rs),
        peak=max(r['r'] for r in rs),endMedian=median(r['r'] for r in rs),
        eligible=len(ordinary),win=sum(w[2] for w in ordinary),
        pct=pct(sum(w[2] for w in ordinary),len(ordinary)),seconds=avg(ordinary,6),
        long40=sum(w[6]>=40 for w in ordinary),
        guard=sum(bool(w[41]) for w in ordinary),aim=sum(bool(w[40]) for w in ordinary),
        bias=sum(w[55] for r in rs for w in post(r)))
    for j in [21,22,23,24,25,26,27,28,29,30,35,40,45,50,55,60]:
        wars=[w for r in rs for w in post(r) if w[0]==j]
        c[f'r{j}']=len(wars)
        c[f'w{j}']=sum(w[2] for w in wars)
        c[f'out{j}']=sum(v['r']==j and not v['clear'] for v in rs)
    return c

def pairs(g,lead,ref,k,items):
    d=dict(group=g,lead=lead,reference=ref,arm=k,n=len(items))
    linked=[(get(rows,ref),get(rows,k)) for rows in items.values()]
    d['changed']=sum((x['r'],x['clear'],x['life'],[w[:40]+w[42:55] for w in post(x)])!=
                     (y['r'],y['clear'],y['life'],[w[:40]+w[42:55] for w in post(y)]) for x,y in linked)
    d['clearGain']=sum(y['clear']>x['clear'] for x,y in linked)
    d['clearDrop']=sum(y['clear']<x['clear'] for x,y in linked)
    for j in (21,23,25,26,27,30,40,50,60):
        common=[(post(x)[j-21],post(y)[j-21]) for x,y in linked if min(x['r'],y['r'])>=j]
        d.update({f'gain{j}':sum(x['r']<j<=y['r'] for x,y in linked),
                  f'drop{j}':sum(y['r']<j<=x['r'] for x,y in linked),
                  f'both{j}':len(common),f'newWin{j}':sum(b[2]>a[2] for a,b in common),
                  f'lostWin{j}':sum(b[2]<a[2] for a,b in common)})
        if j in (21,23,26):
            for name,idx in [('stars3',18),('rank',19),('level',46),('hp',49),('atk',50)]:
                d[f'delta{name}{j}']=mean(b[idx]-a[idx] for a,b in common) if common else None
    return d

def factorial(data):
    # All pairs that differ on a single axis; same seed, group and 17-20 path.
    edges=[('training','g0','g1'),('front','d0','d30'),('recovery','h0','h2'),
           ('limited','N','R'),('broad','N','B'),('limitedToBroad','R','B')]
    out=[]
    for name,a,b in edges:
        keys=[(k,k.replace(a,b)) for k in grid if a in k]
        assert all(y in grid for _,y in keys)
        for g in [*plan['groups'],'all']:
            joined=[(get(r,k),get(r,j)) for (_,goal),d in data.items() if goal==g or g=='all'
                    for r in d.values() for k,j in keys]
            d=dict(axis=name,group=g,configPairs=len(keys),pairs=len(joined))
            for j in [23,26,27,30,40,60]:
                common=[(post(x)[j-21],post(y)[j-21]) for x,y in joined if min(x['r'],y['r'])>=j]
                d.update({f'gain{j}':sum(x['r']<j<=y['r'] for x,y in joined),
                          f'drop{j}':sum(y['r']<j<=x['r'] for x,y in joined),f'both{j}':len(common),
                          f'winGain{j}':sum(y[2]>x[2] for x,y in common),
                          f'winDrop{j}':sum(y[2]<x[2] for x,y in common)})
                if j in [23,26]:
                    for code,i in [('star',18),('level',46),('rank',19),('hp',49)]:
                        d[f'delta{code}{j}']=mean(y[i]-x[i] for x,y in common) if common else None
            out.append(d)
    return out

def stats(data):
    paths=[v for items in data.values() for rows in items.values() for v in rows.values()]
    ws=[w for r in paths for w in post(r)]
    boss=[w for w in ws if w[27]]
    return dict(starts=sum(len(d) for d in data.values()),paths=len(paths),
                inputMiss=sum(len(x)==1 and x[base]['r']<21 for d in data.values() for x in d.values()),
                battles=len(ws),eligible=sum(w[44] for w in ws),boss=len(boss),
                bossChanges=sum(bool(w[40] or w[41] or w[55] or w[44]) for w in boss))

def report(src,dest):
    pick=json.loads((src/'selection.json').read_text())['pick']
    train=load(src,'train')
    write(dest/'factorial.csv',factorial(train))
    counts={'train':stats(train)}
    expeditions,waves,paired=[],[],[]
    for phase in ['test','mixed']:
        data=load(src,phase,pick)
        counts[phase]=stats(data)
        for (lead,g),items in sorted(data.items()):
            keys=sorted(options(phase,lead,pick))
            for k in keys:
                runs=[get(x,k) for x in items.values()]
                expeditions.append(campaign(g,lead,k,runs))
                for ref in keys:
                    if ref!=k:
                        paired.append(pairs(g,lead,ref,k,items))
                for j in [21,22,23,24,25,26,27,28,29,30,35,40,45,50,55,60]:
                    ws=[w for r in runs for w in post(r) if w[0]==j]
                    for scope,cs in [('all',ws),('exact',[w for w in ws if w[1]==g.split('.')[0]]),
                                     ('ranged',[w for w in ws if w[44]])]:
                        if cs:
                            waves.append(dict(lead=lead,group=g,arm=k,r=j,scope=scope,**battle_stats(cs)))
    for name,rows in [('campaign',expeditions),('waves',waves),('pairs',paired)]:
        write(dest/(name+'.csv'),rows)
    (dest/'counts.json').write_text(json.dumps(counts,indent=2)+'\n')
    print(counts)
if __name__=='__main__':report(*map(Path,sys.argv[1:]))
