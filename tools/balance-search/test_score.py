"""실행 명령 python3 -B tools/balance-search/test_score.py"""
import tempfile
import unittest
from pathlib import Path
import json
import batch
import score

class SearchTest(unittest.TestCase):
    def test_ranges_and_choice(self):
        self.assertEqual([score.distance(n,[60,70]) for n in (59,60,65,70,71)],[1,0,0,0,1])
        rows=[{'name':name,'guard':{'safe':safe},'score':n} for name,safe,n in
              [('current',True,3), ('C',False,0), ('p01',False,4), ('p02',True,7), ('p03',True,9)]]
        self.assertEqual(score.select(rows)['name'],'p02')
        self.assertEqual(score.select(rows[:3])['name'],'p01')
        self.assertFalse(score.select(rows[:3])['guard']['safe'])
        self.assertEqual(len(batch.jobs('holdout','p01')),54)
        with self.assertRaises(ValueError):
            batch.jobs('holdout','current')

    def test_incomplete_and_wrong_seed(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            folder=root/'holdout/current'
            folder.mkdir(parents=True)
            (folder/'holdout.jsonl').write_text('')
            with self.assertRaises(ValueError):
                score.read_guards(root,'holdout','current')
            (folder/'easy-simple.jsonl').write_text(json.dumps({'seed':42001})+'\n')
            with self.assertRaises(ValueError):
                score.campaigns(root,'holdout','current')

    def test_real_guards(self):
        folder=Path(__file__).resolve().parents[2]/'docs/validation/v0.12.25/priest-review/combat'
        import csv
        def read(name):
            with (folder/name).open() as src:
                return {(r['field'],int(r['seed']),int(r['g']),r['phase']):
                       {k:int(r[k]) if k in ('first','total','win') else r[k] for k in
                       ('abs','job','el','mark','rune','first','total','win')} for r in csv.DictReader(src)}
        current=read('live.csv')
        alternative=read('C.csv')
        self.assertFalse(score.risks(current,current)['safe'])
        risk=score.risks(current,alternative)
        self.assertEqual(risk['plague'],[600522,414264])
        self.assertEqual(len(risk['flipped']),5)
        self.assertEqual(risk['drops']['solo-post2'],4)
        self.assertEqual(risk['drops']['packed-post2'],6)

if __name__=='__main__':
    unittest.main()
