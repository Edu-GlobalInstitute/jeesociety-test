"""Writes the SVG for every figure the paper needs.

Drawn rather than photographed so they stay legible at phone width and in
grayscale: black line art on white, no colour carrying meaning, labels in a
serif face matching the question text.
"""
import os

OUT = os.path.join(os.path.dirname(__file__), "svg")
os.makedirs(OUT, exist_ok=True)

FONT = "Georgia, 'Times New Roman', serif"


def svg(name, w, h, body):
    doc = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
        f'viewBox="0 0 {w} {h}" font-family="{FONT}" font-size="15">'
        f'<rect width="{w}" height="{h}" fill="#fff"/>{body}</svg>'
    )
    with open(os.path.join(OUT, f"{name}.svg"), "w") as fh:
        fh.write(doc)
    return (name, w, h)


FIGS = []
S = 'stroke="#111" stroke-width="2" fill="none" stroke-linecap="round"'

# ----------------------------------------------------------- q8: the circuit
# 12 V cell, 2 ohm in series, then 6 ohm || 3 ohm.
def resistor(x, y, w=56, h=22, label="", lx=None, ly=None):
    """A box resistor centred vertically on y, drawn left-to-right from x."""
    g = f'<rect x="{x}" y="{y - h/2}" width="{w}" height="{h}" {S}/>'
    if label:
        g += (f'<text x="{lx if lx is not None else x + w/2}" '
              f'y="{ly if ly is not None else y - h/2 - 8}" '
              f'text-anchor="middle">{label}</text>')
    return g

body = []
# outer loop: battery left, top wire to the 2-ohm, then the parallel block, back along the bottom
body.append(f'<path d="M60 150 V70 H120" {S}/>')          # left wire up to R_series
body.append(resistor(120, 70, label="2 &#937;"))
body.append(f'<path d="M176 70 H230" {S}/>')               # to the parallel node
body.append(f'<path d="M230 70 V40 H250" {S}/>')           # up into 6 ohm branch
body.append(resistor(250, 40, label="6 &#937;"))
body.append(f'<path d="M306 40 H330 V70" {S}/>')
body.append(f'<path d="M230 70 V110 H250" {S}/>')          # down into 3 ohm branch
body.append(resistor(250, 110, label="3 &#937;", ly=136))
body.append(f'<path d="M306 110 H330 V70" {S}/>')
body.append(f'<path d="M330 70 H390 V150 H60" {S}/>')      # right wire down and back
# nodes
for nx, ny in ((230, 70), (330, 70)):
    body.append(f'<circle cx="{nx}" cy="{ny}" r="3.5" fill="#111"/>')
# battery symbol (long/short plates) on the left vertical wire
body.append('<path d="M46 142 H74" stroke="#111" stroke-width="2.5"/>')
body.append('<path d="M54 134 H66" stroke="#111" stroke-width="5"/>')
body.append('<text x="30" y="132" text-anchor="middle">12 V</text>')
FIGS.append(svg("circuit", 440, 190, "".join(body)))

# -------------------------------------------------------- q13: the v-t graph
AX = 'stroke="#111" stroke-width="2" fill="none"'
GRID = 'stroke="#c9c9c9" stroke-width="1" fill="none"'
x0, y0 = 70, 210          # origin in svg coords
px, py = 26, 7            # pixels per second, per m/s
body = []
# gridlines every 2 s and every 5 m/s
for t in range(0, 13, 2):
    gx = x0 + t * px
    body.append(f'<path d="M{gx} {y0} V{y0 - 22*py}" {GRID}/>')
for vv in range(0, 25, 5):
    gy = y0 - vv * py
    body.append(f'<path d="M{x0} {gy} H{x0 + 12*px}" {GRID}/>')
# axes
body.append(f'<path d="M{x0} {y0 - 22*py} V{y0} H{x0 + 12.6*px}" {AX}/>')
# the trace: 0->20 in 4s, flat to 10s, down to 0 at 12s
pts = [(0, 0), (4, 20), (10, 20), (12, 0)]
d = " ".join(("M" if i == 0 else "L") + f"{x0 + t*px} {y0 - v*py}" for i, (t, v) in enumerate(pts))
body.append(f'<path d="{d}" stroke="#111" stroke-width="2.5" fill="none" stroke-linejoin="round"/>')
# tick labels
for t in range(0, 13, 2):
    body.append(f'<text x="{x0 + t*px}" y="{y0 + 20}" text-anchor="middle" font-size="13">{t}</text>')
for vv in range(0, 25, 5):
    body.append(f'<text x="{x0 - 10}" y="{y0 - vv*py + 5}" text-anchor="end" font-size="13">{vv}</text>')
