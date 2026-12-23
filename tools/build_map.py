"""Builds public/map-data.js: Sri Lanka as a character grid, with Census 2024 values.

Reads a public Sri Lanka Facts release and atlas bundle. Run with that project's Python:
  ../srilankafacts/pipeline/.venv/bin/python tools/build_map.py <release dir> <atlas dir>
"""
import json, sys
from pathlib import Path
import pyarrow.parquet as pq
from shapely.geometry import shape, Point
from shapely.strtree import STRtree

release, atlas = Path(sys.argv[1]), Path(sys.argv[2])
COLS, CHAR_ASPECT = 72, 0.5          # character width / line height, as set in site.css
LAYERS = {
    "people": "population_total",
    "firewood": "households_cooking_firewood_share",
    "water": "households_water_pipe_nwsdb_share",
    "older": "population_age_60_plus_share",
}
units = json.loads((atlas / "units.json").read_text())
values = {}
for f in (release / "observations").glob("census-2024-*.parquet"):
    t = pq.read_table(f, columns=["indicator_id", "geography_id", "value", "breakdown"],
                      filters=[("indicator_id", "in", list(LAYERS.values()))])
    for r in t.to_pylist():
        if r["geography_id"] in units and not r["breakdown"]:
            values[r["indicator_id"], r["geography_id"]] = r["value"]

feats = json.loads((atlas / "overview.geojson").read_text())["features"]
shapes = [shape(f["geometry"]) for f in feats]
ds_ids = [f["properties"]["ds"] for f in feats]
dist_of = {f["properties"]["ds"]: f["properties"]["district"] for f in feats}
tree = STRtree(shapes)
x0 = min(s.bounds[0] for s in shapes); x1 = max(s.bounds[2] for s in shapes)
y0 = min(s.bounds[1] for s in shapes); y1 = max(s.bounds[3] for s in shapes)
step = (x1 - x0) / COLS
row_step = step * 0.991 / CHAR_ASPECT  # 0.991 = cos(7.8 degrees), the island's middle latitude
rows = round((y1 - y0) / row_step)

def value(layer, gid):
    v = values.get((LAYERS[layer], gid))
    if v is None: return None
    return round(v / units[gid]["a"]) if layer == "people" else round(v, 1)

districts = sorted({d for d in dist_of.values()})
used, grid = [], []
for r in range(rows):
    line = []
    for c in range(COLS):
        p = Point(x0 + (c + .5) * step, y1 - (r + .5) * row_step)
        hit = [i for i in tree.query(p) if shapes[i].contains(p)]
        if not hit: line.append(-1); continue
        ds = ds_ids[hit[0]]
        if ds not in used: used.append(ds)
        line.append(used.index(ds))
    grid.append(line)

out = {
    "cols": COLS, "grid": grid,
    "ds": [[districts.index(dist_of[d])] + [value(k, d) for k in LAYERS] for d in used],
    "districts": [{"id": d, "name": units[d]["n"], "pop": values[LAYERS["people"], d],
                   "v": [value(k, d) for k in LAYERS]} for d in districts],
    "country": {"pop": values[LAYERS["people"], "LK"], "v": [value(k, "LK") for k in LAYERS]},
}
Path("public/map-data.js").write_text("window.ISLAND=" + json.dumps(out, separators=(",", ":")) + ";\n")
print(rows, "rows;", len(used), "of", len(set(ds_ids)), "DS divisions hit; districts on map:", len({x[0] for x in out["ds"]}), out["country"])
for i, d in enumerate(out["districts"]): print(d["name"], sum(x >= 0 and out["ds"][x][0] == i for l in grid for x in l), d["pop"], d["v"])
missing=[k for k in out["ds"] if None in k]; print("DS with missing values:", len(missing))
