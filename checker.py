"""Check the model's output against the note. No AI in this file.

One rule: anything code can't account for blocks the sentence, and the page then shows the note's
own words. Each sentence is compared with the whole instruction its quote comes from, so a model
that trims "only if needed" off a quote is still caught.

What is compared: numbers with their units and what they are for ("every 6 hours", "for 5 days"),
dates, key words, how it is taken, take or stop, which dose goes with which time, "not", and every
other word that isn't plain filler. words.py holds the shorthand and the words that count as the same.

Limits: it matches words, it doesn't understand them. The same words in another order can mean
something else, and shorthand it doesn't know is blocked, not explained.
"""
import re
from collections import Counter
from datetime import timedelta
from typing import NamedTuple

from words import (SAME, ADDABLE, AMOUNTS, COMMON, FILLER_STEMS, FORMS, MONTHS, STRENGTH, UNITS, common_form,
                   discharge_day, stem, tidy)

# If the note says it, the plain sentence must say it, and the reverse.
MEANINGS = {
    "only if needed": r"\bif needed\b", "a maximum": r"\bmax\b", "at least": r"\bat least\b",
    "stop": r"\bstop\b", "for now": r"\bonhold\b", "before": r"\bbefore\b", "after": r"\bafter\b",
    "with food": r"(?<!not )\bwith food\b", "morning": r"\bmorning\b", "afternoon": r"\bafternoon\b",
    "evening": r"\bevening\b", "night": r"\bnight\b", "above": r"\babove\b", "below": r"\bbelow\b",
    "daily": r"\bdaily\b", "weekly": r"\bweekly\b", "monthly": r"\bmonthly\b",
}
MEANING_WORDS = set("if needed max at least stop onhold before after food morning afternoon evening "
                    "night above below daily weekly monthly by mouth neverstop not".split())

# Ways of taking a medicine. The first word is how common_form() writes it.
ROUTES = {"by mouth": r"\bby mouth\b", "under the tongue": r"\bundertongue\b",
          "under the skin": r"\bunderskin\b", "into a muscle": r"\bintomuscle\b",
          "into a vein": r"\bintovein\b", "into the rectum": r"\bintorectum\b",
          "into the vagina": r"\bintovagina\b", "inhaled": r"\binhale\b|\binhaler\b|\bpuffs?\b",
          "nebuliser": r"\bnebuliser\b"}
NEEDLES = {"under the skin", "into a muscle", "into a vein"}
ROUTE_WORDS = {"undertongue", "underskin", "intomuscle", "intovein", "intorectum", "intovagina",
               "inhale", "nebuliser", "inject"}

# What to call a common_form() word when telling a person about it.
SPOKEN = {"breathless": "shortness of breath", "emergency": "emergency department", "gp": "GP",
          "bloodpressure": "blood pressure", "heartrate": "heart rate", "bloodtest": "blood test",
          "highbloodpressure": "high blood pressure", "urineblood": "blood in urine",
          "chestxray": "chest x-ray", "heartfailure": "heart failure", "nsaid": "NSAID",
          "carryon": "continue", "odunclear": "OD"}

DAY_TIMES = "morning|afternoon|evening|night|noon|breakfast|lunch|dinner|supper"
DAYS = "monday|tuesday|wednesday|thursday|friday|saturday|sunday"
TOKEN = re.compile(r"date:\S+|clock:\S+|ratio:\S+|\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?|%|[a-z][a-z'-]*|[.;,:()]")
RELATIONS = {"every": "every", "for": "for", "in": "in", "within": "within", "max": "max",
             "above": "above", "below": "below", "least": "at least", "before": "before",
             "after": "after", "until": "until", "to": "to", "from": "from", "by": "by", "per": "per"}
SKIP = {"about", "around", "approximately", "roughly", "the", "next", "any", "each", "a", "an", "of", "another", "your"}
MUST_AGREE = {"every", "max", "above", "below", "at least", "before", "after", "until", "within", "by", "per"}
TIMES = {"day", "week", "month"}
# Words that only make sense with the word after them: "severe headache", "left eye".
DESCRIBING = {"severe", "mild", "moderate", "sudden", "persistent", "left", "right", "high", "low", "heavy", "light"}
JOINING = {"instead", "before", "after"}  # what comes next matters: "instead of naproxen"


