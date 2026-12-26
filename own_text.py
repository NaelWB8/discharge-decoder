"""Try your own text: one line from a note and a plain version of it, compared by the real checker. No AI in this file.

The text is checked and forgotten. Nothing here saves it, prints it or sends it anywhere.

checker.py was written for whole notes. On its own it would pass some text it can't really read, such as another
alphabet, and it takes far too long over one very long word. So this file turns those away before the checker runs.
"""
import re
import unicodedata

from checker import check_item, note_lines

LINE_LIMIT = 200
PLAIN_LIMIT = 300
WORD_LIMIT = 30  # longer than any medicine name; see test_own_text.py for the timing

# What the checker reads. It would skip over anything else, so "?DVT" could pass as "DVT".
UNREADABLE = re.compile(r"[^A-Za-z0-9 .,;:!'\"()\[\]/%\-<>&#µ×°½¼¾≥≤]")
TYPED = str.maketrans({"\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-",
                       "\u2011": "-", "\u2212": "-", "\u03bc": "µ", "\u2022": "-"})


class Refused(ValueError):
    """The text can't be checked. The message is for the person who typed it, and repeats at most one character of theirs."""

    def __init__(self, box, message):
        super().__init__(message)
        self.box = box


def tidy(text):
    """Curly quotes, long dashes and odd spaces, as a phone types them, become the plain ones."""
    text = unicodedata.normalize("NFC", text).translate(TYPED)
    return "\n".join(" ".join(row.split()) for row in text.strip().splitlines() if row.strip())


def readable(box, value, limit, empty):
    if not isinstance(value, str):
        raise Refused(box, "Type some text first.")
    if len(value) > limit:
        raise Refused(box, f"This is too long. Use {limit} characters or fewer.")
    text = tidy(value)
    if not text:
        raise Refused(box, empty)
    odd = UNREADABLE.search(text.replace("\n", " "))
    if odd:
        what = f'"{odd[0]}"' if odd[0].isprintable() else "a hidden character"
        raise Refused(box, f"The checker can't read {what}. Use English letters, numbers and common symbols.")
    if not re.search(r"[A-Za-z]{2}", text):
        raise Refused(box, "There are no words to check here.")
    lengths = [len(word) for word in text.split()]
    if max(lengths) > WORD_LIMIT:
        raise Refused(box, f"One word is too long to check. Use words of {WORD_LIMIT} characters or fewer.")
    # Each extra letter doubles the checker's time, so this allows two of the longest words, or many shorter ones.
    if sum(2 ** n for n in lengths) > 2 * 2 ** WORD_LIMIT:
        raise Refused(box, "There are too many very long words to check.")
    return text


def compare(line, plain):
    """What the checker found. Raises Refused if the text isn't something it can check."""
    line = readable("line", line, LINE_LIMIT, "Type a line from a note.")
    plain = readable("plain", plain, PLAIN_LIMIT, "Type a plain version of the line.").replace("\n", " ")
    if "\n" in line:
        raise Refused("line", "Type one line only.")
    [found, *more] = note_lines(line)
    if found.heading:
        # The heading can change what a line means: "Allergies: penicillin" isn't something to take.
        raise Refused("line", "Leave out the heading and type only the instruction.")
    if more or len(found.parts) != 1:
        # With two, the checker would match the sentence to one and say nothing about the other.
        raise Refused("line", "Type one instruction at a time.")
    # "warnings" is the kind with no medicine name to give, so nobody has to say what sort of line it is.
    problems = check_item(line, "warnings", {"quote": line, "plain": plain})
    return {"line": line, "sentence": plain, "problems": problems}
