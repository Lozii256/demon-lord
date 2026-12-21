"""P13 개발판을 실제로 실행하고 b2d0d9e에 보관된 P13 전투·원정 전체 행과 비교한다."""
import csv
from hashlib import sha256
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from batch2 import HERE, OLD, TASKS, run_tasks

DATA = HERE.parents[2] / 'docs/validation/v0.12.25'
ARCHIVES = DATA / 'split-search'
JOBS = TASKS + OLD + ['new', 'replay', 'trace']


def compare(root, task, name='live'):
    if task not in JOBS:
        raise ValueError(task)
    training = task in OLD + ['replay']
    stage, archive = ('train', 'training.zip') if training else ('holdout', 'validation.zip')
    path = ARCHIVES / archive
    if sha256(path.read_bytes()).hexdigest() != json.loads((ARCHIVES/'sha256.json').read_text())[archive]:
        raise ValueError(f'{archive} checksum mismatch')
    run_tasks(root, stage, name, [task])
    file = task + ('.csv' if task == 'replay' else '.jsonl')
    actual = (root/stage/name/file).read_bytes()
    reference = 'p13' if name == 'live' else name
    with ZipFile(path) as z:
        expected = z.read(f'{stage}/{reference}/{file}')
    if task != 'replay':
        prefix = b'{"name":"' + reference.encode() + b'",'
        if not all(row.startswith(prefix) for row in expected.splitlines()):
            raise ValueError('unexpected reference name')
        expected = expected.replace(prefix, b'{"name":"' + name.encode() + b'",')
    if actual != expected:
        rows = zip(actual.splitlines(), expected.splitlines())
        line = next((i for i, (a, b) in enumerate(rows, 1) if a != b), 'length or line endings')
        raise ValueError(f'{name}/{task} mismatch at {line}')
    count = len(actual.splitlines()) - int(task == 'replay')
    print('MATCH', name, task, count, sha256(actual).hexdigest(), flush=True)
    return actual


def check_control(root):
    # 옛 0.34 대조군은 과거 CSV의 모든 공통 필드도 확인한다.
    data = compare(root, 'check', 'current')
    with (DATA/'priest-review/combat/live.csv').open() as f:
        for i, (line, ref) in enumerate(zip(data.splitlines(), csv.DictReader(f), strict=True), 2):
            row = json.loads(line)
            for k, value in row.items():
                if k != 'name' and str(value) != ref[k]:
                    raise ValueError(f'live.csv row {i} {k}')
    print('MATCH current live.csv 640')


if __name__ == '__main__':
    if len(sys.argv) == 1:
        print(json.dumps({'job': JOBS}, separators=(',', ':')))
    else:
        with TemporaryDirectory() as tmp:
            for task in sys.argv[1:]:
                compare(Path(tmp), task)
                if task == 'check':
                    check_control(Path(tmp))
