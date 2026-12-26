# Design

For a stressed or older patient, and whoever is helping them, reading a hospital note. It should feel calm,
trustworthy and easy to read. In 10 seconds a visitor should see a hard note line, its plain version, and a wrong
sentence being blocked.

## One idea: checked copy
The page is a document that code has checked line by line, and the marks are visible. The note is on the left, plain
language is on the right, and the marks sit in the margin between them. Everything about a line stays on that line: its
plain version, its date, what is missing, and why it was blocked.

## The marks
Code makes every mark, and the page says so in plain words. Marks are CSS and hand-written SVG.

| Status | Mark | Plain side |
|---|---|---|
| Passed | A thin, quiet line joins the two sides, with "Passed" | The plain sentence |
| Blocked | The line stops at a solid red bar as tall as the row, with "Blocked" | The note's own words, the reason, then the wrong sentence, 18px and struck through |
| Skipped | A red gap in the line, with "Skipped" | The note's own words |
| No source line | No join. The word stays | The message saying which line can't be found |

- The margin holds a mark and one word, nothing else.
- Passed marks stay quiet so that problems stand out.
- Marks never look like a person made them: no signatures, initials, handwriting, stamps or ticks.

## Title page
- "Discharge Decoder" fills the first screen on the note green, with what a discharge note is, what the site does with it, the
  main button and the notice. It is the largest text on the site.
- The heading, the text and the button sit together. From 1152px a rounded panel beside them shows one decoded line and one
  blocked line, so the idea is clear before scrolling. The words are fixed in `examples.ts` and never come from the AI. The
  blocked line shows the note's own words, and the wrong sentence is labelled as planted and struck through.
- On wide screens the title shrinks with the height of the window, so everything fits.
- It stays in place while the rest of the page slides up over it. On short screens it scrolls away as usual, so nothing is cut off.

## What is this website?
- Comes straight after the title page, for someone who has never heard of a discharge note. It says what the note is, shows
  one line beside its plain version, and lists what to do here. The words are fixed and never come from the AI.

## Opening
- PO, TID and x 5 days, each with its meaning directly underneath. After the title page this is the largest text. The words are fixed in `examples.ts` and never come from the AI.

## Layout
- Two pages. The home page explains the idea and has everything that needs no AI. The live demo page is the only one that asks
  Gemini anything, and it shows one step at a time, so nobody has to scroll past what they aren't using.
- On the home page a dark panel follows the opening and leads to the live demo. One marigold button starts it with the guide,
  and one plain button starts it with your own note chosen. Its two example lines are fixed words, never an answer from the AI.
- Wide screens, from 900px: note, margin and plain language, about 4:1:6. The margin is never under 8rem, so "Blocked"
  and "Skipped" fit. No shadows.
- Panels reach a little past the text inside them (`panel` in `index.css`), so the text still lines up with the page edge.
- The note is one unbroken green panel, or one per line on phones. The only words of ours on it are a label naming it, such as "Original note".
  Everything else, including "Now" and any message about the line, goes on the plain side.
- One list, grouped as Now, Follow-up, Get help if. Blocked lines stay in this list, not in a
  separate panel. Medicines to stop come first.
- Lines the AI skipped come before everything it explained. A skipped "STOP" is the worst thing to miss.
- The counts come first, then the lines. The patient's details move to the end of the note.
- Under 900px each entry is one stack that starts with the note line. Passed: plain sentence, then mark. Blocked or
  skipped: the status word comes first. A reason is never hidden behind a tap.
- Lower sections use the same columns but each has its own shape:
  - How it works: one line followed through four steps, The note, Gemini rewrites it, Python checks it and The verdict,
    with an arrow from each to the next. Side by side from 1152px, stacked below that. The Python step is the only dark
    one, because code makes the verdict. The verdict and reasons come from the checker each time, never from the page.
  - Why this matters: the claim and study details on the left, the study's figures as plain bars on the right.
  - Try to fool the checker: a form with set choices and no text box. The result underneath uses the same note, margin and
    plain columns as the demo. A wrong sentence that gets through is struck out, and the page says it is wrong and why.
    On small screens the result word stays at the bottom of the screen while choosing.
  - Planted mistakes: two by two. Each note line runs down into a red bar, with the wrong sentence struck through below.
  - The AI's own mistake: a dark panel.
  - Dates: a calendar.
  - Limits: each limit on the left, what it means on the right.

## Live demo page
- The notice first, then a bar with "Live demo", "Guide" and "Back to home". It opens in the same tab.
- Four steps: Choose a note, Decode, Result, Next steps. Wide screens show four pills: the current one is dark, reached ones
  are green and can be pressed, and the rest have a dashed outline. Phones show "Step 2 of 4" and a bar in four parts, and use
  the buttons on the page. The browser's Back button goes back one step.
- Nothing is sent to Gemini until "Decode this note" is pressed. Picking another note, or changing the text, locks the later
  steps, because the result no longer belongs to what is chosen.
- Choose a note: three green cards for the invented notes and a white one for your own. The chosen one has a thick outline and
  the word "Chosen". The request to use a made-up note, and that Google gets the text, come before the box.
