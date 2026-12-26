"""Run the real model on the sample notes, and say what passed, what was blocked and what was skipped.

.venv/bin/python run.py                 uses the fallback list in extract.py
.venv/bin/python run.py MODEL_NAME      uses one model only
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from checker import check
from extract import MODELS, extract
from reader import read

notes = json.loads((Path(__file__).parent / "test_notes.json").read_text())["notes"]
models = sys.argv[1:] or MODELS


def run(note):
    first = []

    def ask(text):
        first.append(extract(text, models))
        return first[0]
    final = read(note["text"], ask=ask)
    return final["model"], check(note["text"], first[0]), check(note["text"], final)


with ThreadPoolExecutor(3) as pool:
    outputs = list(pool.map(run, notes))

for note, (model, first, result) in zip(notes, outputs):
    print(f"\n=== {note['id']} ({model})")
    if first["rejected"] or first["uncovered"]:
        print("  First try:")
        for r in first["rejected"]:
            print(f"    BLOCKED {r['item']['plain']!r} from {r['item']['quote']!r} -> {' '.join(r['problems'])}")
        for line in first["uncovered"]:
            print(f"    SKIPPED {line}")
        print("  After the second try:")
    for kind, items in result["accepted"].items():
        for i in items:
            when = f" [date: {i['date']}]" if i.get("date") else ""
            print(f"  PASSED  {kind}: {i['plain']}{when}")
    for r in result["rejected"]:
        print(f"  BLOCKED {r['item']['plain']!r} from {r['item']['quote']!r} -> {' '.join(r['problems'])}")
    for line in result["uncovered"]:
        print(f"  SKIPPED {line}")
    for kind, items in result["accepted"].items():
        print(f"  {kind}: {len(items)} passed, {len(note['expected'][kind])} expected")
