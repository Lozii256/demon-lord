"""Summarize the paired expert paths, standard library only. Input is path.jsonl."""
import csv
import json
import sys
from collections import Counter
from statistics import median

rows = [json.loads(line) for line in sys.stdin]
assert [x['seed'] for x in rows] == list(range(74001, 74101))
paths = dict(single={18}, chain={17, 18, 19})
all_waves = {}
for key, allowed in paths.items():
    waves = all_waves[key] = {}
    for row in rows:
        run = row[key]
        assert [w['r'] for w in run['waves']] == list(range(17, run['r']+1))
        for w in run['waves']:
            r = w['r']
            assert not w['active'] or r in allowed
            assert w['win'] == (r not in run['losses'])
            assert w['enemyLeft'] >= 0 and (w['kill'] is None) == (w['enemyKilled'] == 0)
            if r == 20:
                assert w['bossLeft'] == w['enemyLeft'] and w['enemyCount'] == 1
            waves[row['seed'], r] = dict(w, ended=run['r']==r and not run['win'])
    for row in rows:
        assert (row['single']['r'] >= 17) == (row['chain']['r'] >= 17)


def med(values, digits=2):
    vs = [v for v in values if v is not None]
    return round(median(vs),digits) if vs else None


def tally(waves, key):
    d = Counter(w[key] for w in waves if w[key] is not None)
    return ' '.join(f'{k}={n}' for k,n in sorted(d.items()))


def summarize(key, start, end):
    current = {pair:w for pair,w in all_waves[key].items() if start<=pair[1]<=end}
    other = all_waves['single' if key=='chain' else 'chain']
    common = [(w, other[pair]) for pair,w in current.items() if pair in other]
    ws = list(current.values())
    lost = [w for w in ws if not w['win']]
    won = [w for w in ws if w['win']]
    rec = dict(policy=key, rounds=str(start) if start==end else f'{start}-{end}',
               fought=len(ws),exact=sum(w['actual']=='04400' for w in ws),
               active=sum(w['active'] for w in ws),won=len(won),lost=len(lost),
               ended=sum(w['ended'] for w in ws),lostContinue=sum(not w['ended'] for w in lost),
               oneLife=sum(w['life']==1 for w in ws),
               handUses=sum(w['handAction'] not in (None,'hold') for w in ws),
               handWins=sum(w['win'] and not w['before'] for w in ws),
               paired=len(common),pairedWon=sum(w['win'] for w,o in common),
               pairedWonOnlyHere=sum(w['win'] and not o['win'] for w,o in common),
               pairedLostOnlyHere=sum(not w['win'] and o['win'] for w,o in common))
    for label, group in [('all',ws),('loss',lost),('win',won)]:
        for name in ('life','t','firstDown','kill','enemyCount','enemyKilled','alive','enemyLeft',
                     'hp','foeHP','damage','taken','heal','absorbed','stars2','stars3','rank','abs'):
            rec[f'{label}_{name}_med'] = med((w[name] for w in group),3)
        rec[f'{label}_enemyPct_med'] = med(100*w['enemyLeft']/w['foeHP'] for w in group)
        rec[f'{label}_firstPos'] = tally(group,'firstPos')
        rec[f'{label}_firstCause'] = tally(group,'firstCause')
        rec[f'{label}_firstHealer'] = sum(w['firstHealer'] for w in group)
        rec[f'{label}_noDown'] = sum(w['firstDown'] is None for w in group)
        rec[f'{label}_noKill'] = sum(w['kill'] is None for w in group)
        rec[f'{label}_wiped'] = sum(w['alive']==0 for w in group)
        rec[f'{label}_downFirst'] = sum(w['firstDown'] is not None and
            (w['kill'] is None or w['firstDown'] < w['kill']) for w in group)
        rec[f'{label}_killFirst'] = sum(w['kill'] is not None and
            (w['firstDown'] is None or w['kill'] < w['firstDown']) for w in group)
        rec[f'{label}_down5'] = sum(w['firstDown'] is not None and w['firstDown'] <= 5 for w in group)
        rec[f'{label}_hasStar3'] = sum(w['stars3']>0 for w in group)
    return rec


writer = None
for start,end in [(r,r) for r in range(17,31)] + [(21,29)]:
    for key in paths:
        record = summarize(key,start,end)
        if writer is None:
            writer = csv.DictWriter(sys.stdout, fieldnames=record.keys(), lineterminator='\n')
            writer.writeheader()
        writer.writerow(record)

# Check notable paths called out in path.md against the compressed observations.
single, chain = all_waves.values()
assert sum(row['chain']['r'] > row['single']['r'] for row in rows) == 82
assert all(row['chain']['r'] >= row['single']['r'] for row in rows)
assert [(x['seed'], x['chain']['r']) for x in rows if x['chain']['r'] >= 30] == [(74021, 48), (74056, 40)]
assert all(w['alive']==0 and w['t']<60 for runs in all_waves.values()
           for w in runs.values() if not w['win'] and 19<=w['r']<=29)
changed = [pair for pair in single.keys() & chain.keys()
           if pair[1]==20 and chain[pair]['win'] and not single[pair]['win']]
assert len(changed)==5
assert sum(not chain[pair]['before'] and chain[pair]['handAction']=='break'
           and chain[pair]['hand']==100 for pair in changed)==4
assert single[74056,26]['win'] and not chain[74056,26]['win']
assert chain[74056,26]['enemyLeft'] == 503
