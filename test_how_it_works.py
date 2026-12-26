"""Run with: .venv/bin/python test_how_it_works.py   (no API key needed)"""
import http.client
import json
import threading

import app
import how_it_works
from checker import check
from how_it_works import LINE, NOTE, SENTENCES, follow, parse

failures = []


def expect(label, got, wanted):
    if got != wanted:
        failures.append(f"{label}: got {got!r}, wanted {wanted!r}")


matching, planted = follow(0), follow(1)
expect("the line is in the sample note", f"- {LINE}" in NOTE["text"].splitlines(), True)
expect("the matching sentence passes", matching["problems"], [])
expect("the planted mistake is blocked", planted["problems"],
       ["Numbers left out: 24 hour, 4 dose", "Left out 'a maximum'.", "Left out 'only if needed'.", "Words left out: fever"])
expect("only the wrong one is labelled as planted", [s["planted"] for s in SENTENCES], [False, True])
known = [b["bad_output"].lower() for b in app.DATA["bad_outputs_the_checker_must_reject"]]
expect("the planted mistake is one of the project's own", planted["sentence"].lower() in known, True)

# The main demo runs check() on whole answers. Both ways must agree.
for one in (matching, planted):
    item = {"name": "Paracetamol", "action": "take", "quote": LINE, "plain": one["sentence"]}
    whole = check(NOTE["text"], {"medicines": [item], "follow_ups": [], "warnings": []})
    expect(f"same as the demo: {one['sentence']}", [r["problems"] for r in whole["rejected"]],
           [one["problems"]] if one["problems"] else [])

# The verdict comes from the checker each time. If the checker changes its mind, so does the page.
real, how_it_works.check_item = how_it_works.check_item, lambda *_: ["Changed."]
expect("the verdict isn't written down", follow(0)["problems"], ["Changed."])
how_it_works.check_item = real
page = (app.HERE / "frontend/src/components/how-it-works.tsx").read_text()
for words in (LINE, matching["sentence"], planted["sentence"], "leaves out", "4 doses"):
    expect(f"not typed into the page: {words}", words in page, False)

expect("a good pick", [parse("0"), parse("1")], [0, 1])
for bad in ("", "2", "-1", "01", " 1", "\u0661", "1,0", "Take 5 mg"):
    expect(f"refused: {bad!r}", parse(bad), None)


def ask_the_ai(*_):
    raise AssertionError("the example reached the AI")


app.read = ask_the_ai
app.Handler.log_message = lambda *_: None
server = app.ThreadingHTTPServer(("127.0.0.1", 0), app.Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
for path, status, answer in [
    ("/api/example?pick=0", 200, matching),
    ("/api/example?pick=1", 200, planted),
    ("/api/example", 200, matching),
    ("/api/example?pick=Take%205%20mg", 400, {"error": "Pick one of the two sentences."}),
]:
    link = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=10)
    link.request("GET", path)
    reply = link.getresponse()
    expect(path, (reply.status, json.loads(reply.read())), (status, answer))
    link.close()
server.shutdown()

if failures:
    print("\n".join(failures))
    raise SystemExit(1)
print("All how-it-works checks passed.")
