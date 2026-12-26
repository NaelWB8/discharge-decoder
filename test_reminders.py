"""Run with: .venv/bin/python test_reminders.py   (no API key needed)"""
import json
from pathlib import Path

import app
from reminders import reminder

DATA = json.loads((Path(__file__).parent / "test_notes.json").read_text(encoding="utf-8"))
failures = []


def expect(label, got, wanted):
    if got != wanted:
        failures.append(f"{label}: got {got}, wanted {wanted}")


def regular(times, days=None):
    return {"times": times, "days": days}


AS_NEEDED, STOP, UNCLEAR = {"why": "as_needed"}, {"why": "stop"}, {"why": "unclear"}

# Every medicine in the sample notes.
for note, wanted in zip(DATA["notes"], [
    [regular(1)],
    [regular(3, 5), AS_NEEDED],
    [STOP, regular(1, 14), regular(1)],
]):
    for item, want in zip(note["expected"]["medicines"], wanted, strict=True):
        expect(item["quote"], reminder(note["text"], item), want)

# Wording that is not in the sample notes.
for line, want in [
    ("Drugone 100 mg PO BD until finished.", regular(2)),
    ("Drugone 250 mg. Take 2 tablets twice a day until the medicine finishes.", regular(2)),
    ("Take Drugone 5 mg twice a day.", regular(2)),
    ("Drugone 5 mg PO QID x 1/52.", regular(4, 7)),
    ("Drugone 5 mg morning and night for 2 weeks.", regular(2, 14)),
    ("Drugone 5 mg TDS with food for a week.", regular(3, 7)),
    # Only when the patient feels something
    ("Drugone 5 mg BD PRN.", AS_NEEDED),
    ("Drugone 5 mg BD if in pain.", AS_NEEDED),
    ("Drugone 5 mg when dizzy.", AS_NEEDED),
    ("Drugone 5 mg TID as needed x 5 days.", AS_NEEDED),
    # Not every day, or more than this can put in a calendar safely
    ("Drugone 5 mg weekly.", UNCLEAR),
    ("Drugone 5 mg on alternate days.", UNCLEAR),
    ("Drugone 5 mg on Mondays.", UNCLEAR),
    ("Drugone 5 mg q6h.", UNCLEAR),
    ("Drugone 10 mg BD for 3 days then 5 mg OD.", UNCLEAR),
    ("Drugone 5 mg BD from tomorrow.", UNCLEAR),
    ("Drugone 5 mg BD for pain.", UNCLEAR),
    ("Drugone 5 mg BD for 5-7 days.", UNCLEAR),
    ("Drugone 5 mg BD, max 1 tablet daily.", UNCLEAR),
    ("Drugone 5 mg BD until GP review.", UNCLEAR),
    ("Drugone 5 mg BD for 0 days.", UNCLEAR),
    ("Drugone 5 mg.", UNCLEAR),
]:
    item = {"name": "Drugone", "action": "take", "quote": line}
    expect(line, reminder(f"Discharge date: 2026-12-28\nMeds:\n- {line}", item), want)

# The AI's quote may leave out "only if needed". The note's whole line still decides.
jargon = DATA["notes"][1]
expect("short quote", reminder(jargon["text"], {
    "name": "Paracetamol", "action": "take", "quote": "Paracetamol 500 mg PO q6h"}), AS_NEEDED)
expect("quote not in the note", reminder(jargon["text"], {
    "name": "Amoxicillin", "action": "take", "quote": "Amoxicillin 250 mg BD"}), UNCLEAR)

# What the page gets: a reminder only on sentences that passed, never on blocked ones.
app.cache["note-2-jargon"] = {"model": "test", "follow_ups": [], "warnings": [], "medicines": [
    {"name": "Amoxicillin", "action": "take", "quote": "Amoxicillin 500 mg PO TID x 5 days.",
     "plain": "Take Amoxicillin 500 mg by mouth 3 times a day for 5 days."},
    {"name": "Paracetamol", "action": "take",
     "quote": "Paracetamol 500 mg PO q6h PRN fever, max 4 doses in 24 hours.",
     "plain": "Take paracetamol 500 mg every 6 hours."}]}
answer = app.read_note("note-2-jargon")
expect("passed", [i.get("reminder") for i in answer["accepted"]["medicines"]], [regular(3, 5)])
expect("blocked", ["reminder" in r["item"] for r in answer["rejected"]], [False])
expect("discharged", answer["discharged"], "2026-12-21")

print("\n".join(failures) if failures else "All reminder checks passed.")
raise SystemExit(1 if failures else 0)
