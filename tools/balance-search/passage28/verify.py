"""Offline verification from published evidence. Run from any working directory."""
from pathlib import Path
from tempfile import TemporaryDirectory
from report import report
import lzma, sys, json, subprocess

root=Path(__file__).resolve().parents[3]
q=root/'docs/validation/v0.12.25/passage28'
for f in q.rglob('*.xz'):
    with lzma.open(f) as data:
        for line in data:json.loads(line)
with TemporaryDirectory() as d:
    temp=Path(d)
    report(q,temp)
    files=[*q.glob('*.csv'),q/'selection.json',q/'counts.json']
    assert len(files)==8
    for f in files:
        assert f.read_bytes()==(temp/f.name).read_bytes(), f.name
    print('6 aggregate tables, selection and phase counts reproduced.')
    output=subprocess.check_output([sys.executable,'-B',q/'qa/recount.py'],cwd=root)
    assert json.loads(output)==json.loads((q/'qa/recount.json').read_text())
    print('Independent recount matched.')
