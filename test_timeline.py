"""Run with: .venv/bin/python test_timeline.py   (no API key needed)"""
import json
from pathlib import Path

from checker import check, follow_up_date
from timeline import build, timing

DATA = json.loads((Path(__file__).parent / "test_notes.json").read_text())
failures = []


def expect(label, got, wanted):
    if got != wanted:
        failures.append(f"{label}: got {got}, wanted {wanted}")


def as_result(note, blocked_kind=None):
    """Treat the expected items as checked, or as blocked for one kind."""
    accepted = {k: [{**i, "plain": "PLAIN"} for i in note["expected"][k]]
                for k in ("medicines", "follow_ups", "warnings")}
    rejected = []
    if blocked_kind:
        rejected = [{"kind": blocked_kind, "item": i, "problems": ["x"]} for i in accepted[blocked_kind]]
        accepted[blocked_kind] = []
    return {"accepted": accepted, "rejected": rejected, "uncovered": []}


for note in DATA["notes"]:
    want = note["expected"]
    for blocked in (None, "follow_ups"):
        steps = build(note["text"], as_result(note, blocked))
        label = f"{note['id']} blocked={blocked}"
        expect(label + " missing", [m["code"] for m in steps["missing"]], want["missing"])
        expect(label + " dates", [s["date"] for s in steps["dated"]],
               [f["calculated_date"] for f in want["follow_ups"]])
        expect(label + " counts", [len(steps["now"]), len(steps["help"])],
               [len(want["medicines"]), len(want["warnings"])])

# A blocked sentence must never reach the timeline; the note's words do.
stomach = DATA["notes"][2]
steps = build(stomach["text"], as_result(stomach, "medicines"))
expect("blocked wording", steps["now"][0], {"text": "STOP ibuprofen.", "blocked": True})
expect("bad quote", build(stomach["text"], {
    "accepted": {"medicines": [], "follow_ups": [], "warnings": []},
    "rejected": [{"kind": "follow_ups", "item": {"quote": "made up", "plain": "X"}, "problems": ["x"]}],
})["dated"], [{"text": None, "blocked": True, "date": None, "timing": None}])

# An empty result must not look like a clean one.
empty = build(stomach["text"], check(stomach["text"], {}))
expect("empty", [m["code"] for m in empty["missing"]], ["medicines", "follow_up", "warnings"])

# Follow-up wording that is not in the sample notes. Discharged 2026-12-28.
for line, kind, when in [
    ("F/u GP 2/52.", "date", "2027-01-11"),
    ("See GP in ten days.", "date", "2027-01-07"),
    ("See your GP within 2 weeks.", "unclear", None),
    ("See GP in 2-3 weeks.", "unclear", None),
    ("See GP in 1 month.", "unclear", None),
    ("Clinic on 5 January.", "unclear", None),
    ("Clinic next Tuesday.", "unclear", None),
    ("Bloods in 3 days, GP in 1 week.", "unclear", None),
    ("See your GP.", "none", None),
]:
    text = f"Discharge date: 2026-12-28\n{line}"
    got = follow_up_date(text, line)
    expect(line, (timing(text, line), got.isoformat() if got else None), (kind, when))

print("\n".join(failures) if failures else "All timeline checks passed.")
raise SystemExit(1 if failures else 0)
