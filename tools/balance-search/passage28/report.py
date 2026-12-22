"""Build paired comparisons, combat diagnostics and the release decision."""
from analyze import *
from itertools import chain
def extension(q,phase,mode,table):
    plan=json.loads((p/'follow.json').read_text())
    k=plan['place' if mode=='place' else 'extend']
    src=table[k]
    ext=read(q,mode+'-'+phase)
    assert set(ext)=={i for i,v in src.items() if v['end']>=29 and wave(v,29)['actual'] in ('04400','02600','06200')}
    result=src.copy()
    for i,z in ext.items():
        a=z['rows']['extend']
        before=src[i]
        assert a['w'][:3]==before['w'][9:12] and a['dice']==before['dice']
        assert a['w'][3]['life']==wave(before,29)['life']
        assert [w['r'] for w in a['w']]==list(range(26,a['end']+1))
        assert all(w['moves']==0 for w in a['w'][4:])
        assert a['clear']==int(a['end']==60 and a['w'][-1]['win'])
        result[i]={**a,'w':before['w'][:9]+a['w']}
    return result
def combat(ws):
    def avg(values):return mean(values) if values else ''
    def m(field):return avg([w[field] for w in ws if w[field] is not None])
    return dict(n=len(ws),win=sum(w['win'] for w in ws),out=sum(not w['after'] for w in ws),
        one=sum(w['life']==1 for w in ws),hearts=sum(w['life'] for w in ws),
        full=sum(w['hand']==100 for w in ws),prompt=sum(bool(w['handAction']) for w in ws),
        early=sum(w['first']!=None and w['first']<=5 for w in ws),
        noKill=sum(w['kills']==0 for w in ws),killed=m('kills'),
        firstKill=m('earlyKill') if ws[0]['r'] in (26,27,28) else '',
        firstDown=m('first'),time=m('t'),damage=m('damage'),heal=m('heal'),taken=m('taken'),
        absorbed=m('shield'),priest=m('priest'),stars=m('stars'),atk=m('atk'),hp=m('hp'),enemyHP=m('enemyHP'),
        hand=m('hand'),exact=sum(w['actual'] in ('04400','02600','06200') for w in ws))
def outcomes(a,b,r):
    common=[i for i,v in a.items() if min(v['end'],b[i]['end'])>=r]
    return dict(added=sum(v['end']<r<=b[i]['end'] for i,v in a.items()),
        lost=sum(b[i]['end']<r<=v['end'] for i,v in a.items()),
        common=len(common),oldLife=sum(life(a[i],r) for i in common),newLife=sum(life(b[i],r) for i in common))
def report(q,dest):
    chosen=select(q,dest)
    assert chosen==json.loads((q/'selection.json').read_text())
    campaigns=[];pairs=[];stages=[];lives=[];paths=[];counts={};criteria={}
    boss={}
    for phase in ['train','holdout','confirm','control']:
        table=expand(q,phase,grid if phase=='train' else chosen['test'])
        base=table['base']
        for mode in ['extra','place']:
            table[mode]=extension(q,phase,mode,table)
        actual=read(q,'played-'+phase)
        assert set(actual)=={i for i,v in base.items() if v['end']>=26}
        applied=base.copy()
        for i,x in actual.items():
            v=x['rows']['played']
            assert not any(d[2] for d in v['dice'])
            assert all(not w['moves'] or (w['r'] in range(26,30) and w['actual'] in ('04400','06200')) for w in v['w'])
            assert [w['r'] for w in v['w']]==list(range(26,v['end']+1))
            assert v['clear']==int(v['end']==60 and v['w'][-1]['win'])
            applied[i]={**v,'w':base[i]['w'][:9]+v['w']}
            if not any(w['actual']=='02600' for w in table['place'][i]['w'][9:13]):
                assert applied[i]==table['place'][i]
            if not any(w['moves'] for w in v['w']):assert applied[i]==base[i]
        table['played']=applied
        counts[phase]={}
        for label in ('base-'+phase,phase,'extra-'+phase,'place-'+phase,'played-'+phase):
            raw=read(q,label)
            rows=[v for x in raw.values() for v in x['rows'].values()]
            ws=[w for v in rows for w in v['w']]
            counts[phase][label]=dict(executed=len(rows),reuse=sum(len(x.get('same',{})) for x in raw.values()),
             recorded=len(ws),boss=sum(bool(w['boss']) for w in ws))
            for (seed,g),x in raw.items():
                for v in x['rows'].values():
                    for w in v['w']:
                        assert w['after']==w['life']-1+w['win']
                        if w['boss']:
                            assert not w['moves'] and w['r']%5==0
                            assert boss.setdefault((seed,w['r']),w['boss'])==w['boss']
        for k in [*chosen['test'],'extra','place','played']:
            vs=table[k]
            allGroups={'all':vs}
            if k in ('base','place','played','extra',chosen['pick']):
                allGroups.update({g:{i:x for i,x in vs.items() if i[1]==g} for g in sorted(set(i[1] for i in vs))})
            for g,v in allGroups.items():
                line=dict(phase=phase,policy=k,goal=g)
                campaigns.append(dict(**line,**summary(v)))
                if k not in ('base','place','played','extra',chosen['pick']):continue
                for r in (25,26,27,28,29,30,40,60):
                    ws=[wave(x,r) for x in v.values() if x['end']>=r]
                    if ws:stages.append(dict(**line,r=r,**combat(ws)))
            if k in ('base','place','played','extra',chosen['pick']):
                for n in [1,2,3]:
                    sub={i:v for i,v in vs.items() if life(v,25)==n}
                    lives.append(dict(phase=phase,policy=k,hp25start=n,**summary(sub)))
            for r in [28,29,30,40,60]:
                pairs.append(dict(phase=phase,policy=k,r=r,**outcomes(base,vs,r)))
        for (seed,g),v in applied.items():
            a=base[seed,g]
            if max(a['end'],v['end'])<26:continue
            path=lambda v:','.join(w['actual'] for w in v['w'] if 26<=w['r']<=30)
            paths.append(dict(phase=phase,seed=seed,goal=g,life25=life(v,25),life26=life(v,26),
                oldEnd=a['end'],newEnd=v['end'],oldWin=a['clear'],newWin=v['clear'],
                old30=life(a,30),new30=life(v,30),oldParty=path(a),newParty=path(v),
                moved=sum(w['moves'] for w in v['w'] if 26<=w['r']<=29)))
        if phase in ('holdout','confirm'):
            before,after=summary(base),summary(applied)
            past,now=bygoal(base),bygoal(applied)
            criteria[phase]=dict(more30=after['r30']>before['r30'],noClearLoss=after['clear']>=before['clear'],
                noGoalLoss=all(now[g]['r30']>=past[g]['r30'] and now[g]['clear']>=past[g]['clear'] for g in now))
        if phase=='control':criteria[phase]=dict(unchanged=applied==base)
    criteria['eligible']=all(all(d.values()) for d in criteria.values())
    print(criteria)
    for name,rows in [('campaign',campaigns),('pairs',pairs),('stages',stages),('lives',lives),('paths',paths)]:
        csvout(dest/(name+'.csv'),rows)
    (dest/'counts.json').write_text(json.dumps(dict(phases=counts,bossGroups=len(boss),checks=criteria),indent=2)+'\n')
if __name__=='__main__':report(*map(Path,sys.argv[1:]))
