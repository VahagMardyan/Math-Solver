import itertools
import json
import random
import struct
import unittest
from decimal import Decimal

from assets.Engine.application import solve_input
from assets.Conversion.ieee754 import FORMATS
from assets.Logic.karnaugh import KarnaughMap
from assets.Logic.truth_table import TruthTable


def solve(mode, text, **fields):
    raw = solve_input(json.dumps(dict(mode=mode, text=text, **fields)))
    return json.loads(raw, parse_constant=lambda name: (_ for _ in ()).throw(ValueError(name)))


class LogicTests(unittest.TestCase):
    def test_syntax(self):
        aliases = ["~((a & b) | (c & d))", "!((a and b) or (c and d))",
                   "not ((A && B) || (C && D))", "(AB + CD)'", "¬((a∧b)∨(c∧d))"]
        expected = [int(not (a and b or c and d)) for a, b, c, d in itertools.product([0, 1], repeat=4)]
        for source in aliases:
            self.assertEqual(solve("boolean", source)["truth"]["outputs"], expected)
        self.assertEqual(solve("boolean", "x or y")["truth"]["outputs"], [0, 1, 1, 1])
        self.assertEqual(solve("boolean", "a ^ b ^ c")["truth"]["outputs"], [0, 1, 1, 0, 1, 0, 0, 1])

    def test_minimization_and_constants(self):
        data = solve("boolean", "F(c,a,b)=a & b | a & !b")
        self.assertEqual(data["plain"], "A")
        self.assertEqual(data["truth"]["variables"], ["C", "A", "B"])
        self.assertEqual(data["kmap"]["groups"], [{"term": "A", "cells": [2, 3, 6, 7]}])
        for text, plain in [("a or !a", "1"), ("A & ~A", "0"), ("0", "0"), ("1", "1")]:
            self.assertEqual(solve("boolean", text)["plain"], plain)

    def test_wraparound_and_layers(self):
        data = solve("boolean", "F(A,B,C,D)=!B and !D")
        self.assertEqual(data["kmap"]["columns"], ["00", "01", "11", "10"])
        self.assertEqual(data["kmap"]["groups"][0]["cells"], [0, 2, 8, 10])
        layers = solve("boolean", "F(A,B,C,D,E,F)=B")["kmap"]
        self.assertEqual(len(layers["planes"]), 4)
        self.assertEqual(len(layers["groups"][0]["cells"]), 32)
        large = solve("boolean", "a^b^c^d^e^f^g")
        self.assertEqual(len(large["truth"]["outputs"]), 128)
        self.assertEqual(large["message"], "logic.tableOnly")

    def test_all_three_variable_functions(self):
        # Independent exhaustive optimum over all 27 possible cubes.
        rows = list(itertools.product("01", repeat=3))
        costs = {0: (0, 0)}
        for cube in itertools.product("01-", repeat=3):
            mask = sum(1 << i for i, row in enumerate(rows)
                       if all(c == "-" or c == v for c, v in zip(cube, row)))
            for covered, (groups, literals) in tuple(costs.items()):
                total = (groups + 1, literals + 3 - cube.count("-"))
                costs[covered | mask] = min(costs.get(covered | mask, total), total)
        for truth in range(256):
            table = TruthTable(("a", "b", "c"), tuple((truth >> i) & 1 for i in range(8)))
            groups = KarnaughMap(table).minimum()
            actual = 0
            for group in groups:
                actual |= group.cells
            self.assertEqual(actual, truth)
            self.assertEqual((len(groups), sum(g.literals for g in groups)), costs[truth])

    def test_invalid_inputs(self):
        for text in ("", "a &", "(ab", "A ||| B", "a[1]", "A()","a.__class__", "2 or a",
                     "F(a,a)=a", "F(a)=b", "abcdefghijk"):
            self.assertIn("error", solve("boolean", text), text)


