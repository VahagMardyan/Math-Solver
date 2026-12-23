import json, math, unittest
from assets.mathcore import parse, plain, sample, solve_input, x,y,z,s,functions

def button(f):
    return r'\operatorname{\mathrm{'+f+'}}'

class Tests(unittest.TestCase):
    def test_function_keys(self):
        for name,func in functions.items():
            with self.subTest(key=name):
                text=button(name)+'(x)' if name!='sqrt' else r'\sqrt{x}'
                self.assertEqual(parse(plain(text)),func(x))
                values=json.loads(sample(text,0.25,0.75,2))
                self.assertAlmostEqual(values[1],float(func(s.Rational(1,2))))
    def test_multiplication(self):
        for expr,want in [('2exp(x)',2*s.exp(x)),('xexp(x)',x*s.exp(x)),('e^x',s.exp(x)),('xyz',x*y*z),('2e',2*s.E),('exp(sin(x))',s.exp(s.sin(x))),('sin(x)cos(x)',s.sin(x)*s.cos(x)),('2(x+1)',2*(x+1)),('pi x',s.pi*x),('xlog(x)',x*s.log(x)),('ex',s.E*x),('exp(-x^2)',s.exp(-x**2))]:
            with self.subTest(expr=expr):
                self.assertEqual(parse(plain(expr)),want)
    def test_modes(self):
        expr=button('exp')+'(x)'
        for mode,text,kwargs in [
            ('calc',expr,{}),('solve',expr+'=1',{}),('system',expr+'=y;x=0',{}),
            ('factor',expr+'-1',{}),('expand','('+expr+'+1)^2',{}),
            ('trig',expr,{}),('diff',expr,dict(variable='x',order='4')),
            ('integral',expr,dict(limits=[['x','0','1']])),('limit',expr,dict(param='0')),
            ('ode',"y'="+expr,{}),('graph',expr,{})]+[(m,'',dict(matrix=[[expr,'0'],['0','1']])) for m in ('det','inv','rref')]:
            with self.subTest(mode=mode):
                out=json.loads(solve_input(json.dumps(dict(mode=mode,text=text,**kwargs))))
                self.assertIn('result',out)
    def test_angles(self):
        cases={'sin(30)':s.Rational(1,2),'cos(60)':s.Rational(1,2),'tan(45)':1,'cot(45)':1,
               'asin(1/2)':30,'acos(0)':90,'atan(1)':45,'sin(asin(1/2))':s.Rational(1,2)}
        for text,want in cases.items():
            self.assertEqual(parse(text,unit='deg'),want)
        self.assertEqual(parse('sin(pi/2)'),1)
        self.assertEqual(parse('sin(x)',unit='deg').diff(x).subs(x,0),s.pi/180)
        for unit,want in [('deg',1),('rad',math.sin(90)),('deg',1)]:
            self.assertAlmostEqual(json.loads(sample('sin(x)',89,91,2,unit))[1],want)
        for mode,args,want in [
            ('integral',dict(limits=[['x','0','180']]),360/s.pi),
            ('limit',dict(param='0'),s.pi/180),
            ('det',dict(matrix=[['cos(60)']]),s.Rational(1,2))]:
            text='sin(x)/x' if mode=='limit' else 'sin(x)'
            out=json.loads(solve_input(json.dumps(dict(unit='deg',mode=mode,text=text,**args))))
            self.assertEqual(out['result'],s.latex(want))

if __name__=='__main__': unittest.main()
