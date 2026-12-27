# Discharge Decoder

![The title page: "Hospital discharge notes in plain language". A card beside it shows one line in plain language and one blocked sentence, labelled as a planted mistake.](docs/title-page.png)

<p align="center">
  <a href="https://discharge-decoder-eight.vercel.app"><img src="docs/badges/live-demo.svg" alt="Live demo: discharge-decoder-eight.vercel.app"></a>
  <a href="https://youtu.be/HLYXcI1OoJI"><img src="docs/badges/video.svg" alt="Demo video: watch on YouTube"></a>
  <img src="docs/badges/track.svg" alt="ForgeHacks December 2026: AI for Social Good">
</p>

**Demo video (3 minutes):** https://youtu.be/HLYXcI1OoJI

Discharge Decoder turns a typed hospital discharge note into plain language. AI writes each sentence, then code compares it with the note and blocks the ones that don't match.

Made for ForgeHacks December 2026, in the AI for Social Good track.

> **This is a reading demo with invented notes. It gives no medical advice.** Ask your doctor or pharmacist about your own care.

On the live site, the AI demo is closed in the EEA, the UK and Switzerland, because Google's terms ask for a paid key there. The rest of the site is open everywhere.

## The problem

- **Patients can leave without understanding.** In a US study of 395 patients aged 65 and over, about 96% said they understood why they had been in hospital. About 60% could accurately describe their diagnosis. ([Horwitz et al., 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3836871/))
- **Shorthand gets in the way.** In a US trial of 60 heart failure patients, those shown 10 common abbreviations understood 62% of them. Those shown the full words understood 95%. ([Trial in JAMA Network Open, 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9107024/))
- **AI rewriting needs checking.** Doctors reviewed 50 discharge summaries rewritten by AI. Of their 100 reviews, 18 raised safety concerns, mostly about things left out. ([Zaretsky et al., 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10928500/))

These studies didn't test Discharge Decoder.

## Who it's for

It's for patients going home from hospital, and the family members helping them. It shows the original line, the reason for each block and what the note leaves out, so they know what to ask a pharmacist or doctor. It hasn't been tested with patients.

## What it does

For the note line `Amoxicillin 500 mg PO TID x 5 days.`, it shows "Take Amoxicillin 500 mg by mouth 3 times a day for 5 days."

![The invented chest infection note beside its plain version. The amoxicillin line passed. A planted paracetamol sentence is blocked because it leaves out "only if needed", the limit of 4 doses in 24 hours and "fever". A paragraph above says what happens to a blocked sentence.](docs/demo.png)

*The note is on the left and plain language is on the right. The blocked sentence is a planted mistake, not one the AI wrote.*

- **Side by side:** each line of the note sits next to its plain version. Hover, tap or use the keyboard to link the two, down to single words: pick "3 times a day" and `TID` lights up.
- **Blocked sentences stay visible:** you see the note's own words and the reason for the block, and the page says [what happens next](#when-a-sentence-is-blocked). "Blocked only" hides the lines that passed.
- **Skipped lines stay visible:** if the AI leaves out an instruction, the app shows that line and says it was skipped.
- **How it works:** follow one line through four steps, from the note to the verdict. Switch between a matching sentence and a planted mistake, and the real checker decides each time.
- **Next steps:** what to do now, on which date, when to get help, and what the note doesn't say.
- **To ask about:** a list for your pharmacist or clinic, made by code from what was blocked, what was skipped and what the note leaves out. You can print it.
- **Google Calendar:** add follow-up dates and regular medicines, such as "3 times a day for 5 days". You choose the clock times, because the note doesn't give them. Medicines taken only if needed can't be added.
- **Try to fool the checker:** change a sentence using set choices, and the real checker tests it. It blocks all 80 wrong sentences you can make.
- **Live demo:** its own page, one step at a time: choose a note, decode it, read the result, then see the next steps. A short pop-up guide explains each step.
- **Decode your own note:** type or paste a whole made-up note and get the same result as the samples. The text is sent to Google Gemini. The app doesn't save it.
- **Live steps:** while Gemini works, the page shows what is really happening, such as which model is busy and which is being tried next. A step lights up only when the server reports it.
- **Planted mistakes:** a switch adds known wrong sentences, labelled as planted, so you can watch the checker block them.