class Quantity(NamedTuple):
    number: str
    unit: str
    relation: str


class Meaning(NamedTuple):
    """Everything code found in one piece of text."""
    text: str
    quantities: list
    dates: set
    names: set        # MEANINGS found
    routes: set
    words: dict       # stem -> the word as it was written
    negated: set      # the stems right after a "not"
    anchors: list     # doses, times and lengths, in order
    linked: dict      # "severe" -> what is severe, "2 week" -> what happens then


def _plain_number(text):
    return "-".join(re.sub(r"\.0*$", "", re.sub(r"(\.\d*?)0+$", r"\1", n)) for n in text.split("-"))


# "1 amlodipine 5 mg tablet" means "1 pill of amlodipine 5 mg".
COUNTED_PILL = re.compile(r"\b(\d+(?:\.\d+)?) ((?:[a-z]+[- ]){1,2})(\d+(?:\.\d+)? ?(?:mg|mcg|g) )?(?:tablet|pill)s?\b")


def _count_first(match):
    count, name, strength = match.groups()
    if any(w in UNITS or w in COMMON for w in re.split("[- ]", name.strip())):
        return match[0]
    return f"{count} pill of {name}{strength or ''}"


def normalise(text):
    return COUNTED_PILL.sub(_count_first, common_form(text))


def _as_written(word, original):
    """The word a person would find in the text: "SOB" or "stomach", not the common form of it."""
    for pattern, new in SAME:
        found = new == word and re.search(pattern, original, re.I)
        if found:
            return found[0]
    found = re.search(rf"\b{re.escape(word)}\b", original, re.I)
    return found[0] if found else SPOKEN.get(word, word)


def read(text, eye=False):
    original = tidy(text)
    text = COUNTED_PILL.sub(_count_first, common_form(text, eye))
    tokens = TOKEN.findall(text)
    quantities, dates, words, negated, anchors = [], set(), {}, set(), []
    used = set()
    for n, token in enumerate(tokens):
        if token.startswith("date:"):
            dates.add(token[5:])
            anchors.append(token)
        elif token.startswith(("clock:", "ratio:")):
            quantities.append(Quantity(token.split(":", 1)[1], "", ""))
            anchors.append(token)
        elif token[0].isdigit():
            unit = UNITS.get(tokens[n + 1], "") if n + 1 < len(tokens) else ""
            if unit:
                used.add(n + 1)
            back = n - 1
            while back >= 0 and tokens[back] in SKIP:
                back -= 1
            relation = RELATIONS.get(tokens[back], "") if back >= 0 else ""
            # "4 doses in 24 hours", "within 24 hours" and "every 24 hours" are the same limit.
            if (relation in ("in", "within", "every", "per") and unit in ("hour", "day") and quantities
                    and quantities[-1].relation == "max"):
                relation = "window"
            quantities.append(Quantity(_plain_number(token), unit, relation))
            if unit in AMOUNTS or relation in ("for", "every") or unit == "time":
                anchors.append(quantities[-1])
        elif re.fullmatch(f"{DAY_TIMES}|{DAYS}|weekly|monthly", token):
            anchors.append(token)

    for n, token in enumerate(tokens):
        if n in used or not token[0].isalpha() or ":" in token:
            continue
        for part in token.split("-"):
            if UNITS.get(part) in FORMS:
                part = UNITS[part]
            if part and part not in MEANING_WORDS and part not in ROUTE_WORDS and stem(part) not in FILLER_STEMS:
                words.setdefault(stem(part), _as_written(part, original))
        if token == "not":
            after = [t for t in tokens[n + 1:n + 7]]
            target = next((t for t in after if t[0].isalnum() and (t in MEANING_WORDS - {"by", "at", "if"}
                                                                   or stem(t) not in FILLER_STEMS)), "")
            negated.add(stem(target))
    linked = _links(tokens)
    if "stop" in negated:
        negated.discard("stop")
    return Meaning(text, quantities, dates, {k for k, p in MEANINGS.items() if re.search(p, text)},
                   {k for k, p in ROUTES.items() if re.search(p, text)}, words, negated, anchors, linked)


