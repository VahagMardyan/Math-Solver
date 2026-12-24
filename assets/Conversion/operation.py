from ..Engine.engine import Operation
from .base_converter import IntegerConverter
from .ieee754 import FloatDecoder, FloatEncoder


class BaseConverter(Operation):
    def __init__(self, converters=None):
        self.converters = converters or {
            "integer": IntegerConverter(), "encode": FloatEncoder(), "decode": FloatDecoder()
        }

    def execute(self, request):
        text = request.fields["text"].strip().replace("−", "-")
        mode = request.fields.get("format", "integer")
        if not text or len(text) > 1024 or mode not in self.converters:
            return {"error": "base.invalid"}
        try:
            return self.converters[mode].convert(text, request.fields)
        except OverflowError:
            return {"error": "base.overflow"}
        except ValueError:
            return {"error": "base." + mode + "Error"}
