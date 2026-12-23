import json, unittest
from assets.mathcore import solve_input

def solve(text,mode='solve',domain='real'):
    return json.loads(solve_input(json.dumps(dict(text=text,mode=mode,domain=domain))))

class Inequalities(unittest.TestCase):
    def test_mobile(self):
        for mode in ['solve','system']:
            for text in [r'x^2+5\le9;x\le1','x^2+5≤9;x≤1','x^2+5<=9;x<=1']:
                self.assertEqual(solve(text,mode)['result'],r'x\in \left[-2, 1\right]')
    def test_edges(self):
        self.assertEqual(solve('-2<x<=1')['result'],r'x\in \left(-2, 1\right]')
        self.assertEqual(solve('x<=1;x>1')['result'],r'\emptyset')
        self.assertEqual(solve('x^2=4;x<0')['result'],r'x\in \left\{-2\right\}')
        self.assertEqual(solve('x>=1;x<=1')['result'],r'x\in \left\{1\right\}')
        self.assertIn(r'\cup',solve('(x^2-1)/(x-1)>0;x<2')['result'])
    def test_multiple(self):
        self.assertEqual(solve('x+y>3;x+y<1')['result'],r'\emptyset')
        self.assertIn('(0, 5',solve('x>0;y>0;x+y<=5')['result'])
        self.assertEqual(solve('x>0',domain='complex')['error'],'realOnly')
        self.assertEqual(solve('x*y>1;x>0')['error'],'ineqUnsupported')
