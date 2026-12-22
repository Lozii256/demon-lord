"""Rebuild tables from committed observations without writing into the checkout."""
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run, PIPE
import json,sys
from rank import rank
from report import report
from lives import track

if not __debug__:
    raise SystemExit('Assertions must be enabled')
source=Path('docs/validation/v0.12.25/growth26')
with TemporaryDirectory() as scratch:
    tmp=Path(scratch)
    rank(source,tmp)
    assert (tmp/'selection.json').read_bytes()==(source/'selection.json').read_bytes()
    report(source,tmp)
    track(source,tmp)
    for stem in ('gap','ledger','precise'):
        raw=source if stem=='precise' else source/(stem+'.jsonl.xz')
        run([sys.executable,'-B',source/(stem+'.py'),raw,tmp],check=True)
    actual={x.name for x in tmp.iterdir()}
    expected={x.name for x in source.glob('*.csv')}|{'counts.json','selection.json'}
    assert actual==expected,actual^expected
    for name in sorted(expected):
        assert (tmp/name).read_bytes()==(source/name).read_bytes(),name
    print(len(expected),'tables matched')
    qa=source/'qa'
    for stem in ('recount','sidecheck','supplement'):
        other=run([sys.executable,'-B',qa/(stem+'.py')],check=True,stdout=PIPE)
        assert json.loads(other.stdout)==json.loads((qa/(stem+'.json')).read_text())
        print('Independent QA matched',stem)
    replay=run(['node',qa/'final-round.mjs'],check=True,stdout=PIPE)
    assert json.loads(replay.stdout)==json.loads((qa/'final-round.json').read_text())
    print('60R replay matched')
