"""IEEE 754 binary32 and binary64, adapted from the supplied struct-based converter."""
import re
import struct
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation


@dataclass(frozen=True)
class BinaryFormat:
    exponent_bits: int
    fraction_bits: int
    float_code: str
    integer_code: str

    @property
    def width(self):
        return self.exponent_bits + self.fraction_bits + 1

    def encode(self, value):
        # Binary64 gets one correctly rounded decimal conversion. For binary32,
        # avoid a second rounding at the midpoint between two adjacent floats.
        if self.width == 64 or not value.is_finite() or value.is_zero():
            raw = struct.pack(self.float_code, float(value))
            return struct.unpack(self.integer_code, raw)[0]
        sign = int(value.is_signed()) << 31
        if value.adjusted() > 38:
            return sign | 0x7F800000
        if value.adjusted() < -46:
            return sign
        num, den = value.copy_abs().as_integer_ratio()
        exponent = num.bit_length() - den.bit_length()
        if (num << max(0, -exponent)) < (den << max(0, exponent)):
            exponent -= 1
        exponent = max(-126, exponent)
        shift = 23 - exponent
        num <<= max(0, shift)
        den <<= max(0, -shift)
        significand, remainder = divmod(num, den)
        if 2 * remainder > den or (2 * remainder == den and significand % 2):
            significand += 1
        # Including the implicit leading bit also handles subnormals and carry.
        magnitude = ((exponent + 126) << 23) + significand
        return sign | min(magnitude, 0x7F800000)

    def describe(self, word):
        bits = format(word, f"0{self.width}b")
        exponent = bits[1:1 + self.exponent_bits]
        fraction = bits[1 + self.exponent_bits:]
        code = int(exponent, 2)
        if code == 0:
            category = "subnormal" if int(fraction, 2) else "zero"
        elif code == (1 << self.exponent_bits) - 1:
            category = "nan" if int(fraction, 2) else "infinity"
        else:
            category = "normal"
        packed = struct.pack(self.integer_code, word)
        number = struct.unpack(self.float_code, packed)[0]
        # Keep signed zero, NaNs and infinities representable in strict JSON.
        decimal = "NaN" if category == "nan" else repr(number)
        return {"width": self.width, "bits": bits, "hex": format(word, f"0{self.width//4}X"),
                "sign": bits[0], "exponent": exponent, "code": code, "fraction": fraction,
                "category": category, "decimal": decimal}


FORMATS = {32: BinaryFormat(8, 23, ">f", ">I"), 64: BinaryFormat(11, 52, ">d", ">Q")}


class FloatEncoder:
    def convert(self, text, fields):
        if not re.fullmatch(r"[+-]?(?:(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:e[+-]?[0-9]+)?|inf(?:inity)?|nan)", text, re.I):
            raise ValueError("Invalid decimal")
        try:
            value = Decimal(text)
        except InvalidOperation as error:
            raise ValueError("Invalid decimal") from error
        records = [fmt.describe(fmt.encode(value)) for fmt in FORMATS.values()]
        plain = "\n".join(f"{item['width']}: {item['bits']}" for item in records)
        return {"format": "encode", "ieee": records, "plain": plain,
                "result": r"\mathrm{IEEE}\;754\quad(32,64)"}


class FloatDecoder:
    def parse(self, text):
        if re.fullmatch(r"0[xX](?:[0-9a-fA-F]{8}|[0-9a-fA-F]{16})", text):
            return 4 * (len(text) - 2), int(text, 16)
        parts = text.split()
        binary = "".join(parts)
        if not re.fullmatch("[01]+", binary):
            raise ValueError("Invalid bit string")
        if len(parts) in (2, 3) and len(parts[0]) == 1 and len(parts[1]) in (8, 11):
            width = 32 if len(parts[1]) == 8 else 64
            if len(binary) > width:
                raise ValueError("Fraction too long")
            binary = binary.ljust(width, "0")
        if len(binary) not in FORMATS:
            raise ValueError("Expected 32 or 64 bits")
        return len(binary), int(binary, 2)

    def convert(self, text, fields):
        width, word = self.parse(text)
        record = FORMATS[width].describe(word)
        decimal = record["decimal"]
        return {"format": "decode", "ieee": [record], "plain": decimal,
                "result": rf"\mathtt{{{decimal}}}"}