def _links(tokens):
    def content(t):
        return t[0].isalpha() and ":" not in t and t not in DESCRIBING and t not in UNITS \
            and t not in MEANING_WORDS and stem(t) not in FILLER_STEMS
    links = {}
    for n, token in enumerate(tokens):
        ends = [i for i, t in enumerate(tokens) if t in ".;"]
        start = max((i for i in ends if i < n), default=-1)
        stop = min((i for i in ends if i > n), default=len(tokens))
        after = next((t for t in tokens[n + 1:stop] if content(t)), None)
        if token in DESCRIBING:
            beside = next((t for t in tokens[n + 1:stop] if t not in DESCRIBING), "")
            if after and beside == after:
                links.setdefault(token, set()).add(stem(after))
        elif token in JOINING:
            beside = next((t for t in tokens[n + 1:stop] if stem(t) not in FILLER_STEMS), "")
            if beside and content(beside):
                links.setdefault(token, set()).add(stem(beside))
        elif token[0].isdigit() and n + 1 < len(tokens) and UNITS.get(tokens[n + 1]) in TIMES:
            before = next((t for t in reversed(tokens[start + 1:n]) if content(t)), None)
            links.setdefault(f"{token} {UNITS[tokens[n + 1]]}", set()).add(stem(before or after or ""))
    return links


# ---- the note: lines, headings and separate instructions -----------------------------------

HEADING_WORDS = set("""
meds med medicines medicine medications medication drugs drug tto ttos discharge discharged current new regular changed changes
stopped stop stopping held hold withheld paused continue continued continuing start started previous old home on at admission
to the your list allergies allergy allergic allergen follow up f/u followup followups follow-up follow-ups appointments
appointment review warnings warning signs red flags when seek help return precautions safety net advice instructions
instruction plan and or for with not do take avoid discontinue discontinued before prior pre-admission in hospital given
inpatient unchanged short term long as needed prn dx diagnosis diagnoses reason stay
""".split())
HEADING = re.compile(r"^((?:[A-Za-z/-]+ ?){1,6}):\s*")
BULLET = re.compile(r"^(?:[-*>]\s*|\(?\d{1,2}[.)]\s+|\(?[a-z][.)]\s+(?=\S))", re.I)
ADMIN = re.compile(r"^(?:discharge summary|patient|name|dob|date of birth|age|sex|gender|address|nhs|mrn|hospital|ward"
                   r"|consultant|admi(?:ssion|tted)|discharge date|date of|discharged|dx|diagnos[ie]s|reason for"
                   r"|allerg|history|pmh|past medical|author|completed by|signed)\b", re.I)
ALLERGY = re.compile(r"\ballerg", re.I)
PAST = re.compile(r"\b(?:previous|old|(?:on|before|prior to) admission|pre-?admission|in hospital|inpatient|given)\b", re.I)
OTHER_KIND = re.compile(
    r"^(?:return|rted|go to|come back|call|contact|phone|ring|seek|attend|see|f ?/ ?u|follow|review|appointment|appt|opd"
    r"|refer|referral|book|if|repeat|get help|urgent)\b", re.I)
VERB = r"(?:stop|start|continue|take|hold|withhold|commence|increase|decrease|reduce|discontinue|avoid|restart|give|use)"
SCHEDULE = re.compile(rf"\b(?:daily|weekly|monthly|times|every|if needed|before|after|with food|immediately|{DAY_TIMES}|{DAYS})\b")
SHARED = re.compile(r"\b(?:both|each|all|these|respectively|together|either)\b", re.I)


class Line(NamedTuple):
    text: str        # as in the note, with single spaces
    heading: str     # the heading it sits under, or ""
    parts: list      # the separate instructions in it


def _heading(text):
    match = HEADING.match(text)
    if match and all(w.lower() in HEADING_WORDS for w in match[1].split()):
        return match[1].strip(), text[match.end():]
    if text.endswith(":") and len(text.split()) <= 8 and not re.search(r"\d", text):
        return text[:-1], ""
    return "", text


