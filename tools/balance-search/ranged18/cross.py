"""Second-stage spillover. Compare with first holdout's independent baseline."""
from pathlib import Path
import sys,json
from score import load,base,save
from report import index,cross_rows
def cross(data,out):
    arm=json.loads((data/'multi-selected.json').read_text())['common']
    other=index(load(data/'cross-b.jsonl.xz'))
    original=index([x for x in load(data/'holdout.jsonl.xz') if x['goal']!='04400'])
    assert other.keys()==original.keys()
    for k,x in other.items():
        ref=original[k]
        assert x['rows'][base]==ref['rows'][base] and list(x['rows'])==[base,arm]
        assert {q:v for q,v in x.items() if q!='rows'}=={q:v for q,v in ref.items() if q!='rows'}
    save(out/'cross-b.csv',cross_rows(other,arm))
if __name__=='__main__':cross(*map(Path,sys.argv[1:3]))
