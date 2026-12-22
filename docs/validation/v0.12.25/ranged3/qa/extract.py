"""Extract only prior diagnostic/training rows, never a prospective holdout."""
from pathlib import Path
import json,lzma,sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path('base')
source=root/'docs/validation/v0.12.25/ranged18/fresh-campaign.jsonl.xz'
picks={'04400':[74001,74007,74040,74056,74075],'02600':[74001,74008,74043,74064,74094],'06200':[74003,74056,74080]}
sample=[x for x in map(json.loads,lzma.open(source)) if x['seed'] in picks[x['goal']]]
assert {(x['goal'],x['seed']) for x in sample}=={(g,i) for g,v in picks.items() for i in v}
json.dump(sample,sys.stdout)
