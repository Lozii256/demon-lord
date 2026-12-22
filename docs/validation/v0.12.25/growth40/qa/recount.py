"""Recount raw paired arms without importing the evaluation/simulation scripts."""
import itertools,json,lzma,re,csv
from collections import Counter, defaultdict
from pathlib import Path
if not __debug__:raise SystemExit('Run without -O')
root=Path(__file__).resolve().parents[1]
plan=json.loads(Path("tools/balance-search/growth40/plan.json").read_text())
core=['base','keep','focus','both']
ids=['04400.2','02600.3','06200.2']
controls=['04220.2','04202.2','24200.2','flex.2']
cohorts=['test','confirm','extraA','extraB']
follow=json.loads(Path("tools/balance-search/growth40/follow.json").read_text())
replicas=['replicaA','replicaB']
assert follow['replicaA']==[94001,94600] and follow['replicaB']==[95001,95600] and follow['otherGoals']==150
assert plan['core']==core and plan['groups']==ids and plan['controls']==controls
assert plan['train']==[85001,85100,86001,86100] and plan['mixed']==[91001,91030]
for i,k in enumerate(cohorts):
    assert plan[k]==[90001+1000*i,90100+1000*i]
def load(name):
    rows={}
    with lzma.open(root/(name+'.jsonl.xz')) as f:
        for line in f:
            v=json.loads(line)
            k=(v['seed'],v['id'])
            assert k not in rows
            rows[k]=v
    return rows
def won(row):
    return row['end']>=40 and row['w'][9]['win']==1
def altered(row):
    return [x[0] for x in row['keep'] if x[-1]]+[x[0] for x in row['train'] if x[2]!=x[4]]+[x[0] for x in row['moves']+row['skip']]
def measures(rows):
    return dict(n=len(rows),enter40=sum(v['end']>=40 for v in rows),
                win40=sum(map(won,rows)),after40=sum(v['w'][9]['after'] for v in rows if v['end']>=40),
                enter60=sum(v['end']==60 for v in rows),clear=sum(v['clear'] for v in rows),
                changed=sum(bool(altered(v)) for v in rows),acts=sum(len(altered(v)) for v in rows))
def net(base,alt):
    gains=[]
    for fn in (won,lambda v:v['clear']):
        cases=[fn(y)-fn(x) for x,y in zip(base,alt,strict=True)]
        gains.extend((cases.count(1),cases.count(-1)))
    return gains
ordinary=set(range(31,40))-{35}
def first(seed,rnd,stream,upper):
    # game.mjs rng, single draw per crossroads stream
    mask=(1<<32)-1
    x=((seed^(rnd*1597334677)^(stream*3812015801))+0x6d2b79f5)&mask
    z=((x^(x>>15))*(x|1))&mask
    z^=(z+((z^(z>>7))*(z|61)))&mask
    return ((z^(z>>14))*upper)>>32
