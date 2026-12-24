import { operationExamples } from './operations.js'
import { criterionExamples } from '../Series/criteria.js'
import { digitalExamples } from './digital.js'
import { studyExamples } from '../Graph/rules.js'

// Complete inputs supplement function examples from the parser reference.
const L = String.raw
export const examples = [
  ...operationExamples,
  ...criterionExamples,
  ...digitalExamples,
  ...studyExamples,
  ['random()', 'fn.random', null, null, [L`\operatorname{random}()\sim\mathcal{U}([0,1])`]],
  ['comb(n,k); n=5, k=3', 'guide.substitution', 'calc', null, ['\\binom{5}{3}=\\frac{5!}{3!2!}=10']],
  ['x^2; x=4', 'guide.substitution', 'calc', null, [L`f(x)=x^2,\quad f(4)=4^2=16`]],
  ['x*y+z; x=2; y=3; z=4', 'guide.substitution', 'calc', null, [L`xy+z=2\cdot3+4=10`]],
  ['sin²(x)', 'guide.sineSquared', null, null, [L`\sin^2 x=\frac{1-\cos(2x)}{2}`]],
  ['6!', 'guide.factorial', null, null, [L`n!=\prod_{k=1}^n k`]],
  ['!6', 'guide.subfactorial', null, null, [L`!n=n!\sum_{j=0}^n\frac{(-1)^j}{j!}`]],
  ['9!!', 'guide.doubleFactorial', null, null, [L`n!!=n(n-2)(n-4)\cdots`]],
  ['ln(x)', 'guide.naturalLogarithm', null, null, [L`\ln x=\int_1^x\frac{dt}{t},\quad x>0`]],
  ['(x+1)^(1/3)', 'guide.fractionalPower', null, null, [L`a^{1/n}=\sqrt[n]{a},\quad a>0`]],
  ['(a+b)/(c-d)', 'guide.fraction', null, null, [L`\frac{a+b}{c-d},\quad c\ne d`]],
  ['letterE', 'guide.variableENotEulerSConstant'],
  ['letterI', 'guide.variableI'],
  ['letterPi', 'guide.variable'],
  ['pi', 'guide.constant', null, null, [L`\pi=4\arctan(1)`]],
  ['e', 'guide.eulerSNumber', null, null, [L`e=\sum_{k=0}^\infty\frac1{k!}`]],
  ['i', 'guide.imaginaryUnit', null, null, ['i^2=-1']],
  ['inf', 'guide.infinityForLimits'],
  ['alpha+beta', 'guide.greekLetters'],
  ['x^2+5<=9;x<=1', 'guide.systemOfInequalities', 'system', null, [L`[-2,2]\cap(-\infty,1]=[-2,1]`]],
  ['-2<x<=1', 'guide.chainedInequality', 'solve', null, [L`x\in(-2,1]`]],
  ['x^2-5x+6=0', 'guide.equation', 'solve', null, [L`x_{1,2}=\frac{-b\pm\sqrt{b^2-4ac}}{2a}`]],
  ['x^2<=9', 'guide.inequality', 'solve', null, [L`x^2\le9\iff |x|\le3`]],
  ['x+y+z=6;x*y=2;z=3', 'guide.systemSeparateEquationsWith', 'system', null, [L`x+y=3,\quad xy=2`]],
  ['cos(x)=x', 'guide.numericalFallback', 'solve', null, [L`\cos x-x=0`]],
  ['(3+4i)/(1-i)', 'guide.complexArithmetic', 'complex', null, [L`\frac zw=\frac{z\bar w}{|w|^2},\quad w\ne0`]],
  ['x^3-1', 'guide.factor', 'factor', null, [L`a^3-b^3=(a-b)(a^2+ab+b^2)`]],
  ['(x+y)^3', 'guide.expand', 'expand', null, [L`(x+y)^n=\sum_{k=0}^n\binom nk x^{n-k}y^k`]],
  ['sin(x)^2+cos(x)^2', 'guide.trigSimplification', 'trig', null, [L`\sin^2 x+\cos^2 x=1`]],
  ['x^6+sin(x)', 'guide.derivativeChooseOrderAbove', 'diff', null, [L`f'(x)=\lim_{h\to0}\frac{f(x+h)-f(x)}h`]],
  ['x+y', 'guide.integralChooseBoundsBelow', 'integral', null, [L`\int_a^bf(x)\,dx=F(b)-F(a),\quad F'=f`]],
  ['sin(x)/x', 'guide.limitX0', 'limit', null, [L`\lim_{x\to0}\frac{\sin x}x=1`]],
  ["y''+y=0", 'guide.differentialEquation', 'ode', null, [L`y=C_1\cos x+C_2\sin x`]],
  ['x*sin(x)', 'guide.interactiveGraph', 'graph', null, [L`y=x\sin x`]],
  ['sin(x); cos(x); x/2', 'guide.interactiveGraph', 'graph', null,
    [L`y_1=\sin x,\quad y_2=\cos x,\quad y_3=x/2`]]
]
