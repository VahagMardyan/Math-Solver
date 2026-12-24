"""Checks through the same JSON interface used by the offline worker."""
import json
import unittest

import sympy as s

from assets.Engine.application import solve_input
from assets.Interpolation.methods import Interpolation, Nodes


def solve(mode, text="", **fields):
    return json.loads(solve_input(json.dumps(dict(mode=mode, text=text, **fields))))


class AlgebraCalculusTests(unittest.TestCase):
    def test_factorization(self):
        for n, value in [("1", "1"), ("-360", "-2^3*3^2*5"), ("97", "97")]:
            self.assertEqual(solve("primeFactors", n)["plain"], value)
        for n in ["0", "1/3", "x", "10^13"]:
            self.assertIn("error", solve("primeFactors", n))

    def test_polynomials(self):
        self.assertEqual(solve("completeSquare", "t^2+6t+5", variable="t")["plain"], "(t + 3)^2 - 4")
        self.assertIn("error", solve("completeSquare", "x^3+1"))
        self.assertIn("error", solve("completeSquare", "sin(x)"))
        self.assertIn("error", solve("partialFractions", "exp(x)"))
        self.assertEqual(solve("partialFractions", "(2x+1)/(x^2+x)")["plain"], "1/(x + 1) + 1/x")
        self.assertEqual(solve("polyDivide", "x^3+2x+1", divisor="x-1")["plain"], "Q = x^2 + x + 3, R = 4")
        self.assertEqual(solve("polyDivide", "x^2", divisor="0")["error"], "zeroError")

    def test_implicit(self):
        out = solve("implicit", "x^2+y^2=1")
        self.assertEqual(out["plain"], "-x/y")
        self.assertIn("conditionSpan", [row[0] for row in out["notes"]])
        self.assertEqual(solve("implicit", "v=u^3", variable="u", dependent="v")["plain"], "3*u^2")
        self.assertIn("error", solve("implicit", "x=1"))

    def test_initial_values(self):
        self.assertEqual(solve("cauchy", "y'=y", conditions="y(0)=2")["plain"], "Eq(y(x), 2*exp(x))")
        self.assertEqual(solve("cauchy", "y''+y=0;y(0)=0;y'(0)=1")["plain"], "Eq(y(x), sin(x))")
        for bad in ("", "y(0)=1", "y(0)=1;y(1)=1", "y(0)=1;y(0)=2", "z(0)=1;y(0)=1"):
            self.assertIn("error", solve("cauchy", "y''=y", conditions=bad))

    def test_coupled_odes(self):
        out = solve("odeSystem", "y'=z(x);z'=-y(x)", conditions="y(0)=0;z(0)=1")
        self.assertIn("Eq(y(x), sin(x))", out["plain"])
        self.assertIn("Eq(z(x), cos(x))", out["plain"])
        self.assertIn("C1", solve("odeSystem", "y'=z;z'=-y")["plain"])
        self.assertIn("error", solve("odeSystem", "y'=x"))


