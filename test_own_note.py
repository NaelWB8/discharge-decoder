"""Run with: .venv/bin/python test_own_note.py   (no API key needed: a stand-in for Google's package answers here)"""
import contextlib
import http.client
import io
import json
import re
import select
import socket
import sys
import threading
import time
import types

import app
import own_note
from extract import MODELS
from own_note import LINES_LIMIT, NOTE_LIMIT, WORD_LIMIT, Refused, readable

failures = []


def expect(label, got, wanted):
    if got != wanted:
        failures.append(f"{label}: got {got!r}, wanted {wanted!r}")


# ---- a stand-in for google.genai, so the real call_model() runs ------------------------------------------------

class APIError(Exception):
    def __init__(self, code, message="error"):
        super().__init__(message)
        self.code = code


class ReadTimeout(Exception):
    pass


script, sent = [], []  # what the next requests get, and what was sent


class Client:
    def __init__(self, **_):
        self.models = self

    def generate_content(self, model, contents, config):
        sent.append((model, contents))
        reply = script.pop(0)
        if callable(reply):
            reply = reply()
        if isinstance(reply, Exception):
            raise reply
        return types.SimpleNamespace(text=reply if isinstance(reply, str) else json.dumps(reply))


google, genai = types.ModuleType("google"), types.ModuleType("google.genai")
errors, dotenv = types.ModuleType("google.genai.errors"), types.ModuleType("dotenv")
google.genai, genai.errors, genai.Client, errors.APIError, dotenv.load_dotenv = genai, errors, Client, APIError, lambda: None
sys.modules.update({"google": google, "google.genai": genai, "google.genai.errors": errors, "dotenv": dotenv})


def answer(medicines=(), follow_ups=(), warnings=()):
    return {"medicines": [dict(zip(("name", "action", "quote", "plain"), m)) for m in medicines],
            "follow_ups": [dict(zip(("quote", "plain"), f)) for f in follow_ups],
            "warnings": [dict(zip(("quote", "plain"), w)) for w in warnings]}


# The example on the page. own-note.tsx has the same words.
NOTE = """DISCHARGE SUMMARY (MADE-UP)
Discharge date: 2026-12-27
Dx: hives.
Meds:
- STOP naproxen.
- Cetirizine 10 mg PO nocte x 7 days.
F/u GP in 2 weeks.
Return to ED if SOB or facial swelling."""
STOP = ("Naproxen", "stop", "STOP naproxen.", "Stop taking naproxen.")
TAKE = ("Cetirizine", "take", "Cetirizine 10 mg PO nocte x 7 days.", "Take cetirizine 10 mg by mouth at night for 7 days.")
SHORT = (*TAKE[:3], "Take cetirizine 10 mg by mouth at night.")
SEE = ("F/u GP in 2 weeks.", "See your GP in 2 weeks.")
HELP = ("Return to ED if SOB or facial swelling.",
        "Return to the emergency department if you have shortness of breath or facial swelling.")
GOOD = answer([STOP, TAKE], [SEE], [HELP])

page = (app.HERE / "frontend/src/components/own-note.tsx").read_text(encoding="utf-8")
expect("the page has the example", NOTE in page, True)
expect("the page has the limit", f"LIMIT = {NOTE_LIMIT}" in page, True)

# ---- what is turned away before it reaches Gemini --------------------------------------------------------------


def refused(value):
    try:
        readable(value)
    except Refused as e:
        return str(e)
    return ""


for label, value, words in [
    ("nothing", "", "The box is empty."),
    ("spaces", "  \n\t ", "The box is empty."),
    ("not text", None, "The box is empty."),
    ("a number", 5, "The box is empty."),
    ("a list", ["x"], "The box is empty."),
    ("too long", "a " * NOTE_LIMIT, f"This note is too long. Use {NOTE_LIMIT:,} characters"),
    ("too many lines", "ab\n" * (LINES_LIMIT + 1), "This note has too many lines."),
    ("another alphabet", "Meds:\n\u670d\u7528\u963f\u53f8\u5339\u6797", "Line 2 has \"\u670d\""),
    ("a letter that only looks English", "T\u0430ke aspirin", "Line 1 has"),
    ("a doubt mark", "Rest\n\n?DVT", "Line 3 has \"?\""),
    ("a sum", "Take 5+5 mg daily", "Line 1 has \"+\""),
    ("emoji", "Rest \U0001f600", "Line 1 has"),
    ("a hidden character", "Rest\u200b at home", "Line 1 has a hidden character"),
    ("a null", "Rest\x00 at home", "Line 1 has a hidden character"),
    ("only numbers", "500", "There are no words"),
    ("only symbols", "!!!", "There are no words"),
    ("a very long word", "a" * (WORD_LIMIT + 1), "Some words are too long"),
    ("many long words", " ".join(["a" * WORD_LIMIT] * 3), "Some words are too long"),
]:
    expect(label, refused(value).startswith(words), True)
