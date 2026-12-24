import re

import sympy as s

from ..Engine.results import FinalExpression


class LinearRegion:
    """Eliminate the last coordinate first, retaining back-substitution bounds."""

    def solve(self, conditions, variables):
        rows = []
        for q in conditions:
            f = s.expand(q.lhs - q.rhs)
            if not f.is_polynomial(*variables) or s.Poly(f, *variables).total_degree() > 1:
                raise ValueError("Nonlinear region")
            if q.rel_op == "!=":
                raise ValueError("Disjoint region")
            if q.rel_op in (">", ">="):
                f = -f
            rows.append((f, q.rel_op in ("<", ">")))
            if q.rel_op == "==":
                rows.append((-f, False))

        bounds = []
        for variable in reversed(variables):
            rows, intervals = self.eliminate(rows, variable)
            if not intervals:
                continue
            if variable == variables[0]:
                span = s.Intersection(*(q.as_set() for q in intervals))
                if span == s.S.EmptySet:
                    return s.latex(span)
                if span != s.S.Reals:
                    bounds.append(s.latex(variable) + r"\in " + s.latex(FinalExpression.simplify(span)))
            else:
                bounds.append(s.latex(FinalExpression.simplify(s.And(*intervals))))
        for f, strict in rows:
            if not bool(f < 0 if strict else f <= 0):
                return s.latex(s.S.EmptySet)
        return r"\quad ".join(reversed(bounds)) or s.latex(s.S.Reals ** len(variables))

    @staticmethod
    def eliminate(rows, variable):
        low, high, remaining = [], [], []
        for f, strict in rows:
            coefficient = f.coeff(variable)
            if coefficient == 0:
                remaining.append((f, strict))
                continue
            bound = s.expand(variable - f / coefficient)
            if coefficient.is_positive:
                high.append((bound, strict))
            elif coefficient.is_negative:
                low.append((bound, strict))
            else:
                raise ValueError("Unknown coefficient sign")
        if len(low) * len(high) + len(remaining) > 300:
            raise ValueError("Too many constraints")
        for lower, left_strict in low:
            for upper, right_strict in high:
                remaining.append((s.expand(lower - upper), left_strict or right_strict))
        intervals = [variable > v if strict else variable >= v for v, strict in low]
        intervals.extend(variable < v if strict else variable <= v for v, strict in high)
        return list(dict.fromkeys(remaining)), intervals


class InequalitySolver:
    def __init__(self, region=None):
        self.region = region or LinearRegion()

    def solve(self, problem):
        request = problem.request
        if request.fields.get("domain") == "complex":
            return {"error": "realOnly"}
        groups = []
        symbols = set()
        for item in problem.text.strip().rstrip(";").split(";"):
            parts = re.split(r"(<=|>=|!=|=|<|>)", item)
            if len(parts) < 3 or any(not v.strip() for v in parts[::2]):
                return {"error": "ineqSyntax"}
            guards = []
            values = [request.parser.parse_normalized(t, unit=request.unit, guards=guards)
                      for t in parts[::2]]
            for value in values + guards:
                symbols.update(value.free_symbols)
            for i, op in enumerate(parts[1::2]):
                relation = request.parser.RELATIONS[op](values[i], values[i + 1])
                groups.append([relation, *guards])
        try:
            variables = problem.variables(symbols)
            if set(variables) != symbols:
                return {"error": "allVars"}
        except ValueError:
            return {"error": "unknownError"}

        try:
            if any(s.false in group for group in groups):
                return dict(result=s.latex(s.S.EmptySet), notes=[["noOverlap"]])
            clean = [[q for q in group if q != s.true] for group in groups]
            flat = [q for group in clean for q in group]
            if any(len(q.free_symbols) > 1 for q in flat):
                return dict(result=self.region.solve(flat, variables), notes=[["region"]])
            return self.intersections(clean, variables)
        except Exception:
            return {"error": "ineqUnsupported"}

    @staticmethod
    def interval(q, variable):
        f = q.lhs - q.rhs
        if q.rel_op in ("==", "!="):
            solution = s.solveset(f, variable, domain=s.S.Reals)
            if q.rel_op == "!=":
                solution = s.S.Reals - solution
        else:
            if f.has(s.sin, s.cos, s.tan, s.cot, s.sec, s.csc):
                if s.periodicity(f, variable) not in (None, 0):
                    raise ValueError("Periodic inequality")
            solution = s.solve_univariate_inequality(q, variable, relational=False)
        if solution.has(s.ConditionSet):
            raise ValueError("Unresolved interval")
        return solution

    def intersections(self, groups, variables):
        notes = []
        spans = {v: s.S.Reals for v in variables}
        for i, group in enumerate(groups, 1):
            part = {v: s.S.Reals for v in variables}
            for q in group:
                if not q.free_symbols:
                    if not bool(q.doit()):
                        return dict(result=s.latex(s.S.EmptySet), notes=[])
                    continue
                v, = q.free_symbols
                part[v] = part[v].intersect(self.interval(q, v))
            for v, span in part.items():
                spans[v] = spans[v].intersect(span)
                if len(groups) > 1 and (span != s.S.Reals or len(variables) == 1):
                    notes.append(["conditionSpan", s.latex(v) + r"\in " + s.latex(FinalExpression.simplify(span)), str(i)])
        if any(span == s.S.EmptySet for span in spans.values()):
            notes.append(["noOverlap"])
            return dict(result=s.latex(s.S.EmptySet), plain="∅", notes=notes)
        if not variables:
            return {"message": "identityEq"}
        spans = {v: FinalExpression.simplify(span) for v, span in spans.items()}
        result = r"\quad ".join(s.latex(v) + r"\in " + s.latex(spans[v]) for v in variables)
        if len(groups) > 1:
            notes.append(["intersect"])
        plain = "  ".join(str(v) + " ∈ " + s.pretty(spans[v], use_unicode=True) for v in variables)
        return dict(result=result, plain=plain, notes=notes)