| Follow one line to the verdict | Try to fool the checker |
|---|---|
| [![How it works: a planted mistake goes from the note to Blocked](docs/how-it-works.png)](docs/how-it-works.png) | [![Choosing 1000 mg where the note says 500 mg gets the sentence blocked](docs/fool-the-checker.png)](docs/fool-the-checker.png) |

[![Next steps: what to do now, a GP visit on a date worked out by code, and when to get help, with Google Calendar buttons. A list beside them shows what to ask about.](docs/next-steps.png)](docs/next-steps.png)

*Next steps, with a follow-up date worked out by code.*

## How it works

![Diagram of the app: a sample or typed note goes to Gemini, then code checks each sentence. Blocked or skipped lines get one second try. Passed, blocked and skipped lines then go to the date code and the page.](docs/architecture.png)

1. **Gemini reads the note** and returns medicines, follow-ups and warning signs. Each one comes with a quote from the note. ([`extract.py`](extract.py))
2. **Code checks every sentence.** There is no AI in this step. ([`checker.py`](checker.py))
   - The quote must be in the note.
   - Numbers, units and dates must match in both directions, and do the same job: "every 6 hours" isn't "for 6 hours".
   - Each dose must stay with its own time.
   - Key words such as "stop", "only if needed", "a maximum" and "before" must match, and so must how it's taken.
   - Every other word must match too, apart from small ones such as "the". Shorthand and everyday words for the same thing count as equal. The lists are in [`words.py`](words.py).
   - The medicine's name must be there, and take or stop must agree with the note and the heading above it.
   - Anything code can't account for blocks the sentence.
3. **The AI gets one second try** at anything blocked or skipped. It is used only if it passes the same check, and the page says when it happens. ([`reader.py`](reader.py))
4. **Code works out the dates** by counting from the discharge date, and lists what is missing. ([`timeline.py`](timeline.py))
5. **Code decides which medicines can go in a calendar**, from the note's own line. ([`reminders.py`](reminders.py)) The page then makes a link that opens Google Calendar with the event filled in. There is no sign-in, and nothing is saved until you press Save there.
6. **The page shows the result.** The app reports what failed, so the page never claims that a blocked sentence passed its other checks.

The checker compares the whole instruction that a quote comes from. If the AI trims "only if needed" off its quote, the sentence is still blocked.

### When a sentence is blocked

1. **Gemini gets one second try.** The new sentence is used only if it passes the same check.
2. **If it still doesn't match, it stays blocked.** You see the note's own words and the reason.
3. **It goes on the "To ask about" list.** You can print the list and take it to your pharmacist or clinic.

The app never corrects a sentence itself, because a wrong guess about medicine could cause harm. Planted mistakes are added after the second try, so they never get one.

### A real mistake it caught

During testing, Gemini 3.5 Flash-Lite wrote "Take 1 pill of Amoxicillin 500 mg by mouth 3 times a day for 5 days." The note never says how many pills to take, so the checker blocked it. That sentence is now one of the tests.

## Run it

**No Gemini key?** Get the code and, with only Python 3.11 or newer installed, run `python3 app.py` (`py app.py` on Windows). Then open http://localhost:8765. "How it works" and "Try to fool the checker" use the real checker and need no key. Only the live demo needs one.

