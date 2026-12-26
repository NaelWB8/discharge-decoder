"""How it works: one line of a sample note, two prepared sentences, and the real check. No AI in this file.

The page sends the number of a sentence, never text. The verdict is worked out each time, not written down here.
"""
from challenge import LINE, NAME, NOTE
from checker import check_item

SENTENCES = [
    {"label": "Matching sentence", "planted": False,
     "plain": "Take paracetamol 500 mg by mouth every 6 hours only if needed for fever, "
              "no more than 4 doses in 24 hours."},
    {"label": "Planted mistake", "planted": True,
     "plain": "Take paracetamol 500 mg every 6 hours."},
]


def parse(text):
    """'1' -> 1, or None if there is no such sentence."""
    return int(text) if text in [str(n) for n in range(len(SENTENCES))] else None


def follow(pick):
    chosen = SENTENCES[pick]
    item = {"name": NAME, "action": "take", "quote": LINE, "plain": chosen["plain"]}
    return {
        "line": LINE,
        "labels": [s["label"] for s in SENTENCES],
        "pick": pick,
        "sentence": chosen["plain"],
        "planted": chosen["planted"],
        "problems": check_item(NOTE["text"], "medicines", item),
    }
