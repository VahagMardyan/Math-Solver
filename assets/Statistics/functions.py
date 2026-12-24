"""Calculator functions independent of the numeric JS lab."""
import math
from random import randint

import sympy as s


class RealFunctions:
    @staticmethod
    def validate(values):
        if any(v.is_real is False or v.is_finite is False or
               (not v.free_symbols and (v.is_real is not True or v.is_finite is not True))
               for v in values):
            raise ValueError("Expected finite real numbers")

    @classmethod
    def nearest_integer(cls, value):
        cls.validate((value,))
        if value.is_integer:
            return value
        return s.sign(value) * s.floor(s.Abs(value) + s.S.Half)

    @classmethod
    def uniform(cls, *bounds):
        if len(bounds) not in (0, 2):
            raise ValueError("Expected random() or random(a,b)")
        cls.validate(bounds)
        a, b = bounds or (s.S.Zero, s.S.One)
        if a == b:
            return a
        if (b - a).is_negative:
            raise ValueError("The lower bound exceeds the upper bound")

        # Draw once per call, even with symbolic bounds. Both endpoints are possible.
        scale = 10**15
        u = s.Rational(randint(0, scale), scale)
        value = a + (b - a) * u
        if a.free_symbols or b.free_symbols:
            return s.Piecewise((value, a <= b), (s.nan, True))
        if u in (0, 1) or value.is_Integer:
            return value
        decimal = value.evalf(16)
        # A narrow interval at a very large offset may need exact arithmetic.
        return decimal if a <= decimal <= b else value

    @classmethod
    def specs(cls, spec):
        yield spec("round", cls.nearest_integer, symbolic=cls.nearest_integer)
        yield spec("random", cls.uniform, min_args=0, max_args=2, symbolic=cls.uniform)


class Counting:
    @staticmethod
    def validate(values):
        for value in values:
            if not value.free_symbols and (not value.is_Integer or not 0 <= value <= 1000):
                raise ValueError("Expected integers in [0, 1000]")

    def __init__(self, numeric, symbolic):
        self.numeric = numeric
        self.expression = symbolic

    def __call__(self, *values):
        self.validate(values)
        return s.Integer(self.numeric(*map(int, values)))

    def symbolic(self, *values):
        self.validate(values)
        return self.expression(*values)

    @staticmethod
    def multifactorial(n, step):
        if step == 0:
            raise ValueError("Zero factorial step")
        return math.prod(range(n, 0, -step))

    @staticmethod
    def symbolic_multifactorial(n, step):
        if step == 0:
            raise ValueError("Zero factorial step")
        if step == 1:
            return s.factorial(n)
        if step == 2:
            return s.factorial2(n)
        # For higher or unknown steps keep multifact(n, step) until both are known.
        return None

    @classmethod
    def specs(cls, spec):
        for name, alias, fn in (
            ("factorial", "fact", cls(math.factorial, s.factorial)),
            ("subfact", "subfactorial", cls(s.subfactorial, s.subfactorial)),
            ("doublefact", "factorial2", cls(s.factorial2, s.factorial2)),
        ):
            yield spec(name, fn, (alias,), symbolic=fn.symbolic)
        for name, aliases, fn in (
            ("multifact", (), cls(cls.multifactorial, cls.symbolic_multifactorial)),
            ("comb", ("binomial",), cls(math.comb, s.binomial)),
            ("perm", ("FallingFactorial",), cls(math.perm, s.FallingFactorial)),
        ):
            yield spec(name, fn, aliases, min_args=2, max_args=2, symbolic=fn.symbolic)


class Summary:
    def __init__(self, name):
        self.name = name

    def __call__(self, *values):
        RealFunctions.validate(values)
        n = len(values)
        if self.name == "count":
            return s.Integer(n)
        if self.name == "median":
            if n <= 2 or len(set(values)) == 1:
                return sum(values) / n
            if any(v.free_symbols for v in values):
                if n == 3:
                    a, b, c = values
                    return s.Max(s.Min(a, b), s.Min(s.Max(a, b), c))
                return None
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
        for name in ("count", "mean", "median", "variance", "stdev", "samplevar", "samplesd"):
            minimum = {"count": 0, "samplevar": 2, "samplesd": 2}.get(name, 1)
            aliases = ("avg",) if name == "mean" else ()
            fn = cls(name)
            yield spec(name, fn, aliases=aliases, min_args=minimum, max_args=None, symbolic=fn)