def _starts_medicine(text, names):
    """Whether a new medicine begins here: a name code doesn't know as an ordinary word, then a strength."""
    low = tidy(text).lower()
    if any(re.match(rf"(?:{VERB} )?{re.escape(n)}\b", low) for n in names):
        return True
    match = re.match(rf"(?:{VERB}:? )?((?:[a-z][a-z-]+ ){{1,3}})(\d+(?:[.,]\d+)?) ?([a-z%]+)", low)
    if match and UNITS.get(match[3]) in STRENGTH and match[1].split()[0] not in COMMON:
        return True
    match = re.match(rf"{VERB}:? ([a-z][a-z-]+)", low)
    return bool(match) and match[1] not in COMMON and len(match[1]) > 3


def _split(text, names):
    """Cut one line into separate instructions. When it isn't clear where one ends, it stays whole."""
    pieces = re.split(r"(?<=[.;])\s+(?=[A-Z0-9*-])", text)
    parts = []
    for piece in pieces:
        previous = parts[-1] if parts else ""
        if parts and re.search(r"(?:\b(?:dr|mr|mrs|ms|prof|approx|max|min|no|tabs?|caps?|st)|\b[a-z])\.$", previous, re.I):
            parts[-1] += " " + piece
        elif parts and not (_starts_medicine(piece, names) or OTHER_KIND.match(piece)):
            parts[-1] += " " + piece
        else:
            parts.append(piece)

    out = []
    for part in parts:
        if SHARED.search(part):
            out.append(part)
            continue
        cuts = [m.end() for m in re.finditer(r"[,;]\s+(?:and\s+)?|\s(?:and|\+|&)\s+", part)
                if _starts_medicine(part[m.end():], names)]
        bits = [part[a:b] for a, b in zip([0] + cuts, cuts + [None])]
        # "Aspirin 75 mg and ramipril 5 mg daily": "daily" may be for both, so don't guess.
        merged = []
        for bit in bits:
            form = common_form(bit)
            loose = merged and not SCHEDULE.search(common_form(merged[-1])) \
                and not re.search(r"\b(?:stop|onhold)\b", common_form(merged[-1]))
            if loose and SCHEDULE.search(form):
                merged[-1] += bit
            else:
                merged.append(bit)
        out += merged
    return [p.strip() for p in out if p.strip()]


def note_lines(note, names=()):
    names = [n.lower() for n in names if n]
    lines, heading, bullets, raw_before = [], "", False, ""
    for raw in note.splitlines():
        text = " ".join(raw.split())
        if not text:
            raw_before = ""
            continue
        # A line that carries on from the one above: indented or in lower case, with no bullet of its own.
        if (lines and raw_before and lines[-1].text and not BULLET.match(text) and not _heading(text)[0]
                and not re.search(r"[.:;]$", raw_before.strip())
                and (text[0].islower() or len(raw) - len(raw.lstrip()) > len(raw_before) - len(raw_before.lstrip()))):
            joined = f"{lines[-1].text} {text}"
            lines[-1] = Line(joined, lines[-1].heading, _split(_body(joined), names))
            raw_before = raw
            continue
        raw_before = raw
        found, rest = _heading(BULLET.sub("", text))
        if found and not rest:
            heading, bullets = found, False
            lines.append(Line(text, found, []))
            continue
        bullet = bool(BULLET.match(text))
        if heading and bullets and not bullet:
            heading = ""  # the list under the heading has ended
        bullets = bullets or bullet
        lines.append(Line(text, found or heading, _split(rest, names)))
    return lines


def _body(text):
    return _heading(BULLET.sub("", text))[1]


# ---- finding the quote ----------------------------------------------------------------------

def _loose(text):
    return tidy(text).lower()


def _clean_quote(quote):
    return re.sub(r"[.;,\s]+$", "", BULLET.sub("", _loose(quote)))


