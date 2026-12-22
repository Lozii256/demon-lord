"""Recalculate paired R17-R19 comparisons. Feed uncompressed JSONL to stdin."""
import csv,json,sys,lzma
from statistics import median
from collections import Counter
records=[json.loads(l) for l in sys.stdin]
keys=[(s['seed'],s['r']) for s in records]
assert len(keys)==len(set(keys))==400
assert len(set(t[0] for t in keys))==156
assert all(1<=i<=100 or 71001<=i<=71100 for i,r in keys)
assert Counter(s['r'] for s in records)=={17:155,18:140,19:105}
assert sum('break' in x for x in records)==52
assert Counter(s['crest'] for s in records)=={0:260,1:64,2:63,3:13}
if len(sys.argv)>1:
    with lzma.open(sys.argv[1]) as fh:
        refs={(r['seed'],r['r']):r['base'] for r in map(json.loads,fh) if r['exact']}
    assert sorted(refs)==sorted(keys)
    for x in records:
        ref=refs[x['seed'],x['r']]
        assert all(x['base'][k]==v for k,v in ref.items() if k in x['base'])
for x in records:
    assert x['base']==x['crest'+str(x['crest'])]
    assert x['rootKit']==0
    assert ('break' in x)==('rage' in x)==(x['base']['handAction']=='raise')
    if 'break' in x:
        assert x['hand']==100
        for k in ['break','rage']:
            assert x[k]['handAction']==k and not x[k]['before']
    if not x['clerics']:assert x['base']==x['omit']
groups={'base':['base','omit','ward','root','both'],'crest0':['crest0','crest1','crest2','crest3'],'choice':['base','break','rage']}
labels={'base':'baseline','crest0':'without_banners','crest1':'elf_banner','crest2':'priest_banner','crest3':'two_banners','omit':'remove_cleric_ward','ward':'opening_ward','root':'opening_root','both':'opening_pair','rage':'rage','break':'break'}
def summarize(xs,cohort,r,ref,k):
    refkey='base' if ref=='choice' else ref
    ys=[s[k] for s in xs]
    before=sum(v['before'] for v in ys)
    wins=sum(v['win'] for v in ys)
    gained=sum(not s[refkey]['win'] and s[k]['win'] for s in xs)
    lost=sum(s[refkey]['win'] and not s[k]['win'] for s in xs)
    assert wins==sum(s[refkey]['win'] for s in xs)+gained-lost
    deaths=[v['firstDown'] for v in ys if v['firstDown'] is not None]
    return [cohort,r,ref,labels[k],len(xs),before,wins,gained,lost,
        sum(v['handAction'] is not None for v in ys),sum(v['firstDown'] is not None and v['firstDown']<=5 for v in ys),sum(v['down5'] for v in ys),
        len(deaths),round(median(deaths),3) if deaths else '',median(v['absorbed'] for v in ys),
        median(v['heal'] for v in ys),median(v['damage'] for v in ys),median(v['down'] for v in ys),
        sum(v['healingCasts'] for v in ys)]
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow(['seedStart','round','reference','arm','n','wonBeforeHand','wins','gained','lost','handUses','firstDownWithin5','unitLastDownWithin5','fightsWithDeath','firstDeathMedian','absorbedMedian','healMedian','damageMedian','downMedian','healingCasts'])
for cohort in ['all',1,71001]:
    for r in ['all',17,18,19]:
        sample=[s for s in records if (cohort=='all' or cohort<=s['seed']<cohort+100) and (r=='all' or s['r']==r)]
        for ref,keys in groups.items():
            subset=[s for s in sample if ref!='choice' or 'break' in s]
            if subset:
                for k in keys:
                    out.writerow(summarize(subset,cohort,r,ref,k))