class SeriesTests(unittest.TestCase):
    def test_local_series_and_curves(self):
        out = solve("taylor", "x^2", center="1", order="1")
        self.assertEqual(out["plain"], "2*x - 1")
        original, approximation = out["plot"]["curves"]
        self.assertEqual([curve["values"][160] for curve in (original, approximation)], [1, 1])
        self.assertEqual(solve("maclaurin", "sin(x)", order=3)["plain"], "-x^3/6 + x")
        self.assertEqual(solve("maclaurin", "cos(x)", order=0)["plain"], "1")
        out = solve("laurent", "exp(x)/x", order=1)
        self.assertEqual(out["plain"], "x/2 + 1 + 1/x")
        self.assertIsNone(out["plot"]["curves"][0]["values"][160])
        for term in ("1/x", "abs(x)", "sqrt(x)"):
            self.assertIn("error", solve("taylor", term))
        self.assertIn("error", solve("maclaurin", "x", order=31))

    def test_fourier(self):
        out = solve("fourier", "x", order=2)
        self.assertEqual(out["plain"], "2*sin(x) - sin(2*x)")
        self.assertEqual(len(out["notes"]), 3)
        self.assertEqual(len(out["plot"]["curves"]), 2)
        self.assertEqual(solve("fourier", "2", lower="1", upper="4", order="1")["plain"], "2")
        self.assertIn("error", solve("fourier", "x", upper="0", lower="1"))

    def test_sequences(self):
        self.assertEqual(solve("summation", "k", variable="k", upper="10")["plain"], "55")
        self.assertEqual(solve("summation", "1/n^2")["plain"], "pi^2/6")
        self.assertEqual(solve("summation", "1/n!", lower="0")["plain"], "E")
        self.assertEqual(solve("product", "n", upper="5")["plain"], "120")
        self.assertEqual(solve("product", "1-1/n^2", lower="2")["plain"], "1/2")
        self.assertIn("error", solve("product", "n", lower="5", upper="3"))
        for mode in ["convergence", "summation", "powerSeries", "product"]:
            self.assertEqual(solve(mode, "1/(n-2)^2")["error"], "undefinedTerm")
        self.assertEqual(solve("summation", "1/(n-2)", upper="1")["plain"], "-1")

    def test_convergence(self):
        self.assertEqual(solve("convergence", "(-1)^n/n")["message"], "seriesConverges")
        self.assertEqual(solve("convergence", "1/n")["message"], "seriesDiverges")
        self.assertEqual(solve("convergence", "1/n^p")["message"], "seriesUnknown")

    def test_local_index_overrides_constant(self):
        for name in ("i", "e", "π"):
            with self.subTest(name=name):
                out = solve("summation", name + "^2", variable=name, upper="3")
                self.assertEqual(out["plain"], "14")
        self.assertEqual(solve("calc", "i^2")["plain"], "-1")

    def test_radius_and_endpoints(self):
        for coefficient, center, expected in [
            ("1/n", "0", "R = 1, x in Interval.Ropen(-1, 1)"),
            ("1/n^2", "3", "R = 1, x in Interval(2, 4)"),
            ("2^n", "3", "R = 1/2, x in Interval.open(5/2, 7/2)"),
            ("1/n!", "0", "R = oo, x in Reals"),
            ("n!", "0", "R = 0, x in {0}"),
            ("0", "0", "R = oo, x in Reals"),
        ]:
            with self.subTest(coefficient=coefficient):
                self.assertEqual(solve("powerSeries", coefficient, center=center)["plain"], expected)


class InterpolationTests(unittest.TestCase):
    points = [["2", "4", "4"], ["0", "0", "0"], ["1", "1", "2"]]

    def test_seven_strategies(self):
        for name in ("linear", "lagrange", "newton", "forward", "backward", "hermite", "spline"):
            with self.subTest(method=name):
                out = solve("interpolation", method=name, points=self.points, at="3/2")
                expected = {"linear": r"\frac{5}{2}", "spline": r"\frac{37}{16}"}.get(name, r"\frac{9}{4}")
                self.assertTrue(out["notes"][0][1].endswith("=" + expected))
                self.assertEqual(out["plot"]["points"], [[0, 0], [1, 1], [2, 4]])
                self.assertEqual(out["plot"]["curves"][0]["values"][160], 1)

    def test_hermite_and_spline_conditions(self):
        methods, x = Interpolation().methods, s.Symbol("x")
        nodes = Nodes(tuple(map(s.Integer, [0, 1, 3, 6])), (3, 4, 8, 10), (1, 2, 5, -1))
        hermite = methods["hermite"].polynomial(nodes, x)
        for t, y, dy in zip(nodes.x, nodes.y, nodes.derivatives):
            self.assertEqual(hermite.subs(x, t), y)
            self.assertEqual(hermite.diff(x).subs(x, t), dy)
        segments = list(methods["spline"].segments(nodes, x))
        for i in range(1, len(nodes.x)-1):
            for k in range(3):
                self.assertEqual((segments[i-1] - segments[i]).diff(x, k).subs(x, nodes.x[i]), 0)
        for i in (0, -1):
            self.assertEqual(segments[i].diff(x, 2).subs(x, nodes.x[i]), 0)

    def test_comparison_and_extrapolation(self):
        fields = dict(points=self.points, at="3", method="lagrange", compare="linear")
        self.assertEqual(solve("interpolation", **fields)["error"], "outsideNodes")
        out = solve("interpolation", extrapolate=True, **fields)
        self.assertEqual(out["plot"]["domain"], [0, 3])
        self.assertEqual(len(out["plot"]["curves"]), 2)
        self.assertIn(["interp.lagrange", "P(3)=9"], out["notes"])
        self.assertIn(["interp.linear", "P(3)=7"], out["notes"])

    def test_invalid_tables(self):
        invalid = [[["0", "1"]], [["0", "1"], ["0", "3"]], [["0", "1"], ["1", "x"]]]
        for rows in invalid:
            self.assertEqual(solve("interpolation", points=rows)["error"], "nodeError")
        uneven = [["0", "1"], ["1", "2"], ["3", "5"]]
        self.assertEqual(solve("interpolation", points=uneven, compare="hermite")["error"], "nodeError")
        self.assertEqual(solve("interpolation", points=uneven, method="forward")["error"], "spacingRequired")
