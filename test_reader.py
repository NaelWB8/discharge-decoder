"""Run with: .venv/bin/python test_reader.py   (no API key needed: the AI's answers are written here)"""
from checker import check
from extract import _usable
from reader import read

NOTE = """Discharge date: 2026-12-20
Meds:
- Amoxicillin 500 mg PO TID x 5 days.
- STOP ibuprofen.
See GP in 2 weeks."""


def medicine(name, action, quote, plain):
    return {"name": name, "action": action, "quote": quote, "plain": plain}


def answer(*medicines, follow_ups=()):
    return {"model": "test", "medicines": list(medicines), "follow_ups": list(follow_ups), "warnings": []}


GOOD = medicine("Amoxicillin", "take", "Amoxicillin 500 mg PO TID x 5 days.",
                "Take amoxicillin 500 mg by mouth 3 times a day for 5 days.")
BAD = {**GOOD, "plain": "Take 1 pill of amoxicillin 500 mg by mouth 3 times a day for 5 days."}
STOP = medicine("Ibuprofen", "stop", "STOP ibuprofen.", "Stop taking ibuprofen.")
SEE = {"quote": "See GP in 2 weeks.", "plain": "See your GP in 2 weeks."}
failures = []


def expect(label, got, wanted):
    if got != wanted:
        failures.append(f"{label}: got {got}, wanted {wanted}")


def outcome(first, second):
    asked = []

    def again(text, result, model):
        asked.append(result)
        if isinstance(second, Exception):
            raise second
        return second
    result = check(NOTE, read(NOTE, ask=lambda text: first, ask_again=again))
    return (sorted(i["plain"] for items in result["accepted"].values() for i in items),
            [r["item"]["plain"] for r in result["rejected"]], result["uncovered"], len(asked))


ALL = sorted([GOOD["plain"], STOP["plain"], SEE["plain"]])
expect("nothing wrong, so the AI is asked once", outcome(answer(GOOD, STOP, follow_ups=[SEE]), None), (ALL, [], [], 0))
expect("a blocked sentence is fixed", outcome(answer(BAD, STOP, follow_ups=[SEE]), answer(GOOD)), (ALL, [], [], 1))
expect("a skipped line is filled in", outcome(answer(GOOD, follow_ups=[SEE]), answer(STOP)), (ALL, [], [], 1))
expect("a second wrong answer stays blocked", outcome(answer(BAD, STOP, follow_ups=[SEE]), answer(BAD)),
       (sorted([STOP["plain"], SEE["plain"]]), [BAD["plain"]], [], 1))
expect("a second answer can't replace one that passed",
       outcome(answer(GOOD, BAD | {"name": "Ibuprofen"}, STOP, follow_ups=[SEE]), answer(GOOD, STOP))[0], ALL)
expect("if the second try fails, the first stands", outcome(answer(BAD, STOP, follow_ups=[SEE]), RuntimeError("busy"))[1],
       [BAD["plain"]])
expect("empty fields don't crash it", outcome(answer({"name": None, "action": "take", "quote": None, "plain": None}), answer())[1], [""])

for text in ("", '{"medicines": [{"na', "[]", '{"medicines": []}', "null"):
    expect(f"unusable answer {text!r}", _usable(text), None)
expect("usable answer", bool(_usable('{"medicines": [], "follow_ups": [], "warnings": []}')), True)

print("\n".join(failures) if failures else "All reader checks passed.")
raise SystemExit(1 if failures else 0)
