"""Small Boolean grammar for truth tables. No Python source evaluation."""
import itertools
import re
from dataclasses import dataclass


@dataclass(frozen=True)
class TruthTable:
    variables: tuple
    outputs: tuple

    @classmethod
    def build(cls, variables, expression):
        values = itertools.product((0, 1), repeat=len(variables))
        return cls(variables, tuple(int(expression(dict(zip(variables, row)))) for row in values))


class LogicParser:
    """Compile one expression into operations on a dictionary of input bits."""
    token = re.compile(r"\b(?:and|xor|not|or)\b|[a-z01~!¬'′&*∧^⊕|+∨()]")
    header = re.compile(r"([a-z])(?:\(([a-z](?:,[a-z])*)\))?=(.+)")
    precedence = {"|": 1, "+": 1, "∨": 1, "or": 1, "^": 2, "⊕": 2, "xor": 2,
                  "&": 3, "*": 3, "∧": 3, "and": 3}
    negations = ("~", "!", "¬", "not")

    def parse(self, text):
        source = text.lower().strip().replace("&&", "&").replace("||", "|")
        if "=" in source:
            head, body = source.split("=", 1)
            source = "".join(head.split()) + "=" + body
        declared = ()
        header = self.header.fullmatch(source)
        if header:
            if header[2]:
                declared = tuple(header[2].split(","))
            source = header[3]
        self.tokens = self.token.findall(source)
        if not self.tokens or len(self.tokens) > 256 or "".join(self.tokens) != "".join(source.split()):
            raise ValueError("Invalid logic input")
        used = {tok for tok in self.tokens if len(tok) == 1 and tok.isalpha()}
        variables = declared or tuple(sorted(used))
        if len(set(variables)) != len(variables) or not used.issubset(variables):
            raise ValueError("Invalid variable list")
        if len(variables) > 10:
            raise OverflowError("Too many variables")
        self.pos = 0
        expression = self.expression()
        if self.peek():
            raise ValueError("Extra token")
        return TruthTable.build(variables, expression)

    def peek(self):
        return self.tokens[self.pos] if self.pos < len(self.tokens) else ""

    def take(self):
        token = self.peek()
        self.pos += 1
        return token

    def atom(self):
        token = self.take()
        if token in self.negations:
            inner = self.atom()
            return lambda row: 1 - inner(row)
        if token == "(":
            fn = self.expression()
            if self.take() != ")":
                raise ValueError("Missing closing bracket")
        elif token in ("0", "1"):
            fn = lambda row: int(token)
        elif len(token) == 1 and token.isalpha():
            fn = lambda row: row[token]
        else:
            raise ValueError("Expected variable, constant or group")
        while self.peek() in ("'", "′"):
            self.take()
            fn = lambda row, child=fn: 1 - child(row)
        return fn

    def expression(self, minimum=1):
        left = self.atom()
        while self.peek() and self.peek() != ")":
            # Adjacent variables, as in AB or A(B+C), imply conjunction.
            strength = self.precedence.get(self.peek(), 3)
            if strength < minimum:
                break
            if self.peek() in self.precedence:
                self.take()
            right = self.expression(strength + 1)
            if strength == 3:
                left = lambda row, a=left, b=right: a(row) & b(row)
            elif strength == 2:
                left = lambda row, a=left, b=right: a(row) ^ b(row)
            else:
                left = lambda row, a=left, b=right: a(row) | b(row)
        return left
