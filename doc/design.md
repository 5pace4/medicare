# Design system

Everything visual comes from `src/components/palette.ts` and `src/components/theme.ts`. Do not write hex colors, ripple colors or magic sizes in screens.

## Color roles (standard semantics)

| Role                                                         | Meaning in the app                        |
| ------------------------------------------------------------ | ----------------------------------------- |
| `primary`                                                    | Actions, selection, upcoming doses, links |
| `success` (green)                                            | Taken, complete day                       |
| `warning` (amber)                                            | Skipped, partially taken day              |
| `danger` (red)                                               | Missed, destructive actions               |
| neutral (`surface`, `surfaceAlt`, `border`, `textSecondary`) | Cards, dividers, secondary text           |

Each role has a strong color and a `*Soft` tint for backgrounds. Light and dark palettes define the same keys; a unit test enforces it.

**Accessibility is tested:** `src/components/__tests__/palette.test.ts` fails if any text/background pair drops below WCAG AA (4.5:1), or if white details on a medicine color drop below 3:1. Change a color, run `npm test`.

Medicine colors (picker): blue, green, orange, red, purple, pink, sky, grey. They tag a medicine and are copied onto each dose so history keeps them.

## Components

`ui.tsx`: Text (title, heading, body, caption), Button (primary, secondary, ghost, danger; sm, md), Chip, Field, Card (raised), ProgressBar, Badge, Fab, IconTile, SectionTitle, ListRow + RowGroup (settings-style lists). Others: Header (circular chevron back button), TabHeader (the fixed band), HeroCard (progress ring), BigButton, OptionList (single-choice settings pages), DayStrip, MonthCalendar (history and date picker), DoseCheckRow, PillIcon (tinted tile + `FormGlyph`), Avatar, Segmented, SwipeToDismiss, UndoRow. Icons are line icons in `icons.tsx`, drawn with `react-native-svg` (MIT).

## Direction B (Care): header band, profile and look

- Neutral, slightly green-tinted surfaces, blue accent, big radii (`radius.lg` 24, `radius.xl` 28), hairline borders, soft shadows in light mode only, a floating pill tab bar.
- Every main tab starts with `TabHeader`, a **fixed band in the logo blue** (`band`, `#1570EF`; `onBand` text, a deep blue in dark mode). It is rendered once by `MainScreen` above the tab content, so it never scrolls; only the content under it does. It reaches up behind the status bar (insets applied inside the band; the root navigator frame adds no top padding) and has rounded bottom corners. The status bar icons are light while a tab is on top (`Navigator`).
- Content under the band starts with `spacing.md` of top padding so the first card or the day strip never touches the band.
- The avatar (`Avatar`, `onBand` = translucent white disc, white initials) sits on the **left** and opens Profile; it stays on all four tabs (the only way to Profile). No greeting anywhere. Today shows the date in small type over the first word of the profile name (the app name when none is set). The other tabs show the tab title beside the avatar.
- Today: `HeroCard` (progress ring 64dp, next dose, one big button), `DayStrip` (the selected day is a soft blue cell with a blue outline, never solid blue next to the band; the status dot keeps its own color: green complete, amber partial, red missed, blue today or upcoming), dose rows as checklist rows (`DoseCheckRow`: time pill, name, Skip link, round check).
- The first launch shows `WelcomeScreen` (name only, Skip allowed). Nothing asks for an account or a password, and the name never leaves the phone except inside a backup the person shares.
- Keep empty states to a picture and the button.

## Visit screens

