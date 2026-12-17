"""Build the local star buffer from HYG 4.1 (CC BY-SA 4.0).

Usage: python scripts/stars.py path/to/hygdata_v41.csv
Source: https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT
"""
import csv
import struct
import sys
from pathlib import Path

with open(sys.argv[1], encoding="utf-8", newline="") as source:
    stars = []
    for row in csv.DictReader(source):
        if row["id"] == "0":  # The Sun is rendered separately.
            continue
        state = [float(row[k]) for k in ("x", "y", "z", "vx", "vy", "vz")]
        stars.append((*state, float(row["mag"]), float(row["ci"] or 0.45)))

# A brightness-sorted buffer allows drawing only the visible magnitude range.
stars.sort(key=lambda star: star[6])
out = Path(__file__).resolve().parents[1] / "public" / "hyg-v41.bin"
with out.open("wb") as stream:
    for star in stars:
        stream.write(struct.pack("<8f", *star))
print(f"{len(stars)} stars written to {out}")
