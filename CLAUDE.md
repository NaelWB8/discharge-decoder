# Discharge Decoder

Handoff from a planning chat on Fri 25 Dec 2026.

## Hackathon
- ForgeHacks December 2026: https://forgehacks-december-2026.devpost.com/ (rules at /rules). Track: AI for Social Good.
- Deadline: 27 Dec 12:00 PM ET = Mon 28 Dec 00:00 Jakarta time.
- Judged equally on: real-world impact; technical implementation and AI use (not just a wrapper); innovation; execution and completeness; presentation (video, README, write-up).
- AI coding tools are allowed. Project must be mainly built during the event. Code must be viewable by judges.
- Solo (don't rely on a teammate). About 10 hours of work with AI.

## What it does
Turns a typed (not handwritten) hospital discharge note into plain language a patient can follow.
1. Extract medicines (take/stop), follow-ups and warning signs, each with an exact source quote.
2. Check in code: quote exists in the note, numbers match, take/stop matches. Failures go to a visible "Rejected" panel.
3. Show plain version beside the original. (First demoable version.)
4. Next-steps timeline: now / on a date (code computes it from discharge date) / get help if / missing. Never invent advice.
5. Last, if time: Spanish, using only vetted phrases from https://pharmacy.ca.gov/publications/translations.shtml. No match means keep English and say to ask a pharmacist. No Indonesian (no vetted set found).

Idea credit for README: the code-supplies-numbers filtering pattern is from Prakira, https://devpost.com/software/prakira

## Plan by hour
0-1 first API call; 1-4 extraction and checker; 4-6 side-by-side screen and Rejected panel; 6-7 timeline; 7-8.5 README, video, submit a first version; 8.5-10 Spanish and fixes, then update the submission.
Skip: database, logins, photo upload, handwriting, voice, real patient notes.

## Test data
`test_notes.json`: 3 synthetic notes with expected extraction and 4 bad outputs the checker must reject. Not reviewed by a clinician; say so in the README. Matching numbers alone will not catch omissions (see note-2).

## Setup
- Python, venv in `.venv`. Installed: google-genai, python-dotenv.
- The shell's `python` and `pip` point to a missing /opt/homebrew Python 3.11. Use `.venv/bin/python` and `.venv/bin/python -m pip`.
- Model: Gemini `gemini-3.8-flash` (free tier). Key goes in `.env` as GEMINI_API_KEY. `.env` is gitignored. Never print or commit it.
- Keep the model call in one function so the provider can be swapped.
- Status: key works. `extract.py`, `checker.py`, `run.py` run live on the 3 notes. On 25 Dec `gemini-3.8-flash` was overloaded (503/504), so `extract.py` falls back to `gemini-3.1-flash-lite`, then `gemini-3.5-flash-lite`. Side-by-side screen with Rejected panel done: `.venv/bin/python app.py`, http://localhost:8765 (`app.py`, `index.html`). Timeline done (`timeline.py`, no AI; `test_timeline.py`). `index.html` is now a one-page website (opening, live demo, planted mistakes, checks, dates, limits); its `MISTAKES` list repeats the checker's reasons, so update it if `checker.py` messages change; Public Sans embedded (licence in `OFL.txt`, credit it in the README). Code is on GitHub (private): github.com/NaelWB8/discharge-decoder; make it public before submitting. Next: more design feedback from Nael, then README and first submission. Video on hold until Nael says so.

## UI stack
Chosen by Nael on 25 Dec 2026. Redesign is on branch `react-frontend`, built in stages with Nael's approval after each.
- Vite, React, TypeScript and Tailwind in `frontend/`. Look and rules: `DESIGN.md`. Approved sample: `design/sample.html` (saved output, not live).
- Base: shadcn/ui on Base UI, only button, switch, toggle group and sheet, restyled (`checkbox.tsx` is no longer used). Add a part only when a screen needs it.
- No other UI libraries. Except NumberFlow, for the passed and blocked counts only (Nael, 25 Dec). Never use it for doses or dates, because rolling digits would briefly show wrong ones. Magic UI was dropped because CSS already does the highlight.
- Text sizes under 18px are removed from the theme. `cn()` drops `text-plain` or `text-headline` when a text colour is passed with it, so don't merge those.
- Develop: run `app.py`, then `npm run dev` in `frontend/`. Before committing: `npm test`, `npm run lint` and `npm run build`. `frontend/dist` is committed so judges need only Python.
- `app.py` serves the build at `/` and the old page (`index.html`) at `/classic`. The old page also takes over at `/` if the build is missing. If the new demo isn't better by Sat 26 Dec 18:00 Jakarta time, keep the old page.
- `src/lib/evidence.ts` turns the checker's messages into plain words and finds them in the note. Update it if messages or key words in `checker.py` change; unknown ones are shown as written.
- The API lists only what failed, so never show a blocked sentence's other checks as passed.
- `src/lib/examples.ts` holds the planted mistakes shown lower down. A test compares the sentences with `test_notes.json`; the reasons are copied from `checker.py` by hand.
- The figures in `STUDIES` (`sections.tsx`) were checked against the papers on 25 Dec. Reuse them in the README with the same study details, and never suggest those studies tested this app.
- `toTimeline()` in `entries.ts` orders the demo's own entries for Next steps. Dates and gaps still come from `timeline.py`.
- Done: the demo with loading and error states, next steps, README draft, and the sections below it (why it matters, planted mistakes, real AI mistake, dates, limits, footer with licences). Next: Nael's feedback, final test and polish, then submission.

## Gemini terms that shape the design (https://ai.google.dev/gemini-api/terms)
- Free tier inputs may be used by Google and read by reviewers: synthetic notes only. Public demo offers samples only, no paste box.
- No clinical use or medical advice: label it a reading demo.
- Users in EEA/UK/Switzerland require the paid tier: enable billing or keep the demo to video and repo.
- Developer must be 18+, app not aimed at under-18s.

## How to work with me
Direct answer first, plain words. Ask when something is unclear instead of assuming. Recommend one default. Ask before deleting, sending or publishing anything.
