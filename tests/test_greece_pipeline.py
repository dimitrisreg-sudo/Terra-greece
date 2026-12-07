import gzip
from pathlib import Path
import sys
import tempfile
import unittest
from urllib.parse import parse_qs, urlsplit
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build_greece_catalogue import build, growth_forms
from greece_sources import collect_species
from enrich_species_photos import approved_photos, candidate, commons_candidate, inat_candidate, inat_license, license_for


class CataloguePipelineTests(unittest.TestCase):
    def test_bulk_generation_uses_greek_presence_and_resolves_synonyms(self):
        def backbone_row(key, name, accepted):
            row = ["\\N"] * 30
            for index, value in {0: key, 3: "f" if key == accepted else "t", 4: "ACCEPTED" if key == accepted else "SYNONYM",
                                 5: "SPECIES", 10: 6, 16: accepted, 19: name}.items():
                row[index] = str(value)
            return "\t".join(row) + "\n"

        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            wcvp, backbone, griis = [root / name for name in ("wcvp.zip", "tax.gz", "griis.zip")]
            with ZipFile(wcvp, "w") as data:
                data.writestr("wcvp_distribution.csv", "coreid|locationid|occurrencestatus\n"
                              "1|TDWG:GRC|present\n2|TDWG:GRC|absent\n3|TDWG:ITA|present\n")
                data.writestr("wcvp_taxon.csv", "taxonid|genus|specificepithet|taxonomicstatus|taxonrank|family|dynamicproperties\n"
                              '1|Genus|prima|Accepted|Species|Family|{"lifeform":"annual"}\n'
                              "2|Genus|secunda|Accepted|Species|Family|\n3|Genus|tertia|Accepted|Species|Family|\n")
            with ZipFile(griis, "w") as data:
                data.writestr("distribution.txt", "id\tcountryCode\toccurrenceStatus\n4\tGR\tpresent\n5\tGR\tabsent\n")
            with gzip.open(backbone, "wt", encoding="utf-8") as data:
                for key, name, accepted in [(1, "Genus prima", 10), (10, "Other prima", 10),
                                            (2, "Genus secunda", 2), (3, "Genus tertia", 3)]:
                    data.write(backbone_row(key, name, accepted))
            crosswalk = [{"taxonID": "4", "rank": "SPECIES", "nubKey": 10},
                         {"taxonID": "5", "rank": "SPECIES", "nubKey": 2}]
            result = build(wcvp, backbone, griis, crosswalk, {"sources": {}}, [])
            self.assertEqual(result[6], [["10", "Other prima", None, ["griis-1.3", "wcvp-2026-06-04"], [6], ["Genus prima"], ["herbs"]]])

    def test_growth_forms_do_not_treat_conifer_as_broadleaf_or_unqualified_perennial_as_herb(self):
        self.assertEqual(growth_forms("tree", "Pinaceae"), [])
        self.assertEqual(growth_forms("perennial", "Family"), [])
        self.assertEqual(growth_forms("subshrub or annual", "Family"), ["shrubs"])
        self.assertEqual(growth_forms("tuberous geophyte", "Family"), ["herbs"])

    def test_aggregate_collection_has_no_occurrence_records_and_requires_gr(self):
        def read(url):
            query = parse_qs(urlsplit(url).query)
            self.assertEqual(query["country"], ["GR"])
            self.assertEqual(query["limit"], ["0"])
            self.assertEqual(query["occurrenceStatus"], ["PRESENT"])
            return {"results": [], "facets": [{"field": "SPECIES_KEY", "counts": [{"name": "27", "count": 2}]}]}

        self.assertEqual(collect_species("dataset", 44, "PRESERVED_SPECIMEN", read), [27])
        with self.assertRaises(ValueError):
            collect_species("dataset", 44, None, lambda _: {"results": [{"decimalLatitude": 40}]})


