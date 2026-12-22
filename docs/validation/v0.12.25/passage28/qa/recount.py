"""Independent policy and settlement audit. No imports from the search tools."""
from collections import Counter,defaultdict
from pathlib import Path
from statistics import mean
from itertools import product
from hashlib import sha256
import csv,sys,lzma,json
if not __debug__:raise SystemExit('Enable assertions')
q=Path('docs/validation/v0.12.25/passage28')
p=Path('tools/balance-search/passage28')
plan=json.loads((p/'plan.json').read_bytes())
base='0d27730fdb2bd6cf757191907967627927b29344'
G=['04400.2','02600.3','06200.2']
C=['04220.2','04202.2','24200.2','flex.2']
spans={'train':(84001,84100),'holdout':(85001,85100),'confirm':(86001,86100),'control':(86001,86030)}
assert plan['base']==base and plan['groups']==G and plan['controls']==C
assert all(tuple(plan[k])==r for k,r in spans.items())
out={'base':base,'sha256':{},'scenarios':{},'tables':{}}
def data(path):
    b=path.read_bytes()
    out['sha256'][path.name]=sha256(b).hexdigest()
    return b
def packed(name):return list(map(json.loads,lzma.decompress(data(q/(name+'.jsonl.xz'))).splitlines()))
def roll(seed,stage,kind,n):
    mask=(1<<32)-1
    x=((seed^(stage*1597334677)^(kind*3812015801))+0x6D2B79F5)&mask
    z=((x^(x>>15))*(x|1))&mask
    z^=(z+(z^(z>>7))*(z|61))&mask
    return ((z^(z>>14))*n)>>32
def rescue(seed,r):
    stage,wave=divmod(r-1,20)
    return wave==2+roll(seed,stage+1,8119,2) and (roll(seed,0,8118,3)+stage)%3==2
bosses=defaultdict(set)
def valid(seed,v,count,first=17,extended=False):
    end=v['end'];waves=v['w']
    count['paths']+=1
    assert end<=60 and [w['r'] for w in waves]==list(range(first,end+1))
    assert v['clear']==(end==60 and bool(waves[-1]['win']))
    hp=waves[0]['life'] if waves else 0
    for w in waves:
        count['battles']+=1
        r=w['r'];assert w['life']==hp and 1<=hp<=3
        hp-=1-w['win'];assert hp==w['after']
        if w['win'] and hp<3 and rescue(seed,r):
            count['recoveries']+=1
            hp+=1
        assert w['hand'] in range(0,101,5)
        if w['handAction'] is not None:
            assert w['hand']==100 and w['before']==0
            assert w['handAction'] in ['guard','raise','hold','rage','break']
            count['hands']+=1
        elif w['win']!=w['before']:raise AssertionError('no decision')
        if w['boss']:
            count['boss']+=1
            bosses[seed,r].add(w['boss'])
            assert w['moves']==0
        assert bool(w['boss'])==(r%5==0)
        if r not in (17,18,19,26,27,28) and not (extended and r==29):assert w['moves']==0
        if 25<=r<=30:
            a=w['team']
            assert len(a)==len({x[0] for x in a})==len({x[1] for x in a})==8
            assert all(0<=x[1]<50 and x[1]%10<=3 for x in a)
            assert [sum(x[2]==kind for x in a) for kind in range(5)]==list(map(int,w['actual']))
            assert 0<=w['kills']<=w['foes']
            if first==26 and r<=28:
                count['recorded']+=1
                assert (w['earlyKill'] is not None)==bool(w['kills'])
                if w['kills']:assert 0<=w['earlyKill']<=w['t']+1e-9
            else:assert w['earlyKill'] is None
    assert hp==v['life'] and (end==60 or hp==0)
    for r,h,k in v['dice']:
        assert r in (26,27,28) and 0<=h<100 and k in [0,1]
