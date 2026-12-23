"""Build the versioned country catalogue from bulk archives and aggregate-only evidence."""
import argparse
import csv
import gzip
import hashlib
import io
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile

VERSION = "v2026-12-07"
KINGDOMS = {1: "fauna", 6: "flora", 5: "fungi"}
BINOMIAL = re.compile(r"[A-Z][a-zA-Z-]+ [a-z][a-zA-Z-]+")


def member(archive, path, separator):
    with ZipFile(archive) as source, io.TextIOWrapper(source.open(path), encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream, delimiter=separator)


def growth_forms(lifeform, family):
    traits = []
    conifers = {"Pinaceae", "Cupressaceae", "Taxaceae", "Araucariaceae", "Podocarpaceae", "Cephalotaxaceae"}
    if re.search(r"\btree\b", lifeform, re.I) and family not in conifers:
        traits.append("broadleaf-trees")
    if re.search(r"\b(hydro|succulent )?(subshrub|shrub)\b", lifeform, re.I):
        traits.append("shrubs")
    if not re.search(r"tree|shrub|liana", lifeform, re.I) and re.search(
            r"\b(herb|annual|biennial|geophyte|hydroannual|hydrogeophyte)\b", lifeform, re.I):
        traits.append("herbs")
    return traits


def wcvp_evidence(archive):
    greek = {row["coreid"] for row in member(archive, "wcvp_distribution.csv", "|")
             if row["locationid"] in {"TDWG:GRC", "TDWG:KRI"}
             and row["occurrencestatus"].casefold() in {"", "present"}}
    for row in member(archive, "wcvp_taxon.csv", "|"):
        if (row["taxonid"] not in greek or row["taxonomicstatus"] != "Accepted"
                or row["taxonrank"] != "Species"):
            continue
        name = f'{row["genus"]} {row["specificepithet"]}'
        lifeform = json.loads(row["dynamicproperties"] or "{}").get("lifeform") or ""
        forms = growth_forms(lifeform, row["family"])
        if BINOMIAL.fullmatch(name):
            yield (6, name), forms


def backbone_rows(path):
    with gzip.open(path, "rt", encoding="utf-8", newline="") as source:
        for line in source:
            row = line.rstrip("\r\n").split("\t")
            if len(row) < 22 or row[5] != "SPECIES" or not BINOMIAL.fullmatch(row[19]):
                continue
            if row[10] not in {"1", "5", "6"}:
                continue
            key, kingdom, name = int(row[0]), int(row[10]), row[19]
            lineage = [int(value) for value in row[10:16] if value.isdigit()]
            # GBIF simple dump column 16 is the accepted species identity for species synonyms.
            if row[4] == "ACCEPTED":
                yield key, kingdom, name, lineage, key
            elif row[3] == "t" and row[16].isdigit():
                yield key, kingdom, name, lineage, int(row[16])


def griis_keys(archive, mapping):
    present = {row["id"] for row in member(archive, "distribution.txt", "\t")
               if row["countryCode"] == "GR" and row["occurrenceStatus"].casefold() == "present"}
    # GBIF checklist-index export gives the crosswalk to the Backbone without
    # deriving a binomial from scientific authorship or treating all rows as present.
    for row in mapping:
        if str(row.get("taxonID")) not in present or row.get("rank") != "SPECIES":
            continue
        if isinstance(row.get("nubKey"), int):
            yield row["nubKey"]


