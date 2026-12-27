"""The same server as app.py, for Vercel. vercel.json sends /api/... and /classic here, and Vercel serves the page itself.

Google's terms: people in the EEA, the UK and Switzerland may only be offered the Gemini API with a paid key
(https://ai.google.dev/gemini-api/terms). So the live demo is closed there, unless GEMINI_PAID=1 is set in Vercel.
The rest of the site needs no AI and is open everywhere.
"""
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import Handler  # noqa: E402

PAID_ONLY = set(
    "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE "  # EU
    "GF GP MQ RE YT MF AX "  # EU regions with a code of their own
    "IS LI NO CH GB".split())
ASKS_GEMINI = {"/api/live", "/api/read", "/api/decode"}

CLOSED = ("The live demo isn't available in your country, because Google's terms ask for a paid Gemini key there. "
          "\"How it works\" and \"Try to fool the checker\" on the home page still work.")
UNKNOWN = "The live demo is closed, because the site can't tell which country you are in. Google's terms depend on it."


def refusal(path, country):
    """Why this request may not reach Gemini, or None."""
    if urlparse(path).path not in ASKS_GEMINI or os.environ.get("GEMINI_PAID") == "1":
        return None
    if not country:
        return UNKNOWN
    return CLOSED if country.upper() in PAID_ONLY else None


class handler(Handler):  # Vercel looks for this name
    def do_GET(self):
        self.unless_refused(super().do_GET)

    def do_POST(self):
        self.unless_refused(super().do_POST)

    def unless_refused(self, answer):
        why = refusal(self.path, self.headers.get("x-vercel-ip-country"))  # set by Vercel, not by the visitor
        if why:
            self.close_connection = True  # a typed note is never read
            if urlparse(self.path).path == "/api/live":  # the page expects progress here, and shows its last line
                last = json.dumps({"stage": "failed", "error": why, "saved": False}) + "\n"
                return self.reply(200, last.encode(), "application/x-ndjson")
            return self.reply_json(403, {"error": why})
        answer()
