"""Builds the bulk-upload payload for the 75-question paper.

Reads the uploaded figure URLs from figs.json (written by seed.sh after it
uploads the PNGs) and substitutes them for the FIG_* placeholders, so the
question text never hard-codes an image id.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from physics import P
from chemistry import C
from maths import M

with open(os.path.join(HERE, "figs.json")) as fh:
    FIGS = json.load(fh)

# placeholder -> uploaded figure name
PLACEHOLDER = {
    "FIG_CIRCUIT": "circuit",
    "FIG_VT": "vt_graph",
    "FIG_INCLINE": "incline",
    "FIG_LOGIC": "logic",
    "FIG_CFT": "cft",
    "FIG_PE_A": "pe_a",
    "FIG_PE_B": "pe_b",
    "FIG_PE_C": "pe_c",
    "FIG_PE_D": "pe_d",
}


def url(placeholder):
    if placeholder is None:
        return None
    name = PLACEHOLDER[placeholder]
    if name not in FIGS:
        raise KeyError(f"figure {name!r} was never uploaded")
    return FIGS[name]


SUBJECT = {"p": "physics", "c": "chemistry", "m": "maths"}

def in_paper_order(bucket):
    """The 20 single-correct questions, then the 5 integer ones.

    JEE Main puts the objective block ahead of the numerical block in every
    subject, and a student who has practised that pattern reads the paper by
    it: the integers are where you change mode, get a rough sheet out and stop
    guessing between four options. The source files list the questions by
    chapter instead, which interleaved the two kinds -- physics ran
    S S I S S S I S I ... -- so the mode switched nine times in a subject.

    A stable partition, so the author's sequence inside each block is kept and
    only the two blocks move. It is done here rather than by reordering the
    three source files because those are where the questions are written and
    reviewed, and chapter order is the right order to read them in.
    """
    return [q for q in bucket if q["kind"] == "scq"] + [
        q for q in bucket if q["kind"] == "integer"
    ]


out = []
position = 0
for bucket, subject in ((P, "physics"), (C, "chemistry"), (M, "maths")):
    for q in in_paper_order(bucket):
        position += 1
        options = []
        for opt in q.get("options", []):
            key, body = opt[0], opt[1]
            img = opt[2] if len(opt) > 2 else None
            entry = {"key": key, "body": body}
            if img:
                entry["imageUrl"] = url(img)
            options.append(entry)

        out.append({
            "questionRef": q["ref"],
            "subject": subject,
            "kind": q["kind"],
            "position": position,
            "body": q["body"],
            "options": options,
            "correctAnswer": q["answer"],
            "imageUrl": url(q.get("image")),
            "solutionText": q["solution"],
            "solutionImageUrl": url(q.get("solution_image")),
            "unit": q.get("unit"),
            "chapter": q["chapter"],
            "topic": q["topic"],
            "difficulty": q["difficulty"],
            "marksCorrect": 4,
            "marksWrong": -1,
        })

assert len(out) == 75, len(out)
for subject in ("physics", "chemistry", "maths"):
    rows = [q for q in out if q["subject"] == subject]
    assert len(rows) == 25, (subject, len(rows))
    assert sum(1 for q in rows if q["kind"] == "scq") == 20, subject
    assert sum(1 for q in rows if q["kind"] == "integer") == 5, subject
    # Counted above; this is the ORDER. Twenty single-correct, then five
    # integer, with no interleaving -- the thing nothing checked before.
    kinds = [q["kind"] for q in rows]
    assert kinds == ["scq"] * 20 + ["integer"] * 5, (subject, "".join(
        "S" if k == "scq" else "I" for k in kinds))
    # Positions must be contiguous within the subject, so the paper reads 1..75
    # straight through rather than jumping between subjects.
    positions = [q["position"] for q in rows]
    assert positions == list(range(positions[0], positions[0] + 25)), (subject, positions)
    assert all(q["chapter"] for q in rows), subject
    assert all(q["topic"] for q in rows), subject
    assert all(q["difficulty"] in ("easy", "moderate", "tough") for q in rows), subject

# An integer question must carry no options, and its answer must be numeric.
for q in out:
    if q["kind"] == "integer":
        assert q["options"] == [], q["questionRef"]
        float(q["correctAnswer"])
    else:
        assert len(q["options"]) == 4, q["questionRef"]
        assert q["correctAnswer"] in [o["key"] for o in q["options"]], q["questionRef"]

print(json.dumps({"questions": out, "replace": True}))
