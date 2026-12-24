"""Fixed-width operations with separate logical and bitwise operators."""
import operator
import re


class WordExpression:
    tokens = re.compile(r">>>|<<<|>>|<<|&&|\|\||[&|~^!()\-+]|[0-9a-z]+", re.I)
    binary = {
        "or": (1, lambda a, b: int(bool(a or b))),
        "and": (2, lambda a, b: int(bool(a and b))),
        "|": (3, operator.or_), "^": (4, operator.xor), "&": (5, operator.and_)
    }
    shifts = {">>", "<<", ">>>", "<<<"}
    aliases = {"&&": "and", "||": "or", "not": "!", "xor": "^"}

    def __init__(self, width, read):
        self.width = width
        self.mask = (1 << width) - 1
        self.read = read

    def shift(self, value, op, count):
        if count < 0:
            raise ValueError("Negative shift count")
        count = min(count, self.width)
        if op[0] == "<":
            return (value << count) & self.mask
        if op == ">>>" and value & (1 << (self.width - 1)):
            value -= 1 << self.width
        return (value >> count) & self.mask

    def evaluate(self, source):
        parts = self.tokens.findall(source.lower())
        if len(parts) > 256 or "".join(parts) != "".join(source.lower().split()):
            raise ValueError("Invalid operator")
        self.parts = [self.aliases.get(part, part) for part in parts]
        self.pos = 0
        result = self.expression()
        if self.peek() is not None:
            raise ValueError("Unexpected token")
        return result

    def peek(self):
        return self.parts[self.pos] if self.pos < len(self.parts) else None

    def take(self):
        token = self.peek()
        if token is None:
            raise ValueError("Missing operand")
        self.pos += 1
        return token

    def operand(self):
        token = self.take()
        if token == "(":
            value = self.expression()
            if self.take() != ")":
                raise ValueError("Missing bracket")
            return value
        if token == "!":
            return int(not self.operand())
        if token == "~":
            return self.mask ^ self.operand()
        if token in ("+", "-"):
            token += self.take()
        value = self.read(token)
        if not -(1 << (self.width - 1)) <= value <= self.mask:
            raise OverflowError
        return value & self.mask

    def expression(self, minimum=1):
        left = self.operand()
        while self.peek() in self.binary or self.peek() in self.shifts:
            op = self.peek()
            if op in self.shifts:
                self.take()
                count = self.take()
                if not count.isdecimal():
                    raise ValueError("Expected decimal shift count")
                left = self.shift(left, op, int(count))
            else:
                precedence, operation = self.binary[op]
                if precedence < minimum:
                    break
                self.take()
                left = operation(left, self.expression(precedence + 1))
        return left
