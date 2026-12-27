# Design

For a stressed or older patient, and whoever is helping them, reading a hospital note. It should feel calm,
trustworthy and easy to read. In 10 seconds a visitor should see a hard note line, its plain version, and a wrong
sentence being blocked.

## One idea: checked copy
The page is a document that code has checked line by line, and the verdicts are visible. The page itself is dark green. What
matters sits on light cards: the note on the left, plain language on the right, and code's verdict for that line in the
margin between them. Everything about a line stays on that line: its plain version, its date, what is missing, and why it was
blocked.

## The marks
Code makes every verdict, and the page says so in plain words. A verdict is one bold word in the margin.

| Status | Margin | Plain side |
|---|---|---|
| Passed | "Passed", in dark text | The plain sentence, straight on the soft green card |
| Blocked | "Blocked", in red | A pink box with the note's own words, the reason, then the wrong sentence, 18px and struck through |
| Skipped | "Skipped", in red | A pink box with the note's own words |
| No source line | The same word | The message saying which line can't be found |

- The margin holds that one word, nothing else.
- Passed lines have no box, so problems stand out.
- Verdicts never look like a person made them: no signatures, initials, handwriting, stamps or ticks. The only ticks are on
  chosen buttons.

## Title page
- "Hospital discharge notes in plain language" is the largest text on the site, with "plain language" in marigold. The name
  stays in the bar at the top. Below it are what a discharge note is, what the site does with it, and the main button.
- From 1280px a light card beside the words shows one decoded line and one blocked line, so the idea is clear before
  scrolling. It leans 3 degrees. On smaller screens it comes after the button and is straight.
- The words on the card are fixed in `examples.ts` and never come from the AI. The blocked line shows the note's own words, and
  the wrong sentence is labelled as planted and struck through.
- A few small dots drift slowly in the empty strips above and below the words, never behind them.

## What is this website?
- Comes straight after the title page, for someone who has never heard of a discharge note. It says what the note is, shows
  one line beside its plain version on a light card, and lists what to do here. The words are fixed and never come from the AI.

## Opening
- PO, TID and x 5 days, each on its own mint card with its meaning underneath. The words are fixed in `examples.ts` and never
  come from the AI.

## Layout
- Two pages. The home page explains the idea and has everything that needs no AI. The live demo page is the only one that asks
  Gemini anything, and it shows one step at a time, so nobody has to scroll past what they aren't using.
- Every section has the same order: a heading at the left edge, a short intro if there is one, then the content. All of them
  share one left edge, one width and the same space above and below. Space separates them, never a line or a change of
  background.
- After the opening, a section leads to the live demo. One marigold button starts it with the guide, and one plain button
  starts it with your own note chosen. Its two example lines are fixed words, never an answer from the AI.
- A line of the demo (`line-grid`) has three columns from 900px: the note at 36%, a margin of 8rem, and plain language. The same
  card is used for the result, "Try to fool the checker" and the AI's own mistake.
- The note's words sit in mint boxes. The only words of ours on them are a label naming them, such as "The note says".
  Everything else, including "Now" and any message about the line, goes on the plain side.
- One list, grouped as Now, Follow-up, Get help if. Blocked lines stay in this list, not in a
  separate panel. Medicines to stop come first.
- Lines the AI skipped come before everything it explained. A skipped "STOP" is the worst thing to miss.
- The counts come first, then the lines. The patient's details move to the end of the note.
- Under 900px each entry is one stack that starts with the note line, then the verdict, then the plain side. A reason is never
  hidden behind a tap.
- The home page sections:
  - How it works: one line followed through four cards, The note, Gemini rewrites it, Python checks it and The verdict,
    with an arrow from each to the next. Side by side from 1152px, stacked below that. The first three are outlined. The Python
    card has a marigold edge, because code makes the verdict. The verdict card is soft green or pink. The verdict and reasons
    come from the checker each time, never from the page. Under them, one outlined card says what happens when a sentence is
    blocked, in three numbered steps.
  - Why this matters: each claim with its study details, then a large number beside a bar drawn to scale.
  - Try to fool the checker: a form with set choices and no text box, and the result on one card underneath. A wrong sentence
    that gets through is struck out, and the page says it is wrong and why. On small screens the result word stays at the
    bottom of the screen while choosing.
  - Planted mistakes: four cards, two by two. Each has the note's line in mint, the wrong sentence struck through in pink, and
    the rule it breaks.
  - The AI's own mistake: one line of the demo's card.
  - Dates: a calendar on a light card.
  - Limits: seven outlined cards, two by two. The last one fills its row.

