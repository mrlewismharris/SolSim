"""Reconstruct Artemis I entry. Print the row block for artemis-orbit.js.

Run offline with NumPy and SciPy. The source measurements, units, constraints,
solver assumptions and independent checks are in docs/artemis-orbit.md.
"""

from math import pi

import numpy as np
from scipy.interpolate import CubicSpline, CubicHermiteSpline
from scipy.optimize import least_squares

knots = np.array(
    [
        0,
        15,
        28,
        38,
        46,
        54,
        62,
        69,
        76,
        83.475,
        90,
        96,
        102.475,
        109,
        115.475,
        123,
        132,
        145,
        160,
        181,
        205,
        230,
        256.45,
        280,
        310,
        340,
        380,
        421,
        462,
        500,
        525,
        551.425,
        580,
        610,
        635,
        660,
        685,
        700,
        713.425,
        730,
        749,
        766,
        782,
        793.425,
        805,
        817,
        827.425,
        836,
        845,
        855,
        864.4,
        874,
        882.4,
        895,
        910,
        929,
        950.125,
    ]
)
# Coarse geographical prior from the original entry sketch. Only the
# interface state and skip height are precise. The interior guesses have
# loose 0.33° north, 3.8 km vertical and 0.34° east weights in the residual.
prior_rows = np.array(
    [
        [0, -25.82847, 121.92, -120.08071, 0.096553534, -1.08477706, 0.004507646],
        [60, -20.001, 72.4, -119.825, 0.097, -0.54, 0.0036],
        [119, -14.62, 57.1, -119.65, 0.083, 0, 0.0018],
        [180, -9.94, 61, -119.58, 0.071, 0.102, 0.0009],
        [260, -4.52, 71.8, -119.51, 0.0664, 0.145, 0.0012],
        [421, 5.96, 287400 * 0.0003048, -119.25, 0.064, 0, 0.0019],
        [551.425, 14.24, 76.8, -118.98, 0.063, -0.152, 0.0021],
        [700, 22.81, 53, -118.67, 0.047, -0.128, 0.0021],
        [790, 26.11, 40, -118.42, 0.024, -0.19, 0.0031],
        [850, 27.137, 25, -118.226, 0.008, -0.26, 0.0023],
        [882.4, 27.307, 17.4, -118.16, 0.0013, -0.195, 0.0009],
        [950.125, 27.3475, 7.23, -118.1235, 0.00016, -0.1, 0.00035],
    ]
)
seed = CubicHermiteSpline(prior_rows[:, 0], prior_rows[:, 1:4], prior_rows[:, 4:])(knots)
start = prior_rows[0, 4:]
end = prior_rows[-1, 4:]
scale = np.array([110, 1, 105])
deg = np.pi / 180
s = np.zeros((len(knots), 3))
s[0] = seed[0]
s[-1] = seed[-1]

q = knots

# Precompute value and derivative operators. The clamped endpoints
# enforce position and velocity at entry and the forward cover release.
spline = CubicSpline(knots, np.eye(len(knots)), bc_type="clamped")
P, V, A = [spline(q, nu=i)[:, 1:-1] for i in range(3)]
off = CubicSpline(knots, s, bc_type=((1, start), (1, end)))
b, c, d = [off(q, nu=i) for i in range(3)]


# US Standard Atmosphere 1976, kg/m³ at 5 km steps, matching earth-flight.js.
Us = np.array(
    [
        1.225,
        0.73643,
        0.41351,
        0.19476,
        0.08891,
        0.040084,
        0.01841,
        0.0084634,
        0.0039957,
        0.0019663,
        0.0010269,
        0.0005681,
        0.00030968,
        0.00016321,
        8.2829e-5,
        3.9921e-5,
        1.8458e-5,
        8.2195e-6,
        3.44e-6,
        1.3873e-6,
        5.6044e-7,
        2.3325e-7,
        9.6734e-8,
        4.2794e-8,
        2.2199e-8,
    ]
)


def unpack(u):
    a = u.reshape(-1, 3) / scale
    return b + P @ a, c + V @ a, d + A @ a


def accel(u):
    pos, vel, acc = unpack(u)
    phi, h, _ = (pos * [deg, 1e3, deg]).T
    p, w, l = (vel * [deg, 1e3, deg]).T
    pp, ww, ll = (acc * [deg, 1e3, deg]).T
    e = 0.00669437999014
    z = 1 - e * np.sin(phi) ** 2
    rn = 6378137 / np.sqrt(z)
    rm = rn * (1 - e) / z
    rm_dot = rm * (3 * e * np.cos(phi) * np.sin(phi) * p / z)
    ax = rn + h
    ay = rm + h
    la = l + 2 * pi / 86164.0905
    # Earth-relative north, east, up. Angular rates use an inertial longitude.
    vn = ay * p
    ve = ax * np.cos(phi) * l
    v2 = ax * np.cos(phi) * la
    speed = np.sqrt(vn * vn + ve * ve + w * w)
    an = ay * pp + (rm_dot + 2 * w) * p + v2 * la * np.sin(phi)
    ae = ax * np.cos(phi) * ll + 2 * la * (np.cos(phi) * w - np.sin(phi) * vn)
    au = ww - vn * p - v2 * la * np.cos(phi)
    # Remove J2 gravity to recover the specific force sensed by an IMU.
    x = ax * np.cos(phi)
    y = (ax - rn * e) * np.sin(phi)
    r = np.hypot(x, y)
    f = 1.5 * 0.00108262668 * (6378137 / r) ** 2
    g = 3.986004418e14 / r**3
    gx = x * g * (1 + f * (1 - 5 * (y / r) ** 2))
    gy = y * g * (1 + f * (3 - 5 * (y / r) ** 2))
    an = an - gx * np.sin(phi) + gy * np.cos(phi)
    au = au + gx * np.cos(phi) + gy * np.sin(phi)
    drag = -(vn * an + ve * ae + w * au) / speed
    side = (ae * vn - an * ve) / np.hypot(vn, ve)
    lift = (au + drag * w / speed) * speed / np.hypot(vn, ve)
    force = np.sqrt(an * an + ae * ae + au * au)
    return speed, h, w, drag, lift, side, force


