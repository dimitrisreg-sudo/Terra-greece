"""Allowlisted country evidence. Only species-key aggregates are retrieved from GBIF."""
import argparse
import json
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

API = "https://api.gbif.org/v1/"
SOURCES = {
    # Dataset UUID, optional higher taxon, optional basis of record.
    "ebird": ("4fa7b334-ce0d-4e88-aaae-2e0c138d049e", 212, "HUMAN_OBSERVATION"),
    "ebcc": ("c779b049-28f3-4daf-bbf4-0a40830819b6", 212, None),
    "nhm": ("7e380070-f762-11e1-a439-00145eb45e9a", 44, "PRESERVED_SPECIMEN"),
    "mnhn": ("217b0d4f-c87e-4063-b6c5-78277e40e866", 44, "PRESERVED_SPECIMEN"),
    "luomus-lepw": ("fae78c10-321e-4c11-ba55-e651cc8c4cdb", 216, "PRESERVED_SPECIMEN"),
    "luomus-pc": ("2a1034af-7400-4e8c-b21b-3837926a9682", 216, "PRESERVED_SPECIMEN"),
    "kew-gr-specimens": ("2e8ab72b-5931-4e04-b8ff-e1fb61305d17", 5, "PRESERVED_SPECIMEN"),
    "berlin-lichens": ("85739778-f762-11e1-a439-00145eb45e9a", 5, "PRESERVED_SPECIMEN"),
}


def read_json(url):
    request = Request(url, headers={"User-Agent": "Terra-Greece/7.4.3 (github.com/dimitrisreg-sudo/Terra-greece)"})
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def collect_species(dataset, taxon, basis, requester=read_json):
    params = {
        "datasetKey": dataset, "country": "GR", "occurrenceStatus": "PRESENT",
        "taxonKey": taxon, "license": ["CC0_1_0", "CC_BY_4_0"], "limit": 0,
        "facet": "speciesKey", "facetLimit": 200,
    }
    if basis:
        params["basisOfRecord"] = basis
    ids = set()
    for offset in range(0, 10000, 200):
        query = urlencode({**params, "facetOffset": offset}, doseq=True)
        result = requester(API + "occurrence/search?" + query)
        if result.get("results") != []:
            raise ValueError("GBIF did not return an aggregate-only response")
        facets = result.get("facets")
        if not isinstance(facets, list):
            raise ValueError("GBIF response lacks facets")
        counts = next((f["counts"] for f in facets if f["field"] == "SPECIES_KEY"), [])
        keys = {int(row["name"]) for row in counts if int(row["name"]) > 0}
        if keys & ids:
            raise ValueError("Unstable or repeated facet page")
        ids.update(keys)
        if len(counts) < 200:
            return sorted(ids)
        time.sleep(.25)
    raise ValueError("Facet pagination limit reached")


def griis_crosswalk(requester=read_json):
    seen = set()
    rows = []
    for offset in range(0, 10000, 200):
        query = urlencode({"datasetKey": "137a287c-911c-40b5-8051-6dc86b110bcc",
                           "limit": 200, "offset": offset})
        page = requester(API + "species/search?" + query)
        for row in page["results"]:
            if row["key"] in seen:
                raise ValueError("Repeated GRIIS crosswalk entry")
            seen.add(row["key"])
            rows.append({key: row.get(key) for key in ("taxonID", "rank", "nubKey")})
        if page.get("endOfRecords") or len(page["results"]) < 200:
            return rows
        time.sleep(.25)
    raise ValueError("GRIIS crosswalk pagination limit reached")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--date", required=True, help="UTC retrieval date YYYY-MM-DD")
    parser.add_argument("--crosswalk", type=Path, help="optionally save the GRIIS Backbone crosswalk")
    args = parser.parse_args()
    if args.crosswalk:
        args.crosswalk.write_text(json.dumps(griis_crosswalk()), encoding="utf-8")
    evidence = {}
    for name, (dataset, taxon, basis) in SOURCES.items():
        metadata = read_json(API + "dataset/" + dataset)
        license_url = metadata["license"].replace("http:", "https:", 1)
        if license_url not in {"https://creativecommons.org/licenses/by/4.0/legalcode",
                               "https://creativecommons.org/publicdomain/zero/1.0/legalcode"}:
            raise ValueError(f"{name} dataset licence requires review")
        ids = collect_species(dataset, taxon, basis)
        evidence[name] = {
            "dataset": dataset, "title": metadata["title"], "doi": metadata.get("doi"),
            "version": metadata.get("version") or metadata["modified"],
            "license": license_url, "scope": "GR", "speciesKeys": ids,
        }
        print(name, len(ids), flush=True)
    args.output.write_text(json.dumps({"date": args.date, "sources": evidence}, ensure_ascii=False, indent=2) + "\n",
                           encoding="utf-8")


if __name__ == "__main__":
    main()
