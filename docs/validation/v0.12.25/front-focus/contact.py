"""Read the contact archive and write two csv tables into the specified directory."""
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median
import csv, json, lzma, sys

src,dest=map(Path,sys.argv[1:])
dest.mkdir(exist_ok=True,parents=True)
with lzma.open(src,'rt') as f:
    entries=[json.loads(line) for line in f]
goals=('04400','02600','06200')
assert [(x['seed'],x['goal']) for x in entries]==[(seed,g) for seed in range(75001,75101) for g in sorted(goals)]
summary=defaultdict(list)
roles=defaultdict(Counter)
def med(values):
    items=[x for x in values if x is not None]
    return round(median(items),4) if items else None
def pct(n,d):
    return round(100*n/d,3) if d else None
def save(name,rows):
    with (dest/(name+'.csv')).open('w',newline='') as f:
        out=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        out.writeheader()
        out.writerows(rows)
def row(b):
    assert len(b['team'])==len(b['peak'])==8
    spots={u[0]:u[1] for u in b['team']}
    assert sorted(spots.values())==[0,2,10,13,21,33,40,42]
    front={uid for uid,p in spots.items() if p in (13,33)}
    first=b['first']
    assert (first in spots)==(b['down'] is not None)
    hit=b['hits']
    assert all(0<h[0]<=b['t']*20 and h[2] in spots and h[3]>0 for h in hit)
    assert sum(h[3] for h in hit)==b['taken']
    tmax=min(round(20*s) for s in [b['kill'],b['down'],b['t']] if s is not None)
    opening=[h for h in hit if h[0]<=tmax]
    # If no foe is killed, pre-kill damage covers the battle, reported separately.
    pre=[h for h in hit if b['kill'] is None or h[0]<round(20*b['kill'])]
    window=[h for h in hit if h[0]<=100]
    def per_unit(hits):
        tally=Counter()
        for h in hits:
            tally[h[2]]+=h[3]
        return tally
    taken=per_unit(opening)
    initial=per_unit(pre)
    start5=per_unit(window)
    firsthit=min((h[0] for h in hit),default=None)
    harm=min((h[0] for h in hit if h[2]==first),default=None)
    basic=[h for h in opening if h[5] and h[4]=='평타']
    pairs=Counter((h[0],h[2]) for h in basic)
    assert all(len({h[1] for h in basic if (h[0],h[2])==pair})==n for pair,n in pairs.items())
    pressure=max((len({x[1] for x in basic if x[2]==h[2] and h[0]-19<=x[0]<=h[0]}) for h in basic),default=0)
    distinct=max((len({h[1] for h in basic if h[2]==uid}) for uid in spots),default=0)
    for u,counts in zip(b['team'],b['peak']):
        uid,pos,race,star,job,grade,block,hp=u
        assert counts[2]==max((n for (_,i),n in pairs.items() if i==uid),default=0)
        assert block==counts[4]==0
        assert counts[3]>=counts[0]
        role='myth' if grade==4 else 'base' if job==0 else 'attack' if job in (1,3,4) else 'support'
        if race==1 and role in ('attack','support'):
            role='archer' if role=='attack' else 'mage'
        for key in [(race,star,job,role),(race,'all','all',role)]:
            for scope in [('all',0),(b['g'],b['r']),('all',b['r'])]:
                roles[scope+key].update(appear=1,front=int(uid in front),first=int(uid==first),
                    frontFirst=int(uid==first and uid in front),basicFirst=int(uid==first and b['cause']=='평타'),
                    opening=taken[uid],pre=initial[uid],first5=start5[uid],front5=start5[uid] if uid in front else 0,
                    assigned3=int(counts[0]>=3),reach3=int(counts[1]>=3))
    data=dict(win=int(b['win']),down=int(first is not None),frontFirst=int(first in front),
              p13First=int(spots.get(first)==13),p33First=int(spots.get(first)==33),
              basicFirst=int(b['cause']=='평타'),early=int(b['down'] is not None and b['down']<=5),
              kill=int(b['kill'] is not None),
              downFirst=int(first is not None and (b['kill'] is None or b['down']<b['kill'])),
              tied=int(first is not None and b['down']==b['kill']),
              assigned3=int(max(x[0] for x in b['peak'])>=3),reach3=int(max(x[1] for x in b['peak'])>=3),
              together2=int(max(x[2] for x in b['peak'])>=2),together3=int(max(x[2] for x in b['peak'])>=3),
              withinSec3=int(pressure>=3),distinct3=int(distinct>=3),
              basicWithMeleeOnTick=int(first is not None and any(h[2]==first and h[4]=='평타' and h[5] and h[0]==round(20*b['down']) for h in hit) and b['cause']=='평타'),
              openingMeleeBasic=sum(h[3] for h in basic),frontMeleeBasic=sum(h[3] for h in basic if h[2] in front),
              basicHits=len(basic),basicLocked=sum(h[6] for h in basic),
              opening=sum(taken.values()),openingFront=sum(taken[u] for u in front),
              first5=sum(start5.values()),first5Front=sum(start5[u] for u in front),
              pre=sum(initial.values()),preFront=sum(initial[u] for u in front),
              damageWhileKill=sum(initial.values()) if b['kill'] is not None else 0,
              frontWhileKill=sum(initial[u] for u in front) if b['kill'] is not None else 0)
    assert all(h[6]==0 for h in basic)
    times=dict(hitSec=firsthit/20 if firsthit is not None else None,downSec=b['down'],killSec=b['kill'],
          fatalUnitSec=b['down']-harm/20 if harm else None,fromHitToDown=b['down']-firsthit/20 if firsthit and first is not None else None,
          fromHitToKill=b['kill']-firsthit/20 if firsthit and b['kill'] is not None else None,
          peakAim=max(x[0] for x in b['peak']),peakReach=max(x[1] for x in b['peak']),
          peakHit=max(x[2] for x in b['peak']),peak1s=pressure,unique=distinct)
    return data,times,b['cause']
