"""Cross-check raw campaigns and published outcomes, without importing the scorer."""
import hashlib,csv,sys,lzma,json
from collections import Counter,defaultdict
from pathlib import Path
from itertools import product
from statistics import mean,median
if not __debug__:raise SystemExit('Run without -O')
q=Path('docs/validation/v0.12.25/streak19')
p=Path('tools/balance-search/streak19')
plan=json.loads((p/'plan.json').read_bytes())
base='4bbe959e71a6d7e48f8acfbebc44ef89f0e6fd9e'
assert plan['base']==base
G=['04400.2','02600.3','06200.2']
C=['04220.2','04202.2','24200.2','flex.2']
assert plan['groups']==G and plan['controls']==C
Q=dict(zip(G,[[1,2,3,4],[2,3,4,5,6],[1,2]]))
assert plan['quotas']==Q
opts=json.loads((p/'options.json').read_bytes())
layout={**opts['positions'],'old':[13,33,2,42,21,0,40,10]}
assert plan['standard']==layout['old'] and all(len(x)==len(set(x))==8 for x in layout.values())
actions=['keep','save17','reserve','bank','raise','break','rage']
assert opts['hands']==actions
summary={'base':base,'status':'PASS','sha256':{},'counts':{},'tables':{}}
def checked(file):
    data=file.read_bytes()
    summary['sha256'][file.name]=hashlib.sha256(data).hexdigest()
    return data
def archive(name):return list(map(json.loads,lzma.decompress(checked(q/(name+'.jsonl.xz'))).splitlines()))
def ref(g):return g[-1]+'n/old/keep'
def expected(g,name):
    if name=='heals':return {str(x)+'n' for x in Q[g]}|{g[-1]+tail for tail in 'os'}
    if name=='train':return {f'{n}n/{pos}/{c}' for n,pos,c in product(Q[g],layout,actions)}
    if name=='mixed':return {'base','alt'}
    return set(picks[g]['test'])
def rng(seed,a,b,n):
    mask=2**32-1
    x=((seed^(a*1597334677)^(b*3812015801))+0x6d2b79f5)&mask
    y=((x^(x>>15))*(x|1))&mask
    y^=(y+((y^(y>>7))*(y|61)))&mask
    return ((y^(y>>14))*n)>>32
def rescue(seed,j):
    a,i=divmod(j-1,20)
    return i==2+rng(seed,a+1,8119,2) and (rng(seed,0,8118,3)+a)%3==2
def policy(row,h,p,c,g):
    for j,id,lv,job,right,fallback,k in row['jobs']:
        quota=int(h[0] if j<=19 else g[-1])
        chosen=int(right<quota) if lv==1 else int(h[1]=='o') if j<=19 and job==2 and h[1] in 'so' else fallback
        assert k==chosen and (lv!=1 or fallback==int(right<2))
    for w in row['w'][:3]:
        if not w[8]:continue
        assert sorted(x[1] for x in w[27])==sorted(layout[p])
        if not w[9]:continue
        default,dead,casting,hp,initial,alive=w[9]
        assert dead+alive==8 and initial==w[24]
        save=w[3]>1 and ((c=='save17' and w[0]==17) or c=='bank' or (c=='reserve' and hp*4>=3*initial))
        pick='hold' if save else c if c in ('break','rage') or (c=='raise' and dead) else default
        assert pick==w[6] and (not casting or default=='break')
