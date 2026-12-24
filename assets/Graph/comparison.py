"""Bounded real samples for offline multi-curve plots, independent of the renderer."""
import math

import sympy as s

from .compiler import CurveCompiler


def real_value(value):
    if value.free_symbols or value.is_finite is not True or value.is_real is not True:
        raise ValueError("Expected a finite real constant")
    if not math.isfinite(float(value)):
        raise ValueError("Outside the plotting range")
    return value


class CurveSampler:
    def __init__(self, variable, lo, hi, count=320):
        self.variable = variable
        self.lo, self.hi = float(lo), float(hi)
        self.count = count
        if not self.lo < self.hi or not math.isfinite(self.hi - self.lo):
            raise ValueError("Invalid interval")

    def sample(self, expression):
        if expression.free_symbols - {self.variable}:
            return []
        try:
            fn = CurveCompiler.compile(self.variable, expression)
        except (ValueError, TypeError, NotImplementedError, SyntaxError):
            return []
        values = []
        for i in range(self.count + 1):
            x = self.lo + (i / self.count) * (self.hi - self.lo)
            try:
                y = float(fn(x))
                values.append(y if math.isfinite(y) and abs(y) < 1e100 else None)
            except (ArithmeticError, TypeError, ValueError, NameError):
                values.append(None)
        return values

    def attach(self, response, curves, points=()):
        lines = []
        for label, expr in curves:
            values = self.sample(expr)
            if sum(v is not None for v in values) > 1:
                lines.append({"label": label, "values": values})
        if len(lines) == len(curves):
            response["plot"] = {"domain": [self.lo, self.hi], "curves": lines,
                                "points": [[float(x), float(y)] for x, y in points]}
        else:
            response.setdefault("notes", []).append(["plotUnavailable"])
        return response
