"""Symbol identities shared by parsing, calculus and graphing."""
from types import MappingProxyType

import sympy as s


class SymbolRegistry:
    LATIN = "abcdefghijklmnopqrstuvwxyz"
    GREEK = "αβγδεζηθικλμνξοπρστυφχψω"
    GREEK_NAMES = (
        "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi "
        "omicron pi rho sigma tau upsilon phi chi psi omega"
    ).split()
    ITALIC = {"e": "letterE", "i": "letterI", "π": "letterPi"}

    def __init__(self):
        self.alphabet = self.LATIN + self.LATIN.upper() + self.GREEK + self.GREEK.upper()
        self.letters = MappingProxyType({c: s.Symbol(c, real=True) for c in self.alphabet})
        greek = dict(zip(self.GREEK_NAMES, self.GREEK))
        greek.update({k.capitalize(): v.upper() for k, v in greek.items()})
        greek.update(varepsilon="ε", varphi="φ", vartheta="θ", varrho="ρ",
                     varpi="π", varsigma="σ")
        self.greek = MappingProxyType(greek)
        names = dict(self.letters, pi=s.pi, e=s.E, i=s.I, oo=s.oo)
        names.update({name: self.letters[c] for c, name in self.ITALIC.items()})
        self.names = MappingProxyType(names)
        x = self.letters["x"]
        self.y_of_x = s.Function("y")(x)
        self.ode_names = MappingProxyType(dict(
            names, y=self.y_of_x, dy=self.y_of_x.diff(x), ddy=self.y_of_x.diff(x, 2)
        ))

    def table(self, ode=False):
        return self.ode_names if ode else self.names