bosses=defaultdict(set)
def legit(row,seed,g,s):
    waves=row['w'];r=row['end']
    assert [w[0] for w in waves]==list(range(17,r+1)) and r<=60
    assert row['clear']==int(r==60 and waves[-1][2]==1)
    hp=waves[0][3] if waves else 0
    for w in waves:
        j=w[0]
        s['rounds']+=1
        assert len(w)==29 and w[3]==hp and 1<=hp<=3 and w[4]==hp-1+w[2] and w[18]==w[28]
        assert not w[7] or w[2]
        assert w[2]==w[7] or w[6] not in (None,'hold')
        if w[6]:assert not w[7] and w[6] in ('break','guard','raise','rage','hold')
        hp=w[4]
        if hp<3 and w[2] and rescue(seed,j):
            hp+=1;s['restored']+=1
        assert (w[25] is not None)==(j%5==0)
        if w[25]:
            s['boss']+=1;bosses[seed,j].add(w[25])
            assert not w[8] and not w[9]
        if j>=20:
            assert not w[8] and not any(w[25+z] for z in (1,2)) and not w[9]
            continue
        team=w[27]
        assert len({a[0] for a in team})==len({a[1] for a in team})==len(team)
        assert all(0<=a[1]<50 and a[1]%10<4 for a in team)
        assert [sum(a[2]==o for a in team) for o in range(5)]==list(map(int,w[1]))
        assert [sum(a[2]==2 and a[3]!=4 and a[5]==k for a in team) for k in range(7)]==w[10]
        eight=len(team)==8 and all(a[2] in (1,2) or (a[2]==0 and a[3]!=4 and a[5] in (2,5,6)) for a in team)
        if g in C:s['mixedEligible']+=int(eight)
        assert w[8]==(eight and g not in C)
        if w[8]:
            s['eligible']+=1
            assert w[26]==[next((a[0] for a in team if a[1]==p),None) for p in layout['old']]
            assert bool(w[9])==bool(w[6])
            if w[9]:s['crisis']+=1;assert w[5]==100
        else:assert w[26] is None and w[9] is None
    assert hp==row['life'] and (r==60 or hp==0)
def paths(name):
    rows=archive(name)
    lo,hi={'heals':(81001,81024),'train':(81001,81024),'holdout':(82001,82100),'mixed':(82001,82030)}[name]
    assert [(x['id'],x['seed']) for x in rows]==list(product(sorted(C if name=='mixed' else G),range(lo,hi+1)))
    stats=Counter()
    d=defaultdict(dict)
    for x in rows:
        g,seed=x['id'],x['seed']
        raw,same=x['rows'],x['same']
        assert not raw.keys()&same.keys() and raw.keys()|same.keys()==expected(g,name)
        assert set(same.values())<=raw.keys()
        stats['actual']+=len(raw);stats['reused']+=len(same)
        for r in raw.values():legit(r,seed,g,stats)
        if name=='mixed':
            assert x['arm']==picks[G[0]]['pick']
            assert raw['base']==raw['alt']
        for k in sorted(expected(g,name)):
            old=same.get(k,k)
            r=raw[old]
            d[g,seed][k]=r
            if name=='mixed':continue
            h,pos,c=(k,'old','keep') if name=='heals' else k.split('/')
            policy(r,h,pos,c,g)
            if name!='heals' and any(w[8] for w in r['w']):assert old.split('/')[1]==pos
        if name not in ('heals','mixed'):
            for h in {k.split('/')[0] for k in d[g,seed]}:
                scoped=[r for k,r in d[g,seed].items() if k.startswith(h+'/')]
                assert len({(r['w'][0][3],r['w'][0][5],r['w'][0][1]) if r['w'] else (r['end'],) for r in scoped})==1
    summary['counts'][name]=dict(stats)
    assert all(len(s)==1 for s in bosses.values())
    summary['uniqueBossStarts']=len(bosses)
    return d
heals=paths('heals')
if sys.argv[1:]==['heals']:
    print(summary['counts'])
    raise SystemExit
train=paths('train')
for ids,runs in heals.items():
    for h,r in runs.items():
        if h.endswith('n'):assert train[ids][h+'/old/keep']==r
if sys.argv[1:]==['train']:
    print(summary['counts'])
    raise SystemExit
