"""Dispatch typed requests to independently registered operation strategies."""
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Mapping

from ..Parser import DEFAULT_PARSER, MathParser


@dataclass(frozen=True)
class Request:
    fields: Mapping
    parser: MathParser = DEFAULT_PARSER

    @property
    def mode(self) -> str:
        return self.fields["mode"]

    @property
    def unit(self) -> str:
        return self.fields.get("unit", "rad")

    @property
    def text(self) -> str:
        return self.parser.plain(self.fields["text"])

    @property
    def symbols(self):
        return self.parser.symbols

    def parse(self, text, *, guards=None):
        return self.parser.parse(text, unit=self.unit, guards=guards)

    def expression(self):
        return self.parse(self.fields["text"])


class Operation(ABC):
    """A stateless strategy shared across requests."""

    @abstractmethod
    def execute(self, request: Request) -> dict:
        """Return a JSON-compatible result payload."""
        raise NotImplementedError


class MathEngine:
    def __init__(self, operations: Mapping[str, Operation], parser=DEFAULT_PARSER):
        self._operations = dict(operations)
        self.parser = parser

    def solve(self, fields: Mapping) -> dict:
        request = Request(fields, self.parser)
        operation = self._operations.get(request.mode)
        if operation is None:
            raise ValueError(f"Unknown operation: {request.mode}")
        return operation.execute(request)
