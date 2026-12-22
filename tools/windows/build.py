"""Package a self-contained development build. Run with INPUT.html OUTPUT.zip."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent


def build(source, output):
    version = 'v' + json.loads((HERE.parent.parent / 'package.json').read_text('utf8'))['version']
    game = source.read_bytes()
    if not game.lower().startswith(b'<!doctype html>') or version.encode() not in game:
        raise ValueError(f'Expected a standalone {version} game HTML')
    if not game.rstrip().endswith(b"</html>") or b'import "dl/king/ui.mjs"' not in game:
        raise ValueError("Incomplete game build")
    digest = hashlib.sha256(game).hexdigest()
    launcher = (HERE / 'Play.cmd').read_text('ascii').replace('__GAME_HASH__', digest)
    instructions = (HERE / 'README.txt').read_text('utf8').replace('__VERSION__', version)
    files = {
        'Play.cmd': launcher.replace('\n', '\r\n').encode('ascii'),
        'README.txt': instructions.replace('\n', '\r\n').encode('utf-8-sig'),
        'game.html': game,
    }
    with ZipFile(output, 'x') as archive:
        for name, body in files.items():
            info = ZipInfo(name)
            info.create_system = 0
            info.external_attr = 32
            archive.writestr(info, body, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(output) as archive:
        if archive.testzip() or any(archive.read(k) != v for k, v in files.items()):
            raise ValueError('ZIP verification failed')
    print(version, 'game.html', digest)
    print(output.name, output.stat().st_size, hashlib.sha256(output.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    parser.add_argument('zip', type=Path)
    args = parser.parse_args()
    build(args.html, args.zip)