For everything, including the live demo, you also need a [Gemini API key](https://aistudio.google.com/apikey). It was tested with Python 3.14.

[Google's terms](https://ai.google.dev/gemini-api/terms) say you must be 18 or over to use the Gemini API. If you offer the app to people in the EEA, the UK or Switzerland, you must use the paid tier.

**1. Get the code and install the two packages**

On Mac or Linux:

```bash
git clone https://github.com/NaelWB8/discharge-decoder.git
cd discharge-decoder
python3 -m venv .venv
.venv/bin/python -m pip install google-genai python-dotenv
```

On Windows, in PowerShell:

```powershell
git clone https://github.com/NaelWB8/discharge-decoder.git
cd discharge-decoder
py -m venv .venv
.venv\Scripts\python -m pip install google-genai python-dotenv
```

**2. Add your key**

In the `discharge-decoder` folder, next to `app.py`, create a file called `.env` with this line:

```
GEMINI_API_KEY=your-key-here
```

On Windows, check that Notepad didn't save it as `.env.txt`.

**3. Start the app**

On Mac or Linux:

```bash
.venv/bin/python app.py
```

On Windows:

```powershell
.venv\Scripts\python app.py
```

Then open http://localhost:8765 and press "Start the live demo". To stop the app, press Ctrl+C in the same window.

The built page is included, so you don't need Node. If the first Gemini model is busy, the app tries two others. The page names the model that answered.

### Tests

The Python tests need no key. On Windows, use `.venv\Scripts\python` instead of `.venv/bin/python`:

```bash
.venv/bin/python test_checker.py
.venv/bin/python test_timeline.py
.venv/bin/python test_reminders.py
.venv/bin/python test_challenge.py
.venv/bin/python test_reader.py
.venv/bin/python test_accuracy.py
.venv/bin/python test_generated.py
.venv/bin/python test_own_note.py
.venv/bin/python test_how_it_works.py
.venv/bin/python test_app.py
.venv/bin/python test_vercel.py
```

`test_accuracy.py` and `test_generated.py` measure the checker. They use invented lines, and none of this is the accuracy of the whole app, which also depends on the AI.

- `test_accuracy.py`: 186 invented sentences, 97 wrong and 89 right.
- `test_generated.py`: 5,000 lines with exactly one thing changed in each, and the same 5,000 unchanged.

The checker blocks every wrong sentence and passes every right one in both. The checker and these tests were written together, so expect it to do worse on real notes.

To change the page, use Node 22 or later:

```bash
cd frontend
npm ci
npm test
npm run lint
npm run build
```

## Limits

- **It can miss a change in meaning.** It compares words and doesn't understand them. If a note says swelling spreads "from foot to knee", a sentence saying "from knee to foot" still passes. Always read the original line too.
- **It can miss a swapped "and" or "or".** For a warning sign, "fever and rash" in the note can become "fever or rash" and still pass. That is allowed on purpose, because it means getting help sooner, but it says more than the note does. If a line already has an "or" in it, a second swapped word can also slip through.
- **It has only been tested on three invented notes and invented single lines.** No clinician has reviewed them.
- **It can block a good sentence.** Shorthand or wording it doesn't know is blocked, and you see the note's own words.
- **It reads typed English notes.** It doesn't read handwriting.
- **Your own note is sent to Google Gemini.** Use a made-up one: people at Google may read what is sent to its free tier, and the app can't tell if you type a real name. The app itself doesn't save or print the note.
- **"Decode your own note" takes up to 1,500 characters of plain English text.** It asks you to change symbols the checker can't read, such as "?" or "+". ([`own_note.py`](own_note.py)) "Passed" means the words and numbers matched. It doesn't mean the sentence is safe to follow.

## Built during the hackathon

All of it. Work started within the hackathon period, and no earlier code or designs were used.

## Built with

Python's standard library, Google Gemini, React, TypeScript, Tailwind CSS, shadcn/ui on Base UI and NumberFlow. Claude Code was used to help write the code and tests.

## Credits

- The typefaces are Geist and Geist Mono, under the [SIL Open Font License](frontend/public/OFL.txt), and Funnel Display and Funnel Sans, under the [same licence](frontend/public/FUNNEL-OFL.txt). The older page at `/classic` uses Public Sans, also under the [same licence](OFL.txt).
- Licences for the bundled libraries are in [`LICENSES.txt`](frontend/dist/LICENSES.txt). The one for code adapted from shadcn/ui is in [`UI-LICENSES.txt`](frontend/public/UI-LICENSES.txt).