class ConversionTests(unittest.TestCase):
    def integer(self, text, **fields):
        return solve("baseConverter", text, toBase=fields.pop("toBase", 10), **fields)

    def test_supplied_examples(self):
        self.assertEqual(self.integer("D8", fromBase=16, signed=True)["plain"], "-40")
        self.assertEqual(self.integer("D4", fromBase=16, signed=True, toBase=2)["plain"], "11010100")
        self.assertEqual(self.integer("342", fromBase=5, toBase=9)["plain"], "117")
        self.assertEqual(self.integer("23", toBase=16)["plain"], "17")
        self.assertEqual(self.integer("-12", toBase=2, twos=False)["plain"], "-1100")
        self.assertEqual(self.integer("Z", fromBase=36)["bases"]["4"], "203")
        self.assertEqual(self.integer("0")["plain"], "0")

    def test_words(self):
        examples = {"128 >>> 1": 192, "128 >> 1": 64, "129 <<< 1": 2, "129 << 1": 2,
                    "0xFF >> 8": 0, "0x80 >>> 10": 255, "1 <<< 8": 0, "5 & 3": 1,
                    "5 | 3": 7, "5 ^ 3": 6, "~1": 254, "!1": 0, "not 0": 1,
                    "4 and 2": 1, "4 && 2": 1, "0 or 2": 1, "0 || 2": 1,
                    "(1 << 7) | 3": 131, "0b1110 & 0x03": 2}
        for source, value in examples.items():
            self.assertEqual(self.integer(source)["plain"], str(value), source)
        self.assertEqual(self.integer("128 >>> 1", signed=True)["plain"], "-64")
        self.assertEqual(self.integer("80 >>> 1", fromBase=16, toBase=16)["plain"], "C0")
        self.assertEqual(self.integer("1000 << 2", fromBase=2)["plain"], "32")
        self.assertEqual(self.integer("128 >> 1", toBase=2)["plain"], "01000000")
        self.assertEqual(self.integer("128 >>> 1", toBase=2)["plain"], "11000000")

    def test_invalid_conversion(self):
        for source, fields in [("2", {"fromBase": 2}), ("100", {"fromBase": 16, "signed": True}),
                               ("-129", {}), ("1 >> -1", {}), ("3 >>", {}), ("~256", {}),
                               ("3 &&", {}), ("5", {"bits": 12}), ("3", {"toBase": 37})]:
            self.assertIn("error", self.integer(source, **fields))
        for raw in ("001", "1 111 0", "0xFFF", "0" * 33, "0 01111111 " + "0" * 24):
            self.assertIn("error", solve("baseConverter", raw, format="decode"))

    def test_ieee(self):
        for text, expected32, expected64 in [
            ("-13.25", "C1540000", "C02A800000000000"), ("-0", "80000000", "8000000000000000"),
            ("inf", "7F800000", "7FF0000000000000"), ("1.5", "3FC00000", "3FF8000000000000")
        ]:
            records = solve("baseConverter", text, format="encode")["ieee"]
            self.assertEqual([w["hex"] for w in records], [expected32, expected64])
            for record in records:
                self.assertEqual(solve("baseConverter", record["bits"], format="decode")["ieee"], [record])
        self.assertEqual(solve("baseConverter", "0 01111111 1", format="decode")["plain"], "1.5")
        self.assertEqual(solve("baseConverter", "0x7FC00001", format="decode")["plain"], "NaN")
        self.assertEqual(solve("baseConverter", "0x00000001", format="decode")["ieee"][0]["category"], "subnormal")

    def test_binary32_rounding(self):
        codec = FORMATS[32]
        halfway = "1.000000059604644775390625"
        self.assertEqual(codec.encode(Decimal(halfway)), 0x3F800000)
        self.assertEqual(codec.encode(Decimal(halfway + "01")), 0x3F800001)
        self.assertEqual(codec.encode(Decimal("1e40")), 0x7F800000)
        self.assertEqual(codec.encode(Decimal("-1e-90")), 0x80000000)
        rng = random.Random(10)
        for _ in range(500):
            value = rng.uniform(-1, 1) * 2 ** rng.randint(-155, 127)
            word = struct.unpack(">I", struct.pack(">f", value))[0]
            self.assertEqual(codec.encode(Decimal.from_float(value)), word)


class CriterionTests(unittest.TestCase):
    def test_manual(self):
        for name, text, result in [
            ("ratio", "1/n!", "seriesConverges"), ("ratio", "1/n^2", "seriesUnknown"),
            ("root", "(3/2)^n", "seriesDiverges"), ("root", "1/n", "seriesUnknown"),
            ("raabe", "1/n^2", "seriesConverges"), ("raabe", "1/n", "seriesUnknown"),
            ("leibniz", "(-1)^(n+1)/n", "seriesConverges"), ("leibniz", "1/n", "seriesUnknown"),
            ("integral", "1/n^2", "seriesConverges"), ("integral", "1/n", "seriesDiverges"),
            ("integral", "n", "seriesUnknown")]:
            data = solve("convergence", text, criterion=name)
            self.assertEqual((data["criterion"], data["message"]), (name, result), text)
            self.assertEqual(data["notes"][0][0], "test." + name)
        self.assertEqual(solve("convergence", "1/n", criterion="ratio")["notes"][0][1], "L=1")

    def test_comparison(self):
        for coefficient, reference, status in [
            ("1/(n^2+1)", "1/n^2", "seriesConverges"), ("1/(2n+1)", "1/n", "seriesDiverges"),
            ("1/n^2", "1/n", "seriesUnknown"), ("1/n", "0", "seriesUnknown")]:
            out = solve("convergence", coefficient, criterion="comparison", reference=reference)
            self.assertEqual(out["message"], status)

    def test_auto(self):
        for term, criterion in [("1/n^2", "power"), ("1/2^n", "ratio"), ("(-1)^n/n", "leibniz")]:
            self.assertEqual(solve("convergence", term)["criterion"], criterion)
