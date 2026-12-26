"""Run with: .venv/bin/python test_challenge.py   (no API key needed)"""
from itertools import product

from challenge import LINE, NOTE, SLOTS, attempt, parse

failures = []


def expect(label, got, wanted):
    if got != wanted:
        failures.append(f"{label}: got {got}, wanted {wanted}")


expect("the line is in the note", LINE in NOTE["text"], True)

picks = [list(p) for p in product(*(range(len(options)) for _, options in SLOTS))]
results = [attempt(p) for p in picks]
expect("the note's own choices pass", attempt([0, 0, 0, 0])["problems"], [])
expect("the note's own choices don't differ", attempt([0, 0, 0, 0])["differences"], [])

# The page says exactly one wrong sentence gets through. Keep that true.
expect("wrong sentences that get through",
       [r["pick"] for r in results if r["differences"] and not r["problems"]], [[0, 0, 1, 0]])

expect("a good pick", parse("0,1,2,0"), [0, 1, 2, 0])
for bad in ("", "0", "0,0,0", "0,0,0,0,0", "0,0,0,3", "-1,0,0,0", "a,0,0,0", "0, 0,0,0", "٠,0,0,0", "Take 5 mg"):
    expect(f"refused: {bad!r}", parse(bad), None)

if failures:
    print("\n".join(failures))
    raise SystemExit(1)
print(f"All {len(picks)} sentences behave as the page says.")