class PhotoPipelineTests(unittest.TestCase):
    def test_exact_license_and_iNaturalist_missing_license_never_defaults(self):
        self.assertEqual(license_for("https://creativecommons.org/licenses/by-sa/3.0", "CC BY-SA 3.0"),
                         ("CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"))
        self.assertIsNone(license_for("https://creativecommons.org/licenses/by-nc/4.0", "CC BY-NC 4.0"))
        self.assertIsNone(license_for("https://creativecommons.org/licenses/by/4.0", "CC BY 3.0"))
        self.assertIsNone(inat_candidate(["7", "Genus species", None, [], [5]], lambda _: {"results": [
            {"name": "Genus species", "rank": "species", "is_active": True, "id": 8, "default_photo": {
                "id": 9, "license_code": "cc-by", "attribution": "Creator",
                "url": "https://static.inaturalist.org/photos/9/medium.jpg"}}]}))

    def test_photo_page_resolves_exact_open_licence_and_refuses_conflicts(self):
        old = '<a href="https://creativecommons.org/licenses/by/3.0/">License</a>'
        new = '<a href="https://creativecommons.org/licenses/by/4.0/">License</a>'
        self.assertEqual(inat_license("cc-by", None, old), ("CC BY 3.0", "https://creativecommons.org/licenses/by/3.0/"))
        self.assertIsNone(inat_license("cc-by", None, old + new))
        self.assertIsNone(inat_license("cc-by-sa", None, old))

    def test_commons_rejects_ambiguous_species_and_returns_pending_with_evidence(self):
        def claim(value):
            return {"mainsnak": {"datavalue": {"value": value}}}

        entity = {"id": "Q1", "claims": {"P225": [claim("Genus species")], "P846": [claim("7")],
                                         "P18": [claim("Photo.jpg")]}}
        image = {"title": "File:Photo.jpg", "imageinfo": [{"mime": "image/jpeg",
                 "url": "https://upload.wikimedia.org/photo.jpg",
                 "thumburl": "https://thumb.wikimedia.org/photo.jpg",
                 "descriptionurl": "https://commons.wikimedia.org/wiki/File:Photo.jpg",
                 "extmetadata": {key: {"value": value} for key, value in {
                     "Artist": "<b>Creator</b>", "LicenseUrl": "https://creativecommons.org/licenses/by/4.0",
                     "LicenseShortName": "CC BY 4.0"}.items()}}]}
        requests = iter([{"search": [{"id": "Q1"}]}, {"entities": {"Q1": entity}},
                         {"query": {"pages": [image]}}])
        species = ["7", "Genus species", None, [], [5]]
        photo = commons_candidate(species, lambda _: next(requests))
        self.assertEqual(photo["reviewStatus"], "pending")
        self.assertEqual(photo["creator"], "Creator")
        self.assertTrue(photo["fungalReviewRequired"])
        self.assertTrue(photo["matchingEvidence"]["gbifIdMatches"])
        ambiguous = iter([{"search": [{"id": "Q1"}, {"id": "Q2"}]},
                          {"entities": {"Q1": entity, "Q2": {**entity, "id": "Q2"}}}])
        self.assertIsNone(commons_candidate(species, lambda _: next(ambiguous)))

    def test_fungal_review_gates_publication(self):
        species = ["7", "Genus species", None, [], [5]]
        image = candidate(species, "image", "thumb", "source", "Creator", ("CC BY 4.0", "license"), {})
        cache = {"7": {"candidate": image}}
        reviewed = {"speciesKey": "7", "imageUrl": "image", "taxonConfirmed": True,
                    "photographConfirmed": True, "reviewer": "reviewer", "date": "2026-12-07"}
        with self.assertRaises(ValueError):
            approved_photos(cache, [reviewed], {"7": species})
        self.assertEqual(approved_photos(cache, [{**reviewed, "fungalEvidence": "voucher"}],
                                         {"7": species})["7"]["reviewStatus"], "approved")
