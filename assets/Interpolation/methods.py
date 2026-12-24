"""Exact interpolation strategies. Piecewise fits extend the outer segments on request."""
from abc import ABC, abstractmethod
from dataclasses import dataclass

import sympy as s

from ..Engine.engine import Operation
from ..Engine.results import FinalExpression, result
from ..Graph.comparison import CurveSampler, real_value


@dataclass(frozen=True)
class Nodes:
    x: tuple
    y: tuple
    derivatives: tuple

    @classmethod
    def read(cls, request, hermite):
        rows = request.fields["points"]
        if not 2 <= len(rows) <= 12:
            raise ValueError("Expected 2 to 12 nodes")
        data = []
        for row in rows:
            if len(row) < (3 if hermite else 2):
                raise ValueError("Incomplete node")
            data.append(tuple(real_value(request.parse(value)) for value in row[:3 if hermite else 2]))
        data.sort(key=lambda row: row[0])
        x, y = zip(*[row[:2] for row in data])
        if not all(a < b for a, b in zip(x, x[1:])):
            raise ValueError("Duplicate abscissas")
        return cls(x, y, tuple(row[2] for row in data) if hermite else ())


class Method(ABC):
    @abstractmethod
    def polynomial(self, nodes, x):
        """Construct the expression in x."""


class PiecewiseMethod(Method):
    def polynomial(self, nodes, x):
        pieces = list(self.segments(nodes, x))
        return s.Piecewise(*[(s.expand(expr), x <= nodes.x[i+1] if i+1 < len(pieces) else True)
                             for i, expr in enumerate(pieces)])

    @abstractmethod
    def segments(self, nodes, x):
        """Yield an expression for each interval."""


class Linear(PiecewiseMethod):
    def segments(self, nodes, x):
        a, b = nodes.x, nodes.y
        for i in range(len(a)-1):
            yield b[i] + (b[i+1]-b[i])*(x-a[i])/(a[i+1]-a[i])


class Lagrange(Method):
    @staticmethod
    def basis(knots, i, x):
        return s.prod((x-t)/(knots[i]-t) for j, t in enumerate(knots) if j != i)

    def polynomial(self, nodes, x):
        return s.expand(sum(y * self.basis(nodes.x, i, x) for i, y in enumerate(nodes.y)))


class Newton(Method):
    def polynomial(self, nodes, x):
        knots, values = nodes.x, nodes.y
        total, factor = values[0], s.S.One
        for k in range(1, len(knots)):
            values = [(b-a)/(knots[i+k]-knots[i])
                      for i, (a, b) in enumerate(zip(values, values[1:]))]
            factor *= x - knots[k-1]
            total += factor * values[0]
        return s.expand(total)


class UnevenSpacing(ValueError):
    pass


class ForwardNewton(Method):
    direction = 1

    def polynomial(self, nodes, x):
        knots, values = nodes.x[::self.direction], nodes.y[::self.direction]
        h = knots[1]-knots[0]
        if any(s.simplify(b-a-h) != 0 for a, b in zip(knots, knots[1:])):
            raise UnevenSpacing()
        t = (x-knots[0])/h
        total, factor = values[0], s.S.One
        for k in range(1, len(knots)):
            values = [b-a for a, b in zip(values, values[1:])]
            factor *= (t-k+1)/k
            total += factor * values[0]
        return s.expand(total)


class BackwardNewton(ForwardNewton):
    direction = -1


class Hermite(Lagrange):
    def polynomial(self, nodes, x):
        total = s.S.Zero
        for i, (t, y, slope) in enumerate(zip(nodes.x, nodes.y, nodes.derivatives)):
            basis = self.basis(nodes.x, i, x)
            derivative = basis.diff(x).subs(x, t)
            total += ((1 - 2*(x-t)*derivative)*y + (x-t)*slope)*basis**2
        return s.expand(total)


class NaturalSpline(PiecewiseMethod):
    def segments(self, nodes, x):
        knots, y = nodes.x, nodes.y
        n = len(knots)
        widths = [b-a for a, b in zip(knots, knots[1:])]
        slopes = [(b-a)/h for a, b, h in zip(y, y[1:], widths)]
        # Tridiagonal solve for the second derivatives, with zero endpoint curvature.
        diagonal = [s.S.One] * n
        curvature = [s.S.Zero] * n
        for i in range(1, n-1):
            left, right = widths[i-1], widths[i]
            ratio = left / diagonal[i-1]
            diagonal[i] = 2*(left+right) - (ratio*left if i > 1 else 0)
            curvature[i] = 6*(slopes[i]-slopes[i-1]) - ratio*curvature[i-1]
        for i in range(n-2, 0, -1):
            curvature[i] = (curvature[i] - widths[i]*curvature[i+1])/diagonal[i]
        for i, h in enumerate(widths):
            a, b = (knots[i+1]-x)/h, (x-knots[i])/h
            yield a*y[i] + b*y[i+1] + h**2/6 * (
                (a**3-a)*curvature[i] + (b**3-b)*curvature[i+1])


class Interpolation(Operation):
    def __init__(self, methods=None):
        self.methods = methods or {
            "linear": Linear(), "lagrange": Lagrange(), "newton": Newton(),
            "forward": ForwardNewton(), "backward": BackwardNewton(),
            "hermite": Hermite(), "spline": NaturalSpline()
        }

    def execute(self, request):
        fields = request.fields
        primary = fields.get("method", "lagrange")
        compare = fields.get("compare")
        names = [primary] + ([compare] if compare and compare != primary else [])
        if not all(name in self.methods for name in names):
            return {"error": "invalid"}
        try:
            nodes = Nodes.read(request, "hermite" in names)
        except (ValueError, TypeError, IndexError):
            return {"error": "nodeError"}
        left, right = nodes.x[0], nodes.x[-1]
        x = request.symbols.letters["x"]
        target = real_value(request.parse(fields["at"])) if fields.get("at") else None
        outside = target is not None and not left <= target <= right
        if outside and not fields.get("extrapolate"):
            return {"error": "outsideNodes"}
        curves, notes = [], []
        if outside:
            notes.append(["extrapolated"])
        for name in names:
            try:
                expr = self.methods[name].polynomial(nodes, x)
            except UnevenSpacing:
                return {"error": "spacingRequired"}
            label = "interp." + name
            curves.append((label, expr))
            if name != primary:
                notes.append([label, s.latex(FinalExpression.simplify(expr))])
            if target is not None:
                value = FinalExpression.simplify(expr.subs(x, target))
                notes.append([label, rf"P({s.latex(target)})={s.latex(value)}"])
        if outside:
            left, right = min(left, target), max(right, target)
        response = result(curves[0][1], notes)
        return CurveSampler(x, left, right).attach(response, curves, zip(nodes.x, nodes.y))
