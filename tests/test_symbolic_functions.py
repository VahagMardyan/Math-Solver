"""Symbolic and numeric contracts shared by the expression-based operations."""
import math
import unittest
from unittest.mock import patch

import sympy as s

from assets.Engine.application import application, default_operations
from assets.Engine.engine import MathEngine
from assets.Engine.results import FinalExpression
from assets.Graph.graph import GraphSampler
from assets.Parser import FunctionSpec, MathParser


class SymbolicFunctionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.parser = application.engine.parser
        cls.x, cls.y, cls.n, cls.k = (cls.parser.symbols.letters[c] for c in 'xynk')

    def solve(self, mode, text, **options):
        return application.engine.solve(dict(mode=mode, text=text, **options))

    def test_every_registered_name_accepts_symbols(self):
        for spec in self.parser.registry.specs:
            maximum = spec.max_args if spec.max_args is not None else max(3, spec.min_args)
            for size in {spec.min_args, maximum}:
                args = ','.join('xyz'[i % 3] for i in range(size))
                for name in (spec.name, *spec.aliases):
                    with self.subTest(name=name, size=size):
                        value = self.parser.parse(f'{name}({args})')
                        self.assertIsInstance(value, s.Expr)
                        if name != spec.name:
                            self.assertEqual(value, self.parser.parse(f'{spec.name}({args})'))
                        self.assertTrue(s.latex(value))

    def test_round_to_nearest_with_ties_away_from_zero(self):
        parse = self.parser.parse
        symbolic = parse('round(x)')
        for source, expected in [('0', 0), ('-7', -7), ('1/2', 1), ('-1/2', -1),
                                 ('2.49', 2), ('2.5', 3), ('-2.5', -3), ('-2.51', -3),
                                 ('pi', 3), ('-sqrt(7)', -3), ('1/2-1/10^30', 0)]:
            with self.subTest(source=source):
                self.assertEqual(parse(f'round({source})'), expected)
                self.assertEqual(symbolic.subs(self.x, parse(source)), expected)
        self.assertEqual(self.solve('calc', 'round(x); x=-5/2')['plain'], '-3')
        self.assertEqual(application.graphs.points_for('round(x)', -1.5, 1.5, 6),
                         [-2, -1, -1, 0, 1, 1, 2])

    def test_uniform_real_draws_and_bindings(self):
        parse = self.parser.parse
        with patch('assets.Statistics.functions.randint', side_effect=lambda lo, hi: lo):
            self.assertEqual(parse('random()'), 0)
            self.assertEqual(parse('random(-3/2,5)'), -s.Rational(3, 2))
        with patch('assets.Statistics.functions.randint', side_effect=lambda lo, hi: hi):
            self.assertEqual(parse(r'\operatorname{random}()'), 1)
            self.assertEqual(parse('random(-3/2,pi)'), s.pi)
        with patch('assets.Statistics.functions.randint', side_effect=lambda lo, hi: hi // 2):
            self.assertEqual(float(parse('random(1,6)')), 3.5)
            self.assertEqual(parse('random(x,x+1)'), self.x + s.S.Half)
            sample = parse('random(x,y)')
            self.assertEqual(sample.subs({self.x: -2, self.y: 4}), 1)
            self.assertEqual(sample.subs({self.x: 4, self.y: -2}), s.nan)
            result = self.solve('calc', 'round(random(a,b)); a=-4, b=-1')
            self.assertEqual(result['plain'], '-3')
            self.assertEqual(result['functions'], [{'name': 'random'}, {'name': 'round'}])
        with patch('assets.Statistics.functions.randint', side_effect=[0, 10**15]):
            self.assertEqual(parse('random()-random()'), -1)
        self.assertEqual(parse('random(x,x)'), self.x)
        self.assertEqual(parse('random(-7,-7)'), -7)
        self.assertTrue(0 <= parse('random()') <= 1)

    def test_graph_reuses_draws_until_the_next_calculation(self):
        text = 'x+random()'
        with patch('assets.Statistics.functions.randint', side_effect=[0, 10**15]):
            self.assertEqual(self.solve('graph', text)['plain'], 'x')
            self.assertEqual(application.graphs.points_for(text, 0, 2, 2), [0, 1, 2])
            self.assertEqual(application.graphs.points_for(text, -1, 1, 2), [-1, 0, 1])
            adjusted = self.solve('graph', text, xMin='-pi', xMax='pi/2', keepCurves=True)
            self.assertTrue(adjusted['reused'])
            self.assertEqual(adjusted['bounds'], [-math.pi, math.pi/2])
            self.assertEqual(adjusted['plain'], 'x')
            self.assertEqual(self.solve('graph', text)['plain'], 'x + 1')
            self.assertEqual(application.graphs.points_for(text, 0, 2, 2), [1, 2, 3])

    def test_random_and_round_invalid_inputs(self):
        for text in ('random(1)', 'random(x)', 'random(1,2,3)', 'random(4,1)',
                     'random(x+1,x)', 'random(i,1)', 'random(0,oo)', 'random(-oo,x)',
                     'round()', 'round(x,2)', 'round(i)', 'round(oo)'):
            with self.subTest(text=text), self.assertRaises(ValueError):
                self.parser.parse(text)

    def test_simplified_answers_match_display_and_clipboard(self):
        result = self.solve('diff', '(1+x**2)exp(-x**2)', variable='x', order=1)
        self.assertEqual(result['plain'], '-2*x^3*exp(-x^2)')
        self.assertEqual(result['result'], s.latex(-2*self.x**3*s.exp(-self.x**2)))
        identity = 'sin(x)^2+cos(x)^2'
        self.assertEqual(self.solve('integral', identity, limits=[['x', '', '']])['plain'], 'x+C')
        self.assertEqual(self.solve('calc', 'a*x+b*x+1')['plain'], 'x*(a + b) + 1')
        matrix = self.solve('matrix', '', op='add', A=[['sin(x)^2']], B=[['cos(x)^2']])
        self.assertEqual(matrix['plain'], '1')
        self.assertEqual(matrix['reuse'], [['1']])
        self.assertEqual(self.solve('expand', '(x+1)^2')['plain'], 'x^2 + 2*x + 1')
        self.assertEqual(self.solve('factor', 'x^2-1')['plain'], '(x - 1)*(x + 1)')

    def test_simplification_across_operations_and_function_arguments(self):
        r = '(x^2-2*x*(x+1)+(x+1)^2)'
        t = '(sin(y)^2+cos(y)^2)'
        for mode, source, options, plain in [
            ('calc', f'exp({r})', {}, 'E'),
            ('calc', f'sqrt({r}/(x^2+1))', {}, '1/sqrt(x^2 + 1)'),
            ('trig', r, {}, '1'),
            ('integral', r, dict(limits=[['y', '', '']]), 'y'),
            ('limit', t, dict(param='0'), '1'),
            ('solve', f'z={r}', dict(variables='z'), '{1}'),
            ('complex', f'{r}+i*{r}', dict(operation='rect'), '1 + i'),
            ('matrix', '', dict(op='trans', A=[[r, t]]), '1\n1'),
            ('summation', r+'*n', dict(lower='1', upper='2'), '3'),
            ('product', r+'*n', dict(lower='1', upper='2'), '2'),
            ('taylor', t+'*x', dict(order=3, center='0'), 'x'),
            ('maclaurin', t+'*x', dict(order=3), 'x'),
            ('laurent', t+'/x', dict(order=2), '1/x'),
            ('factor', t+'*(x^2-1)', {}, '(x - 1)*(x + 1)'),
            ('expand', t+'*(x+1)^2', {}, 'x^2 + 2*x + 1'),
            ('completeSquare', f'x^2+2*{t}*x+1', {}, '(x + 1)^2'),
            ('polyDivide', t+'*(x^2-1)', dict(divisor='x-1'), 'Q = x + 1, R = 0'),
            ('partialFractions', t+'/(x^2-1)', {}, '-1/(2*(x + 1)) + 1/(2*(x - 1))'),
        ]:
            with self.subTest(mode=mode, source=source):
                self.assertEqual(self.solve(mode, source, **options)['plain'], plain)

    def test_structured_answers_keep_conditions_and_unevaluated_operations(self):
        x, y, n = self.x, self.y, self.n
        one = s.sin(y)**2 + s.cos(y)**2
        pending = s.Integral(s.cos(x**x), x)
        self.assertEqual(FinalExpression.simplify(one + pending), 1 + pending)
        self.assertEqual(FinalExpression.simplify(s.Interval.Lopen(0, one)), s.Interval.Lopen(0, 1))
        case = s.Piecewise((one, x > 0), (0, True))
        self.assertEqual(FinalExpression.simplify(case), s.Piecewise((1, x > 0), (0, True)))
        periodic = s.ImageSet(s.Lambda(n, 2*s.pi*n + one), s.S.Integers)
        solutions = s.Union(periodic, s.FiniteSet(0), evaluate=False)
        with patch.object(s.Union, '__iter__', side_effect=AssertionError('infinite set')):
            answer = FinalExpression.simplify(solutions)
        self.assertTrue(answer.has(2*s.pi*n + 1))

    def test_rational_derivatives_reduce_nested_numerator_terms(self):
        x, y = self.x, self.y
        for source, expected in (
            ('x**4/(1+x)**3', 12*x**2/(x+1)**5),
            (r'\frac{x^4}{(1+x)^3}', 12*x**2/(x+1)**5),
            ('(x+1)^4/(x+3)^3', 48*(x+1)**2/(x+3)**5),
            ('x^4/(x+y)^3', 12*x**2*y**2/(x+y)**5),
            ('x^33/(x+1)^32', 1056*x**31/(x+1)**34),
        ):
            with self.subTest(source=source):
                answer = self.solve('diff', source, variable='x', order=2)
                self.assertEqual(answer['result'], s.latex(expected))
                self.assertEqual(answer['plain'], str(expected).replace('**', '^'))
        result = self.solve('diff', 'x**4/(1+x)**3', variable='x', order=2)
        self.assertEqual(result['notes'], [['step', s.latex(x**3*(x+4)/(x+1)**4), '1 (x)']])
        expr = '12*x^2*(x^2-2*x*(x+1)+(x+1)^2)/(x+1)^5'
        self.assertEqual(self.solve('calc', expr)['plain'], '12*x^2/(x + 1)^5')

    def test_graph_bounds_and_simplified_labels_preserve_gaps(self):
        text = 'sin(x)^2+cos(x)^2;(x^2-1)/(x-1)'
        data = self.solve('graph', text)
        self.assertIsNone(data['bounds'])
        self.assertEqual(data['curves'], ['1', 'x + 1'])
        self.assertEqual(data['plain'], '1; x + 1')
        self.assertEqual(application.graphs.points_for(text, 0, 2, 2)[1], [1, None, 3])
        for lo, hi in [('', '1'), ('2', ''), ('2', '2'), ('3', '2'), ('oo', '1'),
                       ('0', '-oo'), ('-inf', '-inf'), ('∞', '∞'), ('+∞', '−∞'),
                       ('x', '4'), ('i', '1'), ('0', '1/0'), ('1', '1+10^(-16)')]:
            with self.subTest(lo=lo, hi=hi):
                bad = self.solve('graph', text, xMin=lo, xMax=hi, keepCurves=True)
                self.assertEqual(bad, {'error': 'graphRangeError'})
        adjusted = self.solve('graph', text, xMin=r'-\pi', xMax=r'\frac{1}{2}', keepCurves=True)
        self.assertTrue(adjusted['reused'])
        self.assertEqual(adjusted['bounds'], [-math.pi, 0.5])
        other = self.solve('graph', 'sin(x)', unit='deg', xMin='sin(30)', xMax='90', keepCurves=True)
        self.assertFalse(other['reused'])
        self.assertEqual(other['bounds'], [0.5, 90])
        self.assertEqual(other['axes'], [60, 1])

    def test_infinite_bounds_have_finite_json_and_keep_curves(self):
        import json
        for lo, hi, expected in [
            ('-oo', '+oo', [None, None]), ('-inf', 'inf', [None, None]),
            ('-Infinity', 'pi', [None, math.pi]), ('-2', '+∞', [-2, None]),
            ('−∞', '1/2', [None, 0.5]), ('0', 'oo', [0, None]),
            (r'-\infty', r'+\infty', [None, None]),
        ]:
            with self.subTest(lo=lo, hi=hi):
                response = self.solve('graph', 'x;2x', xMin=lo, xMax=hi, keepCurves=True)
                self.assertEqual(response['bounds'], expected)
                json.dumps(response, allow_nan=False)
                self.assertEqual(application.graphs.points_for('x;2x', 0, 2, 2), [[0, 1, 2], [0, 2, 4]])

    def test_graphs_share_a_grid_but_keep_separate_gaps_and_draws(self):
        text = 'x;1/x;sqrt(x);2;abs(x);y=x^2;min(x,0)'
        result = self.solve('graph', text)
        self.assertEqual(len(result['curves']), 7)
        self.assertEqual(len(result['plain'].split(';')), 7)
        self.assertEqual(application.graphs.points_for(text, -1, 1, 2), [
            [-1, 0, 1], [-1, None, 1], [None, 0, 1], [2, 2, 2], [1, 0, 1], [1, 0, 1], [-1, 0, 0]])
        self.assertEqual(self.solve('graph', r'x;\sin(x);\arctan(x)', unit='deg')['axes'], [60, 30])
        for text in ('x;;x', 'x;', 'y=;x', 'x;z', 'x;x;x;x;x;x;x;x'):
            self.assertEqual(self.solve('graph', text)['error'], 'graphInputError')
        with patch('assets.Statistics.functions.randint', side_effect=[0, 10**15]):
            source = 'x+random();x+random()'
            self.solve('graph', source)
            self.assertEqual(application.graphs.points_for(source, 0, 1, 1), [[0, 1], [1, 2]])
            self.assertEqual(application.graphs.points_for(source, -1, 0, 1), [[-1, 0], [0, 1]])

    def test_factorial_forms_and_partial_bindings(self):
        p, x, n, k = self.parser.parse, self.x, self.n, self.k
        for text in ('x!', 'fact(x)', 'factorial(x)', 'multifact(x,1)', r'\operatorname{fact}(x)'):
            self.assertEqual(p(text), s.factorial(x))
        self.assertEqual(p('!x'), s.subfactorial(x))
        self.assertEqual(p('!(n+1)'), s.subfactorial(n+1))
        self.assertEqual(p('n!!'), s.factorial2(n))
        self.assertEqual(p('n!!!').subs(n, 10), 280)
        self.assertEqual(p('multifact(n,k)').subs(n, 10).subs(k, 3), 280)
        self.assertEqual(p('multifact(n,k)').subs(k, 1), s.factorial(n))
        self.assertEqual(p('multifact(n,k)').subs(k, 2), s.factorial2(n))
        self.assertEqual(p('comb(n,k)'), s.binomial(n, k))
        self.assertEqual(p('perm(n,k)'), s.FallingFactorial(n, k))
        self.assertEqual(p('perm(n,2)'), n*(n-1))
        self.assertEqual(self.solve('calc', 'comb(n,k); k=3')['plain'], 'binomial(n, 3)')
        self.assertEqual(self.solve('calc', 'n!/(k!*(n-k)!); n=5, k=3')['plain'], '10')
        for text in ('comb(n,k)', 'perm(n,k)', 'n!!!'):
            self.assertEqual(p(self.solve('calc', text)['plain']), p(text))

    def test_summaries_with_unsorted_symbols(self):
        p, x, y = self.parser.parse, self.x, self.y
        self.assertEqual(p('count(x,x,1)'), 3)
        self.assertEqual(p('count()'), 0)
        self.assertEqual(p('avg(x,2,y)'), (x+y+2)/3)
        self.assertEqual(p('median(x,y)'), (x+y)/2)
        self.assertEqual(p('median(x,1,3)').subs(x, 100), 3)
        median = p('median(x,y,5,9)')
        self.assertEqual(median.subs({x: 7, y: 1}), 6)
        self.assertEqual(median.subs({x: 10, y: 11}), s.Rational(19, 2))
        for name, expected in [('variance', 1), ('stdev', 1),
                               ('samplevar', 2), ('samplesd', s.sqrt(2))]:
            value = p(f'{name}(x,y)')
            self.assertEqual(value.free_symbols, {x, y})
            self.assertEqual(value.subs({x: 1, y: 3}), expected)

    def test_numeric_checks_still_apply_to_known_arguments(self):
        for expr in ('(-1)!', '2.5!', '1001!', 'comb(n,-2)', 'perm(1/2,k)',
                     'multifact(n,0)', 'multifact(1001,k)', 'count(x,oo)', 'mean(x,i)',
                     'median()', 'samplevar(x)', 'root(x,0)', 'fact(x,y)'):
            with self.subTest(expr=expr), self.assertRaises(ValueError):
                self.parser.parse(expr)
        with self.assertRaises(ValueError):
            self.solve('calc', 'factorial(n); n=1001')

    def test_same_parser_across_operations(self):
        expr = 'x!/(2(x-2)!)'
        self.assertEqual(self.solve('calc', expr)['plain'], 'x*(x - 1)/2')
        for text in (expr, 'factorial(x)/(2*fact(x-2))', r'\frac{x!}{2(x-2)!}'):
            self.assertEqual(self.solve('limit', text, param='oo')['plain'], 'oo')
        self.assertEqual(self.solve('limit', expr, param='5')['plain'], '10')
        self.assertEqual(self.solve('diff', expr, variable='x', order=1)['plain'], 'x - 1/2')
        self.assertEqual(self.solve('integral', expr, limits=[['x','2','4']])['plain'], '19/3')
        self.assertEqual(self.solve('limit', 'comb(x,2)', param='oo')['plain'], 'oo')
        self.assertEqual(self.solve('limit', 'median(x,1,3)', param='oo')['plain'], '3')
        self.assertEqual(self.solve('limit', 'max(x,4)', param='-oo')['plain'], '4')
        self.assertEqual(self.solve('limit', 'min(x,4)', param='oo')['plain'], '4')
        self.assertIn(['partial'], self.solve('limit', 'multifact(x,3)', param='oo')['notes'])
        self.assertEqual(self.solve('diff', 'avg(x,4)', variable='x', order=1)['plain'], '1/2')
        self.assertEqual(self.solve('integral', 'mean(x,2)', limits=[['x','0','2']])['plain'], '3')
        self.assertEqual(self.solve('matrix', '', op='det', A=[['x!', '0'], ['1', '1']])['plain'],
                         'factorial(x)')
        self.assertIn('5', self.solve('solve', 'avg(x,3)=4')['plain'])
        self.assertEqual(self.solve('summation', 'comb(n,2)', lower='2', upper='4')['plain'], '10')
        self.assertEqual(self.solve('summation', 'n!', lower='0', upper='3')['plain'], '10')
        self.assertEqual(self.solve('product', 'perm(n,1)', lower='1', upper='4')['plain'], '24')
        expansion = self.solve('maclaurin', 'comb(x,2)', order=2)
        self.assertEqual(s.expand(self.parser.parse(expansion['plain']) - self.x*(self.x-1)/2), 0)
        self.assertEqual(application.graphs.points_for('x!', 0, 4, 4), [1, 1, 2, 6, 24])
        self.assertEqual(application.graphs.points_for('comb(x,2)', 0, 4, 4), [0, 0, 1, 3, 6])

    def test_symbolic_support_for_extensions_without_a_mode_adapter(self):
        registry = self.parser.registry.extend(
            FunctionSpec('numericHypot', math.hypot, ('hyp',), 2, 2),
            FunctionSpec('square', lambda a: a*a),
        )
        parser = MathParser(registry)
        engine = MathEngine(default_operations(), parser)
        x, y = self.x, self.y
        self.assertEqual(parser.parse('square(x)'), x**2)
        pending = parser.parse('hyp(x,y)')
        self.assertEqual(pending, parser.parse('numericHypot(x,y)'))
        self.assertEqual(pending.free_symbols, {x, y})
        self.assertEqual(float(pending.subs({x:3, y:4})), 5)
        self.assertEqual(float(parser.parse('square(hyp(x,4))').subs(x, 3)), 25)
        self.assertIn('numericHypot', engine.solve(dict(mode='calc', text='hyp(x,4)'))['plain'])
        self.assertEqual(GraphSampler(parser).points_for('hyp(x,4)', 0, 3, 1), [4, 5])
        derivative = engine.solve(dict(mode='diff', text='hyp(x,4)', order=1, variable='x'))
        self.assertIn(['partial'], derivative['notes'])
        self.assertIn('numericHypot', derivative['plain'])
        self.assertEqual(engine.solve(dict(mode='matrix', op='det', text='', A=[['hyp(x,y)']]))['plain'],
                         'numericHypot(x, y)')
        self.assertNotIn('hyp', self.parser.registry)
        with self.assertRaises(ValueError):
            parser.parse('hyp(x)')
        with self.assertRaises(ValueError):
            parser.parse(r'\operatorname{unknown}(x)')
