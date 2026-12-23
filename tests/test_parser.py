import json
import unittest

import sympy as s

from assets.Engine.application import SolverApplication, default_operations
from assets.Engine.engine import MathEngine
from assets.Parser import DEFAULT_PARSER, FunctionRegistry, FunctionSpec, MathParser
from assets.Parser.reader import ASTReader


class ParserTests(unittest.TestCase):
    def setUp(self):
        self.parser = MathParser()
        self.x = self.parser.symbols.letters["x"]

    def test_trig_families(self):
        for base in ("sin", "cos", "tan", "cot", "sec", "csc"):
            for name in (base, "a"+base, base+"h", "a"+base+"h"):
                with self.subTest(name=name):
                    expected = getattr(s, name)(self.x)
                    self.assertEqual(self.parser.parse(name+"(x)"), expected)
                    self.assertEqual(self.parser.parse("\\"+name+"(x)"), expected)
                    if name.startswith("a"):
                        self.assertEqual(self.parser.parse("arc"+name[1:]+"(x)"), expected)
                        if name.endswith("h"):
                            self.assertEqual(self.parser.parse("ar"+name[1:]+"(x)"), expected)

    def test_units_and_aliases(self):
        for text, value in {
            "sec(60)": 2, "cosec(30)": 2, "tg(45)": 1, "ctg(45)": 1,
            "arctg(1)": 45, "arcctg(1)": 45, "arccsc(2)": 30, "arccosec(2)": 30,
            "arcsec(2)": 60, "atan2(1,1)": 45, "arg(1+i)": 45,
            "arsinh(1)": s.asinh(1), "sin(arcsin(1/2))": s.Rational(1, 2),
        }.items():
            with self.subTest(text=text):
                self.assertEqual(self.parser.parse(text, unit="deg"), value)
        self.assertEqual(self.parser.parse("sin(pi/2)"), 1)

    def test_mathlive_and_greek_letters(self):
        p = self.parser.parse
        self.assertEqual(p(r"\operatorname{\mathrm{gamma}}\left(5\right)"), 24)
        self.assertEqual(p(r"\operatorname{LambertW}(x)"), s.LambertW(self.x))
        self.assertEqual(p(r"\gamma(x)"), self.parser.symbols.letters["γ"] * self.x)
        self.assertEqual(p("gamma+beta"), p("γ+β"))
        self.assertEqual(p("beta(2,3)"), s.Rational(1, 12))
        self.assertEqual(p("zeta(2)"), s.pi**2/6)
        self.assertEqual(p(r"\frac{\sqrt[3]{8}}{2}"), 1)
        self.assertEqual(p("root(8,3)+min(2,3)+Max(4,5,6)"), 10)
        self.assertEqual(p("log(8,2)+ln(e)"), 4)

    def test_function_notation(self):
        x = self.x
        p = self.parser.parse
        self.assertEqual(p("2sec(x)cos(x)"), 2*s.sec(x)*s.cos(x))
        self.assertEqual(p("xsin(x)"), x*s.sin(x))
        self.assertEqual(p("sin x"), s.sin(x))
        self.assertEqual(p(r"\sin x+\cos x"), s.sin(x)+s.cos(x))
        self.assertEqual(p(r"2\sin^{2}(x+1)"), 2*s.sin(x+1)**2)
        self.assertEqual(p("cos²(sin³(x))"), s.cos(s.sin(x)**3)**2)
        self.assertEqual(p("log(8,2)!"), 6)

    def test_reject_unsupported_inputs(self):
        for text in ("sin()", "sin(1,2)", "root(8,0)", "atan2(1)", "sqrt(2,3)",
                     "2**10001", "5//3", "x.y", "x[0]", "sin", "(x,1)",
                     r"\operatorname{unknown}(2)", r"\frac{1}", r"\sqrt[2", "2.2!"):
            with self.subTest(text=text), self.assertRaises(ValueError):
                self.parser.parse(text)
        visitor = ASTReader(self.parser.evaluator, self.parser.symbols.names, "rad", None)
        for expr in ("x.y", "x[0]", "abs(x=1)", "lambda: 1", "other(x)", "True"):
            with self.subTest(expr=expr), self.assertRaises(ValueError):
                visitor.read(expr)

    def test_guard_lifetime(self):
        guards = []
        self.parser.parse("sqrt(x)+1/x+log(x,2)", guards=guards)
        self.assertIn(self.x >= 0, guards)
        self.assertIn(s.Ne(self.x, 0), guards)
        self.assertIn(self.x > 0, guards)
        fresh = []
        self.parser.parse("x", guards=fresh)
        self.assertEqual(fresh, [])

    def test_registry_validation_and_alias_identity(self):
        registry = self.parser.registry
        for spec in registry.specs:
            for name in (spec.name, *spec.aliases):
                self.assertIs(registry.resolve(name), spec)
                command = r"\operatorname{\mathrm{" + name + "}}(x)"
                self.assertEqual(self.parser.plain(command), name + "(x)")
        with self.assertRaises(ValueError):
            registry.extend(FunctionSpec("other", s.sin, ("tg",)))
        with self.assertRaises(ValueError):
            FunctionRegistry([FunctionSpec("invalid.name", s.sin)])

    def test_one_extension_across_the_engine(self):
        spec = FunctionSpec("square", lambda x: x**2, ("sqr",))
        parser = MathParser(self.parser.registry.extend(spec))
        engine = MathEngine(default_operations(), parser)
        app = SolverApplication(engine)
        self.assertNotIn("sqr", DEFAULT_PARSER.registry)
        self.assertEqual(engine.solve(dict(mode="calc", text="sqr(3)"))["plain"], "9")
        self.assertEqual(engine.solve(dict(mode="diff", text="square(x)", variable="x", order=1))["plain"], "2*x")
        integral = engine.solve(dict(mode="integral", text="1", limits=[["x", "0", "sqr(2)"]]))
        self.assertEqual(integral["plain"], "4")
        self.assertEqual(engine.solve(dict(mode="matrix", op="det", A=[["sqr(3)"]]))["plain"], "9")
        self.assertIn("4", engine.solve(dict(mode="solve", text="x=sqr(2)"))["result"])
        self.assertIn("4", engine.solve(dict(mode="solve", text="x<=sqr(2)"))["result"])
        self.assertEqual(json.loads(app.sample("sqr(x)", 0, 2, 2)), [0, 1, 4])
        self.assertEqual(json.loads(app.sample("gamma(x)", 2, 4, 2)), [1, 2, 6])


if __name__ == "__main__":
    unittest.main()
