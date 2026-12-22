"""Recompute tables from the engine logs. Run with Python 3.10+ and a directory of uncompressed JSONL files."""
from pathlib import Path
from statistics import median
from collections import Counter
from hashlib import sha256
import csv,json,sys
root=Path(sys.argv[1])
a=list(range(1,101)); b=list(range(71001,71101))
cohorts=[('1',a),('71001',b),('all',a+b)]
def read(name):
    return [json.loads(line) for line in (root/(name+'.jsonl')).read_bytes().splitlines()]
def export(name,rows):
    with (root/(name+'.csv')).open('w') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
def key(r):return r['seed'],r['r']
def pairs(rows,k,base='base'):
    return [sum(r[base]['win'] and not r[k]['win'] for r in rows),sum(not r[base]['win'] and r[k]['win'] for r in rows)]
base=read('base')
assert sha256(b''.join((root/'base.jsonl').read_bytes().splitlines(True)[:100])).hexdigest()=='e67a04c3af08d6e27865301858d894101d90029ad1cf7a017493951d3212e16f'
assert [x['seed'] for x in base]==a+b
rounds=[]
for x in base:
    assert (x['mode'],x['goal'],x['pact'],x['nodes'],x['policy'])==('normal','04400',None,[],'expert')
    assert len(x['waves'])==x['r']
    x.update(id='04400',firstExact=next((w['r'] for w in x['waves'] if w['exact']),None),exact=x['waves'][-1]['exact'])
by_wave={(x['seed'],w['r']):w for x in base for w in x['waves'] if 17<=w['r']<=19}
replay=read('replay')
assert sorted(map(key,replay))==sorted(by_wave)
for t in replay:
    ref=by_wave[key(t)]
    assert all(ref[k]==v for k,v in t['base'].items() if k!='tanks')
    assert t['exact']==ref['exact']==('rear' in t)
    if t['exact']:
        assert all(t[k]['front']==0 and t[k]['hp']==ref['hp'] for k in ('base','rear','advance','protect'))
        picked={u[0] for u in t['roster'] if u[1]==2 and u[2]<4 and u[3]==2 and u[4]==1}
        assert (len(picked)==2)==('changed' in t)
        if len(picked)==2:
            assert picked==set(t['changed'])
            assert all(t['sk'+str(i)]['front']==t['sk'+str(i)]['tanks']==i for i in range(3))
contact=read('contact')
assert sorted(map(key,contact))==sorted(key(t) for t in replay if 'changed' in t and t['r']==18)
table=[]; hits=[]
for label,seeds in cohorts:
    for r in range(16,21):
        f=[w for x in base if x['seed'] in seeds for w in x['waves'] if w['r']==r]
        lost=[w for w in f if not w['win']]
        rounds.append(dict(seedStart=label,r=r,reached=len(f),wonBefore=sum(w['before'] for w in f),won=sum(w['win'] for w in f),
          exact=sum(w['exact'] for w in f),zeroMelee=sum(w['front']==0 for w in f),deadEnd=sum(x['r']==r for x in base if x['seed'] in seeds),
          raiseN=sum(w['handAction']=='raise' for w in f),noThreeStar=sum(not w['stars3'] for w in f),hpMedian=median(w['hp'] for w in f),
          enemyHpMedian=median(w['foeHP'] for w in f),enemyCountMedian=median(w['enemyCount'] for w in f),
          lossFirstNormal=sum(w['firstCause']=='평타' for w in lost),lossFirstDownMedian=median(w['firstDown'] for w in lost if w['firstDown']!=None)))
    for group,keys in [('exact',['base','rear','advance','protect']),('matched',['base','sk0','sk1','sk2'])]:
        for r in (17,18,19,0):
            rows=[t for t in replay if t['seed'] in seeds and (not r or t['r']==r) and t['exact'] and (group=='exact' or 'changed' in t)]
            for k in keys:
                down,up=pairs(rows,k)
                table.append(dict(seedStart=label,group=group,r=r or 'all',arm=k,n=len(rows),pre=sum(t[k]['before'] for t in rows),
                    wins=sum(t[k]['win'] for t in rows),lostVsBase=down,gainedVsBase=up,
                    hpMedian=median(t[k]['hp'] for t in rows),damageMedian=median(t[k]['damage'] for t in rows),
                    healMedian=median(t[k]['heal'] for t in rows),deathsMedian=median(t[k]['down'] for t in rows)))
    for k in ['base','sk0','sk1','sk2']:
        h=[t[k] for t in contact if t['seed'] in seeds]
        hits.append(dict(seedStart=label,arm=k,n=len(h),anyLoss5=sum(t['lost5']>0 for t in h),
          totalLost5=sum(t['lost5'] for t in h),medianLost10=median(t['lost10'] for t in h),
          earlyDamageMedian=median(t['earlyDamage'] for t in h),earlyHitsMedian=median(t['earlyHits'] for t in h)))
