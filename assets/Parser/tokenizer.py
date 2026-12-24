"""Recognize registered calls, postfix operators and implicit products."""
import re

from .registry import FunctionRegistry
from .symbols import SymbolRegistry


class Tokenizer:
    NUMBER = r"(?:\d+(?:\.\d*)?|\.\d+)"

    def __init__(self, functions: FunctionRegistry, symbols: SymbolRegistry):
        self.functions = functions
        self.patterns = {}
        for ode in (False, True):
            names = set(symbols.table(ode)) | set(functions)
            alternatives = "|".join(map(re.escape, sorted(names, key=len, reverse=True)))
            if ode:
                alternatives = r"[yzwu]'{1,2}|" + alternatives
            self.patterns[ode] = re.compile(
                rf"{self.NUMBER}|{alternatives}|\*\*|[()+*/!,\-]"
            )

    def scan(self, text, ode):
        text = "".join(text.split()).replace("^", "**").replace("π", "pi")
        pattern = self.patterns[ode]
        pos = 0
        while pos < len(text):
            match = pattern.match(text, pos)
            if not match:
                raise ValueError(f"Unexpected symbol at {pos}: {text[pos]}")
            token = match.group()
            yield "d" * (len(token)-1) + token[0] if token.endswith("'") else token
            pos = match.end()

    def explicit_products(self, text, table, ode=False):
        tokens = list(self.scan(text, ode))
        if "**" in tokens:
            tokens = FunctionPowers(self.functions).rewrite(tokens)
        if "!" in tokens:
            tokens = FactorialNotation(self.functions).rewrite(tokens)
        result = []
        previous = None
        for token in tokens:
            number = token[0].isdigit() or token[0] == "."
            if previous == "function" and token != "(":
                raise ValueError("Expected '(' after function name")
            if previous in ("number", "value") and (
                number or token in table or token in self.functions or token == "("
            ):
                if number and previous == "number":
                    raise ValueError("Invalid number")
                result.append("*")
            result.append(token)
            if token in self.functions:
                previous = "function"
            elif token in table or token == ")":
                previous = "value"
            else:
                previous = "number" if number else None
        if previous == "function":
            raise ValueError("Missing function argument")
        return "".join(result)


class FunctionPowers:
    """Move the power in sin²(x) or sin^{2}(x) after the complete call."""

    def __init__(self, functions):
        self.functions = functions

    def rewrite(self, tokens):
        result, closing = [], {}
        depth = i = 0
        while i < len(tokens):
            token = tokens[i]
            i += 1
            if token in self.functions and tokens[i:i+1] == ["**"]:
                i += 1
                grouped = tokens[i:i+1] == ["("]
                i += int(grouped)
                if i >= len(tokens) or not tokens[i].isdigit():
                    raise ValueError("Expected a nonnegative integer function power")
                power = tokens[i]
                i += 1
                if grouped:
                    if tokens[i:i+1] != [")"]:
                        raise ValueError("Invalid function power")
                    i += 1
                if tokens[i:i+1] != ["("]:
                    raise ValueError("Expected a function argument")
                result.append("(")
                closing[depth + 1] = power
            result.append(token)
            if token == "(":
                depth += 1
            elif token == ")":
                if depth in closing:
                    result.extend(("**", closing.pop(depth), ")"))
                depth -= 1
        return result


class FactorialNotation:
    """Rewrite !n, n!! and (expr)! using the same registry as ordinary calls."""

    def __init__(self, functions):
        self.functions = functions

    def rewrite(self, tokens):
        out = []
        i = 0
        while i < len(tokens):
            if tokens[i] != "!":
                out.append(tokens[i])
                i += 1
                continue
            start = i
            while i < len(tokens) and tokens[i] == "!":
                i += 1
            step = i - start
            if not out or out[-1] in ("+", "-", "*", "**", "/", "(", ","):
                if step != 1 or i == len(tokens):
                    raise ValueError("Invalid subfactorial")
                if tokens[i] == "(":
                    out.append("subfact")
                elif tokens[i].isdigit() or (tokens[i].isalpha() and tokens[i] not in self.functions):
                    out.extend(("subfact", "(", tokens[i], ")"))
                    i += 1
                else:
                    raise ValueError("Missing subfactorial argument")
            else:
                pos = self._operand_start(out)
                out[pos:] = ["multifact", "(", *out[pos:], ",", str(step), ")"]
        return out

    def _operand_start(self, out):
        if out[-1] != ")":
            if out[-1] in self.functions or not (out[-1].isalpha() or re.fullmatch(Tokenizer.NUMBER, out[-1])):
                raise ValueError("Expected a value before factorial")
            return len(out) - 1
        depth = 0
        for i in range(len(out) - 1, -1, -1):
            if out[i] == ")":
                depth += 1
            elif out[i] == "(":
                depth -= 1
                if not depth:
                    return i - 1 if i and out[i - 1] in self.functions else i
        raise ValueError("Unmatched parenthesis")
