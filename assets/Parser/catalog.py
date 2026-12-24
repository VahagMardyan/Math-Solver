"""Explicitly supported scalar operations. No lookup of arbitrary SymPy attributes."""
import sympy as s

from .registry import Angle, FunctionRegistry, FunctionSpec
from ..Statistics.functions import Counting, RealFunctions, Summary


class FunctionCatalog:
    @classmethod
    def build(cls):
        return FunctionRegistry((
            *cls.trigonometry(), *cls.scalar(), *cls.special(),
            *RealFunctions.specs(FunctionSpec), *Counting.specs(FunctionSpec),
            *Summary.specs(FunctionSpec),
        ))

    @staticmethod
    def trigonometry():
        aliases = {
            "tan": ("tg",), "cot": ("ctg",), "csc": ("cosec",),
            "atan": ("arctg",), "acot": ("arcctg",), "acsc": ("arccosec",),
            "csch": ("cosech",), "acsch": ("arccosech",),
        }
        for fn in (s.sin, s.cos, s.tan, s.cot, s.sec, s.csc):
            name = fn.__name__
            yield FunctionSpec(name, fn, aliases.get(name, ()), angle=Angle.INPUT)
        for fn in (s.asin, s.acos, s.atan, s.acot, s.asec, s.acsc):
            name = fn.__name__
            synonyms = ("arc" + name[1:], *aliases.get(name, ()))
            yield FunctionSpec(name, fn, synonyms, angle=Angle.OUTPUT)
        for fn in (s.sinh, s.cosh, s.tanh, s.coth, s.sech, s.csch):
            yield FunctionSpec(fn.__name__, fn, aliases.get(fn.__name__, ()))
        for fn in (s.asinh, s.acosh, s.atanh, s.acoth, s.asech, s.acsch):
            name = fn.__name__
            synonyms = ("arc" + name[1:], "ar" + name[1:], *aliases.get(name, ()))
            yield FunctionSpec(name, fn, synonyms)
        yield FunctionSpec("atan2", s.atan2, ("arctan2",), 2, 2, Angle.OUTPUT)
        yield FunctionSpec("arg", s.arg, angle=Angle.OUTPUT)
        yield FunctionSpec("sinc", s.sinc)

    @staticmethod
    def log_domain(value, base=None):
        yield value > 0
        if base is not None:
            yield base > 0
            yield s.Ne(base, 1)

    @staticmethod
    def root(value, index):
        if index.is_zero:
            raise ValueError("Root index cannot be zero")
        return s.root(value, index)

    @classmethod
    def scalar(cls):
        for fn in (s.re, s.im, s.sign, s.exp, s.floor, s.frac, s.cbrt):
            yield FunctionSpec(fn.__name__, fn)
        yield FunctionSpec("sqrt", s.sqrt, domain=lambda value: (value >= 0,))
        yield FunctionSpec("root", cls.root, min_args=2, max_args=2, symbolic=cls.root)
        yield FunctionSpec("log", s.log, ("ln",), max_args=2, domain=cls.log_domain)
        yield FunctionSpec("Abs", s.Abs, ("abs",))
        yield FunctionSpec("conjugate", s.conjugate, ("conj",))
        yield FunctionSpec("ceiling", s.ceiling, ("ceil",))
        yield FunctionSpec("Min", s.Min, ("min",), max_args=None, symbolic=s.Min)
        yield FunctionSpec("Max", s.Max, ("max",), max_args=None, symbolic=s.Max)
        yield FunctionSpec("Mod", s.Mod, ("mod",), 2, 2)

    @staticmethod
    def special():
        for fn in (s.gamma, s.digamma, s.loggamma, s.trigamma, s.erf, s.erfc,
                   s.erfi, s.erfinv, s.erfcinv, s.airyai, s.airybi, s.Si, s.Ci, s.Ei):
            yield FunctionSpec(fn.__name__, fn)
        for fn in (s.LambertW, s.zeta, s.beta):
            yield FunctionSpec(fn.__name__, fn, max_args=2)
        for fn in (s.polygamma, s.besselj, s.bessely, s.besseli, s.besselk,
                   s.uppergamma, s.lowergamma, s.polylog):
            yield FunctionSpec(fn.__name__, fn, min_args=2, max_args=2)