def check(name,expected,unordered=None):
    rows=list(csv.DictReader(checked(q/(name+'.csv')).decode().splitlines()))
    if unordered:
        key=lambda r:tuple(str(r[k]) for k in unordered)
        expected.sort(key=key);rows.sort(key=key)
        assert len(set(map(key,expected)))==len(expected)
    assert len(rows)==len(expected),(name,len(rows),len(expected))
    for i,(e,row) in enumerate(zip(expected,rows)):
        assert set(e)==set(row),(name,i,set(e)^set(row))
        for k,x in e.items():
            if type(x)==float:ok=abs(x-float(row[k]))<.50001e-5
            else:ok=row[k]==('' if x is None else str(x))
            assert ok,(name,i,k,x,row[k])
    summary['tables'][name]=dict(records=len(rows),cells=sum(len(r) for r in rows))
def pairs(v):
    fails=[w[0] for w in v['w'] if w[0]<20 and w[2]==0]
    return sum(b==a+1 for a,b in zip(fails,fails[1:]))
def hearts(v,j):
    return next((w[3] for w in v['w'] if w[0]==j),0)
def totals(vs):
    dist=Counter(map(pairs,vs))
    out=dict(n=len(vs),clear=sum(v['clear'] for v in vs),pairs=dist[1]+2*dist[2],streak=dist[1]+dist[2],
             triple=dist[2],noStreak20=sum(hearts(v,20)>0 and pairs(v)==0 for v in vs))
    for j in [17,18,19,20,21,25,26,30,40,60]:
        wc=[w for v in vs for w in v['w'] if w[0]==j]
        out[f'r{j}']=len(wc)
        out[f'w{j}']=sum(w[2] for w in wc)
        if j in (17,20,25):
            hp=[w[3] for w in wc]
            hist=Counter(hp)
            hist[0]=len(vs)-len(hp)
            out.update({f'r{j}life{k}':hist[k] for k in range(4)})
            out[f'hp{j}']=sum(hp)
            out[f'avg{j}']=float(mean(hp)) if hp else None
    return out
def group(data,g,k):return [x[k] for (goal,_),x in data.items() if goal==g]
def board(g):
    scores={k:totals(group(train,g,k)) for k in expected(g,'train')}
    normal=scores[ref(g)]
    order=[]
    for k,t in scores.items():
        differences=''.join(letter for letter,a,b in zip('HPC',ref(g).split('/'),k.split('/')) if a!=b)
        bad=' '.join(i for i in ('r17','r20','r25','clear') if t[i]<normal[i])
        order.append(dict(group=g,key=k,axes=differences,reject=bad,**t))
    return sorted(order,key=lambda t:(bool(t['reject']),-t['hp20'],-t['r20'],-t['hp25'],-t['r25'],-t['clear'],t['pairs'],len(t['axes']),bool(t['axes']),t['key']))
check('heals',[dict(group=g,job=h,**totals(group(heals,g,h))) for g in G for h in sorted(expected(g,'heals'))])
boards={g:board(g) for g in G}
check('train',[x for g in G for x in boards[g]])
picks=json.loads(checked(q/'selection.json'))
assert set(picks)==set(G)
summary['selection']={}
for g,rows in boards.items():
    b=ref(g)
    best=rows[0]['key']
    single={i:next(x['key'] for x in rows if x['axes']==i) for i in 'HPC'}
    levels=[]
    for j,(a,c) in enumerate(zip(b.split('/'),best.split('/'))):
        levels.append([a,c if a!=c else single['HPC'[j]].split('/')[j]])
    grid={'/'.join(x) for x in product(*levels)}
    r=picks[g]
    assert r['pick']==best and r['base']==b and r['single']==single
    assert set(r['grid'])==grid and len(grid)==8
    assert grid.union(single.values())<=set(r['test'])<=set(scores['key'] for scores in rows)
    assert len(set(r['test']))==len(r['test'])
    summary['selection'][g]=best
if sys.argv[1:]==['rank']:
    print(summary['tables'],summary['selection'])
    raise SystemExit
