import unittest

from assets.math_engine import MathEngine, Operation
from assets.mathcore import default_operations


class Echo(Operation):
    def execute(self, request):
        return {"plain": request.text}


class EngineTests(unittest.TestCase):
    def setUp(self):
        self.engine = MathEngine(default_operations())

    def test_strategy_injection_is_local(self):
        custom = MathEngine({**default_operations(), "calc": Echo()})
        fields = {"mode": "calc", "text": "1+1"}
        self.assertEqual(custom.solve(fields), {"plain": "1+1"})
        self.assertEqual(self.engine.solve(fields)["plain"], "2")

    def test_contract(self):
        for name, strategy in default_operations().items():
            with self.subTest(mode=name):
                self.assertIsInstance(strategy, Operation)

    def test_unknown_mode(self):
        with self.assertRaisesRegex(ValueError, "Unknown operation"):
            self.engine.solve({"mode": "missing"})

    def test_derivative_order(self):
        out = self.engine.solve(dict(mode="diff", text="x^5", variable="x", order=3))
        self.assertEqual(out["plain"], "60*x^2")
        self.assertEqual(out["notes"], [["step", "20 x^{3}", "2 (x)"],
                                        ["step", "5 x^{4}", "1 (x)"]])

    def test_integral_order(self):
        out = self.engine.solve(dict(mode="integral", text="x", limits=[["x", "", ""]] * 3))
        self.assertEqual(out["result"], r"\frac{x^{4}}{24}+C_{1}+C_{2}x+C_{3}x^{2}")
        self.assertEqual(out["notes"], [["step", r"\frac{x^{3}}{6}", "2 (x)"],
                                        ["step", r"\frac{x^{2}}{2}", "1 (x)"]])

    def test_invalid_bounds(self):
        out = self.engine.solve(dict(mode="integral", text="x", limits=[["x", "0", ""]]))
        self.assertEqual(out, {"error": "boundsError"})

    def test_matrix_notes_do_not_leak(self):
        fields = dict(mode="matrix", A=[["1", "2"], ["3", "4"]])
        self.assertTrue(self.engine.solve(dict(fields, op="det"))["notes"])
        self.assertEqual(self.engine.solve(dict(fields, op="trans"))["notes"], [])