def verify(seed,label,row,ref):
    assert row['checkpoint']==ref['checkpoint'] and re.fullmatch('[0-9a-f]{24}',row['checkpoint'])
    assert all(x[0] in ordinary and x[0]<=row['end'] for x in row['train']+row['keep']+row['skip'])
    allowed=ordinary.copy() if label.startswith('back') or label=='guard' else set()
    if '40/' in label:allowed.add(40)
    if label=='four':
        allowed=ordinary|{40}
        for rnd,uid,pos in row['moves']:
            assert row['w'][rnd-31]['actual']=='04400'
            assert pos in ([3,43,13,33,1,41,10,30] if rnd==40 else [11,31,1,41,21,0,40,20])
        assert all(x[2]==x[4] for x in row['train'])
    assert all(x[0] in allowed and x[0]<=row['end'] for x in row['moves'])
    assert label.startswith('save') or not row['skip']
    for rnd,a,b,n,y in row['keep']:
        assert b[1] in (1,2) and b[2]!=4 and 1<=n<=3
        assert y==int(label=='both' or label.startswith('keep'))
    for rnd,c,t,f,z in row['train']:
        assert f[1]==1 and f[3]==2
        if label in core: assert z==(f if label in ('focus','both') else t)
    changed=altered(row)
    if not changed:assert row==ref
    else:assert row['w'][:min(changed)-31]==ref['w'][:min(changed)-31]
    waves=row['w']
    assert [u['r'] for u in waves]==list(range(31,row['end']+1))
    assert row['end']<=60 and row['life']==waves[-1]['after']
    assert row['end']==60 or row['life']==0
    assert row['clear']==int(row['end']==60 and waves[-1]['win'])
    for i,w in enumerate(waves):
        r=w['r']
        counts['waves']+=1
        assert 1<=w['life']<=3 and w['win'] in (0,1)
        assert w['after']==w['life']+w['win']-1
        if i:
            prev=waves[i-1]
            # Normal mode region 3, type 2, expert picks option 0 on win.
            found=r==44+first(seed,3,8119,2) and first(seed,0,8118,3)==0
            gain=int(found and prev['win'] and prev['after']<3)
            assert w['life']==prev['after']+gain
            counts['rescue']+=gain
        assert (w['boss'] is not None)==(r%5==0)
        if w['boss']:
            assert re.fullmatch('[0-9a-f]{24}',w['boss'])
            assert bosses.setdefault((seed,r),w['boss'])==w['boss']
            counts['bosses']+=1
        if r not in (31,39,40,60):continue
        counts['stats']+=1
        a=w['army']
        assert len(a)==len({u[0] for u in a})==len({u[1] for u in a})
        assert sorted(u[0] for u in a)==sorted(u[0] for u in w['stats'])
        assert [sum(u[i] for u in a) for i in (7,8)]==[w['hp'],w['atk']]
        assert sum(u[2]==1 and u[4]==3 for u in a)==w['elf3']
        assert [sum(u[2]==i for u in a) for i in range(5)]==[x[0] for x in w['races']]
        assert w['elfDamage']==w['races'][1][1]
        totals=[w['damage']+w['handDamage'],w['heal'],w['taken']]
        assert [sum(u[i] for u in w['stats']) for i in (1,2,3)]==totals
        assert [sum(u[i] for u in w['races']) for i in (1,2,3,4)]==totals+[w['shield']]
def paired(arms):
    base=arms['base']
    return {k:{**measures(rows),'paired':net(base,rows)} for k,rows in arms.items()}
def eligible(army):
    return (len(army)==8 and all(u[6]>=2 and u[2] in (1,2) for u in army)
            and sum(u[2]==2 for u in army) in (2,4))
def check_layout(new,old):
    assert new['w'][:9]==old['w'][:9]
    assert all(new[k]==old[k] for k in ('keep','skip','train'))
    assert [m for m in new['moves'] if m[0]<40]==old['moves']
    if old['end']<40 or not eligible(old['w'][9]['army']):
        assert new==old
        return
    pre,post=[v['w'][9] for v in (old,new)]
    assert all(pre[k]==post[k] for k in ('life','actual','boss','hp','atk','hand','rank','stars','foeHP'))
    army={u[0]:u[1] for u in pre['army']}
    for rnd,uid,pos in new['moves']:
        if rnd!=40:continue
        occupied=[v for v,p in army.items() if p==pos]
        if occupied:army[occupied[0]]=army[uid]
        army[uid]=pos
    assert sorted(army.values())==[1,3,10,13,30,33,41,43]
    assert army=={u[0]:u[1] for u in post['army']}
    assert sorted([u[0],*u[2:]] for u in pre['army'])==sorted([u[0],*u[2:]] for u in post['army'])
    counts['layout']+=1
