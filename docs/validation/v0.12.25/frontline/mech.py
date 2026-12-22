"""From repository root, pass generated mech.jsonl and the four12 replay manifest. CSV to stdout."""
import collections,csv,json,statistics as S,sys
arms=['fighter','whirl','tank','rogue','mystic']
def rows(path):
    with open(path) as f:return list(map(json.loads,f))
data=rows(sys.argv[1])
bot='--bot' in sys.argv[3:]
controls=[x for x in rows(sys.argv[2]) if 'changed' in x]
assert len(controls)==358
if bot:controls=[x for x in controls if x['r']==18]
assert len(data)==len(controls)==len(set((x['seed'],x['r']) for x in data))
assert collections.Counter(x['r'] for x in data)==({18:127} if bot else {17:133,18:127,19:98})
for d,c in zip(data,controls):
    assert (d['seed'],d['r'],d['changed'])==(c['seed'],c['r'],c['changed'])
    if not bot:assert d['fighter']['win']==c['sk2']['win'] and d['fighter']['before']==c['sk2']['before']
    for k in arms:
        g=d[k]
        assert g['tanks']==(2 if k in ('tank','fighter') else 0)
        assert g['pairDown'] in range(3) and g['pairDownPre'] in range(3)
        assert g['pairJumps']==0
        assert (not g['before']) or g['win']
        assert g['elapsedPre']>=5 and g['sixJumpTargets']<=g['foeJumps']
    assert d['rogue']['pairHP']==d['mystic']['pairHP']
    assert len({d[k]['sixHP'] for k in arms})==1
out=[]
for label in ['all','1','71001']:
 for rnd in ([18] if bot else ['all',17,18,19]):
    selected=[r for r in data if (rnd=='all' or r['r']==rnd) and
              (label=='all' or int(label)<=r['seed']<int(label)+100)]
    for arm in arms:
        values=[r[arm] for r in selected]
        def total(k):return sum(v[k] for v in values)
        def count(k,n):return sum(v[k]==n for v in values)
        def med(k):return S.median(v[k] for v in values)
        jumps=[v for v in values if v['foeJumps']>0]
        a5=total('pairAttacks5')+total('sixAttacks5')
        entry=dict(first=label,r=rnd,arm=arm,n=len(values),preWins=total('before'),wins=total('win'),
           bothDownPre=count('pairDownPre',2),bothDownFinal=count('pairDown',2),
           neitherDownBy10=count('survive10',2),bothDownBy10=count('survive10',0),
           otherDeaths5=total('sixDown5'),otherDeaths10=total('sixDown10'),
           pairAttacks5=total('pairAttacks5'),sixAttacks5=total('sixAttacks5'),
           pairAtkShare5Pct=round(100*total('pairAttacks5')/a5,2),
           pairJumps=total('pairJumps'),foeJumps=total('foeJumps'),foeJumpsAtSix=total('sixJumpTargets'),
           nFoeJump=len(jumps),winsFoeJump=sum(x['win'] for x in jumps),
           gainsVsRogue=sum(x[arm]['win'] and not x['rogue']['win'] for x in selected),
           lossesVsRogue=sum(not x[arm]['win'] and x['rogue']['win'] for x in selected))
        for field in ['pairHP','sixHP','pairTaken5','sixTaken5','sixMelee5','pairDamage','pairHeal','pairAbsorb','pairTaken','sixTaken']:
            entry[field+'Median']=med(field)
        out.append(entry)
w=csv.DictWriter(sys.stdout,fieldnames=list(out[0]),lineterminator='\n')
w.writeheader()
w.writerows(out)
