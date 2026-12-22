"""Run from repo root. Rebuild the two CSVs from normal.jsonl.xz or import a fresh run.

python3 "$p/normal.py" "$w"                     # archived check; p contains this file
python3 "$p/normal.py" "$w" --live              # read simple/regular/expert.jsonl from w
python3 "$p/normal.py" "$w" --live --raw PATH   # also read the CI's all-raw/ directory
"""
import argparse
import csv
from hashlib import sha256
import json
import lzma
from pathlib import Path
from statistics import median

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('out', type=Path)
parser.add_argument('--raw', type=Path)
parser.add_argument('--live', action='store_true')
args = parser.parse_args()
out = args.out
out.mkdir(exist_ok=True,parents=True)
archive = 'normal.jsonl.xz'
source = Path(__file__).with_name(archive)
# SHA256 of the two final-bot-POLICY-normal-{1,51}.jsonl concatenated in that order.
# Original GitHub run 50944266072. Do not substitute archived rows for a new run.
digests = {
    'simple': 'a12f5b6cf66a30535a5dd48f5137ef42cc92ab2a3d2274defa693eeb919242e9',
    'regular':'972ba0ccb46c8096255b2fbf3240b974e4aa1678ad445eea7f501f5d15de01eb',
    'expert': '538680bfb8e9d4f1a7a87d928045286ac35d1208dbc643d897739708522f6035',
}
policies = list(digests)
targets = json.loads(Path('tools/balance-search/plan.json').read_text())['targets']
csv_path = Path('docs/validation/v0.12.25/pc-fixes/paired-1-100.csv')
with csv_path.open() as f:
    ref = {r['task']:r for r in csv.DictReader(f)}
blob = b'' if args.raw and args.live else lzma.decompress(source.read_bytes())
previous = blob.splitlines(keepends=True)
if previous:
    assert len(previous)==600
packed = []
data = {}
for start,offset in ((1,0),(72001,300)):
    for j,policy in enumerate(policies):
        label = 'normal-'+policy
        pos = offset + j*100
        if start==1 and args.raw:
            raw = b''.join((args.raw/f'final-bot-{policy}-normal-{i}.jsonl').read_bytes() for i in (1,51))
        elif start==72001 and args.live:
            raw = (out/(policy+'.jsonl')).read_bytes()
        else:
            raw = b''.join(previous[pos:pos+100])
        if start==1:
            assert sha256(raw).hexdigest()==digests[policy]
        rows = list(map(json.loads,raw.splitlines()))
        assert [r['seed'] for r in rows] == list(range(start,start+100))
        for r in rows:
            assert (r['mode'],r['policy'])==('normal',policy)
            assert 1<=r['r']<=60
            assert r['win']==(r['r']==60 and 60 not in r['losses'])
            assert r['losses']==r['heartLosses']==sorted(set(r['losses']))
            assert r['win'] or r['r'] in r['losses']
            assert not set(r['reversals']).intersection(r['losses'])
            assert all(1<=n<=r['r'] for n in r['losses']+r['reversals'])
            assert all(n in [a[0] for a in r['handActions']] for n in r['reversals'])
            if start==1:
                assert r['nodes']==[] and r['pact'] is None and r['fights']==r['r']
            else:
                # split/run.mjs and bot-audit-zero.mjs assert empty nodes and null pact in-process.
                assert (r['name'],r['task'])==('live',label)
        if start==1:
            assert int(ref[label]['n'])==len(rows)
            assert int(ref[label]['live_wins'])==sum(r['win'] for r in rows)
        packed.append(raw)
        data[start,policy] = rows
reassembled = b''.join(packed)
if previous:
    assert blob==reassembled, 'live or CI output differs from archived run; inspect before using'
if args.raw and args.live:
    (out/archive).write_bytes(lzma.compress(reassembled))

def write(name,rows):
    with (out/name).open('w',newline='') as f:
        writer = csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)
summary = []
waves = []
for start in [1,72001,'both']:
    for j,policy in enumerate(policies):
        group = lambda p: data[start,p] if start!='both' else data[1,p]+data[72001,p]
        rows = group(policy)
        failures = [x for x in rows if not x['win']]
        low,high = targets['normal-'+policy]
        med_lo,med_hi = targets.get('round-'+policy,['',''])
        n = len(rows)
        wins = n-len(failures)
        rate = 100*wins/n
        prev = group(policies[j-1]) if j else rows
        assert [r['seed'] for r in rows]==[r['seed'] for r in prev]
        pairs = list(zip(rows,prev))
        summary.append(dict(first=start,policy=policy,n=n,wins=wins,pct=rate,target_low=low,target_high=high,
            above_high_pp=round(max(rate-high,0),2),end_median=median(x['r'] for x in rows),
            target_median_low=med_lo,target_median_high=med_hi,
            failed_median=median(x['r'] for x in failures) if failures else '',
            reached20=sum(x['r']>=20 for x in rows),reached40=sum(x['r']>=40 for x in rows),
            reached60=sum(x['r']==60 for x in rows),battles=sum(x['r'] for x in rows),
            lost_battles=sum(len(x['losses']) for x in rows),hand_wins=sum(len(x['reversals']) for x in rows),
            ended17_19=sum(17<=x['r']<=19 for x in failures),ended17_20=sum(17<=x['r']<=20 for x in failures),
            compared_to=policies[j-1] if j else '',gain=sum(x['win'] and not y['win'] for x,y in pairs) if j else '',
            drop=sum(not x['win'] and y['win'] for x,y in pairs) if j else ''))
        for rnd in range(1,61):
            reached = sum(x['r']>=rnd for x in rows)
            lost = sum(rnd in x['losses'] for x in rows)
            terminal = sum(x['r']==rnd for x in failures)
            assert 0<=terminal<=lost<=reached
            waves.append(dict(first=start,policy=policy,r=rnd,reached=reached,lost=lost,
                lost_pct=round(100*lost/reached,2) if reached else '',terminal=terminal,
                hand_wins=sum(rnd in x['reversals'] for x in rows)))
        assert sum(i['terminal'] for i in waves[-60:])==len(failures)
write('normal.csv',summary)
write('normal-rounds.csv',waves)
print('raw SHA256',sha256(reassembled).hexdigest(),'entries',len(reassembled.splitlines()))
for x in summary:
    print(*(x[k] for k in ('first','policy','wins','n','pct','end_median','failed_median')))
