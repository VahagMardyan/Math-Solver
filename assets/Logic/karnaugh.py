"""Gray-ordered Karnaugh maps and a minimum sum-of-products cover."""
import itertools
from dataclasses import dataclass
from functools import lru_cache


@dataclass(frozen=True)
class Group:
    pattern: str
    cells: int

    @property
    def literals(self):
        return len(self.pattern) - self.pattern.count("-")

    def expression(self, variables, latex=False):
        terms = []
        for key, bit in zip(variables, self.pattern):
            if bit != "-":
                negative = rf"\overline{{{key}}}" if latex else "!" + key
                terms.append(key if bit == "1" else negative)
        return (r"\," if latex else " and ").join(terms) or "1"


class KarnaughMap:
    """Each free coordinate doubles a group, including wraparound neighbors."""
    def __init__(self, table):
        self.names = [name.upper() for name in table.variables]
        self.n = len(self.names)
        self.ones = sum(1 << i for i, bit in enumerate(table.outputs) if bit)
        self.outputs = table.outputs

    def primes(self):
        # Combine adjacent groups with identical free coordinates until no
        # one-cell expansion is possible. Keep every maximal valid group.
        current = {format(i, f"0{self.n}b") if self.n else "": 1 << i
                   for i, bit in enumerate(self.outputs) if bit}
        while current:
            larger, merged = {}, set()
            for pattern, cells in current.items():
                for i, bit in enumerate(pattern):
                    if bit != "0":
                        continue
                    neighbor = pattern[:i] + "1" + pattern[i+1:]
                    if neighbor in current:
                        merged.update((pattern, neighbor))
                        larger[pattern[:i] + "-" + pattern[i+1:]] = cells | current[neighbor]
            for pattern, cells in current.items():
                if pattern not in merged:
                    yield Group(pattern, cells)
            current = larger

    def minimum(self):
        primes = tuple(self.primes())
        choices = [tuple(i for i, g in enumerate(primes) if g.cells & (1 << cell))
                   for cell in range(len(self.outputs))]

        @lru_cache(maxsize=None)
        def cover(remaining):
            if not remaining:
                return 0, 0, ()
            candidates = min((group_ids for cell, group_ids in enumerate(choices)
                              if remaining & (1 << cell)), key=len)
            options = []
            for i in candidates:
                count, literals, rest = cover(remaining & ~primes[i].cells)
                options.append((count + 1, literals + primes[i].literals, (i,) + rest))
            return min(options)

        return [primes[i] for i in cover(self.ones)[2]]

    @staticmethod
    def gray(width):
        return [format(i ^ (i >> 1), f"0{width}b") for i in range(1 << width)] if width else [""]

    def layout(self, groups):
        layers = max(0, self.n - 4)
        split = layers + (self.n - layers) // 2
        return {
            "axes": ["".join(self.names[:layers]), "".join(self.names[layers:split]),
                     "".join(self.names[split:])],
            "planes": self.gray(layers), "rows": self.gray(split - layers),
            "columns": self.gray(self.n - split),
            "groups": [{"term": g.expression(self.names),
                        "cells": [i for i in range(len(self.outputs)) if g.cells & (1 << i)]}
                       for g in groups]
        }
