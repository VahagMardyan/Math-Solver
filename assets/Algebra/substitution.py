"""Evaluate calculator bindings locally and retain the functions used before simplification."""
import sympy as s

from ..Engine.engine import Operation, Request
from ..Engine.results import result


class FunctionTrace:
    """Decorate the parser's evaluator for a single calculation, including nested calls."""

    def __init__(self, parser):
        self.registry = parser.registry
        self.evaluator = parser.evaluator
        self.functions = {}

    def evaluate(self, name, args, unit, guards):
        value = self.evaluator.evaluate(name, args, unit, guards)
        key = self.registry.resolve(name).name
        if key == "multifact" and args[1] in (1, 2):
            key = "factorial" if args[1] == 1 else "doublefact"
        entry = self.functions.setdefault(key, {"name": key})
        if key == "gamma" and args[0].is_Integer and 1 <= args[0] <= 100:
            if "integer" not in entry:
                entry.update(integer=int(args[0]), value=str(value))
        return value


class Substitution:
    """Read each right-hand side in the original scope, then bind all symbols together."""

    def __init__(self, request, evaluator):
        self.parser = request.parser
        self.unit = request.unit
        self.evaluator = evaluator

    def parse(self, source, bindings=None):
        return self.parser.parse_normalized(
            source, unit=self.unit, bindings=bindings, evaluator=self.evaluator
        )

    @staticmethod
    def clauses(text):
        start = depth = 0
        for i, char in enumerate(text):
            if char == "(":
                depth += 1
            elif char == ")":
                depth -= 1
                if depth < 0:
                    raise ValueError("Unmatched parenthesis")
            elif depth == 0 and char in ",;":
                yield text[start:i]
                start = i + 1
        if depth:
            raise ValueError("Unmatched parenthesis")
        yield text[start:]

    def assignments(self, text):
        bindings = {}
        for clause in self.clauses(text):
            name, separator, source = clause.partition("=")
            symbol = self.parser.symbols.names.get(name)
            if (not separator or not source or "=" in source or not isinstance(symbol, s.Symbol)
                    or name == "π" or symbol in bindings):
                raise ValueError("Expected a unique variable assignment")
            bindings[symbol] = self.parse(source)
        return bindings


class Calculate(Operation):
    def execute(self, request: Request) -> dict:
        expression, separator, assignments = request.text.partition(";")
        trace = FunctionTrace(request.parser)
        substitution = Substitution(request, trace)
        try:
            bindings = substitution.assignments(assignments) if separator else {}
        except (ValueError, TypeError, ArithmeticError):
            return {"error": "invalidSubstitution"}
        # Bind inputs before evaluating calls, including numeric-only functions such as comb.
        value = substitution.parse(expression, bindings)
        response = result(s.simplify(value))
        if trace.functions:
            response["functions"] = list(trace.functions.values())
        return response
