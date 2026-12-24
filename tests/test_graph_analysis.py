"""Functional checks against exact values, independent of the current graph window."""
import math
import unittest

import sympy as s

from assets.Engine.application import SolverApplication


class GraphAnalysisTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = SolverApplication.build()

    def graph(self, text, **options):
        return self.app.engine.solve(dict(mode='graph', text=text, **options))

    @staticmethod
    def points(study, key):
        return sorted((m['x'], m['y']) for m in study['markers'] if m['kind'] == key)

    def test_cubic_and_offscreen_extrema(self):
        source = 'x^3-3*x'
        study = self.graph(source, xMin='10', xMax='20')['analysis'][0]
        self.assertEqual(study['parity'], 'odd')
        self.assertEqual(study['periodicity'], 'aperiodic')
        self.assertEqual(study['domain'], s.latex(s.S.Reals))
        self.assertEqual(study['range'], s.latex(s.Interval(-s.oo, s.oo)))
        self.assertEqual(self.points(study, 'zeros'), [(-math.sqrt(3), 0), (0, 0), (math.sqrt(3), 0)])
        self.assertEqual(self.points(study, 'maxima'), [(-1, 2)])
        self.assertEqual(self.points(study, 'minima'), [(1, -2)])
        self.assertEqual(self.points(study, 'inflections'), [(0, 0)])
        self.assertEqual(study['increasing'], s.latex(s.Union(s.Interval.open(-s.oo, -1), s.Interval.open(1, s.oo))))
        self.assertEqual(study['decreasing'], s.latex(s.Interval.open(-1, 1)))
        self.assertEqual(study['convex'], s.latex(s.Interval.open(0, s.oo)))
        self.assertEqual(study['concave'], s.latex(s.Interval.open(-s.oo, 0)))
        self.assertEqual(study['positive'], s.latex(s.Union(s.Interval.open(-s.sqrt(3), 0), s.Interval.open(s.sqrt(3), s.oo))))
        self.assertEqual(study['negative'], s.latex(s.Union(s.Interval.open(-s.oo, -s.sqrt(3)), s.Interval.open(0, s.sqrt(3)))))
        self.assertEqual(study, self.graph(source, keepCurves=True)['analysis'][0])

    def test_zeros_are_not_always_extrema_or_inflections(self):
        cubic, quartic, reciprocal, absolute = self.graph('x^3;x^4;1/x;abs(x)')['analysis']
        self.assertEqual(cubic['maxima'], r'\emptyset')
        self.assertEqual(cubic['minima'], r'\emptyset')
        self.assertEqual(self.points(cubic, 'inflections'), [(0, 0)])
        self.assertEqual(cubic['increasing'], s.latex(s.Interval.open(-s.oo, s.oo)))
        self.assertEqual(quartic['inflections'], r'\emptyset')
        self.assertEqual(self.points(quartic, 'minima'), [(0, 0)])
        self.assertEqual(absolute['parity'], 'even')
        self.assertEqual(self.points(absolute, 'minima'), [(0, 0)])
        self.assertEqual(reciprocal['inflections'], r'\emptyset')
        self.assertEqual(reciprocal['markers'], [])
        self.assertEqual(reciprocal['decreasing'], reciprocal['domain'])

    def test_domain_restrictions_survive_cancellation(self):
        text = 'x/x;(x^2-1)/(x-1);sqrt(x)^2;ln(x)'
        constant, line, root, log = self.graph(text)['analysis']
        self.assertEqual(constant['domain'], s.latex(s.S.Reals - s.FiniteSet(0)))
        self.assertEqual(constant['periodicity'], 'aperiodic')
        self.assertEqual(line['range'], s.latex(s.S.Reals - s.FiniteSet(2)))
        self.assertEqual(root['domain'], s.latex(s.Interval(0, s.oo)))
        self.assertEqual(root['parity'], 'neither')
        self.assertEqual(log['domain'], s.latex(s.Interval.open(0, s.oo)))
        self.assertEqual(self.points(log, 'zeros'), [(1, 0)])
        rows = self.app.graphs.points_for(text, -1, 1, 2)
        self.assertEqual(rows[:3], [[1, None, 1], [0, 1, None], [None, 0, 1]])

    def test_periods_seam_and_degrees(self):
        sine, cosine, squared = self.graph('sin(x);cos(x);sin(x)^2')['analysis']
        self.assertAlmostEqual(sine['repeat'], 2 * math.pi)
        self.assertAlmostEqual(squared['repeat'], math.pi)
        self.assertEqual(sine['range'], s.latex(s.Interval(-1, 1)))
        self.assertEqual(self.points(cosine, 'maxima'), [(0, 1)])
        self.assertEqual(self.points(sine, 'inflections'), [(0, 0), (math.pi, 0)])
        self.assertEqual(sine['increasing'], s.latex(s.Interval.open(-s.pi/2, s.pi/2)) + ' + k T')
        degrees = self.graph('sin(x)', unit='deg')['analysis'][0]
        self.assertEqual(degrees['repeat'], 360)
        self.assertEqual(self.points(degrees, 'maxima'), [(90, 1)])
        self.assertEqual(self.points(degrees, 'minima'), [(270, -1)])

    def test_undecided_properties_do_not_hide_other_curves(self):
        unresolved, line, zero = self.graph('floor(x);x+1;0')['analysis']
        self.assertNotIn('increasing', unresolved)
        self.assertEqual(line['parity'], 'neither')
        self.assertEqual(zero['parity'], 'both')
        self.assertEqual(zero['periodicity'], 'anyPeriod')
        self.assertEqual(zero['markers'], [])
        self.assertEqual(self.points(line, 'zeros'), [(-1, 0)])