def compare_prior(data):
    previous=q.parent/'streak19/applied.jsonl.xz'
    old={(x['id'],x['seed']):x['rows']['guided'] for x in map(json.loads,lzma.open(previous)) if x['id'] in G}
    assert data.keys()==old.keys()
    keys='r actual win life after hand handAction before - - - stars rank kills first cause t damage heal taken shield priest hp atk enemyHP boss'.split()
    checked=0
    for key,v in data.items():
        prior=old[key]
        assert all(prior[n]==v[n] for n in ('end','clear','life'))
        for w,e in zip(v['w'],prior['w'],strict=True):
            for name,value in zip(keys,e):
                if name!='-':
                    assert w[name]==value,(key,w['r'],name,w[name],value)
                    checked+=1
    out['previous']={'campaigns':len(data),'rounds':sum(len(v['w']) for v in data.values()),'fields':checked}
def baseline(phase):
    lo,hi=spans[phase]
    d={};stats=Counter()
    for x in packed('base-'+phase):
        sid=x['id'],x['seed']
        assert sid not in d
        d[sid]=v=x['rows']['base']
        valid(sid[1],v,stats)
        assert all(not skip for _,_,skip in v['dice'])
    assert d.keys()==set(product(C if phase=='control' else G,range(lo,hi+1)))
    if phase=='train':compare_prior(d)
    out['scenarios']['base-'+phase]=dict(stats)
    return d
def done():
    assert all(len(v)==1 for v in bosses.values())
    out['uniqueBossStarts']=len(bosses)
    print(json.dumps(out,indent=2))
train=baseline('train')
if sys.argv[1:]==['train']:
    done()
    raise SystemExit
def key(layout,order,power):
    return 'base' if (layout,order,power)==('old','tank','keep') else f'{layout}/{order}/{power}'
def split(k):return ('old','tank','keep') if k=='base' else tuple(k.split('/'))
assert plan['order']==['tank','archer','cover'] and plan['power']==['keep','near','bank']
assert set(plan['layout'])=={'old','rear','wall','wings','cross','high','low','center','split','fan','flank'}
layouts={k:v for k,v in plan['layout'].items() if v}
for cells in layouts.values():assert len(set(cells))==len(cells)==8 and all(pos%10<4 and pos<50 for pos in cells)
grid=[key(l,o,h) for l,o,h in product(plan['layout'],plan['order'],plan['power']) if l!='old' or o=='tank']
assert len(set(grid))==93
def recover(phase,saved,labels):
    checkpoint=packed(phase)
    expected={i for i,v in saved.items() if v['end']>=26}
    assert len(checkpoint)==len(expected) and {(x['id'],x['seed']) for x in checkpoint}==expected
    result={label:saved.copy() for label in labels}
    count=Counter()
    for x in checkpoint:
        i=x['id'],x['seed']
        v=saved[i]
        rows,same=x['rows'],x['same']
        assert not (rows.keys()&same.keys()) and (rows.keys()|same.keys())==set(labels)
        assert set(same.values())<=rows.keys()
        assert {k:v[k] for k in ['dice','end','life','clear']}=={k:rows['base'][k] for k in ['dice','end','life','clear']}
        for k,w in enumerate(rows['base']['w'],9):
            assert ('earlyKill' in w and {**w,'earlyKill':None} or w)==v['w'][k]
        for label,d in rows.items():
            valid(i[1],d,count,26)
            assert d['w'][0]['life']==v['w'][9]['life']
        count['reused']+=len(same)
        for label in labels:
            layout,order,power=split(label)
            ref=same.get(label,label)
            a=rows[ref]
            part=a['w'][:3]
            if label in same:
                if ref!='base' or any(w['actual'] in ('04400','02600','06200') for w in part) or a['dice']:
                    assert ref==key(layout,order,'keep') and power!='keep'
                    assert not any(power=='bank' or h>=85 for _,h,_ in a['dice'])
            for r,h,skip in a['dice']:
                assert skip==(power=='bank' or (power=='near' and h>=85))
            for w in part:
                if layout=='old' or w['actual'] not in ('04400','02600','06200'):assert not w['moves']
                else:
                    assert {u[1] for u in w['team']}==set(layouts[layout])
                    if order!='tank':
                        slots={u[1] for u in w['team'] if u[2]==(1 if order=='archer' else 2)}
                        assert slots==set(layouts[layout][:len(slots)])
            result[label][i]={**a,'w':v['w'][:9]+a['w']}
    out['scenarios'][phase]=dict(count,checkpoints=len(checkpoint))
    return result
