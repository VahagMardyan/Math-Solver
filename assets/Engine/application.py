"""Composition root and JSON interface for the offline worker."""
import json

import sympy as s

from .engine import MathEngine
from ..Algebra.complex_numbers import ComplexNumber
from ..Algebra.substitution import Calculate
from ..Algebra.polynomials import CompleteSquare, PartialFractions, PolynomialDivision, PrimeFactors
from ..Algebra.transforms import ExpressionTransform
from ..Calculus.operations import Derivative, DifferentialEquation, Integral, Limit
from ..Calculus.differential import DifferentialSystem, ImplicitDerivative, InitialValueProblem
from ..Conversion.quantities import ConvertQuantity
from ..Conversion.operation import BaseConverter
from ..Logic.operation import BooleanAlgebra
from ..Graph.graph import Graph, GraphSampler
from ..Interpolation.methods import Interpolation
from ..Matrices.operations import LegacyMatrixOperation, MatrixOperation
from ..Parser import DEFAULT_PARSER
from ..Relations.solver import RelationSolver
from ..Series.expansions import Fourier, Laurent, LocalExpansion, Maclaurin
from ..Series.sequences import Aggregate, Convergence, PowerSeries


def default_operations(graphs=None):
    relations = RelationSolver()
    legacy = LegacyMatrixOperation()
    return {
        "calc": Calculate(),
        "constants": Calculate(),
        "currency": ConvertQuantity(),
        "unitConversion": ConvertQuantity(),
        "boolean": BooleanAlgebra(),
        "baseConverter": BaseConverter(),
        "expand": ExpressionTransform(s.expand, preserve_form=True),
        "factor": ExpressionTransform(s.factor, preserve_form=True),
        "primeFactors": PrimeFactors(),
        "completeSquare": CompleteSquare(),
        "partialFractions": PartialFractions(),
        "polyDivide": PolynomialDivision(),
        "implicit": ImplicitDerivative(),
        "cauchy": InitialValueProblem(),
        "odeSystem": DifferentialSystem(),
        "taylor": LocalExpansion(),
        "maclaurin": Maclaurin(),
        "fourier": Fourier(),
        "laurent": Laurent(),
        "powerSeries": PowerSeries(),
        "summation": Aggregate(s.Sum),
        "product": Aggregate(s.Product),
        "convergence": Convergence(),
        "interpolation": Interpolation(),
        "trig": ExpressionTransform(s.trigsimp),
        "solve": relations,
        "system": relations,
        "complex": ComplexNumber(),
        "diff": Derivative(),
        "integral": Integral(),
        "limit": Limit(),
        "ode": DifferentialEquation(),
        "graph": Graph(graphs),
        "matrix": MatrixOperation(),
        "det": legacy,
        "inv": legacy,
        "rref": legacy,
    }


class SolverApplication:
    def __init__(self, engine: MathEngine, graphs=None):
        self.engine = engine
        self.graphs = graphs or GraphSampler(engine.parser)

    @classmethod
    def build(cls, parser=DEFAULT_PARSER):
        graphs = GraphSampler(parser)
        return cls(MathEngine(default_operations(graphs), parser), graphs)

    def solve_input(self, raw):
        fields = json.loads(raw)
        if fields["mode"] != "matrix" and len(raw) > 18000:
            raise ValueError("Input too long")
        return json.dumps(self.engine.solve(fields))

    def sample(self, expr, start, end, count, unit="rad"):
        return json.dumps(self.graphs.points_for(expr, start, end, count, unit))

    def function_names(self):
        return json.dumps({spec.name: spec.aliases for spec in self.engine.parser.registry.specs})


application = SolverApplication.build()
solve_input = application.solve_input
sample = application.sample