export('waves',rounds);export('replays',table);export('contact',hits)
print('Reproduced baseline, %d snapshots and %d pre-hand R18 comparisons.'%(len(replay),len(contact)))
if '--snapshots' in sys.argv:sys.exit()
goals=['24200','22400','04202','02402','04220','02420']
ids=['04400','heal1','mage','back']+goals+['transition']
data=base+read('goals')+read('pure')+read('back')+read('transition')
assert Counter((x['id'],x['seed']) for x in data)==Counter((g,i) for g in ids for i in a+b)
runs={(x['id'],x['seed']):x for x in data}
for x in data:
    g=x['id']; seed=x['seed']
    assert x['win']==(x['r']==60 and 60 not in x['losses'])
    for w in x['waves']:
        assert (w['r'] in x['losses'])!=w['win']
        assert w['exact']==(w['actual']==(g if g in goals else '24200' if g=='transition' else '04400'))
    if g=='transition':
        fixed=runs['24200',seed]
        assert fixed['waves']==x['waves']
        assert [r for r in fixed['losses'] if r<=20]==[r for r in x['losses'] if r<=20]
        assert x['first44']==next((v[0] for v in x['after'] if v[1]=='04400'),None)
        x['firstExact']=x['first44']
    if g=='back':
        assert x['moved']==[w['r'] for w in x['waves'] if w['r']<20 and w['exact']]
        if x['moved']:
            r=x['moved'][0]
            row=next(t for t in replay if key(t)==(seed,r))
            cmp=next(w for w in x['waves'] if w['r']==r)
            assert all(row['rear'][k]==cmp[k] for k in cmp.keys()&row['rear'].keys())
    if g not in ('transition','04400'):
        assert x['exact']==(x['actual']==(g if g in goals else '04400'))
summary=[]
for label,seeds in cohorts:
    for g in ids:
        rs=[runs[g,i] for i in seeds]
        out=dict(seedStart=label,policy=g,n=len(rs),everExact=sum(x['firstExact']!=None for x in rs),endExact=sum(x['exact'] for x in rs),
          endMedian=median(x['r'] for x in rs),reach20=sum(x['r']>=20 for x in rs),reach40=sum(x['r']>=40 for x in rs),
          win=sum(x['win'] for x in rs),exactWin=sum(x['win'] and x['exact'] for x in rs))
        for tag,old in [('base','04400'),('fixed','24200')]:
            x0=[runs[old,i] for i in seeds]
            out['lost20_'+tag]=sum(y['r']>=20>x['r'] for x,y in zip(rs,x0))
            out['gained20_'+tag]=sum(y['r']<20<=x['r'] for x,y in zip(rs,x0))
            out['lost60_'+tag]=sum(y['win'] and not x['win'] for x,y in zip(rs,x0))
            out['gained60_'+tag]=sum(not y['win'] and x['win'] for x,y in zip(rs,x0))
        for r in range(17,21):
            ws=[w for x in rs for w in x['waves'] if w['r']==r]
            for k,val in [('n',len(ws)),('pre',sum(w['before'] for w in ws)),('win',sum(w['win'] for w in ws)),('exact',sum(w['exact'] for w in ws)),('melee2plus',sum(w['front']>=2 for w in ws))]:
                out[k+str(r)]=val
        summary.append(out)
export('campaigns',summary)
print('Reconciled %d campaign records (%d policies x %d seeds).'%(len(data),len(ids),len(a+b)))