## Live demo page
- The notice first, then a bar with the logo and name, "Live demo", "Guide" and "Back to home". On smaller screens the logo and
  name have their own row, which scrolls away. It opens in the same tab.
- Four steps: Choose a note, Decode, Result, Next steps. Wide screens show four pills: the current one is filled, reached ones
  are outlined and can be pressed, and the rest have a dashed outline. Phones show "Step 2 of 4" and a bar in four parts, and use
  the buttons on the page. The browser's Back button goes back one step.
- Nothing is sent to Gemini until "Decode this note" is pressed. Picking another note, or changing the text, locks the later
  steps, because the result no longer belongs to what is chosen.
- Choose a note: four outlined cards, three for the invented notes and one for your own. The chosen one is filled, with a tick and
  the word "Chosen". For your own note, an outlined card with a marigold edge comes before the box. It asks for a made-up note
  and says that Google gets the text.
- Decode: five live steps, like those in How it works: The note, Asking Gemini, Gemini answered, Python checks each line and
  Verdict. Side by side from 1280px, stacked below that. What is happening now, "Stop" and "See the result" stay above them. The
  result never opens by itself.
- Result: the title is the count, such as "3 passed, 1 blocked". "Blocked only" hides the lines that passed and says how many
  it hid. It appears only if something was blocked or skipped. If something was blocked, a short paragraph above the lines says
  what happens to it.
- Next steps: when on the left, what to do on a card beside it, in order. A date worked out by code is marigold. Without one it
  says "No date given" or "Timing not clear". Blocked steps are pink, and skipped lines come first, in a pink card. A follow-up
  with a date has a Google Calendar button. A regular medicine has one that opens a small form under it. The time boxes start empty, because the note gives no
  clock times. A medicine taken only if needed says why it has no button.
- To ask about: a light card beside the steps, made by code from what was blocked, what was skipped and what the note leaves out. It
  uses the note's own words, never the AI's wrong sentence, and adds no advice.
- With no clear discharge date the page says that no dates were worked out.
- Print: 12 point text on white, with the notice at the top and no buttons. Cards lose their fill and shadow and keep a thin edge. Boxes aren't split over two sheets. The
  counts are printed as plain numbers, so paper never catches one while it rolls.

## Guide
- Five short cards with Next, Back and "Skip guide". It opens from "Start the live demo" and from "Guide" in the bar.
- A dark card with a light green edge in the corner, or along the bottom on phones. A marigold ring with a dark band inside it
  marks the part it describes, so it can't be taken for keyboard focus. The page scrolls just far enough that the card doesn't
  cover that part. The page stays usable, so it isn't a modal.
- It never moves on by itself. It follows along when another step is opened. A card about something that isn't there yet says so.
- Escape closes it. The focus then goes to "Guide" in the bar.

## Details panel
- Selecting a sentence opens a shadcn/ui Sheet: from the right on wide screens, from the bottom on phones.
- The panel is dark green, like the page. It shows the status, then one card for each part: the source line in mint, what the AI
  wrote, and why it was blocked in pink.
- "What matched" appears only for sentences the API lists as accepted. For blocked sentences the panel says the app
  doesn't report whether the other checks passed. Skipped lines say nothing was checked.
- A blocked or skipped line shows the note's own words on the plain side too, in monospace.

## Waiting and errors
- While waiting, show what is really happening. Each step changes only when `app.py` reports it, never on a timer. No shimmer,
  progress bar or percentage. The seconds shown are the real time since the request was sent.
- Afterwards a line under the counts says which model answered, and how long Gemini and the check took.
- A step that hasn't happened has a dashed outline, softer text and the words "Not yet". The one under way has a thick marigold
  edge and "Happening now", a finished one has a thin edge and says "Done", and one that failed is pink and says "Stopped here"
  and why.
  Words and outlines say it as well as colour, and the softer text still has 4.5:1 contrast.
- If the key is missing or refused, or a package isn't installed, the error says so. Waiting wouldn't help.
- After "Ask the AI again", a line says whether the wording changed. Without it, the same words coming back look as if nothing
  happened.
- If Gemini doesn't answer, the steps stop where it happened and say why, with "Try again". If `app.py` still has an earlier
  answer to that sample, "Show the last answer" opens it, and the result says that it is an earlier one.

## Colour
All of these are tokens at the top of `index.css`. Never type a colour into a component.

