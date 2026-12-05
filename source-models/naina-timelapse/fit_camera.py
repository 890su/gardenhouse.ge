"""Recover the camera of the source visualization from house landmarks (run with Blender's Python).

blender -b --factory-startup --python fit_camera.py
Writes camera_match.json: Blender camera location, rotation, lens for a 36 mm sensor, pixel error.
"""
import json
import math
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
A, T, EXT, CH = 4.734, 0.044, 0.13, 2.0 / 15
Z0 = 0.45
BATH_Y = A / 2 - 1.85 - T
L_ROOF = A + 2 * 0.35
W, H = 1500, 1000   # naina-scene.png

# (world point, image pixel, weight). Pixels read from zoomed crops of naina-scene.png.
P = [
    ((-A / 2 - T / 2, -A / 2 - EXT, Z0), (310, 691), 1.0),        # front-left log ends, bottom
    ((-A / 2 - T / 2, -A / 2 - EXT, Z0 + 2.0), (310, 405), 1.0),  # front-left log ends, top
    ((A / 2 + EXT, -A / 2 - T / 2, Z0), (902, 742), 1.0),         # front-right corner, bottom
    ((A / 2 + EXT, -A / 2 - T / 2, Z0 + 2.0), (902, 427), 1.0),   # front-right corner, top
    ((A / 2 + EXT, A / 2, Z0), (1297, 662), 1.0),                 # back-right corner, bottom
    ((A / 2 + EXT, A / 2, Z0 + 2.0), (1297, 355), 1.0),           # back-right corner, top
    ((A / 2 + EXT, BATH_Y, Z0), (1142, 695), 0.8),                # partition log ends, bottom
    ((A / 2 + EXT, BATH_Y, Z0 + 2.0), (1142, 381), 0.8),          # partition log ends, top
    ((A / 2 + T / 2, 1.40, Z0 + 1.53), (1228, 404), 0.6),         # bathroom window centre
    ((1.10, -A / 2 - T / 2, Z0 + 1.40), (738, 490), 0.5),         # front window centre
    ((0.0, -L_ROOF / 2, Z0 + 2.0 + 0.15 + 0.6 + 0.05), (521, 283), 0.4),  # ridge at the front fascia
]
X = np.array([p[0] for p in P], float)
U = np.array([p[1] for p in P], float)
Wt = np.array([p[2] for p in P], float)


def rot(yaw):
    d = np.array([math.cos(yaw), math.sin(yaw), 0.0])     # level camera, forward
    x = np.array([math.sin(yaw), -math.cos(yaw), 0.0])    # right
    y = np.array([0, 0, -1.0])                            # down (OpenCV)
    return np.stack([x, y, d])


def project(p):
    cx_, cy_, cz_, yaw, f, cy = p
    R = rot(yaw)
    Xc = (R @ (X - np.array([cx_, cy_, cz_])).T).T
    return np.stack([f * Xc[:, 0] / Xc[:, 2] + W / 2, f * Xc[:, 1] / Xc[:, 2] + cy], 1)


def residual(p):
    return ((project(p) - U) * Wt[:, None]).ravel()


def solve(p, free):
    lam = 1e-3
    for it in range(400):
        r0 = residual(p)
        J = np.zeros((r0.size, len(p)))
        for j in free:
            d = np.zeros(len(p)); d[j] = 1e-6 * max(1, abs(p[j]))
            J[:, j] = (residual(p + d) - r0) / d[j]
        J = J[:, free]
        A_ = J.T @ J
        step_f = np.linalg.solve(A_ + lam * np.diag(np.diag(A_) + 1e-9), -(J.T @ r0))
        step = np.zeros(len(p)); step[free] = step_f
        if (residual(p + step) ** 2).sum() < (r0 ** 2).sum():
            p, lam = p + step, lam * 0.3
        else:
            lam *= 10
        if np.linalg.norm(step) < 1e-10 or lam > 1e12:
            break
    return p


def rms(p):
    return math.sqrt((((project(p) - U) ** 2).sum(1)).mean())


report = []
best = None
for f0 in (45 * W / 36,):   # natural 45 mm; the free fit drifts to telephoto on the generated image
    cands = []
    for eye in [(6, -11, 2.5), (8, -9, 3), (4, -13, 2), (10, -12, 4)]:
        yaw = math.atan2(0 - eye[1], 0.8 - eye[0])
        p = np.array([*eye, yaw, f0, 500.0])
        p = solve(p, [0, 1, 2, 3, 5])
        cands.append((rms(p), p))
    e, p = min(cands, key=lambda c: c[0])
    report.append((round(f0 * 36 / W, 1), round(e, 1)))
    if best is None or e < best[0]:
        best = (e, p)
pf = solve(best[1].copy(), [0, 1, 2, 3, 4, 5])
print('BY_LENS', report, 'FREE', round(pf[4] * 36 / W, 1), round(rms(pf), 1), flush=True)
err, p = best
cx_, cy_, cz_, yaw, f, cy = p
d = (math.cos(yaw), math.sin(yaw))
out = {
    'location': [float(cx_), float(cy_), float(cz_)],
    'rotation_euler': [math.pi / 2, 0.0, math.atan2(-d[0], d[1])],
    'lens_mm_36': float(f * 36 / W), 'focal_px': float(f),
    'principal_y_px': float(cy), 'image': [W, H],
    'shift_y': float((cy - H / 2) / W),
    'rms_px': err,
    'per_point_px': [round(float(v), 1) for v in np.sqrt(((project(p) - U) ** 2).sum(1))],
}
(HERE / 'camera_match.json').write_text(json.dumps(out, indent=2), encoding='utf-8')
print('FIT', json.dumps(out), flush=True)
