"""Run with: .venv/bin/python test_app.py   (no API key needed)"""
import contextlib
import http.client
import io
import json
import re
import threading

import app
from checker import check

failures = []


def expect(label, got, wanted):
    if got != wanted:
        failures.append(f"{label}: got {got!r}, wanted {wanted!r}")


class Refusal(Exception):  # like google.genai's APIError
    def __init__(self, code):
        super().__init__("error")
        self.code = code


server = app.ThreadingHTTPServer(("127.0.0.1", 0), app.Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
app.Handler.log_message = lambda *_: None


def page_says(error):
    def fail(_):
        raise error
    app.read, app.cache = fail, {}
    link = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=10)
    with contextlib.redirect_stdout(io.StringIO()):
        link.request("GET", "/api/read?note=note-1-clear")
        reply = link.getresponse()
        answer = json.loads(reply.read())
    link.close()
    expect(f"status for {error!r}", reply.status, 502)
    return answer["error"]


for label, error, words in [
    ("no key", ValueError("No API key was provided. Please pass a valid API key."), "There is no Gemini key."),
    ("wrong key", Refusal(400), "Gemini refused the request."),
    ("key not allowed", Refusal(403), "Gemini refused the request."),
    ("no package", ModuleNotFoundError("No module named 'google'"), "A Python package is missing."),
    ("busy", RuntimeError("No model answered. gemini: 503"), "The AI did not answer."),
    ("another fault", ValueError("something else"), "The AI did not answer."),
]:
    expect(label, page_says(error).startswith(words), True)


def page(address):
    link = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=10)
    link.request("GET", address)
    reply = link.getresponse()
    body = reply.read().decode()
    link.close()
    return reply.status, body


# The home page and the live demo are one built file. The page looks at the address to choose.
home = page("/")
expect("the home page", (home[0], '<div id="root">' in home[1]), (200, True))
expect("the live demo page", page("/demo"), home)
expect("the live demo page with the guide", page("/demo?guide=1"), home)
expect("the older page is still there", page("/classic")[1] == (app.HERE / "index.html").read_text(encoding="utf-8"), True)
expect("no other page", page("/demo/x")[0], 404)
built, app.DIST = app.DIST, app.HERE / "no-build"
expect("without a build, the older page stands in", page("/demo"), page("/classic"))
app.DIST = built
server.shutdown()

# The line in the home page's "live demo" panel says "Passed", so the real checker has to pass it.
examples = (app.HERE / "frontend/src/lib/examples.ts").read_text(encoding="utf-8")
quote, plain = re.search(r'PREVIEW = \{\s*note: "(.+)",\s*plain: "(.+)",', examples).groups()
item = {"name": "Omeprazole", "action": "take", "quote": quote, "plain": plain}
result = check(app.NOTES["note-3-gaps"]["text"], {"medicines": [item], "follow_ups": [], "warnings": []})
expect("the line in the panel passes", (len(result["accepted"]["medicines"]), result["rejected"]), (1, []))

if failures:
    print("\n".join(failures))
    raise SystemExit(1)
print("All app checks passed.")
