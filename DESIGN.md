# Design

For a stressed or older patient, and whoever is helping them, reading a hospital note. It should feel calm,
trustworthy and easy to read. In 10 seconds a visitor should see a hard note line, its plain version, and a wrong
sentence being blocked.

## One idea
The page is split like a translation: the note on the left, plain language on the right. Everything about a line stays
on that line: its plain version, its date, what is missing, and why it was blocked.

## Layout
- The demo is the top of the page, straight after the headline.
- Two flat, full-width fields, 3:5, meeting on one seam. No cards or shadows around the demo.
- One list, grouped as Now, Follow-up, Get help if. Blocked lines stay in this list, not in a
  separate panel. Medicines to stop come first.
- Under 760px each note line sits directly above its plain version.
- On phones the passed and blocked count comes first, then the lines. The patient's details move to the end of the note.
  "Ask the AI again" sits below the note there, and pressing it moves back up to the result.
- Lines the AI skipped come before everything it explained. A skipped "STOP" is the worst thing to miss.
- Next steps comes straight after the demo: one line running through time, not a second comparison. It goes across on
  wide screens and down on phones. A solid line leads to a date worked out by code. A dashed line and a hollow dot mean
  the note gives no clear date. "Get help if" runs under the whole line. Skipped lines come before the line, in red.
- Sections below the demo must each have a different shape.
  Now: large statements with their evidence beside them on white, a table of planted mistakes, a dark band with the wrong sentence struck through, a calendar, then plain statements on white.

## Details panel
- Selecting a sentence opens a shadcn/ui Sheet: from the right on wide screens, from the bottom on phones.
- It shows the status, the source line, who wrote the sentence, and why it was blocked.
- "What matched" appears only for sentences the API lists as accepted. For blocked sentences the panel says the app
  doesn't report whether the other checks passed. Skipped lines say nothing was checked.
- A blocked or skipped line shows the note's own words on the plain side too, in monospace.

## Waiting and errors
- While waiting, show the real note and still, empty bars, and say the bars don't show how many sentences there will be.
  No shimmer, progress bar or percentage, because nothing is measured. Bars appear only after 250ms.
- Old counts are hidden while waiting. An error replaces them, says what is still on screen, and offers "Try again".

## Colour
| Name | Value | Use |
|---|---|---|
| Ink | `#16202e` | Text, top notice |
| Soft | `#435063` | Secondary text |
| Page | `#e9edf3` | Page background |
| Note | `#d5dce7` | Behind the hospital's words only |
| Paper | `#ffffff` | Behind plain language |
| Blue | `#1c4a94` | Things you can press, and keyboard focus |
| Yellow | `#ffe680` | Source highlights and dates worked out by code. Nothing else |
| Red | `#a3271c`, `#fcefed` behind it | Blocked items, warnings and errors. Nothing else |

- A source highlight marks words in the note that a blocked sentence got wrong or left out.
- While a sentence is hovered, tapped or focused, its whole source line turns yellow and its row turns `#edf3fc`.
  Words behind a block are then bold and underlined, so they still stand out.
- Shorthand and the plain words replacing it share a thin grey-blue underline. It is a quiet cue, never yellow.
- Never rely on colour alone. Blocked lines say "Blocked", and warning signs sit under "Get help if".
- Text contrast is at least 4.5:1.

## Type
Public Sans for everything the site says. System monospace only for the hospital's words.

| Role | Size | Weight, line height |
|---|---|---|
| Headline | 34 to 56px | 630, 1.08 |
| Section heading | 28 to 40px | 630, 1.2 |
| Plain sentence | 22 to 28px | 500, 1.35 |
| Group heading | 20px | 680, 1.3 |
| Body, notes, labels, buttons | 18px | 400 to 600, 1.55 |

Nothing is smaller than 18px. Sizes use `rem`, so browser text settings work. Lines stay under about 65 characters.

A blocked sentence is never the largest text on its line. Lower on the page, wrong sentences are always struck through. Someone skimming must not read "Take ibuprofen" as advice.

## Space and corners
- Steps: 4, 8, 12, 16, 24, 32, 48, 96px.
- Rows have 24px above and below, 16px on phones. Sections are 96px apart, 64px on phones.
- Buttons have 6px corners and are at least 48px tall. Fields and rows are square.

## Motion
- One effect, in the opening only: a dark stretch runs once along the line joining `PO TID x 5 days` to its plain
  version. The line itself is always there, so reduced motion loses nothing. It never repeats.
- The details panel fades in over 150ms. With reduced motion it appears at once.
- Highlights appear at once. Doses and dates never animate.
- Only the passed and blocked counts roll (NumberFlow, 300ms), when a new answer arrives. Screen readers get the final
  numbers only. With reduced motion they change at once.

## Words
- Short, plain sentences. Say who wrote what: the note, the AI, or code.
- Planted mistakes are always labelled as planted. A blocked or skipped line still shows the note's own wording.
- "Passed" means quotes, numbers and key words matched. Never write "correct", "safe" or "verified".

## Avoid
Default shadcn/ui look, text under 18px, pale grey text, cards inside cards, rows of three cards, shadows, gradients,
glow, glass, badges, emoji, stock medical icons, uppercase labels, auto-playing motion, and red or yellow as decoration.

## References
Relationships only, from the awesome-design-md library. No brand colours, fonts or layouts are used.
- IBM: flat layers separated by background colour, and one fixed set of spacing steps.
- NerdWallet: a clear jump from heading to 18px body with 1.5 line height, for people making a stressful decision.