for item in entries:
    for b in item['contact']:
        b['g']=item['goal']
        value=row(b)
        for g in ('all',item['goal']):
            for r in (0,b['r']):
                for label in ('all','win' if b['win'] else 'loss'):
                    summary[g,r,label].append(value)
records=[]
for (g,r,label),xs in summary.items():
    counts={k:sum(x[0][k] for x in xs) for k in xs[0][0]}
    for start,end in [('openingFront','opening'),('first5Front','first5'),('preFront','pre'),('frontWhileKill','damageWhileKill')]:
        counts[start+'Pct']=pct(counts[start],counts[end])
    times={k:med(x[1][k] for x in xs) for k in xs[0][1]}
    times['maxReach']=max(x[1]['peakReach'] for x in xs)
    times['maxHit']=max(x[1]['peakHit'] for x in xs)
    causes=Counter(x[2] for x in xs if x[2])
    records.append(dict(goal=g,r=r,subset=label,n=len(xs),**counts,**times,
                        cause=' '.join(f'{k}={v}' for k,v in sorted(causes.items()))))
save('contact',records)
save('contact-roles',[dict(goal=g,r=r,race=o,star=s,job=j,role=k,**v,frontFirstPct=pct(v['frontFirst'],v['front'])) for (g,r,o,s,j,k),v in roles.items()])
print('OK',len(entries),'campaigns',sum(x['observed'] for x in entries),'observed',len(summary['all',0,'all']),'ranged')
# A fixed interval avoids allowing the longer-lived defender more time to take hits.
positions=[]
for r in (0,17,18,19):
    ws=[b for x in entries for b in x['contact'] if r in (0,b['r'])]
    for goal in ('all',*goals):
        group=[b for b in ws if goal in ('all',b['g'])]
        for p in (13,33):
            vals=[]
            for b in group:
                u=next(x for x in b['team'] if x[1]==p)
                is_first=b['first']==u[0]
                healer=u[2]==2 and u[4] in (2,5,6) and u[5]!=4
                alive=all(x is None or x>2.5 for x in [b['kill'],b['down']])
                dmg=sum(h[3] for h in b['hits'] if h[2]==u[0] and h[0]<=50)
                vals.append((u[7],int(is_first),int(healer),int(is_first and healer),alive,dmg))
            clean=[v for v in vals if v[4]]
            positions.append(dict(goal=goal,r=r,pos=p,n=len(vals),maxHP=round(sum(v[0] for v in vals)/len(vals),3),
                first=sum(v[1] for v in vals),healers=sum(v[2] for v in vals),healerFirst=sum(v[3] for v in vals),
                beforeCasualtyAt2_5=len(clean),hpMean=round(sum(v[0] for v in clean)/len(clean),3),
                takenMean=round(sum(v[5] for v in clean)/len(clean),3),
                meanPctOfMax=pct(sum(v[5]/v[0] for v in clean),len(clean))))
save('contact-positions',positions)
