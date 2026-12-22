"""Run at repository root. Read uncompressed timing records from stdin."""
import csv,json,sys,lzma
from statistics import median
from collections import Counter
xs=list(map(json.loads,sys.stdin))
key=lambda x:(x['seed'],x['r'])
with lzma.open('docs/validation/v0.12.25/frontline/ranged.jsonl.xz') as f:
    refs={key(x):x['base'] for x in map(json.loads,f)}
assert len(xs)==len(refs)==len(set(map(key,xs)))==400
assert Counter(x['r'] for x in xs)=={17:155,18:140,19:105}
for x in xs:
    assert x['base']==refs[key(x)]
    assert x['deaths'] and x['taken5']>=x['tip5']
    clerics=[u for u in x['unit'] if u[1]==2 and u[2]!=4 and u[4]==2]
    x['clerics']=len(clerics)
    assert all(u[3]==2 for u in clerics)
    x['maxGradeC']=max((u[2] for u in clerics),default=-1)
    x['down'],uid=x['deaths'][0]
    x['kill']=x['kills'][0][0] if x['kills'] else None
    x['lostTip']=uid in [u[0] for u in x['unit'] if u[-1] in [13,33]]
    x['lostC']=uid in [u[0] for u in clerics]
    x['d10']=sum(t<=200 for t,i in x['deaths'])
    x['k10']=sum(t<=200 for t,i in x['kills'])
    x['gap']=None if x['repeat'] is None else x['repeat']-x['c1']
    x['tipShare5']=100*x['tip5']/x['taken5'] if x['taken5'] else None
    x['firstCast']=x['casts'][0][0] if x['casts'] else None
    x['takenLater']=x['taken10']-x['taken5']
    x['healLater']=x['heal10']-x['heal5']
    x['firstTargeted']=any(t< x['down'] and b==uid for t,a,b,k in x['casts'])
    conc=[(t,a,b) for t,a,b,k in x['casts'] if k=='집중 치유']
    x['samePair']=len(conc)>=2 and conc[0][0]==conc[1][0] and conc[0][2]==conc[1][2] and conc[0][1]!=conc[1][1]
    x['tipClerics']=sum(1 for u in clerics if u[-1] in [13,33])
def line(ys,r,group):
    n=len(ys)
    count=lambda fn:sum(int(fn(y)) for y in ys)
    row={'r':r,'cohort':group,'n':n,'before':count(lambda x:x['base']['before']),
         'wins':count(lambda x:x['base']['win']),'handUses':count(lambda x:x['base']['handAction'] is not None),
         'wiped':count(lambda x:len(x['deaths'])==8),'down5':count(lambda x:x['down']<=100),
         'lostTip':count(lambda x:x['lostTip']),'lostCleric':count(lambda x:x['lostC']),
         'noHealFirst':count(lambda x:x['firstDownHealed']==0),'lateNoHeal':count(lambda x:x['healLater']==0),
         'normalHit':count(lambda x:x['cause']=='평타'),'focusedBeforeLoss':count(lambda x:x['firstTargeted']),
         'sync':count(lambda x:x['samePair']),'sameTick':count(lambda x:x['c1'] is not None and x['c1']==x['c2']),
         'twoClerics':count(lambda x:x['clerics']==2),
         'kills0':count(lambda x:x['kill'] is None),'killFirst':count(lambda x:x['kill'] is not None and x['kill']<x['down']),
         'killTie':count(lambda x:x['kill']==x['down'])}
    for k in ['firstHit','firstCast','firstRecovery','c1','c2','same2','repeat','gap','down','kill',
              'firstDownSources','firstDownHP','firstDownTaken','firstDownHealed','takenAtC1','takenAtDown','takenAtRepeat','takenAtKill',
              'taken5','tipShare5','absorbed5','heal5','dealt5','taken10','heal10','takenLater','healLater','dealt10','d10','k10',
              'teamHP','enemyHP','taken','heal','absorbed','dealt','duration']:
        values=[y[k] for y in ys if y[k] is not None]
        timed=k in ['firstHit','firstCast','firstRecovery','c1','c2','same2','repeat','gap','down','kill']
        if timed:
            row[k+'N']=len(values)
            if k not in ['gap','down','kill']:
                row[k+'BeforeLoss']=count(lambda x:x[k] is not None and x[k]<x['down'])
        row[k+'Med']=round(median(values)/(20 if timed else 1),3) if values else ''
    return row
rows=[]
for r in [17,18,19]:
    sample=[x for x in xs if x['r']==r]
    rows.append(line(sample,r,'all'))
    for name,l,h in [('1',1,100),('71001',71001,71100)]:
        rows.append(line([x for x in sample if l<=x['seed']<=h],r,name))
    if r==18:
        for k in ['clerics','maxGradeC','tipClerics']:
            for v in sorted(set(x[k] for x in sample)):
                rows.append(line([x for x in sample if x[k]==v],r,k+'_'+str(v)))
writer=csv.DictWriter(sys.stdout,fieldnames=list(rows[0]),lineterminator='\n')
writer.writeheader()
writer.writerows(rows)
