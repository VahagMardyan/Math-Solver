"""Public facade for plain text, MathLive expressions and relations."""
import re

import sympy as s

from .catalog import FunctionCatalog
from .normalizer import LatexNormalizer
from .reader import ASTReader
from .registry import FunctionEvaluator
from .symbols import SymbolRegistry
from .tokenizer import Tokenizer


class MathParser:
    RELATIONS = {"=": s.Eq, "!=": s.Ne, "<": s.Lt, ">": s.Gt, "<=": s.Le, ">=": s.Ge}

    def __init__(self, registry=None, symbols=None, *, normalizer=LatexNormalizer,
                 tokenizer=Tokenizer, evaluator=FunctionEvaluator, reader=ASTReader):
        self.registry = registry if registry is not None else FunctionCatalog.build()
        self.symbols = symbols if symbols is not None else SymbolRegistry()
        self.normalizer = normalizer(self.registry, self.symbols)
        self.tokenizer = tokenizer(self.registry, self.symbols)
        self.evaluator = evaluator(self.registry)
        self.reader = reader

    def plain(self, source):
        return self.normalizer.normalize(source)

    def parse(self, text, ode=False, unit="rad", guards=None):
        return self.parse_normalized(self.plain(text), ode, unit, guards)

    def parse_normalized(self, text, ode=False, unit="rad", guards=None, *,
                         bindings=None, evaluator=None, ode_symbols=None):
        if ode_symbols is not None:
            table = {**self.symbols.names, **ode_symbols}
            ode = True
        else:
            table = self.symbols.table(ode)
        if bindings:
            table = {name: bindings.get(value, value) for name, value in table.items()}
        expression = self.tokenizer.explicit_products(text, table, ode)
        return self.reader(evaluator or self.evaluator, table, unit, guards).read(expression)

    def relation(self, text, ode=False, unit="rad"):
        parts = re.split(r"(<=|>=|!=|=|<|>)", self.plain(text))
        if len(parts) == 1:
            parts.extend(("=", "0"))
        if len(parts) != 3:
            raise ValueError("Expected one relation")
        left, op, right = parts
        return self.RELATIONS[op](
            self.parse_normalized(left, ode, unit),
            self.parse_normalized(right, ode, unit),
            evaluate=False,
        )


DEFAULT_PARSER = MathParser()
