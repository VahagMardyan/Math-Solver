"""Finite local expansions and Fourier projections with exact coefficients."""
import sympy as s

from ..Calculus.operations import CalculusOperation
from ..Engine.results import FinalExpression, result
from ..Graph.comparison import CurveSampler, real_value


class LocalExpansion(CalculusOperation):
    fixed_zero = False
    laurent = False

    def execute(self, request):
        x = request.symbols.letters["x"]
        expr = self.expression(request)
        center = s.S.Zero if self.fixed_zero else real_value(request.parse(request.fields.get("center", "0")))
        degree = int(request.fields.get("order", 5))
        if not 0 <= degree <= 30:
            return {"error": "seriesOrder"}
        h = s.Dummy("h", real=True)
        shifted = expr.subs(x, h + center)
        try:
            expansion = s.series(shifted, h, 0, degree + 1).removeO().expand()
            if expansion.has(s.nan, s.zoo, s.oo, -s.oo):
                return {"error": "seriesUnavailable"}
            for term in s.Add.make_args(expansion):
                coefficient, exponent = term.as_coeff_exponent(h)
                if coefficient.has(h) or not exponent.is_Integer or (exponent < 0 and not self.laurent):
                    return {"error": "seriesUnavailable"}
            left = s.series(shifted, h, 0, degree + 1, dir="-").removeO()
            if s.simplify(expansion - left) != 0:
                return {"error": "seriesUnavailable"}
        except (NotImplementedError, ValueError, s.PoleError):
            return {"error": "seriesUnavailable"}
        approximation = FinalExpression.coefficients(expansion, h).subs(h, x - center)
        response = result(approximation, [["expansionAt", "x=" + s.latex(center)]], preserve_form=True)
        return CurveSampler(x, center-2, center+2).attach(
            response, [("originalCurve", expr), ("approxCurve", approximation)])


class Maclaurin(LocalExpansion):
    fixed_zero = True


class Laurent(LocalExpansion):
    laurent = True


class Fourier(CalculusOperation):
    def execute(self, request):
        x = request.symbols.letters["x"]
        expr = self.expression(request)
        lo = real_value(request.parse(request.fields.get("lower", "-pi")))
        hi = real_value(request.parse(request.fields.get("upper", "pi")))
        order = int(request.fields.get("order", 3))
        if not 1 <= order <= 20 or not lo < hi:
            return {"error": "fourierRange"}
        length = hi - lo

        def coefficient(basis):
            return FinalExpression.simplify(2 * s.integrate(expr * basis, (x, lo, hi)) / length)

        a0 = coefficient(1)
        notes = [["coefficients", "a_0=" + s.latex(a0)]]
        total = a0 / 2
        for k in range(1, order + 1):
            phase = 2*s.pi*k*x/length
            a, b = coefficient(s.cos(phase)), coefficient(s.sin(phase))
            total += a*s.cos(phase) + b*s.sin(phase)
            notes.append(["", rf"a_{{{k}}}={s.latex(a)},\quad b_{{{k}}}={s.latex(b)}"])
        if total.has(s.Integral, s.nan, s.zoo, s.oo, -s.oo):
            return {"error": "seriesUnavailable"}
        return CurveSampler(x, lo, hi).attach(
            result(total, notes, preserve_form=True), [("originalCurve", expr), ("approxCurve", total)])
