"""Look up licensed candidate photos for accepted catalogue taxa. Never auto-approve images."""
import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

from greece_sources import read_json

WIKIDATA = "https://www.wikidata.org/w/api.php"
COMMONS = "https://commons.wikimedia.org/w/api.php"
INAT = "https://api.inaturalist.org/v1/taxa/autocomplete"
CC = "https://creativecommons.org/"
CC_LICENSE = re.compile(r"https?://creativecommons\.org/licenses/(by|by-sa)/(2\.0|2\.5|3\.0|4\.0)/?")
CC_ZERO = "https://creativecommons.org/publicdomain/zero/1.0/"
PD_MARK = "https://creativecommons.org/publicdomain/mark/1.0/"


class PlainText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)


def plain(value):
    parser = PlainText()
    parser.feed(value or "")
    return " ".join(" ".join(parser.parts).split())


def license_for(url, short):
    if match := CC_LICENSE.fullmatch(url or ""):
        kind, version = match.groups()
        label = "CC " + kind.upper() + " " + version
        if short.casefold() == label.casefold():
            return label, f"{CC}licenses/{kind}/{version}/"
    canonical = (url or "").replace("http://", "https://", 1).rstrip("/") + "/"
    if canonical == CC_ZERO and short.casefold() in {"cc0", "cc0 1.0"}:
        return "CC0 1.0", CC_ZERO
    if canonical == PD_MARK and short.casefold() in {"public domain", "pdm", "public domain mark"}:
        return "Public Domain Mark 1.0", PD_MARK
    return None


def https_host(url, hosts):
    parsed = urlsplit(url or "")
    return parsed.scheme == "https" and parsed.hostname in hosts and not parsed.username and not parsed.password


def claims(entity, prop):
    return [item["mainsnak"]["datavalue"]["value"] for item in entity.get("claims", {}).get(prop, [])
            if item.get("rank") != "deprecated" and "datavalue" in item.get("mainsnak", {})]


def query(endpoint, read, **params):
    return read(endpoint + "?" + urlencode(params))


def commons_candidate(species, read):
    key, name = species[:2]
    choices = query(WIKIDATA, read, action="wbsearchentities", search=name, language="en", limit=5, format="json")
    ids = [row["id"] for row in choices.get("search", [])]
    if not ids:
        return None
    data = query(WIKIDATA, read, action="wbgetentities", ids="|".join(ids), props="claims", format="json")
    matches = [entity for entity in data["entities"].values()
               if set(claims(entity, "P225")) == {name}
               and (not claims(entity, "P846") or {str(key)} == {str(value) for value in claims(entity, "P846")})]
    if len(matches) != 1:
        return None
    entity = matches[0]
    images = claims(entity, "P18")
    if not images:
        return None
    # Prefer the source's ordering inside one verified taxon. Multiple photos of
    # an unambiguous species are not conflicting species identities.
    titles = "|".join("File:" + image for image in images[:5])
    result = query(COMMONS, read, action="query", titles=titles, prop="imageinfo",
                   iiprop="url|extmetadata|mime", iiurlwidth=400, format="json", formatversion=2)
    eligible = []
    for page in result.get("query", {}).get("pages", []):
        if not page.get("imageinfo"):
            continue
        info = page["imageinfo"][0]
        if info.get("mime") not in {"image/jpeg", "image/png"}:
            continue
        metadata = info.get("extmetadata", {})

        def field(name):
            return plain(metadata.get(name, {}).get("value"))

        license = license_for(field("LicenseUrl"), field("LicenseShortName"))
        creator = field("Artist")
        original, thumbnail = info.get("url"), info.get("thumburl")
        source = info.get("descriptionurl")
        if (not license or not creator or "unknown" in creator.casefold() or field("Restrictions")
                or not https_host(original, {"upload.wikimedia.org"})
                or not https_host(thumbnail, {"upload.wikimedia.org", "thumb.wikimedia.org"})
                or not https_host(source, {"commons.wikimedia.org"})):
            continue
        eligible.append(candidate(species, original.split("?")[0], thumbnail.split("?")[0], source, creator, license, {
            "provider": "Wikimedia Commons", "wikidata": entity["id"], "scientificName": name,
            "wikidataProperties": ["P225", "P18"], "gbifIdMatches": bool(claims(entity, "P846")),
            "commonsFile": page["title"],
        }))
    priority = {"CC0": 0, "Public": 1, "CC BY": 2, "CC BY-SA": 3}
    return min(eligible, key=lambda item: next((priority[name] for name in reversed(priority)
                                                if item["license"].startswith(name)), 4), default=None)


class LicenseLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = set()

    def handle_starttag(self, tag, attrs):
        if tag != "a":
            return
        url = dict(attrs).get("href") or ""
        if urlsplit(url).hostname == "creativecommons.org":
            self.urls.add(url)


def inat_license(code, api_url, page):
    links = LicenseLinks()
    if api_url:
        links.urls.add(api_url)
    elif page:
        links.feed(page)
    candidates = set()
    for url in links.urls:
        match = CC_LICENSE.fullmatch(url)
        if code == "cc0":
            license = license_for(url, "CC0 1.0")
        elif match and code == "cc-" + match.group(1):
            license = license_for(url, "CC " + match.group(1).upper() + " " + match.group(2))
        else:
            license = None
        if license:
            candidates.add(license)
    return next(iter(candidates)) if len(candidates) == 1 else None


