import re
import sympy as s


class FinalExpression:
    """Reduce complete scalar answers while preserving the structure around them."""
    pending = (s.Integral, s.Limit, s.ConditionSet, s.Derivative, s.Sum, s.Product)
    reduction_errors = (ValueError, TypeError, NotImplementedError, ArithmeticError,
                        s.PolynomialError, RecursionError)

    @classmethod
    def compact_rational(cls, value):
        """Reduce sums inside products, roots and registered function arguments."""
        if not value.has(s.Add) or value.has(*cls.pending):
            return value
        try:
            return s.bottom_up(value, cls._shorter_sum)
        except cls.reduction_errors:
            return value

    @classmethod
    def _shorter_sum(cls, value):
        if not value.is_Add or value.has(s.Float):
            return value
        # Even a short input can represent a polynomial of very high degree.
        complexity = value.count_ops()
        if not 1 <= len(value.free_symbols) <= 3 or not 2 <= complexity <= 100:
            return value
        if any(not p.exp.is_Integer or abs(p.exp) > 32 for p in value.atoms(s.Pow)):
            return value
        try:
            if value.is_rational_function():
                candidate = s.factor(value)
                if candidate.count_ops() < complexity:
                    return candidate
        except cls.reduction_errors:
            pass
        return value

    @classmethod
    def coefficients(cls, value, variable):
        """Keep the requested powers of a polynomial or Laurent series."""
        terms = s.collect(value, variable, evaluate=False)
        return s.Add(*(cls.simplify(coefficient) * power for power, coefficient in terms.items()))

    @classmethod
    def simplify(cls, value):
        if isinstance(value, s.MatrixBase):
            return value.applyfunc(cls.simplify)
        if isinstance(value, (tuple, list)):
            return s.Tuple(*(cls.simplify(v) for v in value))
        if isinstance(value, (s.Tuple, s.FiniteSet, s.Union, s.Intersection, s.Complement, s.And, s.Or)):
            # Visit the defining expressions, never enumerate a solution set.
            args = tuple(cls.simplify(v) for v in value.args)
            return value if args == value.args else value.func(*args)
        if value is s.S.Reals:
            return value
        if isinstance(value, s.Interval):
            return s.Interval(cls.simplify(value.start), cls.simplify(value.end),
                              left_open=value.left_open, right_open=value.right_open)
        if isinstance(value, s.ImageSet):
            fn = value.lamda
            return s.ImageSet(s.Lambda(fn.signature, cls.simplify(fn.expr)), *value.base_sets)
        if getattr(value, 'is_Relational', False):
            return value.func(cls.simplify(value.lhs), cls.simplify(value.rhs), evaluate=False)
        if isinstance(value, s.Piecewise):
            return s.Piecewise(*[(cls.simplify(expr), condition) for expr, condition in value.args])
        if not isinstance(value, s.Expr) or value.is_Atom or isinstance(value, cls.pending):
            return value
        try:
            # Do not try to evaluate a pending operation again. Independent
            # parts of the answer can still be reduced.
            if value.has(*cls.pending):
                if value.is_Add or value.is_Mul:
                    pending, complete = s.sift(value.args, lambda arg: arg.has(*cls.pending), binary=True)
                    return value.func(cls.simplify(value.func(*complete)), *(cls.simplify(arg) for arg in pending))
                if value.is_Pow:
                    return value.func(*(cls.simplify(arg) for arg in value.args))
                return value
            # Avoid a full heuristic search on very high orders and large sums.
            if value.count_ops() > 300:
                return s.factor_terms(value)
            original = cls.compact_rational(value)
            value = s.simplify(original, doit=False)
            if value.is_Add:
                # Collect repeated symbolic coefficients, e.g. ax + bx + 1.
                for symbol in sorted(value.free_symbols, key=s.default_sort_key):
                    if sum(term.has(symbol) for term in value.args) < 2:
                        continue
                    candidate = s.collect(value, symbol)
                    if candidate.count_ops() < value.count_ops():
                        value = candidate
            if value != original:
                value = cls.compact_rational(value)
            return original if original.count_ops() < value.count_ops() else value
        except cls.reduction_errors:
            return value


def clipboard_text(value):
    if isinstance(value,s.MatrixBase):
        return '\n'.join('\t'.join(clipboard_text(v) for v in row) for row in value.tolist())
    value=s.sympify(value)
    text=s.sstr(value).replace('**','^')
    if value.has(s.I):text=re.sub(r'\bI\b','i',text)
    return text


def result(value, notes=(), suffix="", *, preserve_form=False):
    """Build a display payload without modifying the caller's notes."""
    if not preserve_form:
        value = FinalExpression.simplify(value)
    notes = list(notes)
    if value.has(*FinalExpression.pending):
        notes.append(["partial"])
    if getattr(value, "is_number", False) and value.is_finite and not value.is_Integer:
        notes.append(["approx", s.latex(value.evalf(10))])
    return dict(result=s.latex(value) + suffix,
                plain=clipboard_text(value) + suffix, notes=notes)
