"""Report full-run denominators separately from first-treatment snapshots."""
import csv,json,statistics as S,sys
with open(sys.argv[1]) as f: data=[json.loads(l) for l in f]
assert [x['seed'] for x in data]==list(range(1,101))+list(range(71001,71101))
out=[]
for cohort in ['all','1','71001']:
    group=[x for x in data if cohort=='all' or int(cohort)<=x['seed']<int(cohort)+100]
    for side in ['base','back']:
        rows=[x[side]for x in group]
        selected=[x for x in group if x['back']['moved']]
        # At the first changed round the histories and formations are still equal.
        first=[next(w for w in x[side]['stats'] if w['r']==x['back']['moved'][0]) for x in selected]
        assert all(w['actual']=='04220' for w in first)
        entry=dict(cohort=cohort,arm=side,n=len(rows),treated=len(first),reached20=sum(x['r']>=20 for x in rows),
           reached40=sum(x['r']>=40 for x in rows),won60=sum(x['win'] for x in rows),medianEnd=S.median(x['r'] for x in rows),
           gain20=sum(x['base']['r']<20<=x[side]['r'] for x in group),lost20=sum(x['base']['r']>=20>x[side]['r'] for x in group),
           gain60=sum(not x['base']['win'] and x[side]['win'] for x in group),lost60=sum(x['base']['win'] and not x[side]['win'] for x in group),
           firstVampDmg5Median=S.median(w['vamp5'] for w in first),firstOtherDmg5Median=S.median(w['others5'] for w in first),
           firstBothDown10=sum(w['vampDown10']==2 for w in first),firstOtherDeaths10=sum(w['othersDown10'] for w in first),
           firstWonBefore=sum(w['before'] for w in first),firstWon=sum(w['win'] for w in first))
        for r in [17,18,19]:
            waves=[v for x in rows for v in x['stats'] if v['r']==r]
            exact=[w for w in waves if w['actual']=='04220']
            for k,v in dict(reached=len(waves),wins=sum(w['win']for w in waves),exact=len(exact),
               pair5med=S.median(w['vamp5']for w in exact),other5med=S.median(w['others5']for w in exact),
               bothDown10=sum(w['vampDown10']==2 for w in exact),otherDeaths10=sum(w['othersDown10']for w in exact)).items():
                entry[k+str(r)]=v
        out.append(entry)
w=csv.DictWriter(sys.stdout,fieldnames=list(out[0]),lineterminator='\n')
w.writeheader()
w.writerows(out)
