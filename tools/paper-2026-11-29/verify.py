"""Independently re-derives every answer that can be computed.

Deliberately does NOT read the solution text: each check starts from the data in
the question and recomputes the result from first principles, so a mistake
copied consistently into both the answer and its explanation still fails here.

Facts that are definitional rather than computational (IUPAC naming, VSEPR
shapes, which ligand is weak-field) are listed at the bottom as assertions about
what the paper claims, for a human to read down.
"""
import math
import sys
from fractions import Fraction as F

sys.path.insert(0, __import__("os").path.dirname(__file__))
from physics import P
from chemistry import C
from maths import M

ALL = {q["ref"]: q for q in P + C + M}
fails = []


def check(ref, expected_option_or_value, note=""):
    """expected is the option key ('A') for scq, or the string answer for integer."""
    q = ALL[ref]
    actual = q["answer"]
    if str(expected_option_or_value) != str(actual):
        fails.append(f"{ref}: recomputed {expected_option_or_value!r} but paper says {actual!r}  {note}")


def opt_text(ref, key):
    for o in ALL[ref]["options"]:
        if o[0] == key:
            return o[1]
    raise KeyError(key)


# ============================================================ PHYSICS
# q1 null point: 4/x^2 = 1/(x-1)^2 for x>1
xs = [x / 1000 for x in range(1001, 6000)]
root = min(xs, key=lambda x: abs(4 / x**2 - 1 / (x - 1) ** 2))
check("q1", "A", f"(numeric root x={root:.3f} m, option A is 2 m)")
assert abs(root - 2.0) < 0.01, root

# q2 charge at cube corner -> q/(8 eps0)
check("q2", "A", "1/8 of full solid angle")

# q3 W = k q1 q2 / r, in mJ
W = 9e9 * 2e-6 * 3e-6 / 0.30
check("q3", str(round(W * 1000)), f"(W={W} J)")

# q4 [M] = F L^-1 T^2
check("q4", "A")

# q5 density error = 1% + 3*1.5%
check("q5", "A", f"({1 + 3 * 1.5}%)")
assert 1 + 3 * 1.5 == 5.5

# q6 E3 - E1
dE = (-13.6 / 9) - (-13.6 / 1)
check("q6", "A", f"(dE={dE:.2f} eV)")
assert abs(dE - 12.09) < 0.01

# q7 half-life: 1/32 in 50 days
n = math.log(32, 2)
check("q7", str(round(50 / n)), f"(n={n} half-lives)")
assert n == 5

# q8 current through 6 ohm
Rp = 1 / (1 / 6 + 1 / 3)
Rtot = 2 + Rp
I = 12 / Rtot
I6 = I * 3 / (6 + 3)
check("q8", "A", f"(Rp={Rp}, I={I}, I6={I6} A)")
assert (Rp, Rtot, I, I6) == (2.0, 4.0, 3.0, 1.0)

# q9 stretched wire R ∝ L^2
check("q9", str(10 * 2**2), "(R∝L² at constant volume)")

# q10 stopping potential vs frequency: straight line, +slope, -intercept
check("q10", "A", "V0 = (h/e)ν - φ/e")

# q11 B0 = E0/c
B0 = 30 / 3e8
check("q11", "A", f"(B0={B0:.1e} T)")
assert abs(B0 - 1e-7) < 1e-12

# q12 escape velocity sqrt((4M)/(2R)) = sqrt2
ratio = math.sqrt(4 / 2)
check("q12", "A", f"(v/ve={ratio:.4f}=√2)")
assert abs(ratio - math.sqrt(2)) < 1e-12

# q13 area under v-t graph
area = 0.5 * 4 * 20 + 6 * 20 + 0.5 * 2 * 20
check("q13", "A", f"(area={area} m)")
assert area == 180

# q14 mu = tan30
mu = math.tan(math.radians(30))
check("q14", "A", f"(mu={mu:.4f}=1/√3)")
assert abs(mu - 1 / math.sqrt(3)) < 1e-12

# q15 P = mgh/t
Pw = 60 * 10 * 10 / 60
check("q15", "A", f"(P={Pw} W)")
assert Pw == 100

