import unittest

from assets.Engine.application import application


class QuantityTests(unittest.TestCase):
    def convert(self, text, scales, target, mode="unitConversion"):
        return application.engine.solve(dict(mode=mode, text=text, scales=scales, target=target))

    def test_offsets(self):
        celsius, fahrenheit = [1, "273.15"], ["5/9", "459.67"]
        for value, expected in [("-40", "-40"), ("0", "32"), ("100", "212")]:
            self.assertEqual(self.convert(value, [celsius, fahrenheit], "°F")["plain"], expected + " °F")
            self.assertEqual(self.convert(expected, [fahrenheit, celsius], "°C")["plain"], value + " °C")

    def test_expression_and_small_values(self):
        self.assertEqual(self.convert("1/2+1", [1000, 1], "m")["plain"], "1500 m")
        tiny = self.convert("1", [".000001", 1000], "km")
        self.assertAlmostEqual(float(tiny["plain"].split()[0]), 1e-9, places=15)
        self.assertEqual(self.convert("x", [1, 1], "m"), {"error": "invalid"})

    def test_currency_quote_amount(self):
        jpy, usd = ["250.00", "100"], ["400", "1"]
        for source, target, code, expected in [
            (jpy, "1", "AMD", "250 AMD"), ("1", jpy, "JPY", "40 JPY"),
            (usd, jpy, "JPY", "16000 JPY"),
        ]:
            self.assertEqual(self.convert("100", [source, target], code, "currency")["plain"], expected)