def compare(name,actual):
    table=data(q/(name+'.csv')).decode().splitlines()
    fields=list(csv.reader(table))[0]
    expected=list(csv.DictReader(table))
    for rec,row in zip(expected,actual,strict=True):
        assert rec.keys()==row.keys(),(name,rec.keys()^row.keys())
        for k,v in rec.items():
            x=row[k]
            if x is None:assert v==''
            elif isinstance(x,float):assert round(x,5)==float(v),(name,k,x,v)
            else:assert str(x)==v,(name,k,x,v)
    out['tables'][name]={'rows':len(expected),'cells':len(expected)*len(fields)}
def calc(rows):
    vs=list(rows.values())
    fights=[w for v in vs for w in v['w'] if w['r'] in (26,27,28)]
    t=dict(n=len(vs),clear=sum(v['clear'] for v in vs),winMid=sum(w['win'] for w in fights),entered=len(fights),
      earlyDown=sum(w['first']!=None and w['first']<=5 for w in fights),zeroKill=sum(w['kills']==0 for w in fights),
      kills=sum(w['kills'] for w in fights),full=sum(w['hand']>=100 for w in fights),prompts=sum(w['handAction']!=None for w in fights),
      moves=sum(w['moves'] for w in fights),skip=sum(d[2] for v in vs for d in v['dice']))
    for r in [25,26,27,28,29,30,40,60]:
        arrived=[v['w'][r-17] for v in vs if v['end']>=r]
        t[f'r{r}']=len(arrived)
        t[f'hp{r}']=sum(w['life'] for w in arrived)
        t[f'wins{r}']=sum(w['win'] for w in arrived)
    return t
def choose(d):
    reached=lambda rows:Counter(g for (g,seed),v in rows.items() if v['end']>=30)
    old=reached(d['base'])
    clear=calc(d['base'])['clear']
    records=[]
    for label,bucket in d.items():
        losses=sorted((old-reached(bucket)).keys())
        s=calc(bucket)
        if s['clear']<clear:losses.append('clear')
        records.append({'key':label,'blocked':' '.join(losses),**s})
    ranking=sorted(records,key=lambda x:(x['blocked']!='',-x['r30'],-x['hp30'],-x['clear'],-x['r29'],-x['winMid'],x['moves']+x['skip'],x['key']!='base',x['key']))
    compare('ranking',ranking)
    tags=[s['key'] for s in ranking]
    pick=next(t for t in tags if t!='base')
    cases={'layout':lambda l,o,h:l!='old' and o=='tank' and h=='keep','archer':lambda l,o,h:o=='archer' and h=='keep',
           'cover':lambda l,o,h:o=='cover' and h=='keep','power':lambda l,o,h:l=='old' and h!='keep'}
    single={name:next(t for t in tags if f(*split(t))) for name,f in cases.items()}
    winner=split(pick)
    placement=winner[0] if winner[0]!='old' else split(single['layout'])[0]
    ordering=winner[1] if winner[1]!='tank' else next(split(t)[1] for t in tags if split(t)[1]!='tank')
    sequence=['base',pick,*single.values()]
    for l,o in [('old','tank'),(placement,'tank'),(placement,ordering)]:
        sequence.extend(key(l,o,h) for h in ['keep','near','bank'])
    order=sorted(dict.fromkeys(sequence),key=lambda k:split(k)[2]!='keep')
    answer=dict(best=tags[0],pick=pick,singles=single,test=order)
    assert answer==json.loads(data(q/'selection.json')),(answer,json.loads((q/'selection.json').read_text()))
    out['selection']=answer
    return answer
samples={'train':recover('train',train,grid)}
chosen=choose(samples['train'])
if sys.argv[1:]==['rank']:
    done()
    raise SystemExit