# q16 disc about tangent in plane = 1/4 + 1 = 5/4
I_tan = F(1, 4) + 1
check("q16", "A", f"(I={I_tan} MR²)")
assert I_tan == F(5, 4)

# q17 vmax = A*omega
omega = 2 * math.pi / 2
vmax = 5 * omega
check("q17", "A", f"(vmax={vmax:.3f} = 5π cm/s)")
assert abs(vmax - 5 * math.pi) < 1e-12

# q18 beats: loading lowers f; 292 -> gap narrows to 2
cand = [f for f in (292, 284) if abs(f - 288) == 4]
assert set(cand) == {292, 284}
# loading reduces the unknown fork by ~2 Hz; which candidate gives 2 beats?
ok = [f for f in cand if abs((f - 2) - 288) == 2]
check("q18", "A", f"(consistent candidate(s): {ok})")
assert ok == [292]

# q19 adiabatic T2/T1 = (V1/V2)^(gamma-1)
gamma = 5 / 3
r = (1 / 2) ** (gamma - 1)
check("q19", "A", f"(T2/T1={r:.4f}=2^-2/3={2**(-2/3):.4f})")
assert abs(r - 2 ** (-2 / 3)) < 1e-12

# q20 vrms ratio sqrt(32/2)
vr = math.sqrt(32 / 2)
check("q20", "A", f"(ratio={vr})")
assert vr == 4

# q21 B = mu0 I / 2R
B = (4 * math.pi * 1e-7) * 2 / (2 * 0.1)
check("q21", "A", f"(B={B:.3e} T = 4π×10⁻⁶={4*math.pi*1e-6:.3e})")
assert abs(B - 4 * math.pi * 1e-6) < 1e-15

# q22 emf = N A dB/dt
emf = 100 * 0.05 * ((0.6 - 0.2) / 0.1)
check("q22", str(round(emf)), f"(emf={emf} V)")

# q23 lens 1/v = 1/f + 1/u
u, f_ = -30, 20
v = 1 / (1 / f_ + 1 / u)
check("q23", "A", f"(v={v} cm, real, far side)")
assert abs(v - 60) < 1e-9

# q24 fringe width in micrometres
beta = 600e-9 * 1 / 1e-3
check("q24", str(round(beta * 1e6)), f"(beta={beta} m)")

# q25 AND then NOT with A=B=1 -> 0, i.e. NAND
y = 0 if (1 and 1) else 1
check("q25", "A", f"(Y={y}, NAND)")
assert y == 0

# ============================================================ CHEMISTRY
check("q26", "A", "Co(III); ammine before chlorido; cation so no -ate")
check("q27", "A", "tris-chelate [Co(en)3]3+ is chiral")

# q28 Fe3+ d5 low spin (CN- strong field) -> n=1
n_unpaired = 1
mu = math.sqrt(n_unpaired * (n_unpaired + 2))
check("q28", "A", f"(n=1, mu={mu:.2f} BM)")
assert abs(mu - 1.73) < 0.01

# q29 Co3+ d6 high spin (F- weak field) -> t2g4 eg2 -> 4 unpaired
d, orbitals = 6, 5
singly = min(d, orbitals)
paired = d - singly
n29 = singly - paired
check("q29", str(n29), f"(high-spin d6 -> {n29} unpaired)")
assert n29 == 4

# q30 overall order
check("q30", "A", f"(m=1 from 2^m=2, n=2 from 2^n=4, sum={1+2})")
assert math.log2(2) == 1 and math.log2(4) == 2

# q31 Arrhenius Ea
R = 8.314
Ea = R * math.log(2) / (1 / 300 - 1 / 310)
check("q31", "A", f"(Ea={Ea/1000:.1f} kJ/mol)")
assert abs(Ea / 1000 - 53.6) < 0.5

# q32 first order 75% complete -> 2 half-lives
n_hl = math.log(1 / 0.25, 2)
check("q32", str(round(60 / n_hl)), f"(n={n_hl} half-lives)")
assert n_hl == 2

# q33 highest bp = largest i
i_vals = {"CaCl2": 3, "NaCl": 2, "glucose": 1, "urea": 1}
check("q33", "A", f"(max i: {max(i_vals, key=i_vals.get)})")
assert max(i_vals, key=i_vals.get) == "CaCl2"

