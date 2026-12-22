"""Validate the growth observations and split same-seed changes by cause. Run from checkout root."""
from collections import defaultdict
from pathlib import Path
from statistics import median
import csv,json,lzma,subprocess,sys

assert __debug__
src=Path(sys.argv[1])
dest=Path(sys.argv[2])
dest.mkdir(exist_ok=True,parents=True)
base=Path('docs/validation/v0.12.25/front-focus')
ranged=['04400.2','02600.3','06200.2']
mixed=['04220.2','04202.2','24200.2','flex.2']
def read(path):
    with lzma.open(path) as f:
        return list(map(json.loads,f))
def tab(name,rows):
    with (dest/('ledger-'+name+'.csv')).open('w',newline='') as file:
        out=csv.DictWriter(file,fieldnames=list(rows[0]),lineterminator='\n')
        out.writeheader()
        for row in rows:
            out.writerow({k:round(v,4) if type(v)==float else v for k,v in row.items()})
def med(xs):
    vals=[x for x in xs if x is not None]
    return median(vals) if vals else None
def mean(ws,k):
    return sum(w[k] for w in ws)/len(ws) if ws else None
def total(units,i):
    return sum(u[i] for u in units)
def delta(a,b):
    return 100*(b/a-1) if a else None

raw=read(src)
refs={}
for phase,ids,arm in [('new',ranged,'A'),('mixed',mixed,'L')]:
    for x in read(base/(phase+'.jsonl.xz')):
        if x['id'] not in ids:continue
        row=x['rows'].get(arm,x['rows']['L'])
        refs[x['id'],x['seed']]=row
assert len(refs)==420
assert [(x['id'],x['seed']) for x in raw]==sorted(refs)
groups=defaultdict(list)
waves=defaultdict(list)
index={}
for x in raw:
    g,i=x['id'],x['seed']
    ref=refs[g,i]
    assert (x['last'],x['clear'])==(ref['r'],ref['clear'])
    assert [w['r'] for w in x['rounds']]==list(range(20,min(27,x['last'])+1))
    assert x['first'] is None or 1<=x['first']<=x['last']
    allg=[g,'ranged' if g in ranged else 'mixed']
    for gg in allg:groups[gg].append(x)
    for w in x['rounds']:
        own,foes=w['army'],w['foes']
        r=w['r']
        assert len(own)==8 and len(foes)>0
        gaps=[u[13]-u[7]/100 for u in own if u[3]==2]
        w['minGap']=min(gaps,default=None)
        w['readyBonus']=sum(u[8]-u[6] for u in own)
        w['practice']=total(own,10)
        w['nearCap']=sum(u[3]==2 and u[8]-u[6]==u[13]-1 for u in own)
        w['unranked']=sum(u[3]==3 and u[9]==0 for u in own)
        w.update(seed=i,hp=total(own,11),atk=total(own,12),enemyHP=total(foes,4),enemyATK=total(foes,5),
                 count=len(foes),abs=total(own,6),levels=total(own,8),rank=total(own,9),
                 frontHP=sum(u[11] for u in own if u[5] in (13,33)),
                 raw=total(own,6)+total(own,7)/100,stars3=sum(u[3]==3 for u in own),
                 mastery=sum(u[9]>0 for u in own),elite=sum(u[1] in (3,4) and not u[3] for u in foes),
                 melee=total(foes,6),rare=sum(u[2]>=2 for u in own),damage=total(own,14),
                 heal=total(own,15),taken=total(own,16),first3=x['first'] is not None and x['first']<=r,
                 ended=x['last']==r,life1=w['life']==1,exact=w['actual']==g.split('.')[0])
        w['leadLoss']=w['down'] is not None and (w['kill'] is None or w['down']<w['kill'])
        assert not w['stars3'] or w['first3']
        assert (r%5==0)==any(u[3] for u in foes)
        match=ref['w'][r-17]
        checks={0:'r',1:'actual',2:'win',4:'life',5:'hand',6:'t',7:'down',8:'kill',10:'kills',
                11:'count',12:'damage',13:'taken',14:'heal',18:'stars3',19:'rank',26:'enemyHP',29:'rare'}
        for j,k in checks.items():assert match[j]==w[k],(g,i,r,k,w[k],match[j])
        index[g,i,r]=w
        for gg in allg:waves[gg,r].append(w)
summary=[]
for g,xs in sorted(groups.items()):
    first=[x['first'] for x in xs if x['first']!=None]
    row=dict(group=g,n=len(xs),first3=len(first),conditionalMedian=med(first))
    for j in (20,21,22,23,24,25,26,27,30,60):
        row['reach'+str(j)]=sum(x['last']>=j for x in xs)
        row['firstBy'+str(j)]=sum(f<=j for f in first)
        row['firstAt'+str(j)]=first.count(j)
    row['clear']=sum(x['clear'] for x in xs)
    summary.append(row)
tab('first',summary)

