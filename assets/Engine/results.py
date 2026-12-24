import re
import sympy as s


def clipboard_text(value):
    if isinstance(value,s.MatrixBase):
        return '\n'.join('\t'.join(clipboard_text(v) for v in row) for row in value.tolist())
    value=s.sympify(value)
    text=s.sstr(value).replace('**','^')
    if value.has(s.I):text=re.sub(r'\bI\b','i',text)
    return text


def result(value, notes=(), suffix=""):
    """Build a display payload without modifying the caller's notes."""
    notes = list(notes)
    if value.has(s.Integral, s.Limit, s.ConditionSet, s.Derivative, s.Sum, s.Product):
        notes.append(["partial"])
    if getattr(value, "is_number", False) and value.is_finite and not value.is_Integer:
        notes.append(["approx", s.latex(value.evalf(10))])
    return dict(result=s.latex(value) + suffix,
                plain=clipboard_text(value) + suffix, notes=notes)
