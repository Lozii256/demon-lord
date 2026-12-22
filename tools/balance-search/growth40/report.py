"""Recompute campaign, wave and paired tallies from archived engine results."""
import csv,json,lzma,sys,collections
from pathlib import Path
root,out=map(Path,sys.argv[1:3])
plan=json.loads(Path(__file__).with_name('plan.json').read_text())
follow=json.loads(Path(__file__).with_name('follow.json').read_text())
read=lambda name:list(map(json.loads,lzma.open(root/(name+'.jsonl.xz'))))
def write(name,rows):
    with (out/name).open('w',newline='') as f:
        w=csv.DictWriter(f,list(rows[0]),lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
def key(v):return v['id'],v['seed']
def value(x,k):return x['rows'][x['same'].get(k,k)]
def won(v):return int(v['end']>=40 and v['w'][9]['win'])
def mean(ws,k):
    vs=[w[k] for w in ws if w[k]!=None]
    return round(sum(vs)/len(vs),3) if vs else ''
def summary(phase,g,n,xs,arm):
    vs=[value(x,arm) for x in xs]
    pairs=list(zip([value(x,'base') for x in xs],vs))
    b=[v['w'][9] for v in vs if v['end']>=40]
    return dict(phase=phase,goal=g,arm=arm,starts=n,n31=len(vs),n40=len(b),
       win40=sum(w['win'] for w in b),lostLast40=sum(w['after']==0 for w in b),
       n60=sum(v['end']>=60 for v in vs),clear=sum(v['clear'] for v in vs),
       wonNew=sum(won(v)>won(a) for a,v in pairs),wonLost=sum(won(v)<won(a) for a,v in pairs),
       clearNew=sum(v['clear']>a['clear'] for a,v in pairs),clearLost=sum(v['clear']<a['clear'] for a,v in pairs),
       changed=sum(v!=a for a,v in pairs),retained=sum(any(t[-1] for t in v['keep']) for v in vs),
       redirected=sum(any(t[2]!=t[4] for t in v['train']) for v in vs),
       skips=sum(len(v['skip']) for v in vs),moved=sum(bool(v['moves']) for v in vs),
       life40=mean(b,'life'),lifeAfter=sum(w['after'] for w in b),full=sum(w['hand']==100 for w in b),
       elf3=mean(b,'elf3'),stars=mean(b,'stars'),atk=mean(b,'atk'),damage=mean(b,'damage'),
       elfDamage=mean(b,'elfDamage'),heal=mean(b,'heal'),first=mean(b,'first'),
       early=sum(w['first']!=None and w['first']<=5 for w in b))
def waves(phase,xs,arm):
    vs=[value(x,arm) for x in xs]
    for r in range(31,61):
        ws=[v['w'][r-31] for v in vs if v['end']>=r]
        if not ws:continue
        yield dict(phase=phase,arm=arm,r=r,n=len(ws),win=sum(w['win'] for w in ws),
         eliminated=sum(w['after']==0 for w in ws),full=sum(w['hand']==100 for w in ws),
         **{k:mean(ws,k) for k in ['life','after','elf3','stars','atk','hp','damage','elfDamage','heal','taken','first']})
def actors(phase,xs,arm):
    groups=collections.defaultdict(list)
    for x in xs:
        for w in value(x,arm)['w']:
            if 'army' not in w:continue
            byId={a[0]:a for a in w['stats']}
            for uid,_,race,tier,lv,job,*_ in w['army']:
                a=byId[uid]
                groups[(w['r'],race,tier,lv,job)].append(a)
    for (r,race,tier,lv,job),group in sorted(groups.items()):
        yield dict(phase=phase,arm=arm,r=r,race=race,tier=tier,stars=lv,job=job,units=len(group),
            damage=sum(a[1] for a in group),heal=sum(a[2] for a in group),taken=sum(a[3] for a in group))
initial=['test','confirm','extraA','extraB']
second=['replicaA','replicaB']
tables=[];rounds=[];people=[];index=[];data={};boss={}
def emit(phase,xs,counts,keys,details=True):
    for k in keys:
        tables.append(summary(phase,'all',sum(counts.values()),xs,k))
        for g,n in counts.items():tables.append(summary(phase,g,n,[x for x in xs if x['id']==g],k))
        if details:
            rounds.extend(waves(phase,xs,k))
            people.extend(actors(phase,xs,k))
for phase in ['train','extend',*initial,'mixed',*second,'replicaMixed']:
    ref={'extend':'train','replicaMixed':'mixed'}.get(phase,phase)
    if not (root/('trial-'+phase+'.jsonl.xz')).exists() and '--partial' in sys.argv:continue
    base=read('base-'+ref)
    xs=read('trial-'+phase)
    ids={key(x):x['base'] for x in base if x['base']['end']>=31}
    assert len(ids)==len(xs) and set(ids)==set(map(key,xs))
    if ref=='train':
        counts={g:200 for g in plan['groups']}
        assert len(base)==28
    else:
        counts=collections.Counter(x['id'] for x in base)
        lo,hi=(follow if ref in second else plan)[ref]
        goals=plan['controls'] if ref=='mixed' else plan['groups']
        expected={(g,s)for g in goals for s in range(lo,hi+1) if ref not in second or g=='04400.2' or s-lo<follow['otherGoals']}
        assert len(expected)==len(base) and expected==set(map(key,base))
    keys=list(xs[0]['rows'])+list(xs[0]['same'])
    keys=sorted(keys,key=lambda k:([*plan['core'],*plan['optional']].index(k) if k in plan['core']+plan['optional'] else 99,k))
    for x in xs:
        assert value(x,'base')==ids[key(x)]
        assert set(keys)==set(x['rows'])|set(x['same'])
        for v in x['rows'].values():
            assert v['checkpoint']==ids[key(x)]['checkpoint'] and len(v['w'])==v['end']-30
            for r,w in enumerate(v['w'],31):
                assert w['r']==r and bool(w['boss'])==(r%5==0)
                if w['boss']:assert boss.setdefault((x['seed'],r),w['boss'])==w['boss']
    index.append(dict(phase=phase,starts=sum(counts.values()),at31=len(xs),paths=sum(len(x['rows']) for x in xs),
        reused=sum(len(x['same']) for x in xs),battles=sum(len(v['w']) for x in xs for v in x['rows'].values()),
        bosses=sum(bool(w['boss']) for x in xs for v in x['rows'].values() for w in v['w'])))
    data[phase]=xs,counts,keys
    emit(phase,xs,counts,keys,phase in ('train','extend','mixed'))
for title,phases in [('initial',initial),('replicas',second)]:
    if not set(phases)<=data.keys():continue
    xs=[x for ph in phases for x in data[ph][0]]
    counts=sum((collections.Counter(data[ph][1]) for ph in phases),collections.Counter())
    emit(title,xs,counts,data[phases[0]][2])
for name,rows in [('summary',tables),('waves',rounds),('actors',people),('runs',index)]:write(name+'.csv',rows)
for v in tables:
    if v['goal']=='all' and v['phase'] in ['initial','replicas','replicaA','replicaB','mixed']:
        print(*list(v.values())[:14])
