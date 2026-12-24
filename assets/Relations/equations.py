import math

import sympy as s

from ..Engine.results import FinalExpression, clipboard_text


class NumericSolver:
    def seeds(self, request, n, complex_mode):
        raw = request.parser.plain(request.fields.get("seed", ""))
        if raw:
            start = [request.parse(u) for u in raw.split(",")]
            if len(start) != n or any(
                not a.is_number or not a.is_finite or (not complex_mode and not a.is_real)
                for a in start
            ):
                raise ValueError("Invalid seed")
            return [start]
        seeds = [[v * (1 + j/7) for j in range(n)] for v in (1, -1, 0, 3, -3, .3, -.3)]
        if n > 1:
            seeds.extend([[v * (-1)**j * (1 + j/5) for j in range(n)] for v in (1, -1)])
        if complex_mode:
            seeds.extend([[1 + sign*(j+1)*s.I for j in range(n)] for sign in (1, -1)])
        return seeds

    def solve(self, expressions, variables, request, complex_mode):
        symbols = set.union(*(f.free_symbols for f in expressions))
        if len(expressions) < len(variables) or symbols - set(variables):
            return {"error": "needNumbers"}
        n = len(variables)
        try:
            seeds = self.seeds(request, n, complex_mode)
        except Exception:
            return {"error": "badSeed"}
        roots = []
        for seed in seeds:
            try:
                sol = list(s.nsolve(expressions, variables, seed, prec=35,
                                    maxsteps=55, tol=1e-25))
                if not complex_mode:
                    if any(abs(complex(v).imag) > 1e-10 for v in sol):
                        continue
                    sol = list(map(s.re, sol))
                if any(v.is_finite is not True for v in sol):
                    continue
                subs = dict(zip(variables, sol))
                residuals = [abs(complex(f.evalf(25, subs=subs))) for f in expressions]
                if not all(math.isfinite(r) and r < 1e-10 for r in residuals):
                    continue
                if not any(max(abs(complex(a-b)) for a, b in zip(sol, old)) < 1e-8
                           for old in roots):
                    roots.append(sol)
            except Exception:
                # One initial value may fail to converge while others work.
                continue
        if not roots:
            return {"error": "noConvergence"}
        rows = [s.Tuple(*(v.evalf(12, chop=True) for v in row)) for row in roots]
        answer = s.FiniteSet(*(row[0] if n == 1 else row for row in rows))
        return dict(result=r"\approx " + s.latex(answer), plain="≈ " + clipboard_text(answer),
                    notes=[["vars", ", ".join(map(str, variables))], ["localRoots"]])


class EquationSolver:
    def __init__(self, numeric=None):
        self.numeric = numeric or NumericSolver()

    def solve(self, problem):
        request = problem.request
        equations = [request.parser.relation(item, unit=request.unit)
                     for item in problem.text.split(";") if item.strip()]
        if not equations or any(not isinstance(q, s.Equality) for q in equations):
            return {"error": "onlyEq"}
        try:
            variables = problem.variables(set.union(*(q.free_symbols for q in equations)))
        except ValueError:
            return {"error": "unknownError"}
        expressions = [q.lhs - q.rhs for q in equations]
        if not variables:
            if any(q.lhs.has(s.nan, s.zoo) or q.rhs.has(s.nan, s.zoo) for q in equations):
                return {"error": "invalid"}
            valid = all(s.simplify(f) == 0 for f in expressions)
            return {"message": "identityEq" if valid else "contradiction"}

        complex_mode = request.fields.get("domain") == "complex"
        method = request.fields.get("method", "auto")
        notes = [["vars", ", ".join(map(str, variables))]]
        if complex_mode:
            replacements = {v: s.Symbol(str(v)) for v in variables}
            variables = list(replacements.values())
            expressions = [f.xreplace(replacements) for f in expressions]
        if method != "numeric":
            try:
                answer = FinalExpression.simplify(self.exact(expressions, variables, complex_mode, notes))
                if answer.has(s.ConditionSet, s.nan, s.zoo):
                    raise ValueError("Unresolved equations")
                if isinstance(answer, s.FiniteSet) and answer.free_symbols.intersection(variables):
                    notes.append(["parametric"])
                notes.append(["complexDomain" if complex_mode else "realDomain"])
                return dict(result=s.latex(answer), plain=clipboard_text(answer), notes=notes)
            except Exception:
                if method != "auto":
                    return {"error": "noExact"}
        return self.numeric.solve(expressions, variables, request, complex_mode)

    @staticmethod
    def exact(expressions, variables, complex_mode, notes):
        if len(variables) == len(expressions) == 1:
            f, v = expressions[0], variables[0]
            if f.is_polynomial(v):
                expanded, factored = s.expand(f), s.factor(f)
                notes.append(["move", s.latex(expanded) + "=0"])
                if factored != expanded:
                    notes.append(["factor", s.latex(factored) + "=0"])
            return s.solveset(f, v, domain=s.S.Complexes if complex_mode else s.S.Reals)
        try:
            answer = s.linsolve(expressions, variables)
        except (ValueError, TypeError, s.polys.polyerrors.PolynomialError):
            answer = None
        if answer is None:
            answer = s.nonlinsolve(expressions, variables)
        if not isinstance(answer, s.FiniteSet):
            return answer

        valid = []
        for row in answer:
            if any(not isinstance(v, s.Expr) for v in row):
                raise ValueError("Non-scalar solution")
            if not complex_mode and any(v.is_real is False for v in row):
                continue
            subs = dict(zip(variables, row))
            residuals = [s.simplify(f.xreplace(subs)) for f in expressions]
            if any(r.is_zero is not True for r in residuals):
                if not all(r.is_number and r.equals(0) is True for r in residuals):
                    raise ValueError("Unverified solution")
            if not any(all(s.simplify(u-v) == 0 for u, v in zip(row, old)) for old in valid):
                valid.append(row)
        return s.FiniteSet(*valid)
