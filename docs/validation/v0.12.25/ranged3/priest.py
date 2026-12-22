"""Aggregate the 02600 full-run study from repository root into a separate output directory."""
from pathlib import Path
import sys,json,csv,lzma
from statistics import median
from collections import defaultdict
dest=Path(sys.argv[1])
dest.mkdir(parents=True,exist_ok=True)
rows=list(map(json.loads,sys.stdin))
base='d0h0k0'
candidate='d30h2k15'
targets=[1,2,3]
start=rows[0]['seed']
assert start in (74001,75001)
validation=start==75001
prefix='priest-validation' if validation else 'priest'
seeds=range(start,start+100)
arms=[base,candidate]
keys=[(s,h,c) for s in seeds for h in targets for c in arms]
assert keys==[(x['seed'],x['target'],x['arm']) for x in rows]
index=dict(zip(keys,rows))
origin=Path('docs/validation/v0.12.25/ranged18/fresh-campaign.jsonl.xz')
ref={}
if not validation:
    ref={x['seed']:x['rows'][base] for x in map(json.loads,lzma.open(origin)) if x['goal']=='02600'}
    assert sorted(ref)==list(seeds)
rounds=(17,18,19,20,21,30,40,60)
for s in seeds:
    if not validation:
        control=index[s,2,base]
        for k in ('r','win','life','spent','reversed','losses','heartLosses','end'):
            assert control[k]==ref[s][k]
        for r,prev in zip(rounds,ref[s]['rounds']):
            w=control['waves'].get(str(r))
            assert (w is None)==(prev is None)
            if w:assert [w[k] for k in 'actual front win life handAction stars3 rank damage taken heal t'.split()]==prev
    for h in targets:
        x,y=index[s,h,base],index[s,h,candidate]
        assert [r for r in x['losses'] if r<17]==[r for r in y['losses'] if r<17]
        assert (x['r']>=17)==(y['r']>=17)
        for m in (x,y):
            assert set(m['waves'])=={str(r) for r in rounds if m['r']>=r}
            for r,w in m['waves'].items():
                assert w['used']==(m['arm']==candidate and int(r)<=19 and sum(map(int,w['actual']))==8 and not w['front'])
                assert w['win']==(int(r) not in m['losses'])
                assert len(w['priests'])==int(w['actual'][2])
def verify_holdout(path):
    assert validation
    with lzma.open(path) as f:
        pairs=[(x['seed'],x['rows']) for x in map(json.loads,f) if x['goal']=='02600']
    assert sorted(s for s,cases in pairs)==list(seeds)
    fields={1:'actual',2:'win',4:'life',5:'handAction',6:'t',7:'firstDown',8:'firstKill',9:'alive',
            10:'enemyKilled',12:'net',13:'taken',14:'heal',15:'absorbed',18:'stars3',19:'rank',20:'front',21:'used'}
    compared=0
    for s,cases in pairs:
        for c,label in [(base,'live'),(candidate,'d30h2k15p0-keep')]:
            x=index[s,2,c]
            test=cases[label] if cases['live']['r']>=17 else cases['live']
            assert [test[k] for k in ('r','clear','life')]==[x[k] for k in ('r','win','life')],(s,c)
            assert [w[0] for w in test['w'] if w[0] in rounds]==list(map(int,x['waves']))
            for w in test['w']:
                if w[0] not in rounds:continue
                v=at(x,w[0])
                for i,k in fields.items():assert w[i]==v[k],(s,c,w[0],k,w[i],v[k])
                assert w[16]==sum(u[3] for u in v['priests'] if role(u)=='attack'),(s,c,w[0])
                compared+=1
    print('Matched 200 holdout campaigns and',compared,'wave records')
def med(xs):
    a=list(xs)
    return round(median(a),3) if a else ''
def pct(n,d):return round(n*100/d,2) if d else ''
def save(file,rows):
    with open(dest/(file+'.csv'),'w') as f:
        w=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
def role(u):
    g,level,job=u[:3]
    if g==4:return 'myth'
    if job in (1,3,4):return 'attack'
    if job in (2,5,6):return 'support'
    return 'novice'
