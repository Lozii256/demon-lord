import unittest
import tempfile
import hashlib
import zipfile
from pathlib import Path
from build import build, HERE

class Package(unittest.TestCase):
    def test_package(self):
        src, = (HERE.parents[1] / 'dist').glob('*.html')
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            broken = root/'incomplete.html'
            broken.write_bytes(src.read_bytes()[:-12])
            output = root/'test.zip'
            with self.assertRaises(ValueError):
                build(broken,output)
            self.assertFalse(output.exists())
            build(src,output)
            first = output.read_bytes()
            with self.assertRaises(FileExistsError):
                build(src,output)
            self.assertEqual(first,output.read_bytes())
            with zipfile.ZipFile(output) as z:
                self.assertEqual(set(z.namelist()),{'game.html','README.txt','Play.cmd'})
                self.assertEqual(z.read('game.html'),src.read_bytes())
                cmd = z.read('Play.cmd').decode('ascii')
                self.assertIn(hashlib.sha256(src.read_bytes()).hexdigest(),cmd)
                self.assertNotIn('\n',cmd.replace('\r\n',''))
                self.assertLess(len(cmd),8191)
                self.assertNotIn('__VERSION__',z.read('README.txt').decode('utf-8-sig'))

if __name__ == '__main__':
    unittest.main()
