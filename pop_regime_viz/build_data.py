# /// script
# requires-python = ">=3.11"
# dependencies = ["openpyxl"]
# ///
"""Write src/regime_population.json: billions of people in Free, Partly Free and Not Free countries.

Run with: uv run build_data.py

Every year is the UN mid-year population of each country, added up by the country's Freedom House
status in that year. After the last rated year the status is held fixed and only population changes.
Places Freedom House does not rate as countries are Unknown. The script stops when a name has no
country code, a country has two ratings in one year, or the parts do not add up to the UN world total.
"""
import csv, datetime, gzip, hashlib, html, io, json, pathlib, re, unicodedata, urllib.request
from collections import defaultdict

import openpyxl

UN = "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_TotalPopulationBySex.csv.gz"
FH = "https://freedomhouse.org/sites/default/files/2025-02/Country_and_Territory_Ratings_and_Statuses_FIW_1973-2024.xlsx"
# The ratings file ends with 2024. The edition of 2026, which rates 2025, is only on the status page. When a newer
# edition replaces that page, point 2025 to an Internet Archive copy (there is one of 1 September 2026).
FH_PAGES = {2025: "https://freedomhouse.org/country/scores"}
FIRST, LAST = 1972, 2100
STATUS = {"F": "Free", "PF": "PartlyFree", "NF": "NotFree"}

# Freedom House gives names, not codes. These are the names that differ from the UN's.
CODES = {
    "Bolivia": "BOL", "Brunei": "BRN", "Congo (Brazzaville)": "COG", "Congo (Kinshasa)": "COD",
    "Czech Republic": "CZE", "Iran": "IRN", "Kosovo": "XKX", "Laos": "LAO", "Micronesia": "FSM",
    "Moldova": "MDA", "Netherlands": "NLD", "North Korea": "PRK", "Republic of the Congo": "COG",
    "Russia": "RUS", "South Korea": "KOR", "St. Kitts and Nevis": "KNA", "St. Lucia": "LCA",
    "St. Vincent and the Grenadines": "VCT", "Syria": "SYR", "Taiwan": "TWN", "Tanzania": "TZA",
    "The Bahamas": "BHS", "The Gambia": "GMB", "Turkey": "TUR", "United States": "USA",
    "Venezuela": "VEN", "Vietnam": "VNM",
}
# A state's rating also covers the parts that later left it, in years when a part has no rating of its own.
PARTS = {
    "USSR": "ARM AZE BLR EST GEO KAZ KGZ LVA LTU MDA RUS TJK TKM UKR UZB",
    "Yugoslavia": "BIH HRV MKD MNE SRB SVN XKX",
    "Serbia and Montenegro": "SRB MNE",
    "Czechoslovakia": "CZE SVK",
    "Ethiopia": "ETH ERI",
    "Sudan": "SDN SSD",
}
# The UN counts these as one country throughout. Shares of the population are from Correlates of War,
# National Material Capabilities v7, and move by less than two points over the years used.
SHARES = {
    "Germany, E.": ("DEU", 0.21), "Germany, W.": ("DEU", 0.79),
    "Yemen, S.": ("YEM", 0.23), "Yemen, N.": ("YEM", 0.77),
    "Vietnam, S.": ("VNM", 0.46), "Vietnam, N.": ("VNM", 0.54),
}


def download(url):
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=300) as reply:
        return reply.read()


def plain(name):
    return unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().replace("'", "").strip().lower()


def read_population(data):
    """Return {code: name}, {year: {code: thousands}} and {year: world thousands}."""
    names, people, world = {}, defaultdict(dict), {}
    for row in csv.DictReader(io.TextIOWrapper(gzip.open(io.BytesIO(data)), "utf-8-sig")):
        year = int(row["Time"])
        if row["Variant"] != "Medium" or not FIRST <= year <= LAST:
            continue
        if row["LocID"] == "900":
            world[year] = float(row["PopTotal"])
        elif row["LocTypeName"] == "Country/Area":
            code = row["ISO3_code"]
            names[code] = row["Location"]
            people[year][code] = float(row["PopTotal"])
    return names, people, world


def read_ratings(workbook):
    """Return {year: {name: status}} from the country sheet of the ratings file."""
    sheet = openpyxl.load_workbook(io.BytesIO(workbook), data_only=True)["Country Ratings, Statuses "]
    _, periods, _, *rows = sheet.iter_rows(values_only=True)
    ratings = {}
    for column, period in enumerate(periods):
        if column and period:
            # "Jan.1981-Aug. 1982" and the other odd periods are filed under the year they end in.
            ratings[int(str(period)[-4:])] = {
                # South Africa 1972 is "F (NF)": Free for whites, Not Free for the Black majority.
                row[0].strip(): "NF" if row[column + 2] == "F (NF)" else row[column + 2]
                for row in rows if row[0] and row[column + 2] in (*STATUS, "F (NF)")
            }
    ratings[1981] = ratings[1982]
    return ratings