detail=[]
def wins(a):return sum(w['win'] for w in a)
for (g,r),ws in sorted(waves.items()):
    stars=[w for w in ws if w['stars3']]
    mastery=[w for w in ws if w['rank']]
    no=[w for w in ws if not w['stars3']]
    high=[w for w in ws if w['elite']]
    lead=[w for w in ws if w['leadLoss']]
    out=dict(group=g,r=r,n=len(ws),seeds=len({w["seed"] for w in ws}),win=wins(ws),ended=sum(w['ended'] for w in ws),
             exact=sum(w['exact'] for w in ws) if g not in ('flex.2','mixed') else None,oneLife=sum(w['life1'] for w in ws),hadFirst=sum(w['first3'] for w in ws),
             withStar=len(stars),withWin=wins(stars),noStar=len(no),noWin=wins(no),withRank=len(mastery),rankWin=wins(mastery),
             eliteFights=len(high),eliteWin=wins(high),leadLoss=len(lead),leadWin=wins(lead),
             medianGapNoStar=med(w['minGap'] for w in no),capNoStar=sum(w['nearCap']>0 for w in no),
             killMedian=med(w['kill'] for w in ws),noKill=sum(w['kill'] is None for w in ws),
             profile=ws[0]['profile'],hpPace=ws[0]['pace'][0],atkPace=ws[0]['pace'][1],challenge=ws[0]['challenge'])
    for key in ['hp','frontHP','atk','enemyHP','enemyATK','count','melee','elite','abs','raw','levels','readyBonus','nearCap','unranked','practice',
                'stars3','rank','rare','damage','heal','taken','kills']:
        out[key]=mean(ws,key)
    detail.append(out)
tab('rounds',detail)

roster=[]
for (g,r),ws in sorted(waves.items()):
    if g not in ('ranged','mixed') or r%5==0:continue
    for key in ('count','elite','officer','both'):
        segments=defaultdict(list)
        for w in ws:
            j=(w['count'] if key in ('count','both') else '',
               w['elite'] if key in ('elite','both') else '',
               w['foes'][-1][7] if key=='officer' else '')
            segments[j].append(w)
        for (c,e,o),subset in sorted(segments.items()):
            roster.append(dict(group=g,r=r,slice=key,count=c,elite=e,officer=o,
                n=len(subset),seeds=len({w['seed'] for w in subset}),win=wins(subset),
                enemyHP=mean(subset,'enemyHP'),enemyATK=mean(subset,'enemyATK'),
                leadLoss=sum(w['leadLoss'] for w in subset),stars3=mean(subset,'stars3')))
tab('roster',roster)

diffs=list(map(json.loads,subprocess.check_output(['node',str(Path(__file__).with_name('ledger-pressure.mjs')),str(src)]).splitlines()))
pairs=defaultdict(list)
keys=set()
for rec in diffs:
    g,i,a,b=rec['id'],rec['seed'],rec['a'],rec['b']
    x,y=index[g,i,a],index[g,i,b]
    assert (g,i,a,b) not in keys
    keys.add((g,i,a,b))
    for name,stat in [('hp','enemyHP'),('atk','enemyATK')]:
        f=rec[name]
        assert f[:2]==[x[stat],y[stat]] and abs(sum(f[2:])-(f[1]-f[0]))<1e-6
    for label in (g,'ranged' if g in ranged else 'mixed'):pairs[label,a,b].append((x,y,rec))
for (g,i,r),w in index.items():
    if r in (21,25,26):
        for label in (g,'ranged' if g in ranged else 'mixed'):
            pairs[label,r-1,r].append((index[g,i,r-1],w,None))
    elif r in (22,23,24,27):
        assert (g,i,r-1,r) in keys
    if r==26:assert (g,i,24,26) in keys
pairRows=[]
for (g,a,b),ws in sorted(pairs.items()):
    old,new,changes=zip(*ws)
    assert len(new)==len(waves[g,b])
    d=dict(group=g,previous=a,current=b,pairs=len(ws),wins=wins(new),previousWins=wins(old),
           winToLoss=sum(x['win'] and not y['win'] for x,y,_ in ws),
           lossToWin=sum(not x['win'] and y['win'] for x,y,_ in ws),
           starGains=sum(x['stars3']<y['stars3'] for x,y,_ in ws),
           starLosses=sum(x['stars3']>y['stars3'] for x,y,_ in ws))
    for k in ['abs','levels','raw','practice','hp','atk','frontHP','enemyHP','enemyATK','count','elite','stars3','rank']:
        before,after=mean(old,k),mean(new,k)
        d[k+'0']=before; d[k+'1']=after; d[k+'Pct']=delta(before,after)
    for n in ('hp','atk'):
        for j,k in enumerate(('Pressure','Bodies','Kinds','Grades12','Grades34'),2):
            d[n+k]=sum(x[n][j] for x in changes)/len(changes) if changes[0] else None
    pairRows.append(d)
tab('pairs',pairRows)
print('Verified',len(raw),'runs,',len(index),'20-27 battles,',len(diffs),'paired nonboss transitions')

# Compare the two studies only where an identical enemy was faced.
# Each seed receives unit weight. Within it, reaching goals receive equal weight.
for r in (23,26,27):
    shared=[]
    fields=['hp','atk','levels','stars3','rank','win','leadLoss']
    for i in range(77001,77031):
        sides=[[index[g,i,r] for g in ids if (g,i,r) in index] for ids in (ranged,mixed)]
        if not all(sides):continue
        assert all(w['foes']==sides[0][0]['foes'] for side in sides for w in side)
        shared.append([{k:mean(side,k) for k in fields} for side in sides])
    print('Shared',r,len(shared),'seeds, ranged then mixed')
    for side in zip(*shared):
        print({k:round(mean(side,k),4) for k in fields})
