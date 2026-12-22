"""Reproducible summaries for same-state fights and separately seeded campaigns."""
from collections import defaultdict
from pathlib import Path
from statistics import mean,median
import csv,json,lzma,sys

plan=json.loads(Path(__file__).with_name('plan.json').read_text())
groups=['04400.2','02600.2','02600.3','06200.2']

def load(folder,phase):
    lo,hi=plan[phase]
    ids=groups if phase!='mixed' else [g+'.2' for g in plan['controls']]
    with lzma.open(folder/(phase+'.jsonl.xz'),'rt') as file:
        rows=list(map(json.loads,file))
    assert [(r['id'],r['seed']) for r in rows]==[(g,i) for g in sorted(ids) for i in range(lo,hi+1)]
    return rows

def write(dest,name,table):
    with (dest/(name+'.csv')).open('w',newline='') as f:
        out=csv.DictWriter(f,fieldnames=list(table[0]),lineterminator='\n')
        out.writeheader()
        for row in table:
            out.writerow({k:round(v,4) if isinstance(v,float) else v for k,v in row.items()})

def med(ws,i):
    values=[w[i] for w in ws if w[i]!=None]
    return median(values) if values else None

def pct(n,d):
    return 100*n/d if d else None

def short(w):
    return [w[i] for i in (2,3,5,6,7,8,9,10,12,13,14,15)]+w[30:]

def summary(ws):
    n=len(ws)
    total=lambda k:sum(w[k] for w in ws)
    return dict(n=n,wins=total(0),winPct=pct(total(0),n),preHand=total(1),seconds=round(total(3)/n,4),
        median=med(ws,3),long40=sum(w[3]>=40 for w in ws),
        firstDeath=med(ws,4),firstKill=med(ws,5),early=sum(w[4]!=None and w[4]<=5 for w in ws),
        noKill=sum(w[5]==None for w in ws),kill5=sum(w[5]!=None and w[5]<=5 for w in ws),
        downBeforeKill=sum(w[4]!=None and (w[5]==None or w[4]<w[5]) for w in ws),
        ties=sum(w[4]!=None and w[4]==w[5] for w in ws),frontDown=sum(w[24] in [13,33] for w in ws),
        alive=total(6)/n,kills=total(7)/n,damage=total(8)/n,taken=total(9)/n,heal=total(10)/n,
        absorbed=total(11)/n,toFirstKill=total(12)/n,frontPct=pct(total(13),total(12)),
        front5=total(15)/n,targets5=total(16)/n,damage5=total(17)/n,topPct5=pct(total(18),total(17)),
        basicTargets5=total(19)/n,basicDamage5=total(20)/n,basicTopPct5=pct(total(21),total(20)),
        aimBattles=sum(w[22]>0 for w in ws),guardBattles=sum(w[23]>0 for w in ws))

def paired(src,dest):
    source=load(src,'paired')
    samples=defaultdict(list)
    for x in source:
        row=x['row']
        assert set(map(int,x['tests']))=={w[0] for w in row['w'] if w[44] and w[0] in plan['fixedRounds']}
        for j,arms in x['tests'].items():
            r=int(j)
            assert set(arms)==set(plan['fixedArms'])
            w=row['w'][r-17]
            assert arms['A' if r==18 else 'L']==short(w)
            for k,t in arms.items():
                assert len(t)==27 and t[26] and t[13]<=t[12]<=t[9]
                assert (not t[22] or 'F' in k) and (not t[23] or 'P' in k)
                assert t[18]<=t[17] and t[21]<=t[20]<=t[17]
            for g in [x['id'],'all']:
                samples[g,r,'ranged'].append(arms)
                if w[1]==x['id'].split('.')[0]:
                    samples[g,r,'exact'].append(arms)
    out=[]
    for (g,r,scope),records in sorted(samples.items()):
        for k in plan['fixedArms']:
            cases=[a[k] for a in records]
            row=dict(group=g,r=r,scope=scope,arm=k,**summary(cases))
            for ref in ['L','P','F','A']:
                row['gainVs'+ref]=sum(x[k][0]>x[ref][0] for x in records)
                row['lossVs'+ref]=sum(x[k][0]<x[ref][0] for x in records)
                both=[a[k][5]-a[ref][5] for a in records if a[k][5]!=None and a[ref][5]!=None]
                row['killPairsVs'+ref]=len(both)
                row['killDeltaVs'+ref]=mean(both) if both else None
            out.append(row)
    write(dest,'fixed',out)
    n=sum(len(x['tests']) for x in source)
    return dict(starts=len(source),states=n,replayed=n*len(plan['fixedArms']),
                routeBattles=sum(len(x['row']['w']) for x in source))