def read_page(page, edition):
    """Return {name: status} from Freedom House's status page, without territories (marked *)."""
    statuses = {}
    for row in re.findall(r"<tr.*?</tr>", page.decode(), re.S):
        cell = re.search(r'country_name"><a[^>]*>([^<]+)<.*?/freedom-world/(\d+)".*?class="status[^>]*>([^<]+)<', row, re.S)
        if cell and "*" not in cell[1]:
            if int(cell[2]) != edition:
                raise SystemExit(f"The status page shows edition {cell[2]}, not {edition}")
            statuses[html.unescape(cell[1]).strip()] = "".join(word[0] for word in cell[3].split())
    return statuses


def status_by_code(ratings, names):
    """Return {code: [(status, share of the population)]} for one year."""
    by_name = {plain(name): code for code, name in names.items()}
    result = {}
    for name, status in ratings.items():
        if name in PARTS or name in SHARES:
            continue
        code = CODES.get(name) or by_name.get(plain(name))
        if code not in names:
            raise SystemExit(f"No country code for Freedom House's {name!r}")
        if code in result:
            raise SystemExit(f"{name!r} is rated twice in one year")
        result[code] = [(status, 1)]
    own = set(result)
    for name, status in ratings.items():
        for code in PARTS.get(name, "").split():
            if code not in own:
                if code in result:
                    raise SystemExit(f"{names[code]} belongs to two states in one year")
                result[code] = [(status, 1)]
        if name in SHARES:
            code, share = SHARES[name]
            result.setdefault(code, []).append((status, share))
    for code, parts in result.items():
        if code not in names:
            raise SystemExit(f"The UN file has no country with the code {code}")
        if abs(sum(share for _, share in parts) - 1) > 1e-9:
            raise SystemExit(f"The parts of {names[code]} do not add up to one")
    return result


def add_up(people, statuses, world):
    totals = dict.fromkeys([*STATUS.values(), "Unknown"], 0.0)
    for code, count in people.items():
        for status, share in statuses.get(code, [(None, 1)]):
            totals[STATUS.get(status, "Unknown")] += count * share
    if abs(sum(totals.values()) - world) > 1:
        raise SystemExit(f"The parts add up to {sum(totals.values()):.0f} thousand, the UN world total is {world:.0f}")
    return totals


def build(un, fh, pages):
    names, people, world = read_population(un)
    ratings = read_ratings(fh) | {year: read_page(page, year + 1) for year, page in pages.items()}
    rated_to = max(ratings)
    if set(ratings) != set(range(FIRST, rated_to + 1)) or set(people) != set(range(FIRST, LAST + 1)):
        raise SystemExit("A year is missing from the sources")
    statuses = {year: status_by_code(rated, names) for year, rated in ratings.items()}
    for year in pages:
        if statuses[year].keys() != statuses[year - 1].keys():
            raise SystemExit(f"The status page for {year} does not list the same countries as {year - 1}")
    rows = []
    for year in range(FIRST, LAST + 1):
        totals = add_up(people[year], statuses[min(year, rated_to)], world[year])
        rows.append({"year": year} | {key: round(value / 1e6, 6) for key, value in totals.items()})
    unknown = {names[code]: count for code, count in people[rated_to].items() if code not in statuses[rated_to]}
    return rated_to, rows, unknown


def main():
    files = {url: download(url) for url in (UN, FH, *FH_PAGES.values())}
    rated_to, rows, unknown = build(files[UN], files[FH], {year: files[url] for year, url in FH_PAGES.items()})
    licences = {UN: "CC BY 3.0 IGO"}
    sources = [
        {"url": url, "downloaded": str(datetime.date.today()), "sha256": hashlib.sha256(data).hexdigest(),
         "licence": licences.get(url, "Freedom House content permissions: free for noncommercial use with credit")}
        for url, data in files.items()
    ]
    out = pathlib.Path(__file__).parent / "src" / "regime_population.json"
    one_per_line = lambda items: "[\n    " + ",\n    ".join(map(json.dumps, items)) + "\n  ]"
    out.write_text(f'{{\n  "ratedTo": {rated_to},\n  "sources": {one_per_line(sources)},\n  "rows": {one_per_line(rows)}\n}}\n')
    print(f"Wrote {len(rows)} years to {out}")
    print(f"Unknown in {rated_to}: {sum(unknown.values()) / 1e3:.1f} million in {len(unknown)} places, the largest:")
    for name, count in sorted(unknown.items(), key=lambda item: -item[1])[:8]:
        print(f"  {name}: {count / 1e3:.1f} million")


if __name__ == "__main__":
    main()