- The visit page is an identity card: avatar, doctor, specialty, a trash button at the right of the doctor row (confirmation dialog), a tinted block with the state word, the date and the time large, facts (hospital with a smaller address line, phone) and soft quick actions Call (only when a phone number is saved), Share, Edit (short labels so three fit in a row). Share asks first whether to include the current medicines, since they may not be for the person the visit is for. Below the cards one row holds "Follow-up" and, while the visit is open, "Cancel visit"; a sticky big button marks it done or reopens it.
- A list of short items (symptoms, questions) is **one card with flat rows and thin dividers**, never a card per item, rows kept tight (about 44dp with the touch area extended to 48dp). Strength or status is a colored edge plus a word. Past about six rows the rest folds behind "Show all (N)", strongest first.
- A whole record (medicine, visit) is deleted only with its trash icon, which asks first with a Cancel / Delete dialog; it does not swipe. A visit can be deleted from the Visits list (trash icon on the card) without opening it. Only short list rows swipe, with Undo and no question.
- Deleting a row in such a list is a **swipe left or right** (`SwipeToDismiss` with a red backdrop and a spoken "Delete" action)., then shows "Removed … Undo" for six seconds (`useDeferredDelete`, `UndoRow`); the delete is only final after that. A one-line hint under the list says it is possible.
- Choosing one of a few options uses `Segmented` (dot, word, color). Long option lists scroll in a single row instead of wrapping into a block.
- Rarely used fields live behind a "More details" row that opens in place.

## Doctors (directory)

- Inside the Visits tab, chosen with a plain two-part switch (Visits | Doctors, `Segmented` with `dots={false}`).
- The first page is only the search box and the specialty cards. A list of doctors and the filters appear on **their own page** after a specialty is opened, never below the cards.
- One search box does it all: typing narrows the list and suggests hospitals and areas; a chosen hospital or area becomes a removable chip under the box. No separate field per filter. A yes/no filter ("Open today") is a chip.
- A doctor card has the same lines in the same order on every card: name; rank · specialty; degrees; badges (years of experience, open today); hospital · area; chamber days and time.
- Suggestions while typing show what kind of thing each is (Doctor, Specialty, Hospital, Area) and rank names that start with the text first.
- While the data is made up, a warning-colored banner says so on every Doctors screen.

## Layout language

- Surfaces are rounded cards (`radius.lg` = 22) with a soft shadow in light mode (`useRaised`, the `shadow` palette role). Dark mode uses borders and tone instead, because shadows disappear there.
- Course length: Ongoing, quick day counts, a typeable number of days, or a picked end date. The form never guesses a date; "Ends on" always states the last day, and medicine cards show "Until <date>" or "Course finished".
- Today order: upcoming doses by time of day, then Missed (red-highlighted), then Completed. The add button is a round + at the bottom right on both Today and Medicines.
- Today opens with a hero card (primary blue, green when every dose is taken) showing progress and the next dose. Open doses are full cards with Taken/Skip; finished doses collapse to one line.
- Medicines are tappable cards (tap = edit) with the dose times as small chips and a trash button (confirmation dialog).
- The add/edit form keeps its Save button in a sticky bar so it is always reachable.
- Settings is a list (Backup & restore, Language, Theme, Reminders, About); each row shows its current value and opens its own page. A warning dot on a row means it needs attention (reminders off, backup overdue). Choice pages (language, theme, reminder lead time) apply immediately, no Save button.

Rules: touch targets at least 48dp, TalkBack labels on every control, status never by color alone (always text plus color).

## Language and theme

- Preferences (theme: system/light/dark; language: system/English/Bangla) live in the SQLite `settings` table, loaded before the first screen (`src/lib/preferences.ts`).
- Components must use `const t = useT()` from `@/lib/i18n`, never `i18n.t`, so they re-render on a language change.
- Dates use the app's own month/weekday names (`formatLocalDate`), digits go through `localizeDigits`. Intl is not used: the JS engine on the phone has no Bangla date data.
- To add a language: create `src/locales/<code>.ts` typed as `Translation` (the compiler lists missing keys), register it in `src/lib/i18n.ts`, add it to the Settings list.

## Logo

Two overlapping peaks drawn as pill-shaped strokes, reading as an "M"; the overlap has its own shade. Generated by `node scripts/generate-icons.js` (no dependencies). The app UI blue is `#1366E3`; the icon background uses the brand blue `#1570EF`.
