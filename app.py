"""Local web app: .venv/bin/python app.py, then open http://localhost:8765

The page is the built frontend in frontend/dist. The older single-file page stays at
/classic, and takes over at / if the build is missing.

The AI only ever reads the sample notes, because free-tier Gemini inputs may be read by
Google's reviewers. "Try your own text" goes to the checker in own_text.py and nowhere else:
it is never sent to Gemini, saved or printed.
"""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import how_it_works
from challenge import attempt, parse
from checker import check, discharge_date, squash
from own_text import Refused, compare
from reader import read
from reminders import reminder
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

BODY_LIMIT = 4096  # bytes. Two full boxes fit, however the browser writes them.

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
        cache[note_id] = read(note["text"])
    extracted = cache[note_id]
    result = check(note["text"], plant_mistakes(note, extracted) if plant else extracted)

    steps = build(note["text"], result)
    for item in result["accepted"]["follow_ups"]:
        item["timing"] = timing(note["text"], item["quote"])
    for item in result["accepted"]["medicines"]:
        item["reminder"] = reminder(note["text"], item)
    discharged = discharge_date(note["text"])

    lines = note["text"].splitlines()

    def with_lines(item):
        return {**item, "lines": [n for n, line in enumerate(lines)
                                  if overlaps(line, item["quote"])]}

    rejected = [{**r, "item": with_lines(r["item"])} for r in result["rejected"]]
    return {
        "model": extracted["model"],
        "discharged": discharged.isoformat() if discharged else None,
        "accepted": {k: [with_lines(i) for i in v] for k, v in result["accepted"].items()},
        "rejected": rejected,
        "timeline": steps,
        "skipped": result["uncovered"],
    }


def why_it_failed(error):
    """What the page says when there is no answer. Waiting only helps when the AI is busy."""
    if isinstance(error, ModuleNotFoundError):
        return "A Python package is missing. Follow the install steps in the README, then start app.py again."
    if isinstance(error, ValueError) and "api key" in str(error).lower():
        return "There is no Gemini key. Add GEMINI_API_KEY to the .env file, then start app.py again."
    if getattr(error, "code", None) in (400, 401, 403):
        return "Gemini refused the request. Check the key in the .env file, then start app.py again."
    return "The AI did not answer. Wait a minute, then try again."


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
                self.reply_json(502, {"error": why_it_failed(e)})
        elif url.path == "/api/try":
            pick = parse(query.get("pick", ["0,0,0,0"])[0])
            if pick is None:
                return self.reply_json(400, {"error": "Pick one of the set choices."})
            self.reply_json(200, attempt(pick))
        elif url.path == "/api/example":
            pick = how_it_works.parse(query.get("pick", ["0"])[0])
            if pick is None:
                return self.reply_json(400, {"error": "Pick one of the two sentences."})
            self.reply_json(200, how_it_works.follow(pick))
        else:
            self.reply_json(404, {"error": "Not found."})

    def do_POST(self):
        """Your own text. It comes in the body, because addresses are printed in the terminal."""
        self.close_connection = True  # whatever wasn't read is dropped
        if self.path != "/api/check":
            return self.reply_json(404, {"error": "Not found."})
        # Other websites can't send this type without asking first, so only this page can use it.
        if self.headers.get_content_type() != "application/json":
            return self.reply_json(415, {"error": "Send the text as JSON."})
        size = self.headers.get("Content-Length", "")
        if not (size.isascii() and size.isdigit()):
            return self.reply_json(411, {"error": "Say how long the text is."})
        if int(size[:9]) > BODY_LIMIT:
            return self.reply_json(413, {"error": "This is too long. Use shorter text."})
        try:
            self.connection.settimeout(5)
            data = json.loads(self.rfile.read(int(size)))
            if not isinstance(data, dict):
                raise ValueError
        except (ValueError, RecursionError, TimeoutError):
            return self.reply_json(400, {"error": "The text didn't arrive in one piece. Try again."})
        try:
            self.reply_json(200, compare(data.get("line"), data.get("plain")))
        except Refused as e:
            self.reply_json(400, {"error": str(e), "box": e.box})
        except Exception as e:
            print("Checking failed:", type(e).__name__)  # never the message, which could hold the text
            self.reply_json(500, {"error": "The checker couldn't read this. Try a simpler line."})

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
