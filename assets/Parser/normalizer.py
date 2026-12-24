"""Convert editor notation to plain expressions without evaluating user input."""
import re

from .registry import FunctionRegistry
from .symbols import SymbolRegistry


class LatexNormalizer:
    COMMANDS = {
        "ne": "!=", "neq": "!=", "le": "<=", "ge": ">=", "leq": "<=", "geq": ">=",
        "leqslant": "<=", "geqslant": ">=", "times": "*", "cdot": "*",
        "div": "/", "infty": "oo", "pi": "pi", "imaginaryI": "i",
    }
    TRANSLATION = str.maketrans({
        "≤": "<=", "≥": ">=", "≠": "!=", "∞": "oo", "×": "*", "÷": "/", "−": "-",
        "²": "^2", "³": "^3", "′": "'", "″": "''",
    })

    def __init__(self, functions: FunctionRegistry, symbols: SymbolRegistry):
        self.functions = functions
        self.symbols = symbols

    def _italic(self, match):
        return "".join(self.symbols.ITALIC.get(c, c) for c in match[1])

    def _operator(self, match):
        name = match[1]
        if name not in self.functions:
            raise ValueError(f"Unknown operator: {name}")
        return name

    def _word(self, match):
        name = match[1]
        if name in self.functions and match[2]:
            return name
        return self.symbols.greek.get(name, name)

    def _simple_call(self, match):
        name, argument = match.groups()
        if name in self.functions and name not in self.symbols.greek:
            return f"{name}({argument})"
        return match[0]

    def command(self, name):
        if name in self.COMMANDS:
            return self.COMMANDS[name]
        # \gamma is the variable even before a parenthesis. gamma(x) is a call.
        if name in self.symbols.greek:
            return self.symbols.greek[name]
        if name in self.functions:
            return name
        raise ValueError(f"Unknown LaTeX command: {name}")

    def normalize(self, source):
        source = source.translate(self.TRANSLATION).replace("**", "^")
        source = source.replace(r"\mathit{\pi}", "letterPi")
        source = re.sub(r"\b(?:infinity|inf)\b", "oo", source)
        source = re.sub(r"\\mathit\{([A-Za-zΑ-Ωα-ω]+)\}", self._italic, source)
        source = re.sub(r"\\mathrm\{(\w+)\}", r"\1", source)
        source = re.sub(r"\\(?:m?left|m?right|displaystyle|,|!|;|:| )", "", source)
        source = re.sub(r"\\operatorname\{(\w+)\}", self._operator, source)
        source = source.replace(r"^{\prime\prime}", "''").replace(r"^{\prime}", "'")
        source = source.replace(r"\prime", "'")
        # Only a single, unambiguous argument can omit its parentheses.
        source = re.sub(
            r"(?<![A-Za-z])([A-Za-z]+)\s+(pi|[a-zA-Zα-ωΑ-Ω]|\d+(?:\.\d+)?)(?=\s*(?:$|[+\-),;=<>]))",
            self._simple_call, source
        )
        source = re.sub(r"(?<!\\)\b([a-z]+)\b(?=(\s*[({])?)", self._word, source)
        return LatexCursor(source, self.command).read()


class LatexCursor:
    """A fresh cursor per input keeps recursive groups local to one parse."""

    def __init__(self, source, command):
        self.tokens = re.findall(r"\\[a-zA-Z]+|[^\s]", source)
        self.pos = 0
        self.command = command

    def read(self, stop=None):
        result = []
        while self.pos < len(self.tokens):
            if self.tokens[self.pos] == stop:
                self.pos += 1
                return "".join(result)
            result.append(self.atom())
        if stop is not None:
            raise ValueError(f"Expected {stop}")
        return "".join(result)

    def atom(self):
        if self.pos == len(self.tokens):
            raise ValueError("Missing LaTeX argument")
        token = self.tokens[self.pos]
        self.pos += 1
        if token == "{":
            return "(" + self.read("}") + ")"
        if token in ("}", "]"):
            raise ValueError("Unmatched delimiter")
        if token in (r"\frac", r"\dfrac", r"\tfrac"):
            numerator, denominator = self.atom(), self.atom()
            return f"(({numerator})/({denominator}))"
        if token == r"\sqrt":
            if self.pos < len(self.tokens) and self.tokens[self.pos] == "[":
                self.pos += 1
                index = self.read("]")
                return f"(({self.atom()})^(1/({index})))"
            return "sqrt(" + self.atom() + ")"
        if token.startswith("\\"):
            return self.command(token[1:])
        return token
