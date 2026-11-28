"""Chemistry: 25 questions (20 single-correct + 5 integer).

Nothing here touches Solid State, States of Matter, Surface Chemistry,
Environmental Chemistry, Polymers, Chemistry in Everyday Life, Hydrogen,
s-Block or Metallurgy — see plan.md.
"""

C = [
# -------------------------------------------------- Coordination Compounds (4)
dict(
    ref="q26", kind="scq", chapter="Coordination Compounds",
    topic="IUPAC nomenclature of a cationic complex", difficulty="moderate",
    body=r"The IUPAC name of $[\mathrm{Co(NH_3)_4Cl_2}]\mathrm{Cl}$ is:",
    options=[("A", "tetraamminedichloridocobalt(III) chloride"),
             ("B", "tetraamminedichloridocobalt(II) chloride"),
             ("C", "dichloridotetraamminecobalt(III) chloride"),
             ("D", "tetraamminedichloridocobaltate(III) chloride")],
    answer="A",
    solution=r"""Build the name in the order the IUPAC rules prescribe, and each wrong option falls away.

**1. Oxidation state of the metal.** One chloride sits outside the square brackets as the counter-ion, so the complex ion carries $+1$. Inside, $\mathrm{NH_3}$ is neutral and each $\mathrm{Cl^-}$ is $-1$:
$$x+4(0)+2(-1)=+1\ \Rightarrow\ x=+3$$
So cobalt is **cobalt(III)** — which rules out option B.

**2. Ligands, in alphabetical order.** Alphabetise by the ligand name itself, *ignoring* the multiplying prefix: **a**mmine comes before **c**hlorido. So it is tetraammine- then -dichlorido-, never the reverse. That rules out option C.

**3. The ending.** The suffix *-ate* is used only when the complex ion is an **anion**. This one is a cation, so the metal keeps its ordinary name, cobalt, not cobaltate. That rules out option D.

**4. Counter-ion last**, as a separate word: chloride.

Putting it together: **tetraamminedichloridocobalt(III) chloride**.

Note the modern spelling *chlorido* (rather than the older *chloro*) for the coordinated $\mathrm{Cl^-}$, and the double "m" in ammine, which distinguishes coordinated $\mathrm{NH_3}$ from an organic amine.""",
),
dict(
    ref="q27", kind="scq", chapter="Coordination Compounds",
    topic="Optical isomerism in octahedral chelate complexes", difficulty="moderate",
    body=r"Which of the following complexes exhibits optical isomerism? (en $=$ ethane-1,2-diamine)",
    options=[("A", r"$[\mathrm{Co(en)_3}]^{3+}$"),
             ("B", r"$[\mathrm{Co(NH_3)_6}]^{3+}$"),
             ("C", r"$trans\text{-}[\mathrm{Co(en)_2Cl_2}]^{+}$"),
             ("D", r"$[\mathrm{Pt(NH_3)_2Cl_2}]$ (square planar)")],
    answer="A",
    solution=r"""A species is optically active when it is **chiral** — it has no plane or centre of symmetry, so it is not superimposable on its mirror image.

**A — $[\mathrm{Co(en)_3}]^{3+}$: chiral.** Three bidentate en ligands wrap around the octahedron like the threads of a screw, giving a propeller shape with no mirror plane. The two forms, $\Delta$ and $\Lambda$, are non-superimposable mirror images. This is the standard example of a chiral tris-chelate.

**B — $[\mathrm{Co(NH_3)_6}]^{3+}$: not chiral.** Six identical monodentate ligands in a regular octahedron give a highly symmetric structure with many mirror planes.

**C — $trans\text{-}[\mathrm{Co(en)_2Cl_2}]^{+}$: not chiral.** The *trans* arrangement places the two chlorides opposite each other, and the ion then has a plane of symmetry containing both en ligands. Its mirror image is superimposable. The **cis** isomer of the same complex, by contrast, *is* chiral — so the stereochemical prefix is doing essential work in this option.

**D — square planar $[\mathrm{Pt(NH_3)_2Cl_2}]$: not chiral.** A square planar complex is itself planar, and that plane is a mirror plane. Such complexes show *geometrical* (cis-trans) isomerism — cisplatin and transplatin — but not optical isomerism.""",
),
dict(
    ref="q28", kind="scq", chapter="Coordination Compounds",
    topic="Crystal field splitting and spin-only magnetic moment",
    difficulty="tough", solution_image="FIG_CFT",
    body=r"The spin-only magnetic moment of $[\mathrm{Fe(CN)_6}]^{3-}$ is approximately:",
    options=[("A", r"$1.73\ \mathrm{BM}$"), ("B", r"$5.92\ \mathrm{BM}$"),
             ("C", r"$3.87\ \mathrm{BM}$"), ("D", r"$0\ \mathrm{BM}$")],
    answer="A",
    solution=r"""Three steps: the oxidation state, then the ligand's field strength, then the electron count.

**1. Oxidation state and $d$-configuration.** Six $\mathrm{CN^-}$ at $-1$ each give $-6$; the ion is $3-$:
$$x+6(-1)=-3\ \Rightarrow\ x=+3$$
$\mathrm{Fe}$ is $[\mathrm{Ar}]3d^{6}4s^{2}$, so $\mathrm{Fe^{3+}}$ is $3d^{5}$.

**2. Field strength.** $\mathrm{CN^-}$ sits at the far strong-field end of the spectrochemical series, so $\Delta_o$ exceeds the pairing energy $P$. The complex is therefore **low spin**: electrons pair up in the lower $t_{2g}$ set rather than occupying the higher $e_g$ set.

**3. Count the unpaired electrons.** Five $d$ electrons fill $t_{2g}$ as far as pairing allows:
$$t_{2g}^{5}\,e_g^{0}\ \Rightarrow\ \text{2 pairs}+\text{1 unpaired electron},\quad n=1$$

**4. Magnetic moment.**
$$\mu=\sqrt{n(n+2)}=\sqrt{1\times3}=\sqrt3\approx1.73\ \mathrm{BM}$$

The distractors are each a different wrong turn: $5.92\ \mathrm{BM}$ is the high-spin $d^{5}$ answer ($n=5$), which is what $[\mathrm{FeF_6}]^{3-}$ gives, since $\mathrm{F^-}$ is a weak-field ligand; $3.87\ \mathrm{BM}$ is $n=3$; and $0$ would require an even number of electrons entirely paired, impossible for $d^{5}$.""",
),
dict(
    ref="q29", kind="integer", chapter="Coordination Compounds",
    topic="Unpaired electrons in a weak-field octahedral complex",
    difficulty="tough",
    body=r"The number of unpaired electrons in the complex ion $[\mathrm{CoF_6}]^{3-}$ is:",
    answer="4",
    solution=r"""**Oxidation state.** Six fluorides at $-1$, overall charge $3-$:
$$x+6(-1)=-3\ \Rightarrow\ x=+3$$

**Configuration.** $\mathrm{Co}$ is $[\mathrm{Ar}]3d^{7}4s^{2}$, so $\mathrm{Co^{3+}}$ is $3d^{6}$.

**Field strength.** $\mathrm{F^-}$ is a **weak-field** ligand — near the bottom of the spectrochemical series — so $\Delta_o<P$. Electrons spread out over all five $d$ orbitals before pairing, following Hund's rule: the complex is **high spin**.

**Fill the orbitals.** Six electrons into $t_{2g}$ (three orbitals) and $e_g$ (two orbitals), singly first:
$$t_{2g}^{4}\,e_g^{2}$$
That is one orbital doubly occupied and four singly occupied, so
$$n=4$$

For contrast, $[\mathrm{Co(NH_3)_6}]^{3+}$ — same $d^{6}$ metal ion, but with a strong-field ligand — is low spin $t_{2g}^{6}e_g^{0}$ with **zero** unpaired electrons and is diamagnetic. Same metal, same oxidation state, opposite magnetic behaviour: the ligand decides.""",
),
# ------------------------------------------------------- Chemical Kinetics (3)
dict(
    ref="q30", kind="scq", chapter="Chemical Kinetics",
    topic="Deducing the order of a reaction from rate data", difficulty="easy",
    body=r"""For a reaction between $A$ and $B$, the rate doubles when the concentration of $A$ is doubled at constant $[B]$, and becomes four times when the concentration of $B$ is doubled at constant $[A]$.

The overall order of the reaction is:""",
    options=[("A", r"$3$"), ("B", r"$2$"), ("C", r"$1$"), ("D", r"$4$")],
    answer="A",
    solution=r"""Write the rate law with unknown orders and read each off from the data:
$$\text{Rate}=k[A]^{m}[B]^{n}$$

**Order in $A$.** Doubling $[A]$ doubles the rate:
$$2^{m}=2\ \Rightarrow\ m=1$$

**Order in $B$.** Doubling $[B]$ quadruples the rate:
$$2^{n}=4=2^{2}\ \Rightarrow\ n=2$$

**Overall order** is the sum of the exponents:
$$m+n=1+2=3$$

So the rate law is $\text{Rate}=k[A][B]^{2}$, third order overall.

Two reminders this question is built on. The orders are found experimentally and need bear no relation to the stoichiometric coefficients — they cannot be read off a balanced equation. And "overall order" is the sum of the individual orders, not the larger of them, which is where option B comes from.""",
),
dict(
    ref="q31", kind="scq", chapter="Chemical Kinetics",
    topic="Arrhenius equation — activation energy from two rate constants",
    difficulty="tough",
    body=r"The rate constant of a reaction doubles when the temperature is raised from $300\ \mathrm{K}$ to $310\ \mathrm{K}$. The activation energy of the reaction is closest to ($R=8.314\ \mathrm{J\,K^{-1}\,mol^{-1}}$):",
    options=[("A", r"$53.6\ \mathrm{kJ\,mol^{-1}}$"), ("B", r"$26.8\ \mathrm{kJ\,mol^{-1}}$"),
             ("C", r"$107\ \mathrm{kJ\,mol^{-1}}$"), ("D", r"$12.0\ \mathrm{kJ\,mol^{-1}}$")],
    answer="A",
    solution=r"""Use the two-temperature form of the Arrhenius equation:
$$\ln\frac{k_2}{k_1}=\frac{E_a}{R}\left(\frac{1}{T_1}-\frac{1}{T_2}\right)$$

**The temperature factor.** Combine the reciprocals over a common denominator:
$$\frac{1}{300}-\frac{1}{310}=\frac{310-300}{300\times310}=\frac{10}{93000}=1.075\times10^{-4}\ \mathrm{K^{-1}}$$

**The rate ratio.** $k_2/k_1=2$, so $\ln 2=0.693$.

**Solve for $E_a$.**
$$E_a=\frac{R\ln(k_2/k_1)}{\left(\frac{1}{T_1}-\frac{1}{T_2}\right)}=\frac{8.314\times0.693}{1.075\times10^{-4}}$$

$$E_a=\frac{5.762}{1.075\times10^{-4}}\approx5.36\times10^{4}\ \mathrm{J\,mol^{-1}}\approx53.6\ \mathrm{kJ\,mol^{-1}}$$

Note the order of the reciprocals: it is $\frac{1}{T_1}-\frac{1}{T_2}$, the *lower* temperature first, which keeps the bracket positive for $T_2>T_1$ and $E_a$ positive. Reversing them is the most common sign error here. The familiar rule of thumb that rates roughly double for a $10\ \mathrm{K}$ rise near room temperature corresponds to activation energies around $50\ \mathrm{kJ\,mol^{-1}}$, which is a useful check that this answer is the right size.""",
),
dict(
    ref="q32", kind="integer", chapter="Chemical Kinetics",
    topic="Half-life of a first-order reaction from percentage completion",
    difficulty="moderate", unit="minutes",
    body=r"A first-order reaction is $75\%$ complete in $60$ minutes. Its half-life, in minutes, is:",
    answer="30",
    solution=r"""The quickest route is to recognise $75\%$ as two successive halvings.

If $75\%$ has reacted, $25\%$ — that is, $\tfrac14$ — remains:
$$\frac{[A]}{[A]_0}=\frac14=\left(\frac12\right)^{2}$$

So exactly **two** half-lives have elapsed in 60 minutes:
$$2\,t_{1/2}=60\ \Rightarrow\ t_{1/2}=30\ \mathrm{minutes}$$

Confirming with the integrated first-order law:
$$k=\frac{2.303}{t}\log\frac{[A]_0}{[A]}=\frac{2.303}{60}\log 4=\frac{2.303\times0.602}{60}=0.0231\ \mathrm{min^{-1}}$$
$$t_{1/2}=\frac{0.693}{k}=\frac{0.693}{0.0231}=30\ \mathrm{minutes}$$

The half-life of a first-order reaction is independent of the starting concentration — which is exactly why "two half-lives" can be used as a shortcut without knowing $[A]_0$ at all.""",
),
# --------------------------------------------------------------- Solutions (3)
dict(
    ref="q33", kind="scq", chapter="Solutions",
    topic="Van 't Hoff factor and the comparison of colligative properties",
    difficulty="moderate",
    body=r"Which of the following $0.1\ \mathrm{m}$ aqueous solutions will have the **highest** boiling point?",
    options=[("A", r"$\mathrm{CaCl_2}$"), ("B", r"$\mathrm{NaCl}$"),
             ("C", r"glucose"), ("D", r"urea")],
    answer="A",
    solution=r"""Boiling point elevation is a colligative property — it depends on the **number of dissolved particles**, not their identity:
$$\Delta T_b=i\,K_b\,m$$

All four solutions share the same molality and the same solvent, so the comparison reduces to the van 't Hoff factor $i$, the number of particles each formula unit releases:

| Solute | Dissociation | $i$ |
|---|---|---|
| $\mathrm{CaCl_2}$ | $\mathrm{Ca^{2+}}+2\mathrm{Cl^-}$ | $3$ |
| $\mathrm{NaCl}$ | $\mathrm{Na^+}+\mathrm{Cl^-}$ | $2$ |
| glucose | none (non-electrolyte) | $1$ |
| urea | none (non-electrolyte) | $1$ |

$\mathrm{CaCl_2}$ gives three particles per formula unit, so it raises the boiling point most — about three times as much as glucose or urea at the same molality.

Glucose and urea are indistinguishable here, which is the point of including both: a colligative property cannot tell two non-electrolytes apart at equal molality, however different their molar masses. (Real $i$ values fall slightly below the ideal ones because of ion pairing, but not enough to disturb the ordering.)""",
),
dict(
    ref="q34", kind="scq", chapter="Solutions",
    topic="Raoult's law for a non-volatile solute", difficulty="moderate",
    body=r"The vapour pressure of pure water at $298\ \mathrm{K}$ is $23.8\ \mathrm{mm\,Hg}$. The vapour pressure of a solution containing $1\ \mathrm{mol}$ of glucose in $9\ \mathrm{mol}$ of water at the same temperature is:",
    options=[("A", r"$21.42\ \mathrm{mm\,Hg}$"), ("B", r"$23.80\ \mathrm{mm\,Hg}$"),
             ("C", r"$2.38\ \mathrm{mm\,Hg}$"), ("D", r"$19.04\ \mathrm{mm\,Hg}$")],
    answer="A",
    solution=r"""Glucose is non-volatile, so it contributes nothing to the vapour. Raoult's law then gives the solution's vapour pressure as the pure solvent's, scaled by the solvent's mole fraction:
$$p_{\text{solution}}=x_{\text{solvent}}\;p^{\circ}_{\text{solvent}}$$

**Mole fraction of water:**
$$x_{\mathrm{H_2O}}=\frac{n_{\mathrm{H_2O}}}{n_{\mathrm{H_2O}}+n_{\text{glucose}}}=\frac{9}{9+1}=0.9$$

**Vapour pressure:**
$$p=0.9\times23.8=21.42\ \mathrm{mm\,Hg}$$

The single most common error is using the *solute's* mole fraction ($0.1$), giving $2.38\ \mathrm{mm\,Hg}$ — option C. That quantity is not the vapour pressure but the *relative lowering*:
$$\frac{p^{\circ}-p}{p^{\circ}}=x_{\text{solute}}=0.1,\qquad \text{so } p^{\circ}-p=2.38\ \mathrm{mm\,Hg}$$
which is the amount by which the pressure drops, not the pressure itself.""",
),
dict(
    ref="q35", kind="integer", chapter="Solutions",
    topic="Depression of freezing point for a non-electrolyte", difficulty="moderate",
    body=r"""For a $0.5\ \mathrm{m}$ aqueous solution of a non-electrolyte, the depression in freezing point is $x\times10^{-2}\ \mathrm{K}$.

Given $K_f(\mathrm{H_2O})=1.86\ \mathrm{K\,kg\,mol^{-1}}$, the value of $x$ is:""",
    answer="93",
    solution=r"""The freezing point depression is
$$\Delta T_f=i\,K_f\,m$$

The solute is a **non-electrolyte**, so it does not dissociate and $i=1$:
$$\Delta T_f=1\times1.86\times0.5=0.93\ \mathrm{K}$$

Express this in the units the question asks for:
$$0.93\ \mathrm{K}=93\times10^{-2}\ \mathrm{K}\ \Rightarrow\ x=93$$

Two things to keep straight. The word "non-electrolyte" is what fixes $i=1$; had the solute been $\mathrm{NaCl}$, $i$ would be $2$ and the depression $1.86\ \mathrm{K}$. And $m$ is **molality** — moles of solute per kilogram of *solvent* — not molarity; the two differ appreciably in concentrated solutions, and $K_f$ is defined for molality.""",
),
# ------------------------------------- Chemical Bonding and Molecular Structure (3)
dict(
    ref="q36", kind="scq", chapter="Chemical Bonding and Molecular Structure",
    topic="VSEPR geometry of an AX4E2 molecule", difficulty="easy",
    body=r"The shape of the $\mathrm{XeF_4}$ molecule is:",
    options=[("A", "square planar"), ("B", "tetrahedral"),
             ("C", "see-saw"), ("D", "octahedral")],
    answer="A",
    solution=r"""Count the electron domains on xenon, then subtract the lone pairs when naming the *shape*.

**Electron count.** Xe contributes 8 valence electrons; four Xe–F bonds use 4 of them, leaving 4 electrons as **2 lone pairs**. So xenon has
$$4\ \text{bond pairs}+2\ \text{lone pairs}=6\ \text{electron domains}$$

**Electron-pair geometry.** Six domains arrange octahedrally, which means $sp^{3}d^{2}$ hybridisation.

**Molecular shape.** The two lone pairs repel each other most strongly, so they take **axial positions trans to one another**, $180^{\circ}$ apart — the arrangement that keeps them as far apart as possible. The four fluorines are left in the equatorial plane, giving a **square planar** molecule.

The distinction the options test is between electron-pair geometry and molecular shape: the domains are octahedral (option D), but the *shape*, which names only the positions of the atoms, is square planar. "See-saw" belongs to $\mathrm{SF_4}$ — five domains, one lone pair.""",
),
dict(
    ref="q37", kind="scq", chapter="Chemical Bonding and Molecular Structure",
    topic="Bond order from molecular orbital theory", difficulty="moderate",
    body=r"According to molecular orbital theory, the bond order of the peroxide ion $\mathrm{O_2^{2-}}$ is:",
    options=[("A", r"$1$"), ("B", r"$1.5$"), ("C", r"$2$"), ("D", r"$2.5$")],
    answer="A",
    solution=r"""**Count the electrons.** Neutral $\mathrm{O_2}$ has $2\times8=16$; the $2-$ charge adds two more, giving **18**.

**Fill the molecular orbitals** in the order appropriate to $\mathrm{O_2}$ and heavier:
$$\sigma_{1s}^{2}\,\sigma^{*}_{1s}{}^{2}\,\sigma_{2s}^{2}\,\sigma^{*}_{2s}{}^{2}\,\sigma_{2p_z}^{2}\,\pi_{2p_x}^{2}\pi_{2p_y}^{2}\,\pi^{*}_{2p_x}{}^{2}\pi^{*}_{2p_y}{}^{2}$$

That accounts for all 18: **10 bonding** and **8 antibonding**.

**Bond order.**
$$\text{BO}=\frac{N_b-N_a}{2}=\frac{10-8}{2}=1$$

The two extra electrons both go into **antibonding** $\pi^{*}$ orbitals, which is why the bond order falls from 2 in $\mathrm{O_2}$ to 1 here — and why the O–O bond in peroxides is correspondingly long and weak, making them good oxidising agents.

The sequence down the series is worth holding together: $\mathrm{O_2}$ (BO 2, paramagnetic with two unpaired $\pi^{*}$ electrons), $\mathrm{O_2^-}$ superoxide (BO 1.5, one unpaired), $\mathrm{O_2^{2-}}$ peroxide (BO 1, all paired and so diamagnetic).""",
),
dict(
    ref="q38", kind="integer", chapter="Chemical Bonding and Molecular Structure",
    topic="Lone pairs on the central atom of an interhalogen", difficulty="moderate",
    body=r"The number of lone pairs of electrons on the central atom in the $\mathrm{ClF_3}$ molecule is:",
    answer="2",
    solution=r"""Chlorine is the central atom. Count its valence electrons and see how many remain after bonding.

$$\text{Cl valence electrons}=7$$
$$\text{used in three Cl–F bonds}=3$$
$$\text{left over}=7-3=4\ \text{electrons}=2\ \text{lone pairs}$$

So the central chlorine carries **2 lone pairs**, alongside 3 bond pairs — five electron domains in all, hence $sp^{3}d$ hybridisation and a **trigonal bipyramidal** electron-pair geometry.

The two lone pairs occupy **equatorial** positions, because lone pairs need more room and the equatorial sites suffer less repulsion (two neighbours at $90^{\circ}$ rather than three). That leaves the three fluorines in a **T-shaped** molecule, with the F–Cl–F angles bent slightly below $90^{\circ}$ by the lone-pair repulsion.""",
),
# ------------------------------------------- Some Basic Concepts in Chemistry (2)
dict(
    ref="q39", kind="scq", chapter="Some Basic Concepts in Chemistry",
    topic="Limiting reagent in a stoichiometric calculation", difficulty="moderate",
    body=r"$4.0\ \mathrm{g}$ of $\mathrm{H_2}$ is allowed to react with $16.0\ \mathrm{g}$ of $\mathrm{O_2}$ to form water. The maximum mass of water that can be formed is:",
    options=[("A", r"$18\ \mathrm{g}$"), ("B", r"$36\ \mathrm{g}$"),
             ("C", r"$9\ \mathrm{g}$"), ("D", r"$32\ \mathrm{g}$")],
    answer="A",
    solution=r"""With both quantities given, the reagent in short supply controls the yield — it must be identified first.

**Balanced equation:**
$$2\mathrm{H_2}+\mathrm{O_2}\longrightarrow 2\mathrm{H_2O}$$

**Moles available:**
$$n_{\mathrm{H_2}}=\frac{4.0}{2}=2\ \mathrm{mol},\qquad n_{\mathrm{O_2}}=\frac{16.0}{32}=0.5\ \mathrm{mol}$$

**Which runs out first?** The equation needs $\mathrm{H_2}$ and $\mathrm{O_2}$ in a $2:1$ ratio. Divide each amount by its coefficient:
$$\frac{2}{2}=1.0\ (\mathrm{H_2}),\qquad \frac{0.5}{1}=0.5\ (\mathrm{O_2})$$
The smaller value identifies $\mathrm{O_2}$ as the **limiting reagent**. Put differently, $2\ \mathrm{mol}$ of $\mathrm{H_2}$ would need $1\ \mathrm{mol}$ of $\mathrm{O_2}$, and only $0.5\ \mathrm{mol}$ is present.

**Yield from the limiting reagent:**
$$0.5\ \mathrm{mol\ O_2}\times\frac{2\ \mathrm{mol\ H_2O}}{1\ \mathrm{mol\ O_2}}=1\ \mathrm{mol\ H_2O}=18\ \mathrm{g}$$

Option B, $36\ \mathrm{g}$, is what you get by working from the hydrogen and ignoring that there is not enough oxygen to consume it — $1\ \mathrm{mol}$ of $\mathrm{H_2}$ is left over unreacted.""",
),
dict(
    ref="q40", kind="integer", chapter="Some Basic Concepts in Chemistry",
    topic="Mass percentage composition from a molecular formula",
    difficulty="easy",
    body=r"""The mass percentage of nitrogen in ammonium nitrate, $\mathrm{NH_4NO_3}$, is $x\%$.

Taking the molar mass as $80\ \mathrm{g\,mol^{-1}}$ ($\mathrm{N}=14$, $\mathrm{H}=1$, $\mathrm{O}=16$), the value of $x$ is:""",
    answer="35",
    solution=r"""**Check the molar mass** from the formula $\mathrm{NH_4NO_3}$, which contains 2 N, 4 H and 3 O:
$$2(14)+4(1)+3(16)=28+4+48=80\ \mathrm{g\,mol^{-1}}$$

**Mass of nitrogen per mole.** Both nitrogen atoms count — one in the ammonium ion, one in the nitrate ion:
$$2\times14=28\ \mathrm{g}$$

**Percentage:**
$$\%\mathrm{N}=\frac{28}{80}\times100=35\%$$

So $x=35$.

The trap is counting only one nitrogen, which gives $17.5\%$. The formula is written $\mathrm{NH_4NO_3}$ rather than $\mathrm{N_2H_4O_3}$ to show the two ions, and it is easy to read the leading N as the only one. This high nitrogen content by mass is exactly why ammonium nitrate is used as a fertiliser.""",
),
# ----------------------------------------------------- d- and f-Block Elements (2)
dict(
    ref="q41", kind="scq", chapter="d- and f-Block Elements",
    topic="Consequences of the lanthanoid contraction", difficulty="moderate",
    body=r"Which of the following is a direct consequence of the lanthanoid contraction?",
    options=[("A", r"$\mathrm{Zr}$ and $\mathrm{Hf}$ have almost identical atomic radii"),
             ("B", r"Lanthanoids show a maximum oxidation state of $+7$"),
             ("C", r"All lanthanoid ions are colourless"),
             ("D", r"Lanthanoids are strong oxidising agents")],
    answer="A",
    solution=r"""The lanthanoid contraction is the steady decrease in ionic and atomic radius across the lanthanoid series, from La to Lu. Its cause is the poor shielding of the nuclear charge by $4f$ electrons: $f$ orbitals are diffuse and shield badly, so as protons are added across the series the effective nuclear charge felt by the outer electrons rises and the radius shrinks.

**Why A follows.** The lanthanoids sit between the second and third transition series. By the time the contraction has accumulated across all fourteen of them, it has cancelled the radius increase expected on moving from period 5 to period 6. The result is that each 5d element is almost the same size as the 4d element above it — most strikingly $\mathrm{Zr}$ ($160\ \mathrm{pm}$) and $\mathrm{Hf}$ ($159\ \mathrm{pm}$). Their chemistry is so alike that they occur together and are notoriously difficult to separate. The same effect pairs Nb with Ta, and Mo with W.

**Why the others do not.** Oxidation states (B) follow from which electrons are available, not from size; the common lanthanoid state is $+3$, and $+7$ is never reached. Colour (C) arises from $f\!-\!f$ transitions and is shown by any ion with a partly filled $4f$ subshell — only $f^{0}$ and $f^{14}$ ions such as $\mathrm{La^{3+}}$ and $\mathrm{Lu^{3+}}$ are colourless. And lanthanoids are reactive, electropositive metals, so they are strong **reducing** agents, not oxidising ones (D).""",
),
dict(
    ref="q42", kind="scq", chapter="d- and f-Block Elements",
    topic="Spin-only magnetic moment of first-row transition metal ions",
    difficulty="moderate",
    body=r"Which of the following ions has the highest spin-only magnetic moment? (Atomic numbers: $\mathrm{Cr}=24$, $\mathrm{Mn}=25$, $\mathrm{Fe}=26$, $\mathrm{Co}=27$)",
    options=[("A", r"$\mathrm{Mn^{2+}}$"), ("B", r"$\mathrm{Cr^{2+}}$"),
             ("C", r"$\mathrm{Fe^{2+}}$"), ("D", r"$\mathrm{Co^{2+}}$")],
    answer="A",
    solution=r"""For a $2+$ ion of a first-row transition metal, remove the two $4s$ electrons; the $d$ count is then the group number minus two. As free ions these are high spin, so Hund's rule fills all five $d$ orbitals singly before any pairing.

| Ion | $d^{n}$ | Unpaired $n$ | $\mu=\sqrt{n(n+2)}$ |
|---|---|---|---|
| $\mathrm{Cr^{2+}}$ | $d^{4}$ | 4 | $\sqrt{24}=4.90$ |
| $\mathrm{Mn^{2+}}$ | $d^{5}$ | **5** | $\sqrt{35}=\mathbf{5.92}$ |
| $\mathrm{Fe^{2+}}$ | $d^{6}$ | 4 | $\sqrt{24}=4.90$ |
| $\mathrm{Co^{2+}}$ | $d^{7}$ | 3 | $\sqrt{15}=3.87$ |

$\mathrm{Mn^{2+}}$ wins because $d^{5}$ is the half-filled configuration — the largest number of unpaired electrons any $d$ subshell can hold, one in each of the five orbitals.

Past $d^{5}$ the count falls again: the sixth electron must pair with one already present, so $\mathrm{Fe^{2+}}$ drops back to four unpaired and matches $\mathrm{Cr^{2+}}$. The moment therefore rises to a maximum at $d^{5}$ and falls symmetrically on either side, which is why $\mathrm{Cr^{2+}}$ and $\mathrm{Fe^{2+}}$ share a value.""",
),
# ------------------------------- Classification of Elements and Periodicity (1)
dict(
    ref="q43", kind="scq", chapter="Classification of Elements and Periodicity",
    topic="Anomalies in the first ionisation enthalpy trend", difficulty="tough",
    body=r"The correct order of **increasing** first ionisation enthalpy for the elements B, Be, N and O is:",
    options=[("A", r"$\mathrm{B}<\mathrm{Be}<\mathrm{O}<\mathrm{N}$"),
             ("B", r"$\mathrm{Be}<\mathrm{B}<\mathrm{N}<\mathrm{O}$"),
             ("C", r"$\mathrm{B}<\mathrm{Be}<\mathrm{N}<\mathrm{O}$"),
             ("D", r"$\mathrm{Be}<\mathrm{B}<\mathrm{O}<\mathrm{N}$")],
    answer="A",
    solution=r"""All four are in period 2, where ionisation enthalpy rises across the period as nuclear charge grows. The naive order would be $\mathrm{Be}<\mathrm{B}<\mathrm{N}<\mathrm{O}$ — but there are **two** well-known anomalies, and this question contains both.

**Anomaly 1: Be > B.**
$$\mathrm{Be}:1s^{2}2s^{2}\qquad \mathrm{B}:1s^{2}2s^{2}2p^{1}$$
Beryllium has a stable, fully filled $2s$ subshell. Boron's outermost electron is in a $2p$ orbital, which is higher in energy and better shielded by the filled $2s$. Boron's electron is therefore easier to remove, despite its greater nuclear charge.

**Anomaly 2: N > O.**
$$\mathrm{N}:2p^{3}\qquad \mathrm{O}:2p^{4}$$
Nitrogen has an extra-stable half-filled $2p$ subshell with one electron in each orbital and no pairing. Oxygen's fourth $2p$ electron must share an orbital, and the inter-electron repulsion in that doubly occupied orbital makes it easier to remove.

Putting both in:
$$\mathrm{B}<\mathrm{Be}<\mathrm{O}<\mathrm{N}$$

Approximate values confirm it: B $801$, Be $899$, O $1314$, N $1402\ \mathrm{kJ\,mol^{-1}}$. Option C catches the first anomaly but misses the second; option D the reverse; option B applies neither.""",
),
# -------------------------------------------------------- Atomic Structure (1)
dict(
    ref="q44", kind="scq", chapter="Atomic Structure",
    topic="Permitted combinations of quantum numbers", difficulty="easy",
    body=r"Which of the following sets of quantum numbers $(n,\ l,\ m_l)$ is **not** possible?",
    options=[("A", r"$(2,\ 2,\ 0)$"), ("B", r"$(3,\ 2,\ -2)$"),
             ("C", r"$(4,\ 0,\ 0)$"), ("D", r"$(3,\ 1,\ +1)$")],
    answer="A",
    solution=r"""Two rules constrain these numbers:
$$l=0,1,\dots,(n-1)\qquad\text{and}\qquad m_l=-l,\dots,0,\dots,+l$$

**A — $(2,2,0)$: impossible.** With $n=2$, the azimuthal quantum number can only be $0$ or $1$; $l=2$ would require $n\ge3$. There is no "2d" subshell, just as there is no 1p.

**B — $(3,2,-2)$: valid.** $l=2<3$, and $m_l=-2$ lies in $[-2,+2]$. This is a $3d$ orbital.

**C — $(4,0,0)$: valid.** $l=0$ is always allowed, and $m_l=0$ is its only option. This is the $4s$ orbital.

**D — $(3,1,+1)$: valid.** $l=1<3$, and $m_l=+1$ lies in $[-1,+1]$. This is a $3p$ orbital.

The pattern worth remembering: $l$ is strictly less than $n$, so the first subshell of each type appears only from a certain shell onwards — $1s$, $2p$, $3d$, $4f$.""",
),
# ------------------------------------------------- Chemical Thermodynamics (1)
dict(
    ref="q45", kind="scq", chapter="Chemical Thermodynamics",
    topic="Temperature at which an endothermic reaction becomes spontaneous",
    difficulty="moderate",
    body=r"For a reaction, $\Delta H=+30\ \mathrm{kJ\,mol^{-1}}$ and $\Delta S=+100\ \mathrm{J\,K^{-1}\,mol^{-1}}$. The reaction will be spontaneous above a temperature of:",
    options=[("A", r"$300\ \mathrm{K}$"), ("B", r"$3000\ \mathrm{K}$"),
             ("C", r"$30\ \mathrm{K}$"), ("D", r"$273\ \mathrm{K}$")],
    answer="A",
    solution=r"""Spontaneity at constant temperature and pressure is governed by the Gibbs energy:
$$\Delta G=\Delta H-T\Delta S<0\ \text{for a spontaneous change}$$

Both $\Delta H$ and $\Delta S$ are positive here, so the enthalpy term opposes the reaction while the entropy term favours it. Since the entropy term carries the factor $T$, raising the temperature eventually makes it win. The changeover is at $\Delta G=0$:
$$T>\frac{\Delta H}{\Delta S}$$

**Match the units before dividing** — this is where the question is won or lost. $\Delta H$ is in kilojoules, $\Delta S$ in joules:
$$\Delta H=30\ \mathrm{kJ\,mol^{-1}}=30000\ \mathrm{J\,mol^{-1}}$$

$$T>\frac{30000}{100}=300\ \mathrm{K}$$

Leaving $\Delta H$ in kJ gives $0.3\ \mathrm{K}$; converting the wrong way gives $3000\ \mathrm{K}$, which is option B.

The four sign combinations are worth knowing as a set: $\Delta H<0,\ \Delta S>0$ is spontaneous at all temperatures; $\Delta H>0,\ \Delta S<0$ never; and the two mixed cases — like this one — switch over at $T=\Delta H/\Delta S$.""",
),
# ------------------------------------------------------------- Equilibrium (1)
dict(
    ref="q46", kind="scq", chapter="Equilibrium",
    topic="pH of an equimolar acidic buffer", difficulty="easy",
    body=r"The pH of a solution that is $0.10\ \mathrm{M}$ in $\mathrm{CH_3COOH}$ and $0.10\ \mathrm{M}$ in $\mathrm{CH_3COONa}$ is (given $\mathrm{p}K_a=4.74$):",
    options=[("A", r"$4.74$"), ("B", r"$9.26$"), ("C", r"$7.00$"), ("D", r"$1.00$")],
    answer="A",
    solution=r"""A weak acid together with its conjugate base is an **acidic buffer**, described by the Henderson–Hasselbalch equation:
$$\mathrm{pH}=\mathrm{p}K_a+\log\frac{[\text{salt}]}{[\text{acid}]}$$

The two concentrations are equal, so the ratio is 1 and its logarithm vanishes:
$$\mathrm{pH}=4.74+\log\frac{0.10}{0.10}=4.74+\log 1=4.74+0=4.74$$

An equimolar buffer therefore has $\mathrm{pH}=\mathrm{p}K_a$ exactly — which is also the point of **maximum buffer capacity**, where the solution resists added acid or base best.

The distractors are each a plausible confusion: $9.26$ is $14-4.74$, the pOH, or the pH of a buffer of the conjugate *base* with its acid read the wrong way round; $7.00$ assumes neutrality, which only holds when $\mathrm{p}K_a=7$; and $1.00$ would be a strong acid at $0.1\ \mathrm{M}$, ignoring both the weakness of acetic acid and the common-ion effect of the added acetate.""",
),
# -------------------------------------------------------- Electrochemistry (1)
dict(
    ref="q47", kind="scq", chapter="Redox Reactions and Electrochemistry",
    topic="Standard cell potential from electrode potentials", difficulty="easy",
    body=r"""Given $E^{\circ}_{\mathrm{Zn^{2+}/Zn}}=-0.76\ \mathrm{V}$ and $E^{\circ}_{\mathrm{Cu^{2+}/Cu}}=+0.34\ \mathrm{V}$, the standard emf of the cell

$$\mathrm{Zn}\,|\,\mathrm{Zn^{2+}}\,\|\,\mathrm{Cu^{2+}}\,|\,\mathrm{Cu}$$

is:""",
    options=[("A", r"$+1.10\ \mathrm{V}$"), ("B", r"$+0.42\ \mathrm{V}$"),
             ("C", r"$-1.10\ \mathrm{V}$"), ("D", r"$+0.76\ \mathrm{V}$")],
    answer="A",
    solution=r"""By convention the cell is written with the **anode on the left** and the **cathode on the right**, so zinc is oxidised and copper(II) reduced:
$$E^{\circ}_{\text{cell}}=E^{\circ}_{\text{cathode}}-E^{\circ}_{\text{anode}}$$

Both values are quoted as standard **reduction** potentials, so they go in as given, with no sign flipping:
$$E^{\circ}_{\text{cell}}=(+0.34)-(-0.76)=0.34+0.76=+1.10\ \mathrm{V}$$

The positive emf confirms the cell reaction $\mathrm{Zn}+\mathrm{Cu^{2+}}\to\mathrm{Zn^{2+}}+\mathrm{Cu}$ is spontaneous, as $\Delta G^{\circ}=-nFE^{\circ}_{\text{cell}}$ is then negative — this is the Daniell cell.

Option B comes from adding the magnitudes incorrectly, option C from reversing anode and cathode. One further point: the potentials are **intensive**, so they are never multiplied by the number of electrons. Doubling the reaction leaves $E^{\circ}$ at $1.10\ \mathrm{V}$ even though $\Delta G^{\circ}$ doubles.""",
),
# ------------------------------------------------------------ Organic (3)
dict(
    ref="q48", kind="scq", chapter="Some Basic Principles of Organic Chemistry",
    topic="Substituent effects on the acidity of phenols", difficulty="moderate",
    body=r"The correct order of **decreasing** acidic strength is:",
    options=[("A", r"$p$-nitrophenol $>$ phenol $>$ $p$-cresol $>$ ethanol"),
             ("B", r"phenol $>$ $p$-nitrophenol $>$ ethanol $>$ $p$-cresol"),
             ("C", r"ethanol $>$ $p$-cresol $>$ phenol $>$ $p$-nitrophenol"),
             ("D", r"$p$-cresol $>$ $p$-nitrophenol $>$ phenol $>$ ethanol")],
    answer="A",
    solution=r"""Acidity is decided by how well the **conjugate base** is stabilised: the more delocalised the negative charge in the anion, the stronger the acid.

**Phenols beat alcohols.** The phenoxide ion delocalises its negative charge into the aromatic ring by resonance. An ethoxide ion has no such outlet — the charge stays on one oxygen, and the alkyl group's $+I$ effect pushes still more electron density onto it. So every phenol here is more acidic than ethanol.

**Then the substituent decides among the phenols:**

- **$p$-nitrophenol — most acidic.** The $-\mathrm{NO_2}$ group is strongly electron-withdrawing by both induction and resonance, and from the *para* position it delocalises the phenoxide charge onto its own oxygens. The anion is the best stabilised of the three.
- **phenol — intermediate.** No substituent either way.
- **$p$-cresol — least acidic of the phenols.** The $-\mathrm{CH_3}$ group is electron-**donating** ($+I$ and hyperconjugation), which intensifies the negative charge on the phenoxide oxygen and destabilises it.

Hence
$$p\text{-nitrophenol}>\text{phenol}>p\text{-cresol}>\text{ethanol}$$

Approximate $\mathrm{p}K_a$ values bear this out: $7.1$, $10.0$, $10.3$ and $\sim16$ respectively — note the gap of roughly six orders of magnitude between the weakest phenol and the alcohol.""",
),
dict(
    ref="q49", kind="scq", chapter="Haloalkanes and Haloarenes",
    topic="Relative rates of the SN1 mechanism", difficulty="moderate",
    body=r"Which of the following undergoes nucleophilic substitution by the $\mathrm{S_N1}$ mechanism most readily?",
    options=[("A", r"$(\mathrm{CH_3})_3\mathrm{C\!-\!Br}$"), ("B", r"$\mathrm{CH_3\!-\!Br}$"),
             ("C", r"$\mathrm{CH_3CH_2\!-\!Br}$"), ("D", r"$(\mathrm{CH_3})_2\mathrm{CH\!-\!Br}$")],
    answer="A",
    solution=r"""The $\mathrm{S_N1}$ mechanism is two-step, and the **slow step is the ionisation** that forms a carbocation:
$$\mathrm{R\!-\!Br}\ \xrightarrow{\ \text{slow}\ }\ \mathrm{R^{+}}+\mathrm{Br^{-}}\ \xrightarrow{\ \text{fast, }\mathrm{Nu^-}\ }\ \mathrm{R\!-\!Nu}$$

The rate therefore tracks the **stability of the carbocation**, since a more stable cation means a lower barrier to forming it. Stability rises with substitution, because each attached alkyl group donates electron density ($+I$) and offers hyperconjugation to the electron-poor centre:
$$3^{\circ}>2^{\circ}>1^{\circ}>\mathrm{CH_3^{+}}$$

$(\mathrm{CH_3})_3\mathrm{CBr}$ gives a **tertiary** carbocation — stabilised by three alkyl groups and nine hyperconjugative C–H bonds — so it ionises fastest and is the clear answer. The relative order among the options is exactly the reverse of their $\mathrm{S_N2}$ reactivity.

That inverse relationship is the point worth carrying away. $\mathrm{S_N2}$ proceeds by backside attack in a single step, so it is fastest where the carbon is least crowded: $\mathrm{CH_3Br}>1^{\circ}>2^{\circ}>3^{\circ}$. Methyl bromide, the slowest here, is the fastest by $\mathrm{S_N2}$ — bulk hinders $\mathrm{S_N2}$ and helps $\mathrm{S_N1}$.""",
),
dict(
    ref="q50", kind="scq", chapter="Aldehydes, Ketones and Carboxylic Acids",
    topic="Scope of the iodoform test", difficulty="moderate",
    body=r"Which of the following does **not** give the iodoform test?",
    options=[("A", "benzaldehyde"), ("B", "acetaldehyde"),
             ("C", "acetone"), ("D", "acetophenone")],
    answer="A",
    solution=r"""The iodoform test (warm $\mathrm{I_2}$ with $\mathrm{NaOH}$) gives a yellow precipitate of $\mathrm{CHI_3}$ only for compounds carrying a **methyl group next to the carbonyl** — the $\mathrm{CH_3CO\!-\!}$ fragment — or a $\mathrm{CH_3CH(OH)\!-\!}$ group that is oxidised to it under the reaction conditions.

Checking each:

- **Benzaldehyde, $\mathrm{C_6H_5CHO}$ — no.** Its carbonyl carbon bears a hydrogen and a phenyl ring, with **no methyl group attached**. There is nothing for the three iodine atoms to substitute, so no iodoform forms. This is the answer.
- **Acetaldehyde, $\mathrm{CH_3CHO}$ — yes.** It has a $\mathrm{CH_3CO\!-\!}$ group; it is the only *aldehyde* that responds to the test.
- **Acetone, $\mathrm{CH_3COCH_3}$ — yes.** Two methyl groups flank the carbonyl.
- **Acetophenone, $\mathrm{C_6H_5COCH_3}$ — yes.** The methyl beside the carbonyl is all that is required; the aromatic ring does not interfere.

The mechanism explains the requirement: the three $\alpha$-hydrogens of the methyl group are replaced by iodine one at a time, and the resulting $\mathrm{CI_3}$ group is a good enough leaving group to be cleaved by hydroxide, releasing $\mathrm{CHI_3}$ and a carboxylate. No methyl ketone, no three $\alpha$-hydrogens on one carbon, no test.""",
),
]

assert len(C) == 25, len(C)
assert sum(1 for q in C if q["kind"] == "scq") == 20
assert sum(1 for q in C if q["kind"] == "integer") == 5