def phase(name):
    source={'extend':'train','replicaMixed':'mixed'}.get(name,name)
    extra=name=='extend'
    group=controls if source=='mixed' else ids
    replica=name in replicas
    first,last=(follow if replica else plan)[source][:2]
    expected={(seed,g) for seed in range(first,last+1) for g in group
              if not replica or g=='04400.2' or seed-first<follow['otherGoals']}
    if source=='train':
        expected.update(itertools.product(range(86001,86101),group))
        old={}
        universe=set()
        for label in ('holdout','confirm'):
            played=load('../passage28/played-'+label)
            raw=load("../passage28/base-"+label)
            universe.update(raw)
            assert {k for k,v in raw.items() if v["rows"]["base"]["end"]>=26}==set(played)
            old.update({k:v['rows']['played'] for k,v in played.items()})
        assert universe==expected
        expected={k for k,x in old.items() if x['end']>=31}
    base={k:v['base'] for k,v in load('base-'+source).items()}
    assert set(base)==expected
    trials=load('trial-'+name)
    if source=='mixed':
        for v in base.values():
            assert all(w['actual'] not in ('04400','06200') for w in v['w'] if w['r'] in ordinary|{40})
    assert set(trials)=={k for k,v in base.items() if v['end']>=31}
    for k,v in base.items():
        if k not in trials:assert not v['clear'] and not v['life'] and not v['w'] and v['checkpoint'] is None
    keys=core+plan['optional'] if name=='train' else selection['test']
    assert len(keys)==len(set(keys)) and set(core)<=set(keys)
    if extra:keys=['base']+[x for x in keys if '40/' in x]
    if name.startswith('replica'):keys=['base','four']
    originals=load('trial-train') if extra else None
    single=load('screen-train') if extra else {}
    assert not extra or set(single)=={k for k,r in base.items() if r['end']>=40}
    all_rows=defaultdict(list)
    for k,trial in sorted(trials.items()):
        rows,same=trial['rows'],trial['same']
        assert not rows.keys()&same.keys() and rows.keys()|same.keys()==set(keys)
        assert rows['base']==base[k]
        for key,alias in same.items():
            if key=='four':
                assert alias=='base'
                assert not any(w['r'] in ordinary|{40} and w['actual']=='04400' for w in base[k]['w'])
                counts['fourAlias']+=1
            elif '40/' in key:
                assert alias==(key.split('40/')[0] or 'base')
                prior=rows[alias]
                if prior['end']>=40:
                    team=prior['w'][9]['army']
                    assert not eligible(team)
                counts['layoutAlias']+=1
            else:
                assert alias==dict(keep='base',both='focus').get(key,key[4:].lower())
                assert not rows[alias]['keep']
        counts['alias']+=len(same)
        for key in keys:
            row=rows[same.get(key,key)]
            if key in rows:verify(k[0],key,row,base[k])
            if '40/' in key:
                prefix=key.split('40/')[0] or 'base'
                prior=originals[k]['rows'][prefix] if extra else rows[prefix]
                check_layout(row,prior)
                if extra and prefix=='base' and k in single:
                    w=row['w'][9]
                    assert single[k]['rows'][key]==dict({f:w[f] for f in ('win','action','first','before','damage','heal')},moves=len(row['moves']))
                    counts['screenMatch']+=1
            all_rows[key].append(row)
    return {'starts':600 if source=='train' else len(base),'distinct31':len({k[0] for k in trials}),
            'arms':paired(all_rows),'checks':dict(counts)},all_rows,sorted(trials)
report={}
combined=defaultdict(list)
bygoal={k:defaultdict(list) for k in ids}
per_goal={}
samples_by_phase={}
shared_boss={}
for name in ['train','extend',*cohorts,'mixed',*replicas,'replicaMixed']:
    counts=Counter()
    bosses={}
    if name!='train':selection=json.loads((root/'selection.json').read_text())
    report[name],samples,pairs=phase(name)
    report[name]['checks']['uniqueBosses']=len(bosses)
    for boss_id,sig in bosses.items():assert shared_boss.setdefault(boss_id,sig)==sig
    samples_by_phase[name]=samples,pairs
    if name.startswith('replica'):
        tally=Counter()
        labels=load('played-'+name)
        assert labels.keys()==set(pairs)
        for pair,row in zip(pairs,samples['four'],strict=True):
            shown=[w['r'] for w in row['w'] if w['r'] in ordinary|{40} and w['actual']=='04400']
            item=dict(seed=pair[0],id=pair[1],rounds=len(shown),cain=int(40 in shown),tips=len(shown)*8,end=row['end'],clear=row['clear'])
            assert labels[pair]==item
            tally.update({k:item[k] for k in ('rounds','cain','tips')})
        report[name]['played']=dict(tally)
    if name in replicas:
        per_goal[name]={g:paired({arm:[v for k,v in zip(pairs,rows,strict=True) if k[1]==g] for arm,rows in samples.items()}) for g in ids}
    if name in cohorts:
        for arm,rows in samples.items():
            combined[arm].extend(rows)
            for k,v in zip(pairs,rows,strict=True):bygoal[k[1]][arm].append(v)
