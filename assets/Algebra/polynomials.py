"""Exact arithmetic and univariate polynomial operations."""
from abc import abstractmethod

import sympy as s

from ..Engine.engine import Operation
from ..Engine.results import result


class PrimeFactors(Operation):
    def execute(self, request):
        value = request.expression()
        if not value.is_Integer or value == 0:
            return {"error": "integerRequired"}
        if abs(value) > 10**12:
            return {"error": "factorRange"}
        terms = sorted(s.factorint(abs(value)).items())
        latex = [str(p) if k == 1 else f"{p}^{{{k}}}" for p, k in terms]
        plain = [str(p) if k == 1 else f"{p}^{k}" for p, k in terms]
        sign = "-" if value < 0 else ""
        return {"result": sign + (r"\cdot ".join(latex) or "1"),
                "plain": sign + ("*".join(plain) or "1"), "notes": []}


class PolynomialOperation(Operation):
    @abstractmethod
    def transform(self, request, expression, x):
        """Return the result for the selected polynomial variable."""

    def execute(self, request):
        x = request.symbols.letters[request.fields.get("variable", "x")]
        try:
            return self.transform(request, request.expression(), x)
        except (s.PolynomialError, s.CoercionFailed, ZeroDivisionError):
            return {"error": "invalidPolynomial"}


class CompleteSquare(PolynomialOperation):
    def transform(self, request, expression, x):
        poly = s.Poly(expression, x)
        if poly.degree() != 2:
            return {"error": "quadraticRequired"}
        a, b, c = poly.all_coeffs()
        return result(a * (x + s.cancel(b / (2*a)))**2 + s.cancel(c - b**2/(4*a)))


class PartialFractions(PolynomialOperation):
    def transform(self, request, expression, x):
        if not expression.is_rational_function(x):
            return {"error": "rationalRequired"}
        return result(s.apart(expression, x))


class PolynomialDivision(PolynomialOperation):
    def transform(self, request, expression, x):
        divisor = request.parse(request.fields["divisor"])
        if divisor.is_zero:
            return {"error": "zeroError"}
        q, r = s.Poly(expression, x).div(s.Poly(divisor, x))
        q, r = q.as_expr(), r.as_expr()
        return {"result": rf"Q={s.latex(q)},\quad R={s.latex(r)}",
                "plain": f"Q = {q}, R = {r}".replace("**", "^"),
                "notes": [["divisionIdentity", r"P=DQ+R"]]}
