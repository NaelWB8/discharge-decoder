"""Try to fool the checker: build a sentence from set choices and run the real check. No AI in this file.

The page sends the number of each choice, never text, so nobody can type in their own note.
"""
import json
from pathlib import Path

from checker import check_item

DATA = json.loads((Path(__file__).parent / "test_notes.json").read_text())
NOTE = next(n for n in DATA["notes"] if n["id"] == "note-2-jargon")
LINE = "Paracetamol 500 mg PO q6h PRN fever, max 4 doses in 24 hours."
NAME = "Paracetamol"

# Each choice is (words, how it differs from the note). None: it says what the note says.
# These were written by hand for the demo. The wrong ones are deliberate.
SLOTS = [
    ("How much", [
        ("500 mg", None),
        ("50 mg", "The note says 500 mg."),
        ("1000 mg", "The note says 500 mg."),
    ]),
    ("How often", [
        ("every 6 hours", None),
        ("every 4 hours", "The note says every 6 hours."),
        ("6 times a day", "The note says every 6 hours, not 6 times a day."),
    ]),
    ("When to take it", [
        ("only if needed for fever", None),
        ("only if needed for pain", "The note says fever, not pain."),
        ("for fever", "The note says only if needed."),
    ]),
    ("The limit", [
        ("no more than 4 doses in 24 hours", None),
        ("no more than 8 doses in 24 hours", "The note says 4 doses."),
        ("", "The note has a limit of 4 doses in 24 hours."),
    ]),
]


def parse(text):
    """'0,1,2,0' -> [0, 1, 2, 0], or None if it isn't one set choice for each slot."""
    parts = text.split(",")
    if len(parts) != len(SLOTS):
        return None
    pick = []
    for part, (_, options) in zip(parts, SLOTS):
        if part not in [str(n) for n in range(len(options))]:
            return None
        pick.append(int(part))
    return pick


def attempt(pick):
    chosen = [options[n] for n, (_, options) in zip(pick, SLOTS)]
    much, often, when, limit = [words for words, _ in chosen]
    sentence = f"Take {NAME} {much} by mouth {often} {when}{', ' + limit if limit else ''}."
    item = {"name": NAME, "action": "take", "quote": LINE, "plain": sentence}
    return {
        "line": LINE,
        "slots": [{"title": title, "options": [words for words, _ in options]} for title, options in SLOTS],
        "pick": pick,
        "sentence": sentence,
        "problems": check_item(NOTE["text"], "medicines", item),
        "differences": [why for _, why in chosen if why],
    }
