"""Explicit convergence tests. A failed hypothesis is never a divergence proof."""
from abc import ABC, abstractmethod
from dataclasses import dataclass

import sympy as s
from sympy.calculus.util import continuous_domain

from ..Engine.results import FinalExpression


@dataclass(frozen=True)
class Verdict:
    status: str = "seriesUnknown"
    detail: str = ""
    reason: str = ""

    def payload(self, method):
        notes = [["test." + method, self.detail]]
        if self.reason:
            notes.append([self.reason])
        return {"message": self.status, "criterion": method, "notes": notes}


def answer(converges, detail):
    return Verdict("seriesConverges" if converges else "seriesDiverges", detail)


def limit_of(expr, n):
    value = s.limit_seq(expr, n)
    if value is None or value.is_extended_real is not True or value.has(s.AccumBounds, s.Limit):
        raise ValueError("No definite real limit")
    return FinalExpression.simplify(value)


class Criterion(ABC):
    def check(self, seq, request):
        if seq.term.free_symbols - {seq.index}:
            return Verdict(reason="test.parameters")
        n = s.Symbol(seq.index.name, integer=True, positive=True)
        a = seq.term.subs(seq.index, n)
        try:
            return self.apply(a, n, seq, request)
        except (NotImplementedError, ValueError, TypeError, ArithmeticError, s.PoleError):
            return Verdict(reason="test.unknown")

    @abstractmethod
    def apply(self, a, n, seq, request):
        """Return the conclusion and the actual limit or integral evaluated."""


class UnitThreshold(Criterion):
    def apply(self, a, n, seq, request):
        value = limit_of(self.expression(a, n), n)
        detail = "L=" + s.latex(value)
        if value == 1:
            return Verdict(detail=detail, reason="test.neutral")
        return answer(value < 1, detail)

    @abstractmethod
    def expression(self, a, n):
        """The sequence whose limit must be compared to one."""


class Ratio(UnitThreshold):
    def expression(self, a, n):
        if s.Abs(a).is_positive is not True:
            raise ValueError("Cannot establish a nonzero denominator")
        return s.Abs(s.combsimp(a.subs(n, n + 1) / a))


class Root(UnitThreshold):
    def expression(self, a, n):
        return s.Abs(a)**(1/n)


class Raabe(Criterion):
    def apply(self, a, n, seq, request):
        if a.is_positive is not True:
            return Verdict(reason="test.positive")
        value = limit_of(s.simplify(n * (s.combsimp(a / a.subs(n, n + 1)) - 1)), n)
        detail = "L=" + s.latex(value)
        if value == 1:
            return Verdict(detail=detail, reason="test.neutral")
        return answer(value > 1, detail)


class Integral(Criterion):
    def apply(self, a, n, seq, request):
        x = s.Symbol("x", real=True)
        f = a.subs(n, x)
        start = max(seq.lower, s.S.One)
        domain = s.Interval(start, s.oo)
        point = start + s.Dummy("t", nonnegative=True)
        tail = f.subs(x, point)
        if (tail.is_nonnegative is not True or
                f.diff(x).subs(x, point).is_nonpositive is not True or
                continuous_domain(f, x, domain) != domain):
            return Verdict(reason="test.integralConditions")
        integral = s.Integral(f, (x, start, s.oo))
        value = integral.doit()
        if value.has(s.Integral) or value.is_finite is None:
            return Verdict(reason="test.unknown")
        return answer(value.is_finite, s.latex(integral) + "=" + s.latex(FinalExpression.simplify(value)))


class Alternating(Criterion):
    def apply(self, a, n, seq, request):
        amplitude = s.simplify((-1)**n * a)
        if amplitude.is_negative:
            amplitude = -amplitude
        if amplitude.is_nonnegative is not True:
            return Verdict(reason="test.alternatingConditions")
        value = limit_of(amplitude, n)
        detail = r"\lim_{" + s.latex(n) + r"\to\infty}|a_{" + s.latex(n) + "}|=" + s.latex(value)
        if value != 0:
            return answer(False, detail)
        if s.simplify(amplitude - amplitude.subs(n, n + 1)).is_nonnegative is not True:
            return Verdict(detail=detail, reason="test.alternatingConditions")
        return answer(True, detail)


class LimitComparison(Criterion):
    def apply(self, a, n, seq, request):
        source = request.fields.get("reference", "")
        if not source:
            return Verdict(reason="test.referenceNeeded")
        other = type(seq)(request, source)
        b = other.term.subs(other.index, n)
        if (b.free_symbols - {n} or a.is_nonnegative is not True or b.is_positive is not True
                or other.undefined(s.oo)):
            return Verdict(reason="test.positive")
        value = limit_of(s.simplify(a/b), n)
        detail = r"b_{" + s.latex(n) + "}=" + s.latex(b) + r",\quad L=" + s.latex(value)
        status = other.convergence()
        if (status == "seriesConverges" and value.is_finite or
                status == "seriesDiverges" and value.is_extended_positive):
            return Verdict(status, detail)
        return Verdict(detail=detail, reason="test.comparisonUnknown")


class PowerTest(Criterion):
    def apply(self, a, n, seq, request):
        coefficient, exponent = a.as_coeff_exponent(n)
        if n in coefficient.free_symbols or not coefficient.is_nonzero or not exponent.is_real:
            return Verdict()
        p = -exponent
        return answer(p > 1, "p=" + s.latex(p))


class ConvergenceTests:
    def __init__(self, criteria=None):
        self.criteria = criteria or {
            "ratio": Ratio(), "root": Root(), "raabe": Raabe(), "leibniz": Alternating(),
            "integral": Integral(), "comparison": LimitComparison()
        }
        self.automatic = ("leibniz", "ratio", "raabe", "root", "integral")

    def evaluate(self, seq, request):
        selected = request.fields.get("criterion", "auto")
        if selected != "auto":
            if selected not in self.criteria:
                return {"error": "invalid"}
            return self.criteria[selected].check(seq, request).payload(selected)
        power = PowerTest().check(seq, request)
        if power.status != "seriesUnknown":
            return power.payload("power")
        if seq.term.free_symbols <= {seq.index}:
            for key in self.automatic:
                verdict = self.criteria[key].check(seq, request)
                if verdict.status != "seriesUnknown":
                    return verdict.payload(key)
        # SymPy exposes the conclusion but does not identify its internal test.
        return Verdict(seq.convergence()).payload("sympy")
