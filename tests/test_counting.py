import unittest
from assets.mathcore import parse, plain, s

class CountingTests(unittest.TestCase):
    def test_expression(self):
        for expression, expected in [('0!',1),('!0',1),('!5',44),('9!!',945),('10!!!',280),('multifact(10,3)',280),('perm(8,3)',336),('comb(8,3)',56),('(4+2)!/(2!*4!)',15),('comb(8,3)+5!',176),('mean(1,2,3)',2),('median(1,5,4,2)',3),('variance(1,2,3)',s.Rational(2,3)),('samplevar(1,2,3)',1),('samplesd(2,4,6)',2),('stdev(1,3)',1)]:
            with self.subTest(expression=expression):
                self.assertEqual(parse(plain(expression)),expected)
    def test_bad_input(self):
        for expression in ['(-1)!','multifact(10,0)','2.2!','samplesd(1)']:
            with self.assertRaises(ValueError):parse(plain(expression))

if __name__=='__main__':unittest.main()