| Name | Value | Use |
|---|---|---|
| Ink | `#10231b` | The page, and text on light cards |
| Deep | `#0c1b15` | The notice, outlined cards, the guide |
| Glow | `#2b6a4f`, at 75% at most | One soft light in a section |
| Light | `#fbfcf8` | Text on dark green |
| Mint | `#c9e9d6`, edge `#8fc2a6` | The note's own words. On dark green, also intros, labels and small print |
| Soft green | `#f4faf6` to `#e3f2e9`, flat `#ecf6f0`, edge `#f9fdfa` | Light cards, and chosen buttons on dark green |
| Pink, red | `#fcebe8`, `#a3271c` | Blocked or skipped items and errors. Nothing else |
| Marigold | `#ffb930` | Main buttons, one phrase or number in a section, and the edge of the current step |
| Yellow | `#ffe27a` | On light cards: source highlights and dates worked out by code. Nothing else |
| Secondary text | `#3f5249` | On light cards |
| Edges | `#4c7d66` | Outlined cards on dark green, and controls on light cards |
| Controls | `#8fc4a9` | Edges of buttons and fields on dark green, where `#4c7d66` is too faint |

- Never red text on dark green. Never mint or marigold text on a light card.
- Every light surface uses `card`, `card-note` or `card-blocked`. Each sets the text colour, the controls and the fonts for what
  is inside it, so nothing is inherited from the dark page.
- Outlined cards have a solid fill, so the glow stays out from behind the words.
- The glow fades to nothing inside its own box, so no edge shows. Marigold text on it still has 4.79:1. Stronger would fail.
- Things you can press are pills, or have an underline.
- A source highlight marks words in the note that a blocked sentence got wrong or left out.
- While a sentence is hovered, tapped or focused, its whole source line turns yellow and is underlined. Words behind a
  block are then bold with a thicker underline, so they still stand out. The other lines go down to 85%, but not on touch.
- Yellow is never the only cue. Highlighted words are also bold or underlined.
- Words that have a partner on the other side share a thin grey-green underline: solid where the words changed, such as
  PO and "by mouth", and dotted where they are the same, such as 500 mg. It is a quiet cue, never yellow.
- Pointing at, tapping or tabbing to one of those words picks out the pair, in place of the whole line. The note's words
  turn yellow with a thick underline. The plain words turn white on ink. Neither changes the width, so nothing moves.
  Pairs come from fixed lists in code. If a word could match two places, it isn't linked.
- Never rely on colour alone. Blocked lines say "Blocked", and warning signs sit under "Get help if".
- Text contrast is at least 4.5:1, measured where the glow is brightest and at the dark end of a card. Edges of controls and
  focus rings have at least 3:1.

## Type
Three families, each with one job:

- **On dark green:** Geist.
- **In soft green and pink boxes:** Funnel Display for headings and the plain sentence, Funnel Sans for the rest. The card sets
  them, so a component never names a font.
- **The hospital's words, everywhere:** Geist Mono, including the note box in "Decode your own note".

Funnel has no slashed zero, so in a dose its 0 could pass for an O. The boxes take only the digits 0 to 9 from Geist (`Digits` in
`index.css`). Geist's slashed zero (`ss09`) and its capital I with bars (`ss05`) are always on. The CSS `font` shorthand
switches them off, so never use it. Smaller copies of Geist leave these out. `geist.woff2` is the full file from Vercel's `geist`
package: keep it.

| Role | Size | Weight, line height |
|---|---|---|
| Title | 42 to 84px | 650, 1.04, letters 3.5% closer |
| Section heading | 36 to 56px | 650, 1.1, letters 3% closer |
| Study number | 72 to 112px | 650, 1, letters 4% closer |
| Shorthand cards | 40 to 56px | 600, 1.1, Geist Mono |
| Section intro | 20 to 23px | 400, 1.5 |
| Card heading | 22 to 26px | 650 in Geist, 600 in Funnel, 1.3 |
| Plain sentence | 24 to 27px | 600, 1.3 |
| Body | 20px | 400, 1.5 in Geist, 1.55 in Funnel |
| Labels, buttons, notes, small print | 18px | 400 to 700, 1.5 to 1.6 |

Nothing is smaller than 18px. Sizes use `rem`, so browser text settings work. Running text is at most 46rem wide.

A blocked sentence is never the largest text on its line. Wrong sentences are always struck through. Someone skimming must not read "Take ibuprofen" as advice.

## Space and corners
- Sections have 64px above and below on phones and 104px on wide screens (`py-section`).
- The page edge is 20 to 64px, and the content is at most 88rem wide (`px-side`).
- Everything is round. Cards use 28px corners, boxes inside them and text boxes 20px, highlights about a third of
  the text size. Buttons, the switch, date and time boxes and all bars have fully round ends. Buttons are at least 48px tall.