def at(m,r):return m['waves'].get(str(r))
def exact(w):return w is not None and w['actual']=='02600'
runs=[]; waves=[]; stars=[]
for c in arms:
    for h in targets:
        cohort=[index[s,h,c] for s in seeds]
        def reach(n):return sum(x['r']>=n for x in cohort)
        def wins(n):return sum(w['win'] for x in cohort if (w:=at(x,n)))
        def paired(t):
            for x in cohort:yield x,index[x['seed'],t[0],t[1]]
        def shift(t,n):
            return (sum(x['r']>=n and y['r']<n for x,y in paired(t)),
                    sum(x['r']<n and y['r']>=n for x,y in paired(t)))
        gain,loss=shift((2,c),20)
        gain0,loss0=shift((h,base),20)
        both=[(x,y) for x,y in paired((2,c)) if exact(at(x,17)) and exact(at(y,17))]
        common=dict(arm=c,target=h)
        runs.append(dict(**common,n=len(cohort),exact17=sum(exact(at(x,17)) for x in cohort),
            active=sum(any(v['used'] for v in x['waves'].values()) for x in cohort),
            reach17=reach(17),win17=wins(17),reach18=reach(18),win18=wins(18),reach19=reach(19),win19=wins(19),
            swept=sum(all(at(x,r) and at(x,r)['win'] for r in (17,18,19)) for x in cohort),
            reach20=reach(20),gain20vsTwo=gain,loss20vsTwo=loss,gain20vsBase=gain0,loss20vsBase=loss0,
            win20=wins(20),reach21=reach(21),reach23=reach(23),reach25=reach(25),reach29=reach(29),reach30=reach(30),reach40=reach(40),reach60=reach(60),
            bothExact17=len(both),bothReach20=sum(x['r']>=20 for x,y in both),
            bothGain20=sum(x['r']>=20>y['r'] for x,y in both),bothLoss20=sum(y['r']>=20>x['r'] for x,y in both),
            endMed=med(x['r'] for x in cohort),endMax=max(x['r'] for x in cohort),clear=sum(x['win'] for x in cohort)))
        for r in rounds:
            reached=[w for x in cohort if (w:=at(x,r))]
            groups=[('all',reached),('exact',[w for w in reached if exact(w)])]
            if h in (2,3):
                # The same seeds achieved 02600 at this round under both targets.
                matched=[at(x,r) for x,y in paired((5-h,c)) if exact(at(x,r)) and exact(at(y,r))]
                groups.append(('matched2v3',matched))
            for sub,a in groups:
                if not a:continue
                team=sum(w['net'] for w in a)
                seconds=sum(w['t'] for w in a)
                kills=sum(w['enemyKilled'] for w in a)
                casts=sum(u[5] for w in a for u in w['priests'])
                first_kill=[w['firstKill'] for w in a if w['firstKill'] is not None]
                first=sum(w['firstDown'] is not None and w['firstDown']<=5 for w in a)
                units=[u for w in a for u in w['priests']]
                support=[u for u in units if role(u)=='support']
                attack=[u for u in units if role(u)=='attack']
                own=sum(u[3] for u in units);atk=sum(u[3] for u in attack)
                subset=dict(**common,r=r,subset=sub,n=len(a))
                waves.append(dict(**subset,active=sum(w['used'] for w in a),wins=sum(w['win'] for w in a),
                    dead5=first,alive=sum(w['alive'] for w in a),timeMed=med(w['t'] for w in a),
                    firstKillN=len(first_kill),firstKillMed=med(first_kill),kills=kills,killPer10=round(10*kills/seconds,3),
                    lifeMed=med(w['life'] for w in a),stars3=sum(w['stars3'] for w in a),rankSum=sum(w['rank'] for w in a),
                    priests=len(units),support=len(support),attack=len(attack),
                    targetMet=sum(sum(role(u)=='support' for u in w['priests'])==h for w in a),
                    allDamage=team,priestDamage=own,attackDamage=atk,attackPct=pct(atk,team),priestPct=pct(own,team),
                    healMed=med(w['heal'] for w in a),supportHeal=sum(u[4] for u in support),
                    priestCasts=casts,castsPer10=round(10*casts/seconds,3),healPS=round(sum(w['heal'] for w in a)/seconds,3),
                    teamDPS=round(team/seconds,3),attackDPS=round(atk/seconds,3),absorbedMed=med(w['absorbed'] for w in a)))
                if sub=='exact':
                    families=defaultdict(list)
                    for u in units:families[role(u),u[1],u[2]].append(u)
                    for (job,lv,k),group in sorted(families.items()):
                        stars.append(dict(**subset,branch=job,stars=lv,job=k,units=len(group),
                            damage=sum(u[3] for u in group),heal=sum(u[4] for u in group),casts=sum(u[5] for u in group),
                            front=sum(u[6] in (13,33) for u in group)))
if len(sys.argv)>2:verify_holdout(sys.argv[2])
save(prefix,runs); save(prefix+'-wave',waves);save(prefix+'-stars',stars)
print('Verified',len(rows),'runs;',len(ref),'historical controls')