# The two single-battle probes must begin from the same unmodified policy as the grid.
posRows={(x['id'],x['seed']):x for x in archive('position')}
handRows={(x['id'],x['seed']):x for x in archive('hand')}
assert set(posRows)==set(handRows)==set(train)
side=Counter()
for key,arms in train.items():
    g,i=key
    v=arms[ref(g)]
    pos,hand=posRows[key],handRows[key]
    assert (v['end'],v['life'],v['clear'])==(hand['r'],hand['life'],hand['clear'])
    assert pos['last']==v['end']
    compare={e['r']:e for e in pos['waves']}
    assert set(compare)=={w[0] for w in v['w'] if w[8]}
    for w in v['w']:
        if w[0]>25:break
        r=w[0]
        h=hand['rounds'][r-1]
        assert [h[z] for z in ('life','before','action','natural','final')]==[w[j] for j in (3,5,6,7,2)]
        side['matchedHandRounds']+=1
        if r<=19 and h['crisis']:
            side['offered']+=int(not w[7])
            side['chosenWin']+=int(not w[7] and w[2])
            assert h['probes'][w[6] or 'hold']==[w[j] for j in (2,16,13,14)]
        if not w[8]:continue
        z=compare[r]
        assert z['hp']==w[3] and z['actual']==w[1]
        assert [z['results']['old'][j] for j in (0,1,2,3,4,7,8,9,10,11)]==[w[j] for j in (2,7,6,16,14,13,17,19,18,20)]
        side['matchedPositionRounds']+=1
summary['crosschecks']=dict(side)
def gains(a,b,j):
    return sum(hearts(x,j)==0 and hearts(y,j)>0 for x,y in zip(a,b))
def compare(a,b):
    shared=[(x,y) for x,y in zip(a,b) if min(x['end'],y['end'])>=17]
    out={'both17':len(shared)}
    for i,name in enumerate(('ref','pick')):
        vs=[t[i] for t in shared]
        out[name]=dict(streak=sum(pairs(v)>0 for v in vs),out17=sum(v['end']==17 for v in vs),
                       noStreak20=sum(v['end']>=20 and pairs(v)==0 for v in vs),reached20=sum(v['end']>=20 for v in vs))
    for j in (20,25):
        reached=[(hearts(x,j),hearts(y,j)) for x,y in zip(a,b) if min(x['end'],y['end'])>=j]
        out['shared'+str(j)]=dict(n=len(reached),before=sum(x for x,y in reached),after=sum(y for x,y in reached),
                                  up=sum(x<y for x,y in reached),down=sum(x>y for x,y in reached))
        out['gain'+str(j)]=gains(a,b,j)
        out['drop'+str(j)]=gains(b,a,j)
    return out
hold=paths('holdout')
summary['paired']={}
all_ref=[];all_pick=[]
for g in G:
    a=group(hold,g,ref(g));b=group(hold,g,picks[g]['pick'])
    summary['paired'][g]=compare(a,b)
    all_ref.extend(a);all_pick.extend(b)
summary['paired']['all']=compare(all_ref,all_pick)
summary['aggregate']={'ref':totals(all_ref),'pick':totals(all_pick)}
if sys.argv[1:]==['holdout']:
    print(summary['crosschecks'],summary['paired'],summary['aggregate'])
    raise SystemExit
mixed=paths('mixed')
def check_guided(x,both,g,stats,applied):
    t=x['trace'];v=both['guided']
    votes={(r,id):before for r,id,before in t['training']}
    assert len(votes)==len(t['training'])
    stats['training']+=len(votes)
    stats['changedTraining']+=sum(k==0 for k in votes.values())
    for j,id,lv,job,right,orig,k in v['jobs']:
        before=int(right<int(g[-1])) if lv==1 else orig
        if lv==1 and (j,id) in votes:
            assert j<=19 and before==votes.pop((j,id)) and k==1
        else:assert k==before
    assert not votes or g in C
    moves={entry[0]:entry[1:] for entry in t['moves']}
    assert len(moves)==len(t['moves'])
    stats['layoutRounds']+=len(moves)
    if not any(not e[2] for e in t['training']) and not moves:assert both['base']==v
    for w in v['w'][:3]:
        supported=w[1] in (('04400','06200') if applied else ('04400','02600','06200'))
        assert supported==(w[0] in moves)
        if w[9]:assert w[6]==w[9][0]
        if not supported:continue
        m=moves.pop(w[0]);pos=dict(m)
        assert [p for uid,p in m]==layout['back5edge' if w[1]=='04400' else 'back5']
        assert pos=={a[0]:a[1] for a in w[27]}
    assert not moves
