"""Pack JSC's as-flown Orion vectors and DE440s Moon for the offline replay.

Run from the checkout with Python 3, numpy, scipy and jplephem. See
docs/artemis-orbit.md for original archive URLs and the validation split.
"""
from datetime import datetime
from pathlib import Path
from sys import argv
from zipfile import ZipFile

import numpy as np
from jplephem.spk import SPK
from scipy.interpolate import CubicHermiteSpline
from scipy.optimize import brentq


epoch = datetime(2022, 11, 16, 6, 47, 44)
with ZipFile(argv[1]) as archive:
    rows = archive.read("Post_TLI_Orion_AsFlown_20221213_EPH_OEM.asc").decode().splitlines()
orion = []
for row in rows:
    if row.startswith("2022-"):
        iso, *state = row.split()
        t = (datetime.fromisoformat(iso) - epoch).total_seconds()
        orion.append([t, *map(float, state)])
orion = np.asarray(orion)


def path(rows):
    return CubicHermiteSpline(rows[:, 0], rows[:, 1:4], rows[:, 4:])


def condense(rows, scale=1):
    # Split only where another fit sample needs it. Keep denser sampling
    # through thrust transients, the lunar passes and both Earth approaches.
    def segment(lo, hi):
        if hi <= lo + 1:
            return [lo]
        interior = rows[lo + 1:hi]
        times = interior[:, 0]
        predict = path(rows[[lo, hi]])
        pos = np.linalg.norm(predict(times) - interior[:, 1:4], axis=1)
        vel = np.linalg.norm(predict(times, 1) - interior[:, 4:], axis=1)
        score = np.maximum(pos / .030, vel / .0001)
        if score.max() <= scale:
            return [lo]
        mid = lo + 1 + score.argmax()
        return segment(lo, mid) + segment(mid, hi)

    return rows[segment(0, len(rows) - 1) + [len(rows) - 1]]


def bridge_updates(rows):
    # Some filtered arc boundaries change the estimated position by many
    # km with no corresponding change in velocity. Spread each step across
    # a short window so it cannot cause a fictitious high-speed manoeuvre.
    bridged = rows.copy()
    t = rows[:, 0]
    dt = np.diff(t)
    dv = np.linalg.norm(np.diff(rows[:, 4:], axis=0), axis=1)
    dr = np.diff(rows[:, 1:4], axis=0) - (rows[1:, 4:] + rows[:-1, 4:]) * dt[:, None] / 2
    jump = np.linalg.norm(dr, axis=1)
    # Exclude fast flybys, Earth approaches and high-thrust manoeuvres.
    cuts = np.where((jump > .1) & (dv / dt < .000060) & (dt < 310))[0]
    print(len(cuts), "bridged updates, largest step (km)", jump[cuts].max())
    for i in cuts:
        span = max(1200, jump[i] * 60)
        centre = (t[i + 1] + t[i]) / 2
        u = np.clip((t - centre) / (2 * span) + .5, 0, 1)
        delta = u*u*(3 - 2*u) - (t > centre)
        bridged[:, 1:4] += np.outer(delta, dr[i])
        bridged[:, 4:] += np.outer(3*u*(1-u) / span, dr[i])
    return bridged


# Reserve every fifth regular coast sample and both sides of each
# EME2000 equator crossing. Keep all changes of cadence in the fit.
times = orion[:, 0]
hold = (np.arange(len(times)) % 5 == 3) & (times > 25000) & (times < 2170000)
steps = np.diff(times)
regular = np.isclose(steps, 240)
hold[1:] &= regular
hold[:-1] &= regular
for approach in [454193, 1677374]:
    hold &= abs(times - approach) > 20000
crossings = np.where(orion[:-1, 3] * orion[1:, 3] < 0)[0]
for i in crossings:
    hold[i:i+2] = True
training = bridge_updates(orion[~hold])
fit = condense(training)
print(len(fit), "of", len(orion), "vectors retained")
check = orion[hold]


def emit(name, rows):
    rows = rows.copy()
    rows[:, 1:4] = np.round(rows[:, 1:4], 6)
    rows[:, 4:] = np.round(rows[:, 4:], 10)
    lines = [f"export const {name} = ["]
    for row in rows:
        lines.append("  [" + ", ".join(str(float(v)) for v in row) + "],")
    lines.append("];\n")
    return "\n".join(lines)


def errors(estimate, truth, scale):
    diff = np.linalg.norm(estimate - truth, axis=1) * scale
    print(f"  n={len(diff)}, median {np.median(diff):.5f}, RMS {np.sqrt(np.mean(diff**2)):.4f}, worst {max(diff):.4f}")


for trial in (condense(training, 100), fit):
    print(len(trial), "knots, Orion holdout position (m), velocity (m/s)")
    curve = path(trial)
    errors(curve(check[:, 0]), check[:, 1:4], 1000)
    errors(curve(check[:, 0], 1), check[:, 4:], 1000)
    for north in [True, False]:
        residuals = []
        for i in crossings:
            if (orion[i, 6] > 0) != north:
                continue
            observed = path(orion[i:i+2])
            target = brentq(lambda t: observed(t)[2], times[i], times[i+1])
            estimate = brentq(lambda t: curve(t)[2], target-120, target+120)
            residuals.append(estimate - target)
        v = np.asarray(residuals)
        print("North" if north else "South", len(v), "bias, RMS, worst (s)",
              v.mean(), np.sqrt(np.mean(v**2)), abs(v).max())

# DE440s gives Earth and Moon relative to their barycentre. TT−UTC was
# 69.184 s. Neglecting periodic TDB−TT costs under two metres at lunar speed.
kernel = SPK.open(argv[2])
t = np.arange(-21600, times[-1] + 43200, 10800)
tdb = 2451545 + ((epoch - datetime(2000, 1, 1, 12)).total_seconds() + t + 69.184) / 86400
p, v = kernel[3, 301].compute_and_differentiate(tdb)
pe, ve = kernel[3, 399].compute_and_differentiate(tdb)
moon = np.column_stack([t, (p - pe).T, (v - ve).T / 86400])
print("Moon position (m) at midpoints")
errors(path(moon[::2])(moon[1::2, 0]), moon[1::2, 1:4], 1000)
content = ("// Generated by scripts/artemis-ephemeris.py from NASA/JSC OEM and JPL DE440s.\n"
           "// Seconds since launch UTC, geocentric EME2000 x,y,z (km), vx,vy,vz (km/s).\n"
           + emit("orionStates", fit) + "\n" + emit("moonStates", moon[::2]))
Path("src/spacecraft/artemis-ephemeris.mjs").write_text(content)
