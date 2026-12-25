"""Sort checked items into: now, on a date, get help if, missing. No AI in this file.

It adds no advice of its own. Sentences come from checked items, or from the note
itself when the plain version was blocked. Dates come from follow_up_date().
"""
import re

from checker import follow_up_date, normalise, source_lines

TIMING = re.compile(
    r"\d|\b(today|tomorrow|tonight|next|soon|daily|weekly|monthly|days?|weeks?|months?|years?|"
    r"mon|tues?|wed|thurs?|fri|sat|sun|(mon|tues|wednes|thurs|fri|satur|sun)day|"
    r"jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec|january|february|march|april|"
    r"august|september|october|november|december)\b")
REASON = re.compile(r"\b(for|to|re|regarding|about|because)\b")


def timing(note, quote):
    """'date': code worked one out. 'unclear': there is a time it can't work out.
    'none': the note gives no time at all. None: the quote is not in the note."""
    source = source_lines(note, quote)
    if source is None:
        return None
    if follow_up_date(note, quote):
        return "date"
    return "unclear" if TIMING.search(normalise(source)) else "none"


def _step(note, item, blocked):
    if not blocked:
        return {"text": item["plain"], "blocked": False}
    source = source_lines(note, item.get("quote", ""))
    return {"text": re.sub(r"^- ", "", source) if source else None, "blocked": True}


def build(note, result):
    """result is the output of checker.check()."""
    def items(kind):
        passed = [(i, False) for i in result["accepted"][kind]]
        return passed + [(r["item"], True) for r in result["rejected"] if r["kind"] == kind]

    # Things to stop come first.
    medicines = sorted(items("medicines"), key=lambda pair: pair[0].get("action") != "stop")
    now = [_step(note, i, blocked) for i, blocked in medicines]

    dated, missing = [], []
    follow_ups = items("follow_ups")
    for item, blocked in follow_ups:
        quote = item.get("quote", "")
        when, kind = follow_up_date(note, quote), timing(note, quote)
        dated.append({**_step(note, item, blocked),
                      "date": when.isoformat() if when else None, "timing": kind})
        if kind == "none":
            missing.append({"code": "follow_up_date",
                            "text": "No follow-up date given. Ask your clinic."})
        if kind and not REASON.search(normalise(source_lines(note, quote))):
            missing.append({"code": "follow_up_reason",
                            "text": "No reason given for the follow-up. Ask your clinic."})
    dated.sort(key=lambda step: step["date"] or "9999")

    warnings = items("warnings")
    if not medicines:
        missing.append({"code": "medicines", "text": "No medicines found. Check the original note."})
    if not follow_ups:
        missing.append({"code": "follow_up", "text": "No follow-up found. Check the original note."})
    if not warnings:
        missing.append({"code": "warnings", "text": "No warning signs found. Check the original note."})

    return {"now": now, "dated": dated,
            "help": [_step(note, i, blocked) for i, blocked in warnings],
            "missing": missing}
