"""Check the same file names that the case-sensitive offline loaders use."""
import json
import re
import unittest
from pathlib import Path
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"


class PackagingTests(unittest.TestCase):
    def test_android_application_id(self):
        manifest = ElementTree.parse(ROOT / "android/AndroidManifest.xml").getroot()
        package = manifest.attrib["package"]
        self.assertEqual(package, "org.mathsolver.calculator")
        java = (ROOT / "android/Main.java").read_text(encoding="utf8")
        self.assertRegex(java, rf"(?m)^package {re.escape(package)};")
        activity = manifest.find("application/activity")
        self.assertEqual(activity.attrib["{http://schemas.android.com/apk/res/android}name"], ".Main")

    def test_worker_manifest(self):
        packages = json.loads((ASSETS / "Engine/sources.json").read_text(encoding="utf8"))
        modules = [f"{folder}/{stem}.py" for folder, files in packages.items() for stem in files]
        self.assertEqual(len(modules), len(set(modules)))
        self.assertEqual(set(modules), {p.relative_to(ASSETS).as_posix()
                                        for p in ASSETS.glob("*/*.py")})

    def test_webview_paths(self):
        java = (ROOT / "android/Main.java").read_text(encoding="utf8")
        rules = re.findall(r'path\.matches\("([^"]+)"\)', java)
        self.assertTrue(rules)
        for file in ASSETS.rglob("*"):
            if not file.is_file() or file.parent == ASSETS or file.name == "package.json":
                continue
            if file.suffix not in {".js", ".py", ".css", ".json", ".woff2", ".wasm", ".whl", ".zip"}:
                continue
            path = "/" + file.relative_to(ASSETS).as_posix()
            self.assertTrue(any(re.fullmatch(rule, path) for rule in rules), path)
        for path in ("/../secret", "/UI/../index.html", "/Unknown/file.py", "/Vendor/key.txt"):
            self.assertFalse(any(re.fullmatch(rule, path) for rule in rules), path)
