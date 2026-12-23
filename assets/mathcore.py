"""Compatibility API for 0.5.1 scripts and desktop tests."""
import sympy as s

from .Engine.application import application, default_operations, sample, solve_input
from .Engine.engine import MathEngine, Operation, Request
from .Engine.results import result
from .math_parser import alphabet, functions, letters, parse, plain, x, y, z

engine = application.engine