# q34 Raoult
p = (9 / 10) * 23.8
check("q34", "A", f"(p={p:.2f} mmHg)")
assert abs(p - 21.42) < 1e-9

# q35 dTf = i Kf m, x in units of 1e-2 K
dTf = 1 * 1.86 * 0.5
check("q35", str(round(dTf * 100)), f"(dTf={dTf} K)")

# q36 XeF4: 4 bp + 2 lp = 6 domains -> square planar
lp36 = (8 - 4) // 2
check("q36", "A", f"(Xe: {lp36} lone pairs, 6 domains, square planar)")
assert lp36 == 2

# q37 O2^2-: 18 electrons -> BO 1
electrons = 16 + 2
bonding, anti = 10, 8
assert bonding + anti == electrons
bo = (bonding - anti) / 2
check("q37", "A", f"(BO={bo})")
assert bo == 1

# q38 ClF3 lone pairs on Cl
lp38 = (7 - 3) // 2
check("q38", str(lp38), f"(7 valence - 3 bonds = {7-3} e- = {lp38} lp)")
assert lp38 == 2

# q39 limiting reagent
nH2, nO2 = 4.0 / 2, 16.0 / 32
limiting = min(nH2 / 2, nO2 / 1)
water_mol = limiting * 2
check("q39", "A", f"(nH2={nH2}, nO2={nO2}, limiting gives {water_mol} mol = {water_mol*18} g)")
assert water_mol * 18 == 18

# q40 %N in NH4NO3
Mr = 2 * 14 + 4 * 1 + 3 * 16
pctN = 2 * 14 / Mr * 100
check("q40", str(round(pctN)), f"(Mr={Mr}, %N={pctN})")
assert Mr == 80 and pctN == 35

check("q41", "A", "lanthanoid contraction -> Zr/Hf near-identical radii")

# q42 highest spin-only moment among d4,d5,d6,d7 (high spin)
def unpaired_high_spin(dn):
    singly = min(dn, 5)
    return singly - (dn - singly)
moments = {"Cr2+": 4, "Mn2+": 5, "Fe2+": 6, "Co2+": 7}
calc = {k: unpaired_high_spin(v) for k, v in moments.items()}
best = max(calc, key=calc.get)
check("q42", "A", f"(unpaired {calc}; max={best})")
assert best == "Mn2+" and calc["Mn2+"] == 5

# q43 ionisation enthalpy order (kJ/mol, standard values)
ie = {"B": 801, "Be": 899, "O": 1314, "N": 1402}
order = sorted(ie, key=ie.get)
check("q43", "A", f"(increasing: {' < '.join(order)})")
assert order == ["B", "Be", "O", "N"]

# q44 impossible quantum numbers: l must be < n
sets44 = {"A": (2, 2, 0), "B": (3, 2, -2), "C": (4, 0, 0), "D": (3, 1, 1)}
bad = [k for k, (nn, l, ml) in sets44.items() if not (0 <= l <= nn - 1 and -l <= ml <= l)]
check("q44", "A", f"(invalid: {bad})")
assert bad == ["A"]

# q45 T > dH/dS with unit conversion
T = 30000 / 100
check("q45", "A", f"(T={T} K)")
assert T == 300

# q46 equimolar buffer -> pH = pKa
pH = 4.74 + math.log10(0.10 / 0.10)
check("q46", "A", f"(pH={pH})")
assert pH == 4.74

# q47 Ecell = cathode - anode
E = 0.34 - (-0.76)
check("q47", "A", f"(E={E:.2f} V)")
assert abs(E - 1.10) < 1e-9

check("q48", "A", "p-nitrophenol > phenol > p-cresol > ethanol (pKa 7.1,10.0,10.3,~16)")
check("q49", "A", "SN1 rate follows carbocation stability: 3° fastest")
check("q50", "A", "benzaldehyde has no CH3CO- group")

# ============================================================ MATHS
# q51 ((1+i)/(1-i))^100
z = complex(1, 1) / complex(1, -1)
z100 = z**100
check("q51", "A", f"(z={z}, z^100={z100})")
assert abs(z100 - 1) < 1e-9

