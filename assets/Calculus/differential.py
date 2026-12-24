"""Implicit differentiation, initial value problems and coupled ODEs."""
import re

import sympy as s

from ..Engine.engine import Operation
from ..Engine.results import result


class ImplicitDerivative(Operation):
    def execute(self, request):
        x, y = (request.symbols.letters[request.fields.get(key, default)]
                for key, default in (("variable", "x"), ("dependent", "y")))
        equation = request.parser.relation(request.fields["text"], unit=request.unit)
        if x == y or not isinstance(equation, s.Equality):
            return {"error": "implicitRequired"}
        expr = equation.lhs - equation.rhs
        denominator = s.diff(expr, y)
        if denominator == 0:
            return {"error": "implicitRequired"}
        answer = s.simplify(-s.diff(expr, x) / denominator)
        notes = [["slopeFormula", r"\frac{d%s}{d%s}=-\frac{F_{%s}}{F_{%s}}" %
                  (s.latex(y), s.latex(x), s.latex(x), s.latex(y))]]
        if denominator.is_zero is not False:
            notes.append(["conditionSpan", s.latex(s.Ne(denominator, 0))])
        return result(answer, notes)


class DifferentialProblem:
    """Only the existing arithmetic parser reads expressions inside equations and ICs."""
    def __init__(self, request, names):
        self.request = request
        self.x = request.symbols.letters["x"]
        self.functions = {name: s.Function(name)(self.x) for name in names}
        self.parser = request.parser

    def equation(self, source):
        # Accept y and y(x), including the corresponding derivative notation.
        source = re.sub(r"([yzwu]'*)\(x\)", r"\1", source)
        parts = source.split("=")
        if len(parts) != 2 or not all(parts):
            raise ValueError("Expected an equation")
        symbols = {}
        for name, fn in self.functions.items():
            symbols[name] = fn
            for order in (1, 2):
                symbols["d" * order + name] = fn.diff(self.x, order)
        sides = [self.parser.parse_normalized(part, unit=self.request.unit,
                                              ode_symbols=symbols) for part in parts]
        return s.Eq(*sides, evaluate=False)

    def conditions(self, text):
        conditions = {}
        initial = None
        for clause in text.split(";") if text else ():
            match = re.fullmatch(r"([yzwu])('*)\(([^=]+)\)=([^=]+)", clause)
            if not match or match[1] not in self.functions or len(match[2]) > 1:
                raise ValueError("Invalid initial condition")
            fn = self.functions[match[1]]
            point, value = (self.parser.parse_normalized(v, unit=self.request.unit)
                            for v in match.groups()[2:])
            if any(v.free_symbols or v.is_finite is not True for v in (point, value)):
                raise ValueError("Expected finite constants")
            if point.is_real is not True or (initial is not None and s.simplify(point-initial) != 0):
                raise ValueError("Initial conditions must use a single real point")
            initial = point
            target = (fn.diff(self.x) if match[2] else fn).subs(self.x, point)
            if target in conditions:
                raise ValueError("Repeated initial condition")
            conditions[target] = value
        return conditions


class InitialValueProblem(Operation):
    system = False

    def execute(self, request):
        lines = request.text.split(";")
        source = request.parser.plain(request.fields.get("conditions", ""))
        if not self.system and len(lines) > 1 and not source:
            source = ";".join(lines[1:])
            lines = lines[:1]
        names = list(dict.fromkeys(re.findall(r"([yzwu])'", ";".join(lines))))
        if self.system:
            if len(names) < 2 or len(names) != len(lines):
                return {"error": "systemSyntax"}
        elif names != ["y"] or len(lines) != 1:
            return {"error": "cauchySyntax"}
        problem = DifferentialProblem(request, names)
        try:
            equations = [problem.equation(line) for line in lines]
            functions = list(problem.functions.values())
            try:
                conditions = problem.conditions(source)
            except ValueError:
                return {"error": "systemSyntax" if self.system else "cauchySyntax"}
            if not self.system:
                order = s.ode_order(equations[0], functions[0])
                if not order or len(conditions) != order or order == 1 and "'" in source:
                    return {"error": "cauchySyntax"}
            solution = s.dsolve(equations if self.system else equations[0],
                                functions if self.system else functions[0],
                                ics=conditions or None)
        except (NotImplementedError, ValueError, TypeError, KeyError, ArithmeticError):
            return {"error": "differentialFailed"}
        if solution is None or isinstance(solution, (list, tuple)) and not solution:
            return {"error": "differentialFailed"}
        if isinstance(solution, (list, tuple)):
            solution = s.Tuple(*[s.Tuple(*v) if isinstance(v, list) else v for v in solution])
        return result(solution)


class DifferentialSystem(InitialValueProblem):
    system = True