def at(t):
    return np.searchsorted(knots, t)


def fun(u, refine=False):
    speed, h, w, drag, lift, side, force = accel(u)
    pos, _, _ = unpack(u)
    # Approximate effective ballistic coefficients in kg/m² as a function
    # of speed in m/s. These priors allow for density and drag variation.
    beta = np.interp(
        speed, [100, 230, 330, 600, 1400, 2700, 7700, 11000], [441, 425, 335, 320, 314, 323, 326, 305]
    )
    density = np.exp(np.interp(h, np.arange(len(Us)) * 5000, np.log(Us)))
    pred = speed**2 * density * 0.5 / beta
    # Values regularise rather than specify the full bank history.
    ur = np.interp(
        q,
        [0, 83, 95, 102, 115, 135, 256, 551, 650, 712, 730, 770, 798, 829, 855, 866, 882, 950],
        [0.24, 0.24, -0.1, 0.025, 0.07, 0.02, 0, 0, 0.03, 0.165, 0.2, 0.226, 0.24, 0.18, 0.1, 0.06, 0, 0],
    )
    prior = np.interp(
        q,
        [0, 120, 200, 400, 560, 710, 780, 840, 910, 950],
        [0.23, 0.25, 0.23, 0.22, 0.22, 0.23, 0.23, 0.22, 0.17, 0.2],
    )
    side_dir = np.interp(
        q,
        [0, 83, 90, 110, 121, 380, 400, 707, 723, 786, 803, 818, 839, 856, 875, 950],
        [
            0.02,
            0.04,
            0.22,
            0.21,
            -0.22,
            -0.22,
            0.22,
            0.22,
            -0.11,
            -0.1,
            0.15,
            0.15,
            -0.18,
            -0.19,
            0.17,
            0.17,
        ],
    )
    ld = np.hypot(lift, side)
    i = at(421)
    j = at(551.425)
    k = at(882.4)
    # Dimensionless residuals. The first terms encourage reasonable drag,
    # lift and smooth changes of force. The bottom terms control the
    # guidance transition states from Rea et al. and the two load peaks.
    return np.r_[
        (drag - pred) / (0.22 * pred + 0.15),
        np.minimum(0, drag) / 0.015,
        (ld - prior * drag) / (0.063 * pred + 0.165),
        (lift - ur * drag) / (0.084 * pred + 0.14),
        (side - side_dir * drag) / (0.18 * pred + 0.19),
        np.diff(np.diff(drag) / np.diff(q)) / 0.18,
        np.diff(np.diff(lift) / np.diff(q)) / 0.12,
        np.diff(np.diff(side) / np.diff(q)) / 0.14,
        (pos[1:-1] - seed[1:-1]).flatten() / np.tile([0.33, 3.8, 0.34], len(q) - 2),
        (w[at(83.475)] + 210) / 2,
        (drag[at(256.45)] - 1.8288) / 0.025,
        (h[i] - 287400 * 0.3048) / 0.08,
        w[i] / 0.05,
        (speed[j] - 24100 * 0.3048) / 17,
        (speed[k] - 304) / 1,
        (h[k] - 16500) / 1200,
        (
            np.r_[
                (force[at(102.475)] - 4.05 * 9.80665) / 0.032,
                (force[at(713.425)] - 3.89 * 9.80665) / 0.032,
                np.maximum(force[:i] - 4.05 * 9.80665, 0) / 0.03,
                np.maximum(force[i:] - 3.89 * 9.80665, 0) / 0.03,
            ]
            if refine
            else []
        ),
        (drag[j] - 2.1) / 0.1,
        (pos[j, 2] + 119.00) / 0.035,
        np.minimum(h[i] - h[at(180) : at(700)], 0),
    ]


if __name__ == "__main__":
    initial = (seed[1:-1] * scale).ravel()

    # Settle the low-drag arc before adding the peak load constraints.
    for refine in (False, True):
        opt = least_squares(fun, initial, args=(refine,), max_nfev=120, x_scale="jac", ftol=1e-7)
        if not opt.success:
            raise RuntimeError(opt.message)
        initial = opt.x
    position, rate, _ = unpack(initial)
    for t, r, d in zip(knots, position, rate):
        when = {0: "e.entry", 551.425: "e.second", 950.125: "e.cover"}.get(t, f"e.entry + {t:g}")
        values = ", ".join(f"{x:.11f}".rstrip("0").rstrip(".") for x in [*r, *d])
        print(f"  row({when}, {values}),")