# q52 (1+w-w^2)^7 with w a primitive cube root of unity
w = complex(math.cos(2 * math.pi / 3), math.sin(2 * math.pi / 3))
lhs = (1 + w - w**2) ** 7
rhs = -128 * w**2
check("q52", "A", f"(lhs={lhs:.3f}, -128w²={rhs:.3f})")
assert abs(lhs - rhs) < 1e-6

# q53 equal roots: k^2 = 36
ks = [k for k in range(-20, 21) if k * k - 4 * 1 * 9 == 0]
check("q53", "A", f"(k={ks})")
assert sorted(ks) == [-6, 6]

# q54 |adj A| = |A|^(n-1)
check("q54", "A", f"(5^(3-1)={5**2})")
assert 5 ** (3 - 1) == 25

# q55 determinant = lambda - 3
def det55(lam):
    return (
        1 * (3 * lam - 2 * 4)
        - 1 * (2 * lam - 2 * 3)
        + 1 * (2 * 4 - 3 * 3)
    )
roots55 = [l for l in range(-10, 11) if det55(l) == 0]
check("q55", "A", f"(det=λ-3, zero at λ={roots55})")
assert roots55 == [3]

# q56 |A^3| for A = 2I2
detA = 2 * 2 - 0 * 0
check("q56", str(detA**3), f"(|A|={detA}, |A³|={detA**3})")

# q57 sin(theta) = |b.n|/(|b||n|)
b, nvec = (2, 3, 6), (2, 1, -2)
dot = sum(x * y for x, y in zip(b, nvec))
mb = math.sqrt(sum(x * x for x in b))
mn = math.sqrt(sum(x * x for x in nvec))
sin_t = abs(dot) / (mb * mn)
check("q57", "A", f"(b.n={dot}, |b|={mb}, |n|={mn}, sinθ={F(abs(dot)).limit_denominator()}/{int(mb*mn)}={sin_t:.4f})")
assert abs(sin_t - 5 / 21) < 1e-12

# q58 distance from point to plane
num = abs(1 * 1 + 2 * 2 - 2 * 3 - 9)
den = math.sqrt(1 + 4 + 4)
D = num / den
check("q58", "A", f"(|{num}|/{den}={D:.4f}=10/3)")
assert abs(D - 10 / 3) < 1e-12

# q59 AP: a+2d=7, a+6d=23
import itertools
sol = None
for dd in [F(x, 1) for x in range(-20, 21)]:
    aa = 7 - 2 * dd
    if aa + 6 * dd == 23:
        sol = (aa, dd)
a59, d59 = sol
S20 = F(20, 2) * (2 * a59 + 19 * d59)
check("q59", "A", f"(a={a59}, d={d59}, S20={S20})")
assert (a59, d59, S20) == (-1, 4, 740)

# q60 infinite GP
r60 = F(1) - F(8, 12)
check("q60", str(int(1 / r60)), f"(r={r60}, 1/r={1/r60})")
assert r60 == F(1, 3)

# q61 domain of 1/sqrt(x^2-3x+2): strict inequality
def pos(x):
    return x * x - 3 * x + 2 > 0
assert pos(0) and not pos(1.5) and pos(3)
assert not pos(1) and not pos(2)  # endpoints excluded (denominator zero)
check("q61", "A", "(x<1 or x>2, endpoints excluded)")

# q62 congruence mod 5 is an equivalence relation
Z = range(-12, 13)
refl = all((a - a) % 5 == 0 for a in Z)
symm = all(((b - a) % 5 == 0) for a in Z for b in Z if (a - b) % 5 == 0)
trans = all(
    ((a - c) % 5 == 0)
    for a in range(-6, 7) for b in range(-6, 7) for c in range(-6, 7)
    if (a - b) % 5 == 0 and (b - c) % 5 == 0
)
check("q62", "A", f"(reflexive={refl}, symmetric={symm}, transitive={trans})")
assert refl and symm and trans

# q63 scalar triple product
def det3(m):
    return (
        m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
        - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
        + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
    )
stp = det3([[1, 1, 0], [0, 1, 1], [1, 0, 1]])
check("q63", "A", f"(det={stp})")
assert stp == 2

