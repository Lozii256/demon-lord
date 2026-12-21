"""개선안 C와 현행을 신규 50개 동일 시드에서 비교한다."""
from pathlib import Path
import json

rows = [json.loads(line) for line in Path(__file__).with_name('campaign.jsonl').read_text().splitlines()]
runs = {(r['arm'],r['policy'],r['seed']):r for r in rows}
policies = ['four24','six2','simple','regular','expert']
seeds = range(31001,31051)
assert len(runs) == len(rows) == len(seeds)*len(policies)*2
for policy in policies:
    pairs = [(runs['current',policy,s],runs['C',policy,s]) for s in seeds]
    normal = policy in ('four24','six2')
    print(policy)
    for ix in [0,1]:
        rs = [pair[ix] for pair in pairs]
        for r in rs:
            assert r['mode'] == ('normal' if normal else 'easy')
            end = 60 if normal else 30
            assert 0 < r['r'] <= end
            assert r['win'] == (r['r']==end and end not in r['losses'])
            if normal:
                assert [b[0] for b in r['bosses']] == list(range(20,r['r']+1,20))
        print(rs[0]['arm'], '완주',sum(r['win'] for r in rs),
              '패배/도달',[(n,sum(n in r['losses'] for r in rs),sum(r['r']>=n for r in rs))
                        for n in ([20,40,60] if normal else [20,30])])
    print('승→패', [a['seed'] for a,b in pairs if a['win'] and not b['win']],
          '패→승',[a['seed'] for a,b in pairs if not a['win'] and b['win']])
