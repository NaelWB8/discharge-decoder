"""Check the model's output against the note. No AI in this file.

Each item is compared with the whole note line(s) its quote comes from, so a
model that trims "only if needed" off a quote is still caught.

Limits: this compares numbers, units and a fixed list of key words. It cannot
tell whether the rest of a sentence means the same thing.
"""
import re
from datetime import date, timedelta

NUMBER_WORDS = {"one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
                "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10"}

UNITS = {"mg": "mg", "mcg": "mcg", "g": "g", "ml": "ml", "c": "celsius",
         "hour": "hour", "hours": "hour", "day": "day", "days": "day",
         "week": "week", "weeks": "week", "month": "month", "months": "month",
         "time": "time", "times": "time", "dose": "dose", "doses": "dose",
         "pill": "pill", "pills": "pill", "tablet": "pill", "tablets": "pill"}

# Order matters: longer phrases first.
REWRITES = [
    (r"\b(\d+)/7\b", r"in \1 days"),
    (r"\b(\d+)/52\b", r"in \1 weeks"),
    (r"\bq(\d+)h\b", r"every \1 hours"),
    (r"\btid\b|\bthree times (a|per) day\b|\bthree times daily\b", "3 times a day"),
    (r"\bbid\b|\btwice (a day|per day|daily)\b", "2 times a day"),
    (r"\bqid\b", "4 times a day"),
    (r"\bonce (a day|per day|daily)\b|\bevery day\b", "daily"),
    (r"\bprn\b", "if needed"),
    (r"°\s*c\b|\bdegrees?( celsius| c)?\b", " c"),
]

# If the note line says it, the plain sentence must say it, and the reverse.
MEANINGS = {
    "only if needed": r"\b(if|as|when) (needed|required)\b",
    "a maximum": r"\b(max|maximum|no more than|not more than|at most|up to)\b",
    "stop": r"\b(stop|stopping|discontinue|cease|do not take(?! more)|don't take(?! more))\b",
    "before": r"\bbefore\b",
    "after": r"\bafter\b",
    "with food": r"\bwith (food|meals?)\b",
    "morning": r"\bmorning\b",
    "night": r"\b(night|bedtime)\b",
    "above": r"\b(above|over|higher than|more than(?! \d+ (dose|time|pill|tablet)))\b",
    "below": r"\b(below|under|lower than|less than)\b",
    "daily": r"\b(daily|a day|per day)\b",
}


# "1 amlodipine 5 mg tablet" means "1 pill of amlodipine 5 mg".
COUNTED_PILL = re.compile(
    r"\b(\d+) ([a-z]+) (\d+(?:\.\d+)? ?(?:mg|mcg|g)) (?:tablet|pill)s?\b")


def _count_first(match):
    count, name, strength = match.groups()
    if name in UNITS:
        return match.group(0)
    return f"{count} pill of {name} {strength}"


def normalise(text):
    text = text.lower()
    for pattern, replacement in REWRITES:
        text = re.sub(pattern, replacement, text)
    for word, digit in NUMBER_WORDS.items():
        text = re.sub(rf"\b{word}\b", digit, text)
    return COUNTED_PILL.sub(_count_first, text)


def quantities(text):
    """{('5','mg'), ('2','week'), ...}. A number with no known unit gets ''."""
    text = re.sub(r"\b\d{4}-\d{2}-\d{2}\b", " ", normalise(text))
    found = set()
    for number, word in re.findall(r"(\d+(?:\.\d+)?)\s*([a-z]*)", text):
        found.add((number, UNITS.get(word, "")))
    return found


def meanings(text):
    text = normalise(text)
    return {name for name, pattern in MEANINGS.items() if re.search(pattern, text)}


def squash(text):
    return " ".join(text.split())


def source_lines(note, quote):
    """The full note line(s) containing the quote, or None if it is not there."""
    quote = squash(quote)
    if not quote:
        return None
    lines = [squash(line) for line in note.splitlines()]
    for start in range(len(lines)):
        for end in range(start + 1, len(lines) + 1):
            block = " ".join(lines[start:end])
            if quote in block:
                if quote in " ".join(lines[start + 1:end]):
                    break
                return block
    return None


def check_item(note, kind, item):
    """Return a list of problems. An empty list means the item passed."""
    source = source_lines(note, item.get("quote", ""))
    if source is None:
        return ["The quote is not in the note."]

    plain = item.get("plain", "")
    problems = []

    missing = quantities(source) - quantities(plain)
    added = quantities(plain) - quantities(source)
    if added:
        problems.append("Numbers not in the note: " + _show(added))
    if missing:
        problems.append("Numbers left out: " + _show(missing))

    in_source, in_plain = meanings(source), meanings(plain)
    for name in sorted(in_source - in_plain):
        problems.append(f"Left out '{name}'.")
    for name in sorted(in_plain - in_source):
        problems.append(f"Added '{name}'.")

    if kind == "medicines":
        name = item.get("name", "").lower()
        if not name or name not in item["quote"].lower():
            problems.append("The medicine name is not in the quote.")
        if name not in plain.lower():
            problems.append("The plain sentence does not name the medicine.")
        expected = "stop" if "stop" in in_source else "take"
        if item.get("action") != expected:
            problems.append(f"The note says {expected}, not {item.get('action')}.")
    return problems


def _show(pairs):
    return ", ".join(sorted(f"{n} {u}".strip() for n, u in pairs))


def discharge_date(note):
    match = re.search(r"Discharge date:\s*(\d{4}-\d{2}-\d{2})", note)
    return date.fromisoformat(match.group(1)) if match else None


def follow_up_date(note, quote):
    """Code, not the model, works out the date."""
    start = discharge_date(note)
    source = source_lines(note, quote)
    if not start or not source:
        return None
    found = re.findall(r"\bin (\d+) (day|week)s?\b", normalise(source))
    if len(found) != 1:  # none, or two different times on one line
        return None
    number, unit = found[0]
    days = int(number) * (7 if unit == "week" else 1)
    return start + timedelta(days=days)


HEADERS = ("discharge summary", "patient:", "discharge date:", "dx:",
           "reason for stay:", "meds:", "medicines:")


def uncovered_lines(note, accepted):
    """Note lines that no accepted item explains. Shown so omissions are visible."""
    covered = [squash(i["quote"]) for items in accepted.values() for i in items]
    left = []
    for line in note.splitlines():
        text = squash(line).lstrip("- ")
        if not text or text.lower() in HEADERS:
            continue
        if any(q in text or text in q for q in covered):
            continue
        if text.lower().startswith(HEADERS[:-2]):
            continue
        left.append(text)
    return left


def check(note, extracted):
    accepted = {"medicines": [], "follow_ups": [], "warnings": []}
    rejected = []
    for kind in accepted:
        for item in extracted.get(kind, []):
            problems = check_item(note, kind, item)
            if problems:
                rejected.append({"kind": kind, "item": item, "problems": problems})
                continue
            if kind == "follow_ups":
                when = follow_up_date(note, item["quote"])
                item = {**item, "date": when.isoformat() if when else None}
            accepted[kind].append(item)
    return {"accepted": accepted, "rejected": rejected,
            "uncovered": uncovered_lines(note, accepted)}
