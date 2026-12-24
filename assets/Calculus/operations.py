"""Calculus operations. Only completed intermediate orders become step notes."""
from abc import abstractmethod

import sympy as s
from ..Engine.engine import Operation, Request

from ..Engine.results import FinalExpression, result


class InvalidBounds(ValueError):
    pass


class CalculusOperation(Operation):
    """Expose removable singularities before differentiating, integrating or taking limits."""

    @staticmethod
    def expression(request):
        expr = request.expression()
        if len(expr.atoms(s.factorial, s.factorial2)) > 1:
            expr = s.simplify(expr)
        # Small fixed lower indices give polynomials. Keep large or symbolic
        # orders compact instead of constructing a long product.
        polynomials = {}
        for term in expr.atoms(s.binomial):
            n, k = term.args
            if k.is_Integer and 0 <= k <= 30:
                polynomials[term] = s.FallingFactorial(n, k) / s.factorial(k)
        return expr.xreplace(polynomials)


class RepeatedCalculus(CalculusOperation):
    """Template Method for successive orders, with the final result shown first."""

    def execute(self, request: Request) -> dict:
        original = self.expression(request)
        steps = []
        try:
            for order, (variable, value) in enumerate(self.orders(request, original), 1):
                steps.append((order, variable, value))
        except InvalidBounds:
            return {"error": "boundsError"}
        if not steps:
            raise ValueError("At least one order is required")
        _, _, value = steps.pop()
        notes = [["step", s.latex(FinalExpression.compact_rational(v)), f"{i} ({name})"]
                 for i, name, v in reversed(steps)]
        return self.finish(request, original, value, notes)

    @abstractmethod
    def orders(self, request, value):
        """Yield each successive (variable, expression) in calculation order."""
        raise NotImplementedError

    def finish(self, request, original, value, notes):
        return result(value, notes)


class Derivative(RepeatedCalculus):
    def orders(self, request, value):
        n = int(request.fields["order"])
        if not 1 <= n <= 1000:
            raise ValueError("Invalid derivative order")
        variable = request.symbols.letters[request.fields["variable"]]
        for _ in range(n):
            if value != 0:
                value = s.diff(value, variable)
            yield variable, value


class Integral(RepeatedCalculus):
    def orders(self, request, value):
        specs = request.fields["limits"]
        if not 1 <= len(specs) <= 12:
            raise ValueError("Invalid integral order")
        for name, lo, hi in specs:
            variable = request.symbols.letters[name]
            if bool(lo) != bool(hi):
                raise InvalidBounds
            if lo:
                lower, upper = request.parse(lo), request.parse(hi)
                if variable in lower.free_symbols | upper.free_symbols:
                    raise InvalidBounds
                value = s.integrate(value, (variable, lower, upper))
            else:
                value = s.integrate(value, variable)
            yield variable, value

    def finish(self, request, original, value, notes):
        specs = request.fields["limits"]
        v = request.symbols.letters[specs[-1][0]]
        suffix = ""
        if not specs[-1][1] and not value.has(s.Integral):
            if len(specs) == 1 and not original.free_symbols - {v}:
                suffix = "+C"
            elif all(item == [specs[0][0], "", ""] for item in specs) and not original.free_symbols - {v}:
                suffix = "".join("+C_{%d}" % (k + 1) + (s.latex(v**k) if k else "")
                                 for k in range(len(specs)))
            else:
                notes.append(["particular"])
        elif any(not spec[1] for spec in specs):
            notes.append(["particular"])
        return result(value, notes, suffix)


class Limit(CalculusOperation):
    @classmethod
    def one_sided(cls, expr, variable, point, direction):
        # Min and Max are continuous on the extended reals when every
        # argument has a definite limit, including nested median formulas.
        if expr.func in (s.Min, s.Max):
            values = [cls.one_sided(arg, variable, point, direction) for arg in expr.args]
            if all(v.is_extended_real is True and not v.has(s.AccumBounds, s.Limit)
                   for v in values):
                return expr.func(*values)
        pending = s.Limit(expr, variable, point, dir=direction)
        try:
            return pending.doit(deep=False)
        except (NotImplementedError, ValueError, TypeError, s.PoleError):
            # A valid symbolic function may not have a known asymptotic rule.
            return pending

    def execute(self, request: Request) -> dict:
        expr = self.expression(request)
        x = request.symbols.letters["x"]
        point = request.parse(request.fields["param"])
        right = self.one_sided(expr, x, point, "-" if point == s.oo else "+")
        if point.is_finite:
            left = self.one_sided(expr, x, point, "-")
            if left.has(s.Limit) or right.has(s.Limit):
                return result(s.Limit(expr, x, point, dir="+-"))
            if left != right:
                left, right = map(FinalExpression.simplify, (left, right))
                if left != right:
                    return dict(message="dne", notes=[["left", s.latex(left)], ["right", s.latex(right)]])
        return result(right)


class DifferentialEquation(Operation):
    def execute(self, request: Request) -> dict:
        equation = request.parser.relation(request.fields["text"], ode=True, unit=request.unit)
        return result(s.dsolve(equation, request.symbols.y_of_x), [["odeInfo"]])
