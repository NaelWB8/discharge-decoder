"""Local web app: .venv/bin/python app.py, then open http://localhost:8765

The home page is at / and the live demo at /demo. Both are the built frontend in frontend/dist.
The older single-file page stays at /classic, and takes over if the build is missing.

The AI reads the three sample notes, and whatever is typed in "Decode your own note". Free-tier
Gemini inputs may be read by Google's reviewers, so the page asks for made-up notes. A typed note
is sent to Gemini and nowhere else: it is never saved, printed or put in an address.
"""
import json
import select
import socket
from functools import partial
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import how_it_works
import own_note
from challenge import attempt, parse
from checker import check, discharge_date, squash
from extract import extract, extract_again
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

BODY_LIMIT = 12_000  # bytes. A full box fits, however the browser writes it.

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


def read_note(note_id, fresh=False, plant=False, tell=None):
    """tell() hears of each stage as it happens. A saved answer has none."""
    note = NOTES[note_id]
    if fresh or note_id not in cache:
        if tell:
            tell("received", lines=sum(1 for line in note["text"].splitlines() if line.strip()))
        live = {"tell": tell, "ask": partial(extract, tell=tell), "ask_again": partial(extract_again, tell=tell)} if tell else {}
        cache[note_id] = read(note["text"], **live)
    extracted = cache[note_id]
    result = check(note["text"], plant_mistakes(note, extracted) if plant else extracted)
    return for_the_page(note["text"], result, extracted["model"])


def quoted_lines(lines, quote):
    """Which lines the quote is on: the line that is the quote, or else those that hold it, or else those inside it."""
    whole, quote = [squash(line) for line in lines], squash(quote)
    if not quote:
        return []
    return ([n for n, line in enumerate(whole) if quote == line]
            or [n for n, line in enumerate(whole) if quote in line]
            or [n for n, line in enumerate(whole) if line and line in quote])


def for_the_page(text, result, model):
    """What the page needs to show a note: result is the output of a check()."""
    steps = build(text, result)
    for item in result["accepted"]["follow_ups"]:
        item["timing"] = timing(text, item["quote"])
    for item in result["accepted"]["medicines"]:
        item["reminder"] = reminder(text, item)
    discharged = discharge_date(text)

    lines = text.splitlines()

    def with_lines(item):
        return {**item, "lines": quoted_lines(lines, item["quote"])}

    rejected = [{**r, "item": with_lines(r["item"])} for r in result["rejected"]]
    return {
        "model": model,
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
    if "connect" in type(error).__name__.lower():
        return "Can't reach Gemini. Check your internet connection, then try again."
    if getattr(error, "code", None) in (400, 401, 403):
        return "Gemini refused the request. Check the key in the .env file, then start app.py again."
    return "The AI did not answer. Wait a minute, then try again."


class Gone(Exception):
    """The page stopped listening, so there is no one to finish for."""


def built_file(url_path):
    """The built file for this address, or None.

    The address is only compared with a list of what is in DIST. It is never turned into a
    path, so no request can reach .env or anything else outside that folder.
    """
    files = {"/" + p.relative_to(DIST).as_posix(): p for p in DIST.rglob("*")
             if p.suffix in CONTENT_TYPES and p.is_file() and not p.is_symlink()}
    return files.get("/index.html" if url_path in ("/", "/demo") else url_path)


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urlparse(self.path)
        query = parse_qs(url.query)
        built = built_file(url.path)
        if built:
            self.reply(200, built.read_bytes(), CONTENT_TYPES[built.suffix])
        elif url.path in ("/", "/demo", "/classic"):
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
        elif url.path == "/api/live":
            note_id = query.get("note", [""])[0]
            if note_id not in NOTES:
                return self.reply_json(404, {"error": "No such sample note."})
            # If the page moves on, the answer is still finished and kept for when it comes back.
            self.stream(lambda tell: {"reading": read_note(note_id, "fresh" in query, "plant" in query, tell)}, finish=True, saved=lambda: note_id in cache)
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
        """Decode your own note. It comes in the body, because addresses are printed in the terminal."""
        self.close_connection = True  # whatever wasn't read is dropped
        if self.path != "/api/decode":
            return self.reply_json(404, {"error": "Not found."})
        # Other websites can't send this type without asking first, so only this page can use it.
        if self.headers.get_content_type() != "application/json":
            return self.reply_json(415, {"error": "Send the note as JSON."})
        size = self.headers.get("Content-Length", "")
        if not (size.isascii() and size.isdigit()):
            return self.reply_json(411, {"error": "Say how long the note is."})
        if int(size[:9]) > BODY_LIMIT:
            return self.reply_json(413, {"error": f"This note is too long. Use {own_note.NOTE_LIMIT:,} characters or fewer."})
        try:
            self.connection.settimeout(5)
            data = json.loads(self.rfile.read(int(size)))
            if not isinstance(data, dict):
                raise ValueError
        except (ValueError, RecursionError, TimeoutError):
            return self.reply_json(400, {"error": "The note didn't arrive in one piece. Try again."})
        try:
            note = own_note.readable(data.get("note"))
        except own_note.Refused as e:
            return self.reply_json(400, {"error": str(e)})

        def work(tell):
            tell("received", lines=sum(1 for line in note.splitlines() if line.strip()))
            answer, result = own_note.decode(note, tell)
            return {"lines": note.splitlines(), "reading": for_the_page(note, result, answer["model"])}
        self.stream(work)

    def stream(self, work, finish=False, saved=lambda: False):
        """One line of JSON for each thing that happens, sent the moment it happens. The last is "done" or "failed".

        work(tell) returns what goes with "done". If the page stops listening, work stops too, unless finish is set.
        saved() says whether "failed" can offer the last answer to this note."""
        def tell(stage, **details):
            if not finish and self.hung_up():
                raise Gone
            try:
                self.wfile.write(json.dumps({"stage": stage, **details}).encode() + b"\n")
            except OSError:
                if not finish:
                    raise Gone from None

        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.close_connection = True  # that is how the page knows it has everything
        try:
            try:
                tell("done", **work(tell))
            except Gone:
                raise
            except Exception as e:
                # The message could hold a typed note, so it is printed for the samples only.
                print("Reading failed:", type(e).__name__, e if finish else "")
                tell("failed", error=why_it_failed(e), saved=saved())
        except Gone:
            print("Stopped: the page is no longer waiting.")

    def hung_up(self):
        """Whether the page has closed the connection. Writing can't tell us in time: the first write after that still works."""
        try:
            waiting = select.select([self.connection], [], [], 0)[0]
            return bool(waiting) and self.connection.recv(1, socket.MSG_PEEK) == b""
        except OSError:
            return True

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
