# Discharge Decoder

Discharge Decoder turns a typed hospital discharge note into plain language. AI writes each sentence, then code compares it with the note and blocks the ones that don't match.

Made for ForgeHacks December 2026, in the AI for Social Good track.

> **This is a reading demo with invented notes. It gives no medical advice.** Ask your doctor or pharmacist about your own care.

## The problem

- **Patients can leave without understanding.** In a US study of 395 patients aged 65 and over, about 96% said they understood why they had been in hospital. About 60% could accurately describe their diagnosis. ([Horwitz et al., 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3836871/))
- **Shorthand gets in the way.** In a US trial of 60 heart failure patients, those shown 10 common abbreviations understood 62% of them. Those shown the full words understood 95%. ([Trial in JAMA Network Open, 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9107024/))
- **AI rewriting needs checking.** Doctors reviewed 50 discharge summaries rewritten by AI. Of their 100 reviews, 18 raised safety concerns, mostly about things left out. ([Zaretsky et al., 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10928500/))

These studies didn't test Discharge Decoder.

## What it does

For the note line `Amoxicillin 500 mg PO TID x 5 days.`, it shows "Take Amoxicillin 500 mg by mouth 3 times a day for 5 days."

- **Side by side:** each line of the note sits next to its plain version. Hover, tap or use the keyboard to link the two, down to single words: pick "3 times a day" and `TID` lights up.
- **Blocked sentences stay visible:** you see the note's own words and the reason for the block.
- **Skipped lines stay visible:** if the AI leaves out an instruction, the app shows that line and says it was skipped.
- **Next steps:** what to do now, on which date, when to get help, and what the note doesn't say.
- **Try to fool the checker:** change a sentence using set choices, and the real checker tests it. One of the 80 wrong sentences gets through, and the page says why.
- **Planted mistakes:** a switch adds known wrong sentences, labelled as planted, so you can watch the checker block them.

## How it works

1. **Gemini reads the note** and returns medicines, follow-ups and warning signs. Each one comes with a quote from the note. ([`extract.py`](extract.py))
2. **Code checks every sentence.** There is no AI in this step. ([`checker.py`](checker.py))
   - The quote must be in the note.
   - Numbers and units must match in both directions.
   - Key words such as "stop", "only if needed", "a maximum" and "before" must match in both directions.
   - The medicine's name must be there, and take or stop must agree with the note.
3. **Code works out the dates** by counting from the discharge date, and lists what is missing. ([`timeline.py`](timeline.py))
4. **The page shows the result.** The app reports what failed, so the page never claims that a blocked sentence passed its other checks.

The checker compares the whole line that a quote comes from. If the AI trims "only if needed" off its quote, the sentence is still blocked.

### A real mistake it caught

During testing, Gemini 3.5 Flash-Lite wrote "Take 1 pill of Amoxicillin 500 mg by mouth 3 times a day for 5 days." The note never says how many pills to take, so the checker blocked it. That sentence is now one of the tests.

## Run it

You need Python 3 and a [Gemini API key](https://aistudio.google.com/apikey). It was tested with Python 3.14.

```bash
git clone https://github.com/NaelWB8/discharge-decoder.git
cd discharge-decoder
python3 -m venv .venv
.venv/bin/python -m pip install google-genai python-dotenv
```

Create a file called `.env` with your key:

```
GEMINI_API_KEY=your-key-here
```

Then start the app and open http://localhost:8765:

```bash
.venv/bin/python app.py
```

The built page is included, so you don't need Node. If the first Gemini model is busy, the app tries two others. The page names the model that answered.

### Tests

The Python tests need no key:

```bash
.venv/bin/python test_checker.py
.venv/bin/python test_timeline.py
.venv/bin/python test_challenge.py
```

To change the page, use Node 22 or later:

```bash
cd frontend
npm install
npm test
npm run build
```

## Limits

- **It can miss a change in meaning.** If the numbers and key words still match, a wrong sentence can pass, such as "for pain" where the note says fever. Always read the original line too.
- **It has only been tested on three invented notes.** No clinician has reviewed them.
- **It reads typed English notes.** It doesn't read handwriting.
- **You can't paste your own note.** The demo uses Gemini's free tier, where reviewers may read what is sent.

## Built with

Python's standard library, Google Gemini, React, TypeScript, Tailwind CSS, shadcn/ui on Base UI and NumberFlow. Claude Code was used to help write the code.

## Credits

- The idea of letting code supply the figures comes from [Prakira](https://devpost.com/software/prakira).
- The typefaces are Atkinson Hyperlegible Next and Mono, under the [SIL Open Font License](frontend/public/OFL.txt). The older page at `/classic` uses Public Sans, under the [same licence](OFL.txt).
- Licences for the bundled libraries are in [`LICENSES.txt`](frontend/dist/LICENSES.txt). The one for code adapted from shadcn/ui is in [`UI-LICENSES.txt`](frontend/public/UI-LICENSES.txt).