- Decode: five live steps, like those in How it works: The note, Asking Gemini, Gemini answered, Python checks each line and
  Verdict. Side by side from 1280px, stacked below that. What is happening now, "Stop" and "See the result" stay above them. The
  result never opens by itself.
- Result: the title is the count, such as "3 passed, 1 blocked". "Blocked only" hides the lines that passed and says how many
  it hid. It appears only if something was blocked or skipped.
- Next steps: one line running down through time. Solid leads to a date worked out by code. Dashed, with a hollow dot, means
  the note gives no clear date. Skipped lines come before the line, in red. A follow-up with a date has a Google Calendar
  button. A regular medicine has one that opens a small form under it. The time boxes start empty, because the note gives no
  clock times. A medicine taken only if needed says why it has no button.
- To ask about: a list beside the line, made by code from what was blocked, what was skipped and what the note leaves out. It
  uses the note's own words, never the AI's wrong sentence, and adds no advice.
- With no clear discharge date the page says that no dates were worked out.
- Print: 12 point text on white, with the notice at the top and no buttons. Lines and boxes aren't split over two sheets. The
  counts are printed as plain numbers, so paper never catches one while it rolls.

## Guide
- Five short cards with Next, Back and "Skip guide". It opens from "Start the live demo" and from "Guide" in the bar.
- A dark card in the corner, or along the bottom on phones. A blue ring marks the part it describes, and the page scrolls just
  far enough that the card doesn't cover it. The page stays usable, so it isn't a modal.
- It never moves on by itself. It follows along when another step is opened. A card about something that isn't there yet says so.
- Escape closes it. The focus then goes to "Guide" in the bar.
- On dark panels the focus outline is white, because blue on dark green can't be seen.

## Details panel
- Selecting a sentence opens a shadcn/ui Sheet: from the right on wide screens, from the bottom on phones.
- It shows the status, the source line, who wrote the sentence, and why it was blocked.
- "What matched" appears only for sentences the API lists as accepted. For blocked sentences the panel says the app
  doesn't report whether the other checks passed. Skipped lines say nothing was checked.
- A blocked or skipped line shows the note's own words on the plain side too, in monospace.

## Waiting and errors
- While waiting, show what is really happening. Each step changes only when `app.py` reports it, never on a timer. No shimmer,
  progress bar or percentage. The seconds shown are the real time since the request was sent.
- Afterwards a line under the counts says which model answered, and how long Gemini and the check took.
- A step that hasn't happened has a dashed outline, softer text and the words "Not yet". The one under way has a thick
  outline and "Happening now", a finished one says "Done", and one that failed is red and says "Stopped here" and why.
  Words and outlines say it as well as colour, and the softer text still has 4.5:1 contrast.
- If the key is missing or refused, or a package isn't installed, the error says so. Waiting wouldn't help.
- After "Ask the AI again", a line says whether the wording changed. Without it, the same words coming back look as if nothing
  happened.
- If Gemini doesn't answer, the steps stop where it happened and say why, with "Try again". If `app.py` still has an earlier
  answer to that sample, "Show the last answer" opens it, and the result says that it is an earlier one.

## Colour
| Name | Value | Use |
|---|---|---|
| Ink | `#10231b` | Text, top notice, outlines, chosen buttons and links |
| Marigold | `#ffb930`, `#ffc95c` on hover | The main button only, always with an ink outline and ink words |
| Soft | `#3f5249` | Secondary text |
| Page | `#fbfcf8` | Page background and panels on green |
| Note | `#c9e9d6` | Title page, and behind the hospital's words |
| Join | `#4c7d66` | Lines that join the note to plain language |
| Linked | `#eef7f1` | The plain side while a line is hovered, tapped or focused |
| Focus | `#1c4a94` | Keyboard focus. Nothing else |
| Yellow | `#ffe27a` | Source highlights and dates worked out by code. Nothing else |
| Red | `#a3271c`, `#fcebe8` behind it | Blocked or skipped items, warnings and errors. Nothing else |

- Things you can press are pills with a 2px ink outline, or have an underline. The main button is filled
  with marigold, and the chosen one of several is filled with ink.
- A source highlight marks words in the note that a blocked sentence got wrong or left out.
- While a sentence is hovered, tapped or focused, its whole source line turns yellow and is underlined. Words behind a
  block are then bold with a thicker underline, so they still stand out.
- Yellow is never the only cue. Highlighted words are also bold or underlined.
- Words that have a partner on the other side share a thin grey-green underline: solid where the words changed, such as
  PO and "by mouth", and dotted where they are the same, such as 500 mg. It is a quiet cue, never yellow.
- Pointing at, tapping or tabbing to one of those words picks out the pair, in place of the whole line. The note's words
  turn yellow with a thick underline. The plain words turn white on ink. Neither changes the width, so nothing moves.
  Pairs come from fixed lists in code. If a word could match two places, it isn't linked.
- Never rely on colour alone. Blocked lines say "Blocked", and warning signs sit under "Get help if".
- Text contrast is at least 4.5:1.