expect("a full box is allowed", refused(("Rest at home.\n" * LINES_LIMIT)[:NOTE_LIMIT]), "")
expect("phone punctuation", readable("Don\u2019t drive \u2013 rest\n\u2022  Aspirin\t75 mg\n* Rest\u2026\n"), "Don't drive - rest\n- Aspirin 75 mg\n- Rest...")
expect("indents stay, because they join lines", readable("- Aspirin 75 mg\n   once  daily"), "- Aspirin 75 mg\n   once daily")

# ---- what checker.py alone would pass --------------------------------------------------------------------------


def outcome(note, given):
    script[:] = [given, given]
    _, result = own_note.decode(readable(note))
    return ([i["plain"] for items in result["accepted"].values() for i in items],
            [(r["item"]["plain"], r["problems"]) for r in result["rejected"]])


for kind in ("follow_ups", "warnings"):
    expect(f"an allergy filed under {kind}", outcome("Allergies: penicillin", answer(**{kind: [("penicillin", "Take penicillin.")]})),
           ([], [("Take penicillin.", ['The note lists this under "Allergies".'])]))
expect("a stopped medicine filed as a warning",
       outcome("Stopped medicines:\n- Aspirin 75 mg OD", answer(warnings=[("Aspirin 75 mg OD", "Take aspirin 75 mg once a day.")])),
       ([], [("Take aspirin 75 mg once a day.", ['The note lists this under "Stopped medicines".'])]))
expect("a real warning under its own heading", outcome("Warning signs:\n- Return if fever.", answer(warnings=[("Return if fever.", "Return if you have a fever.")])),
       (["Return if you have a fever."], []))
CANT = [own_note.CANT_READ]
for label, plain in [("another alphabet", "Rest at home \u4e0d"), ("a hidden character", "Rest\u200b at home"),
                     ("a word that would hang the checker", "Rest at home " + "a" * 500)]:
    expect(f"Gemini writes {label}", outcome("Rest at home.", answer(warnings=[("Rest at home.", plain)])), ([], [(plain, CANT)]))
start = time.perf_counter()
expect("Gemini quotes a very long word", outcome("Rest at home.", answer(warnings=[("a" * 500, "Rest.")]))[0], [])
expect("and that is quick", time.perf_counter() - start < 3, True)

# ---- the real server -------------------------------------------------------------------------------------------

class Server(app.ThreadingHTTPServer):
    def get_request(self):
        self.latest, address = super().get_request()  # the server's end of the newest connection
        return self.latest, address


