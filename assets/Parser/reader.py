"""Accept arithmetic AST nodes only. Never execute the input as Python."""
import ast
import operator

import sympy as s

from .registry import FunctionEvaluator


class ASTReader(ast.NodeVisitor):
    BINARY = {
        ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
        ast.Div: operator.truediv, ast.Pow: operator.pow,
    }

    def __init__(self, evaluator: FunctionEvaluator, table, unit, guards):
        self.evaluator = evaluator
        self.table = table
        self.unit = unit
        self.guards = guards

    def read(self, expression):
        try:
            node = ast.parse(expression, mode="eval").body
        except SyntaxError as exc:
            raise ValueError("Invalid mathematical expression") from exc
        return self.visit(node)

    def generic_visit(self, node):
        raise ValueError(f"Unsupported expression: {type(node).__name__}")

    def visit_Constant(self, node):
        if type(node.value) not in (int, float):
            raise ValueError("Expected a number")
        return s.Rational(str(node.value))

    def visit_Name(self, node):
        if node.id not in self.table:
            raise ValueError(f"Unknown symbol: {node.id}")
        return self.table[node.id]

    def visit_UnaryOp(self, node):
        if isinstance(node.op, ast.USub):
            return -self.visit(node.operand)
        if isinstance(node.op, ast.UAdd):
            return self.visit(node.operand)
        return self.generic_visit(node)

    def visit_BinOp(self, node):
        op = type(node.op)
        if op not in self.BINARY:
            return self.generic_visit(node)
        left, right = self.visit(node.left), self.visit(node.right)
        if op is ast.Pow and right.is_number and abs(complex(right)) > 10000:
            raise ValueError("Exponent is too large")
        if self.guards is not None:
            if op is ast.Div:
                self.guards.append(s.Ne(right, 0))
            if op is ast.Pow:
                if right.is_negative:
                    self.guards.append(s.Ne(left, 0))
                if right.is_Rational and right.q % 2 == 0:
                    self.guards.append(left >= 0)
        return self.BINARY[op](left, right)

    def visit_Call(self, node):
        if not isinstance(node.func, ast.Name) or node.keywords:
            return self.generic_visit(node)
        args = [self.visit(arg) for arg in node.args]
        return self.evaluator.evaluate(node.func.id, args, self.unit, self.guards)
