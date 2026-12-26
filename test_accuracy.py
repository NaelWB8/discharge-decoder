"""Run with: .venv/bin/python test_accuracy.py [-v]   (no API key needed)

Measures checker.py on invented note lines: wrong sentences it must block, and right ones it
should pass. This is not the accuracy of the whole app, which also depends on the AI.
"""
import json
import sys
from pathlib import Path

from checker import check_item

HERE = Path(__file__).parent
CASES = {**json.loads((HERE / "accuracy_cases.json").read_text(encoding="utf-8")), **json.loads((HERE / "accuracy_cases_more.json").read_text(encoding="utf-8"))}
HEAD = "DISCHARGE SUMMARY (SYNTHETIC)\nDischarge date: 2026-12-20\n"


def run(case):
    return check_item(HEAD + case["note"], case["kind"], case)


def score(cases, show=False):
    """((wrong blocked, all wrong), (right passed, all right), what went wrong)"""
    done = [(c, run(c)) for c in cases]
    wrong = [(c, p) for c, p in done if not c["should_pass"]]
    right = [(c, p) for c, p in done if c["should_pass"]]
    leaks = [f"GOT THROUGH: {c['note']!r} -> {c['plain']!r}" for c, p in wrong if not p]
    strict = [f"BLOCKED BUT RIGHT: {c['note']!r} -> {c['plain']!r} {p}" for c, p in right if p]
    return (len(wrong) - len(leaks), len(wrong)), (len(right) - len(strict), len(right)), leaks, strict


# The page and README give this as an example of what the checker can't see. Keep it true.
KNOWN_MISS = {"kind": "warnings", "note": "Return to ED if swelling spreads from foot to knee.",
              "quote": "Return to ED if swelling spreads from foot to knee.",
              "plain": "Return to the emergency department if swelling spreads from your knee to your foot."}

if __name__ == "__main__":
    failed = bool(run(KNOWN_MISS))
    if failed:
        print("The checker now catches the example of a miss. Update the page and README.")
    for group in [g for g in CASES if g != "about"]:
        blocked, passed, leaks, strict = score(CASES[group])
        print(f"{group}: wrong blocked {blocked[0]} of {blocked[1]}, right passed {passed[0]} of {passed[1]}")
        failed = failed or leaks or strict
        if "-v" in sys.argv:
            print("\n".join("  " + x for x in leaks + strict))
    raise SystemExit(1 if failed else 0)
