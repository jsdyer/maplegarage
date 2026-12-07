import unittest, json
from pathlib import Path
from urllib.parse import urlparse


class Data(unittest.TestCase):
    def test_cards(self):
        root = Path(__file__).resolve().parents[1] / "web/data"
        rows = json.loads((root / "cars.json").read_text())
        keys = {r["id"] for r in rows}
        self.assertEqual(len(rows), len(keys))
        self.assertIn(json.loads((root / "settings.json").read_text())["first"], keys)
        for r in rows:
            for k in "make model town province source basis note".split():
                self.assertTrue(r[k].strip())
            self.assertIsInstance(r["year"], int)
            for u in [r["url"], *r["more"].values()]:
                self.assertEqual(urlparse(u).scheme, "https")
                self.assertTrue(urlparse(u).hostname)