def _touched(lines, quote):
    """[(line, the parts of it that the quote covers)], or [] if the quote isn't in the note."""
    quote = _clean_quote(quote)
    if len(quote) < 2:
        return []
    found = []
    for start in range(len(lines)):
        for end in range(start + 1, min(start + 4, len(lines)) + 1):
            block = [_loose(line.text) for line in lines[start:end]]
            whole = " ".join(block)
            at = whole.find(quote)
            if at < 0:
                continue
            if at > len(block[0]):
                break  # it is all in later lines, which get their own turn
            stop, offset, hits = at + len(quote), 0, []
            for line, text in zip(lines[start:end], block):
                cursor, parts = 0, []
                for part in line.parts:
                    low = _loose(part)
                    where = text.find(low, cursor)
                    cursor = where + len(low)
                    if offset + where < stop and offset + cursor > at:
                        parts.append(part)
                if parts:
                    hits.append((line, parts))
                offset += len(text) + 1
            if hits:
                found.append(hits)
            break
    return found


def source_lines(note, quote):
    """The full note line(s) containing the quote, or None if it is not there."""
    found = _touched(note_lines(note), quote or "")
    return " ".join(line.text for line, _ in found[0]) if found else None


# ---- comparing ------------------------------------------------------------------------------

def _status(meaning):
    """take, stop or hold, from the words of one instruction."""
    text = re.sub(r"\b(?:then|and) stop\b|\bstop (?:after|if|when|once|on)\b", " ", meaning.text)
    if re.search(r"\bonhold\b", text):
        return "hold"
    return "stop" if re.search(r"\bstop\b", text) else "take"


def _heading_status(heading):
    text = common_form(heading)
    if ALLERGY.search(heading):
        return "allergy"
    if re.search(r"\bonhold\b", text):
        return "hold"
    if re.search(r"\bstop\b|\bnot\b", text):
        return "stop"
    return "past" if PAST.search(heading) else "take"


def _show(quantities):
    return ", ".join(sorted({f"{n} {u}".strip() for n, u in quantities}))


def _say_date(day):
    if not re.match(r"[\d-]{4}-\d{2}-\d{2}$", day):
        return day
    year, month, number = day.rsplit("-", 2)
    return f"{int(number)} {MONTHS[int(month) - 1].capitalize()}" + (f" {year}" if year.isdigit() else "")


def _pairs(anchors):
    """Group each dose with the times that go with it: {500 mg, morning}, {1000 mg, night}."""
    def is_dose(a):
        return isinstance(a, Quantity) and a.unit in AMOUNTS
    if not any(map(is_dose, anchors)):
        return [anchors]
    groups, dose_last = [[]], not is_dose(anchors[0])
    for a in anchors:
        if is_dose(a) and not dose_last and groups[-1] and any(not is_dose(x) for x in groups[-1]):
            groups.append([])
        groups[-1].append(a)
        if is_dose(a) and dose_last:
            groups.append([])
    return [sorted(map(str, g)) for g in groups if g]


