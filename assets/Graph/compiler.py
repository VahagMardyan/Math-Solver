"""Numeric functions for the graph and the comparison plots."""
import cmath
import math

import mpmath
import sympy as s


class CurveCompiler:
    # Sample coordinates are floats, even at integer points. The math module's
    # factorial rejects them. mpmath uses the Gamma(x+1) continuation.
    functions = {
        "arg": lambda v: cmath.phase(v) if v else math.nan,
        "re": lambda v: v.real,
        "im": lambda v: v.imag,
        "conjugate": lambda v: v.conjugate(),
        "factorial": mpmath.factorial,
        "binomial": mpmath.binomial,
        "FallingFactorial": mpmath.ff,
    }

    @classmethod
    def compile(cls, variable, expression):
        return s.lambdify(variable, expression, [cls.functions, "math", "mpmath"])
