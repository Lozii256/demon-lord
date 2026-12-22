"""Use every original 31R entrant; do not select by 40R win or 60R result."""
import json,lzma,sys
from pathlib import Path
group=sys.argv[1]
lo={'test':90001,'confirm':91001,'extraA':92001,'extraB':93001}[group]
q=Path(__file__).resolve().parents[1]
with lzma.open(q/f'base-{group}.jsonl.xz') as fh:
    rows=list(map(json.loads,fh))
assert len(rows)==300
assert {(r['seed'],r['id'])for r in rows}=={(s,i) for s in range(lo,lo+100) for i in ['04400.2','02600.3','06200.2']}
print(json.dumps([{k:x[k]for k in ('seed','id')} for x in rows if x['base']['end']>=31]))
