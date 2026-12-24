from ..Engine.engine import Operation, Request
from ..Engine.results import FinalExpression, result


class ExpressionTransform(Operation):
    def __init__(self, transform, *, preserve_form=False):
        self._transform = transform
        self._preserve_form = preserve_form

    def execute(self, request: Request) -> dict:
        expression = request.expression()
        if self._preserve_form:
            expression = FinalExpression.simplify(expression)
        return result(self._transform(expression), preserve_form=self._preserve_form)
