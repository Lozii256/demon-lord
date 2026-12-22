# Combine independent shards into one deterministic sequence, without duplicates.
import sys, json, lzma
from pathlib import Path
dest,*files=sys.argv[1:]
assert files
assert not Path(dest).exists()
data={}
for path in files:
    with open(path) as f:
        for row in f:
            x=json.loads(row)
            key=(x['id'] if 'id' in x else x['goal'],x['seed'])
            assert key not in data and row.endswith('\n')
            data[key]=row
with lzma.open(dest,'xt') as out:
    for key in sorted(data):out.write(data[key])
print(dest,len(data))
