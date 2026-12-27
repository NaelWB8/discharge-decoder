# Discharge Decoder

Notes for AI coding tools and anyone else working on this repo. Start with `README.md`. The look and its rules are in `DESIGN.md`.

## Rules
- Never invent advice, dates or numbers. Code works out dates (`timeline.py`), never the AI.
- A blocked or skipped line must always still show the note's own words.
- Planted mistakes are always labelled as planted.
- Every claim must stay true: three invented notes, not reviewed by a clinician, no medical advice.
- Out of scope: database, logins, photo upload, handwriting, voice, real patient notes.

## Python
- `extract.py` asks the model, `checker.py` checks each sentence, `words.py` holds the shorthand and words that count as the same, `reader.py` gives the AI one second try, `timeline.py` sorts the steps and works out dates, `reminders.py` decides which medicines can go in a calendar, `challenge.py` runs the checker on "Try to fool the checker" sentences, `app.py` serves the page, `run.py` prints a live run of the three notes.
- Keep the model call in one function (`call_model()` in `extract.py`) so the provider can be swapped. It tries `gemini-3.8-flash`, then `gemini-3.1-flash-lite`, then `gemini-3.5-flash-lite`, because the first is sometimes overloaded.
- The key goes in `.env` as `GEMINI_API_KEY`. Never print or commit it.
- Use `.venv/bin/python`. Run every `test_*.py` except `test_key.py` after any change; none needs a key.
- The checker's rule: anything code can't account for blocks the sentence. In `words.py`, only join words that mean the same thing to a patient.
- `accuracy_cases.json` holds the expected answers for `test_accuracy.py`. Never change one to get a better score. `test_generated.py` catches rules that are too strict or too loose; run it after touching `words.py`.
- `KNOWN_MISS` in `test_accuracy.py` is the example of a miss on the page and in the README. If the checker learns to catch it, change all three.
- `challenge.py` takes choice numbers only, never text. Keep it that way: typed text belongs in `own_note.py`. The page and README say none of its 80 wrong sentences gets through, and `test_challenge.py` fails if that changes.
- `how_it_works.py` runs the checker on the two prepared sentences in "How it works". The page sends a choice number and never holds the line, the sentences or the reasons. `test_how_it_works.py` checks that.
- Progress is real: `call_model()` and `reader.read()` call `tell()` as each thing happens, `stream()` in `app.py` sends it as one line of JSON ("failed" also says if a sample's last answer is still there), and `lib/progress.ts` is the only thing that turns updates into steps. Never move a step on a timer. `/api/live` is for the samples and `/api/decode` for a typed note. `/api/read` gives the samples in one go, for the old page.
- `own_note.py` is "Decode your own note", the one place that takes typed text. The note goes to Gemini through `extract.py`, and nowhere else: never save it, print it (not even in an error message) or put it in an address. It turns away what `checker.py` can't judge, such as other alphabets, symbols it skips over, and very long words (which can hang the checker). It does the same to Gemini's sentences, and blocks a warning or follow-up that sits under a heading such as "Allergies" or "Stopped medicines". Keep those rules outside `checker.py`. `test_own_note.py` covers them and the server route with a stand-in for Google's package, and checks that the page's limit and example match.
- `api/index.py`, `vercel.json` and `requirements.txt` put the site on Vercel. It is the same server as `app.py`; Vercel serves `frontend/dist` itself. The live demo is closed in the EEA, the UK and Switzerland, because Google's terms ask for a paid key there. Set `GEMINI_PAID=1` in Vercel only if billing is on. The key goes in Vercel's settings, never in the repo. `test_vercel.py` checks this.
- `reminders.py` must recognise every word of the note's line, or the medicine gets no reminder. Never add a clock time: the note gives none, so the person picks it. Medicines taken only if needed never get one. `test_reminders.py` checks this.
- `test_notes.json` has three synthetic notes with the expected result, and four wrong sentences the checker must reject. Matching numbers alone won't catch every omission (see note-2).
- `MISTAKES` in the old page, `index.html`, repeats the checker's reasons. Update it if the messages in `checker.py` change.

## UI stack
- Vite, React, TypeScript and Tailwind in `frontend/`. Look and rules: `DESIGN.md`. `design/sample.html` is the sample for an earlier look, kept for the record.
- Base: shadcn/ui on Base UI, only button, switch, toggle group and sheet, restyled (`checkbox.tsx` is no longer used). Add a part only when a screen needs it.
- No other UI libraries except NumberFlow, for the passed and blocked counts only. Never use it for doses or dates, because rolling digits would briefly show wrong ones. All motion and all the marks are CSS and hand-written SVG. Don't add `motion`, GSAP or a smooth-scroll library.
- Text sizes under 18px are removed from the theme. `cn()` can drop one of the project's own text sizes when a text colour is passed with it, so inside `components/ui` write sizes as `text-[1.125rem]`.
- The page is dark green. Every light surface uses `card`, `card-note` or `card-blocked` from `index.css`, which set the colours, the controls and the fonts for everything inside. Never give something a light background on its own, or its text keeps the page's light colour.
- Never use the CSS `font` shorthand or name a font in a component. The shorthand switches off the slashed zero in doses, and the card picks the font.
- Develop: run `app.py`, then `npm run dev` in `frontend/`. Before committing: `npm test`, `npm run lint` and `npm run build`. `frontend/dist` is committed so judges need only Python.
- `app.py` serves the build at `/` and `/demo`, and the old page (`index.html`) at `/classic`. The old page also takes over if the build is missing.
- `src/lib/evidence.ts` turns the checker's messages into plain words and finds them in the note. Update it if messages or key words in `checker.py` change; unknown ones are shown as written.
- The API lists only what failed, so never show a blocked sentence's other checks as passed.
- `frontend/public/UI-LICENSES.txt` covers code copied from shadcn/ui. The build writes `LICENSES.txt` for npm packages.
- `components/check-result.tsx` shows the result for "Try to fool the checker". Buttons use the `pill`, `lift`, `glint` and `arrow` styles in `index.css`; their states are listed in `DESIGN.md`. `glint` is for buttons and `shine` is for the live steps: keep them apart.
- Two pages and no router: `main.tsx` picks `App.tsx` (home) or `LiveDemo.tsx` (`/demo`) by address, and `app.py` sends the same file for both. Only the live demo asks Gemini anything. Its address takes `?guide=1` and `?note=own`, never what was typed.
- `LiveDemo.tsx` holds everything the four steps share: the choice, the last run, and which step is open. The steps are `choose.tsx` (with `own-note.tsx`), `live-steps.tsx`, `result.tsx` (with `demo.tsx`) and `timeline.tsx`. A run counts only while its choice matches what is picked now. "Decode this note" always asks Gemini afresh.
- `logo.tsx` holds the logo, and the logo with the name as one link (`Brand`). The tab icon in `frontend/index.html` is the same mark on a tile: change both together.
- `title-cover.tsx` and `rise` in `index.css` make the mint shape between the title page and the first section. CSS does all the moving; the script only measures the title page and brings it back when the keyboard returns to its button. Don't add a scroll listener.
- `guide.tsx` is the pop-up guide. A card names its target by `data-guide`, and `index.css` draws the ring from `data-guiding`. Add both for a new card.
- `toAsk()` in `entries.ts` makes the "To ask about" list. It holds the note's own words and what `timeline.py` says is missing, never the AI's sentence.
- Print rules are at the end of `index.css`. Add `print:hidden` to anything that only makes sense on screen.
- Motion rules are in `DESIGN.md`: shapes move, words don't.
- `components/mark.tsx` is code's verdict for a line, in one word. It is red when blocked, so use it only on a light card. `line-grid` in `index.css` is the note, margin and plain language grid. Every section uses `px-side` and `py-section`, and at most one `glow`. Radii are `rounded-panel` and `rounded-box`.
- `components/live-steps.tsx` draws the five steps. The `shine` in `index.css` plays once, when a step is done.
- `linkWords()` in `evidence.ts` pairs words across a passed line, from its fixed lists. It skips anything that appears twice.
- `src/lib/examples.ts` holds the opening phrase, the decoded line on the title page, the two lines beside the live demo buttons (`test_app.py` runs the checker on the one marked "Passed") and the planted mistakes. A test compares the sentences with `test_notes.json`; the reasons are copied from `checker.py` by hand.
- The figures in `STUDIES` (`sections.tsx`) were checked against the papers. The README uses the same ones, so keep the study details in both, and never suggest those studies tested this app.
- `src/lib/calendar.ts` makes the Google Calendar links. They are plain links: no sign-in, no Google library, and nothing is sent until someone follows one. Every event starts with "Demo note", because the notes are invented.
- `toTimeline()` in `entries.ts` orders the demo's own entries for Next steps. Dates and gaps still come from `timeline.py`.

## Gemini terms that shape the design (https://ai.google.dev/gemini-api/terms)
- Free tier inputs may be used by Google and read by reviewers: synthetic notes only. The AI reads the samples and what is typed in "Decode your own note", which asks for a made-up note and says that people at Google may read it. Keep that warning above the box.
- No clinical use or medical advice: label it a reading demo.
- Users in EEA/UK/Switzerland require the paid tier: enable billing or keep the demo to video and repo.
- Developer must be 18+, app not aimed at under-18s.
