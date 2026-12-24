import sympy as s

from ..Engine.engine import Operation, Request
from ..Engine.results import FinalExpression, clipboard_text


class ComplexNumber(Operation):
    TRANSFORMS = {
        "rect": lambda z: z, "re": s.re, "im": s.im, "conj": s.conjugate,
        "mod": s.Abs, "recip": lambda z: s.simplify(1 / z),
    }

    def execute(self, request: Request) -> dict:
        value = request.expression()
        if value.has(s.nan, s.zoo, s.oo, -s.oo):
            return {"error": "undefinedZ"}
        real, imag = s.expand_complex(value).as_real_imag()
        z = FinalExpression.simplify(real) + s.I * FinalExpression.simplify(imag)
        op = request.fields.get("operation", "rect")
        if op in ("phase", "polar", "recip") and z.is_zero:
            return {"error": "undefinedZ"}

        notes = []
        if op in ("phase", "polar"):
            angle = s.arg(z)
            if request.unit == "deg":
                angle *= 180 / s.pi
            answer = s.Tuple(s.Abs(z), angle) if op == "polar" else angle
            notes.append(["polarInfo" if op == "polar" else "angleInfo", "", request.unit.upper()])
        elif op == "roots":
            degree = int(request.fields["degree"])
            if not 1 <= degree <= 24:
                return {"error": "rootRange"}
            answer = self.roots(z, degree)
        else:
            answer = self.TRANSFORMS[op](z)

        if op != "rect":
            answer = FinalExpression.simplify(answer)
        if not answer.free_symbols and op != "polar" and answer.has(s.Pow, s.pi, s.exp):
            approx = (answer.evalf(10) if isinstance(answer, s.Expr)
                      else s.FiniteSet(*(v.evalf(10) for v in answer)))
            if approx != answer:
                notes.append(["approx", s.latex(approx)])
        return dict(result=s.latex(answer), plain=clipboard_text(answer), notes=notes)

    @staticmethod
    def roots(z, degree):
        if z.is_zero:
            return s.FiniteSet(0)
        radius = s.Abs(z) ** (s.S.One / degree)
        phase = s.arg(z)
        values = [radius * s.exp(s.I * (phase + 2*s.pi*k) / degree) for k in range(degree)]
        if degree <= 6 and not z.free_symbols:
            values = [s.expand_complex(v) for v in values]
        return s.FiniteSet(*values)