follow=json.loads(data(p/'follow.json'))
assert follow['extend']==chosen['pick'] and split(follow['place'])==(*split(chosen['pick'])[:2],'keep')
def supplement(phase,mode):
    code=follow['place' if mode=='place' else 'extend']
    ref=samples[phase][code]
    bucket=ref.copy()
    expected={i for i,v in ref.items() if v['end']>=29 and v['w'][12]['actual'] in ('04400','02600','06200')}
    name=mode+'-'+phase
    raw=packed(name)
    assert len(raw)==len(expected) and {(x['id'],x['seed']) for x in raw}==expected
    stats=Counter()
    for x in raw:
        i=x['id'],x['seed']
        row=x['rows']['extend'];old=ref[i]
        valid(i[1],row,stats,26,True)
        assert row['w'][:3]==old['w'][9:12] and row['dice']==old['dice']
        w=row['w'][3]
        for field in ('actual','life','hand','atk','hp','enemyHP','rank','stars','foes'):
            assert w[field]==old['w'][12][field]
        ids=lambda team:sorted([u[0],*u[2:]] for u in team)
        assert ids(w['team'])==ids(old['w'][12]['team'])
        cells=layouts[split(code)[0]]
        assert {u[1] for u in w['team']}==set(cells)
        elf={u[1] for u in w['team'] if u[2]==1}
        assert elf==set(cells[:len(elf)])
        bucket[i]={**row,'w':old['w'][:9]+row['w']}
    out['scenarios'][name]=dict(stats)
    samples[phase][mode]=bucket
def paired(b,a):
    table={}
    for r in (29,30,40,60,61):
        old={i for i,v in b.items() if v['end']+v['clear']>=r}
        new={i for i,v in a.items() if v['end']+v['clear']>=r}
        table[str(r) if r<=60 else 'clear']={'previous':len(old),'proposed':len(new),'gained':len(new-old),'lost':len(old-new),
          'uniqueSeeds':len({seed for g,seed in new}),'deltaByGoal':{g:sum(i[0]==g for i in new)-sum(i[0]==g for i in old) for g in sorted({g for g,seed in b})}}
    return table
out['paired']={}
for phase in spans:
    if phase!='train':
        if sys.argv[1:]==['partial'] and not (q/(phase+'.jsonl.xz')).exists():continue
        samples[phase]=recover(phase,baseline(phase),chosen['test'])
    for mode in ('extra','place'):
        if sys.argv[1:]==['partial'] and not (q/(mode+'-'+phase+'.jsonl.xz')).exists():continue
        supplement(phase,mode)
    context=samples[phase]
    if (q/('played-'+phase+'.jsonl.xz')).exists():
        raw=packed('played-'+phase)
        expected={i for i,v in context['base'].items() if v['end']>=26}
        assert len(raw)==len(expected) and {(x['id'],x['seed']) for x in raw}==expected
        played=context['base'].copy()
        stats=Counter()
        for x in raw:
            i=x['id'],x['seed']
            v=x['rows']['played']
            valid(i[1],v,stats,26,True)
            b=context['base'][i]
            assert not any(z[2] for z in v['dice'])
            assert all((w['moves']>0)==(w['actual'] in ('04400','06200') and 26<=w['r']<=29) for w in v['w'])
            changed=[w for w in v['w'] if w['moves']]
            stats['movedBattles']+=len(changed)
            stats['affected']+=bool(changed)
            stats['moves']+=sum(w['moves'] for w in changed)
            for w in changed:
                assert set(u[1] for u in w['team'])==set(layouts['wings'])
                elf={u[1] for u in w['team'] if u[2]==1}
                assert set(layouts['wings'][:len(elf)])==elf
            played[i]={**v,'w':b['w'][:9]+v['w']}
            if not changed:assert played[i]==b
            if not any(w['actual']=='02600' for w in v['w'][:4]):assert played[i]==context['place'][i]
        context['played']=played
        out['scenarios']['played-'+phase]=dict(stats)
    out['paired'][phase]={name:paired(context['base'],context[name]) for name in (chosen['pick'],'extra','place','played') if name in context}
if sys.argv[1:]==['partial']:
    done()
    raise SystemExit
