"""Run with: .venv/bin/python test_vercel.py   (no API key needed)"""
import json
import os
import sys
import threading
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE / "api"))
import app  # noqa: E402
import index  # noqa: E402

failed = 0


def expect(name, got, want):
    global failed
    ok = got == want
    failed += not ok
    print("ok  " if ok else "FAIL", name, "" if ok else f"\n     got  {got!r}\n     want {want!r}")


os.environ.pop("GEMINI_PAID", None)
app.read_note = lambda *a, **k: {"stand-in": True}  # nothing here asks Gemini
index.handler.log_message = lambda *a: None
server = ThreadingHTTPServer(("127.0.0.1", 0), index.handler)
threading.Thread(target=server.serve_forever, daemon=True).start()


def ask(path, country=None, note=None):
    headers = {"x-vercel-ip-country": country} if country else {}
    body = None
    if note is not None:
        headers["Content-Type"], body = "application/json", json.dumps({"note": note}).encode()
    request = urllib.request.Request(f"http://127.0.0.1:{server.server_port}{path}", body, headers)
    try:
        with urllib.request.urlopen(request, timeout=10) as answer:
            return answer.status, answer.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def status(*a):
    return ask(*a)[0]


def live(country=None):
    """What the last line of progress says. The page shows the reason that comes with "failed"."""
    last = json.loads(ask(LIVE, country)[1].splitlines()[-1])
    return last["stage"], last.get("error")


LIVE = "/api/live?note=note-2-jargon"
for country in ("SG", "US", "IN"):
    expect(f"the live demo is open in {country}", live(country), ("done", None))
for country in ("DE", "FR", "GB", "CH", "NO", "gb"):
    expect(f"the live demo is closed in {country}", live(country), ("failed", index.CLOSED))
expect("it is closed when the country isn't known", live(), ("failed", index.UNKNOWN))
expect("so is the older page's address", status("/api/read?note=note-2-jargon", "DE"), 403)
expect("so is a typed note", status("/api/decode", "GB", "A note."), 403)
for path in ("/api/notes", "/api/try?pick=0,0,0,0", "/api/example?pick=1", "/classic"):
    expect(f"{path} is open everywhere", status(path, "DE"), 200)
os.environ["GEMINI_PAID"] = "1"
expect("a paid key opens it in DE", live("DE"), ("done", None))
del os.environ["GEMINI_PAID"]

settings = json.loads((HERE / "vercel.json").read_text())
expect("Vercel serves the committed build", (HERE / settings["outputDirectory"] / "index.html").is_file(), True)

print("\nAll passed." if not failed else f"\n{failed} failed.")
sys.exit(bool(failed))