def inat_candidate(species, read, read_page=None):
    _, name = species[:2]
    result = query(INAT, read, q=name, rank="species", is_active="true", per_page=10)
    matches = [item for item in result.get("results", []) if item.get("name") == name
               and item.get("rank") == "species" and item.get("is_active") is True]
    if len(matches) != 1:
        return None
    taxon = matches[0]
    photo = taxon.get("default_photo") or {}
    code = photo.get("license_code")
    hosts = {"inaturalist-open-data.s3.amazonaws.com", "static.inaturalist.org"}
    square = photo.get("square_url") or photo.get("url")
    medium = photo.get("medium_url") or photo.get("url")
    creator = photo.get("attribution")
    if (code not in {"cc0", "cc-by", "cc-by-sa"} or not creator or not isinstance(photo.get("id"), int)
            or not https_host(square, hosts) or not https_host(medium, hosts)):
        return None
    source = f'https://www.inaturalist.org/photos/{photo["id"]}'
    api_license = photo.get("license_url")
    license = inat_license(code, api_license, read_page(source) if not api_license and read_page else None)
    if not license:
        return None
    original = re.sub(r"/(square|small|medium|large)(\.[A-Za-z]+)$", r"/original\2", medium)
    return candidate(species, original, medium, source,
                     creator, license, {"provider": "iNaturalist", "taxon": taxon["id"],
                                        "scientificName": name, "exactActiveSpecies": True})


def candidate(species, image, thumbnail, source, creator, license, evidence):
    return {"speciesKey": str(species[0]), "scientificName": species[1], "imageUrl": image,
            "thumbnailUrl": thumbnail, "sourceUrl": source, "creator": creator,
            "license": license[0], "licenseUrl": license[1], "matchingEvidence": evidence,
            "reviewStatus": "pending", "fungalReviewRequired": species[4][0] == 5}


def approved_photos(cache, reviews, catalogue):
    """Promote only an explicitly reviewed taxon/image pair. No provider data is trusted to approve itself."""
    output = {}
    for review in reviews:
        key = str(review["speciesKey"])
        item = cache.get(key, {}).get("candidate")
        if (not item or key not in catalogue or item["scientificName"] != catalogue[key][1]
                or review.get("imageUrl") != item["imageUrl"]
                or not review.get("taxonConfirmed") or not review.get("photographConfirmed")
                or not review.get("reviewer") or not review.get("date")
                or (item["fungalReviewRequired"] and not review.get("fungalEvidence"))):
            raise ValueError(f"Unverified photograph review: {key}")
        if key in output:
            raise ValueError(f"Duplicate photograph review: {key}")
        output[key] = {**item, "reviewStatus": "approved",
                       "review": {name: review[name] for name in ("reviewer", "date")}}
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalogue", type=Path, help="directory with the three shards")
    parser.add_argument("cache", type=Path, help="review-only JSON, outside the browser catalogue")
    parser.add_argument("--keys", nargs="+", default=[], help="accepted GBIF keys to check (max 30)")
    parser.add_argument("--reviews", type=Path)
    parser.add_argument("--approved-output", type=Path)
    args = parser.parse_args()
    if bool(args.reviews) != bool(args.approved_output) or not (args.keys or args.reviews):
        parser.error("Provide keys, or both a review file and an approved output")
    if len(args.keys) > 30:
        parser.error("Request 1–30 species per run")
    taxa = {row[0]: row for name in ("fauna", "flora", "fungi")
            for row in json.loads((args.catalogue / (name + ".json")).read_text())}
    cache = json.loads(args.cache.read_text()) if args.cache.exists() else {}

    def paced(url):
        time.sleep(1.25)
        return read_json(url)

    def read_photo_page(url):
        time.sleep(1.25)
        request = Request(url, headers={"User-Agent": "Terra-Greece/7.4.3 (github.com/dimitrisreg-sudo/Terra-greece)"})
        with urlopen(request, timeout=30) as response:
            # Read only sufficient metadata. The page itself is never persisted.
            return response.read(512 * 1024).decode("utf-8", errors="replace")

    for key in dict.fromkeys(args.keys):
        if key not in taxa:
            parser.error(f"{key} is not in the country catalogue")
        if key in cache:
            continue
        species = taxa[key]
        try:
            photo = commons_candidate(species, paced) or inat_candidate(species, paced, read_photo_page)
        except HTTPError as error:
            if error.code == 429:
                raise SystemExit(f"Rate limited; resume after Retry-After: {error.headers.get('Retry-After', 'not supplied')}")
            raise
        cache[key] = {"scientificName": species[1], "candidate": photo}
        args.cache.write_text(json.dumps(cache, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    approved = {}
    if args.reviews:
        approved = approved_photos(cache, json.loads(args.reviews.read_text()), taxa)
        args.approved_output.write_text(json.dumps(approved, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(sum(item["candidate"] is not None and key not in approved for key, item in cache.items()), "pending candidates")


if __name__ == "__main__":
    main()
