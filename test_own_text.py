"""Run with: .venv/bin/python test_own_text.py   (no API key needed)"""
import contextlib
import http.client
import io
import json
import socket
import threading
import time

import app
import own_text
from own_text import LINE_LIMIT, PLAIN_LIMIT, WORD_LIMIT, Refused, compare

failures = []


def expect(label, got, wanted):
    if got != wanted:
        failures.append(f"{label}: got {got!r}, wanted {wanted!r}")


def outcome(line, plain):
    """'passed', the checker's problems, or the box that was refused."""
    try:
        return compare(line, plain)["problems"] or "passed"
    except Refused as e:
        return e.box


NOTE = "Metformin 500 mg PO BD with food."
GOOD = "Take metformin 500 mg by mouth twice a day with food."

# The two examples on the page. own-text.tsx has the same words.
expect("matching example", outcome(NOTE, GOOD), "passed")
expect("wrong example", outcome(NOTE, GOOD.replace("500", "50")),
       ["Numbers not in the note: 50 mg", "Numbers left out: 500 mg"])
page = (app.HERE / "frontend/src/components/own-text.tsx").read_text()
for words in (NOTE, GOOD, GOOD.replace("500", "50")):
    expect(f"on the page: {words}", words in page, True)
expect("the page's limits", f"line: {LINE_LIMIT}, plain: {PLAIN_LIMIT}" in page, True)

for line, plain in [
    ("Trimethoprim/sulfamethoxazole 960 mg BD", "Take trimethoprim/sulfamethoxazole 960 mg twice a day"),
    ("- Aspirin 75 mg OD", "Take aspirin 75 mg once a day"),
    ("STOP aspirin.", "Stop taking aspirin."),
    ("Return to ED if temp \u226538 C", "Go back to the emergency department if your temperature is 38 C or higher"),
    ("Don\u2019t drive for 2 weeks", "Do not drive for 2 weeks."),
    ("  Rest   at home ", "Rest at home"),
    ("\nRest at home\n", "Rest\nat home"),
]:
    expect(f"passes: {line!r}", outcome(line, plain), "passed")

for line, plain in [
    ("STOP aspirin.", "Take aspirin."),
    ("Do not drive.", "Drive."),
    ("Return if temp >38 C", "Return if temp <38 C"),
    ("Digoxin 125 \u00b5g OD", "Take digoxin 125 mg once a day"),
    ("Take \u00bd tablet daily", "Take 1 tablet daily"),
    ("Paracetamol 1 g PRN", "Take paracetamol 1 g."),
    ("Aspirin 75 mg OD", "<script>alert(1)</script>"),
]:
    expect(f"blocked: {plain!r}", isinstance(outcome(line, plain), list), True)

# Things checker.py alone would pass, or never finish. They must be turned away first.
for label, line, plain, box in [
    ("two medicines, one left out", "Aspirin 75 mg OD. Bisoprolol 2.5 mg OD.", "Take aspirin 75 mg once a day.", "line"),
    ("an allergy read as a medicine", "Allergies: penicillin", "Take penicillin", "line"),
    ("only a heading", "Meds:", "Take medicine", "line"),
    ("two lines", "Aspirin 75 mg OD\nRest", "Take aspirin 75 mg once a day", "line"),
    ("another alphabet", "\u670d\u7528\u963f\u53f8\u5339\u6797", "\u5403\u836f", "line"),
    ("another alphabet in the plain box", NOTE, "\u5403\u836f", "plain"),
    ("a letter that only looks English", NOTE, GOOD.replace("a", "\u0430"), "plain"),
    ("emoji", "\U0001f600", "\U0001f600", "line"),
    ("only symbols", "!!!", "!!!", "line"),
    ("only numbers", "500", "500", "line"),
    ("a doubt mark", "?DVT", "DVT", "line"),
    ("a sum", "Take 5+5 mg daily", "Take 5 5 mg daily", "line"),
    ("hidden characters", "Rest\u200b at home", "Rest at home", "line"),
    ("a null", "Rest\x00 at home", "Rest at home", "line"),
    ("empty line", "", GOOD, "line"),
    ("spaces", "  \n ", GOOD, "line"),
    ("empty plain", NOTE, "", "plain"),
    ("no line", None, GOOD, "line"),
    ("a number", 5, GOOD, "line"),
    ("a list", NOTE, ["x"], "plain"),
    ("long line", "a " * LINE_LIMIT, GOOD, "line"),
    ("long plain", NOTE, "a " * PLAIN_LIMIT, "plain"),
    ("one long word", "a" * (WORD_LIMIT + 1), GOOD, "line"),
    ("many long words", " ".join(["a" * WORD_LIMIT] * 3), GOOD, "line"),
    ("a long joined word", "a-" * 50, GOOD, "line"),
]:
    expect(label, outcome(line, plain), box)