if combined:
    report['combined']=paired(combined)
    report['byGoal']={g:paired(x) for g,x in bygoal.items() if x}

def csv_checked(name,rows):
    with (root/name).open() as f:
        observed=list(csv.DictReader(f))
        assert observed==[{k:str(v) for k,v in r.items()} for r in rows],name
def rankings():
    raw=report['train']['arms']
    scores=[]
    for k,v in raw.items():
        passed=v['enter40']>=raw['base']['enter40'] and v['clear']>=raw['base']['clear']
        scores.append(dict(arm=k,n40=v['enter40'],win=v['win40'],clear=v['clear'],life=v['after40'],edits=v['acts'],eligible=int(passed)))
    scores.sort(key=lambda x:(-x['eligible'],-x['win'],-x['clear'],-x['life'],x['edits'],x['arm']))
    csv_checked('ranking.csv',scores)
    trials=[x['rows'] for x in load('screen-train').values()]
    assert len(trials)==26
    moves=[]
    for key in trials[0]:
        outcomes=[x[key] for x in trials]
        assert len(outcomes)==26
        moves.append(dict(arm=key,win=sum(o['win'] for o in outcomes),
                     lost=sum(x['base']['win'] and not x[key]['win'] for x in trials),
                     before=sum(o['before'] for o in outcomes),moves=sum(o['moves'] for o in outcomes)))
    moves.sort(key=lambda x:(-x['win'],x['lost'],-x['before'],x['moves'],x['arm']))
    csv_checked('screen.csv',moves)
    assert len(moves)==34 and len(scores)==13
    g=scores[0]['arm']
    f=moves[0]['arm']
    assert selection==dict(growth=g,formation=f,test=core+[g,'back','guard','match',f,'save'+f,'back'+f])
    return {'growth':scores[0],'screen':moves[0]}
def gate(rowset,arm):
    b=rowset['base']
    v=rowset[arm]
    return v['win40']>b['win40'] and v['enter40']>=b['enter40'] and v['clear']>=b['clear']
def stable(goals,arm):
    return all(q[arm][field]>=q['base'][field] for q in goals.values() for field in ('win40','clear'))
report['selection']=rankings()
if 'mixed' in report:
    assert not report['mixed']['arms']['back']['changed']
    report['initialGate']={key:dict(cohorts=all(gate(report[name]['arms'],key) for name in cohorts),
                            mixed=not report['mixed']['arms'][key]['changed'],goals=stable(report['byGoal'],key))
                            for key in selection['test'][1:]}
if per_goal:
    report['followByGoal']=per_goal
    report['followGate']={k:dict(cohort=gate(report[k]['arms'],'four'),goals=stable(v,'four')) for k,v in per_goal.items()}