def compare(source, plain, name="", allow_names=()):
    """Every difference between two Meanings, as sentences or in the fixed forms evidence.ts reads."""
    problems = []
    have, said = ([(q.number, q.unit) for q in m.quantities] for m in (source, plain))
    added, missing = set(said) - set(have), set(have) - set(said)
    if added:
        problems.append("Numbers not in the note: " + _show(added))
    if missing:
        problems.append("Numbers left out: " + _show(missing))
    if plain.dates - source.dates:
        problems.append("Dates not in the note: " + ", ".join(sorted(map(_say_date, plain.dates - source.dates))))
    if source.dates - plain.dates:
        problems.append("Dates left out: " + ", ".join(sorted(map(_say_date, source.dates - plain.dates))))

    # The same number, used for something else: "every 6 hours" is not "for 6 hours".
    for key in set(have) & set(said):
        ours, theirs = ({q.relation for q in m.quantities if (q.number, q.unit) == key} for m in (source, plain))
        loose = {"", "in", "for", "to", "from", "window"}
        if ours == theirs or (ours <= loose and theirs <= loose and ("" in ours or "" in theirs)):
            continue
        if (ours ^ theirs) & MUST_AGREE or not ours & theirs:
            problems.append(f"\"{' '.join(key).strip()}\" is used differently from the note.")

    # Several doses in one instruction: each must stay with its own time, and none may vanish.
    doses = {(q.number, q.unit) for q in source.quantities if q.unit in STRENGTH}
    forms = {(q.number, q.unit) for q in source.quantities if q.unit in FORMS and q.relation != "max"}
    if (len(doses) > 1 or len(forms) > 1) and not (added or missing):
        ours, theirs = _pairs(source.anchors), _pairs(plain.anchors)
        in_order = any(isinstance(a, Quantity) and a.relation in ("for", "from", "to") for a in source.anchors)
        if Counter(have) != Counter(said) or (ours != theirs if in_order else sorted(ours) != sorted(theirs)):
            problems.append("The doses and times don't go together the way they do in the note.")

    # Two times in one instruction must stay with their own events, and "severe" with its own symptom.
    several = len([k for k in source.linked if k[0].isdigit()]) > 1 and not doses
    for key in source.linked.keys() & plain.linked.keys():
        if source.linked[key] != plain.linked[key] and (several or not key[0].isdigit()):
            problems.append(f"\"{key}\" goes with something else in the note.")

    for label in sorted(source.names - plain.names):
        problems.append(f"Left out '{label}'.")
    for label in sorted(plain.names - source.names):
        problems.append(f"Added '{label}'.")

    never_ours, never_theirs = (re.search(r"\bneverstop\b", m.text) for m in (source, plain))
    if never_ours and not (never_theirs or "carryon" in plain.text):
        problems.append("Left out 'do not stop'.")
    if never_theirs and not (never_ours or "carryon" in source.text):
        problems.append("Added 'do not stop'.")

    # How it is taken. "By mouth" goes without saying for a pill, and may be left unsaid.
    ours, theirs = set(source.routes), set(plain.routes)
    needle = "inject" in plain.text or any(q.unit == "injection" for q in plain.quantities)
    if needle and not (ours & NEEDLES or "inject" in source.text):
        problems.append("Added 'injection'.")
    pills = re.search(r"\b(?:tab(?:let)?s?|pills?|cap(?:sule)?s?)\b", source.text)
    if theirs == {"by mouth"} and not ours and pills:
        theirs = set()
    if ours == {"by mouth"} and not theirs and not needle:
        ours = set()
    problems += [f"Left out '{r}'." for r in sorted(ours - theirs)]
    problems += [f"Added '{r}'." for r in sorted(theirs - ours)]

    # Every other word. The medicine's name is checked on its own.
    skip = {stem(w) for n in (name, *allow_names) for w in re.findall(r"[a-z]+", n.lower())}

    def only_in(one, other):
        there = set(other.words) | {stem(q.unit) for q in other.quantities if q.unit} | skip
        return {k: v for k, v in one.words.items() if k not in there}
    lost, extra = only_in(source, plain), only_in(plain, source)
    lost.pop(stem("capsule"), None)  # "20 mg capsules" -> "20 mg" loses nothing
    if "gp" in lost and "doctor" in extra:
        del lost["gp"], extra["doctor"]
    extra = {k: v for k, v in extra.items() if k not in ADDABLE and not (k == "doctor" and "gp" in source.words)}
    for words in (lost, extra):
        words.pop("carryon", None)
    if extra:
        problems.append("Words not in the note: " + ", ".join(sorted(extra.values())))
    if lost:
        problems.append("Words left out: " + ", ".join(sorted(lost.values())))
    if source.negated != plain.negated:
        if not plain.negated:
            problems.append("Left out 'not'.")
        elif not source.negated:
            problems.append("Added 'not'.")
        elif not (lost or extra):
            problems.append("\"Not\" is about something else in the note.")
    return problems


def _name_problems(name, part, plain):
    """The name must be on both sides. A second name in brackets, as in "Paracetamol (Calpol)", will do."""
    if not name or not re.search(rf"\b{re.escape(name)}", part.lower()):
        return ["The medicine name is not in the quote."], ()
    names = {name}
    for a, b in re.findall(r"([a-z][a-z-]+) \(([a-z][a-z -]+)\)", part.lower()):
        if name in (a, b) or name.split()[-1] == a:
            names |= {a, b}
    if not any(re.search(rf"\b{re.escape(n)}\b", plain.lower()) for n in names):
        return ["The plain sentence does not name the medicine."], names
    return [], names


