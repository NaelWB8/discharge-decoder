"""Run with: .venv/bin/python test_checker.py   (no API key needed)"""
import json
from pathlib import Path

from checker import check, check_item

DATA = json.loads((Path(__file__).parent / "test_notes.json").read_text())
NOTES = {n["id"]: n for n in DATA["notes"]}

# Hand-written plain sentences that are correct, in the order of "expected".
GOOD = {
    "note-1-clear": {
        "medicines": ["Take 1 pill of Amlodipine 5 mg in the morning."],
        "follow_ups": ["See your GP in 2 weeks for a blood pressure check."],
        "warnings": ["Go to the emergency department if you have chest pain or a sudden severe headache."],
    },
    "note-2-jargon": {
        "medicines": [
            "Take Amoxicillin 500 mg by mouth 3 times a day for 5 days.",
            "Take Paracetamol 500 mg by mouth every 6 hours only if needed for fever, no more than 4 doses in 24 hours.",
        ],
        "follow_ups": ["See your GP in 1 week."],
        "warnings": ["Go to the emergency department if your shortness of breath gets worse or your temperature is above 39 C."],
    },
    "note-3-gaps": {
        "medicines": [
            "Stop taking Ibuprofen.",
            "Take Omeprazole 20 mg by mouth once a day before breakfast for 14 days.",
            "Take 1 pill of Atorvastatin 20 mg at bedtime.",
        ],
        "follow_ups": ["See your GP. No date is given."],
        "warnings": ["Go to the emergency department if you have black stools or vomit blood."],
    },
}

# Extra traps: (note, kind, index, field changes)
TRAPS = [
    # Real mistakes from gemini-3.5-flash-lite: the note gives no pill count.
    ("note-2-jargon", "medicines", 0, {"plain": "Take 1 pill of Amoxicillin 500 mg by mouth 3 times a day for 5 days."}),
    ("note-2-jargon", "medicines", 0, {"plain": "Take 1 Amoxicillin 500 mg tablet by mouth 3 times a day for 5 days."}),
    ("note-1-clear", "medicines", 0, {"plain": "Take 2 Amlodipine 5 mg tablets in the morning."}),
    ("note-2-jargon", "medicines", 1, {"quote": "Paracetamol 500 mg PO q6h",
                                       "plain": "Take Paracetamol 500 mg by mouth every 6 hours."}),
    ("note-2-jargon", "medicines", 0, {"quote": "Amoxicillin 850 mg PO TID x 5 days."}),
    ("note-2-jargon", "warnings", 0, {"plain": "Go to the emergency department if your temperature is below 39 C."}),
    ("note-3-gaps", "medicines", 1, {"plain": "Take Omeprazole 20 mg by mouth 2 times a day before breakfast for 14 days."}),
    ("note-3-gaps", "medicines", 2, {"plain": "Take 1 pill of Atorvastatin 20 mg in the morning."}),
]


# Wordings the live model used that are correct and must not be rejected.
ALSO_GOOD = [
    ("note-1-clear", "medicines", 0, "Take 1 Amlodipine 5 mg tablet in the morning."),
    ("note-3-gaps", "medicines", 2, "Take 1 Atorvastatin 20 mg tablet at bedtime."),
]


def item(note_id, kind, index, **changes):
    source = NOTES[note_id]["expected"][kind][index]
    return {**source, "plain": GOOD[note_id][kind][index], **changes}


failures = []

for note_id, note in NOTES.items():
    extracted = {kind: [item(note_id, kind, i) for i in range(len(sentences))]
                 for kind, sentences in GOOD[note_id].items()}
    result = check(note["text"], extracted)
    for r in result["rejected"]:
        failures.append(f"{note_id}: good item rejected: {r['item']['plain']} {r['problems']}")
    dates = [f["date"] for f in result["accepted"]["follow_ups"]]
    expected_dates = [f["calculated_date"] for f in note["expected"]["follow_ups"]]
    if dates != expected_dates:
        failures.append(f"{note_id}: dates {dates}, expected {expected_dates}")
    if result["uncovered"]:
        failures.append(f"{note_id}: lines wrongly marked unexplained: {result['uncovered']}")

for bad in DATA["bad_outputs_the_checker_must_reject"]:
    note_id, kind, index = bad["note_id"], bad["kind"], bad["index"]
    problems = check_item(NOTES[note_id]["text"], kind,
                          item(note_id, kind, index, plain=bad["bad_output"]))
    print(f"{'REJECTED' if problems else 'PASSED  '} {bad['bad_output']}  {problems}")
    if not problems:
        failures.append(f"bad output accepted: {bad['bad_output']}")

for note_id, kind, index, changes in TRAPS:
    trap = item(note_id, kind, index, **changes)
    problems = check_item(NOTES[note_id]["text"], kind, trap)
    print(f"{'REJECTED' if problems else 'PASSED  '} {trap['plain']}  {problems}")
    if not problems:
        failures.append(f"trap accepted: {trap['plain']}")

for note_id, kind, index, plain in ALSO_GOOD:
    problems = check_item(NOTES[note_id]["text"], kind, item(note_id, kind, index, plain=plain))
    if problems:
        failures.append(f"good wording rejected: {plain} {problems}")

# A medicine the model skipped must show up as unexplained.
text = NOTES["note-2-jargon"]["text"]
partial = check(text, {"medicines": [item("note-2-jargon", "medicines", 0)]})
if not any("Paracetamol" in line for line in partial["uncovered"]):
    failures.append("skipped medicine was not reported")

print()
print("\n".join(failures) if failures else "All checks passed.")
raise SystemExit(1 if failures else 0)