def arrivals(v,r):return {i:d['w'][r-17] for i,d in v.items() if d['end']>=r}
def hearts(v,r):return 0 if v['end']<r else v['w'][r-17]['life']
def stages(ws,r):
    t={'n':len(ws),'win':sum(w['win'] for w in ws),'out':sum(w['after']==0 for w in ws),
       'one':sum(w['life']==1 for w in ws),'hearts':sum(w['life'] for w in ws),'full':sum(w['hand']==100 for w in ws),
       'prompt':sum(w['handAction'] is not None for w in ws),'early':sum(w['first']!=None and w['first']<=5 for w in ws),
       'noKill':sum(not w['kills'] for w in ws),'exact':sum(w['actual'] in ('04400','02600','06200') for w in ws)}
    lookup={'killed':'kills','firstKill':'earlyKill','firstDown':'first','time':'t','absorbed':'shield'}
    for key in ('killed','firstKill','firstDown','time','damage','heal','taken','absorbed','priest','stars','atk','hp','enemyHP','hand'):
        series=[w[lookup.get(key,key)] for w in ws if w.get(lookup.get(key,key))!=None]
        t[key]=mean(series) if series else ''
    return t
def report():
    tables=defaultdict(list);checks={};stats={}
    for phase,arm in samples.items():
        old=arm['base'];new=arm['played'];stats[phase]={}
        for group in ('base-'+phase,phase,'extra-'+phase,'place-'+phase,'played-'+phase):
            x=out['scenarios'][group]
            stats[phase][group]=dict(executed=x.get('paths',0),reuse=x.get('reused',0),recorded=x.get('battles',0),boss=x.get('boss',0))
        for name in [*chosen['test'],'extra','place','played']:
            vs=arm[name]
            details=name in ('base','place','extra','played',chosen['pick'])
            groups=sorted({g for g,seed in vs}) if details else []
            for goal in ['all',*groups]:
                m={i:v for i,v in vs.items() if goal in (i[0],'all')}
                header={'phase':phase,'policy':name,'goal':goal}
                tables['campaign'].append({**header,**calc(m)})
                if details:
                    for r in (25,26,27,28,29,30,40,60):
                        ws=list(arrivals(m,r).values())
                        if ws:tables['stages'].append(dict(**header,r=r,**stages(ws,r)))
            if details:
                for n in range(1,4):
                    subset={i:v for i,v in vs.items() if v['end']>=25 and v['w'][8]['life']==n}
                    tables['lives'].append(dict(phase=phase,policy=name,hp25start=n,**calc(subset)))
            for r in (28,29,30,40,60):
                a,b=arrivals(old,r),arrivals(vs,r)
                both=a.keys()&b.keys()
                tables['pairs'].append(dict(phase=phase,policy=name,r=r,added=len(b.keys()-both),lost=len(a.keys()-both),
                  common=len(both),oldLife=sum(a[i]['life'] for i in both),newLife=sum(b[i]['life'] for i in both)))
        for i,v in new.items():
            a=old[i]
            if v['end']<26 and a['end']<26:continue
            def lineup(row):return ','.join(w['actual'] for w in row['w'][9:14])
            tables['paths'].append(dict(phase=phase,goal=i[0],seed=i[1],life25=hearts(v,25),life26=hearts(v,26),
                oldEnd=a['end'],newEnd=v['end'],oldWin=a['clear'],newWin=v['clear'],old30=hearts(a,30),new30=hearts(v,30),
                oldParty=lineup(a),newParty=lineup(v),moved=sum(w['moves'] for w in v['w'][9:13])))
        pairs=out['paired'][phase]['played']
        if phase in ('holdout','confirm'):
            checks[phase]=dict(more30=pairs['30']['gained']>pairs['30']['lost'],
                noClearLoss=pairs['clear']['gained']>=pairs['clear']['lost'],
                noGoalLoss=all(min(pairs[k]['deltaByGoal'].values())>=0 for k in ('30','clear')))
        if phase=='control':checks[phase]={'unchanged':new==old}
    checks['eligible']=all(all(g.values()) for g in checks.values())
    for name,table in tables.items():compare(name,table)
    assert json.loads(data(q/'counts.json'))==dict(phases=stats,bossGroups=len(bosses),checks=checks)
    out['checks']=checks
report()
done()