def _short_name(name):
    """ "Amlodipine 5 mg tablet" -> "amlodipine" """
    name = re.split(r"\d", tidy(name).lower())[0]
    return re.sub(r"\b(?:tablets?|tabs?|capsules?|caps?)\b|[(),:]", " ", name).strip()


def _and_or(kind, source, plain):
    """ "With food or milk" is not "with food and milk", and "breakfast and dinner" is not "breakfast or dinner".

    Both texts are in common form, so "1 or 2 tablets" is already "1-2" and "&" is already "and".
    """
    ours, theirs = ({w for w in ("and", "or") if re.search(rf"\b{w}\b", text)} for text in (source, plain))
    if "or" in ours and theirs == {"and"}:
        return ["The note says \"or\", not \"and\"."]
    # A list of warning signs may join them with "or": any one of them is a reason to get help.
    if kind != "warnings" and ours == {"and"} and "or" in theirs:
        return ["The note says \"and\", not \"or\"."]
    return []


def _against(kind, item, line, part, plain_text):
    """Problems when the sentence is compared with this one instruction."""
    eye = bool(re.search(r"\b(?:eyes?|drops?|gtts?)\b", part, re.I))
    source, plain = read(part, eye), read(plain_text, eye)
    problems, names, heading = [], (), _heading_status(line.heading)
    if kind == "medicines":
        names_ok, names = _name_problems(_short_name(item["name"]), part, plain_text)
        problems += names_ok
        status = _status(source)
        if heading in ("allergy", "past"):
            problems.append(f"The note lists this under \"{line.heading}\".")
        elif heading in ("stop", "hold") and status == "take":
            status = heading
            label = {"stop": "stop", "hold": "for now"}[heading]
            source = source._replace(names=source.names | {label},
                                     text=source.text + {"stop": " stop", "hold": " onhold"}[heading])
        # "Hold" is a stop that isn't for good, so "stop ... until" and "stop ... for now" both say it.
        said = _status(plain)
        if status == "hold" and (said == "hold" or said == "stop" and re.search(r"\buntil\b", plain.text)):
            plain = plain._replace(names=plain.names - {"stop"} | {"for now"})
        # A sentence that says the opposite is caught below, as "Left out 'stop'".
        expected = "take" if status == "take" else "stop"
        ends = re.search(r"\bstop\b[^.]*\b(?:after|on|in)\b (?:\d|date:)", source.text)  # taken now, stopped later
        if item.get("action") != expected and not ends:
            problems.append(f"The note says {expected}, not {item.get('action')}.")
    problems += compare(source, plain, _short_name(item["name"]), names)
    return problems + _and_or(kind, source.text, plain.text)


def assess(lines, kind, item):
    """(problems, the parts of the note this item explains, the quote as the note has it)"""
    item = {**item, "name": str(item.get("name") or ""), "plain": str(item.get("plain") or "")}
    places = _touched(lines, str(item.get("quote") or ""))
    if not places:
        return ["The quote is not in the note."], [], None
    if not item["plain"].strip():
        return ["The AI wrote no sentence."], [], None

    tries = []
    for hits in places:
        parts = [(line, part) for line, found in hits for part in found]
        if kind == "medicines" and len(parts) > 1:
            named = [p for p in parts if _short_name(item["name"]) and _short_name(item["name"]) in p[1].lower()]
            parts = named or parts
        options = [[p] for p in parts] + ([parts] if len(parts) > 1 else [])
        for option in options:
            text = " ".join(part for _, part in option)
            problems = _against(kind, item, option[0][0], text, item["plain"])
            tries.append((len(problems), -len(text), problems, option))
    # The same words twice in the note, under headings that disagree: code can't tell which is meant.
    if len(places) > 1 and kind == "medicines":
        if len({_heading_status(hits[0][0].heading) for hits in places}) > 1:
            return ["The note lists this in two places that don't agree."], [], None
    _, _, problems, option = min(tries, key=lambda t: t[:2])
    return problems, [(id(line), part) for line, part in option], option


def check_item(note, kind, item, names=()):
    """Return a list of problems. An empty list means the item passed."""
    lines = note_lines(note, [*map(_short_name, names), _short_name(str(item.get("name") or ""))])
    return assess(lines, kind, item)[0]


