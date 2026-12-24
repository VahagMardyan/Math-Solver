from ..Engine.engine import Operation
from .truth_table import LogicParser
from .karnaugh import KarnaughMap


class BooleanAlgebra(Operation):
    def __init__(self, parser=LogicParser, minimizer=KarnaughMap):
        self.parser = parser
        self.minimizer = minimizer

    def execute(self, request):
        try:
            table = self.parser().parse(request.fields["text"])
        except OverflowError:
            return {"error": "logic.size"}
        except (ValueError, RecursionError):
            return {"error": "logic.syntax"}
        variables = [v.upper() for v in table.variables]
        data = {"truth": {"variables": variables, "outputs": table.outputs}}
        if len(variables) > 6:
            return {**data, "message": "logic.tableOnly"}
        grid = self.minimizer(table)
        groups = grid.minimum()
        plain = " or ".join(g.expression(variables) for g in groups) or "0"
        latex = r" \lor ".join(g.expression(variables, True) for g in groups) or "0"
        return {**data, "result": latex, "plain": plain, "kmap": grid.layout(groups)}
