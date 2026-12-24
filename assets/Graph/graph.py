import math
from dataclasses import dataclass
from functools import cached_property, lru_cache

import sympy as s

from ..Engine.engine import Operation, Request
from ..Engine.results import FinalExpression, clipboard_text
from ..Parser import Angle, MathParser
from .analysis import FunctionStudy
from .comparison import real_value
from .compiler import CurveCompiler


class GraphRange:
    """A null pair requests both infinities. A missing pair requests automatic scaling."""

    @staticmethod
    def endpoint(request, text, direction):
        value = request.parse(text.lower() if text.lower().lstrip("+-−") in ("inf", "infinity", "oo") else text)
        if value == direction * s.oo:
            return None
        number = float(real_value(value))
        if not math.isfinite(number * 1e5):
            raise ValueError("Outside the plotting range")
        return number

    @classmethod
    def read(cls, request):
        limits = [str(request.fields.get(name, "")).strip() for name in ("xMin", "xMax")]
        if not any(limits):
            return None
        if not all(limits):
            raise ValueError("Both x bounds are required")
        lo, hi = (cls.endpoint(request, text, direction) for text, direction in zip(limits, (-1, 1)))
        # JSON has no infinity. Position distinguishes a left from a right open end.
        if lo is None or hi is None:
            return [lo, hi]
        width = hi - lo
        # Leave enough floating-point resolution for the grid and the offscreen buffer.
        if (not math.isfinite(width) or width <= 0 or
                width <= 16384 * max(math.ulp(lo), math.ulp(hi)) or
                not math.isfinite(1 / width) or not math.isfinite(max(abs(lo), abs(hi)) + width)):
            raise ValueError("Invalid graph range")
        return [lo, hi]


@dataclass(frozen=True)
class Curve:
    """The original formula and its domain survive display simplification."""
    expression: s.Expr
    guards: tuple

    @cached_property
    def display(self):
        return FinalExpression.simplify(self.expression)


class GraphExpressions:
    """A semicolon separates curves. Commas remain part of function calls."""
    maximum = 7

    @classmethod
    def parse(cls, parser, text, unit):
        sources = parser.plain(text).split(";")
        if len(sources) > cls.maximum or not all(sources):
            raise ValueError("Expected one to seven graph expressions")
        x = parser.symbols.letters["x"]
        curves = []
        for source in sources:
            guards = []
            expr = parser.parse_normalized(source.removeprefix("y="), unit=unit, guards=guards)
            if expr.free_symbols - {x} or any(g.free_symbols - {x} for g in guards):
                raise ValueError("Graph requires a function of x")
            curves.append(Curve(expr, tuple(g for g in guards if g is not s.true)))
        return tuple(curves)


class Graph(Operation):
    def __init__(self, sampler=None):
        self.sampler = sampler

    def execute(self, request: Request) -> dict:
        text = request.fields["text"]
        try:
            bounds = GraphRange.read(request)
        except (TypeError, ValueError, ArithmeticError):
            return {"error": "graphRangeError"}
        reuse = bool(request.fields.get("keepCurves") and self.sampler is not None
                     and self.sampler.active == (text, request.unit))
        if reuse:
            curves = self.sampler.curves
        else:
            try:
                curves = GraphExpressions.parse(request.parser, text, request.unit)
            except (TypeError, ValueError, ArithmeticError):
                return {"error": "graphInputError"}
            if self.sampler is not None:
                self.sampler.prepare(text, request.unit, curves)
        x = request.symbols.letters["x"]
        axes = [1, 1]
        if request.unit == "deg":
            roles = {spec.function: spec.angle for spec in request.parser.registry.specs}
            angles = {roles.get(call.func) for curve in curves
                      for call in curve.expression.atoms(s.Function) if call.has(x)}
            if Angle.INPUT in angles:
                axes[0] = 60
            if Angle.OUTPUT in angles:
                axes[1] = 30
        # Sample the original functions so simplifying a label never fills a hole.
        display = [curve.display for curve in curves]
        labels = [s.latex(expr) for expr in display]
        studies = [FunctionStudy.analyze(curve, x) for curve in curves]
        return dict(result=r";\quad ".join(labels), plain="; ".join(map(clipboard_text, display)),
                    notes=[], graph=True, axes=axes, curves=labels, bounds=bounds, reused=reuse,
                    analysis=studies)


class GraphSampler:
    def __init__(self, parser: MathParser):
        self.parser = parser
        self.evaluator = lru_cache(maxsize=2 * GraphExpressions.maximum)(self._compile)
        self.active = None

    def prepare(self, text, unit, curves):
        # Reuse this calculation's draws during pan/zoom. A new solve replaces them.
        self.functions = tuple(map(self.evaluator, curves))
        self.curves = curves
        self.active = (text, unit)

    def _compile(self, curve):
        x = self.parser.symbols.letters["x"]
        fn = CurveCompiler.compile(x, curve.expression)
        if not curve.guards:
            return fn
        valid = CurveCompiler.compile(x, s.And(*curve.guards))
        return lambda point: fn(point) if valid(point) else math.nan

    def points_for(self, expr, start, end, count, unit="rad"):
        if self.active != (expr, unit):
            self.prepare(expr, unit, GraphExpressions.parse(self.parser, expr, unit))
        grid = [start + (end - start) * (i / count) for i in range(count + 1)]
        rows = [self._sample(fn, grid) for fn in self.functions]
        # Single-curve clients already consume a flat array.
        return rows[0] if len(rows) == 1 else rows

    @staticmethod
    def _sample(fn, grid):
        points = []
        for x in grid:
            try:
                value = float(fn(x))
                points.append(value if math.isfinite(value) else None)
            except (ValueError, TypeError, ArithmeticError, NameError):
                points.append(None)
        return points
