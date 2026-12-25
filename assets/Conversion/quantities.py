"""Convert scalar expressions with exact scale ratios and optional offsets."""
import sympy as s

from ..Engine.engine import Operation


def scale(spec):
    factor, offset = spec if isinstance(spec, list) else (spec, 0)
    return s.Rational(factor), s.Rational(offset)


class ConvertQuantity(Operation):
    def execute(self, request):
        if request.fields.get("rateError"):
            return {"error": request.fields["rateError"]}
        value = request.expression()
        if not (value.is_number and value.is_real and value.is_finite):
            return {"error": "invalid"}
        if request.mode == "currency":
            def per_unit(spec):
                return s.Rational(spec[0]) / int(spec[1]) if isinstance(spec, list) else s.S.One
            a, b = map(per_unit, request.fields["scales"])
            x = y = 0
        else:
            (a, x), (b, y) = map(scale, request.fields["scales"])
        converted = (value + x) * a / b - y
        target = request.fields["target"]
        number = converted if converted.is_Integer else converted.evalf(12)
        plain = s.sstr(number, full_prec=False)
        return {"result": s.latex(number) + r"\,\text{" + target + "}",
                "plain": plain + " " + target}
