"""단일 대상 시나리오 및 쉬움 원정 확인. Python 3 표준 라이브러리와 게임의 Node 난수 함수 사용."""
import csv
import hashlib
import json
import subprocess
import sys
import zipfile
from collections import Counter
from pathlib import Path

here = Path(__file__).resolve().parent
arms = ('base', 'priest', 'demon', 'both', 'healerChoice', 'only2', 'only3', 'basic23', 'split', 'lean', 'oneHealer')
groups = (range(1, 101), range(21001, 21021))
seeds = [*groups[0], *groups[1]]
# 쉬움의 지역별 이야기 중 밀서가 등장할 라운드. 승리 후 첫 선택 시 생명이 비었으면 1 회복.
letters = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
import { rng } from './game.mjs'
const seeds = JSON.parse(process.argv[1])
console.log(JSON.stringify(seeds.map(s => {
  const stage = 3 - rng(s, 0, 8118)(3)
  return (stage - 1) * 10 + 3 + rng(s, stage, 8119)(2)
})))
""", json.dumps(seeds)], cwd=here.parents[3], text=True))
letter = dict(zip(seeds, letters))
data = [json.loads(line) for file in ('easy.jsonl','extra.jsonl','options.jsonl') for line in (here/file).read_text().splitlines()]
runs = {(d['arm'], d['seed']): d for d in data}
assert len(data) == len(runs) == 1320
assert set(runs) == {(a, s) for a in arms for s in seeds}
for d in data:
    assert d['mode'] == 'easy' and d['policy'] == 'simple'
    assert d['nodes'] == [] and d['pact'] is None
    assert (d['used'], d['bought'], d['swaps']) == (0, 0, 0)
    assert d['fights'] == d['r'] <= 30
    assert d['win'] == (d['r'] == 30 and 30 not in d['losses'])
    assert d['win'] or d['r'] in d['losses']
    assert d['lossBefore'] == len(d['losses']) + d['reversed']
    assert d['heartLosses'] == d['losses']
    wave = letter[d['seed']]
    recovery = int(wave < d['r'] and wave not in d['losses'] and any(lost < wave for lost in d['heartLosses']))
    assert d['life'] == 3 - len(d['heartLosses']) + recovery
for group in groups:
    print('시드', group.start, '~', group.stop-1)
    for arm in arms:
        sub = [runs[arm, s] for s in group]
        w = sum(r['win'] for r in sub)
        reached20 = sum(r['r'] >= 20 for r in sub)
        lost20 = sum(20 in r['losses'] for r in sub)
        reached30 = sum(r['r'] == 30 for r in sub)
        lost30 = sum(30 in r['losses'] for r in sub)
        print(arm, '완주', w, '20R 패/진입', lost20, reached20, '30R 패/진입', lost30, reached30,
              '탈락', dict(sorted(Counter(r['r'] for r in sub if not r['win']).items())))
    for a, b in [('base','priest'),('base','demon'),('priest','both'),('demon','both'),('base','both'),('both','healerChoice'),('both','oneHealer'),('both','basic23'),('both','split'),('both','lean')]:
        pairs = [(runs[a,s]['win'], runs[b,s]['win']) for s in group]
        print(a, '→', b, '승→패', pairs.count((True,False)), '패→승', pairs.count((False,True)))
    print('현행 20R 패배 여부 × 완주 여부', Counter((20 in r['losses'],r['win']) for r in (runs['both',s] for s in group)))
if len(sys.argv) > 1:
    assert len(sys.argv) == 3
    for arm, file, sha in zip(('base','both'),sys.argv[1:],(
        '4f5de21aa9f9451c22315d071629c49bc13d4f0184392f137e4641192126abb0',
        '9f61b0b5b329b91fe00f9a0b10c552fb586bc30d791baa58d5d518c7ade698a0')):
        assert hashlib.sha256(Path(file).read_bytes()).hexdigest() == sha
        with zipfile.ZipFile(file) as z:
            old = [json.loads(l) for f in z.namelist() if 'simple-easy-' in f for l in z.read(f).splitlines()]
            if arm == 'base':
                squad = [json.loads(l) for f in z.namelist() if '-four24-normal-' in f for l in z.read(f).splitlines()]
                assert len(squad) == 100
                assert sorted([r['seed'],r['losses'],r['handActions']] for r in squad if r['r']==60) == json.loads((here/'paths.json').read_text())
        assert sorted(r['seed'] for r in old) == list(groups[0])
        assert all(runs[arm,r['seed']] == dict(r,arm=arm) for r in old)
        print(arm, '이전 원정 전체 필드 일치', len(old))
with (here/'priest/duels.csv').open(encoding='utf8') as f:
    rows = list(csv.DictReader(f))
keys = [(str(s),str(g)) for s in [29,*range(101,111)] for g in range(4)]
duels = {(r['seed'],r['g'],r['stage'],int(r['job'])):r for r in rows}
assert len(duels) == len(rows) == 440
assert all(int(r['taken']) == int(r['heal']) == 0 for r in rows)
print('전투 시간', Counter(r['time'] for r in rows))
def col(stage, job, field):
    return [int(duels[s,g,stage,job][field]) for s,g in keys]
for field in ['first','damage']:
    a,b,c = col('pre1',0,field), col('post2',1,field), col('post2',2,field)
    assert all(y<x and y<z for x,y,z in zip(a,b,c))
    print(field, '1성 직전/2성 공격/2성 치유 합계', sum(a),sum(b),sum(c),
          '1성 직전 대비 공격 변화(%)',round(100*(sum(b)/sum(a)-1),2))
for j in [3,4]:
    prev,cur,heal = col('pre2',1,'damage'),col('post3',j,'damage'),col('post3',5,'damage')
    print('3성',j, '직전보다 증가',sum(a<b for a,b in zip(prev,cur)), '치유 5번보다 낮음',sum(a<b for a,b in zip(cur,heal)))

current = duels
for name in ('basic2','basic23','split','lean'):
    with (here/'priest'/f'{name}.csv').open(encoding='utf8') as f:
        rows = list(csv.DictReader(f))
    duels = {(r['seed'],r['g'],r['stage'],int(r['job'])):r for r in rows}
    assert len(duels) == len(rows) == 440 and duels.keys() == current.keys()
    for key, row in duels.items():
        if key[-1] not in ([1] if name=='basic2' else [1,3,4]):
            assert row == current[key]
        for attr in ('abs','mark','rune','element','atk','taken','heal'):
            assert row[attr] == current[key][attr]
    for field in ('first','damage'):
        for a,j,b,k in [('pre1',0,'post2',1),('pre2',1,'post3',3),('pre2',1,'post3',4)]:
            x,y = col(a,j,field),col(b,k,field)
            print(name,field,a,j,'→',b,k,'합계',sum(x),sum(y),'감소',sum(i>o for i,o in zip(x,y)))
with (here.parent/'replay-60.csv').open() as f:
    base = list(csv.DictReader(f))
assert len(base)==94 and len(set(r['seed'] for r in base))==94
for name in ('basic23','split','lean'):
    with (here/f'replay-{name}.csv').open() as f:
        rows = list(csv.DictReader(f))
    assert [r['seed'] for r in rows] == [r['seed'] for r in base]
    priest,team,wins = [sum(int(r[k]) for r in rows) for k in ('priest','team','win')]
    print('보통 60R',name,'공격 사제',priest,'전체',team,'비중',round(100*priest/team,2),'승리',wins)
