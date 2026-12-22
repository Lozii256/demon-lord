from pathlib import Path
import sys, json, csv, lzma
from collections import Counter
from statistics import mean

out = Path(sys.argv[1])

def read(name):
    with lzma.open(out / (name + '.jsonl.xz')) as f:
        return list(map(json.loads, f))

def write(name, rows):
    with (out / (name + '.csv')).open('w', newline='', encoding='utf8') as f:
        w = csv.DictWriter(f, fieldnames=rows[0], lineterminator='\n')
        w.writeheader()
        w.writerows(rows)

source = sorted(read('round40'), key=lambda s:(s['seed'], s['id']))
variants = ['break','guard','rage','hold']
assert len({(s['seed'],s['id']) for s in source}) == len(source) == 26
battles = []
for s in source:
    assert s['enemy'][2:] == [24,26555,294,22,1.2]
    assert [a['act'] for a in s['attempts']] == (variants if s['hand']==100 else [None])
    assert s['action']==s['attempts'][0]['act']
    for a in s['attempts']:
        assert a['handDamage']+a['nonHand']+a['bossHP']==26555
        assert a['sealDamage']==a['marked']==0
        assert a['handDamage']==(10622 if a['act']=='break' else 0)
        assert not a['win'] or s['attempts'][0]['win']
        assert sum(a['damageByRace'])==a['nonHand']
        battles.append(dict(seed=s['seed'],goal=s['id'],actual=s['actual'],life=s['life'],
            hand=s['hand'],baseline=int(a['act']==s['action']),action=a['act'] or 'none',
            win=a['win'],duration=a['time'],first=a['first'],cause=a['cause'],race=a['firstRace'],
            pos=a['firstPos'],early=int(a['first'] is not None and a['first']<=5),
            hpAtFirst=a['bossAtFirst'],hpAt5=a['bossAt5'],alive5=a['living5'],hpBeforeCast=a['firstCast'],
            opening=a['openingDamage'],sword=a['skills'].get('은빛 검무',0),
            fire=a['skills'].get('심판의 불꽃',0),special=a['handDamage'],darkelf=a['damageByRace'][0],
            priest=a['damageByRace'][1],normal=a['nonHand'],heal=a['heal'],taken=a['taken'],
            shield=a['absorbed'],hp=a['bossHP'],after=a['after']))
write('battles', battles)
base = [b for b in battles if b['baseline']]
assert len(battles)==80 and sum(b['win'] for b in base)==10
summary = []
def group(name, rows):
    summary.append(dict(group=name,n=len(rows),wins=sum(b['win'] for b in rows),
        earlyCount=sum(b['early'] for b in rows),
        **{key:round(mean(b[key] for b in rows),3) for key in
          'first hpAt5 alive5 opening sword fire special darkelf priest normal heal taken shield hp duration'.split()}))
group('baseline_break_win',[b for b in base if b['win']])
group('baseline_break_loss',[b for b in base if b['action']=='break' and not b['win']])
group('baseline_no_choice',[b for b in base if b['action']=='none'])
for action in variants:
    group('menu_'+action,[b for b in battles if b['action']==action])
write('summary',summary)
hold=read('hold')
assert len(hold)==2
for pair in hold:
    assert pair['before']['clear']==pair['after']['clear']==0
    for k in ('before','after'):
        assert pair[k]['w'][14]['r']==40 and not pair[k]['w'][14]['win']
print('40R',Counter((b['actual'],b['win']) for b in base),'60R',sum(s['clear'] for s in source))
print('reserve',[(p['seed'],p['id'],p['before']['end'],p['after']['end']) for p in hold])
