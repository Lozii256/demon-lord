"""Independent audit. Run at repository root with Python 3.11+, optional archive directory."""
import csv,json,hashlib,lzma,sys
from collections import defaultdict, Counter
from pathlib import Path
from statistics import mean,median
if not __debug__:raise SystemExit('Assertions required')
root=Path('docs/validation/v0.12.25')
data=Path(sys.argv[1]) if len(sys.argv)>1 else root/'front-focus'
stage=sys.argv[2] if len(sys.argv)>2 else 'all'
assert stage in ('paired','new','mixed','all')
aims=['04400.2','02600.3','06200.2','02600.2']
cross=['04220.2','04202.2','24200.2','flex.2']
fixed=['L','P','F','PF','A','AF']
arms=['L','P','F','PF','A','A+P','A+F','A+PF','AF']
controls=['L','PF','A+PF','AF']
focusRounds=[18,21,23,26]
summary={}
def read(p):
    with lzma.open(p,'rt') as f:yield from map(json.loads,f)
def table(name):
    with (data/(name+'.csv')).open() as f:return list(csv.DictReader(f))
def near(row,k,v,tol=.0000501):
    if v is None:assert row[k]=='',(k,row[k])
    else:assert abs(float(row[k])-v)<=tol,(row,k,v)
def grab(tag):
    goals=cross if tag=='mixed' else aims
    start=75001 if tag=='paired' else 77001
    n=30 if tag=='mixed' else 100
    p=data/(tag+'.jsonl.xz')
    rows={(x['id'],x['seed']):x for x in read(p)}
    assert set(rows)=={(g,i) for g in goals for i in range(start,start+n)}
    assert len(rows)==sum(1 for _ in read(p))
    summary[tag]=dict(sha256=hashlib.sha256(p.read_bytes()).hexdigest(),samples=len(rows))
    return rows
# First RNG draw, as used by 0-node expert story option 0 in this build.
def roll(seed,region,channel,m):
    mask=(1<<32)-1
    v=((seed^(region*1597334677)^(channel*3812015801))+0x6d2b79f5)&mask
    a=((v^(v>>15))*(v|1))&mask
    a^=(a+(a^(a>>7))*(a|61))&mask
    return ((a^(a>>14))*m)>>32
def rescue(seed,r):
    stage,local=divmod(r-1,20)
    return local==2+roll(seed,stage+1,8119,2) and (roll(seed,0,8118,3)+stage)%3==2
def trace(arm,j,ok,values,first,kill,taken):
    before,front,untilDeath,front5,n,u,top,b,basic,main,changed,reduced,pos,cause,eligible=values
    assert eligible==int(ok)
    assert all(isinstance(i,int) and i>=0 for i in values[:12])
    assert 0<=front<=before<=taken and 0<=front5<=taken and 0<=untilDeath<=taken
    assert (first is None)==(pos is None)
    if first is None:assert untilDeath==taken
    if kill is None:assert before==taken
    assert 0<=b<=n and 0<=basic<=u and 0<=main<=top<=u and main<=basic
    assert n*top>=u and b*main>=basic and (n==0)==(u==0) and (b==0)==(basic==0)
    if not ok or ('+' in arm and j<21) or 'F' not in arm:assert changed==0
    if not ok or ('+' in arm and j<21) or 'P' not in arm:assert reduced==0
def validate(seed,arm,row,total):
    total['paths']+=1
    assert 1<=row['r']<=60
    w=row['w']
    assert [a[0] for a in w]==list(range(17,row['r']+1))
    assert row['clear']==(row['r']==60 and w[-1][2])
    if not w:
        assert row['life']==0
        return
    life=w[0][4]
    assert 1<=life<=3
    for a in w:
        j=a[0]
        assert len(a)==45 and life==a[4] and life>0
        assert a[27]==int(j%5==0)
        ok=j%5!=0 and not a[20] and sum(map(int,a[1]))==8
        assert a[21]==int(ok and arm.startswith('A') and j<=19)
        assert a[8] is None if not a[10] else a[8] is not None
        assert a[22]==0
        trace(arm,j,ok,a[30:],a[7],a[8],a[13])
        life-=int(not a[2])
        if a[2] and life<3 and rescue(seed,j):
            total['storyHearts']+=1
            life+=1
        total['battles']+=1
        total['active']+=int(any((a[21],a[40],a[41])))
        total['boss']+=a[27]
        total['bossEffects']+=int(a[27] and any(a[k] for k in (21,40,41)))
        total['eligible']+=int(ok)
        total['focusWaves']+=int(a[40]>0)
        total['protectedWaves']+=int(a[41]>0)
    assert row['life']==life
    if row['r']<60:assert life==0
