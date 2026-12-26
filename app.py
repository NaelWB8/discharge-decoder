"""Local web app: .venv/bin/python app.py, then open http://localhost:8765

The page is the built frontend in frontend/dist. The older single-file page stays at
/classic, and takes over at / if the build is missing.

Only the sample notes can be read. There is deliberately no way to send in text,
because free-tier Gemini inputs may be read by Google's reviewers.
"""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from challenge import attempt, parse
from checker import check, squash
from extract import extract
from timeline import build, timing

HERE = Path(__file__).parent
PORT = 8765
DATA = json.loads((HERE / "test_notes.json").read_text())
NOTES = {n["id"]: n for n in DATA["notes"]}
TITLES = {"note-1-clear": "Blood pressure", "note-2-jargon": "Chest infection",
          "note-3-gaps": "Stomach irritation"}

DIST = HERE / "frontend" / "dist"
CONTENT_TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
                 ".css": "text/css; charset=utf-8", ".woff2": "font/woff2",
                 ".txt": "text/plain; charset=utf-8"}

cache = {}  # note id -> model output, kept in memory only


def overlaps(a, b):
    a, b = squash(a), squash(b)
    return bool(a and b) and (a in b or b in a)


def plant_mistakes(note, extracted):
    """Swap in the known bad sentences so the Rejected panel can be demonstrated."""
    planted = json.loads(json.dumps(extracted))
    for bad in DATA["bad_outputs_the_checker_must_reject"]:
        if bad["note_id"] != note["id"]:
            continue
        expected = note["expected"][bad["kind"]][bad["index"]]
        items = planted[bad["kind"]]
        target = next((i for i in items if overlaps(i["quote"], expected["quote"])), None)
        if target is None:
            target = dict(expected)
            items.append(target)
        target["plain"] = bad["bad_output"]
        target["planted"] = True
    return planted


def read_note(note_id, fresh=False, plant=False):
    note = NOTES[note_id]
    if fresh or note_id not in cache:
        cache[note_id] = extract(note["text"])
    extracted = cache[note_id]
    result = check(note["text"], plant_mistakes(note, extracted) if plant else extracted)

    steps = build(note["text"], result)
    for item in result["accepted"]["follow_ups"]:
        item["timing"] = timing(note["text"], item["quote"])

    lines = note["text"].splitlines()

    def with_lines(item):
        return {**item, "lines": [n for n, line in enumerate(lines)
                                  if overlaps(line, item["quote"])]}

    rejected = [{**r, "item": with_lines(r["item"])} for r in result["rejected"]]
    return {
        "model": extracted["model"],
        "accepted": {k: [with_lines(i) for i in v] for k, v in result["accepted"].items()},
        "rejected": rejected,
        "timeline": steps,
        # Lines behind a rejected item are already shown with that item.
        "skipped": [line for line in result["uncovered"]
                    if not any(overlaps(line, r["item"]["quote"]) for r in rejected)],
    }


def built_file(url_path):
    """The built file for this address, or None.

    The address is only compared with a list of what is in DIST. It is never turned into a
    path, so no request can reach .env or anything else outside that folder.
    """
    files = {"/" + p.relative_to(DIST).as_posix(): p for p in DIST.rglob("*")
             if p.suffix in CONTENT_TYPES and p.is_file() and not p.is_symlink()}
    return files.get("/index.html" if url_path == "/" else url_path)


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urlparse(self.path)
        query = parse_qs(url.query)
        built = built_file(url.path)
        if built:
            self.reply(200, built.read_bytes(), CONTENT_TYPES[built.suffix])
        elif url.path in ("/", "/classic"):
            self.reply(200, (HERE / "index.html").read_bytes(), "text/html; charset=utf-8")
        elif url.path == "/api/notes":
            self.reply_json(200, [{"id": n["id"], "title": TITLES.get(n["id"], n["id"]),
                                   "lines": n["text"].splitlines()} for n in NOTES.values()])
        elif url.path == "/api/read":
            note_id = query.get("note", [""])[0]
            if note_id not in NOTES:
                return self.reply_json(404, {"error": "No such sample note."})
            try:
                self.reply_json(200, read_note(note_id, "fresh" in query, "plant" in query))
            except Exception as e:
                print("Reading failed:", type(e).__name__, e)
                self.reply_json(502, {"error": "The AI did not answer. Wait a minute, then try again."})
        elif url.path == "/api/try":
            pick = parse(query.get("pick", ["0,0,0,0"])[0])
            if pick is None:
                return self.reply_json(400, {"error": "Pick one of the set choices."})
            self.reply_json(200, attempt(pick))
        else:
            self.reply_json(404, {"error": "Not found."})

    def reply_json(self, status, data):
        self.reply(status, json.dumps(data).encode(), "application/json")

    def reply(self, status, body, content_type):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    print(f"Open http://localhost:{PORT}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
