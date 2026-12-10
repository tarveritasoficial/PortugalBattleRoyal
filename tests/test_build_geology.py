"""Testa o cálculo com geometrias sintéticas (não são dados geológicos reais)."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

from shapely import STRtree
from shapely.geometry import box, mapping

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import build_geology as bg  # noqa: E402

MAP = {"G": {"group": "granite", "reason": "t"}, "X": {"group": "schist", "reason": "t"},
       "X2": {"group": "schist", "reason": "t"}, "?": {"group": None, "reason": "t"}}
MUNI = box(0, 0, 100, 100)


def run(*polys):
    return bg.classify(MUNI, list(polys), STRtree([g for _, g in polys]) if polys else None, MAP)


class ClassifyTest(unittest.TestCase):
    def test_largest_group_sums_its_units(self):
        r = run(("G", box(0, 0, 40, 100)), ("X", box(40, 0, 75, 100)), ("X2", box(75, 0, 100, 100)))
        self.assertEqual((r["predominant_resource"], r["predominant_coverage"]), ("schist", 60))
        self.assertEqual((r["secondary_resource"], r["secondary_coverage"]), ("granite", 40))
        self.assertEqual((r["geological_unit"], r["confidence"]), ("X", "high"))

    def test_overlaps_are_not_counted_twice(self):
        r = run(("G", box(0, 0, 100, 100)), ("G", box(0, 0, 100, 100)))
        self.assertEqual(r["predominant_coverage"], 100)

    def test_no_data_is_pending_not_invented(self):
        r = run()
        self.assertIsNone(r["predominant_resource"])
        self.assertEqual((r["confidence"], r["review_required"]), ("pending", True))

    def test_insufficient_data_is_not_assigned(self):
        self.assertIsNone(run(("G", box(0, 0, 30, 100)))["predominant_resource"])

    def test_unknown_units_are_flagged(self):
        r = run(("novo", box(0, 0, 70, 100)), ("G", box(70, 0, 100, 100)))
        self.assertEqual((r["unclassified_coverage"], r["confidence"]), (70, "low"))

    def test_end_to_end(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            def fc(props, geom):
                return json.dumps({"type": "FeatureCollection", "features": [
                    {"type": "Feature", "properties": props, "geometry": mapping(geom)}]})
            (d / "m.geojson").write_text(fc({"DICO": "0809", "Concelho": "TESTE"}, box(-9, 37, -8.9, 37.1)))
            (d / "g.geojson").write_text(fc({"u": "G"}, box(-10, 36, -8, 38)))
            (d / "map.json").write_text(json.dumps({"unit_field": "u", "units": MAP}))
            bg.main(["--municipalities", str(d / "m.geojson"), "--geology", str(d / "g.geojson"),
                     "--mapping", str(d / "map.json"), "--outdir", str(d)])
            rec = json.loads((d / "data/geological_resources.json").read_text())["municipalities"][0]
            self.assertEqual((rec["predominant_resource"], rec["predominant_coverage"]), ("granite", 100))


if __name__ == "__main__":
    unittest.main()