def confirm():
    arms=json.loads(checked(p/'confirm.json'))
    assert arms['seeds']==[83001,83100] and arms['strategy']==dict(zip(G,['4n/back5edge/keep','6n/back5/keep','2n/back5/keep']))
    rows=archive('confirm')
    assert [(x['id'],x['seed']) for x in rows]==list(product(sorted(G),range(83001,83101)))
    data=defaultdict(dict);stats=Counter()
    for x in rows:
        g=x['id'];seed=x['seed']
        names={'base':ref(g),'pick':picks[g]['pick'],'revised':arms['strategy'][g],'guided':'guided'}
        rows,same=x['rows'],x['same']
        assert set(rows).isdisjoint(same) and set(rows)|set(same)==set(names.values())
        assert set(same.values())<=set(rows) and 'guided' in rows
        stats['actual']+=len(rows);stats['reused']+=len(same)
        for row in rows.values():legit(row,seed,g,stats)
        for name,key in names.items():
            old=same.get(key,key);v=rows[old]
            data[g,seed][name]=v
            if name=='guided':continue
            policy(v,*key.split('/'),g)
            if any(w[8] for w in v['w']):assert old.split('/')[1]==key.split('/')[1]
        both=data[g,seed]
        check_guided(x,both,g,stats,False)
    summary['counts']['confirm']=dict(stats)
    summary['confirm']={k:totals([v[k] for v in data.values()]) for k in names}
    summary['finishSeeds']={k:[(g,seed) for (g,seed),x in data.items() if x[k]['clear']] for k in names}
    summary['guidance']={g:compare(group(data,g,'base'),group(data,g,'guided')) for g in G}
    summary['guidance']['all']=compare([x['base'] for x in data.values()],[x['guided'] for x in data.values()])
    return data
assert all(len(z)==1 for z in bosses.values())
if sys.argv[1:]==['mixed']:
    print(summary['counts'],summary['uniqueBossStarts'])
    raise SystemExit
extra=confirm()
summary['uniqueBossStarts']=len(bosses)
assert all(len(z)==1 for z in bosses.values())
def hand80():
    alt={(x['id'],x['seed']):x['row'] for x in archive('hand80')}
    assert len(alt)==len(archive('hand80'))
    def save(w):
        return bool(w[9] and w[3]>1 and w[9][0]!='hold' and 5*w[9][3]>=4*w[9][4])
    paired={}
    s=Counter()
    for (g,seed),arms in hold.items():
        x=arms[ref(g)]
        y=alt.get((g,seed),x)
        paired[g,seed]=(x,y)
        assert any(save(w) for w in x['w'])==(x is not y)
        if x is y:continue
        legit(y,seed,g,s)
        first=next(i for i,w in enumerate(x['w']) if save(w))
        assert x['w'][:first]==y['w'][:first]
        for w in y['w']:
            if w[9]:assert w[6]==('hold' if save(w) else w[9][0])
    assert set(alt)<=set(hold)
    out=[]
    for g in G+['all']:
        group=[xy for (k,i),xy in paired.items() if g in ('all',k)]
        for index,label in enumerate(('keep','hold80')):
            vs=[xy[index] for xy in group]
            x=[v[0] for v in group]
            ws=[w for v in vs for w in v['w']]
            record=dict(group=g,policy=label,**totals(vs),replayed=sum(a is not b for a,b in zip(x,vs)),
                opportunities=sum(bool(w[9]) for w in ws),changes=index*sum(save(w) for w in ws),
                clearGain=sum(a['clear']<b['clear'] for a,b in zip(x,vs)),
                clearDrop=sum(a['clear']>b['clear'] for a,b in zip(x,vs)))
            for j in (20,25,60):
                for side,a,b in [('gain',x,vs),('drop',vs,x)]:
                    record[side+str(j)]=gains(a,b,j)
                    record[side+'Hearts'+str(j)]=sum(hearts(a1,j)<hearts(b1,j) for a1,b1 in zip(a,b))
            out.append(record)
    check('hand80',out)