def campaign(src,dest,phase,out,waves):
    source=load(src,phase)
    policies=plan['campaign' if phase=='new' else 'controlArms']
    data=defaultdict(list)
    c=dict(starts=len(source),paths=0,battles=0,active=0,boss=0,bossApplied=0,pre17=0)
    for x in source:
        rows=x['rows']
        data[x['id']].append(rows)
        live=rows['L']
        assert set(rows)==(set(policies) if live['r']>=17 else {'L'})
        c['pre17']+=live['r']<17
        for k,v in rows.items():
            c['paths']+=1
            assert len(v['w'])==max(0,v['r']-16)
            if phase=='mixed' and not any(w[21] or w[40] or w[41] for w in v['w']):
                assert v==live
            for i,w in enumerate(v['w'],17):
                assert i==w[0] and len(w)==45
                assert bool(w[27])==(i%5==0)
                assert w[44]==int(not w[27] and w[20]==0 and sum(map(int,w[1]))==8)
                assert w[21]==int(k.startswith('A') and w[44] and i<=19)
                if w[40] or w[41]:
                    assert w[44] and ('+' not in k or i>=21)
                    assert ('F' in k or not w[40]) and ('P' in k or not w[41])
                active=bool(w[21] or w[40] or w[41])
                c['battles']+=1
                c['active']+=active
                c['boss']+=w[27]
                c['bossApplied']+=w[27]*active
    assert c['bossApplied']==0
    for g,items in sorted(data.items()):
        for k in policies:
            ref='A' if k in ('AF','A+P','A+F','A+PF') and 'A' in policies else 'L'
            rs=[x.get(k,x['L']) for x in items]
            comp=[x.get(ref,x['L']) for x in items]
            d=dict(group=g,arm=k,ref=ref,n=len(rs),clear=sum(r['clear'] for r in rs),
                   same=sum(x==y for x,y in zip(rs,comp)),peak=max(r['r'] for r in rs))
            for j in (17,18,19,20,21,23,25,26,30,40,50,60):
                ww=[v['w'][j-17] for v in rs if v['r']>=j]
                both=[(x['w'][j-17],y['w'][j-17]) for x,y in zip(rs,comp) if min(x['r'],y['r'])>=j]
                d.update({f'r{j}':len(ww),f'win{j}':sum(w[2] for w in ww),f'gain{j}':sum(y['r']<j<=x['r'] for x,y in zip(rs,comp)),
                          f'drop{j}':sum(x['r']<j<=y['r'] for x,y in zip(rs,comp)),f'both{j}':len(both),
                          f'flipWin{j}':sum(x[2]>y[2] for x,y in both),f'flipLoss{j}':sum(x[2]<y[2] for x,y in both)})
                for scope,ws in [('all',ww),('exact',[w for w in ww if w[1]==g.split('.')[0]]),
                                 ('ranged',[w for w in ww if w[44]])]:
                    if ws:
                        waves.append(dict(group=g,arm=k,r=j,scope=scope,**summary(list(map(short,ws))),
                            star3=mean(w[18] for w in ws),rank=mean(w[19] for w in ws),
                            priestPct=pct(sum(w[16] for w in ws),sum(w[12] for w in ws))))
            out.append(d)
    return c

def analyze(src,dest):
    counts={'paired':paired(src,dest)}
    out,waves=[],[]
    for phase in ['new','mixed']:
        counts[phase]=campaign(src,dest,phase,out,waves)
    write(dest,'campaign',out)
    write(dest,'waves',waves)
    (dest/'counts.json').write_text(json.dumps(counts,indent=2)+'\n')
    print(counts)

if __name__=='__main__':
    analyze(*map(Path,sys.argv[1:]))
