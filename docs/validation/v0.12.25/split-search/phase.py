"""현행 30R의 파멸·수호 대조. python3 -B phase.py 실행."""
import json
from pathlib import Path
from collections import Counter
from statistics import median
from zipfile import ZipFile

here=Path(__file__).resolve().parent
if not __debug__:
    raise RuntimeError('최적화 없이 실행')

def compare(trace,records):
    eligible={t['seed']:t for t in trace if t['alternatives'] and 'guard' in t['alternatives']}
    assert sorted(eligible)==[r['seed'] for r in records]
    for r in records:
        t=eligible[r['seed']]
        assert r['guard']['win']==t['alternatives']['guard']
        assert all(r['normal'][k]==t['final'][k] for k in
                   ['hand','win','time','bossHpLeft','firstDeath','firstCause','left'])
    def timing(r):
        x,y=r['normal']['phase2'],r['guard']['phase2']
        if x is None or y is None:
            return 'notBoth'
        return 'earlier' if x<y else 'later' if x>y else 'same'
    def stats(rows):
        delta=[r['guard']['phase2']-r['normal']['phase2'] for r in rows if timing(r)!='notBoth']
        return dict(n=len(rows),phase=dict(Counter(timing(r) for r in rows)),
                    medianDelay=round(median(delta),3) if delta else None,
                    firstDeath={k:median(x) if (x:=[r[k]['firstDeath'] for r in rows
                                 if r[k]['firstDeath'] is not None]) else None for k in ['normal','guard']})
    return {'all':stats(records),**{
        label:stats([r for r in records if (r['normal']['win'],r['guard']['win'])==key])
        for label,key in [('saved',(False,True)),('lost',(True,False)),
                          ('bothWin',(True,True)),('bothLose',(False,False))]}}

if __name__=='__main__':
    with ZipFile(here/'validation.zip') as archive:
        trace=list(map(json.loads,archive.read('holdout/current/trace.jsonl').splitlines()))
    rows=list(map(json.loads,(here/'phase.jsonl').read_text().splitlines()))
    print(json.dumps(compare(trace,rows),indent=2))