def build(wcvp, backbone, griis, crosswalk, aggregate, seed):
    names = defaultdict(set)
    forms = defaultdict(set)
    ids = defaultdict(set)
    for (kingdom, name), traits in wcvp_evidence(wcvp):
        names[(kingdom, name)].add("wcvp-2026-06-04")
        forms[(kingdom, name)].update(traits)
    for key in griis_keys(griis, crosswalk):
        ids[key].add("griis-1.3")
    for source, record in aggregate["sources"].items():
        if record["scope"] != "GR":
            raise ValueError(f"{source} lacks Greece scope")
        for key in record["speciesKeys"]:
            ids[key].add(source)

    accepted = {}
    aliases = defaultdict(set)
    matches = defaultdict(set)
    accepted_name_keys = defaultdict(set)
    evidence = defaultdict(set)
    for key, kingdom, name, lineage, target in backbone_rows(backbone):
        identity = kingdom, name
        if key == target and identity in names:
            accepted_name_keys[identity].add(key)
        if key in ids:
            evidence[target].update(ids[key])
        if identity in names:
            matches[identity].add(target)
        if key == target and (identity in names or key in ids):
            accepted[key] = (kingdom, name, lineage)

    matched_traits = defaultdict(set)
    for identity, keys in matches.items():
        # Reject homonyms; if an exact accepted identity exists, use it ahead of historical synonyms.
        targets = accepted_name_keys.get(identity) or keys
        if len(targets) == 1:
            target = next(iter(targets))
            evidence[target].update(names[identity])
            matched_traits[target].update(forms[identity])

    for key, kingdom, name, lineage, target in backbone_rows(backbone):
        if target not in evidence:
            continue
        if key == target:
            accepted[key] = (kingdom, name, lineage)
        elif len(aliases[target]) < 40:
            aliases[target].add(name)

    checked = {(row[4][0], row[1]): row for row in seed}
    name_counts = Counter((accepted[key][0], accepted[key][1]) for key in evidence if key in accepted)
    output = defaultdict(list)
    for key, sources in evidence.items():
        if key not in accepted:
            continue
        kingdom, name, lineage = accepted[key]
        if name_counts[(kingdom, name)] > 1:
            continue
        prior = checked.pop((kingdom, name), None)
        if prior:
            sources.add(prior[3])
        # Preserve the independently verified current identifier and lineage for the curated baseline.
        output[kingdom].append([prior[0] if prior else str(key), name, prior[2] if prior else None,
                                 sorted(sources), prior[4] if prior else lineage,
                                 sorted(aliases[key] | set(prior[5] if prior and len(prior) > 5 else [])),
                                 sorted(matched_traits[key])])
    for (kingdom, _), row in checked.items():
        output[kingdom].append([*row[:3], [row[3]], row[4], row[5] if len(row) > 5 else [], []])
    for rows in output.values():
        rows.sort(key=lambda row: (row[1], row[0]))
    return output


def hash_file(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("wcvp", "backbone", "griis", "crosswalk", "aggregates", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    aggregate = json.loads(args.aggregates.read_text())
    output = build(args.wcvp, args.backbone, args.griis, json.loads(args.crosswalk.read_text()),
                   aggregate, json.loads((Path(__file__).parent / "greece-reviewed-seed.json").read_text()))
    names_path = Path(__file__).parent / "greece-inputs" / "greek-names.json"
    supplemental_names = json.loads(names_path.read_text())
    for rows in output.values():
        for row in rows:
            name = supplemental_names.get(row[0])
            if not row[2] and name and name["scientificName"] == row[1] and name["language"] == "ell":
                row[2] = name["greekName"]

    root = args.output / VERSION
    root.mkdir(exist_ok=True, parents=True)
    metadata = {k: {field: value for field, value in v.items() if field != "speciesKeys"}
                for k, v in aggregate["sources"].items()}
    metadata.update({
        "wcvp-2026-06-04": {"doi": "10.15468/6h8ucr", "license": "CC BY 4.0", "version": "2026-06-04", "scope": "TDWG:GRC and KRI"},
        "griis-1.3": {"doi": "10.15468/td6afd", "license": "CC BY 4.0", "version": "1.3", "scope": "GR / PRESENT"},
        "eoe": {"url": "https://ornithologiki.gr/el/ta-poulia-ths-elladas/katalogos-ton-poulion-tis-elladas",
                "license": "No stated open licence; individual factual names only", "version": "2026-12-07", "scope": "GR"},
        "wcvp": {"doi": "10.15468/6h8ucr", "license": "CC BY 4.0", "version": "2026-06-10", "scope": "GR / inherited reviewed rows"},
        "griis": {"doi": "10.15468/td6afd", "license": "CC BY 4.0", "version": "1.3", "scope": "GR / inherited reviewed row"},
        "kew": {"doi": "10.15468/ngrz4b", "license": "CC BY 4.0", "version": "2026-12-03", "scope": "GR / inherited reviewed rows"},
        "greek-names": {"doi": "10.48580/dgyy9", "license": "CC BY 4.0", "version": "2026-09-21", "scope": "vernacular names only"},
        "backbone": {"doi": "10.15468/39omei", "license": "CC BY 4.0", "version": "2023-08-28", "scope": "taxonomy only"},
    })
    manifest = {"version": VERSION, "country": "GR", "sources": metadata, "files": {},
                "inputSha256": {name: hash_file(getattr(args, name)) for name in
                                ("wcvp", "backbone", "griis", "crosswalk", "aggregates")}}
    manifest["inputSha256"]["greekNames"] = hash_file(names_path)
    for kingdom, shard in KINGDOMS.items():
        rows = output[kingdom]
        data = (json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
        (root / f"{shard}.json").write_bytes(data)
        manifest["files"][shard] = {"species": len(rows), "greekNames": sum(bool(r[2]) for r in rows),
                                     "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    (root / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(manifest["files"], indent=2))


if __name__ == "__main__":
    main()
