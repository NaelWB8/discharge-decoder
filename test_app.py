"""Run with: .venv/bin/python test_app.py   (no API key needed)"""
import contextlib
import http.client
import io
import json
import threading

import app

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
server.shutdown()

if failures:
    print("\n".join(failures))
    raise SystemExit(1)
print("All app checks passed.")
