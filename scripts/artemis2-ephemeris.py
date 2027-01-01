"""Generate compact offline Orion BET, lunar and attitude tracks.

Usage: python3 scripts/artemis2-ephemeris.py <kernel-directory>
Requires spiceypy, numpy and scipy. Sources in docs/artemis2-orbit.md.
"""
from pathlib import Path
from sys import argv

import numpy as np
from numpy.linalg import norm
from scipy.interpolate import CubicHermiteSpline
from scipy.optimize import brentq
from scipy.spatial.transform import Rotation, Slerp
import spiceypy as sp


directory = Path(argv[1])
bet = "art002_rec_260402_260410_jsc_bet_revf"
ck = "art002_sc_rec_260402_260410_betv0_v1.bc"
for filename in ["naif0012.tls", "de430.bsp", bet + "_gapfill.bsp", bet + ".bsp",
                 "art002_nom_v0.tsc", "art002_v0.tf", ck]:
    sp.furnsh(str(directory / filename))
start = sp.str2et("2026-04-01T22:35:12")


def intervals(window):
    return np.asarray(list(window)).reshape(-1, 2)


def vectors(times, target):
    state, _ = sp.spkezr(str(target), start + times, "J2000", "NONE", "399")
    return np.column_stack([times, state])


def curve(rows):
    return CubicHermiteSpline(rows[:, 0], rows[:, 1:4], rows[:, 4:])


def decimate(rows, error):
    """Split at the largest interpolation residual until all samples fit."""
    def segment(lo, hi):
        if hi <= lo + 1:
            return [lo]
        residuals = error(rows[lo], rows[hi], rows[lo+1:hi])
        if residuals.max() <= 1:
            return [lo]
        mid = lo + 1 + residuals.argmax()
        return segment(lo, mid) + segment(mid, hi)

    return rows[segment(0, len(rows) - 1) + [len(rows) - 1]]


def condense(rows, scale=1):
    def error(a, b, samples):
        times = samples[:, 0]
        path = curve(np.stack([a, b]))
        pos = norm(path(times) - samples[:, 1:4], axis=1)
        vel = norm(path(times, 1) - samples[:, 4:], axis=1)
        return np.maximum(pos / .012, vel / .00012) / scale
    return decimate(rows, error)


def report(name, values):
    rms = np.sqrt(np.mean(values ** 2))
    print(f"{name} n={len(values)}, bias {values.mean():.7f}, "
          f"RMS {rms:.7f}, worst {max(abs(values)):.7f}")


def emit(name, rows, digits):
    lines = [f"export const {name} = ["]
    for row in rows:
        fields = [f"{x:.{n}f}".rstrip("0").rstrip(".") for x, n in zip(row, digits)]
        lines.append("  [" + ", ".join(fields) + "],")
    lines.append("];\n")
    return "\n".join(lines)


# Work at the kernel's native 10 s cadence, preserving both ends of
# each solution. Bridge the five short gaps with endpoint Hermite.
arcs = intervals(sp.spkcov(str(directory / (bet + ".bsp")), -24)) - start
times = np.concatenate([np.r_[np.arange(a, b - .05, 10), b] for a, b in arcs])
orion = vectors(times, -24)
# Two adjacent solutions disagree in position by 36 m and 190 m.
# A cubic over a 9-11 s gap would add several m/s to displayed speed.
# Distribute the mismatch on a smooth ramp over nearby coasting arcs.
training = orion.copy()
for i in np.where(np.diff(times) < 12)[0]:
    if np.isclose(times[i+1] - times[i], 10):
        continue
    delta = orion[i+1, 1:4] - orion[i, 1:4]
    delta -= (times[i+1] - times[i]) * (orion[i, 4:] + orion[i+1, 4:]) / 2
    if norm(delta) < .02:
        continue
    span = 300 if times[i] < 100000 else 1200
    mid = (times[i+1] + times[i]) / 2
    u = np.clip((times - mid) / (2 * span) + .5, 0, 1)
    training[:, 1:4] += np.outer(u*u*(3 - 2*u) - (times > mid), delta)
    training[:, 4:] += np.outer(3*u*(1-u) / span, delta)

# Reserve every fifth interior sample plus both sides of each equator
# crossing. Evaluate against the original BET, including the two joins.
crossings = np.where(orion[:-1, 3] * orion[1:, 3] < 0)[0]
hold = np.arange(len(times)) % 5 == 2
for endpoint in arcs.ravel():
    hold &= abs(times - endpoint) > 15
for i in crossings:
    hold[i:i+2] = True
test = orion[hold]
fit = condense(training[~hold])
for knots in [condense(training[~hold], 100), fit]:
    path = curve(knots)
    print("Orion knots", len(knots))
    report("position (m)", norm(path(test[:, 0]) - test[:, 1:4], axis=1) * 1000)
    report("speed vector (m/s)", norm(path(test[:, 0], 1) - test[:, 4:], axis=1) * 1000)
    for north in [True, False]:
        errors = []
        for i in crossings:
            if (orion[i, 6] > 0) != north:
                continue
            observed = curve(orion[i:i+2])
            target = brentq(lambda t: observed(t)[2], times[i], times[i+1])
            estimate = brentq(lambda t: path(t)[2], target - 30, target + 30)
            errors.append(estimate - target)
            print("  crossing", target, estimate)
        report("north (s)" if north else "south (s)", np.array(errors))

moon = vectors(np.arange(-21600, 820000, 5400), 301)
report("Moon (m)", 1000 * norm(curve(moon[::2])(moon[1::2, 0]) - moon[1::2, 1:4], axis=1))

# GNC +X is the docking end, +Z opposes the crew windows. Map the
# simulator's nose (+Y) and hatch side (+Z) to the GNC body frame.
transform = np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1]])
ranges = intervals(sp.ckcov(str(directory / ck), -24001, False, "INTERVAL", 0, "TDB"))
samples = np.concatenate([np.r_[np.arange(a+.01, b-1, 5), b-.01] for a, b in ranges if b-a > .1])
rotation = Rotation.from_matrix([
    sp.pxform("ART002_GNC", "J2000", et) @ transform for et in samples
])
attitude = np.column_stack([samples - start, rotation.as_quat()])


def slerp(rows, t):
    return Slerp(rows[:, 0], Rotation.from_quat(rows[:, 1:]))(t)


def difference(a, b, samples):
    q = slerp(np.stack([a, b]), samples[:, 0])
    actual = Rotation.from_quat(samples[:, 1:])
    return np.rad2deg((q.inv() * actual).magnitude()) / .45


att = decimate(attitude, difference)
print("attitude knots", len(att))
report("pointing (deg)", np.rad2deg((slerp(att, samples - start).inv() * rotation).magnitude()))
print("attitude gaps", len(ranges)-1, "longest", max(ranges[1:, 0]-ranges[:-1, 1]))
precision = [3, 6, 6, 6, 10, 10, 10]
content = ("// Generated by scripts/artemis2-ephemeris.py from JSC BET revF and DE430.\n"
           "// Seconds since 2026-04-01 22:35:12 UTC, geocentric J2000 km and km/s.\n"
           + emit("orionStates", fit, precision)
           + "\n" + emit("moonStates", moon[::2], precision)
           + "\n// BET v0 quaternions, model to J2000 (time, x, y, z, w).\n"
           + emit("orionAttitudes", att, [3, 6, 6, 6, 6]))
Path("src/spacecraft/artemis2-ephemeris.mjs").write_text(content)
