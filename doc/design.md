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

`ui.tsx`: Text (title, heading, body, caption), Button (primary, secondary, ghost, danger; sm, md), Chip, Field, Card (raised), ProgressBar, Badge, Fab, IconTile, SectionTitle, ListRow + RowGroup (settings-style lists). Others: Header (circular chevron back button), OptionList (single-choice settings pages), DayStrip, MonthCalendar (history and date picker), DoseRow, PillIcon, TimeStepper, SettingsButton, icons drawn with Views (no icon library).

## Header band and profile

- Every tab starts with `HeaderBand`: a primary-colored band with rounded bottom corners holding the avatar (opens Profile), "Good morning," over the name, a tag pill (date or tab name) and the tab's one key number in large type with a line under it. Success green only when something is fully done (Today, all doses taken). No second hero card below it.
- Keep the band slim (about a fifth of the screen): key number 24sp, name 17sp, greeting and tag 12sp, progress bar 6dp, one line under the number. Anything that needs more room goes below the band, not in it.
- The band is pinned above the list and collapses with the scroll position (pass `collapse` from `useCollapsingHeader`; give the list `onScroll` and `scrollEventThrottle={16}`). Whatever must stay readable when collapsed (the key number) belongs in the always-visible part; the supporting line and bar fade out.
- The avatar (`Avatar`) is the initials of the person's name on a soft tint (translucent white on the band), a person glyph when there is no name. It replaces the old gear icon; settings live under Profile.
- The first launch shows `WelcomeScreen` (name only, Skip allowed). Nothing asks for an account or a password, and the name never leaves the phone except inside a backup the person shares.
- Keep the empty state to a picture and the button; the band already says "No medicines yet" and why.

## Visit screens

- A screen about one thing starts with a **hero** card (`VisitHero`): the state decides the color (primary, success, warning, gray for cancelled), a word pill repeats it, the key fact is large (the time). Quick actions are translucent pills on it (`HeroAction`); the main action sits right below as a normal button. Destructive actions go last, quiet.
- A list of short items (symptoms, questions) is **one card with flat rows and thin dividers**, never a card per item, rows kept tight (about 44dp with the touch area extended to 48dp). Strength or status is a colored edge plus a word. Past about six rows the rest folds behind "Show all (N)", strongest first.
- Deleting a row in such a list is a **swipe left or right** (`SwipeToDismiss` with a red backdrop and a spoken "Delete" action), followed by "Removed … Undo" for six seconds (`useDeferredDelete`, `UndoRow`); the delete is only final after that. A one-line hint under the list says it is possible.
- Choosing one of a few options uses `Segmented` (dot, word, color). Long option lists scroll in a single row instead of wrapping into a block.
- Rarely used fields live behind a "More details" row that opens in place.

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