# ---- dates and gaps -------------------------------------------------------------------------

def discharge_date(note):
    return discharge_day(note)


def follow_up_date(note, quote):
    """Code, not the model, works out the date."""
    start = discharge_date(note)
    found = _touched(note_lines(note), quote or "")
    if not start or not found:
        return None
    parts = [part for _, parts in found[0] for part in parts]
    timed = [p for p in parts if not re.match(r"(?:return|rted|go to|call|if)\b", p, re.I)] or parts
    text = re.sub(r"(?<![\w-])(\d{1,2}) ?/ ?52\b(?!/)", r"in \1 weeks", " ".join(timed))
    text = normalise(re.sub(r"\bin in\b", "in", text))
    if "date:" in text:
        return None
    ways = re.findall(r"(?<!with)\bin (\d+(?:-\d+)?) (day|week)s?\b(?! (?:after|from|of|post)\b(?! discharge))", text)
    times = re.findall(r"\b\d+(?:-\d+)? (?:day|week|month)s?\b", text)
    if len(ways) != 1 or len(times) != 1 or "-" in ways[0][0]:  # none, a range, or two different times
        return None
    number, unit = ways[0]
    days = int(number) * (7 if unit == "week" else 1)
    return start + timedelta(days=days) if days <= 366 else None


def uncovered_lines(note, accepted, names=(), covered=None):
    """Instructions that no item is about. Shown so omissions are visible."""
    lines = note_lines(note, [*names, *(_short_name(i.get("name") or "") for i in accepted.get("medicines", []))])
    if covered is None:
        covered = set()
        for kind, items in accepted.items():
            for item in items:
                _, parts, _ = assess(lines, kind, {"plain": item["quote"], "action": "take", "name": "", **item})
                covered |= {(next(n for n, l in enumerate(lines) if id(l) == i), p) for i, p in parts}
    left = []
    for n, line in enumerate(lines):
        admin = ADMIN.match(line.text) or ALLERGY.search(line.heading)
        missing = [p for p in line.parts if (n, p) not in covered and not (admin and not _instructs(p))]
        if missing and len(missing) == len(line.parts):
            left.append(BULLET.sub("", line.text) if not line.text.startswith("-") else line.text.lstrip("- "))
        else:
            left += missing
    return left


def _instructs(part):
    """Whether a line that is normally just about the patient also tells them to do something."""
    text = common_form(part)
    return bool(re.search(r"\b(?:stop|onhold|neverstop|follow up)\b", text) or OTHER_KIND.match(part)
                or any(q.unit in STRENGTH for q in read(part).quantities))


def check(note, extracted):
    medicines = [i for i in extracted.get("medicines") or [] if isinstance(i, dict)]
    names = [n for n in (_short_name(str(i.get("name") or "")) for i in medicines) if n]
    lines = note_lines(note, names)
    at = {id(line): n for n, line in enumerate(lines)}
    accepted = {"medicines": [], "follow_ups": [], "warnings": []}
    rejected, covered, seen = [], set(), set()
    for kind in accepted:
        for item in extracted.get(kind) or []:
            if not isinstance(item, dict):
                continue
            item = {**item, "quote": str(item.get("quote") or ""), "plain": str(item.get("plain") or "")}
            if kind == "medicines":
                item["name"] = str(item.get("name") or "")
            key = (kind, item["plain"], item["quote"])
            if key in seen:  # the model said the same thing twice
                continue
            seen.add(key)
            problems, parts, option = assess(lines, kind, item)
            if option and tidy(item["quote"]) not in tidy(note):
                item["quote"] = " ".join(part for _, part in option)  # the note's own spelling
            covered |= {(at[i], part) for i, part in parts}  # a blocked line is shown anyway, not as skipped
            if problems:
                rejected.append({"kind": kind, "item": item, "problems": problems})
                continue
            if kind == "follow_ups":
                when = follow_up_date(note, item["quote"])
                item = {**item, "date": when.isoformat() if when else None}
            accepted[kind].append(item)
    return {"accepted": accepted, "rejected": rejected,
            "uncovered": uncovered_lines(note, accepted, names, covered)}


def squash(text):
    return " ".join(text.split())
