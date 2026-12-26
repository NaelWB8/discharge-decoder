"""Run with: .venv/bin/python test_generated.py [how many]   (no API key needed)

Builds medicine lines in shorthand, writes each in plain words, then changes exactly one thing.
Every changed sentence must be blocked. The unchanged ones should pass. Same lines every run.
"""
import random
import sys
from concurrent.futures import ProcessPoolExecutor

from checker import check_item

DRUGS = ["Amoxicillin", "Ramipril", "Metformin", "Codeine", "Furosemide", "Co-amoxiclav", "Folic acid", "Digoxin"]
CHOICES = {  # part -> {what it means: (ways in a note, ways in a sentence)}
    "strength": {n: ([f"{n} {u}", f"{n}{u}"], [f"{n} {u}"]) for n, u in
                 (("5", "mg"), ("50", "mg"), ("500", "mg"), ("2.5", "mg"), ("25", "mcg"), ("1", "g"))},
    "count": {"": ([""], [""]), "1": (["1 tab", "1 tablet"], ["1 tablet"]), "2": (["2 tabs", "two tablets"], ["2 tablets"]),
              "1-2": (["1-2 tabs"], ["1 to 2 tablets", "1 or 2 tablets"]), "half": (["1/2 tab", "half a tablet"], ["half a tablet"])},
    "route": {"mouth": (["PO", "orally"], ["by mouth"]), "tongue": (["SL"], ["under the tongue"]),
              "skin": (["SC", "s/c"], ["under the skin"]), "rectum": (["PR"], ["into the rectum"])},
    "often": {"1": (["OD", "once daily", "daily", "QD"], ["once a day", "every day", "daily"]),
              "2": (["BD", "BID", "b.i.d.", "twice daily"], ["twice a day", "2 times a day"]),
              "3": (["TDS", "TID", "3x/day"], ["3 times a day", "three times a day"]),
              "4": (["QDS", "QID"], ["4 times a day"]), "q6": (["q6h", "6 hourly", "every 6 hrs"], ["every 6 hours"]),
              "q8": (["q8h"], ["every 8 hours"]), "week": (["once weekly", "weekly"], ["once a week"]),
              "alt": (["alternate days", "every other day"], ["every other day"]),
              "am": (["mane", "in the morning"], ["in the morning", "every morning"]), "pm": (["nocte", "QHS"], ["at night", "at bedtime"])},
    "food": {"": ([""], [""]), "with": (["with food"], ["with food"]), "before": (["AC", "before meals"], ["before meals", "before food"]),
             "after": (["PC", "after food"], ["after food"])},
    "need": {"": ([""], [""]), "pain": (["PRN pain", "as needed for pain"], ["only if needed for pain", "when needed for pain"]),
             "itch": (["PRN itch"], ["only if needed for itching"]), "nausea": (["prn nausea"], ["only if needed for nausea"])},
    "length": {"": ([""], [""]), "5d": (["x 5 days", "for 5/7", "x5d"], ["for 5 days"]), "7d": (["x 7 days"], ["for 7 days"]),
               "5w": (["for 5 weeks", "x 5/52"], ["for 5 weeks"])},
    "limit": {"": ([""], [""]), "4": (["max 4 doses in 24 hours", "max 4 doses/24 hours"], ["no more than 4 doses in 24 hours", "up to 4 doses in 24 hours"]),
              "8": (["max 8 doses in 24 hrs"], ["do not take more than 8 doses in 24 hours", "at most 8 doses in 24 hours"])},
}
# Leaving "by mouth" out is allowed, so it isn't counted as a mistake. Adding or changing a route is.
ORDER = ["count", "strength", "route", "often", "food", "need", "length"]


def note_line(rng, drug, picked):
    ways = {k: rng.choice(CHOICES[k][v][0]) for k, v in picked.items()}
    bits = [drug, ways["strength"], *(ways[k] for k in ORDER if k != "strength")]
    line = " ".join(b for b in bits if b)
    return rng.choice(["- ", "", "1. "]) + line + (", " + ways["limit"] if ways["limit"] else "") + rng.choice([".", ""])


def sentence(rng, drug, picked):
    ways = {k: rng.choice(CHOICES[k][v][1]) for k, v in picked.items()}
    start = f"Take {ways['count']} of {drug} {ways['strength']}" if ways["count"] else f"Take {drug} {ways['strength']}"
    if rng.random() < .2 and ways["length"]:
        middle = [ways[k] for k in ("length", "route", "often", "food", "need")]
    else:
        middle = [ways[k] for k in ("route", "often", "food", "need", "length")]
    text = " ".join([start, *(m for m in middle if m)])
    if ways["limit"].startswith("do not"):
        return text + ". D" + ways["limit"][1:] + "."
    return text + (", " + ways["limit"] if ways["limit"] else "") + "."


def one(seed):
    rng = random.Random(seed)
    drug, other = rng.sample(DRUGS, 2)
    picked = {k: rng.choice(list(v)) for k, v in CHOICES.items()}
    line = note_line(rng, drug, picked)
    note = f"Discharge date: 2026-12-20\nMeds:\n{line}\n"
    item = {"name": drug, "action": "take", "quote": line}
    right = sentence(rng, drug, picked)
    part = rng.choice(list(CHOICES))
    changed = {**picked, part: rng.choice([v for v in CHOICES[part] if v != picked[part]])}
    wrong = sentence(rng, drug, changed)
    if rng.random() < .1:
        part, wrong = "drug", right.replace(drug, other)
    elif rng.random() < .1:
        part, wrong = "stop", right.replace("Take ", rng.choice(["Stop taking ", "Do not take "]), 1)
    return (line, right, check_item(note, "medicines", {**item, "plain": right}),
            part, wrong, check_item(note, "medicines", {**item, "plain": wrong}))


def main(total):
    with ProcessPoolExecutor() as pool:
        rows = list(pool.map(one, range(total), chunksize=100))
    leaks = [(p, n, w) for n, _, _, p, w, found in rows if not found]
    strict = [(n, r, found) for n, r, found, *_ in rows if found]
    print(f"wrong sentences blocked: {total - len(leaks)} of {total}")
    print(f"right sentences passed:  {total - len(strict)} of {total}")
    for row in leaks[:12]:
        print("  GOT THROUGH", row)
    for row in strict[:12]:
        print("  BLOCKED BUT RIGHT", row)
    return not leaks and not strict


if __name__ == "__main__":
    raise SystemExit(0 if main(int(sys.argv[1]) if len(sys.argv) > 1 else 5000) else 1)
