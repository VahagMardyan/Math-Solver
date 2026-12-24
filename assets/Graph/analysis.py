"""Exact real-variable analysis. A missing property denotes an undecided result."""
import math
from functools import lru_cache

import sympy as s
from sympy.calculus.util import continuous_domain, function_range, periodicity

from ..Engine.results import FinalExpression


def parts(domain):
    if domain == s.S.EmptySet:
        return ()
    pieces = domain.args if isinstance(domain, s.Union) else (domain,)
    if not all(isinstance(piece, (s.Interval, s.FiniteSet)) for piece in pieces):
        raise ValueError("Unresolved real intervals")
    return pieces


def roots(expr, x, domain):
    if not expr.has(x):
        if expr.is_zero is False:
            return ()
        raise ValueError("Not a discrete zero set")
    values = s.solveset(expr, x, domain=domain)
    if values == s.S.EmptySet:
        return ()
    if not isinstance(values, s.FiniteSet) or len(values) > 32 or values.has(s.CRootOf):
        raise ValueError("No finite explicit partition")
    return tuple(sorted(values.args))


def interior(a, b):
    if a is -s.oo:
        return s.S.Zero if b is s.oo else b - 1
    return a + 1 if b is s.oo else (a + b) / 2


class SignChart:
    """On each continuous interval, split at every zero before testing a sign."""

    def __init__(self, expr, x, domain, period, derivative=False):
        self.positive = self.negative = s.S.EmptySet
        self.maxima, self.minima = [], []
        if expr.is_zero:
            self.zeros = domain
            return
        zeros = roots(expr, x, domain)
        self.zeros = s.FiniteSet(*zeros)
        left, right, intervals = {}, {}, {True: [], False: []}
        for part in parts(domain):
            if isinstance(part, s.FiniteSet):
                continue
            points = [part.start, *(p for p in zeros if part.start < p < part.end), part.end]
            for a, b in zip(points, points[1:]):
                value = expr.subs(x, interior(a, b))
                if not (value.is_positive or value.is_negative):
                    raise ValueError("Unknown sign")
                right[a] = left[b] = value.is_positive
                intervals[value.is_positive].append(s.Interval.open(a, b))

        # Adjacent like-signed derivative intervals form a single strictly
        # monotone interval even across a stationary point (e.g. x cubed).
        if derivative and period and domain.contains(0) is s.true and period in left:
            left[s.S.Zero] = left[period]
        for p in right.keys() & left.keys():
            if domain.contains(p) is not s.true:
                continue
            if left[p] != right[p]:
                (self.maxima if left[p] else self.minima).append(p)
        for positive in (True, False):
            spans = intervals[positive]
            if derivative:
                spans.extend(s.FiniteSet(p) for p in right.keys() & left.keys()
                             if left[p] == right[p] == positive and domain.contains(p) is s.true)
            else:
                for part in parts(domain):
                    if isinstance(part, s.FiniteSet):
                        ends = part.args
                    else:
                        ends = [v for v in (part.start, part.end) if part.contains(v) is s.true]
                    for p in ends:
                        if p not in zeros:
                            value = expr.subs(x, p)
                            if value.is_positive is None:
                                raise ValueError("Unknown boundary value")
                            if value.is_positive == positive:
                                spans.append(s.FiniteSet(p))
            span = s.Union(*spans)
            if positive:
                self.positive = span
            else:
                self.negative = span


