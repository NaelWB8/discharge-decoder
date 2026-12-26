"""Read a note: ask the AI, check every sentence, then give it one second try at what failed.

The checker decides both times. A second answer is used only where it passes, so trying again can
never let a worse sentence through. What still fails stays blocked, with the note's own words.
"""
import time

from checker import check, squash
from extract import extract, extract_again

KINDS = ("medicines", "follow_ups", "warnings")


def quiet(stage, **details):
    """Nobody is listening."""


def _same_line(a, b):
    a, b = squash(a).lower(), squash(b).lower()
    return bool(a and b) and (a in b or b in a)


def _same_item(kind, a, b):
    same_name = (a.get("name") or "").lower() == (b.get("name") or "").lower()
    return _same_line(a["quote"], b["quote"]) and (kind != "medicines" or same_name)


def read(note_text, ask=extract, ask_again=extract_again, tell=quiet):
    """The model's items, with blocked ones replaced where the second try passed.

    tell() is called as each stage starts or ends, so that a page can show what is really happening."""
    def timed(call, *args):
        started = time.monotonic()
        answer = call(*args)
        tell("answered", model=answer["model"], seconds=round(time.monotonic() - started, 1),
             sentences=sum(len(answer[kind]) for kind in KINDS))
        return answer

    first = timed(ask, note_text)
    tell("checking")
    started = time.monotonic()
    result = check(note_text, first)
    tell("checked", seconds=round(time.monotonic() - started, 1))
    if not result["rejected"] and not result["uncovered"]:
        return first
    tell("second", blocked=len(result["rejected"]), skipped=len(result["uncovered"]))
    try:
        second = check(note_text, timed(ask_again, note_text, result, first["model"]))["accepted"]
    except Exception as e:  # the first answer still stands
        print("Second try failed:", type(e).__name__)
        tell("second_failed")
        return first

    final = {**first, **{kind: list(result["accepted"][kind]) for kind in KINDS}}
    fixed = set()
    for kind in KINDS:
        for item in second[kind]:
            if any(_same_item(kind, item, kept) for kept in final[kind]):
                continue
            final[kind].append(item)
            fixed |= {n for n, r in enumerate(result["rejected"])
                      if r["kind"] == kind and _same_item(kind, r["item"], item)}
    tell("second_checked")
    for n, r in enumerate(result["rejected"]):
        if n not in fixed:
            final[r["kind"]].append(r["item"])
    return final
