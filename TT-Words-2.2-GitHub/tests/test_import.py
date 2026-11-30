import unittest,tempfile
from pathlib import Path
from scripts.build_dictionary import normalize,read_vesum,definitions,level
class TestImport(unittest.TestCase):
 def test_words(self):
  self.assertEqual(normalize("м'яч"),'м’яч');self.assertEqual(normalize('кі́т'),'кіт')
  for w in ['Київ','кішкаа','aбв','к-т','а','123','мяьъ']: self.assertIsNone(normalize(w))
 def test_read(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'data/dict';p.mkdir(parents=True);(p/'base.lst').write_text('кіт /n20\nпес /n20\nКиїв /n20\n  коти\n');(p/'invalid.lst').write_text('пес /n20\n');self.assertEqual(read_vesum(Path(d)),{'кіт'})
 def test_wiki(self):
  text='={{-uk-}}=\n===Значення===\n# українське значення\n#: приклад\n={{-be-}}=\n# білоруське значення';self.assertEqual(definitions(text,lambda x:x),['українське значення'])
 def test_levels(self):
  self.assertEqual([level(z) for z in [5,4,3,0]],['easy','medium','hard','expert'])
