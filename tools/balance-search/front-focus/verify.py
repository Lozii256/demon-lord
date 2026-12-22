"""Regenerate result tables from committed model inputs (no engine run or writes in checkout)."""
import lzma
import subprocess
import sys
import tempfile
from pathlib import Path
from analyze import analyze
from detail import window,second
from carry import carry

if not __debug__:
    raise SystemExit('Enable assertions')
root=Path(__file__).resolve().parents[3]
q=root/'docs/validation/v0.12.25/front-focus'
with tempfile.TemporaryDirectory() as tmp:
    dest=Path(tmp)
    analyze(q,dest)
    window(q,dest)
    second(q,dest)
    carry(q,dest)
    for stem in ['minimum','follow']:
        raw=lzma.decompress((q/(stem+'.jsonl.xz')).read_bytes())
        table=subprocess.check_output([sys.executable,'-B',q/(stem+'.py')],input=raw,cwd=root)
        (dest/(stem+'.csv')).write_bytes(table)
    subprocess.run([sys.executable,'-B',q/'contact.py',q/'contact.jsonl.xz',dest],cwd=root,check=True)
    files=[p for p in q.glob('*.csv')]+[q/'counts.json']
    for f in files:
        assert f.read_bytes()==(dest/f.name).read_bytes(),f
    print('Matched',len(files),'files')
