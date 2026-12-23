"""Select an equation or inequality strategy after normalizing notation."""
from dataclasses import dataclass

from ..Engine.engine import Operation, Request
from .equations import EquationSolver
from .inequalities import InequalitySolver


@dataclass(frozen=True)
class RelationProblem:
    request: Request
    text: str

    def variables(self, symbols):
        raw = self.request.parser.plain(self.request.fields.get("variables", "")).strip()
        if not raw:
            return sorted(symbols, key=str)
        selected = []
        registry = self.request.symbols
        for key in raw.split(","):
            variable = registry.letters.get(key, registry.names.get(key))
            if variable not in symbols or variable in selected:
                raise ValueError("Unknown or repeated variable")
            selected.append(variable)
        return selected


class RelationSolver(Operation):
    def __init__(self, equations=None, inequalities=None):
        self.equations = equations or EquationSolver()
        self.inequalities = inequalities or InequalitySolver()

    def execute(self, request: Request) -> dict:
        problem = RelationProblem(request, request.text)
        if any(op in problem.text for op in ("<", ">", "!=")):
            return self.inequalities.solve(problem)
        return self.equations.solve(problem)
