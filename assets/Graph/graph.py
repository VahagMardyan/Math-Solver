import cmath
import math
from functools import lru_cache

import sympy as s

from ..Engine.engine import Operation, Request
from ..Engine.results import clipboard_text
from ..Parser import Angle, MathParser


class Graph(Operation):
    def execute(self, request: Request) -> dict:
        expr = request.expression()
        x = request.symbols.letters["x"]
        if expr.free_symbols - {x}:
            raise ValueError("Graph requires a function of x")
        axes = [1, 1]
        if request.unit == "deg":
            roles = {spec.function: spec.angle for spec in request.parser.registry.specs}
            angles = {roles.get(call.func) for call in expr.atoms(s.Function) if call.has(x)}
            if Angle.INPUT in angles:
                axes[0] = 60
            if Angle.OUTPUT in angles:
                axes[1] = 30
        return dict(result=s.latex(expr), plain=clipboard_text(expr), notes=[], graph=True, axes=axes)


class GraphSampler:
    def __init__(self, parser: MathParser):
        self.parser = parser
        self.evaluator = lru_cache(maxsize=4)(self._compile)

    def _compile(self, text, unit):
        x = self.parser.symbols.letters["x"]
        expr = self.parser.parse(text, unit=unit)
        if expr.free_symbols - {x}:
            raise ValueError("Graph requires a function of x")
        overrides = {
            "arg": lambda v: cmath.phase(v) if v else math.nan,
            "re": lambda v: v.real,
            "im": lambda v: v.imag,
            "conjugate": lambda v: v.conjugate(),
        }
        return s.lambdify(x, expr, [overrides, "math", "mpmath"])

    def points_for(self, expr, start, end, count, unit="rad"):
        fn = self.evaluator(expr, unit)
        points = []
        for i in range(count + 1):
            try:
                value = float(fn(start + (end - start) * i / count))
                points.append(value if math.isfinite(value) else None)
            except (ValueError, TypeError, ArithmeticError, NameError):
                points.append(None)
        return points