def old_cases(p):
    legacy={(x['goal']+'.2',x['seed']):x['rows'].get('d30h2k15p0-keep',x['rows']['live'])
            for x in read(root/'ranged3'/'holdout.jsonl.xz')}
    priest={x['seed']:x for x in read(root/'ranged3'/'priest-validation.jsonl.xz') if x['arm']=='d30h2k15' and x['target']==3}
    assert len(legacy)==300 and len(priest)==100
    fields={1:'actual',2:'win',4:'life',5:'handAction',6:'t',7:'firstDown',8:'firstKill',9:'alive',10:'enemyKilled',
            12:'net',13:'taken',14:'heal',15:'absorbed',18:'stars3',19:'rank',20:'front',21:'used'}
    seen=0
    for key,x in p.items():
        row=x['row']
        if key in legacy:
            assert {**row,'w':[w[:30] for w in row['w']]}==legacy[key]
        else:
            assert key[0]=='02600.3'
            hist=priest[key[1]]
            assert (row['r'],row['life'],row['clear'])==(hist['r'],hist['life'],hist['win'])
            for w in row['w']:
                assert w[2]==(w[0] not in hist['losses'])
                if str(w[0]) in hist['waves']:
                    a=hist['waves'][str(w[0])]
                    assert all(w[i]==a[v] for i,v in fields.items())
                    seen+=1
    summary['ref']=dict(routes30=len(legacy),routes18=len(priest),waves18=seen)
def paired():
    group=grab('paired')
    old_cases(group)
    total=Counter()
    trials=defaultdict(list)
    for (g,seed),x in group.items():
        row=x['row']
        validate(seed,'A',row,total)
        expected={str(w[0]) for w in row['w'] if w[0] in focusRounds and w[44]}
        assert set(x['tests'])==expected
        for key,options in x['tests'].items():
            j=int(key)
            assert set(options)==set(fixed)
            w=row['w'][j-17]
            assert options['A' if j==18 else 'L']==[w[i] for i in (2,3,5,6,7,8,9,10,12,13,14,15)]+w[30:]
            for arm,values in options.items():
                assert len(values)==27
                trace(arm,j,True,values[12:],values[4],values[5],values[9])
                total['replays']+=1
            trials[g,j].append((seed,w,options))
    summary['paired'].update(total)
    summary['paired']['samplesByRound']={str(j):sum(len(trials[g,j]) for g in aims) for j in focusRounds}
    return trials
def campaigns(tag):
    new=grab(tag)
    ids=controls if tag=='mixed' else arms
    total=Counter()
    strategies=defaultdict(list)
    for (g,seed),x in new.items():
        rows=x['rows'];live=rows['L']
        total['pre17']+=int(live['r']<17)
        assert set(rows)==({'L'} if live['r']<17 else set(ids))
        for arm,row in rows.items():
            validate(seed,arm,row,total)
            if not any(w[21] or w[40] or w[41] for w in row['w']):assert row==live
            if arm.startswith('A+') and 'A' in rows:assert rows['A']['w'][:4]==row['w'][:4]
            if tag=='mixed':total['differences']+=int(row!=live)
        for arm in ids:strategies[g,arm].append((seed,rows.get(arm,live)))
    summary[tag].update(total)
    return strategies
