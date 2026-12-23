import unittest,json
from assets.mathcore import solve_input,alphabet,letters,parse,plain,s

def solve(text,mode='system',**kw):
    return json.loads(solve_input(json.dumps(dict(text=text,mode=mode,**kw))))

class Extended(unittest.TestCase):
    def test_letters(self):
        self.assertEqual(len(alphabet),100)
        for c in alphabet:
            key=r'\mathit{'+c+'}' if c in 'eiπ' else c
            self.assertEqual(parse(plain(key+'+1')),letters[c]+1)
        self.assertEqual(parse(plain(r'\mathit{\pi}')),letters['π'])
        self.assertEqual(parse(plain('alpha+beta')),letters['α']+letters['β'])
        self.assertEqual(parse(plain('e+i+pi')),s.E+s.I+s.pi)
    def test_many(self):
        self.assertIn('3',solve('x+y+z=6;xy=2;z=3')['result'])
        self.assertIn('4',solve('A+B=3;A-B=-1;α+β=7;α-β=-1')['result'])
        self.assertIn('b',solve('a*x+b=0',variables='x')['result'])
        self.assertIn('parametric',str(solve('x+y=1')))
        self.assertEqual(solve('x+y=1;x+y=2')['result'],r'\emptyset')
    def test_numeric(self):
        self.assertIn('0.739085',solve('cos(x)=x')['result'])
        self.assertIn('0.739085',solve('cos(x)=y;x=y')['result'])
        self.assertIn('-1.0',solve('x^2+y^2=5;x-y=1',method='numeric',seed='-1,-2')['result'])
        self.assertEqual(solve('x+y=3',method='numeric')['error'],'needNumbers')
        self.assertEqual(solve('x^2+1=0',method='numeric')['error'],'noConvergence')
    def test_complex(self):
        self.assertIn('i',solve('x^2+1=0',domain='complex')['result'])
        self.assertEqual(solve('x^2+1=0')['result'],r'\emptyset')
        self.assertEqual(solve('3+4i','complex',operation='mod')['result'],'5')
        self.assertEqual(solve('1+i','complex',operation='phase',unit='deg')['result'],'45')
        self.assertIn('i',solve('1','complex',operation='roots',degree=4)['result'])
        self.assertEqual(solve('conj(1+i)*(1+i)','calc')['result'],'2')

if __name__=='__main__':unittest.main()