def audit_tables():
    # Recompute columns from individual battles, compare by key independently of ordering.
    seen=Counter()
    def table(name,fields):
        rows={}
        with (root/(name+'.csv')).open() as file:
            for line in csv.DictReader(file):
                key=tuple(line.pop(field) for field in fields)
                assert key not in rows
                rows[key]=line
                seen[name]+=1
        return rows
    def compare(table,key,expected):
        actual=table.pop(tuple(map(str,key)))
        assert actual.keys()==expected.keys(),(key,actual.keys()^expected.keys())
        for col,y in expected.items():
            if type(y)==float:assert abs(float(actual[col])-y)<0.000501,(key,col,y,actual[col])
            else:assert actual[col]==str(y),(key,col,y,actual[col])
    runs=table('runs',['phase'])
    summary=table('summary',['phase','arm','goal'])
    waves=table('waves',['phase','arm','r'])
    actors=table('actors',['phase','arm','r','race','tier','stars','job'])
    for phase,(arms,keys) in samples_by_phase.items():
        totals=report[phase]
        stats=totals['checks']
        compare(runs,[phase],dict(starts=totals['starts'],at31=len(keys),
                    paths=len(arms)*len(keys)-stats['alias'],reused=stats['alias'],
                    battles=stats['waves'],bosses=stats['bosses']))
    for title,subset in {'initial':cohorts,'replicas':replicas}.items():
        samples_by_phase[title]=({k:[r for x in subset for r in samples_by_phase[x][0][k]]
                                  for k in samples_by_phase[subset[0]][0]},
                                 [k for x in subset for k in samples_by_phase[x][1]])
    def means(group,fields):
        sums=Counter()
        n=Counter()
        for w in group:
            for key in fields:
                if w[key]!=None:
                    sums[key]+=w[key]
                    n[key]+=1
        return {key:sums[key]/n[key] if n[key] else '' for key in fields}
    for phase,(arms,keys) in samples_by_phase.items():
        if phase in ('mixed','replicaMixed'):goals=dict.fromkeys(controls,30)
        elif phase in replicas+['replicas']:
            factor=2 if phase=='replicas' else 1
            goals={k:factor*(600 if k=='04400.2' else 150) for k in ids}
        else:goals=dict.fromkeys(ids,200 if phase in ('train','extend') else 400 if phase=='initial' else 100)
        goals['all']=sum(goals.values())
        for arm,alt in arms.items():
            for goal,starts in goals.items():
                take=[i for i,p in enumerate(keys) if goal=='all' or p[1]==goal]
                base=[arms['base'][i] for i in take]
                rows=[alt[i] for i in take]
                b=measures(rows)
                plus,minus,new,lost=net(base,rows)
                batch=[r['w'][9] for r in rows if r['end']>=40]
                means40=means(batch,['life','elf3','stars','atk','damage','elfDamage','heal','first'])
                compare(summary,[phase,arm,goal],dict(starts=starts,n31=b['n'],n40=b['enter40'],
                 win40=b['win40'],lostLast40=sum(r['end']==40 for r in rows),
                 n60=b['enter60'],clear=b['clear'],wonNew=plus,wonLost=minus,clearNew=new,clearLost=lost,
                 changed=b['changed'],retained=sum(any(a[4] for a in r['keep']) for r in rows),
                 redirected=sum(any(a[2]!=a[4] for a in r['train']) for r in rows),
                 skips=sum(len(r['skip']) for r in rows),moved=sum(int(bool(r['moves'])) for r in rows),
                 life40=means40.pop('life'),lifeAfter=b['after40'],full=sum(w['hand']==100 for w in batch),
                 early=sum(w['first']!=None and w['first']<=5 for w in batch),**means40))
            if phase not in ('train','extend','mixed','initial','replicas'):continue
            rounds=defaultdict(list)
            units=defaultdict(Counter)
            for row in alt:
                for w in row['w']:
                    rounds[w['r']].append(w)
                    if 'army' not in w:continue
                    byid={u[0]:tuple(u[2:6]) for u in w['army']}
                    for uid,dmg,heal,taken,_ in w['stats']:
                        units[(w['r'],*byid[uid])].update(units=1,damage=dmg,heal=heal,taken=taken)
            for rnd,ws in rounds.items():
                compare(waves,[phase,arm,rnd],dict(n=len(ws),win=sum(w['win'] for w in ws),
                      eliminated=sum(not w['after'] for w in ws),full=sum(w['hand']==100 for w in ws),
                      **means(ws,['life','after','elf3','stars','atk','hp','damage','elfDamage','heal','taken','first'])))
            for key,rec in units.items():compare(actors,[phase,arm,*key],rec)
    assert not (runs or summary or waves or actors)
    return dict(seen)
report['sharedBosses']=len(shared_boss)
if 'mixed' in samples_by_phase:
    mixed_arms=samples_by_phase['mixed'][0]
    report['mixedDifferentWaves']={k:sum(x['w']!=y['w'] for x,y in zip(mixed_arms['base'],vals,strict=True))
                                   for k,vals in mixed_arms.items()}
if 'replicaMixed' in report:assert report['replicaMixed']['arms']['four']['changed']==0
report['tables']=audit_tables()
print(json.dumps(report,indent=2))