class FunctionStudy:
    """Study the entire real domain, using one exact cycle for periodic curves."""

    def __init__(self, curve, x):
        self.x, self.source = x, curve.expression
        self.expr, self.guards = curve.display, curve.guards
        self.period = None
        self.data = {'markers': []}

    @staticmethod
    @lru_cache(maxsize=28)
    def analyze(curve, x):
        study = FunctionStudy(curve, x)
        try:
            study.run()
        except Exception:
            # An unsupported domain must not prevent drawing this or other curves.
            pass
        return study.data

    def cycle(self):
        x, f = self.x, self.expr
        if not f.has(x) or f.is_rational_function(x):
            return None
        period = periodicity(f, x)
        if not period or period.is_positive is not True:
            return None
        # SymPy may supply a multiple of the fundamental period, e.g. sin(x)^2.
        for divisor in (4, 3, 2):
            candidate = period / divisor
            if s.trigsimp(f.subs(x, x + candidate) - f) == 0:
                period = candidate
                break
        if any(q.subs(x, x + period) != q for q in self.guards):
            return None
        return period

    def real_domain(self):
        x = self.x
        domain = s.Interval(0, self.period) if self.period else s.S.Reals
        if self.source.has(s.I) and self.source.is_real is not True:
            raise ValueError("Complex curve")
        if not self.source.has(x):
            if self.source.is_real is not True or self.source.is_finite is not True:
                return s.S.EmptySet
        else:
            domain = continuous_domain(self.source, x, domain)
        for q in self.guards:
            if q is s.false:
                return s.S.EmptySet
            if isinstance(q, s.Unequality):
                domain -= s.solveset(q.lhs - q.rhs, x, domain=domain)
            else:
                domain = domain.intersect(s.solve_univariate_inequality(q, x, relational=False))
        parts(domain)
        return domain

    def interval_text(self, span):
        T = self.period
        if not T or span.is_empty:
            return s.latex(span)
        if span == s.Interval(0, T):
            return s.latex(s.S.Reals)
        # Join adjacent parts on either side of a period boundary.
        pieces = list(parts(span))
        first = next((p for p in pieces if p.inf == 0), None)
        last = next((p for p in pieces if p.sup == T), None)
        if first is not None and last is not None and first != last and span.contains(0) is s.true:
            pieces.remove(last)
            pieces.append(s.imageset(s.Lambda(self.x, self.x-T), last))
            span = s.Union(*pieces)
        elif span.contains(0) is s.true:
            span -= s.FiniteSet(T)
        body = s.latex(span)
        if isinstance(span, s.Union):
            body = r"\left(" + body + r"\right)"
        return body + r" + k T"

    def parity(self):
        x, f = self.x, self.expr
        reflected = s.imageset(s.Lambda(x, (self.period or 0) - x), self.domain)
        if reflected != self.domain:
            return 'neither'
        if f.is_zero:
            return 'both'
        other = f.subs(x, -x)
        if FinalExpression.simplify(other - f) == 0:
            return 'even'
        if FinalExpression.simplify(other + f) == 0:
            return 'odd'
        # Only say neither if both identities have counterexamples.
        for point in (1, 2, s.S.Half, s.pi / 4):
            if self.domain.contains(point) is s.true:
                a, b = f.subs(x, point), other.subs(x, point)
                if (a-b).is_zero is False and (a+b).is_zero is False:
                    return 'neither'
        return None

    def points(self, name, xs):
        pairs = []
        for x in sorted(xs):
            if self.period and x == self.period:
                continue
            y = FinalExpression.simplify(self.expr.subs(self.x, x))
            pairs.append(s.Tuple(x, y))
            if y.is_real and y.is_finite and all(math.isfinite(float(v)) for v in (x, y)):
                self.data['markers'].append(dict(kind=name, x=float(x), y=float(y)))
        text = r"\left\{" + ", ".join(map(s.latex, pairs)) + r"\right\}" if pairs else r"\emptyset"
        if self.period and pairs:
            text += r" + (k T,0)"
        self.data[name] = text

    def signs(self, order):
        x, f, domain = self.x, self.expr, self.domain
        expr = FinalExpression.simplify(f.diff(x, order)) if order else f
        if order:
            if expr.has(s.DiracDelta, s.sign):
                if f.func != s.Abs or not f.args[0].diff(x, 2).is_zero:
                    raise ValueError("Non-smooth derivative")
                # |ax+b| has the same slope sign as a(ax+b), away from the cusp.
                prefix = s.latex(expr) if order == 1 else "0"
                self.data['derivative' if order == 1 else 'secondDerivative'] = (
                    prefix + r",\quad " + s.latex(f.args[0]) + r"\ne 0")
                expr = f.args[0] * f.args[0].diff(x) if order == 1 else s.S.Zero
            else:
                self.data['derivative' if order == 1 else 'secondDerivative'] = s.latex(expr)
            if expr.has(s.Derivative) or expr.count_ops() > 55:
                raise ValueError("Unresolved derivative")
            if not expr.is_polynomial(x):
                # Exclude undefined points in the interior, never join across a pole.
                smooth = continuous_domain(expr, x, domain)
                if domain.interior - smooth != s.S.EmptySet:
                    raise ValueError("Non-smooth interval")
        chart = SignChart(expr, x, domain, self.period, derivative=bool(order))
        up, down = [('positive', 'negative'), ('increasing', 'decreasing'),
                    ('convex', 'concave')][order]
        self.data[up] = self.interval_text(chart.positive)
        self.data[down] = self.interval_text(chart.negative)
        if order == 0:
            if isinstance(chart.zeros, s.FiniteSet):
                self.points('zeros', chart.zeros.args)
            else:
                self.data['zeros'] = self.interval_text(chart.zeros)
        elif order == 1:
            self.points('maxima', chart.maxima)
            self.points('minima', chart.minima)
            if not self.period and any(p.sup == s.oo or p.inf == -s.oo
                                       for span in (chart.positive, chart.negative) for p in parts(span)):
                self.data['periodicity'] = 'aperiodic'
        else:
            self.points('inflections', chart.maxima + chart.minima)

    def run(self):
        x, f = self.x, self.expr
        # Limit automatic analysis to expressions with tractable partitions.
        if self.source.count_ops() > 45 or any(p.exp.is_number and p.exp.is_real
                                              and abs(p.exp) > 16 for p in self.source.atoms(s.Pow)):
            return
        self.period = self.cycle()
        self.domain = domain = self.real_domain()
        self.data['domain'] = self.interval_text(domain)
        if domain.is_empty:
            self.data['range'] = s.latex(domain)
            return
        if isinstance(domain, s.FiniteSet):
            values = s.FiniteSet(*(f.subs(x, v) for v in domain.args))
            self.data['range'] = s.latex(FinalExpression.simplify(values))
        if self.period:
            self.data['period'] = s.latex(self.period)
            self.data['repeat'] = float(self.period)
        elif not f.has(x) and domain == s.S.Reals:
            self.data['periodicity'] = 'anyPeriod'
        elif domain != s.S.Reals or f.is_rational_function(x):
            self.data['periodicity'] = 'aperiodic'
        try:
            self.data['parity'] = self.parity()
        except Exception:
            pass
        for order in range(3):
            try:
                self.signs(order)
            except Exception:
                continue
        if 'range' not in self.data and ('increasing' in self.data or not f.has(x)):
            values = function_range(f, x, domain) if f.has(x) else s.FiniteSet(f)
            if not values.has(s.ConditionSet):
                self.data['range'] = s.latex(FinalExpression.simplify(values))
