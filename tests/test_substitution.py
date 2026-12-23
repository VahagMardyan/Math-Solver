import json
import unittest
from pathlib import Path

from assets.Engine.application import application


class CalculationTests(unittest.TestCase):
    def calculate(self, text, unit="rad"):
        return application.engine.solve(dict(mode="calc", text=text, unit=unit))

    def test_substitution(self):
        for source, answer in {
            "x**2; x = 4": "16",
            "x^2+2x; x=3": "15",
            "x*y+z; x=2; y=3; z=4": "10",
            "x+y; x=y; y=2": "y + 2",
            "x^2+y; x=3": "y + 9",
            "comb(n, k); n = 5, k = 3": "10",
            "comb(n,k);n=5;k=3": "10",
            "n!/(k!*(n-k)!); n=5, k=3": "10",
            "count(2,2,5)": "3",
            "count(a,b,0,-2);a=3,b=5": "4",
            "count()": "0",
            "comb(n,k)+x; n=max(4,5), k=log(8,2); x=1/2": "21/2",
            r"\operatorname{comb}(n,k);n=5,k=3": "10",
            r"\alpha^2+\beta; \alpha=\frac{1}{2},\beta=1": "5/4",
            "letterE+letterI;letterE=1,letterI=2": "3",
            "x; x=0": "0",
            "min(a,b,2); a=-3, b=5": "-3",
            "max(a,b,2); a=-3, b=5": "5",
            "avg(2,3)": "5/2",
            "avg(x,y,z); x=1, y=4; z=7": "4",
            "mod(17,5)": "2",
            "mod(max(2,7),min(3,4))": "1",
            "x": "x",
        }.items():
            with self.subTest(source=source):
                self.assertEqual(self.calculate(source)["plain"], answer)
        self.assertEqual(self.calculate("sin(x);x=30", "deg")["plain"], "1/2")
        self.assertEqual(self.calculate("x;x=cos(60)", "deg")["plain"], "1/2")

    def test_invalid_assignments(self):
        for clause in ("x=", "x=1,x=2", "x=1;", "x=2,,y=3", "x==4", "x=1=3",
                       "2x=6", "pi=3", "e=2", "i=3", "foo=4", "x=log(2,3", "n=3,k"):
            with self.subTest(clause=clause):
                self.assertEqual(self.calculate("x;" + clause), {"error": "invalidSubstitution"})

    def test_solve_still_uses_relations(self):
        out = application.engine.solve(dict(mode="solve", text="x+y=7;x-y=1"))
        self.assertEqual(out["plain"], "{(4, 3)}")

    def test_calculation_trace(self):
        out = self.calculate("gamma(n)+gamma(n)+ln(e);n=5")
        self.assertEqual(out["functions"], [{"name": "gamma", "integer": 5, "value": "24"},
                                            {"name": "log"}])
        self.assertNotIn("functions", self.calculate(r"\gamma(x)"))
        self.assertEqual(self.calculate("x;x=gamma(5)")["plain"], "24")
        self.assertEqual(self.calculate("6!")["functions"], [{"name": "factorial"}])
        self.assertEqual(self.calculate("avg(2,4,6)"), self.calculate("mean(2,4,6)"))

    def test_guide_covers_every_registered_function(self):
        assets = Path(__file__).resolve().parents[1] / "assets"
        entries = json.loads((assets / "Guide/functions.json").read_text(encoding="utf8"))
        names = json.loads(application.function_names())
        self.assertEqual(set(entries), set(names))
        for name, entry in entries.items():
            with self.subTest(name=name):
                self.assertTrue(entry["lines"] and all(entry["lines"]))
                self.assertEqual(self.calculate(entry["example"])["functions"][0]["name"], name)
                for alias in names[name]:
                    example = alias + "(" + entry["example"].split("(", 1)[1]
                    self.assertEqual(self.calculate(example)["functions"][0]["name"], name)
