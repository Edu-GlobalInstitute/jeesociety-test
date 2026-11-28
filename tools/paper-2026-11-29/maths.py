"""Mathematics: 25 questions (20 single-correct + 5 integer).

Nothing here touches Mathematical Reasoning, Mathematical Induction or Heights
and Distances — see plan.md. Every numeric answer is re-derived independently in
verify.py rather than trusted from the solution text.
"""

M = [
# ------------------------------ Complex Numbers and Quadratic Equations (3)
dict(
    ref="q51", kind="scq", chapter="Complex Numbers and Quadratic Equations",
    topic="Powers of a complex number in simplified form", difficulty="easy",
    body=r"If $z=\dfrac{1+i}{1-i}$, then $z^{100}$ equals:",
    options=[("A", r"$1$"), ("B", r"$-1$"), ("C", r"$i$"), ("D", r"$-i$")],
    answer="A",
    solution=r"""Simplify $z$ before raising it to any power — the exponent is chosen to be unmanageable otherwise.

Multiply numerator and denominator by the conjugate of the denominator:
$$z=\frac{1+i}{1-i}\cdot\frac{1+i}{1+i}=\frac{(1+i)^{2}}{(1-i)(1+i)}$$

$$(1+i)^{2}=1+2i+i^{2}=1+2i-1=2i,\qquad (1-i)(1+i)=1-i^{2}=2$$

$$z=\frac{2i}{2}=i$$

Now use the four-fold cycle of the powers of $i$: $i^{1}=i$, $i^{2}=-1$, $i^{3}=-i$, $i^{4}=1$. Only the remainder of the exponent mod 4 matters:
$$100=4\times25\ \Rightarrow\ i^{100}=\left(i^{4}\right)^{25}=1^{25}=1$$

So $z^{100}=1$.

A check by modulus and argument: $|z|=1$ and $\arg z=\pi/2$, so $z^{100}$ has modulus $1$ and argument $100\times\pi/2=50\pi$, a whole multiple of $2\pi$ — landing back at $1$.""",
),
dict(
    ref="q52", kind="scq", chapter="Complex Numbers and Quadratic Equations",
    topic="Simplification using the cube roots of unity", difficulty="tough",
    body=r"If $\omega$ is a non-real cube root of unity, then $(1+\omega-\omega^{2})^{7}$ equals:",
    options=[("A", r"$-128\,\omega^{2}$"), ("B", r"$128\,\omega^{2}$"),
             ("C", r"$-128\,\omega$"), ("D", r"$128$")],
    answer="A",
    solution=r"""The two facts that drive every such simplification:
$$1+\omega+\omega^{2}=0\qquad\text{and}\qquad \omega^{3}=1$$

**Simplify the bracket.** From the first identity, $1+\omega=-\omega^{2}$. Substituting:
$$1+\omega-\omega^{2}=(-\omega^{2})-\omega^{2}=-2\omega^{2}$$

**Raise to the seventh power.**
$$(-2\omega^{2})^{7}=(-2)^{7}\left(\omega^{2}\right)^{7}=-128\,\omega^{14}$$

**Reduce the exponent** using $\omega^{3}=1$, so only $14 \bmod 3$ matters:
$$14=3(4)+2\ \Rightarrow\ \omega^{14}=\left(\omega^{3}\right)^{4}\omega^{2}=1^{4}\cdot\omega^{2}=\omega^{2}$$

$$(1+\omega-\omega^{2})^{7}=-128\,\omega^{2}$$

The sign is where this is usually lost: $(-2)^{7}$ is negative because the exponent is odd. Option B is the same work with that slip, and option C reduces $\omega^{14}$ to $\omega$ by taking $14\bmod 3=1$ incorrectly.""",
),
dict(
    ref="q53", kind="scq", chapter="Complex Numbers and Quadratic Equations",
    topic="Condition for equal roots of a quadratic", difficulty="easy",
    body=r"The values of $k$ for which the equation $x^{2}+kx+9=0$ has equal roots are:",
    options=[("A", r"$k=\pm 6$"), ("B", r"$k=6$ only"),
             ("C", r"$k=\pm 3$"), ("D", r"$k=\pm 9$")],
    answer="A",
    solution=r"""A quadratic $ax^{2}+bx+c=0$ has equal (repeated) roots exactly when its discriminant vanishes:
$$D=b^{2}-4ac=0$$

Here $a=1$, $b=k$, $c=9$:
$$k^{2}-4(1)(9)=0$$
$$k^{2}=36$$
$$k=\pm 6$$

**Both signs are genuine solutions.** With $k=6$ the equation is $x^{2}+6x+9=(x+3)^{2}=0$, giving the repeated root $x=-3$. With $k=-6$ it is $x^{2}-6x+9=(x-3)^{2}=0$, with repeated root $x=+3$. Nothing in the question excludes either, so option B discards a valid answer — the usual error here is taking only the positive square root.

Option C comes from solving $k^2 = 9$, i.e. forgetting the factor of 4 in the discriminant.""",
),
# ------------------------------------------- Matrices and Determinants (3)
dict(
    ref="q54", kind="scq", chapter="Matrices and Determinants",
    topic="Determinant of the adjoint of a square matrix", difficulty="moderate",
    body=r"If $A$ is a $3\times3$ matrix with $|A|=5$, then $|\mathrm{adj}\,A|$ equals:",
    options=[("A", r"$25$"), ("B", r"$5$"), ("C", r"$125$"), ("D", r"$15$")],
    answer="A",
    solution=r"""The standard result for an $n\times n$ matrix is
$$|\mathrm{adj}\,A|=|A|^{\,n-1}$$

With $n=3$ and $|A|=5$:
$$|\mathrm{adj}\,A|=5^{3-1}=5^{2}=25$$

**Where the result comes from.** The defining property of the adjoint is
$$A\,(\mathrm{adj}\,A)=|A|\,I_n$$
Taking determinants of both sides, and using $|cI_n|=c^{n}$ for a scalar $c$:
$$|A|\cdot|\mathrm{adj}\,A|=\bigl||A|\,I_n\bigr|=|A|^{n}$$
Dividing by $|A|$ (non-zero here) leaves $|\mathrm{adj}\,A|=|A|^{n-1}$.

Option C is $|A|^{n}=125$, which is the determinant of $|A|I_3$ — one step short of dividing through.""",
),
dict(
    ref="q55", kind="scq", chapter="Matrices and Determinants",
    topic="Value of a parameter for which a linear system fails to be unique",
    difficulty="tough",
    body=r"""The system of equations
$$x+y+z=1,\qquad 2x+3y+2z=2,\qquad 3x+4y+\lambda z=4$$
has a **unique** solution for every value of $\lambda$ except:""",
    options=[("A", r"$\lambda=3$"), ("B", r"$\lambda=1$"),
             ("C", r"$\lambda=2$"), ("D", r"$\lambda=0$")],
    answer="A",
    solution=r"""By Cramer's rule a square system has a unique solution precisely when the coefficient determinant is non-zero. So find the $\lambda$ that makes it vanish.

$$\Delta=\begin{vmatrix}1&1&1\\2&3&2\\3&4&\lambda\end{vmatrix}$$

Expand along the first row:
$$\Delta=1\begin{vmatrix}3&2\\4&\lambda\end{vmatrix}-1\begin{vmatrix}2&2\\3&\lambda\end{vmatrix}+1\begin{vmatrix}2&3\\3&4\end{vmatrix}$$

$$=1(3\lambda-8)-1(2\lambda-6)+1(8-9)$$
$$=3\lambda-8-2\lambda+6-1$$
$$=\lambda-3$$

Therefore $\Delta=0$ only when $\lambda=3$, and the solution is unique for every other value.

**What happens at $\lambda=3$.** The determinant vanishing means the system is no longer uniquely solvable, but it does not by itself say whether there are infinitely many solutions or none. Substituting $\lambda=3$ and eliminating shows the first two equations give $y=0$ and $x+z=1$, while the third becomes $3x+3z=4$, i.e. $x+z=\tfrac43$ — inconsistent with $x+z=1$. So at $\lambda=3$ the system has **no solution** at all.""",
),
dict(
    ref="q56", kind="integer", chapter="Matrices and Determinants",
    topic="Determinant of a power of a scalar matrix", difficulty="moderate",
    body=r"If $A=\begin{bmatrix}2&0\\0&2\end{bmatrix}$, then the value of $\left|A^{3}\right|$ is:",
    answer="64",
    solution=r"""Use the multiplicative property of determinants, $|AB|=|A||B|$, which extends to powers as $|A^{n}|=|A|^{n}$.

**Determinant of $A$** (diagonal, so the product of the diagonal entries):
$$|A|=(2)(2)-(0)(0)=4$$

**Determinant of the cube:**
$$|A^{3}|=|A|^{3}=4^{3}=64$$

**Direct check.** $A=2I_2$, so $A^{3}=8I_2=\begin{bmatrix}8&0\\0&8\end{bmatrix}$, whose determinant is $8\times8=64$. The two routes agree.

A warning the question is designed around: $|A^{3}|$ is **not** $3|A|$, nor is $|2I_2|$ equal to $2$. For an $n\times n$ matrix, $|cA|=c^{n}|A|$ — the scalar is raised to the order of the matrix, which for $n=2$ gives $|2I_2|=2^{2}=4$, as found.""",
),
# ------------------------------------------- Three-Dimensional Geometry (2)
dict(
    ref="q57", kind="scq", chapter="Three-Dimensional Geometry",
    topic="Angle between a line and a plane", difficulty="moderate",
    body=r"The angle between the line $\dfrac{x-1}{2}=\dfrac{y}{3}=\dfrac{z+1}{6}$ and the plane $2x+y-2z=5$ is:",
    options=[("A", r"$\sin^{-1}\!\left(\dfrac{5}{21}\right)$"),
             ("B", r"$\cos^{-1}\!\left(\dfrac{5}{21}\right)$"),
             ("C", r"$\sin^{-1}\!\left(\dfrac{5}{7}\right)$"),
             ("D", r"$\sin^{-1}\!\left(\dfrac{1}{3}\right)$")],
    answer="A",
    solution=r"""The key point is that the angle between a line and a plane is measured from the **plane itself**, not from its normal — which is why a **sine** appears where the dot product would normally give a cosine.

If $\vec{b}$ is the line's direction and $\vec{n}$ the plane's normal, the angle $\phi$ between $\vec{b}$ and $\vec{n}$ satisfies $\cos\phi=\frac{|\vec b\cdot\vec n|}{|\vec b||\vec n|}$. The angle $\theta$ with the plane is its complement, $\theta=90^{\circ}-\phi$, so
$$\sin\theta=\frac{|\vec{b}\cdot\vec{n}|}{|\vec{b}|\,|\vec{n}|}$$

**Read off the vectors** from the symmetric form and the plane equation:
$$\vec{b}=(2,3,6),\qquad \vec{n}=(2,1,-2)$$

**Dot product:**
$$\vec{b}\cdot\vec{n}=(2)(2)+(3)(1)+(6)(-2)=4+3-12=-5$$

**Magnitudes:**
$$|\vec{b}|=\sqrt{4+9+36}=\sqrt{49}=7,\qquad |\vec{n}|=\sqrt{4+1+4}=\sqrt{9}=3$$

**Hence:**
$$\sin\theta=\frac{|-5|}{7\times3}=\frac{5}{21}\ \Rightarrow\ \theta=\sin^{-1}\!\left(\frac{5}{21}\right)$$

The absolute value matters: an angle between a line and a plane is taken as acute, so the sign of the dot product is discarded. Option B is the answer to "angle with the normal", the complement of this one.""",
),
dict(
    ref="q58", kind="scq", chapter="Three-Dimensional Geometry",
    topic="Perpendicular distance from a point to a plane", difficulty="easy",
    body=r"The distance of the point $(1,2,3)$ from the plane $x+2y-2z=9$ is:",
    options=[("A", r"$\dfrac{10}{3}$"), ("B", r"$10$"), ("C", r"$\dfrac{3}{10}$"), ("D", r"$\dfrac{5}{3}$")],
    answer="A",
    solution=r"""For a plane written as $ax+by+cz+d=0$, the perpendicular distance from $(x_1,y_1,z_1)$ is
$$D=\frac{|ax_1+by_1+cz_1+d|}{\sqrt{a^{2}+b^{2}+c^{2}}}$$

**Put the plane in that form** — move the constant across, so $d=-9$:
$$x+2y-2z-9=0$$

**Numerator:**
$$|1(1)+2(2)-2(3)-9|=|1+4-6-9|=|-10|=10$$

**Denominator:**
$$\sqrt{1^{2}+2^{2}+(-2)^{2}}=\sqrt{1+4+4}=\sqrt{9}=3$$

**Distance:**
$$D=\frac{10}{3}$$

Two routine slips the options capture: forgetting to divide by $|\vec n|$ gives $10$, and forgetting to move the $9$ to the left-hand side — using $d=+9$ — would give $\frac{8}{3}$. The absolute value in the numerator is what makes the distance positive regardless of which side of the plane the point lies on.""",
),
# ---------------------------------------------------- Sequence and Series (2)
dict(
    ref="q59", kind="scq", chapter="Sequence and Series",
    topic="Sum of an arithmetic progression from two conditions",
    difficulty="moderate",
    body=r"""In an arithmetic progression the third term is $7$, and the seventh term is $2$ more than three times the third term.

The sum of the first $20$ terms is:""",
    options=[("A", r"$740$"), ("B", r"$700$"), ("C", r"$760$"), ("D", r"$720$")],
    answer="A",
    solution=r"""Translate both statements into equations in $a$ (first term) and $d$ (common difference), using $a_n=a+(n-1)d$.

**Third term:**
$$a_3=a+2d=7 \tag{1}$$

**Seventh term is 2 more than three times the third:**
$$a_7=3a_3+2=3(7)+2=23$$
$$a+6d=23 \tag{2}$$

**Solve.** Subtracting (1) from (2):
$$4d=16\ \Rightarrow\ d=4$$
$$a=7-2(4)=-1$$

**Sum of 20 terms:**
$$S_n=\frac{n}{2}\bigl[2a+(n-1)d\bigr]$$
$$S_{20}=\frac{20}{2}\bigl[2(-1)+19(4)\bigr]=10\,[-2+76]=10(74)=740$$

Worth a check: the 20th term is $a+19d=-1+76=75$, and the alternative formula $S_n=\frac{n}{2}(a+a_n)=10(-1+75)=740$ agrees.

The phrase that must be read carefully is "2 more than three times the third term": it describes $a_7$ in terms of the *known value* 7, giving $23$ — not an expression to be left in terms of $a$ and $d$ on both sides.""",
),
dict(
    ref="q60", kind="integer", chapter="Sequence and Series",
    topic="Common ratio from the sum of an infinite geometric progression",
    difficulty="moderate",
    body=r"""An infinite geometric progression has first term $8$ and sum $12$.

If its common ratio is $r$, the value of $\dfrac{1}{r}$ is:""",
    answer="3",
    solution=r"""The sum of an infinite GP converges only for $|r|<1$, and is then
$$S_{\infty}=\frac{a}{1-r}$$

Substitute the given values:
$$12=\frac{8}{1-r}$$

$$12(1-r)=8\ \Rightarrow\ 1-r=\frac{8}{12}=\frac{2}{3}$$

$$r=1-\frac{2}{3}=\frac{1}{3}$$

Since $|r|=\tfrac13<1$, the series does converge and the value is admissible. Therefore
$$\frac{1}{r}=3$$

As a check, the series is $8+\tfrac83+\tfrac89+\cdots$, whose sum is $\dfrac{8}{1-1/3}=\dfrac{8}{2/3}=12$ as required.

The convergence condition is not a formality: had the arithmetic produced $|r|\ge1$, the stated sum would have been impossible and the question would have no answer.""",
),
# ----------------------------------------- Sets, Relations and Functions (2)
dict(
    ref="q61", kind="scq", chapter="Sets, Relations and Functions",
    topic="Domain of a function with a radical in the denominator",
    difficulty="moderate",
    body=r"The domain of the real-valued function $f(x)=\dfrac{1}{\sqrt{x^{2}-3x+2}}$ is:",
    options=[("A", r"$(-\infty,1)\cup(2,\infty)$"), ("B", r"$(-\infty,1]\cup[2,\infty)$"),
             ("C", r"$(1,2)$"), ("D", r"$[1,2]$")],
    answer="A",
    solution=r"""Two conditions apply at once, and it is their combination that forces a **strict** inequality.

- The expression under the square root must be non-negative: $x^{2}-3x+2\ge0$.
- The denominator must not vanish: $\sqrt{x^{2}-3x+2}\neq0$.

Together these demand
$$x^{2}-3x+2>0$$

**Factorise:**
$$(x-1)(x-2)>0$$

**Solve the inequality.** The roots $1$ and $2$ split the line into three intervals; since the parabola opens upwards, the product is positive outside the roots and negative between them:

| interval | $(x-1)$ | $(x-2)$ | product |
|---|---|---|---|
| $x<1$ | $-$ | $-$ | $+$ |
| $1<x<2$ | $+$ | $-$ | $-$ |
| $x>2$ | $+$ | $+$ | $+$ |

$$\text{Domain}=(-\infty,1)\cup(2,\infty)$$

Option B is the answer to $x^{2}-3x+2\ge0$ alone — correct for $\sqrt{x^{2}-3x+2}$, but here $x=1$ and $x=2$ make the denominator zero and must be excluded. Option C solves the inequality the wrong way round.""",
),
dict(
    ref="q62", kind="scq", chapter="Sets, Relations and Functions",
    topic="Classifying a relation defined by divisibility", difficulty="easy",
    body=r"On the set $\mathbb{Z}$ of integers, the relation $R=\{(a,b):a-b\text{ is divisible by }5\}$ is:",
    options=[("A", "an equivalence relation"),
             ("B", "reflexive and symmetric but not transitive"),
             ("C", "reflexive and transitive but not symmetric"),
             ("D", "symmetric and transitive but not reflexive")],
    answer="A",
    solution=r"""Test all three properties.

**Reflexive.** For any integer $a$, $a-a=0$, and $0=5\times0$ is divisible by 5. So $aRa$ for every $a$. ✓

**Symmetric.** Suppose $aRb$, so $a-b=5k$ for some integer $k$. Then
$$b-a=-(a-b)=-5k=5(-k)$$
and $-k$ is an integer, so $b-a$ is divisible by 5 and $bRa$. ✓

**Transitive.** Suppose $aRb$ and $bRc$, so $a-b=5k$ and $b-c=5m$. Adding:
$$a-c=(a-b)+(b-c)=5k+5m=5(k+m)$$
with $k+m$ an integer, so $aRc$. ✓

All three hold, so $R$ is an **equivalence relation**.

This is congruence modulo 5. Its equivalence classes are the five residue classes $[0],[1],[2],[3],[4]$ — each containing the integers leaving that remainder on division by 5 — and they partition $\mathbb{Z}$ completely, which is exactly what an equivalence relation always does to its underlying set.""",
),
# -------------------------------------------------------- Vector Algebra (2)
dict(
    ref="q63", kind="scq", chapter="Vector Algebra",
    topic="Scalar triple product as a determinant", difficulty="moderate",
    body=r"If $\vec{a}=\hat{i}+\hat{j}$, $\vec{b}=\hat{j}+\hat{k}$ and $\vec{c}=\hat{k}+\hat{i}$, then $\left[\vec{a}\ \vec{b}\ \vec{c}\right]$ equals:",
    options=[("A", r"$2$"), ("B", r"$1$"), ("C", r"$0$"), ("D", r"$-2$")],
    answer="A",
    solution=r"""The scalar triple product $[\vec a\ \vec b\ \vec c]=\vec a\cdot(\vec b\times\vec c)$ is the determinant of the components taken as rows:

$$\left[\vec{a}\ \vec{b}\ \vec{c}\right]=\begin{vmatrix}1&1&0\\0&1&1\\1&0&1\end{vmatrix}$$

Expand along the first row:
$$=1\begin{vmatrix}1&1\\0&1\end{vmatrix}-1\begin{vmatrix}0&1\\1&1\end{vmatrix}+0\begin{vmatrix}0&1\\1&0\end{vmatrix}$$

$$=1(1\cdot1-1\cdot0)-1(0\cdot1-1\cdot1)+0$$
$$=1(1)-1(-1)+0=1+1=2$$

**What the answer means.** The scalar triple product is the signed volume of the parallelepiped spanned by the three vectors. Getting $2$ — a non-zero value — tells us the vectors are **not coplanar** and so are linearly independent. Had they been coplanar the determinant would be $0$, which is option C and the single most common wrong answer here, since these three vectors look symmetric enough to be mistaken for coplanar.

The middle term's sign is the usual arithmetic trap: the cofactor expansion alternates, and $-1\times(-1)=+1$.""",
),
dict(
    ref="q64", kind="integer", chapter="Vector Algebra",
    topic="Magnitude of a cross product", difficulty="moderate",
    body=r"If $\vec{a}=2\hat{i}+3\hat{j}-\hat{k}$ and $\vec{b}=\hat{i}-\hat{j}+2\hat{k}$, then $\left|\vec{a}\times\vec{b}\right|^{2}$ equals:",
    answer="75",
    solution=r"""**Compute the cross product** as a determinant:
$$\vec{a}\times\vec{b}=\begin{vmatrix}\hat i&\hat j&\hat k\\2&3&-1\\1&-1&2\end{vmatrix}$$

Taking each component in turn, with the alternating sign on $\hat j$:
$$\hat i:\ (3)(2)-(-1)(-1)=6-1=5$$
$$\hat j:\ -\bigl[(2)(2)-(-1)(1)\bigr]=-[4+1]=-5$$
$$\hat k:\ (2)(-1)-(3)(1)=-2-3=-5$$

$$\vec{a}\times\vec{b}=5\hat i-5\hat j-5\hat k$$

**Square the magnitude:**
$$\left|\vec{a}\times\vec{b}\right|^{2}=5^{2}+(-5)^{2}+(-5)^{2}=25+25+25=75$$

**Independent check** via the identity $|\vec a\times\vec b|^{2}=|\vec a|^{2}|\vec b|^{2}-(\vec a\cdot\vec b)^{2}$:
$$|\vec a|^{2}=4+9+1=14,\qquad |\vec b|^{2}=1+1+4=6,\qquad \vec a\cdot\vec b=2-3-2=-3$$
$$14\times6-(-3)^{2}=84-9=75\ \checkmark$$

The question asks for the **square** of the magnitude, which conveniently avoids the irrational $\sqrt{75}=5\sqrt3$ — worth noticing before reaching for a calculator.""",
),
# ------------------------------------------------------ Binomial Theorem (2)
dict(
    ref="q65", kind="scq", chapter="Binomial Theorem",
    topic="Term independent of x in a binomial expansion", difficulty="tough",
    body=r"The term independent of $x$ in the expansion of $\left(x^{2}-\dfrac{1}{x}\right)^{12}$ is:",
    options=[("A", r"$495$"), ("B", r"$-495$"), ("C", r"$924$"), ("D", r"$220$")],
    answer="A",
    solution=r"""Write the general term, collect the powers of $x$, and set the exponent to zero.

For $(A+B)^{n}$ the $(r+1)$th term is $\binom{n}{r}A^{\,n-r}B^{\,r}$. Here $A=x^{2}$, $B=-\dfrac1x$, $n=12$:

$$T_{r+1}=\binom{12}{r}\left(x^{2}\right)^{12-r}\left(-\frac{1}{x}\right)^{r}=\binom{12}{r}(-1)^{r}\,x^{2(12-r)}\,x^{-r}$$

**Collect the exponent:**
$$2(12-r)-r=24-2r-r=24-3r$$

**Set it to zero** for the term with no $x$:
$$24-3r=0\ \Rightarrow\ r=8$$

**Evaluate that term:**
$$T_{9}=\binom{12}{8}(-1)^{8}=\binom{12}{8}=\binom{12}{4}=495$$

The sign is decisive: $r=8$ is **even**, so $(-1)^{8}=+1$ and the term is positive — option B is this answer with the sign mishandled. Note also $\binom{12}{8}=\binom{12}{4}=\frac{12\cdot11\cdot10\cdot9}{4\cdot3\cdot2\cdot1}=495$, which is quicker to evaluate than $\binom{12}{8}$ directly. Option C is $\binom{12}{6}$, the answer if the exponent equation is solved as $24-2r=0$ by forgetting the $x^{-r}$ contribution.""",
),
dict(
    ref="q66", kind="integer", chapter="Binomial Theorem",
    topic="A single binomial coefficient", difficulty="easy",
    body=r"The coefficient of $x^{5}$ in the expansion of $(1+x)^{10}$ is:",
    answer="252",
    solution=r"""In the expansion
$$(1+x)^{n}=\sum_{r=0}^{n}\binom{n}{r}x^{r}$$
the coefficient of $x^{r}$ is simply $\binom{n}{r}$. With $n=10$ and $r=5$:

$$\binom{10}{5}=\frac{10!}{5!\,5!}=\frac{10\times9\times8\times7\times6}{5\times4\times3\times2\times1}$$

$$=\frac{30240}{120}=252$$

This is the **largest** coefficient in $(1+x)^{10}$: for even $n$ the central term $\binom{n}{n/2}$ is the maximum, which is a useful check that the answer should exceed its neighbours $\binom{10}{4}=\binom{10}{6}=210$.""",
),
# -------------------------------------------------------------- Calculus (4)
dict(
    ref="q67", kind="scq", chapter="Limits, Continuity and Differentiability",
    topic="Standard trigonometric limit at zero", difficulty="easy",
    body=r"$\displaystyle\lim_{x\to0}\frac{\sin 3x}{\tan 5x}$ equals:",
    options=[("A", r"$\dfrac{3}{5}$"), ("B", r"$\dfrac{5}{3}$"), ("C", r"$1$"), ("D", r"$0$")],
    answer="A",
    solution=r"""Direct substitution gives $\tfrac00$, so reshape the expression around the two standard limits
$$\lim_{\theta\to0}\frac{\sin\theta}{\theta}=1,\qquad \lim_{\theta\to0}\frac{\tan\theta}{\theta}=1$$

Multiply and divide so that each function sits over its own argument:
$$\frac{\sin 3x}{\tan 5x}=\frac{\dfrac{\sin 3x}{3x}\cdot 3x}{\dfrac{\tan 5x}{5x}\cdot 5x}$$

As $x\to0$ both bracketed ratios tend to 1, leaving
$$\lim_{x\to0}\frac{\sin 3x}{\tan 5x}=\frac{1\cdot 3x}{1\cdot 5x}=\frac{3}{5}$$

**Check by L'Hôpital's rule**, since the form is $\tfrac00$:
$$\lim_{x\to0}\frac{3\cos 3x}{5\sec^{2}5x}=\frac{3(1)}{5(1)}=\frac{3}{5}\ \checkmark$$

The shortcut worth internalising: near zero, $\sin(ax)\approx ax$ and $\tan(bx)\approx bx$, so such a limit is just the ratio $a/b$ of the arguments' coefficients.""",
),
dict(
    ref="q68", kind="scq", chapter="Application of Derivatives",
    topic="Monotonicity from a non-negative derivative", difficulty="moderate",
    body=r"The function $f(x)=x^{3}-3x^{2}+3x-100$ is:",
    options=[("A", r"increasing on $\mathbb{R}$"),
             ("B", r"decreasing on $\mathbb{R}$"),
             ("C", r"increasing on $(-\infty,1)$ and decreasing on $(1,\infty)$"),
             ("D", r"having a local maximum at $x=1$")],
    answer="A",
    solution=r"""Differentiate and examine the sign.
$$f'(x)=3x^{2}-6x+3$$

Factor out the 3 and recognise a perfect square:
$$f'(x)=3\left(x^{2}-2x+1\right)=3(x-1)^{2}$$

A square is never negative, so
$$f'(x)\ge0\ \text{for all }x\in\mathbb{R}$$

The derivative vanishes only at the single point $x=1$ and is strictly positive everywhere else. A function whose derivative is non-negative throughout, and zero only at isolated points, is **increasing on all of $\mathbb{R}$**.

**Why $x=1$ is not an extremum.** A stationary point is only a maximum or minimum if $f'$ *changes sign* there. Here $f'$ is positive on both sides — the curve merely flattens momentarily before continuing upward. The point $x=1$ is a **point of inflection** with a horizontal tangent, not a turning point. (Indeed $f''(x)=6x-6$ is zero at $x=1$ and changes sign there, confirming the inflection.)

This is why options C and D are wrong: finding $f'(1)=0$ and stopping is the error the question is built around.""",
),
dict(
    ref="q69", kind="scq", chapter="Integral Calculus",
    topic="Definite integral evaluated by the reflection property",
    difficulty="tough",
    body=r"$\displaystyle\int_{0}^{\pi/2}\frac{\sin x}{\sin x+\cos x}\,dx$ equals:",
    options=[("A", r"$\dfrac{\pi}{4}$"), ("B", r"$\dfrac{\pi}{2}$"),
             ("C", r"$\pi$"), ("D", r"$0$")],
    answer="A",
    solution=r"""No elementary antiderivative is needed — the reflection property settles it:
$$\int_{0}^{a}f(x)\,dx=\int_{0}^{a}f(a-x)\,dx$$

**Let**
$$I=\int_{0}^{\pi/2}\frac{\sin x}{\sin x+\cos x}\,dx \tag{1}$$

**Replace $x$ by $\tfrac{\pi}{2}-x$**, using $\sin\!\left(\tfrac{\pi}{2}-x\right)=\cos x$ and $\cos\!\left(\tfrac{\pi}{2}-x\right)=\sin x$:
$$I=\int_{0}^{\pi/2}\frac{\cos x}{\cos x+\sin x}\,dx \tag{2}$$

**Add (1) and (2).** The denominators are identical, so the numerators combine:
$$2I=\int_{0}^{\pi/2}\frac{\sin x+\cos x}{\sin x+\cos x}\,dx=\int_{0}^{\pi/2}1\,dx=\frac{\pi}{2}$$

$$I=\frac{\pi}{4}$$

The trick generalises: whenever the integrand is $\dfrac{f(x)}{f(x)+f(a-x)}$ over $[0,a]$, the same addition gives $\dfrac{a}{2}$ immediately. Recognising that shape is worth more than any substitution here — and a sanity check helps too, since the integrand lies between 0 and 1 over an interval of length $\pi/2\approx1.57$, so the answer must be below that, ruling out options B and C.""",
),
dict(
    ref="q70", kind="scq", chapter="Differential Equations",
    topic="Integrating factor of a first-order linear equation",
    difficulty="moderate",
    body=r"The integrating factor of the differential equation $\dfrac{dy}{dx}+\dfrac{y}{x}=x^{2}$ is:",
    options=[("A", r"$x$"), ("B", r"$\dfrac{1}{x}$"), ("C", r"$x^{2}$"), ("D", r"$\log x$")],
    answer="A",
    solution=r"""The equation is already in the standard linear form
$$\frac{dy}{dx}+P(x)\,y=Q(x)$$
with
$$P(x)=\frac{1}{x},\qquad Q(x)=x^{2}$$

The integrating factor is
$$\mathrm{IF}=e^{\int P\,dx}=e^{\int \frac{1}{x}dx}=e^{\ln x}=x$$

**Why it is useful.** Multiplying through by $x$ turns the left side into an exact derivative:
$$x\frac{dy}{dx}+y=x^{3}\quad\Longleftrightarrow\quad \frac{d}{dx}(xy)=x^{3}$$
which integrates at once to $xy=\dfrac{x^{4}}{4}+C$, giving $y=\dfrac{x^{3}}{4}+\dfrac{C}{x}$.

Option D is the result of stopping at $\int P\,dx=\ln x$ without exponentiating — the single most common error here. Note that $Q(x)$ plays no part in finding the integrating factor; only the coefficient of $y$ matters.""",
),
# ------------------------------------- Probability / P&C / Statistics (3)
dict(
    ref="q71", kind="scq", chapter="Permutations and Combinations",
    topic="Counting arrangements subject to a divisibility condition",
    difficulty="moderate",
    body=r"How many $4$-digit numbers, with no digit repeated, can be formed using the digits $1,2,3,4,5$ such that the number is divisible by $5$?",
    options=[("A", r"$24$"), ("B", r"$120$"), ("C", r"$48$"), ("D", r"$12$")],
    answer="A",
    solution=r"""Handle the constraint first, then count the free choices.

**The constraint.** A number is divisible by 5 only if it ends in $0$ or $5$. There is no $0$ among the available digits, so the units digit **must be 5** — exactly 1 way to fill that position.

**The remaining places.** With 5 used, four digits remain $\{1,2,3,4\}$ to fill the three leading positions, no repetition allowed:
$$\underbrace{4}_{\text{thousands}}\times\underbrace{3}_{\text{hundreds}}\times\underbrace{2}_{\text{tens}}\times\underbrace{1}_{\text{units}=5}=24$$

Equivalently, choose and arrange 3 of the 4 remaining digits: $^{4}P_{3}=\dfrac{4!}{1!}=24$.

Option B, $120$, counts all $^{5}P_{4}$ four-digit numbers with no repetition and ignores the divisibility condition altogether — it is exactly 5 times the answer, since by symmetry each of the five digits ends the number equally often.""",
),
dict(
    ref="q72", kind="scq", chapter="Probability",
    topic="Probability of successive draws without replacement",
    difficulty="moderate",
    body=r"A bag contains $4$ red and $6$ black balls. Two balls are drawn at random, one after another **without replacement**. The probability that both are red is:",
    options=[("A", r"$\dfrac{2}{15}$"), ("B", r"$\dfrac{4}{25}$"),
             ("C", r"$\dfrac{1}{5}$"), ("D", r"$\dfrac{3}{20}$")],
    answer="A",
    solution=r"""Without replacement, the second draw depends on the first, so use the multiplication rule with a **conditional** probability:
$$P(\text{both red})=P(R_1)\times P(R_2\mid R_1)$$

**First draw.** 4 red out of 10:
$$P(R_1)=\frac{4}{10}$$

**Second draw.** One red ball has gone, so 3 red remain out of 9:
$$P(R_2\mid R_1)=\frac{3}{9}=\frac13$$

$$P=\frac{4}{10}\times\frac{3}{9}=\frac{12}{90}=\frac{2}{15}$$

**Check by combinations**, which bypasses the ordering entirely:
$$P=\frac{\binom{4}{2}}{\binom{10}{2}}=\frac{6}{45}=\frac{2}{15}\ \checkmark$$

Option B, $\tfrac{4}{25}=\left(\tfrac{4}{10}\right)^{2}$, is the answer **with** replacement — the case where the draws are independent and the composition of the bag is restored each time. The phrase "without replacement" is the whole question.""",
),
dict(
    ref="q73", kind="integer", chapter="Statistics",
    topic="Variance of the first n natural numbers", difficulty="moderate",
    body=r"""The variance of the first $10$ natural numbers is $\dfrac{99}{x}$.

The value of $x$ is:""",
    answer="12",
    solution=r"""The variance of the first $n$ natural numbers is a standard result:
$$\sigma^{2}=\frac{n^{2}-1}{12}$$

For $n=10$:
$$\sigma^{2}=\frac{100-1}{12}=\frac{99}{12}$$

Comparing with the given form $\dfrac{99}{x}$ gives $x=12$ (and the variance itself is $8.25$).

**Derivation, for confidence in the formula.** Using $\sigma^{2}=\overline{x^{2}}-\bar{x}^{2}$ with the standard sums $\sum i=\frac{n(n+1)}{2}$ and $\sum i^{2}=\frac{n(n+1)(2n+1)}{6}$:
$$\bar{x}=\frac{n+1}{2}=5.5,\qquad \overline{x^{2}}=\frac{(n+1)(2n+1)}{6}=\frac{11\times21}{6}=38.5$$
$$\sigma^{2}=38.5-(5.5)^{2}=38.5-30.25=8.25=\frac{99}{12}\ \checkmark$$

Note that variance measures spread about the mean, so it is unchanged by shifting every value by a constant — the first 10 natural numbers and the integers $101$ to $110$ have the same variance.""",
),
# -------------------------------------------- Conics and Trigonometry (2)
dict(
    ref="q74", kind="scq", chapter="Conic Sections",
    topic="Eccentricity of an ellipse from its standard equation",
    difficulty="easy",
    body=r"The eccentricity of the ellipse $\dfrac{x^{2}}{25}+\dfrac{y^{2}}{9}=1$ is:",
    options=[("A", r"$\dfrac{4}{5}$"), ("B", r"$\dfrac{3}{5}$"),
             ("C", r"$\dfrac{5}{4}$"), ("D", r"$\dfrac{16}{25}$")],
    answer="A",
    solution=r"""Compare with the standard form $\dfrac{x^{2}}{a^{2}}+\dfrac{y^{2}}{b^{2}}=1$:
$$a^{2}=25,\qquad b^{2}=9$$

Since $a^{2}>b^{2}$, the major axis lies along the $x$-axis and the eccentricity is
$$e=\sqrt{1-\frac{b^{2}}{a^{2}}}$$

$$e=\sqrt{1-\frac{9}{25}}=\sqrt{\frac{16}{25}}=\frac{4}{5}$$

Two checks are worth making. For any ellipse $0<e<1$, so option C ($e=1.25$) is impossible on sight — that value would describe a hyperbola. And option D, $\tfrac{16}{25}$, is $e^{2}$: the square root is easy to drop.

Here $a=5$ and $b=3$ give $c=ae=4$, so the foci are at $(\pm4,0)$ — consistent with the Pythagorean relation $c^{2}=a^{2}-b^{2}=25-9=16$.""",
),
dict(
    ref="q75", kind="scq", chapter="Trigonometric Functions",
    topic="Solving a trigonometric equation by reduction to a quadratic",
    difficulty="moderate",
    body=r"If $2\cos^{2}x+3\sin x=0$, then $\sin x$ equals:",
    options=[("A", r"$-\dfrac{1}{2}$"), ("B", r"$2$"),
             ("C", r"$\dfrac{1}{2}$"), ("D", r"$-2$")],
    answer="A",
    solution=r"""The equation mixes $\cos^{2}x$ with $\sin x$, so first express everything in one function using $\cos^{2}x=1-\sin^{2}x$:

$$2\left(1-\sin^{2}x\right)+3\sin x=0$$
$$2-2\sin^{2}x+3\sin x=0$$

Multiply by $-1$ to put it in standard quadratic form, and write $s=\sin x$:
$$2s^{2}-3s-2=0$$

**Factorise:**
$$2s^{2}-4s+s-2=0$$
$$2s(s-2)+1(s-2)=0$$
$$(s-2)(2s+1)=0$$

$$s=2\qquad\text{or}\qquad s=-\frac{1}{2}$$

**Reject the inadmissible root.** The sine of a real angle satisfies $-1\le\sin x\le1$, so $s=2$ is impossible and must be discarded. Hence
$$\sin x=-\frac{1}{2}$$

Option B is precisely that rejected root — included because discarding out-of-range solutions is the step most often skipped. (For completeness, the general solution is $x=n\pi+(-1)^{n}\left(-\frac{\pi}{6}\right)$, $n\in\mathbb{Z}$.)""",
),
]

assert len(M) == 25, len(M)
assert sum(1 for q in M if q["kind"] == "scq") == 20
assert sum(1 for q in M if q["kind"] == "integer") == 5
