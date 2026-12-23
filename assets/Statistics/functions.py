"""Exact arithmetic used by the calculator, independent of the numeric JS lab."""
import math

import sympy as s


class Counting:
    @staticmethod
    def _bounded(function):
        def evaluate(*values):
            if any(not v.is_Integer or not 0 <= v <= 1000 for v in values):
                raise ValueError("Expected integers in [0, 1000]")
            return s.Integer(function(*map(int, values)))
        return evaluate

    @staticmethod
    def multifactorial(n, step):
        if step == 0:
            raise ValueError("Zero factorial step")
        return math.prod(range(n, 0, -step))

    @classmethod
    def specs(cls, spec):
        yield spec("factorial", cls._bounded(math.factorial), ("fact",))
        yield spec("subfact", cls._bounded(s.subfactorial), ("subfactorial",))
        yield spec("doublefact", cls._bounded(s.factorial2), ("factorial2",))
        for name, fn in (("multifact", cls.multifactorial), ("comb", math.comb),
                         ("perm", math.perm)):
            yield spec(name, cls._bounded(fn), min_args=2, max_args=2)


class Summary:
    def __init__(self, name):
        self.name = name

    def __call__(self, *values):
        if any(v.is_real is not True or v.is_finite is not True or not v.is_number
               for v in values):
            raise ValueError("Expected finite real numbers")
        n = len(values)
        if self.name == "count":
            return s.Integer(n)
        if self.name == "median":
            ordered = sorted(values, key=lambda v: v.evalf(30))
            return (ordered[(n - 1) // 2] + ordered[n // 2]) / 2
        mean = sum(values) / n
        if self.name == "mean":
            return mean
        divisor = n - int(self.name in ("samplevar", "samplesd"))
        variance = sum((v - mean) ** 2 for v in values) / divisor
        return s.sqrt(variance) if self.name in ("stdev", "samplesd") else variance

    @classmethod
    def specs(cls, spec):
        yield spec("count", cls("count"), min_args=0, max_args=None)
        for name in ("mean", "median", "variance", "stdev", "samplevar", "samplesd"):
            minimum = 2 if name in ("samplevar", "samplesd") else 1
            aliases = ("avg",) if name == "mean" else ()
            yield spec(name, cls(name), aliases=aliases, min_args=minimum, max_args=None)
