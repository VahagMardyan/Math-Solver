"""A function and all its spellings share one contract."""
import keyword
import re
from dataclasses import dataclass
from enum import Enum, auto
from types import MappingProxyType
from typing import Callable, Iterable, Optional, Tuple

import sympy as s


class Angle(Enum):
    NONE = auto()
    INPUT = auto()
    OUTPUT = auto()


@dataclass(frozen=True)
class FunctionSpec:
    name: str
    function: Callable
    aliases: Tuple[str, ...] = ()
    min_args: int = 1
    max_args: Optional[int] = 1
    angle: Angle = Angle.NONE
    domain: Optional[Callable] = None

    def __post_init__(self):
        if not callable(self.function):
            raise TypeError("A function implementation is required")
        if self.min_args < 0 or (self.max_args is not None and self.max_args < self.min_args):
            raise ValueError(f"Invalid arity for {self.name}")
        if self.angle is Angle.INPUT and (self.min_args, self.max_args) != (1, 1):
            raise ValueError("Angular input requires one argument")

    def validate(self, size):
        if size < self.min_args or (self.max_args is not None and size > self.max_args):
            raise ValueError(f"Invalid argument count for {self.name}")


class FunctionRegistry:
    """Immutable once built, so tokenizer and evaluator always see the same keys."""

    def __init__(self, specs: Iterable[FunctionSpec]):
        self.specs = tuple(specs)
        index = {}
        for spec in self.specs:
            for name in (spec.name, *spec.aliases):
                if not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_]*", name) or keyword.iskeyword(name):
                    raise ValueError(f"Invalid function name: {name}")
                if name in index:
                    raise ValueError(f"Duplicate function name: {name}")
                index[name] = spec
        self._index = MappingProxyType(index)

    def __iter__(self):
        return iter(self._index)

    def __contains__(self, name):
        return name in self._index

    def __len__(self):
        return len(self._index)

    def resolve(self, name):
        try:
            return self._index[name]
        except KeyError:
            raise ValueError(f"Unknown function: {name}") from None

    def extend(self, *specs):
        return FunctionRegistry((*self.specs, *specs))


class FunctionEvaluator:
    def __init__(self, registry: FunctionRegistry):
        self.registry = registry

    def evaluate(self, name, args, unit, guards):
        spec = self.registry.resolve(name)
        spec.validate(len(args))
        if guards is not None and spec.domain is not None:
            guards.extend(spec.domain(*args))
        if unit == "deg" and spec.angle is Angle.INPUT:
            args = (args[0] * s.pi / 180,)
        value = spec.function(*args)
        if unit == "deg" and spec.angle is Angle.OUTPUT:
            return value * 180 / s.pi
        return value