trials=paired()
routes={}
if stage in ('new','all'):routes.update(campaigns('new'))
if stage in ('mixed','all'):routes.update(campaigns('mixed'))
def div(top,den):return 100*top/den if den else None
def check(row,values):
    for k,v in values.items():near(row,k,v)
    return set(values)
def inspect(row,ws):
    # Descriptive means and quantiles, from one selected population of wave records.
    n=len(ws)
    cols=list(zip(*ws))
    wins=sum(cols[0])
    metrics=dict(n=n,wins=wins,winPct=100*wins/n,preHand=sum(cols[1]),seconds=mean(cols[3]),
                 median=median(cols[3]),long40=sum(x>=40 for x in cols[3]))
    ds=[x for x in cols[4] if x is not None]
    ks=[x for x in cols[5] if x is not None]
    metrics.update(firstDeath=median(ds) if ds else None,firstKill=median(ks) if ks else None,
                   early=sum(t<=5 for t in ds),noKill=n-len(ks),kill5=sum(t<=5 for t in ks),
                   downBeforeKill=sum(w[4] is not None and (w[5] is None or w[4]<w[5]) for w in ws),
                   ties=sum(w[4] is not None and w[4]==w[5] for w in ws),frontDown=sum(x in [13,33] for x in cols[24]))
    for name,col in [('alive',6),('kills',7),('damage',8),('taken',9),('heal',10),('absorbed',11),
                     ('toFirstKill',12),('front5',15),('targets5',16),('damage5',17),('basicTargets5',19),('basicDamage5',20)]:
        metrics[name]=mean(cols[col])
    for name,u,d in [('frontPct',13,12),('topPct5',18,17),('basicTopPct5',21,20)]:
        metrics[name]=div(sum(cols[u]),sum(cols[d]))
    metrics.update(aimBattles=sum(bool(x) for x in cols[22]),guardBattles=sum(bool(x) for x in cols[23]))
    return check(row,metrics)
def short(w):return [w[2],w[3],w[5],w[6],w[7],w[8],w[9],w[10],*w[12:16],*w[30:]]
def fixed_table():
    lookup=defaultdict(list)
    for (g,j),cases in trials.items():
        for _,w,opts in cases:
            for label in (g,'all'):
                lookup[label,j,'ranged'].append(opts)
                if g[:-2]==w[1]:lookup[label,j,'exact'].append(opts)
    distinct=set()
    for x in table('fixed'):
        g,j,scope,arm=x['group'],int(x['r']),x['scope'],x['arm']
        key=(g,j,scope,arm)
        assert key not in distinct
        distinct.add(key)
        matches=lookup[g,j,scope]
        fields=inspect(x,[m[arm] for m in matches])
        for ref in ('L','P','F','A'):
            delta=Counter(m[arm][0]-m[ref][0] for m in matches)
            time=[m[arm][5]-m[ref][5] for m in matches if m[arm][5] is not None and m[ref][5] is not None]
            fields|=check(x,{'gainVs'+ref:delta[1],'lossVs'+ref:delta[-1],'killPairsVs'+ref:len(time),
                             'killDeltaVs'+ref:mean(time) if time else None})
        assert fields|{'group','r','scope','arm'}==set(x)
    assert distinct=={(*key,arm) for key in lookup for arm in fixed}
    summary['fixedRows']=len(distinct)
