import json
import unittest
from assets.mathcore import solve_input

A=[['1','2','3'],['4','5','6']]
B=[['1','0'],['0','1'],['1','1']]
def run(op,a=A,b=B,**kw):
    req=dict(mode='matrix',op=op,A=a,B=b,i=1,j=2,scalar='2')
    req.update(kw)
    return json.loads(solve_input(json.dumps(req)))

class Matrices(unittest.TestCase):
    def test_products(self):
        self.assertEqual(run('mul')['reuse'],[['4','5'],['10','11']])
        self.assertEqual(run('reverse')['shape'],[3,3])
        self.assertEqual(run('trans')['reuse'],[['1','4'],['2','5'],['3','6']])
        self.assertEqual(run('add',b=A)['reuse'],run('scale')['reuse'])
        self.assertEqual(run('sub',b=A)['reuse'],[['0']*3]*2)
        self.assertEqual(run('had',b=A)['reuse'],run('squareEach')['reuse'])
        self.assertEqual(run('kron')['shape'],[6,6])
    def test_errors(self):
        self.assertEqual(run('add')['error'],'same')
        self.assertEqual(run('mul',b=A)['error'],'productError')
        self.assertEqual(run('inv')['error'],'square')
        self.assertEqual(run('inv',[['1','2'],['2','4']])['error'],'singularError')
        self.assertEqual(run('divide',scalar='0')['error'],'zeroError')
        self.assertEqual(run('det',[['']])['cell'],'A [1, 1]')
        self.assertEqual(run('solveAX',[['0']],[['1']])['error'],'inconsistent')
    def test_transform(self):
        self.assertEqual(run('rowSwap')['reuse'],A[::-1])
        self.assertEqual(run('colSwap')['reuse'][0],['2','1','3'])
        self.assertEqual(run('rowAdd',scalar='-1')['reuse'][0],['-3']*3)
        self.assertEqual(run('colAdd',j=3)['reuse'][0],['7','2','3'])
        self.assertEqual(run('rowScale')['reuse'][0],['2','4','6'])
        self.assertEqual(run('colScale')['reuse'][0],['2','2','3'])
    def test_solve(self):
        self.assertEqual(run('solveAX',[['2','1'],['1','2']],[['4'],['5']])['reuse'],[['1'],['2']])
        self.assertEqual(run('least',[['1'],['1']],[['1'],['3']])['reuse'],[['2']])
        self.assertEqual(run('rank')['result'],'2')
        self.assertEqual(run('nullity')['result'],'1')
        self.assertEqual(run('null')['shape'],[3,1])
    def test_exact(self):
        I=[[str(int(i==j)) for j in range(12)] for i in range(12)]
        self.assertEqual(run('inv',I)['reuse'],I)
        self.assertEqual(run('mul',I,I)['reuse'],I)
        self.assertEqual(run('minor',[['1','2'],['3','4']])['result'],'3')
        self.assertEqual(run('det',[[r'\sin(30)']],unit='deg')['result'],r'\frac{1}{2}')
        self.assertEqual(run('power',[['2']],scalar='-1')['reuse'],[[r'\frac{1}{2}']])

if __name__=='__main__': unittest.main()
