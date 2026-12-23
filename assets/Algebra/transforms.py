from ..Engine.engine import Operation, Request
from ..Engine.results import result


class ExpressionTransform(Operation):
    def __init__(self, transform):
        self._transform = transform

    def execute(self, request: Request) -> dict:
        return result(self._transform(request.expression()))
