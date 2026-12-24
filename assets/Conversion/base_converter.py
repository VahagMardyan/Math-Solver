"""Positional integers and fixed-width two's complement, adapted from base_converter.py."""
import re
import string

from .words import WordExpression


class IntegerConverter:
    digits = string.digits + string.ascii_uppercase

    @classmethod
    def read(cls, text, base, width, signed):
        text = text.strip().upper()
        if not re.fullmatch(r"[+-]?[0-9A-Z]+", text):
            raise ValueError("Invalid digits")
        if base == 10:
            prefix = text.lstrip("+-")[:2]
            base = {"0X": 16, "0B": 2, "0O": 8}.get(prefix, base)
        number = int(text, base)
        if signed and base != 10 and text[0] not in "+-":
            if number >= 1 << width:
                raise OverflowError
            if number & (1 << (width - 1)):
                number -= 1 << width
        return number

    @classmethod
    def write(cls, number, base, width, complement):
        if base == 10 or not number:
            return str(number)
        if number < 0 and complement:
            if number < -(1 << (width - 1)):
                raise OverflowError
            number += 1 << width
        sign, value = ("-" if number < 0 else ""), abs(number)
        digits = []
        while value:
            value, digit = divmod(value, base)
            digits.append(cls.digits[digit])
        return sign + "".join(reversed(digits))

    def convert(self, text, fields):
        source, target = int(fields.get("fromBase", 10)), int(fields.get("toBase", 2))
        width = int(fields.get("bits", 8))
        if width not in (8, 16, 32, 64, 128) or not (2 <= source <= 36 and 2 <= target <= 36):
            raise ValueError("Invalid base or width")
        signed = fields.get("signed", False)
        literal = re.fullmatch(r"[+-]?[0-9a-zA-Z]+", text)
        if literal:
            number = self.read(text, source, width, signed)
        else:
            parser = WordExpression(width, lambda token: self.read(token, source, width, False))
            number = parser.evaluate(text)
            if signed and number & (1 << (width - 1)):
                number -= 1 << width
        bases = dict.fromkeys([2, 4, 8, 10, 16, target])
        for base in bases:
            bases[base] = self.write(number, base, width, fields.get("twos", True))
        if (not literal or signed) and not bases[2].startswith("-"):
            bases[2] = bases[2].zfill(width)
        answer = bases[target]
        return {"plain": answer, "result": rf"\mathtt{{{answer}}}_{{{target}}}",
                "bases": bases, "target": target, "format": "integer"}