body.append(f'<text x="{x0 + 6.3*px}" y="{y0 + 44}" text-anchor="middle">time (s)</text>')
body.append(f'<text x="22" y="{y0 - 11*py}" text-anchor="middle" '
            f'transform="rotate(-90 22 {y0 - 11*py})">velocity (m s&#8315;&#185;)</text>')
FIGS.append(svg("vt_graph", 420, 270, "".join(body)))

# ------------------------------------------------------- q14: block on incline
# The slope is drawn at a true 30 degrees, because the question states 30 and a
# figure that disagrees with its own question is worse than no figure.
import math as _m
body = []
_bx0, _by0, _base = 55, 245, 330
_rise = _base * _m.tan(_m.radians(30))            # exact 30 degree rise
_apex_y = _by0 - _rise
body.append(f'<path d="M{_bx0} {_by0} H{_bx0+_base} V{_apex_y:.1f} Z" {S}/>')
# hatching under the base to read as ground
for hx in range(_bx0 + 6, _bx0 + _base + 2, 18):
    body.append(f'<path d="M{hx} {_by0} l-10 14" stroke="#111" stroke-width="1.2"/>')
# the block, sitting on the slope and rotated to match it
_mx = _bx0 + _base * 0.62
_my = _by0 - (_mx - _bx0) * _m.tan(_m.radians(30))
body.append(f'<g transform="translate({_mx:.1f} {_my - 24:.1f}) rotate(-30)">'
            f'<rect x="-22" y="-22" width="44" height="44" {S}/></g>')
# arrow down the slope, offset above the surface so it clears the line
body.append('<defs><marker id="ah" markerWidth="9" markerHeight="9" refX="7" refY="3" '
            'orient="auto"><path d="M0 0 L7 3 L0 6 z" fill="#111"/></marker></defs>')
_ax1, _ay1 = _bx0 + _base * 0.46, _by0 - (_base * 0.46) * _m.tan(_m.radians(30)) - 16
_ax2, _ay2 = _bx0 + _base * 0.30, _by0 - (_base * 0.30) * _m.tan(_m.radians(30)) - 16
body.append(f'<path d="M{_ax1:.1f} {_ay1:.1f} L{_ax2:.1f} {_ay2:.1f}" stroke="#111" '
            f'stroke-width="2" marker-end="url(#ah)"/>')
body.append(f'<text x="{(_ax1 + _ax2) / 2:.1f}" y="{(_ay1 + _ay2) / 2 - 14:.1f}" '
            f'text-anchor="middle" font-style="italic" font-size="14">constant v</text>')
# the angle, marked well inside the triangle so nothing overlaps
body.append(f'<path d="M{_bx0+62} {_by0} A62 62 0 0 0 {_bx0+62*_m.cos(_m.radians(30)):.1f} '
            f'{_by0-62*_m.sin(_m.radians(30)):.1f}" {S}/>')
body.append(f'<text x="{_bx0+76}" y="{_by0-14}" font-size="14">30&#176;</text>')
FIGS.append(svg("incline", 420, 275, "".join(body)))

# --------------------------------------------------------- q25: logic circuit
body = []
# AND gate: flat back, semicircular front
body.append(f'<path d="M150 50 H190 A32 32 0 0 1 190 114 H150 Z" {S}/>')
body.append('<text x="166" y="88" font-size="13">AND</text>')
# input leads
body.append(f'<path d="M70 66 H150" {S}/>')
body.append(f'<path d="M70 98 H150" {S}/>')
body.append('<text x="56" y="71" text-anchor="end" font-style="italic">A</text>')
body.append('<text x="56" y="103" text-anchor="end" font-style="italic">B</text>')
# wire between gates
body.append(f'<path d="M222 82 H262" {S}/>')
# NOT gate: triangle plus bubble
body.append(f'<path d="M262 56 L312 82 L262 108 Z" {S}/>')
body.append(f'<circle cx="320" cy="82" r="8" {S}/>')
# Caption above the triangle, not inside it: at 12px the word was wider than the
# gap between the triangle's back edge and the inversion bubble.
body.append('<text x="284" y="44" text-anchor="middle" font-size="12">NOT</text>')
# output
body.append(f'<path d="M328 82 H386" {S}/>')
body.append('<text x="398" y="87" font-style="italic">Y</text>')
FIGS.append(svg("logic", 430, 160, "".join(body)))

