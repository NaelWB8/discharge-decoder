"""Which medicines can go in a calendar, and how often. No AI in this file.

Only a medicine taken at regular times, every day, gets a reminder. Code reads the note's own
line, never the AI's sentence, and has to recognise every word of it. Anything else gets none.
The note doesn't give clock times, so this never does either: the person picks them on the page.
"""
import re

from checker import normalise, source_lines

_NUMBER = r"\d+(?:\.\d+)?"
_FORM = r"(?:tablet|pill|capsule|puff|drop|sachet)s?"
_PART = r"(?:in the |at |before |after |with )?(?:morning|afternoon|evening|night|noon|breakfast|lunch|dinner|supper)"

# The whole line in checker.py's common form, once the medicine's name is taken off the front.
REGULAR = re.compile(
    rf"(?: {_NUMBER} ?(?:mg|mcg|g|ml|units?))?(?: {_FORM})?[.,]?"
    rf"(?: take)?(?: {_NUMBER} {_FORM})?(?: by mouth)?,?"
    rf"(?: (?P<times>[2-4]) times daily| (?P<one>{_PART})(?: and (?P<two>{_PART}))?(?: daily)?"
    rf"| (?P<daily>daily)(?: {_PART})?)"
    r"(?: (?:with|before|after) food)?,?"
    r"(?: for (?P<number>\d{1,3}) (?P<unit>day|week)s?"
    r"| until (?:the |your )?(?:(?:medicine|course|tablets|pills|capsules) )?(?:is |are |all )*(?:finish(?:ed|es)?|gone))?\.?")


def reminder(note, item):
    """{"times": a day, "days": how many, or None if the note gives no end}. Otherwise {"why": reason}.

    why is "as_needed", "stop" or "unclear". item must have passed the checker.
    """
    if item.get("action") != "take":
        return {"why": "stop"}
    source = source_lines(note, item.get("quote", ""))
    text = normalise(source) if source else ""
    if re.search(r"\bif\b|\bwhen\b", text):  # "only if needed", "if pain"
        return {"why": "as_needed"}
    text = re.sub(r"^(?:med(?:icine|ication)?s: ?|- ?)?(?:take )?", "", text)
    name = normalise(item.get("name") or "")
    found = REGULAR.fullmatch(text[len(name):]) if name and text.startswith(name) else None
    if not found:
        return {"why": "unclear"}
    times = int(found["times"]) if found["times"] else 2 if found["two"] else 1
    days = int(found["number"]) * (7 if found["unit"] == "week" else 1) if found["number"] else None
    if days is not None and not 1 <= days <= 366:
        return {"why": "unclear"}
    return {"times": times, "days": days}
