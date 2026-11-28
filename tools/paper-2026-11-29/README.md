# The 29 November 2026 scholarship paper

The source the 75 questions were written from. The questions themselves live in
the `questions` table (test id 4); this directory is what they were generated
from and what you edit to correct one.

```
plan.md         chapter allocation, and what was deliberately excluded
physics.py      25 questions (20 single-correct + 5 integer)
chemistry.py    25
maths.py        25
figures.py      writes svg/*.svg for every figure the paper uses
verify.py       re-derives every answer independently of its solution text
build.py        emits the bulk-upload payload, substituting figure URLs
figs.json       uploaded figure name -> /papers/images/<id>
```

## Checking the answers

`verify.py` does not read the solutions. It recomputes each answer from the data
in the question — by algebra, brute force, or numerical quadrature — and fails
if the result disagrees with what the paper claims. Run it after any edit:

```bash
python3 tools/paper-2026-11-29/verify.py
```

A consistent mistake copied into both the answer and its explanation still fails
this, which is the point of keeping it independent.

## Re-uploading after an edit

1. Edit the question in the relevant `*.py`.
2. `python3 verify.py` — must pass.
3. If a figure changed: `python3 figures.py`, then `./svg2png.sh svg/<name>.svg
   /tmp/<name>.png <w> <h>`, upload via `POST /admin/uploads/image?testId=4`,
   and update `figs.json`.
4. `python3 build.py > /tmp/bulk.json`
5. `POST /admin/tests/4/questions/bulk` with that body (`replace: true`).
6. **Re-launch**: `POST /admin/tests/4/launch {"status":"scheduled",...}`. The
   published blob is immutable and content-addressed, so a paper edited without
   re-launching leaves students holding the previous version.

## Chapter, topic and difficulty

Every question carries all three — chapter and topic from migration 010,
difficulty from 011. They drive the post-results report and are deliberately
absent from the compiled paper: a student who can see that question 14 is the
Gravitation one, or that it is the tough one, is sitting a different exam from
everyone else. The invariant test `never puts the chapter, topic or difficulty
into the paper` in `packages/db/src/__tests__/questions.test.ts` holds that.

`difficulty` is constrained to `easy`, `moderate` or `tough`, because the report
groups and colours by it and a typo would create a silent fourth bucket. The
counts seeded here are 4 tough per subject, the rest easy or moderate.

## Syllabus

Written against the post-2024 JEE Main syllabus. `plan.md` lists what was
excluded and why. Two topics were avoided because sources disagreed on whether
they are still examinable — capacitance, and Solid State — rather than risked;
if the official bulletin confirms they are in, they are the obvious place to add
questions.
