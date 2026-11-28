"""Physics: 25 questions (20 single-correct + 5 integer).

Figure placeholders are the strings FIG_* and are replaced with uploaded URLs
by seed.py once the images exist.
"""

P = [
# ---------------------------------------------------------------- Electrostatics (3)
dict(
    ref="q1", kind="scq", chapter="Electrostatics",
    topic="Null point of the field of two unlike point charges", difficulty="moderate",
    body=r"Two point charges $+4\,\mu\mathrm{C}$ and $-1\,\mu\mathrm{C}$ are held $1\ \mathrm{m}$ apart in vacuum. At what distance from the $+4\,\mu\mathrm{C}$ charge, on the line joining them, is the resultant electric field zero?",
    options=[("A", r"$2\ \mathrm{m}$"), ("B", r"$\tfrac{2}{3}\ \mathrm{m}$"),
             ("C", r"$1.5\ \mathrm{m}$"), ("D", r"$3\ \mathrm{m}$")],
    answer="A",
    solution=r"""The fields can only cancel where they point in opposite directions along the line.

Between the charges both fields point from $+4\,\mu\mathrm{C}$ towards $-1\,\mu\mathrm{C}$, so they add — no null point there. Beyond the $-1\,\mu\mathrm{C}$ charge the two oppose, and since that charge is the smaller one, its field can match the larger charge's there.

Let the point be at distance $x$ from $+4\,\mu\mathrm{C}$, with $x>1$:
$$\frac{k(4\mu)}{x^{2}}=\frac{k(1\mu)}{(x-1)^{2}}$$
$$\frac{4}{x^{2}}=\frac{1}{(x-1)^{2}}\ \Rightarrow\ \frac{2}{x}=\frac{1}{x-1}$$
$$2(x-1)=x\ \Rightarrow\ x=2\ \mathrm{m}$$

So the point is $2\ \mathrm{m}$ from the $+4\,\mu\mathrm{C}$ charge, i.e. $1\ \mathrm{m}$ beyond the negative one.

Note why $\tfrac{2}{3}\ \mathrm{m}$ is wrong: that solves $\frac{2}{x}=\frac{1}{1-x}$, the point *between* the charges, where the fields in fact reinforce. Taking square roots without checking direction is the usual trap here.""",
),
dict(
    ref="q2", kind="scq", chapter="Electrostatics",
    topic="Gauss's law — flux through a cube with the charge at a corner",
    difficulty="tough",
    body=r"A point charge $q$ is placed at one corner of a cube. The total electric flux through the whole cubical surface is:",
    options=[("A", r"$\dfrac{q}{8\varepsilon_0}$"), ("B", r"$\dfrac{q}{6\varepsilon_0}$"),
             ("C", r"$\dfrac{q}{\varepsilon_0}$"), ("D", r"$\dfrac{q}{24\varepsilon_0}$")],
    answer="A",
    solution=r"""Gauss's law gives $\phi=q_{\text{enclosed}}/\varepsilon_0$ only for a *closed* surface that actually encloses the charge. A charge sitting exactly on a corner is not enclosed by this one cube.

Use symmetry instead. Surround the corner with eight identical cubes stacked around that point — they fill all the space about it, and together they form a closed surface enclosing $q$. The total flux out of the eight is $q/\varepsilon_0$, and by symmetry each cube takes an equal share:
$$\phi_{\text{cube}}=\frac{1}{8}\cdot\frac{q}{\varepsilon_0}=\frac{q}{8\varepsilon_0}$$

As a check on where it goes: the three faces meeting at the corner carry zero flux, because the field at every point on them is directed along the face, not through it. The remaining three faces share the whole $q/8\varepsilon_0$ equally, at $q/24\varepsilon_0$ each — which is why option D is a tempting misread of the question.""",
),
dict(
    ref="q3", kind="integer", chapter="Electrostatics",
    topic="Work done in assembling a charge from infinity", difficulty="moderate",
    unit="mJ",
    body=r"""A charge of $+2\,\mu\mathrm{C}$ is brought from infinity to a point $0.30\ \mathrm{m}$ away from a fixed charge of $+3\,\mu\mathrm{C}$.

Taking $\dfrac{1}{4\pi\varepsilon_0}=9\times10^{9}\ \mathrm{N\,m^{2}\,C^{-2}}$, the work done by the external agent is $W$ millijoules. Find $W$.""",
    answer="180",
    solution=r"""Moving the charge slowly, the external work equals the change in electrostatic potential energy. At infinity the energy is zero, so

$$W=U_f-U_i=\frac{1}{4\pi\varepsilon_0}\frac{q_1q_2}{r}-0$$

$$W=\frac{(9\times10^{9})(2\times10^{-6})(3\times10^{-6})}{0.30}$$

Take the numerator first:
$$(9\times10^{9})(6\times10^{-12})=54\times10^{-3}=5.4\times10^{-2}$$

Then
$$W=\frac{5.4\times10^{-2}}{0.30}=0.18\ \mathrm{J}=180\ \mathrm{mJ}$$

So $W=180$.

The work is positive because the charges repel: an external agent must push against that repulsion all the way in. Had one charge been negative, $W$ would come out negative — the field would do the work instead.""",
),
# ---------------------------------------------------- Units and Measurements (2)
dict(
    ref="q4", kind="scq", chapter="Units and Measurements",
    topic="Dimensions in a non-standard set of base quantities", difficulty="easy",
    body=r"If force $(F)$, length $(L)$ and time $(T)$ are taken as the fundamental quantities, the dimensional formula of mass is:",
    options=[("A", r"$[F L^{-1} T^{2}]$"), ("B", r"$[F L T^{-2}]$"),
             ("C", r"$[F L^{-1} T^{-2}]$"), ("D", r"$[F L T^{2}]$")],
    answer="A",
    solution=r"""Start from Newton's second law, which is what ties force to mass:
$$F=ma\quad\Rightarrow\quad [F]=[M][LT^{-2}]$$

Rearrange for $[M]$, treating $F$, $L$, $T$ as the independent quantities:
$$[M]=\frac{[F]}{[LT^{-2}]}=[F][L^{-1}][T^{2}]=[F L^{-1} T^{2}]$$

A quick sanity check in SI: $1\ \mathrm{N}=1\ \mathrm{kg\,m\,s^{-2}}$, so $\mathrm{kg}=\mathrm{N\,m^{-1}\,s^{2}}$, matching $[F L^{-1} T^{2}]$ exactly.""",
),
dict(
    ref="q5", kind="scq", chapter="Units and Measurements",
    topic="Propagation of error in a derived quantity", difficulty="moderate",
    body=r"The mass of a sphere is measured to within $1\%$ and its diameter to within $1.5\%$. The maximum percentage error in the calculated density is:",
    options=[("A", r"$5.5\%$"), ("B", r"$2.5\%$"), ("C", r"$4.0\%$"), ("D", r"$7.0\%$")],
    answer="A",
    solution=r"""Density is mass over volume, and for a sphere the volume goes as the cube of the diameter:
$$\rho=\frac{m}{V}=\frac{m}{\frac{\pi}{6}d^{3}}\ \propto\ \frac{m}{d^{3}}$$

For a product or quotient of powers, the fractional errors add, each weighted by the magnitude of its exponent:
$$\frac{\Delta\rho}{\rho}=\frac{\Delta m}{m}+3\frac{\Delta d}{d}$$

$$=1\%+3(1.5\%)=1\%+4.5\%=5.5\%$$

Two things worth noting. The exponent multiplies the error, so the diameter — measured less precisely *and* cubed — dominates: improving the mass measurement would barely help. And the signs are not tracked: for a *maximum* error the contributions are added in magnitude, since the worst case is when they happen to push the same way.""",
),
# -------------------------------------------------------- Atoms and Nuclei (2)
dict(
    ref="q6", kind="scq", chapter="Atoms and Nuclei",
    topic="Bohr model — excitation energy of hydrogen", difficulty="moderate",
    body=r"The energy required to excite a hydrogen atom from its ground state to the $n=3$ state is approximately:",
    options=[("A", r"$12.09\ \mathrm{eV}$"), ("B", r"$13.60\ \mathrm{eV}$"),
             ("C", r"$10.20\ \mathrm{eV}$"), ("D", r"$1.51\ \mathrm{eV}$")],
    answer="A",
    solution=r"""For hydrogen the Bohr energies are
$$E_n=-\frac{13.6}{n^{2}}\ \mathrm{eV}$$

So
$$E_1=-13.6\ \mathrm{eV},\qquad E_3=-\frac{13.6}{9}=-1.51\ \mathrm{eV}$$

The excitation energy is the difference:
$$\Delta E=E_3-E_1=-1.51-(-13.60)=12.09\ \mathrm{eV}$$

Watch the distractors, each of which is a specific slip:
- $13.60\ \mathrm{eV}$ is the energy to remove the electron altogether ($n=1\to\infty$), i.e. ionisation, not excitation to $n=3$.
- $10.20\ \mathrm{eV}$ is the $n=1\to2$ jump.
- $1.51\ \mathrm{eV}$ is $|E_3|$ on its own — forgetting to subtract the ground-state energy.""",
),
dict(
    ref="q7", kind="integer", chapter="Atoms and Nuclei",
    topic="Radioactive decay — deducing half-life from the fraction left",
    difficulty="moderate", unit="days",
    body=r"A radioactive sample decays to $\dfrac{1}{32}$ of its initial activity in $50$ days. Its half-life, in days, is:",
    answer="10",
    solution=r"""After $n$ half-lives the activity left is
$$\frac{A}{A_0}=\left(\frac{1}{2}\right)^{n}$$

Here $\dfrac{A}{A_0}=\dfrac{1}{32}$, and $32=2^{5}$, so
$$\left(\frac{1}{2}\right)^{n}=\left(\frac{1}{2}\right)^{5}\ \Rightarrow\ n=5$$

Five half-lives occupy the 50 days, so
$$t_{1/2}=\frac{50}{5}=10\ \mathrm{days}$$

Equivalently, via the decay constant: $\lambda=\frac{\ln 32}{50}=\frac{5\ln 2}{50}=\frac{\ln 2}{10}$, and $t_{1/2}=\frac{\ln 2}{\lambda}=10$ days — the same answer with more algebra, which is why spotting the power of two is worth the second it takes.""",
),
# ------------------------------------------------------ Current Electricity (2)
dict(
    ref="q8", kind="scq", chapter="Current Electricity",
    topic="Series-parallel network and current division", difficulty="moderate",
    image="FIG_CIRCUIT",
    body=r"""In the circuit shown, a $12\ \mathrm{V}$ battery of negligible internal resistance is connected to a $2\ \Omega$ resistor in series with a parallel combination of $6\ \Omega$ and $3\ \Omega$.

The current through the $6\ \Omega$ resistor is:""",
    options=[("A", r"$1\ \mathrm{A}$"), ("B", r"$2\ \mathrm{A}$"),
             ("C", r"$3\ \mathrm{A}$"), ("D", r"$0.5\ \mathrm{A}$")],
    answer="A",
    solution=r"""Reduce the network, then work back to the branch asked about.

**Parallel pair.**
$$\frac{1}{R_p}=\frac{1}{6}+\frac{1}{3}=\frac{1+2}{6}=\frac{3}{6}\ \Rightarrow\ R_p=2\ \Omega$$

**Total resistance.**
$$R=2+R_p=2+2=4\ \Omega$$

**Main current.**
$$I=\frac{V}{R}=\frac{12}{4}=3\ \mathrm{A}$$

**Split it.** The main current divides between $6\ \Omega$ and $3\ \Omega$ in inverse proportion to resistance:
$$I_6=I\cdot\frac{R_3}{R_6+R_3}=3\cdot\frac{3}{6+3}=3\cdot\frac{1}{3}=1\ \mathrm{A}$$

**Check.** $I_3=3-1=2\ \mathrm{A}$. Both branches sit across the same parallel section, so the potential differences must agree: $1\times6=6\ \mathrm{V}$ and $2\times3=6\ \mathrm{V}$. They do.

Option C is the main current — the answer to a different question. The inverse proportionality is the step most often inverted: the *smaller* resistor takes the *larger* current.""",
),
dict(
    ref="q9", kind="integer", chapter="Current Electricity",
    topic="Resistance of a wire redrawn at constant volume", difficulty="moderate",
    unit="Ω",
    body=r"A wire of resistance $10\ \Omega$ is stretched uniformly until its length is doubled, its volume remaining unchanged. Its new resistance, in ohms, is:",
    answer="40",
    solution=r"""The trap is to change only the length. Stretching at constant volume thins the wire too, and both effects raise the resistance.

Volume is fixed, so
$$A_1L_1=A_2L_2.\qquad L_2=2L_1\ \Rightarrow\ A_2=\frac{A_1}{2}$$

Now
$$R=\rho\frac{L}{A}\ \Rightarrow\ \frac{R_2}{R_1}=\frac{L_2}{L_1}\cdot\frac{A_1}{A_2}=2\times2=4$$

$$R_2=4\times10=40\ \Omega$$

In general $R\propto L^{2}$ for a wire stretched at constant volume — so stretching to $n$ times the length multiplies the resistance by $n^{2}$. Using $R\propto L$ gives $20\ \Omega$, which is the error this question is built to catch.""",
),
# ----------------------------------- Dual Nature of Matter and Radiation (1)
dict(
    ref="q10", kind="scq", chapter="Dual Nature of Matter and Radiation",
    topic="Stopping potential against frequency in the photoelectric effect",
    difficulty="moderate",
    body=r"""In a photoelectric experiment, the stopping potential $V_0$ is measured for several frequencies $\nu$ of incident light on the same metal.

Which graph correctly shows how $V_0$ varies with $\nu$?""",
    options=[("A", "", "FIG_PE_A"), ("B", "", "FIG_PE_B"),
             ("C", "", "FIG_PE_C"), ("D", "", "FIG_PE_D")],
    answer="A",
    solution=r"""Einstein's photoelectric equation gives the maximum kinetic energy, and the stopping potential is what just cancels it:
$$eV_0=h\nu-\phi$$
$$V_0=\left(\frac{h}{e}\right)\nu-\frac{\phi}{e}$$

Compare with $y=mx+c$. This is a **straight line** in $\nu$ with

- slope $\dfrac{h}{e}$ — positive, and notably independent of the metal, so every metal gives a line of the same gradient;
- intercept $-\dfrac{\phi}{e}$ — **negative** on the $V_0$ axis.

So the graph is a straight line of positive slope cutting the vertical axis below the origin, meeting the $\nu$ axis at the threshold frequency $\nu_0=\phi/h$. Below $\nu_0$ no electrons are emitted at all, so the line has no physical meaning there — which is why the plotted portion starts at $\nu_0$.

The wrong shapes correspond to real misconceptions: a line through the origin forgets the work function; a curve suggests $V_0\propto\nu^2$ or similar, which the linear equation rules out; a negative slope would mean more energetic photons are easier to stop.""",
),
# ------------------------------------------------- Electromagnetic Waves (1)
dict(
    ref="q11", kind="scq", chapter="Electromagnetic Waves",
    topic="Ratio of field amplitudes in an electromagnetic wave", difficulty="easy",
    body=r"The electric field of a plane electromagnetic wave travelling in vacuum is $E=30\sin(kz-\omega t)\ \mathrm{V\,m^{-1}}$. The amplitude of its magnetic field is:",
    options=[("A", r"$1\times10^{-7}\ \mathrm{T}$"), ("B", r"$3\times10^{-7}\ \mathrm{T}$"),
             ("C", r"$1\times10^{-8}\ \mathrm{T}$"), ("D", r"$9\times10^{-7}\ \mathrm{T}$")],
    answer="A",
    solution=r"""In a plane electromagnetic wave in vacuum the two field amplitudes are locked together by the speed of light:
$$\frac{E_0}{B_0}=c$$

From the given wave, $E_0=30\ \mathrm{V\,m^{-1}}$. So
$$B_0=\frac{E_0}{c}=\frac{30}{3\times10^{8}}=10\times10^{-8}=1\times10^{-7}\ \mathrm{T}$$

The magnetic amplitude is smaller by a factor of $3\times10^{8}$, which is why electromagnetic waves are usually described by their electric field — but the two carry equal energy density, since $\tfrac12\varepsilon_0E_0^2=\tfrac{1}{2\mu_0}B_0^2$ follows from the same relation.""",
),
# ------------------------------------------------------------ Gravitation (1)
dict(
    ref="q12", kind="scq", chapter="Gravitation",
    topic="Escape velocity scaling with planetary mass and radius",
    difficulty="moderate",
    body=r"A planet has mass $4M$ and radius $2R$, where $M$ and $R$ are the mass and radius of the Earth. If $v_e$ is the escape velocity from the Earth, the escape velocity from this planet is:",
    options=[("A", r"$\sqrt{2}\,v_e$"), ("B", r"$2v_e$"),
             ("C", r"$v_e$"), ("D", r"$\dfrac{v_e}{\sqrt{2}}$")],
    answer="A",
    solution=r"""Escape velocity comes from equating kinetic energy to the depth of the gravitational well:
$$\frac{1}{2}mv^{2}=\frac{GMm}{R}\ \Rightarrow\ v_e=\sqrt{\frac{2GM}{R}}$$

Note it does not depend on the escaping body's mass. For the planet:
$$v=\sqrt{\frac{2G(4M)}{2R}}=\sqrt{2\cdot\frac{2GM}{R}}=\sqrt{2}\,\sqrt{\frac{2GM}{R}}=\sqrt{2}\,v_e$$

The useful general form is $v_e\propto\sqrt{M/R}$. Here $M$ grows by 4 and $R$ by 2, so $M/R$ doubles and the velocity rises by $\sqrt2$ — not by 2, which would need $M$ up by 4 at fixed radius.""",
),
# ------------------------------------------------------------- Kinematics (1)
dict(
    ref="q13", kind="scq", chapter="Motion in a Straight Line",
    topic="Displacement as the area under a velocity-time graph", difficulty="easy",
    image="FIG_VT",
    body=r"""The velocity-time graph of a particle moving along a straight line is shown.

The total distance travelled by the particle in the $12\ \mathrm{s}$ shown is:""",
    options=[("A", r"$180\ \mathrm{m}$"), ("B", r"$200\ \mathrm{m}$"),
             ("C", r"$160\ \mathrm{m}$"), ("D", r"$240\ \mathrm{m}$")],
    answer="A",
    solution=r"""Distance is the area under a velocity-time graph. The velocity never goes negative here, so distance and displacement agree, and the area splits into three pieces.

**$0$ to $4\ \mathrm{s}$ — triangle** (speeding up from $0$ to $20\ \mathrm{m\,s^{-1}}$):
$$A_1=\tfrac12\times4\times20=40\ \mathrm{m}$$

**$4$ to $10\ \mathrm{s}$ — rectangle** (steady at $20\ \mathrm{m\,s^{-1}}$):
$$A_2=6\times20=120\ \mathrm{m}$$

**$10$ to $12\ \mathrm{s}$ — triangle** (slowing to rest):
$$A_3=\tfrac12\times2\times20=20\ \mathrm{m}$$

$$\text{Total}=40+120+20=180\ \mathrm{m}$$

A common slip gives $240\ \mathrm{m}$: treating the whole $12\ \mathrm{s}$ as a rectangle at $20\ \mathrm{m\,s^{-1}}$ and ignoring that the particle spends the first and last stretches below top speed.""",
),
# ---------------------------------------------------------- Laws of Motion (1)
dict(
    ref="q14", kind="scq", chapter="Laws of Motion",
    topic="Coefficient of friction from sliding at constant velocity",
    difficulty="moderate", image="FIG_INCLINE",
    body=r"""A block slides down a fixed rough inclined plane of angle $30^{\circ}$ with **constant velocity**, as shown.

The coefficient of kinetic friction between the block and the plane is:""",
    options=[("A", r"$\dfrac{1}{\sqrt{3}}$"), ("B", r"$\sqrt{3}$"),
             ("C", r"$\dfrac{1}{2}$"), ("D", r"$\dfrac{\sqrt{3}}{2}$")],
    answer="A",
    solution=r"""Constant velocity is the whole content of the question: zero acceleration means the forces along the incline are balanced.

Resolve the weight $mg$ along and perpendicular to the surface:
- along the incline (down-slope): $mg\sin\theta$
- perpendicular to it: $mg\cos\theta$, which the normal force matches, so $N=mg\cos\theta$

Friction acts up the slope, opposing the motion, with magnitude $f=\mu N$. Balance along the incline:
$$mg\sin\theta=\mu N=\mu\,mg\cos\theta$$

The mass and $g$ cancel — the result depends on the angle alone:
$$\mu=\tan\theta=\tan 30^{\circ}=\frac{1}{\sqrt{3}}\approx0.58$$

This is exactly the angle of repose condition. Had the block accelerated, $\mu$ would be smaller than $\tan\theta$; had it stayed put, static friction would only tell us $\mu_s\ge\tan\theta$.""",
),
# ------------------------------------------------------ Work, Energy, Power (1)
dict(
    ref="q15", kind="scq", chapter="Work, Energy and Power",
    topic="Average power delivered against gravity", difficulty="easy",
    body=r"A pump raises $60\ \mathrm{kg}$ of water per minute through a height of $10\ \mathrm{m}$. Taking $g=10\ \mathrm{m\,s^{-2}}$ and neglecting losses, the power of the pump is:",
    options=[("A", r"$100\ \mathrm{W}$"), ("B", r"$600\ \mathrm{W}$"),
             ("C", r"$60\ \mathrm{W}$"), ("D", r"$1000\ \mathrm{W}$")],
    answer="A",
    solution=r"""Power is work per unit time, and the work here is the gain in gravitational potential energy:
$$P=\frac{W}{t}=\frac{mgh}{t}$$

The mass is quoted *per minute*, so the time is $60\ \mathrm{s}$:
$$P=\frac{60\times10\times10}{60}=\frac{6000}{60}=100\ \mathrm{W}$$

The one thing to get right is the unit of time. Using $t=1\ \mathrm{s}$ gives $6000\ \mathrm{W}$; forgetting to divide at all gives the $6000\ \mathrm{J}$ of work and invites $600\ \mathrm{W}$. The phrase "per minute" is doing real work in this question.""",
),
# ------------------------------------------------------- Rotational Motion (1)
dict(
    ref="q16", kind="scq", chapter="Rotational Motion",
    topic="Parallel-axis theorem applied to a disc", difficulty="tough",
    body=r"The moment of inertia of a uniform circular disc of mass $M$ and radius $R$ about a tangent lying in the plane of the disc is:",
    options=[("A", r"$\dfrac{5}{4}MR^{2}$"), ("B", r"$\dfrac{3}{2}MR^{2}$"),
             ("C", r"$\dfrac{1}{2}MR^{2}$"), ("D", r"$\dfrac{3}{4}MR^{2}$")],
    answer="A",
    solution=r"""Two steps, and the first is the one that decides between the options: a tangent *in the plane* is parallel to a **diameter**, not to the central axis.

**Step 1 — moment of inertia about a diameter.** About the central axis perpendicular to the disc, $I_z=\tfrac12MR^{2}$. The perpendicular-axis theorem gives, for the two in-plane diameters $x$ and $y$,
$$I_x+I_y=I_z,\qquad I_x=I_y\ \text{by symmetry}$$
$$2I_x=\tfrac12MR^{2}\ \Rightarrow\ I_{\text{diameter}}=\tfrac14MR^{2}$$

**Step 2 — shift to the tangent.** The tangent is parallel to that diameter and a distance $R$ from it, so by the parallel-axis theorem
$$I=I_{\text{diameter}}+MR^{2}=\tfrac14MR^{2}+MR^{2}=\tfrac54MR^{2}$$

Option B, $\tfrac32MR^{2}$, is the answer for a tangent *perpendicular* to the plane: $\tfrac12MR^2+MR^2$. The phrase "in the plane of the disc" is what separates them.""",
),
# ----------------------------------------------------------- Oscillations (1)
dict(
    ref="q17", kind="scq", chapter="Oscillations",
    topic="Maximum speed in simple harmonic motion", difficulty="easy",
    body=r"A particle executes simple harmonic motion with amplitude $5\ \mathrm{cm}$ and period $2\ \mathrm{s}$. Its maximum speed is:",
    options=[("A", r"$5\pi\ \mathrm{cm\,s^{-1}}$"), ("B", r"$10\pi\ \mathrm{cm\,s^{-1}}$"),
             ("C", r"$2.5\pi\ \mathrm{cm\,s^{-1}}$"), ("D", r"$\pi\ \mathrm{cm\,s^{-1}}$")],
    answer="A",
    solution=r"""In SHM the displacement $x=A\sin\omega t$ gives velocity $v=A\omega\cos\omega t$, so the speed peaks at
$$v_{\max}=A\omega$$

The angular frequency follows from the period:
$$\omega=\frac{2\pi}{T}=\frac{2\pi}{2}=\pi\ \mathrm{rad\,s^{-1}}$$

Hence
$$v_{\max}=5\times\pi=5\pi\ \mathrm{cm\,s^{-1}}\approx15.7\ \mathrm{cm\,s^{-1}}$$

The maximum speed occurs at the mean position, where the displacement is zero; at the extremes the speed is zero and the *acceleration* is greatest, $a_{\max}=A\omega^{2}$. Mixing up where each peaks is the usual error, not the algebra.""",
),
# ----------------------------------------------------------------- Waves (1)
dict(
    ref="q18", kind="scq", chapter="Waves",
    topic="Beats — resolving the ambiguity by loading a fork", difficulty="tough",
    body=r"""Two tuning forks sounded together produce $4$ beats per second. One of them has a known frequency of $288\ \mathrm{Hz}$. When the **other** fork is loaded with a little wax, the beat frequency falls to $2$ per second.

The original frequency of the other fork was:""",
    options=[("A", r"$292\ \mathrm{Hz}$"), ("B", r"$284\ \mathrm{Hz}$"),
             ("C", r"$296\ \mathrm{Hz}$"), ("D", r"$280\ \mathrm{Hz}$")],
    answer="A",
    solution=r"""The beat frequency gives only the *magnitude* of the difference, so at first there are two candidates:
$$|\nu-288|=4\ \Rightarrow\ \nu=292\ \mathrm{Hz}\ \text{or}\ 284\ \mathrm{Hz}$$

The wax is what settles it. Loading a fork adds mass, which **lowers** its frequency.

**If $\nu=292\ \mathrm{Hz}$:** loading drops it towards 288, so the gap narrows — e.g. to $290\ \mathrm{Hz}$, giving $|290-288|=2$ beats. This matches the observation.

**If $\nu=284\ \mathrm{Hz}$:** loading drops it further *below* 288, so the gap widens — the beat frequency would rise above 4, say to 6. This contradicts the observation.

Hence the fork was originally $292\ \mathrm{Hz}$.

The reasoning, not the arithmetic, is the question: a beat frequency alone can never say which fork is sharper, and deliberately detuning one — with wax, or by filing it, which *raises* the frequency — is the standard way to find out.""",
),
# ---------------------------------------------------------- Thermodynamics (1)
dict(
    ref="q19", kind="scq", chapter="Thermodynamics",
    topic="Adiabatic relation between temperature and volume", difficulty="tough",
    body=r"A monatomic ideal gas expands adiabatically and reversibly until its volume doubles. The ratio of its final to initial absolute temperature, $T_2/T_1$, is:",
    options=[("A", r"$2^{-2/3}$"), ("B", r"$2^{2/3}$"), ("C", r"$\dfrac{1}{2}$"), ("D", r"$2$")],
    answer="A",
    solution=r"""For a reversible adiabatic change, $PV^{\gamma}$ is constant; combining that with $PV=nRT$ eliminates the pressure and gives
$$TV^{\gamma-1}=\text{constant}$$

For a monatomic ideal gas $\gamma=\dfrac{5}{3}$, so $\gamma-1=\dfrac{2}{3}$. Then
$$T_1V_1^{2/3}=T_2V_2^{2/3}$$
$$\frac{T_2}{T_1}=\left(\frac{V_1}{V_2}\right)^{2/3}=\left(\frac{1}{2}\right)^{2/3}=2^{-2/3}\approx0.63$$

The gas cools, as it must: no heat enters ($Q=0$), the gas does work on its surroundings, so by the first law its internal energy — and for an ideal gas therefore its temperature — falls.

Option C is the answer to "what happens in an *isothermal*… " misremembered as $T\propto 1/V$; option B inverts the volume ratio, predicting heating during an adiabatic expansion, which the first law forbids.""",
),
# ----------------------------------------------------- Kinetic Theory (1)
dict(
    ref="q20", kind="scq", chapter="Kinetic Theory of Gases",
    topic="Dependence of rms speed on molar mass", difficulty="easy",
    body=r"At the same temperature, the ratio of the rms speed of hydrogen molecules to that of oxygen molecules is (molar masses $2$ and $32\ \mathrm{g\,mol^{-1}}$):",
    options=[("A", r"$4:1$"), ("B", r"$16:1$"), ("C", r"$1:4$"), ("D", r"$2:1$")],
    answer="A",
    solution=r"""The root-mean-square speed is
$$v_{\text{rms}}=\sqrt{\frac{3RT}{M}}$$

At a common temperature the $3RT$ is shared, so $v_{\text{rms}}\propto\dfrac{1}{\sqrt{M}}$ and
$$\frac{v_{H_2}}{v_{O_2}}=\sqrt{\frac{M_{O_2}}{M_{H_2}}}=\sqrt{\frac{32}{2}}=\sqrt{16}=4$$

Hydrogen molecules move four times as fast on average. Note the inversion: the *heavier* gas is the *slower* one, so the mass ratio enters upside down — taking $\sqrt{2/32}=1/4$ is the standard slip.

It is worth being clear about what is *not* in that ratio. At the same temperature both gases have the **same** mean translational kinetic energy, $\tfrac32 k_BT$ per molecule, whatever their mass. Hydrogen is faster precisely because it is lighter: it needs the extra speed to carry the same energy.""",
),
# -------------------------------------------------------------- Magnetism (1)
dict(
    ref="q21", kind="scq", chapter="Moving Charges and Magnetism",
    topic="Magnetic field at the centre of a circular current loop",
    difficulty="moderate",
    body=r"A circular loop of radius $0.1\ \mathrm{m}$ carries a steady current of $2\ \mathrm{A}$. Taking $\mu_0=4\pi\times10^{-7}\ \mathrm{T\,m\,A^{-1}}$, the magnetic field at its centre is:",
    options=[("A", r"$4\pi\times10^{-6}\ \mathrm{T}$"), ("B", r"$2\pi\times10^{-6}\ \mathrm{T}$"),
             ("C", r"$4\pi\times10^{-5}\ \mathrm{T}$"), ("D", r"$\pi\times10^{-6}\ \mathrm{T}$")],
    answer="A",
    solution=r"""Integrating the Biot-Savart law around a full circular loop gives, at the centre,
$$B=\frac{\mu_0 I}{2R}$$

Substituting:
$$B=\frac{(4\pi\times10^{-7})(2)}{2(0.1)}=\frac{8\pi\times10^{-7}}{0.2}$$
$$B=40\pi\times10^{-7}=4\pi\times10^{-6}\ \mathrm{T}\approx1.26\times10^{-5}\ \mathrm{T}$$

Two formulas are easy to confuse here. A *straight* infinite wire gives $B=\dfrac{\mu_0I}{2\pi a}$ — note the $\pi$ in the denominator; the loop's does not have one, because every element of the loop is the same distance from the centre and contributes in the same direction. The factor of $\pi$ is the whole difference between options A and B.""",
),
# ----------------------------------------------- Electromagnetic Induction (1)
dict(
    ref="q22", kind="integer", chapter="Electromagnetic Induction",
    topic="Faraday's law with a uniformly changing field", difficulty="moderate",
    unit="V",
    body=r"""A coil of $100$ turns, each of area $0.05\ \mathrm{m^{2}}$, is held with its plane perpendicular to a uniform magnetic field. The field increases steadily from $0.2\ \mathrm{T}$ to $0.6\ \mathrm{T}$ in $0.1\ \mathrm{s}$.

The magnitude of the emf induced in the coil, in volts, is:""",
    answer="20",
    solution=r"""Faraday's law for $N$ turns:
$$|\mathcal{E}|=N\left|\frac{d\Phi}{dt}\right|,\qquad \Phi=BA\cos\theta$$

The plane of the coil is perpendicular to the field, so the field is *along* the normal and $\theta=0$, giving $\cos\theta=1$ and $\Phi=BA$. Only $B$ changes, so
$$|\mathcal{E}|=NA\left|\frac{dB}{dt}\right|$$

The rate of change:
$$\frac{dB}{dt}=\frac{0.6-0.2}{0.1}=\frac{0.4}{0.1}=4\ \mathrm{T\,s^{-1}}$$

Hence
$$|\mathcal{E}|=100\times0.05\times4=20\ \mathrm{V}$$

The geometry is the step to be careful with: "plane perpendicular to the field" means the flux is maximal, not zero. Had the *plane* contained the field — equivalently, the normal perpendicular to it — the flux would be zero and so would the emf.""",
),
# ------------------------------------------------------------ Ray Optics (1)
dict(
    ref="q23", kind="scq", chapter="Ray Optics",
    topic="Thin lens formula for a real object beyond the focus",
    difficulty="moderate",
    body=r"An object is placed $30\ \mathrm{cm}$ in front of a thin convex lens of focal length $20\ \mathrm{cm}$. The image is formed at a distance of:",
    options=[("A", r"$60\ \mathrm{cm}$ on the far side of the lens"),
             ("B", r"$12\ \mathrm{cm}$ on the far side of the lens"),
             ("C", r"$60\ \mathrm{cm}$ on the same side as the object"),
             ("D", r"$30\ \mathrm{cm}$ on the far side of the lens")],
    answer="A",
    solution=r"""Use the thin lens formula with the Cartesian sign convention: distances measured against the incident light are negative, so a real object at $30\ \mathrm{cm}$ has $u=-30\ \mathrm{cm}$, and a convex lens has $f=+20\ \mathrm{cm}$.

$$\frac{1}{v}-\frac{1}{u}=\frac{1}{f}$$
$$\frac{1}{v}=\frac{1}{f}+\frac{1}{u}=\frac{1}{20}+\frac{1}{-30}$$
$$\frac{1}{v}=\frac{3-2}{60}=\frac{1}{60}\ \Rightarrow\ v=+60\ \mathrm{cm}$$

The positive sign puts the image on the opposite side from the object: it is **real**. That is what we should expect, since the object lies between $f$ and $2f$ — such an object gives a real, inverted, magnified image beyond $2f$. Here the magnification is $m=v/u=60/(-30)=-2$, confirming it is inverted and twice the size.

Option B, $12\ \mathrm{cm}$, comes from adding the reciprocals as $\frac1{20}+\frac1{30}$ — i.e. dropping the sign on $u$, which quietly turns the real object into a virtual one.""",
),
# ----------------------------------------------------------- Wave Optics (1)
dict(
    ref="q24", kind="integer", chapter="Wave Optics",
    topic="Fringe width in Young's double-slit experiment", difficulty="moderate",
    unit="μm",
    body=r"""In a Young's double-slit experiment the slit separation is $1\ \mathrm{mm}$, the screen is $1\ \mathrm{m}$ away, and light of wavelength $600\ \mathrm{nm}$ is used.

The fringe width on the screen, in micrometres, is:""",
    answer="600",
    solution=r"""The fringe width — the spacing between consecutive bright (or dark) fringes — is
$$\beta=\frac{\lambda D}{d}$$

Work in metres throughout, which is where this question is usually lost:
$$\lambda=600\ \mathrm{nm}=600\times10^{-9}\ \mathrm{m},\quad D=1\ \mathrm{m},\quad d=1\ \mathrm{mm}=1\times10^{-3}\ \mathrm{m}$$

$$\beta=\frac{(600\times10^{-9})(1)}{1\times10^{-3}}=600\times10^{-6}\ \mathrm{m}$$

$$\beta=6\times10^{-4}\ \mathrm{m}=0.6\ \mathrm{mm}=600\ \mu\mathrm{m}$$

So the answer is $600$.

Worth noting that $\beta$ scales with $\lambda$ and $D$ and inversely with $d$: pushing the slits closer together *spreads* the pattern out, which is why the slit separation must be small for the fringes to be visible at all.""",
),
# ---------------------------------------------- Semiconductor Electronics (1)
dict(
    ref="q25", kind="scq", chapter="Semiconductor Electronics",
    topic="Output of an AND gate followed by a NOT gate", difficulty="easy",
    image="FIG_LOGIC",
    body=r"""For the logic circuit shown, the inputs are $A=1$ and $B=1$.

The output $Y$ is, and the circuit as a whole behaves as:""",
    options=[("A", r"$Y=0$; the circuit is a NAND gate"),
             ("B", r"$Y=1$; the circuit is a NAND gate"),
             ("C", r"$Y=0$; the circuit is an AND gate"),
             ("D", r"$Y=1$; the circuit is a NOR gate")],
    answer="A",
    solution=r"""Follow the signal through the two stages.

**Stage 1 — AND.** Its output is $1$ only when both inputs are $1$:
$$A\cdot B=1\cdot1=1$$

**Stage 2 — NOT.** It inverts whatever reaches it:
$$Y=\overline{A\cdot B}=\overline{1}=0$$

So $Y=0$.

An AND gate followed by a NOT is by definition a **NAND** gate — "NAND" is simply "NOT AND" — with truth table

| $A$ | $B$ | $Y=\overline{A\cdot B}$ |
|---|---|---|
| 0 | 0 | 1 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

The output is low only for the single input combination given here. NAND is worth recognising because it is *functionally complete*: AND, OR and NOT can all be built from NAND gates alone, which is why real logic families are built around it.""",
),
]

assert len(P) == 25, len(P)
assert sum(1 for q in P if q["kind"] == "scq") == 20
assert sum(1 for q in P if q["kind"] == "integer") == 5
