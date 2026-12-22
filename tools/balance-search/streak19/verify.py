"""Recreate the published tables and cross-check the independent recount."""
from hashlib import sha256
import json
import lzma
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from report import report
from score import groups, select, wave

root = Path(__file__).resolve().parents[3]
q = root / 'docs/validation/v0.12.25/streak19'
for name, digest in json.loads((q / 'qa/baseline.json').read_text())['protected'].items():
    assert sha256((root / name).read_bytes()).hexdigest() == digest, name

def run(name, *args):
    return subprocess.check_output([sys.executable, '-B', q / name, *args], cwd=root)

with TemporaryDirectory() as tmp:
    dst = Path(tmp)
    select(q, dst)
    report(q, dst)
    run('position.py', q / 'position.jsonl.xz', dst)
    run('hand.py', q, dst, q / 'heals.jsonl.xz')
    run('hand80.py', q, dst)
    files = [*q.glob('*.csv'), q / 'selection.json', q / 'counts.json']
    assert len(files) == 12
    for f in files:
        assert f.read_bytes() == (dst / f.name).read_bytes(), f.name
    assert json.loads(run('qa/recount.py')) == json.loads((q / 'qa/recount.json').read_text())
    print('Verified 11 protected files, 10 tables, selections, counts and independent recount.')

with lzma.open(q / 'applied.jsonl.xz') as f:
    rows = [x for x in map(json.loads, f) if x['id'] in groups]
assert len(rows) == 300
for arm in ('base', 'guided'):
    plays = [x['rows'][arm] for x in rows]
    print(arm, 'round, entries, one life, wins, exits without clearing')
    for r in (17, 18, 19, 20, 25, 26, 27, 28, 29, 30, 60):
        w = [wave(v, r) for v in plays if v['end'] >= r]
        print(r, len(w), sum(a[3] == 1 for a in w), sum(a[2] for a in w),
              sum(v['end'] == r and not v['clear'] for v in plays))
