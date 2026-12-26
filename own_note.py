"""Decode your own note: a typed note goes through the same steps as the samples. No AI in this file.

The note is sent to Gemini by extract.py, checked by checker.py, and then forgotten. Nothing here saves it or prints it.

checker.py was written for the sample notes. On its own it would pass some text it can't really read, such as another
alphabet or "?DVT", and it is slow over very long words. So the note is turned away before it reaches Gemini if it has
any of those, and so is any sentence Gemini writes with them.
"""
import re
import time
import unicodedata

import checker
from extract import extract, extract_again
from reader import KINDS, quiet, read

NOTE_LIMIT = 1500
LINES_LIMIT = 60
WORD_LIMIT = 30  # longer than any medicine name

# What the checker reads. It would skip over anything else, so "?DVT" could pass as "DVT".
UNREADABLE = re.compile(r"[^A-Za-z0-9 .,;:!'\"()\[\]/%\-<>&#µ×°½¼¾≥≤]")
TYPED = str.maketrans({"\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-",
                       "\u2010": "-", "\u2011": "-", "\u2212": "-", "\u03bc": "µ", "\u00a0": " ", "\u202f": " ",
                       "\t": " ", "\u2026": "..."})
BULLET = re.compile(r"^(\s*)[*\u2022\u00b7\u25cf\u25aa\u2023-]\s+")
CANT_READ = "The checker can't read this sentence."


class Refused(ValueError):
    """The note can't be read. The message is for the person who typed it, and repeats at most one character of theirs."""


def tidy(text):
    """Curly quotes, long dashes and odd spaces, as a phone types them, become the plain ones. Indents stay."""
    rows = []
    for row in unicodedata.normalize("NFC", text).translate(TYPED).splitlines():
        row = BULLET.sub(r"\1- ", row)
        rows.append(row[:len(row) - len(row.lstrip())] + " ".join(row.split()))
    return "\n".join(rows).strip("\n")


def _too_long(text):
    # Each extra letter doubles the checker's time, so this allows two of the longest words, or many shorter ones.
    lengths = [len(word) for word in text.split()]
    return bool(lengths) and (max(lengths) > WORD_LIMIT or sum(2 ** n for n in lengths) > 2 * 2 ** WORD_LIMIT)


def readable(value):
    """The note as the app will use it. Raises Refused if it isn't something the app can read."""
    if not isinstance(value, str) or not value.strip():
        raise Refused("The box is empty. Type or paste a made-up note first.")
    if len(value) > NOTE_LIMIT:
        raise Refused(f"This note is too long. Use {NOTE_LIMIT:,} characters or fewer.")
    note = tidy(value)
    lines = note.splitlines()
    if len(lines) > LINES_LIMIT:
        raise Refused(f"This note has too many lines. Use {LINES_LIMIT} or fewer.")
    for number, line in enumerate(lines, 1):
        odd = UNREADABLE.search(line)
        if odd:
            what = f'"{odd[0]}"' if odd[0].isprintable() else "a hidden character"
            raise Refused(f"Line {number} has {what}, which the checker can't read. Use English letters, numbers and "
                          "common punctuation.")
    if not re.search(r"[A-Za-z]{2}", note):
        raise Refused("There are no words to read here. Type or paste a made-up note.")
    if _too_long(note):
        raise Refused(f"Some words are too long to check. Use words of {WORD_LIMIT} characters or fewer.")
    return note


def _screened(answer):
    """Gemini's answer, with anything the checker can't read swapped for a word that is sure to be blocked."""
    def fine(value):
        text = tidy(str(value or ""))
        return not UNREADABLE.search(text.replace("\n", " ")) and not _too_long(text)

    def screen(item):
        if not isinstance(item, dict) or all(fine(item.get(k)) for k in ("name", "quote", "plain")):
            return item
        safe = {k: item.get(k) if fine(item.get(k)) else "" for k in ("name", "quote")}
        return {**item, **safe, "plain": "unreadable", "unread": str(item.get("plain") or "")}
    return {**answer, **{kind: [screen(i) for i in answer.get(kind) or []] for kind in KINDS}}


def _status_lost(note, item):
    """The heading, if it changes what a line means: "Allergies: penicillin" isn't something to take.

    checker.py looks at headings for medicines only. Gemini could file such a line as a warning or a follow-up."""
    for hits in checker._touched(checker.note_lines(note), item["quote"]):
        for line, _ in hits:
            if checker._heading_status(line.heading) != "take":
                return line.heading
    return None


def check(note, answer):
    """checker.check(), and two stricter rules on top. Nothing it blocked can pass here."""
    result = checker.check(note, answer)
    for kind in ("follow_ups", "warnings"):
        for item in list(result["accepted"][kind]):
            heading = _status_lost(note, item)
            if heading:
                result["accepted"][kind].remove(item)
                result["rejected"].append({"kind": kind, "item": item, "problems": [f"The note lists this under \"{heading}\"."]})
    for r in result["rejected"]:
        if "unread" in r["item"]:
            r["item"]["plain"] = r["item"].pop("unread")
            r["problems"] = [CANT_READ]
    return result


def decode(note, tell=quiet, ask=extract, ask_again=extract_again):
    """(Gemini's answer after any second try, what code found). tell() hears of each stage as it happens."""
    def timed(call, *args):
        started = time.monotonic()
        answer = _screened(call(*args, tell=tell))
        tell("answered", model=answer["model"], seconds=round(time.monotonic() - started, 1),
             sentences=sum(len(answer[kind]) for kind in KINDS))
        return answer

    answer = read(note, tell=tell, ask=lambda text: timed(ask, text),
                  ask_again=lambda text, result, model: timed(ask_again, text, result, model))
    return answer, check(note, answer)
