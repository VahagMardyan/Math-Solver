"""Compatibility API for scripts written against the flat 0.5.1 layout."""
from .Parser import DEFAULT_PARSER as parser

parse = parser.parse
plain = parser.plain
relation = parser.relation
alphabet = parser.symbols.alphabet
letters = parser.symbols.letters
names = parser.symbols.names
greek_codes = parser.symbols.greek
x, y, z = (letters[c] for c in "xyz")
Y = parser.symbols.y_of_x
FUNCTION_REGISTRY = {name: parser.registry.resolve(name).function for name in parser.registry}

# Original unary functions used by third-party scripts and graph sampling tests.
functions = {name: FUNCTION_REGISTRY[name] for name in (
    "re im conj arg sinh cosh tanh sin cos tan cot asin acos atan sqrt ln log exp abs"
).split()}