## Type
Geist for everything the site says. Geist Mono only for the hospital's words, including the note box in "Decode your
own note". Geist's 0 and O look almost the same, so its slashed zero (`ss09`) and its capital I with bars (`ss05`) are always on.
Smaller copies of the font leave these out. `geist.woff2` is the full file from Vercel's `geist` package: keep it.

| Role | Size | Weight, line height |
|---|---|---|
| Opening shorthand | 18% of the width on phones, up to 120px | 600, 1 |
| Title page | Up to 21.6% of the width | 500, 0.88, letters 4.5% closer |
| Section heading | 32 to 48px | 500, 1.05, letters 3% closer |
| Plain sentence | 24 to 28px | 500, 1.3 |
| Smaller heading | 24 to 28px | 600 to 700, 1.3 |
| Body, notes, labels, buttons | 18 to 20px | 400 to 600, 1.55 |

Nothing is smaller than 18px. Sizes use `rem`, so browser text settings work. Lines stay under about 65 characters.

A blocked sentence is never the largest text on its line. Lower on the page, wrong sentences are always struck through. Someone skimming must not read "Take ibuprofen" as advice.

## Space and corners
- Steps: 4, 8, 12, 16, 24, 32, 48, 96px.
- Rows have 24px above and below, 16px on phones. Sections are 96px apart, 64px on phones.
- Everything is round. Large panels use 28px corners, boxes inside them and text boxes 20px, highlights about a third of
  the text size. Buttons, the switch, date and time boxes and all bars have fully round ends. Buttons are at least 48px tall.
- Only the notice, the bar at the top, the title page and the lines between sections run from edge to edge.

## Buttons
| State | What it looks like |
|---|---|
| Hover | Outlined pills fill with ink from the left. The marigold one turns a little lighter. An arrow slides 5px. The label stays still |
| Focus | A 3px blue outline |
| Pressed | The whole button is 3% smaller while held |
| Picked | A sample note pops to 5% larger and back, once. Never a button with a dose in it |
| Loading | After 0.2s the label says what is happening, such as "Checking…". More clicks do nothing |
| Not available | Grey label, but it can still be reached with the keyboard |

Every button does something. "Clear" is not available while the note box is empty.

## Motion
One rule for all of it: shapes and lines move, words don't. A dose or date is covered or uncovered, and never slides, fades,
rolls or changes size. Movement answers a click, a hover, a new answer or scrolling. The title page is the only thing that plays by itself.
The idea of columns came from mirkoromanelli.com. The pills, sliding arrows, tight headings and stepped title were
inspired by verseatile.live. The code, colours and layout are this project's own.

- Title page: dark columns open on the title once, in about 1.3s. Scrolling then brings the rest of the page up over it, and
  its top edge rises in round-topped columns.
- A new result: the verdicts are all in before any is shown, and the page says so. They then appear one by one, each in the
  place already kept for it, so nothing moves. Each line from the note is drawn as its verdict appears. Going back to a result
  shows everything at once.
- Details: the panel is uncovered from the right, or from the bottom on phones, in 0.42s.
- Picking a line darkens its join from the note towards the plain side. Highlights appear at once.
- How it works: the three arrows are drawn in order when the sentence changes. The words are there from the start.
- Try to fool the checker: the join is drawn from the note, then arrives or stops at the red bar. The word is there from
  the start.
- Live steps: when a step is reported done, a slanted band of light crosses its box once, behind the words, and the arrow to
  the next one is drawn. It is a flat shape, with no glow. If several finish together, the bands follow one another.
- Buttons fill from the left on hover. In text links, a thicker line is drawn along the underline.
- Scrolling draws the line in Next steps, and opens the top edge of the dark panel in columns. Neither covers any words.
- Section links scroll smoothly. The bar at the top stays on screen and underlines the section being read.
- Opening: scrolling to it runs a dark stretch down the short lines joining the shorthand to its meaning.
- Only the counts in the title of a new result roll, once, from 0 (NumberFlow, 300ms). Screen readers get the final numbers only.
- With reduced motion all of this is off and everything appears at once. Browsers without scroll-driven animation show the
  finished state.
- Left out on purpose: a custom cursor, buttons that pull towards the pointer, blurred text and a loading screen. They make
  a page harder to use for someone who is stressed, older or has shaky hands.

## Words
- Short, plain sentences. Say who wrote what: the note, the AI, or code.
- Planted mistakes are always labelled as planted. The label goes with the wrong sentence, never directly above the
  note's own words, where it could seem to describe them. A blocked or skipped line still shows the note's own wording.
- "Passed" means quotes, numbers and key words matched. Never write "correct", "safe" or "verified", except to
  say that a pass doesn't mean a sentence is safe to follow.

## Avoid
Default shadcn/ui look, text under 18px, pale grey text, square corners, shadows, gradients, glow,
glass, paper texture, badges, emoji, medical icons, uppercase labels, numbered sections, one coloured word in a headline,
fading in on scroll, auto-playing motion beyond the title page, and red, yellow or marigold as decoration.
