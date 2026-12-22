"""Check committed results from raw archives, without writing to the repo."""
import lzma
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from rank import score
from summary import make
from confirm import confirm

src=Path(__file__).resolve().parents[3]/'docs/validation/v0.12.25/ranged3'
with TemporaryDirectory() as work:
    dest=Path(work)
    print(score(src,dest))
    make(src,dest)
    raw=lambda stem:lzma.decompress((src/(stem+'.jsonl.xz')).read_bytes())
    path=subprocess.check_output([sys.executable,'-B',src/'path.py'],input=raw('path'))
    assert path==(src/'path.csv').read_bytes()
    post=subprocess.check_output([sys.executable,'-B',src/'p60-three.py'],input=raw('p60-three'))
    assert post==(src/'p60-three.csv').read_bytes()
    confirm(src,dest)
    assert (dest/'confirm.csv').read_bytes()==(src/'confirm.csv').read_bytes()
    for stem in ['priest','priest-validation']:
        args=[sys.executable,'-B',src/'priest.py',dest]
        if stem=='priest-validation':
            args.append(src/'holdout.jsonl.xz')
        subprocess.run(args,check=True,input=raw(stem))
        for extra in ['', '-wave','-stars']:
            name=stem+extra+'.csv'
            assert (dest/name).read_bytes()==(src/(stem+extra+'.csv')).read_bytes(),name
    for name in ['ranking.csv','selected.json','counts.json','campaign.csv','waves.csv','pairs.csv']:
        assert (dest/name).read_bytes()==(src/name).read_bytes(),name
    print("OK: all tables and selection reproduce, historical controls and holdout checks passed")
