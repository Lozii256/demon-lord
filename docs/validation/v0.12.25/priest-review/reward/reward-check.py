"""쉬움 20R 패배 보상 실험 결과를 확인한다. Python 3 표준 라이브러리만 사용한다."""
import json
from pathlib import Path

rows = [json.loads(line) for line in Path(__file__).with_name('reward.jsonl').read_text().splitlines()]
assert sorted(d['seed'] for d in rows) == [*range(1,101), *range(32001,32021)]
for d in rows:
    a,b = d['base'], d['trial']
    lost = d['lost20']
    for r, gain in [(a,15),(b,30)]:
        assert (20 in r['losses']) == lost
        assert r['win'] == (r['r']==30 and 30 not in r['losses'])
        assert r['win'] or r['losses'][-1]==r['r']
        assert all(20<t<=r['r'] and star in (2,3) for t,_,star in r['promotions'])
        if d['eligible']:
            assert r['xp'] == (gain if lost else 100)
            assert r['levels']==[i for i,star,level,xp in d['eligible'] if xp+r['xp']>=100]
    if not lost or not d['eligible']:
        assert a==b
    assert set(a['levels'])<=set(b['levels']) and set(a['ready'])<=set(b['ready'])

for group in [range(1,101),range(32001,32021)]:
    sample=[d for d in rows if d['seed'] in group]
    losses=[d for d in sample if d['lost20']]
    print('시드',group.start,'~',group.stop-1)
    print('20R 패배',len(losses),'적용 원정',sum(bool(d['eligible']) for d in losses),
          '대상자',sum(len(d['eligible']) for d in losses))
    for arm in ['base','trial']:
        print(arm, '즉시 상승/전직 가능 인원',
              sum(len(d[arm]['levels']) for d in losses),sum(len(d[arm]['ready']) for d in losses),
              '이후 3성 도달 인원',sum(star==3 for d in losses for _,_,star in d[arm]['promotions']),
              '20R 패배 후 30R 진입/완주',sum(d[arm]['r']==30 for d in losses),sum(d[arm]['win'] for d in losses),
              '전체 30R 진입/완주',sum(d[arm]['r']==30 for d in sample),sum(d[arm]['win'] for d in sample))
    print('추가 레벨 상승 원정',sum(d['base']['levels']!=d['trial']['levels'] for d in losses),
          '전직 내역 변동 원정',sum(d['base']['promotions']!=d['trial']['promotions'] for d in losses))
    def times(arm):
        return {(d['seed'],i,star):t for d in losses for t,i,star in d[arm]['promotions'] if star==3}
    a,b=times('base'),times('trial')
    print('3성 전직 인원 앞당김/늦어짐/추가/누락',sum(b[k]<a[k] for k in a.keys()&b.keys()),
          sum(b[k]>a[k] for k in a.keys()&b.keys()),len(b.keys()-a.keys()),len(a.keys()-b.keys()))
    for key in ['r','win']:
        print(key, '증가 시드', [d['seed'] for d in losses if d['base'][key]<d['trial'][key]],
              '감소 시드', [d['seed'] for d in losses if d['base'][key]>d['trial'][key]])