server = Server(("127.0.0.1", 0), app.Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
port = server.server_port


def request(body, kind="application/json", path="/api/decode", method="POST"):
    link = http.client.HTTPConnection("127.0.0.1", port, timeout=15)
    link.request(method, path, body, {"Content-Type": kind} if kind else {})
    return link, link.getresponse()


def status(*args, **more):
    link, reply = request(*args, **more)
    reply.read()
    link.close()
    return reply.status


def updates(note, replies):
    script[:], sent[:] = replies, []
    link, reply = request(json.dumps({"note": note}))
    found = [json.loads(line) for line in reply.read().splitlines()]
    link.close()
    return found


def stages(found):
    """Each update in short: its stage, and the model's place in the list where there is one."""
    return [f"{u['stage']} {MODELS.index(u['model'])}" if "model" in u else u["stage"] for u in found]


def last(found):
    reading = found[-1]["reading"]
    return ([i["plain"] for items in reading["accepted"].values() for i in items],
            [r["item"]["plain"] for r in reading["rejected"]], reading["skipped"])


BUSY, SLOW, LIMIT = APIError(503), ReadTimeout(), APIError(429)
ALL = [STOP[3], TAKE[3], SEE[1], HELP[1]]
SECRET = "zebrafinch"
printed = io.StringIO()
with contextlib.redirect_stdout(printed), contextlib.redirect_stderr(printed):
    # Everything goes well.
    found = updates(NOTE, [GOOD])
    expect("stages", stages(found), ["received", "asking 0", "answered 0", "checking", "checked", "done"])
    expect("result", last(found), (ALL, [], []))
    expect("lines received", found[0]["lines"], 8)
    expect("sentences", found[2]["sentences"], 4)
    expect("the date is worked out", found[-1]["reading"]["accepted"]["follow_ups"][0]["date"], "2027-01-10")
    expect("a calendar reminder", found[-1]["reading"]["accepted"]["medicines"][1]["reminder"], {"times": 1, "days": 7})
    expect("the note comes back with its lines", found[-1]["lines"], NOTE.splitlines())
    expect("the note reached Gemini", len(sent) == 1 and sent[0][1].endswith(NOTE), True)

    # A slow answer: each update must arrive while Gemini is still thinking, not all at the end.
    go = threading.Event()
    script[:] = [lambda: go.wait(10) and GOOD]
    link, reply = request(json.dumps({"note": NOTE}))
    early = [json.loads(reply.readline())["stage"], json.loads(reply.readline())["stage"]]
    expect("updates arrive before the answer", (early, go.is_set()), (["received", "asking"], False))
    time.sleep(1.2)
    go.set()
    rest = [json.loads(line) for line in reply.read().splitlines()]
    link.close()
    expect("nothing claimed to be finished early", rest[0]["stage"], "answered")
    expect("the wait is measured", 1 <= rest[0]["seconds"] < 5, True)

    # Busy models, each named.
    found = updates(NOTE, [BUSY, SLOW, GOOD])
    expect("busy models", stages(found)[:7], ["received", "asking 0", "no_answer 0", "asking 1", "no_answer 1", "asking 2", "answered 2"])
    expect("why", [u["why"] for u in found if u["stage"] == "no_answer"], ["was busy", "took too long"])
    found = updates(NOTE, [LIMIT, "{", GOOD])
    expect("other reasons", [u["why"] for u in found if u["stage"] == "no_answer"],
           ["has reached its limit for now", "sent an answer that couldn't be read"])

    # Failures stop where they happen, and nothing after them is claimed.
    found = updates(NOTE, [BUSY, BUSY, BUSY])
    expect("no model answers", (stages(found)[-1], "answered" in str(stages(found))), ("failed", False))
    expect("and says so", found[-1]["error"], "The AI did not answer. Wait a minute, then try again.")
    found = updates(NOTE, [APIError(400, f"bad key, and {SECRET}")])
    expect("a bad key", (stages(found), found[-1]["error"].startswith("Gemini refused")), (["received", "asking 0", "failed"], True))
    expect("no connection", updates(NOTE, [type("ConnectError", (Exception,), {})(SECRET)])[-1]["error"].startswith("Can't reach Gemini"), True)
    expect("no key", updates(NOTE, [ValueError("No API key was provided.")])[-1]["error"].startswith("There is no Gemini key"), True)
    real, own_note.checker.check = own_note.checker.check, lambda *_: 1 / 0
    expect("a crash in the check", stages(updates(f"{SECRET} at home", [GOOD]))[-1], "failed")
    own_note.checker.check = real

    # A second try, only when one happens.
    found = updates(NOTE, [answer([STOP, SHORT], [SEE], [HELP]), answer([TAKE])])
    expect("a second try", stages(found), ["received", "asking 0", "answered 0", "checking", "checked", "second", "asking 0", "answered 0", "second_checked", "done"])
    expect("what it was for", (found[5]["blocked"], found[5]["skipped"]), (1, 0))
    expect("it was fixed", last(found), (ALL[:1] + ALL[1:2] + ALL[2:], [], []))
    found = updates(NOTE, [answer([STOP, SHORT], [SEE], [HELP]), answer([SHORT])])
    expect("still wrong, so still blocked", last(found)[1], [SHORT[3]])
    found = updates(NOTE, [answer([TAKE], [SEE], [HELP]), BUSY])
    expect("a second try that fails", stages(found)[-4:], ["asking 0", "no_answer 0", "second_failed", "done"])
    expect("the skipped line is still shown", last(found)[2], [STOP[2]])

    # Dates: never guessed.
    for first in ("", "Discharged today\n", "Discharge date: 03/04/2026\n", "Date: 2026-12-27\n"):
        reading = updates(first + SEE[0], [answer(follow_ups=[SEE])])[-1]["reading"]
        expect(f"no date from {first!r}", (reading["discharged"], reading["accepted"]["follow_ups"][0]["date"]), (None, None))

    # No instructions: the words come back as they are.
    found = updates("The weather is nice.", [answer(), answer()])
    expect("nothing to explain", last(found), ([], [], ["The weather is nice."]))
    # A short line inside a longer one isn't mistaken for it.
    found = updates("Rest\nRest at home.", [answer(warnings=[("Rest at home.", "Rest at home."), ("Rest", "Rest.")])])
    expect("the right lines", [i["lines"] for i in found[-1]["reading"]["accepted"]["warnings"]], [[1], [0]])

    # The samples report the same stages. A saved answer has none, because nothing was asked.
    def sample(replies, extra=""):
        script[:], sent[:] = replies, []
        link, reply = request(None, None, f"/api/live?note=note-3-gaps{extra}", "GET")
        found = [json.loads(line) for line in reply.read().splitlines()]
        link.close()
        return found
    IBU = answer([("Ibuprofen", "stop", "STOP ibuprofen.", "Stop taking ibuprofen.")])
    app.cache.clear()
    found = sample([BUSY, answer(), IBU])
    expect("a sample's stages", stages(found), ["received", "asking 0", "no_answer 0", "asking 1", "answered 1", "checking", "checked",
                                                "second", "asking 1", "answered 1", "second_checked", "done"])
    expect("its lines are counted as a typed note's are", found[0]["lines"], 10)
    expect("a sample's result", last(found)[0], ["Stop taking ibuprofen."])
    expect("a saved answer", (stages(sample([])), sent), (["done"], []))
    expect("planted mistakes don't ask again", (stages(sample([], "&plant=1")), sent), (["done"], []))
    found = sample([BUSY] * 3, "&fresh=1")
    expect("asked again, and failed, with the last answer to offer", (stages(found)[-1], found[-1]["saved"]), ("failed", True))
    expect("the saved answer survives that", stages(sample([])), ["done"])
    app.cache.clear()
    expect("nothing to offer the first time", sample([BUSY] * 3, "&fresh=1")[-1]["saved"], False)
    expect("a typed note is never kept", updates(NOTE, [BUSY] * 3)[-1]["saved"], False)
    expect("an unknown sample", status(None, None, "/api/live?note=x", "GET"), 404)
    app.cache.clear()
    go = threading.Event()
    script[:] = [lambda: go.wait(10) and answer(), IBU]
    link, reply = request(None, None, "/api/live?note=note-3-gaps", "GET")
    reply.readline()
    link.sock and link.sock.close()
    reply.close()
    link.close()
    go.set()
    for _ in range(50):
        if app.cache:
            break
        time.sleep(0.1)
    expect("a sample is finished and kept when the page moves on", list(app.cache), ["note-3-gaps"])

    # What the server turns away. None of it reaches Gemini.
    sent.clear()
    good = json.dumps({"note": NOTE})
    expect("a refused note", status(json.dumps({"note": f"{SECRET}?"})), 400)
    for label, body in [("broken", "{"), ("a list", "[]"), ("deep", "[" * 4000), ("not text", b"\xff\xfe"), ("nothing", "")]:
        expect(f"server refuses {label}", status(body), 400)
    expect("too big", status(json.dumps({"note": "a" * 20000})), 413)
    expect("a form from another site", status(good, "text/plain"), 415)
    expect("no type", status(good, None), 415)
    expect("another address", status(good, path="/api/read"), 404)
    expect("the old address", status(good, path="/api/check"), 404)
    expect("not by address", status(None, None, "/api/decode?note=x", "GET"), 404)
    raw = socket.create_connection(("127.0.0.1", port), timeout=10)
    raw.sendall(b"POST /api/decode HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: -5\r\n\r\n")
    expect("a length that isn't one", raw.recv(100).split()[1], b"411")
    raw.close()
    expect("nothing was sent to Gemini", sent, [])
    script[:] = [answer()] * 2
    widest = json.dumps({"note": ("\u2019ab " * NOTE_LIMIT)[:NOTE_LIMIT]})
    expect("a full box fits, however it is written", status(widest), 200)

    # The page stops waiting: no more models are asked.
    sent.clear()
    go = threading.Event()
    script[:] = [lambda: go.wait(10) and BUSY, BUSY, BUSY]
    link, reply = request(good)
    expect("the first model is asked", [json.loads(reply.readline())["stage"] for _ in range(2)], ["received", "asking"])
    reply.close()
    link.close()
    # These models answer at once, so let the first one answer only when the goodbye has reached the server.
    expect("the goodbye arrives", bool(select.select([server.latest], [], [], 10)[0]), True)
    go.set()
    for _ in range(50):
        if "no longer waiting" in printed.getvalue():
            break
        time.sleep(0.1)
    expect("stopped", "no longer waiting" in printed.getvalue(), True)
    expect("no more models are asked", len(sent), 1)
    updates(f"Take {SECRET} daily.", [answer(warnings=[(f"Take {SECRET} daily.", f"Take {SECRET}.")]), RuntimeError(SECRET)])
server.shutdown()
expect("the note is never printed", re.findall(f"{SECRET}|cetirizine", printed.getvalue(), re.I), [])
expect("the requests were printed", "POST /api/decode" in printed.getvalue(), True)

for name in ("own_note.py", "extract.py", "reader.py"):
    source = (app.HERE / name).read_text(encoding="utf-8")
    expect(f"{name} saves nothing", [w for w in ("open(", ".write(", "write_text", "logging") if w in source], [])

print("\n".join(failures) if failures else "All own-note checks passed.")
raise SystemExit(1 if failures else 0)