def combined():
    waves=defaultdict(list)
    remaining=set(routes)
    cols=[17,18,19,20,21,23,25,26,30,40,50,60]
    for x in table('campaign'):
        g,a=x['group'],x['arm']
        remaining.remove((g,a))
        ref='A' if g in aims and a.startswith('A') and a!='A' else 'L'
        assert x['ref']==ref
        values=dict(routes[g,a]);base=dict(routes[g,ref])
        assert values.keys()==base.keys()
        fields=check(x,dict(n=len(values),peak=max(v['r'] for v in values.values()),
            same=sum(values[i]==base[i] for i in values),clear=sum(v['clear'] for v in values.values())))
        for j in cols:
            entrants={i:v['w'][j-17] for i,v in values.items() if v['r']>=j}
            old={i:v['w'][j-17] for i,v in base.items() if v['r']>=j}
            common=entrants.keys()&old.keys()
            flips=Counter(entrants[i][2]-old[i][2] for i in common)
            fields|=check(x,{k+str(j):v for k,v in dict(r=len(entrants),win=sum(w[2] for w in entrants.values()),
                   gain=len(entrants)-len(common),drop=len(old)-len(common),both=len(common),
                   flipWin=flips[1],flipLoss=flips[-1]).items()})
            for w in entrants.values():
                waves[g,a,j,'all'].append(w)
                if w[44]:waves[g,a,j,'ranged'].append(w)
                if g[:-2]==w[1]:waves[g,a,j,'exact'].append(w)
        assert fields|{'group','arm','ref'}==set(x)
    assert not remaining
    summary['campaignRows']=len(routes)
    summary['waveRows']=len(waves)
    for x in table('waves'):
        key=(x['group'],x['arm'],int(x['r']),x['scope'])
        entries=waves.pop(key)
        fields=inspect(x,[short(w) for w in entries])
        fields|=check(x,dict(star3=mean(w[18] for w in entries),rank=mean(w[19] for w in entries),
                             priestPct=div(sum(w[16] for w in entries),sum(w[12] for w in entries))))
        assert fields|{'group','r','scope','arm'}==set(x)
    assert not waves
    counts=json.loads((data/'counts.json').read_text())
    p=summary['paired']
    assert counts['paired']==dict(starts=p['samples'],states=p['replays']//6,replayed=p['replays'],routeBattles=p['battles'])
    for k in ('new','mixed'):
        z=summary[k]
        assert counts[k]==dict(starts=z['samples'],paths=z['paths'],battles=z['battles'],boss=z['boss'],
                               bossApplied=z['bossEffects'],active=z['active'],pre17=z['pre17'])
fixed_table()
if stage=='all':combined()
def auxiliary():
    ref={(x['goal'],x['seed']):x['rows']['live'] for x in read(root/'ranged3'/'holdout.jsonl.xz')}
    opening=defaultdict(Counter)
    pos=defaultdict(list)
    for x in read(data/'contact.jsonl.xz'):
        g=x['goal'];seed=x['seed']
        y=ref.pop((g,seed))
        waves=[w for w in y['w'] if w[0]<20 and not w[20] and sum(map(int,w[1]))==8]
        assert len(waves)==len(x['contact'])
        for w,b in zip(waves,x['contact']):
            assert (w[0],w[1],w[2],w[5],w[6],w[7],w[8],w[13])==tuple(
                b[k] for k in ('r','actual','win','hand','t','down','kill','taken'))
            team={u[0]:u for u in b['team']}
            front={u for u in team if team[u][1] in (13,33)}
            assert len(front)==2
            first=b['first']
            death=w[7] is not None
            stop=min(round(t*20) for t in (w[6],w[7],w[8]) if t is not None)
            coupled=defaultdict(dict)
            h=Counter(n=1,win=w[2],down=death,frontFirst=first in front,basicFirst=b['cause']=='평타',
                      early=death and w[7]<=5,kill=w[8] is not None,
                      downFirst=death and (w[8] is None or w[7]<w[8]),tied=death and w[7]==w[8])
            history=defaultdict(Counter)
            overlap=0
            for t,a,d,n,kind,melee,lock in b['hits']:
                assert d in team and n>0
                if t<=stop:
                    h['opening']+=n
                    h['openingFront']+=n*(d in front)
                    if melee and kind=='평타':
                        assert not lock
                        coupled[d][a]=t
                        overlap=max(overlap,sum(t-z<20 for z in coupled[d].values()))
                        history[d][t]+=1
                if t<=100:
                    h['first5']+=n
                    h['first5Front']+=n*(d in front)
                if w[8] is None or t<round(20*w[8]):
                    h['pre']+=n
                    h['preFront']+=n*(d in front)
            peak=max((n for t in history.values() for n in t.values()),default=0)
            h.update(withinSec3=int(overlap>=3),together2=int(peak>=2),together3=int(peak>=3))
            for z in g,'all':
                for r in 0,w[0]:
                    for sub in ('all','win' if w[2] else 'loss'):opening[z,r,sub].update(h)
                    for f in front:
                        u=team[f]
                        heal=u[2]==2 and u[5]!=4 and u[4] in (2,5,6)
                        damage=sum(a[3] for a in b['hits'] if a[2]==f and a[0]<=50)
                        pos[z,r,u[1]].append((u[7],f==first,heal,heal and f==first,stop>50,damage))
    assert not ref
    contact=table('contact')
    for x in contact:
        values=opening.pop((x['goal'],int(x['r']),x['subset']))
        check(x,values)
    assert not opening
    positions=table('contact-positions')
    for x in positions:
        rows=pos.pop((x['goal'],int(x['r']),int(x['pos'])))
        cohort=[(a[0],a[5]) for a in rows if a[4]]
        vals=dict(n=len(rows),maxHP=mean(a[0] for a in rows),first=sum(a[1] for a in rows),
                  healers=sum(a[2] for a in rows),healerFirst=sum(a[3] for a in rows),beforeCasualtyAt2_5=len(cohort),
                  hpMean=mean(a[0] for a in cohort),takenMean=mean(a[1] for a in cohort),
                  meanPctOfMax=100*mean(n/hp for hp,n in cohort))
        for k,v in vals.items():near(x,k,v,.000501)
    assert not pos
    refs={x['seed']:x['rows'].get('d30h2k15p0-keep',x['rows']['live']) for x in read(root/'ranged3'/'confirm.jsonl.xz')}
    trials=defaultdict(list)
    for row in read(data/'minimum.jsonl.xz'):
        ref=refs.pop(row['seed'])
        assert row['r']==ref['r']
        if ref['r']<18:continue
        w=ref['w'][1]
        assert len(row['tests'])==14
        A=row['tests']['d30h2k15']
        assert A==[w[i] for i in (2,3,5,6,7,8,9,10,12,13,14,15,17,21,25)]
        for arm,t in row['tests'].items():
            assert t[13]==int(arm!='d0h0k0' and w[21])
            if not w[21]:assert t==A
            for label,inc in [('all',True),('ranged',w[21]),('mixed',not w[21]),('exact',w[1]=='02600'),
                              ('exact3',w[1]=='02600' and row['healers']==3)]:
                if inc:trials[label,arm].append((t,t[0]-A[0]))
    assert not refs
    minimum=table('minimum')
    for x in minimum:
        vals=trials.pop((x['group'],x['model']))
        ws,sign=zip(*vals)
        counts=dict(n=len(vals),wins=sum(w[0] for w in ws),gainVsA=sign.count(1),lostVsA=sign.count(-1),
                    first5=sum(w[4] is not None and w[4]<=5 for w in ws),noKill=sum(w[5] is None for w in ws),
                    timeMed=median(w[3] for w in ws),long40=sum(w[3]>=40 for w in ws),active=sum(w[13] for w in ws))
        check(x,counts)
    assert not trials
    summary['auxiliary']=dict(contactSelectedFields=len(contact),positionsAll=len(positions),minimumSelectedFields=len(minimum))
if stage=='all':auxiliary()
def trajectories():
    pairs={(x['id'],x['seed']):x['tests'] for x in read(data/'paired.jsonl.xz')}
    rows=defaultdict(list)
    def vectors(hits,melee,tick):
        dest=defaultdict(int)
        for t,uid,damage,basic in hits:
            assert 1<=t<=100 and basic in (0,1) and damage>0
            if t<tick and (basic or not melee):dest[uid]+=damage
        return [len(dest),sum(dest.values()),max(dest.values(),default=0)]
    n=0
    for x in read(data/'window.jsonl.xz'):
        old=pairs.pop((x['id'],x['seed']))
        assert old.keys()==x['data'].keys()
        for r,hits in x['data'].items():
            assert set(hits)=={'L','F','A','AF'}
            now=old[r]
            for k,v in hits.items():
                assert vectors(v,False,101)+vectors(v,True,101)==now[k][16:22]
                n+=1
            for a,b in [('L','F'),('A','AF')]:
                deadline=min(round((now[a][5] or 60)*20),round((now[b][5] or 60)*20),101)
                for flag in (0,1):
                    v=(deadline-1,vectors(hits[a],flag,deadline),vectors(hits[b],flag,deadline))
                    for name in ['all',x['id']]:rows[name,r,a,b,str(flag)].append(v)
    assert not pairs
    windows=table('window')
    for x in windows:
        allPairs=rows.pop(tuple(x[i] for i in ('group','r','base','test','basic')))
        common=[(a,b) for _,a,b in allPairs if min(a[1],b[1])>0]
        fields=check(x,dict(n=len(allPairs),seconds=median(t for t,a,b in allPairs)/20,both=len(common),
            more=sum(a[2]/a[1]<b[2]/b[1] for a,b in common),less=sum(a[2]/a[1]>b[2]/b[1] for a,b in common)))
        for idx,label in enumerate(('base','test')):
            target=[p[idx] for p in common]
            totals=sum(p[1] for p in target)
            fields|=check(x,{label+'Damage':totals,label+'Share':div(sum(p[2] for p in target),totals),
                             label+'Targets':mean(p[0] for p in target) if target else None})
        assert fields|{'group','r','base','test','basic'}==set(x)
    assert not rows
    summary['window']=dict(compared=n,csvRows=len(windows))
def followup():
    samples={(g,s) for g in ('04400.2','02600.3','06200.2') for s in range(78001,78101)}
    rows=defaultdict(list)
    for x in read(data/'second.jsonl.xz'):
        s,g=x['seed'],x['id']
        samples.remove((g,s))
        w,tests=x['w'],x['tests']
        if w is None:
            assert not tests
            continue
        assert len(w)==45 and w[0]==18
        eligible=not w[20] and sum(map(int,w[1]))==8
        assert w[44]==int(eligible)==w[21]
        assert set(tests)==({'A','AF','AF2'} if eligible else set())
        if not eligible:continue
        assert tests['A']==short(w)
        assert tests['AF'][5]==tests['AF2'][5]
        if tests['AF'][5] is None or tests['AF'][5]>=8:assert tests['AF']==tests['AF2']
        for k,z in tests.items():
            trace(k,18,True,z[12:],z[4],z[5],z[9])
        for name in ('all',g):
            rows[name,'ranged'].append(tests)
            if g[:-2]==w[1]:rows[name,'exact'].append(tests)
    assert not samples
    second=table('second')
    remaining={(g,l,k) for g,l in rows for k in ('A','AF','AF2')}
    for x in second:
        g,l,a=x['group'],x['scope'],x['arm']
        remaining.remove((g,l,a))
        matched=rows[g,l]
        fields=inspect(x,[z[a] for z in matched])
        for b in ('A','AF'):
            counts=Counter(z[a][0]-z[b][0] for z in matched)
            fields|=check(x,{'gainVs'+b:counts[1],'lossVs'+b:counts[-1]})
        assert fields|{'group','scope','arm'}==set(x)
    assert not remaining
    summary['second']=dict(paths=300,eligible=len(rows['all','ranged']),csvRows=len(second))
if stage=='all':
    trajectories()
    followup()
def extra():
    merged={x['seed']:x for x in read(data/'minimum.jsonl.xz') if x.get('actual')=='02600'}
    assert len(merged)==59
    examples=defaultdict(list)
    for x in read(data/'follow.jsonl.xz'):
        before=merged.pop(x['seed'])['tests']
        base=x['results']
        assert set(base)=={'A','F','AF','A-noK','AF-noK','A-d20','AF-d20'}
        for name,key in [('A','d30h2k15'),('A-noK','d30h2k0'),('A-d20','d20h2k15')]:
            assert base[name]['v'][:12]==before[key][:12]
        for name,temp in base.items():
            stats,initial,after=temp['v'],temp['at'],temp['after']
            trace(name,18,True,stats[12:],stats[4],stats[5],stats[9])
            assert bool(initial)==(stats[5] is not None)
            assert (temp['next'] is not None)==(stats[7]>=2)
            if initial:
                assert initial[0]/20==stats[5] and initial[6]==stats[13] and initial[7]==stats[12]
                assert bool(after)==(stats[3]>=stats[5]+3-1e-6)
                if after:assert initial[0]+60==after[0]
            lead=initial and (stats[4] is None or stats[5]<stats[4])
            record=(temp,before,base)
            examples[name,'all'].append(record)
            result='win' if stats[0] else 'loss'
            examples[name,result].append(record)
            if lead:examples[name,'lead-'+result].append(record)
    assert not merged
    results=table('follow')
    for x in results:
        name=x['arm']
        values=examples.pop((name,x['subset']))
        matched=name.replace('F','')
        check(x,dict(n=len(values),win=sum(v['v'][0] for v,_,_ in values),
                    killed=sum(v['at'] is not None for v,_,_ in values),
                    killedTwo=sum(v['next'] is not None for v,_,_ in values),
                    firstBeforeSecond=sum(v['v'][4] is not None and (v['next'] is None or v['v'][4]<v['next']) for v,_,_ in values),
                    after=sum(v['after'] is not None for v,_,_ in values),
                    frontLost=sum(v['after'][3]<v['at'][3] for v,_,_ in values if v['after']),
                    healersLost=sum(v['after'][5]<v['at'][5] for v,_,_ in values if v['after'])))
        for label,key in [('A','A'),('AF','AF'),('matched',matched)]:
            flips=Counter(v['v'][0]-(base[key]['v'][0] if key else prior['d0h0k0'][0]) for v,prior,base in values)
            check(x,{'gainVs'+label:flips[1],'lossVs'+label:flips[-1]})
    assert not examples
    summary['auxiliary']['followSelectedFields']=len(results)
if stage=='all':extra()
def roles():
    grouped=defaultdict(Counter)
    for x in read(data/'contact.jsonl.xz'):
        for wave in x['contact']:
            tauK=round(20*wave['kill']) if wave['kill'] is not None else 1201
            tauD=round(20*wave['down']) if wave['down'] is not None else 1201
            by=defaultdict(Counter)
            for tick,_,uid,dmg,*other in wave['hits']:
                amounts=by[uid]
                if tick<tauK:amounts['pre']+=dmg
                if tick<=min(tauK,tauD):amounts['opening']+=dmg
                if tick<=100:amounts['first5']+=dmg
            for (uid,pos,race,star,job,grade,block,hp),peak in zip(wave['team'],wave['peak']):
                if grade==4:label='myth'
                elif job==0:label='base'
                elif job in (1,3,4):label='archer' if race==1 else 'attack'
                else:label='mage' if race==1 else 'support'
                first=uid==wave['first']
                front=pos in (13,33)
                amt=by[uid]
                metrics=dict(appear=1,front=front,first=first,frontFirst=first and front,
                             basicFirst=first and wave['cause']=='평타',front5=amt['first5'] if front else 0,
                             assigned3=peak[0]>=3,reach3=peak[1]>=3,opening=amt['opening'],pre=amt['pre'],first5=amt['first5'])
                for g,r in [('all',0),('all',wave['r']),(x['goal'],wave['r'])]:
                    for j,k in [(str(star),str(job)),('all','all')]:
                        grouped[g,r,race,j,k,label].update(metrics)
    lines=table('contact-roles')
    for row in lines:
        key=(row['goal'],int(row['r']),int(row['race']),row['star'],row['job'],row['role'])
        amounts=grouped.pop(key)
        check(row,amounts)
        near(row,'frontFirstPct',div(amounts['frontFirst'],amounts['front']),.00051)
    assert not grouped
    summary['auxiliary']['contactRolesAll']=len(lines)
if stage=='all':roles()
print(json.dumps(dict(status='PASS',**summary),indent=2))