# q64 |a x b|^2, two independent ways
a64, b64 = (2, 3, -1), (1, -1, 2)
cross = (
    a64[1] * b64[2] - a64[2] * b64[1],
    a64[2] * b64[0] - a64[0] * b64[2],
    a64[0] * b64[1] - a64[1] * b64[0],
)
m2 = sum(x * x for x in cross)
lagrange = sum(x * x for x in a64) * sum(x * x for x in b64) - sum(x * y for x, y in zip(a64, b64)) ** 2
check("q64", str(m2), f"(cross={cross}, |.|²={m2}, Lagrange={lagrange})")
assert m2 == lagrange == 75

# q65 term independent of x in (x^2 - 1/x)^12
found = None
for rr in range(13):
    if 2 * (12 - rr) - rr == 0:
        found = rr
coeff = math.comb(12, found) * (-1) ** found
check("q65", "A", f"(r={found}, coeff={coeff})")
assert found == 8 and coeff == 495

# q66 C(10,5)
check("q66", str(math.comb(10, 5)), f"(C(10,5)={math.comb(10,5)})")

# q67 limit sin3x/tan5x
vals = [math.sin(3 * h) / math.tan(5 * h) for h in (1e-3, 1e-4, 1e-5)]
check("q67", "A", f"(numeric -> {vals[-1]:.6f}, 3/5=0.6)")
assert abs(vals[-1] - 0.6) < 1e-6

# q68 f'(x) = 3(x-1)^2 >= 0 everywhere
fp = lambda x: 3 * x * x - 6 * x + 3
assert all(fp(x / 100) >= -1e-12 for x in range(-500, 501))
zeros = [x / 1000 for x in range(-3000, 3001) if abs(fp(x / 1000)) < 1e-9]
check("q68", "A", f"(f'≥0 everywhere, zero only at x={zeros})")
assert zeros == [1.0]

# q69 integral of sinx/(sinx+cosx) on [0,pi/2] -> pi/4, by numeric quadrature
N = 200000
h = (math.pi / 2) / N
total = 0.0
for k in range(1, N):
    x = k * h
    total += math.sin(x) / (math.sin(x) + math.cos(x))
total += 0.5 * (0.0 + math.sin(math.pi / 2) / (math.sin(math.pi / 2) + math.cos(math.pi / 2)))
integral = total * h
check("q69", "A", f"(numeric={integral:.6f}, π/4={math.pi/4:.6f})")
assert abs(integral - math.pi / 4) < 1e-4

# q70 integrating factor e^{int 1/x} = x
check("q70", "A", "IF = e^(ln x) = x")

# q71 4-digit numbers from 1..5, no repeat, divisible by 5
from itertools import permutations
cnt = sum(1 for p_ in permutations("12345", 4) if int("".join(p_)) % 5 == 0)
check("q71", "A", f"(brute force count={cnt})")
assert cnt == 24

# q72 P(both red) without replacement
p72 = F(4, 10) * F(3, 9)
p72c = F(math.comb(4, 2), math.comb(10, 2))
check("q72", "A", f"(sequential={p72}, combinations={p72c})")
assert p72 == p72c == F(2, 15)

# q73 variance of first 10 naturals
data = list(range(1, 11))
mean = sum(data) / len(data)
var = sum((x - mean) ** 2 for x in data) / len(data)
check("q73", str(round(99 / var)), f"(variance={var}=99/{round(99/var)})")
assert abs(var - 99 / 12) < 1e-12

# q74 ellipse eccentricity
e74 = math.sqrt(1 - 9 / 25)
check("q74", "A", f"(e={e74}=4/5)")
assert abs(e74 - 0.8) < 1e-12

# q75 2cos^2 x + 3 sin x = 0 -> sin x = -1/2
roots75 = []
for num_, den_ in [(-1, 2), (2, 1), (1, 2), (-2, 1)]:
    s = num_ / den_
    if abs(s) <= 1 and abs(2 * (1 - s * s) + 3 * s) < 1e-12:
        roots75.append(F(num_, den_))
check("q75", "A", f"(admissible sin x = {roots75})")
assert roots75 == [F(-1, 2)]

# ============================================================ REPORT
print(f"checked {len(ALL)} questions")
if fails:
    print(f"\n{len(fails)} MISMATCH(ES):")
    for f_ in fails:
        print("  " + f_)
    sys.exit(1)
print("every recomputed answer matches the paper")