summary['holdoutFinish']=[(g,i) for (g,i),x in hold.items() if x[picks[g]['pick']]['clear']]
summary['mixed']={g:totals(group(mixed,g,'base')) for g in C}
summary['confirmGroups']={g:{k:totals(group(extra,g,k)) for k in ('base','pick','revised','guided')} for g in G}
hand80()
assert all(len(z)==1 for z in bosses.values())

def deployed():
    case=json.loads(checked(p/'applied.json'))
    assert case['seeds']==[84001,84100] and case['controls']==[84001,84030]
    rows=archive('applied')
    assert [(x['id'],x['seed']) for x in rows]==[(g,seed) for g in sorted(G+C) for seed in range(84001,84031 if g in C else 84101)]
    data={}
    stats={'target':Counter(),'other':Counter()}
    for x in rows:
        g=x['id'];seed=x['seed'];both=x['rows']
        assert not x['same'] and set(both)=={'guided','base'}
        tally=stats['target' if g in G else 'other']
        for v in both.values():legit(v,seed,g,tally)
        if g in G:policy(both['base'],g[-1]+'n','old','keep',g)
        check_guided(x,both,g,tally,True)
        tally['actual']+=2
        tally['different']+=int(both['base']!=both['guided'])
        data[g,seed]=both
    summary['counts']['applied']=dict(stats['target'])
    summary['counts']['other']=dict(stats['other'])
    summary['applied']={}
    summary['appliedPairs']={}
    for g in G+C+['all','mixed']:
        ys=[x for (group,seed),x in data.items() if g==group or g=='all' and group in G or g=='mixed' and group in C]
        summary['applied'][g]={k:totals([x[k] for x in ys]) for k in ('base','guided')}
        summary['appliedPairs'][g]=compare([x['base'] for x in ys],[x['guided'] for x in ys])
    summary['appliedFinish']={k:[(g,seed) for (g,seed),x in data.items() if g in G and x[k]['clear']] for k in ('base','guided')}
    return data
applied=deployed()
summary['uniqueBossStarts']=len(bosses)
assert all(len(z)==1 for z in bosses.values())
def link(a,b):
    r=dict(n=len(a),clearGain=sum(x['clear']<y['clear'] for x,y in zip(a,b)),clearDrop=sum(x['clear']>y['clear'] for x,y in zip(a,b)))
    for j in (17,20,25,60):
        both=[(hearts(x,j),hearts(y,j)) for x,y in zip(a,b) if min(x['end'],y['end'])>=j]
        r[f'gain{j}']=gains(a,b,j);r[f'drop{j}']=gains(b,a,j)
        r[f'common{j}']=len(both)
        r[f'hpA{j}']=sum(x for x,y in both);r[f'hpB{j}']=sum(y for x,y in both)
        r[f'more{j}']=sum(y>x for x,y in both);r[f'less{j}']=sum(y<x for x,y in both)
    for side,xs,ys in [('a',a,b),('b',b,a)]:
        joint=[x for x,y in zip(xs,ys) if min(x['end'],y['end'])>=17]
        t=totals(joint)
        r[side+'Streak']=t['streak'];r[side+'Triple']=t['triple']
        r[side+'Exit17']=len(joint)-t['r18'];r[side+'Safe20']=t['noStreak20']
    return r