# The slowest text that is let through. The checker's time doubles with every few letters in a word.
word = "a" * WORD_LIMIT
start = time.perf_counter()
compare(f"{word} {word}", f"{word} {word}")
took = time.perf_counter() - start
expect(f"slowest text took {took:.1f}s, under 5s", took < 5, True)

# The real server: what it accepts, and that it never prints the text.
server = app.ThreadingHTTPServer(("127.0.0.1", 0), app.Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
port = server.server_port


def send(body, kind="application/json", path="/api/check", method="POST"):
    link = http.client.HTTPConnection("127.0.0.1", port, timeout=10)
    link.request(method, path, body, {"Content-Type": kind} if kind else {})
    reply = link.getresponse()
    answer = reply.status, json.loads(reply.read())
    link.close()
    return answer


def ask_the_ai(*_):
    raise AssertionError("own text reached the AI")


app.read = ask_the_ai
SECRET = "zebrafinch"
printed = io.StringIO()
with contextlib.redirect_stdout(printed), contextlib.redirect_stderr(printed):
    good = json.dumps({"line": NOTE, "plain": GOOD})
    expect("server passes", send(good), (200, {"line": NOTE, "sentence": GOOD, "problems": []}))
    expect("server blocks", send(json.dumps({"line": f"Take {SECRET}", "plain": "Rest"}))[0], 200)
    status, data = send(json.dumps({"line": "", "plain": SECRET}))
    expect("server refuses", (status, data["box"]), (400, "line"))
    longest = json.dumps({"line": ("\u2019ab " * LINE_LIMIT)[:LINE_LIMIT], "plain": ("\u2019ab " * PLAIN_LIMIT)[:PLAIN_LIMIT]})
    expect("two full boxes fit", send(longest)[0], 200)
    for label, body in [("broken", "{"), ("a list", "[]"), ("deep", "[" * 4000), ("not text", b"\xff\xfe"), ("nothing", "")]:
        expect(f"server refuses {label}", send(body)[0], 400)
    expect("too big", send(json.dumps({"line": "a" * 9000}))[0], 413)
    expect("a form from another site", send(good, "text/plain")[0], 415)
    expect("no type", send(good, None)[0], 415)
    expect("another address", send(good, path="/api/read")[0], 404)
    expect("not by address", send(None, None, "/api/check?line=x", "GET")[0], 404)
    raw = socket.create_connection(("127.0.0.1", port), timeout=10)
    raw.sendall(b"POST /api/check HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: -5\r\n\r\n")
    expect("a length that isn't one", raw.recv(100).split()[1], b"411")
    raw.close()

    real, app.compare = app.compare, lambda *_: 1 / 0
    expect("a crash", send(json.dumps({"line": SECRET, "plain": SECRET}))[0], 500)
    app.compare = real
server.shutdown()
expect("the text is never printed", SECRET in printed.getvalue(), False)
expect("the requests were printed", "POST /api/check" in printed.getvalue(), True)

source = own_text.__file__ and open(own_text.__file__).read()
expect("own_text.py opens and prints nothing", any(w in source for w in ("open(", "print(", "write(", "genai", "extract")), False)

if failures:
    print("\n".join(failures))
    raise SystemExit(1)
print(f"All own-text checks passed. The slowest allowed text took {took:.1f}s.")