- Cards have one soft shadow under them. The light edge does most of the work, because a shadow barely shows on dark green.
- Only the notice and the bar at the top run from edge to edge.

## Logo
Uneven mint blocks, for the shorthand in a note, fit into one smooth marigold shape, for the plain sentence. It says that the two
match. It doesn't say that a sentence is right, so it has no tick.
- It stands to the left of the name in the bar of both pages, at 24px. Together they are one link to the top of the main page.
  That is the only place it appears on a page: don't repeat it above the heading.
- Draw it at 24px or a multiple of it, so the straight edges stay sharp. Don't tilt, stretch, animate or outline it.
- The two colours are for dark green only. On a light surface it sits on a dark green rounded tile, as in the browser tab, and
  in print it is one dark colour. Its marigold isn't counted as a section's marigold phrase.
- Screen readers skip it, because the name is always written beside it.

## Buttons
Main buttons are marigold with a soft gradient and a shadow under them. The others are outlined pills with a quieter version of
the same. The effect is written once (`lift` and `glint` in `index.css`) and used through `components/ui`.

| State | What it looks like |
|---|---|
| Hover | The shadow gets a little deeper, and one slanted band of light passes behind the label, once. An arrow slides 5px. The label stays still |
| Focus | A light ring around a dark one, so it shows on dark green, on light cards and beside marigold. It appears at once |
| Pressed | The whole button is 3.5% smaller while held |
| Chosen | One of several choices is filled and has a tick. Choices have the shadow and the press, but no band of light |
| Loading | After 0.2s the label says what is happening, such as "Checking…". More clicks do nothing |
| Not available | Dashed edge and softer label, with no shadow. It can still be reached with the keyboard |

Every button does something. "Clear" is not available while the note box is empty.

## Motion
One rule for all of it: shapes and lines move, words don't. A dose or date is covered or uncovered, and never slides, fades,
rolls or changes size. The one exception is a pressed button, which shrinks as a whole. Movement answers a click, a hover, a new
answer or, in one place, the scroll. The dots on the title page are the only thing that moves by itself.
The pills, sliding arrows, tight headings and stepped title were inspired by verseatile.live. The code, colours and layout are
this project's own.

- From the title page into the first section, on the home page only: the title page stays where it is, and a plain mint shape with
  a curved top rises over it. The first section follows with the same curve. The shape follows the scroll position, so it goes
  backwards too. The scroll is never locked, snapped or slowed, and it adds about 40% of a screen (30% on phones, half on very large ones). On a
  phone the title page stops only once its end has been seen. A browser without scroll-linked animation shows the shape at the
  normal scroll speed. It is off with reduced motion and in print. This is `rise`. Don't repeat it between other sections.
- A new result: the verdicts are all in before any is shown, and the page says so. They then appear one by one, each in the
  place already kept for it, so nothing moves. Going back to a result shows everything at once.
- Details: the panel is uncovered from the right, or from the bottom on phones, in 0.42s.
- Highlights appear at once.
- How it works: the three arrows are drawn in order when the sentence changes. The words are there from the start.
- Live steps: when a step is reported done, a slanted band of light crosses its box once, behind the words, and the arrow to
  the next one is drawn. It is a flat shape. If several finish together, the bands follow one another. This is `shine`, and it
  belongs to the live steps only.
- In text links, a thicker line is drawn along the underline on hover.
- Section links scroll smoothly. The bar at the top stays on screen and underlines the section being read.
- Only the counts in the title of a new result roll, once, from 0 (NumberFlow, 300ms). Screen readers get the final numbers
  only. Doses, dates and the study numbers never roll.
- With reduced motion all of this is off, the card on the title page is straight, and everything appears at once.
- Left out on purpose: a custom cursor, buttons that pull towards the pointer, blurred text and a loading screen. They make
  a page harder to use for someone who is stressed, older or has shaky hands.

## Words
- Short, plain sentences. Say who wrote what: the note, the AI, or code.
- Planted mistakes are always labelled as planted. The label goes with the wrong sentence, never directly above the
  note's own words, where it could seem to describe them. A blocked or skipped line still shows the note's own wording.
- "Passed" means quotes, numbers and key words matched. Never write "correct", "safe" or "verified", except to
  say that a pass doesn't mean a sentence is safe to follow.

## Avoid
Default shadcn/ui look, text under 18px, pale grey text, square corners, shadows, gradients or glow beyond the ones above,
glass, paper texture, badges, emoji, medical icons, uppercase labels, numbered sections, more than one marigold phrase in a
section (except one number for each study), lines or bands between sections, fading in on scroll, anything that moves by itself
beyond the title page, and red or yellow as decoration.