def wave_row(ws):
    d=Counter(w[6] for w in ws)
    r=dict(n=len(ws),win=sum(w[2] for w in ws),exactRanged=sum(w[8] for w in ws),
           fullGauge=sum(w[5]==100 for w in ws),opportunities=len(ws)-d[None],reversed=sum(w[2]-w[7] for w in ws),
           earlyDown=sum(w[14] is not None and w[14]<=5 for w in ws),noKill=sum(not w[13] for w in ws),
           firstBasic=sum(w[15]=='평타' for w in ws))
    for i in range(7):r['job'+str(i)]=sum(w[10][i] for w in ws)
    for k in ('raise','hold','break','rage','guard'):r[k]=d[k]
    for k,i in zip('stars3 rank killed seconds damage healed taken shield priestAttack hp atk foeHP'.split(),[11,12,13,*range(16,25)]):
        r[k]=mean(w[i] for w in ws)
    return r
def all_reports():
    table=json.loads(checked(q/'counts.json'))
    all_data=dict(heals=heals,train=train,holdout=hold,mixed=mixed,confirm=extra,applied=applied)
    for name,data in all_data.items():
        c=Counter(summary['counts'][name])
        if name=='applied':c+=Counter(summary['counts']['other'])
        observed=dict(starts=len(data),executed=c['actual'],reused=c['reused'],waves=c['rounds'],boss=c['boss'],bossActions=0)
        if name in ('applied','confirm'):
            grouped=defaultdict(list)
            for x in archive(name):grouped[x['id']].append(x['trace'])
            observed['advice']={g:dict(moves=sum(len(t['moves']) for t in xs),promotions=sum(len(t['training']) for t in xs),
                changed=sum(not u[2] for t in xs for u in t['training'])) for g,xs in grouped.items()}
        assert observed==table[name]
    assert set(table)==set(all_data)
    revised=json.loads((p/'confirm.json').read_text())['strategy']
    linked=defaultdict(list)
    clears=[]
    for name in ('holdout','mixed','confirm','applied'):
        for (g,seed),xs in all_data[name].items():
            if name=='holdout':
                s=picks[g]['single']
                names={**{key:key for key in xs},'base':ref(g),'pick':picks[g]['pick'],'updated':revised[g],
                    'healing':s['H'],'position':s['P'],'response':s['C'],'two':'2n/old/keep',
                    'save17':g[-1]+'n/old/save17','reserve':g[-1]+'n/old/reserve'}
            elif name=='confirm':names={'base':'base','pick':'pick','updated':'revised','guided':'guided'}
            else:names={k:k for k in xs}
            for tag,key in names.items():
                a,b=xs[names['base']],xs[key]
                linked[name,g,tag].append((a,b))
                if '/' not in tag:linked[name,'ranged' if g in G else 'controls',tag].append((a,b))
                if g in G and tag in ('base','pick','updated','guided') and b['clear']:
                    clears.append(dict(phase=name,group=g,label=tag,seed=seed))
    campaigns=[];paired=[];waves=[]
    for (name,g,tag),links in linked.items():
        info=dict(phase=name,group=g,label=tag)
        a,b=zip(*links)
        campaigns.append({**info,**totals(b)})
        if tag!='base':paired.append({**info,**link(a,b)})
        if tag not in ('base','pick','updated','guided','alt'):continue
        buckets=defaultdict(list)
        for v in b:
            for w in v['w']:
                j=w[0]
                if j not in (17,18,19,20,25,30,40,60):continue
                buckets[j,'all'].append(w)
                if w[8]:buckets[j,'eligible'].append(w)
                if w[1]==g.split('.')[0]:buckets[j,'exact'].append(w)
        for (j,k),bucket in buckets.items():waves.append(dict(**info,r=j,scope=k,**wave_row(bucket)))
    ix=['phase','group','label']
    check('campaign',campaigns,ix);check('pairs',paired,ix);check('waves',waves,ix+['r','scope']);check('clears',clears,ix+['seed'])
all_reports()
print(json.dumps(summary,indent=2))
