"""Sums, products, convergence and intervals of real power series."""
from abc import abstractmethod

import sympy as s

from ..Engine.engine import Operation
from ..Engine.results import result
from ..Graph.comparison import real_value
from .criteria import ConvergenceTests


class SequenceEvaluator:
    """Keep index-dependent factorials symbolic until the index is bound."""

    def __init__(self, parser, index):
        self.parser, self.index = parser, index

    def evaluate(self, name, args, unit, guards):
        if any(arg.has(self.index) for arg in args):
            spec = self.parser.registry.resolve(name)
            key = spec.name
            spec.validate(len(args))
            if key == "factorial" or key == "multifact" and args[1] == 1:
                return s.factorial(args[0])
            if key == "comb":
                return s.binomial(*args)
        return self.parser.evaluator.evaluate(name, args, unit, guards)


class Sequence:
    def __init__(self, request, source=None):
        name = request.fields.get("variable", "n")
        original = request.symbols.letters[name]
        self.index = s.Symbol(name, integer=True)
        # An explicitly selected index shadows constants only inside the term.
        token = "pi" if name == "π" else name
        bindings = {original: self.index, request.symbols.names[token]: self.index}
        self.guards = []
        self.term = request.parser.parse_normalized(
            request.text if source is None else request.parser.plain(source),
            unit=request.unit, bindings=bindings,
            evaluator=SequenceEvaluator(request.parser, self.index), guards=self.guards)
        self.lower = request.parse(request.fields.get("lower", "1"))

    def undefined(self, upper):
        # Convergence tests ignore finitely many terms. Check rational poles first,
        # including factors cancelled during simplification of the input.
        if self.term.subs(self.index, self.lower).has(s.zoo, s.nan, s.oo, -s.oo):
            return True
        for guard in self.guards:
            if guard is s.false:
                return True
            if isinstance(guard, s.Unequality):
                factor = guard.lhs - guard.rhs
                if factor.free_symbols == {self.index} and factor.is_polynomial(self.index):
                    poly = s.Poly(factor, self.index)
                    if poly.domain.is_ZZ or poly.domain.is_QQ:
                        if any(root.is_Integer and self.lower <= root <= upper for root in poly.ground_roots()):
                            return True
        return False

    def convergence(self, term=None):
        term = self.term if term is None else term
        if term.free_symbols - {self.index}:
            return "seriesUnknown"
        try:
            test = s.Sum(term, (self.index, self.lower, s.oo)).is_convergent()
        except (NotImplementedError, ValueError, TypeError, ArithmeticError, s.PoleError):
            return "seriesUnknown"
        if test in (True, False):
            return "seriesConverges" if test else "seriesDiverges"
        return "seriesUnknown"


class SequenceOperation(Operation):
    bounded = False

    def execute(self, request):
        seq = Sequence(request)
        upper = request.parse(request.fields.get("upper", "inf")) if self.bounded else s.oo
        if not seq.lower.is_Integer or (upper != s.oo and (not upper.is_Integer or upper < seq.lower)):
            return {"error": "sequenceBounds"}
        if seq.undefined(upper):
            return {"error": "undefinedTerm"}
        return self.evaluate(request, seq, upper)

    @abstractmethod
    def evaluate(self, request, seq, upper):
        """Evaluate a validated sequence."""


class Aggregate(SequenceOperation):
    bounded = True

    def __init__(self, operation):
        self.operation = operation

    def evaluate(self, request, seq, upper):
        expression = self.operation(seq.term, (seq.index, seq.lower, upper))
        value = expression.doit()
        if upper == s.oo and value.has(s.Product) and seq.term.is_rational_function(seq.index):
            # Some telescoping products simplify only with a finite symbolic bound.
            bound = s.Dummy("N", positive=True, integer=True)
            partial = s.product(s.factor(seq.term), (seq.index, seq.lower, bound))
            if not partial.has(s.Product):
                try:
                    value = s.limit(partial, bound, s.oo)
                except (ValueError, NotImplementedError, s.PoleError):
                    pass
        if value.has(s.nan, s.zoo):
            return {"error": "undefinedTerm"}
        return result(value, [["seriesExpression", s.latex(expression)]])


class Convergence(SequenceOperation):
    def __init__(self, tests=None):
        self.tests = tests or ConvergenceTests()

    def evaluate(self, request, seq, upper):
        expression = s.Sum(seq.term, (seq.index, seq.lower, s.oo))
        response = self.tests.evaluate(seq, request)
        if "notes" in response:
            response["notes"].append(["seriesExpression", s.latex(expression)])
        return response


class PowerSeries(SequenceOperation):
    def evaluate(self, request, seq, upper):
        n, a = seq.index, seq.term
        center = real_value(request.parse(request.fields.get("center", "0")))
        if a.free_symbols - {n} or n.name == "x" or seq.lower < 0:
            return {"error": "coefficientRequired"}
        x = request.symbols.letters["x"]
        expression = s.Sum(a * (x-center)**n, (n, seq.lower, s.oo))
        notes = [["seriesExpression", s.latex(expression)]]
        try:
            # A limit suffices when it exists. An oscillating ratio alone proves nothing.
            growth = s.S.Zero if a == 0 else s.limit(s.Abs(a)**(1/n), n, s.oo)
            if growth.is_nonnegative is not True and growth != s.oo:
                return {"message": "seriesUnknown", "notes": notes}
            radius = s.oo if growth == 0 else s.simplify(1/growth)
        except (ValueError, TypeError, NotImplementedError, s.PoleError):
            return {"message": "seriesUnknown", "notes": notes}
        if radius == s.oo:
            interval = s.S.Reals
        elif radius == 0:
            interval = s.FiniteSet(center)
        else:
            ends = [seq.convergence(s.simplify(a * dx**n)) for dx in (-radius, radius)]
            if "seriesUnknown" in ends:
                return result(radius, [["radius", "R=" + s.latex(radius)], *notes, ["endpointsUnknown"]])
            interval = s.Interval(center-radius, center+radius,
                                  left_open=ends[0] == "seriesDiverges",
                                  right_open=ends[1] == "seriesDiverges")
        return {"result": rf"R={s.latex(radius)},\quad x\in {s.latex(interval)}",
                "plain": f"R = {radius}, x in {interval}", "notes": notes}
