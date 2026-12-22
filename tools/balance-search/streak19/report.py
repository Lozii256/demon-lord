"""Summarize all starts, common entrants and actual eligible battles separately."""
from score import *
from statistics import mean
def paired(xs):
    d={'n':len(xs)}
    for j in (17,20,25,60):
        both=[(life(a,j),life(b,j)) for a,b in xs if min(a['end'],b['end'])>=j]
        d.update({f'gain{j}':sum(a['end']<j<=b['end'] for a,b in xs),
                  f'drop{j}':sum(b['end']<j<=a['end'] for a,b in xs),
                  f'common{j}':len(both),f'hpA{j}':sum(a for a,b in both),f'hpB{j}':sum(b for a,b in both),
                  f'more{j}':sum(b>a for a,b in both),f'less{j}':sum(b<a for a,b in both)})
    both=[(a,b) for a,b in xs if min(a['end'],b['end'])>=17]
    for i,name in enumerate(['a','b']):
        d[name+'Streak']=sum(series(v[i])>0 for v in both)
        d[name+'Triple']=sum(series(v[i])==2 for v in both)
        d[name+'Exit17']=sum(v[i]['end']==17 for v in both)
        d[name+'Safe20']=sum(v[i]['end']>=20 and series(v[i])==0 for v in both)
    d['clearGain']=sum(a['clear']<b['clear'] for a,b in xs)
    d['clearDrop']=sum(a['clear']>b['clear'] for a,b in xs)
    return d

def battle(ws):
    def avg(i):return mean(w[i] for w in ws)
    return dict(n=len(ws),win=sum(w[2] for w in ws),exactRanged=sum(w[8] for w in ws),
        fullGauge=sum(w[5]==100 for w in ws),opportunities=sum(bool(w[6]) for w in ws),
        reversed=sum(w[2] and not w[7] for w in ws),earlyDown=sum(w[14]!=None and w[14]<=5 for w in ws),
        noKill=sum(not w[13] for w in ws),firstBasic=sum(w[15]=='평타' for w in ws),
        **{k:sum(w[6]==k for w in ws) for k in ('raise','hold','break','rage','guard')},
        **{f'job{i}':sum(w[10][i] for w in ws) for i in range(7)},
        stars3=avg(11),rank=avg(12),killed=avg(13),seconds=avg(16),damage=avg(17),
        healed=avg(18),taken=avg(19),shield=avg(20),priestAttack=avg(21),hp=avg(22),atk=avg(23),foeHP=avg(24))

def report(src,dest,phases=('heals','train','holdout','mixed','confirm','applied')):
    rules=json.loads((src/'selection.json').read_text())
    strategy=json.loads((root/'confirm.json').read_text())['strategy']
    campaigns,pairs,waves,summary,clears=[],[],[],{},[]
    for phase in phases:
        data,raw=load(src,phase,rules)
        paths=[v for row in raw for v in row['rows'].values()]
        ws=[w for v in paths for w in v['w']]
        counts=dict(starts=len(raw),executed=len(paths),reused=sum(len(x['same']) for x in raw),
             waves=len(ws),boss=sum(bool(w[25]) for w in ws),bossActions=sum(bool(w[8] or w[9]) for w in ws if w[25]))
        summary[phase]=counts
        if phase in ('heals','train'):continue
        combos={}
        for g,items in data.items():
            if phase=='holdout':
                r=rules[g]
                choices={'base':r['base'],'pick':r['pick'],'updated':strategy[g],
                        'healing':r['single']['H'],'position':r['single']['P'],
                        'response':r['single']['C'],'reserve':g[-1]+'n/old/reserve',
                        'save17':g[-1]+'n/old/save17','two':'2n/old/keep'}
                choices.update({k:k for k in r['test']})
            if phase=='confirm':
                choices=dict(base=ref(g),pick=rules[g]['pick'],updated=strategy[g],guided='guided')
            if phase=='applied':choices=dict(base='base',guided='guided')
            if phase=='mixed':choices=dict(base='base',alt='alt')
            for seed,rows in items.items():
                for label,k in choices.items():
                    v=rows[k]
                    if v['clear'] and g in groups and label in ['base','pick','updated','guided']:
                        clears.append(dict(phase=phase,group=g,label=label,seed=seed))
                    for group in [g]+([] if '/' in label else ['ranged' if g in groups else 'controls']):
                        combos.setdefault((group,label),[]).append((rows[choices['base']],v))
        for (g,label),xs in combos.items():
            info=dict(phase=phase,group=g,label=label)
            vs=[v for a,v in xs]
            campaigns.append(dict(**info,**summarize(vs)))
            if label!='base':pairs.append(dict(**info,**paired(xs)))
            if label not in ('base','pick','updated','guided','alt'):continue
            for j in (17,18,19,20,25,30,40,60):
                ws=[wave(v,j) for v in vs if v['end']>=j]
                for scope,sub in [('all',ws),('eligible',[w for w in ws if w[8]]),
                                  ('exact',[w for w in ws if w[1]==g.split('.')[0]])]:
                    if sub:waves.append(dict(**info,r=j,scope=scope,**battle(sub)))
        if 'trace' in raw[0]:
            counts['advice']={}
            for g in data:
                ts=[x['trace'] for x in raw if x['id']==g]
                counts['advice'][g]=dict(moves=sum(len(t['moves']) for t in ts),
                    promotions=sum(len(t['training']) for t in ts),changed=sum(not u[2] for t in ts for u in t['training']))
    dump(dest/'campaign.csv',campaigns)
    dump(dest/'pairs.csv',pairs)
    dump(dest/'waves.csv',waves)
    dump(dest/'clears.csv',clears)
    (dest/'counts.json').write_text(json.dumps(summary,indent=2)+'\n')
if __name__=='__main__':report(*map(Path,sys.argv[1:]))
