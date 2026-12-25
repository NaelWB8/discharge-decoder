"""Run the real model on the sample notes.

.venv/bin/python run.py                 uses the fallback list in extract.py
.venv/bin/python run.py MODEL_NAME      uses one model only
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from checker import check
from extract import MODELS, extract

notes = json.loads((Path(__file__).parent / "test_notes.json").read_text())["notes"]
models = sys.argv[1:] or MODELS

with ThreadPoolExecutor(3) as pool:
    outputs = list(pool.map(lambda n: extract(n["text"], models), notes))

for note, output in zip(notes, outputs):
    result = check(note["text"], output)
    print(f"\n=== {note['id']} ({output['model']})")
    for kind, items in result["accepted"].items():
        for i in items:
            when = f" [date: {i['date']}]" if i.get("date") else ""
            print(f"  OK    {kind}: {i['plain']}{when}")
    for r in result["rejected"]:
        print(f"  REJECTED {r['item'].get('plain')} -> {'; '.join(r['problems'])}")
    for line in result["uncovered"]:
        print(f"  NOT EXPLAINED: {line}")
    for kind, items in result["accepted"].items():
        print(f"  {kind}: {len(items)} accepted, {len(note['expected'][kind])} expected")