# ------------------------------- q10: four stopping-potential vs frequency graphs
def pe_graph(name, kind):
    ox, oy = 62, 118        # origin
    w, h = 250, 170
    b = []
    b.append(f'<path d="M{ox} 24 V{oy} H{w - 14}" {AX}/>')
    b.append(f'<text x="{(ox + w - 14)/2 + 10}" y="{oy + 34}" text-anchor="middle" font-size="13">frequency &#957;</text>')
    b.append(f'<text x="20" y="{oy - 44}" text-anchor="middle" font-size="13" '
             f'transform="rotate(-90 20 {oy - 44})">V&#8320;</text>')
    LINE = 'stroke="#111" stroke-width="2.5" fill="none"'
    if kind == "correct":
        # positive slope, negative intercept: starts on the nu-axis at the threshold
        b.append(f'<path d="M{ox + 52} {oy} L{w - 30} 36" {LINE}/>')
        # dashed continuation below the axis, to show the negative intercept
        b.append(f'<path d="M{ox} {oy + 26} L{ox + 52} {oy}" stroke="#111" '
                 f'stroke-width="1.6" fill="none" stroke-dasharray="5 4"/>')
        b.append(f'<text x="{ox + 54}" y="{oy + 18}" font-size="12">&#957;&#8320;</text>')
    elif kind == "through_origin":
        b.append(f'<path d="M{ox} {oy} L{w - 30} 36" {LINE}/>')
    elif kind == "curve":
        b.append(f'<path d="M{ox + 40} {oy} Q{ox + 120} {oy - 20} {w - 30} 40" {LINE}/>')
    else:  # negative slope
        b.append(f'<path d="M{ox} 36 L{w - 30} {oy}" {LINE}/>')
    return svg(name, w, h + 30, "".join(b))

FIGS.append(pe_graph("pe_a", "correct"))
FIGS.append(pe_graph("pe_b", "through_origin"))
FIGS.append(pe_graph("pe_c", "curve"))
FIGS.append(pe_graph("pe_d", "negative"))

# ----------------------------------- q28 solution: crystal field splitting
body = []
mid = 150
body.append(f'<text x="210" y="24" text-anchor="middle" font-size="14">'
            f'Octahedral field, strong-field ligand (CN&#8315;)</text>')
# free-ion level (dashed, degenerate)
body.append(f'<path d="M40 {mid} H120" stroke="#111" stroke-width="2" stroke-dasharray="5 4"/>')
body.append(f'<text x="80" y="{mid + 26}" text-anchor="middle" font-size="12">free ion</text>')
body.append(f'<text x="80" y="{mid - 12}" text-anchor="middle" font-size="12">3d&#8309;</text>')
# split levels
eg_y, t2g_y = mid - 56, mid + 34
for i in range(2):   # eg: two orbitals, empty
    bx = 238 + i * 54
    body.append(f'<path d="M{bx} {eg_y} h40" stroke="#111" stroke-width="2.5"/>')
for i in range(3):   # t2g: three orbitals
    bx = 206 + i * 54
    body.append(f'<path d="M{bx} {t2g_y} h40" stroke="#111" stroke-width="2.5"/>')
# electrons: t2g^5 = two pairs and one single
def up(x, y):
    return (f'<path d="M{x} {y+13} V{y-13}" stroke="#111" stroke-width="1.6"/>'
            f'<path d="M{x} {y-13} l-4 6 M{x} {y-13} l4 6" stroke="#111" stroke-width="1.6"/>')
def down(x, y):
    return (f'<path d="M{x} {y-13} V{y+13}" stroke="#111" stroke-width="1.6"/>'
            f'<path d="M{x} {y+13} l-4 -6 M{x} {y+13} l4 -6" stroke="#111" stroke-width="1.6"/>')
# orbital 1 and 2 paired, orbital 3 single
body.append(up(218, t2g_y - 2) + down(232, t2g_y - 2))
body.append(up(272, t2g_y - 2) + down(286, t2g_y - 2))
body.append(up(326, t2g_y - 2))
body.append(f'<text x="196" y="{t2g_y + 34}" font-size="13" font-style="italic">t</text>'
            f'<text x="204" y="{t2g_y + 38}" font-size="10">2g</text>')
body.append(f'<text x="286" y="{eg_y - 14}" font-size="13" font-style="italic">e</text>'
            f'<text x="294" y="{eg_y - 10}" font-size="10">g</text>')
# the splitting gap
body.append(f'<path d="M372 {eg_y} V{t2g_y}" stroke="#111" stroke-width="1.4" '
            f'marker-end="url(#ah2)" marker-start="url(#ah2)"/>')
body.append('<defs><marker id="ah2" markerWidth="9" markerHeight="9" refX="3" refY="3" '
            'orient="auto"><path d="M0 0 L6 3 L0 6 z" fill="#111"/></marker></defs>')
body.append(f'<text x="386" y="{mid - 6}" font-size="13">&#916;</text>'
            f'<text x="396" y="{mid - 2}" font-size="10">o</text>')
body.append(f'<text x="210" y="{mid + 92}" text-anchor="middle" font-size="13">'
            f'one unpaired electron &#8658; &#956; = &#8730;3 &#8776; 1.73 BM</text>')
FIGS.append(svg("cft", 430, 260, "".join(body)))

if __name__ == "__main__":
    for name, w, h in FIGS:
        print(f"{name}.svg  {w}x{h}")
    print(f"{len(FIGS)} figures written to {OUT}")
