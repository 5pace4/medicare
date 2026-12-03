# Backlog — upcoming features

Ideas not started. Move an item into `progress.md` (with a phase) when work begins. Items already listed in CLAUDE.md "Later" are repeated here only as one-liners.

Last updated: 2026-12-03

## Order of intent

| #   | Feature                                                  | Status                                   | Depends on                      |
| --- | -------------------------------------------------------- | ---------------------------------------- | ------------------------------- |
| 1   | Doctor and appointment reminders                         | Built on `feat/appointments` (changelog) | Phase 2 notifications           |
| 2   | **Doctor directory (Bangladesh hospitals)**              | Idea, research first (details below)     | 1 (for "save as appointment")   |
| 3   | Refill reminders and stock tracking                      | Idea                                     | Phase 2                         |
| 4   | **Medicine ordering (refill order)**                     | Idea (details below)                     | 3 (stock and low-stock trigger) |
| 5   | Multiple local profiles                                  | Idea                                     | Phase 3 backup format bump      |
| 6   | Adherence report export (PDF)                            | Idea                                     | History                         |
| 7   | App lock, widget, iOS, Wear OS                           | Idea                                     | See CLAUDE.md section 7         |
| 8   | **Custom alarm sound**                                   | Idea (details below), own branch         | Alarm reminders (built)         |
| 9   | **Family profiles** (promotes item 5)                    | Next, plan first (details below)         | Backup format bump              |
| 10  | **Health readings** (BP, sugar, weight)                  | Idea (details below)                     | 9 (per person), optional        |
| 11  | **My doctors** (saved doctors, link-out)                 | Idea (details below)                     | none                            |
| 12  | **Prescriptions and reports vault**                      | Idea (details below)                     | 9, backup size decision         |
| 13  | **Emergency card**                                       | Idea (details below)                     | 9                               |
| 14  | **Vaccination schedule** (children)                      | Idea (details below)                     | 9                               |
| 15  | **Automatic local backup**                               | Idea (details below)                     | Phase 3 backup                  |
| 16  | Grouped symptoms ("problems")                            | Idea, design mockup exists               | Visits                          |
| 17  | Health timeline per person                               | Idea                                     | 9, 10, 12                       |
| 18  | Online booking, video consult, lab and medicine delivery | **Out of scope** (see below)             | Needs a backend and partners    |

---

## Feature 2 — Doctor directory (Bangladesh hospitals)

### Goal

User picks their division, a disease or specialty, and optionally a hospital, and sees matching doctors with the information needed to book a visit: chamber days and hours, hospital contact, how to book. Starts with the top 10 hospitals in Bangladesh, expands later.

### Update 2026-12-03: bundled, not online

The owner now wants the doctor database **read-only and bundled inside the app**, built from several sources ("we have made a doctor database from different sources"), with no doctor-adding screen. This **replaces decisions 1 to 3 below for the first version**: no network code, no `INTERNET` permission, no ADR for the offline rule. The data pipeline is in [doctor-data-pipeline.md](doctor-data-pipeline.md); the layout is the Doctors page mockup (read-only). The online options below stay as a possible later step for fresher data.

### Owner decisions (2026-11-29)

1. **This feature is online.** The rest of the app stays offline.
2. **Doctor data is not stored on the phone.** No bundled dataset, no doctor table in SQLite, no backup of it. Data is fetched live so it is current and the phone's storage and memory are not used up.
3. **Only a short-lived cache** (a few minutes) so a brief connection drop does not blank the screen. The cache is in memory, size-capped, and gone when the app is closed.

These reverse a hard rule, so an **ADR is required before any code**, with these CLAUDE.md edits in the same change: Non-goals ("No server..."), the intro ("no network calls"), 4.4 (release manifest without `INTERNET`), and the "Never add networking code" working agreement. Until the ADR is accepted, everything below is a plan.

### The hard problem: where does live data come from?

The zero-cost rule (CLAUDE.md 1.1) bans paid backends and "free tiers that can lapse". Live data without our own server means the app talks **directly to each hospital's public source**. Research must answer, per hospital, which of these exists:

| Source type                                                                     | Real-time?                       | Cost                                      | Risk                                                                                                            |
| ------------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Public JSON/REST API (even undocumented, used by the hospital's own site)       | Yes                              | Free                                      | Can change without notice; check terms of use                                                                   |
| Server-rendered public doctor/schedule page                                     | Yes                              | Free                                      | HTML parsing breaks when the site is redesigned                                                                 |
| Hospital's booking app/site only (login, captcha, app-only)                     | n/a                              | n/a                                       | Not usable; link out instead                                                                                    |
| Our own server or serverless proxy                                              | Yes                              | Not zero-cost                             | Rejected by 1.1 unless the owner changes that rule                                                              |
| Firestore (Firebase Spark plan) holding the doctor data, see "Firestore option" | As fresh as whoever writes to it | Free within daily quota, no card on Spark | Firebase is named as banned in CLAUDE.md 1.1; quota can lapse for the day; still needs a data source to fill it |

So **"real time" is only as real as each hospital allows.** Expect a mix: some hospitals live, some only a published weekly schedule page, some link-out only. The UI must show, per doctor, where the data came from and when it was fetched ("Updated 2 min ago from squarehospital.com").

### Firestore option (raised 2026-11-29, not decided)

Idea: the owner keeps the doctor data in Firestore; the app reads it live. It would replace the per-hospital adapters with one reader, and moves the scraping/updating off the phone.

Facts (checked 2026-11-29 against [Firebase pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) and [Firestore quotas](https://docs.cloud.google.com/firestore/quotas); recheck before the ADR): Spark plan needs no payment method. Standard edition free quota is 1 GiB stored, 50,000 document reads/day, 20,000 writes/day, 20,000 deletes/day, 10 GiB egress/month, reset at midnight Pacific. Spark cannot be billed; over quota, requests fail until the reset.

What it does not solve:

- **It does not create real-time data.** Someone or something must write the doctors into Firestore. Manual entry by the owner, or a script the owner runs on their own PC (free), gives data as fresh as the last run. A scheduled scraper in Firebase (Cloud Functions) needs the paid Blaze plan, so it is out under the zero-cost rule.
- **Quota is shared by all users.** 50,000 reads/day is the total, not per user. A doctor list screen can read dozens of documents per search, so a few hundred active users could exhaust it by midday and the feature would be down for everyone until midnight Pacific (6 AM in Bangladesh). Reads must be designed small: one document per hospital or specialty holding the whole doctor array, so a search costs 1 to 2 reads, plus the in-memory cache.
- **Public data needs public-read rules.** Anyone with the project id can call the API directly and burn the quota (denial of the feature). App Check can limit this but needs the Firebase SDK and Play Integrity; verify it is free and workable before relying on it.
- **Privacy statement changes.** Requests go to Google servers (IP address, chosen specialty). Plain Firestore REST over `fetch` avoids bundling the Firebase SDK, analytics or tracking code; the native Firebase SDK adds several MB and needs `google-services.json`, against the 10 MB APK budget.
- **Policy conflict.** CLAUDE.md 1.1 lists Firebase and "free tiers that can lapse" as not allowed. Using Firestore means the owner changes that rule for this feature, in the ADR.
- "Deploy the app in Firebase" needs clarifying: Firebase Hosting serves web apps; an Android APK is not deployed there. Firebase App Distribution (free) can hand the APK to testers. Not part of this feature.

Unlimited reads (checked 2026-11-29): nothing free offers unlimited reads and writes on a real database. But users never write doctor data, only the owner does, so only reads must scale. Static files on a CDN scale reads at no cost:

- **Cloudflare Pages (Free):** requests to static files are unlimited ([limits](https://developers.cloudflare.com/pages/platform/limits)); 500 builds/month, 20,000 files, 25 MiB per file. Do not use Pages Functions: they share a 100,000 requests/day cap. Needs a free Cloudflare account, not an open-source service.
- **GitHub Pages:** soft limit 100 GB/month bandwidth, 1 GB site ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)); at about 200 KB per search that is roughly 500,000 searches a month. Repo is already public.
  Both: one JSON file per hospital, owner publishes by `git push`, app downloads with `fetch` and filters in memory. Freshness is "as of last publish" (can be minutes if the owner runs the update script), no per-user quota, no SDK, no query server. Recommended over Firestore for the zero-cost rule.

### Update pipeline (plan, if the static-files option is chosen)

Yes, a scheduled pipeline can refresh the lists. Shape:

1. **Trigger:** GitHub Actions `schedule` (cron) in a **separate public data repo** (for example `medicare-directory`), plus a manual "run now" button. A separate repo keeps data commits out of the app's history and serves its own Pages site. Public repos get free standard runners; verify at ADR time.
2. **Fetch:** one script per hospital (the same parsers as the adapters idea, run in Node, not on the phone). Hospitals with no machine-readable source are curated by hand: a JSON file in the repo edited through a pull request.
3. **Validate:** the shared Zod schema. Reject the whole hospital update if parsing fails or the doctor count drops by more than about 30% against the last good file (a site redesign must not wipe the list).
4. **Publish:** write `hospitals/<id>.json` with `fetched_at` and `source_url`; commit only when something changed; deploy to Pages (GitHub Pages, or Cloudflare Pages connected to the repo).
5. **Fail safe:** on any failure keep the last good file. The app shows its `fetched_at`, so staleness is visible, and warns when older than a threshold.

Gotchas to settle in the ADR:

- GitHub disables scheduled workflows in a public repo after 60 days without repo activity. A keep-alive step (a tiny commit, only when data changes does not count) or a manual re-enable is needed, and a failing run should notify the owner by email.
- Cron runs can start late and are not exact; fine for hourly or daily refresh, not for minute-level.
- Hospital sites may block cloud IPs or non-Bangladesh regions. If so, the Actions runner cannot fetch them; fallback is running the same script on the owner's PC with Windows Task Scheduler and pushing the result (PC must be on).
- Scraping needs each site's permission or at least clear terms and robots.txt compliance. Refresh at most a few times a day and send an honest User-Agent.
- Freshness is "as of last run", not true real time. Say so in the UI.

### Architecture (plan)

- **One adapter per hospital** in `src/features/directory/sources/<hospital>.ts`: `fetchDoctors(query) -> Doctor[]` plus a pure parser in `src/domain` (parse a saved sample response, so parsers are unit tested with fixture files and no network). Every adapter is isolated: one hospital breaking never breaks the others; its card shows "unavailable right now, call the hospital" with the hotline.
- **A small static registry** of hospitals (name, division, district, hotline, website, adapter id) ships in the app. It is tiny (10 rows), not doctor data. It powers the division and hospital filters and the link-out fallback, so those work offline.
- **Search runs on fetched results.** Division and hospital filters choose which adapters to call. Disease/specialty maps to a specialty through a small bundled keyword map (English and Bangla); the specialty is then used to query each hospital. No diagnosis, only "look under this specialty".
- **Cache:** in-memory `Map`, key = hospital + specialty, TTL 5 minutes, cap about 200 entries (evict oldest), never written to disk, cleared on app close. Serve stale only when offline and mark it "offline, showing results from N min ago". Nothing is saved to SQLite and nothing enters backups.
- **Network layer:** one wrapper `src/features/directory/http.ts` using core `fetch` (no new dependency). Timeout (10 s), response size limit, HTTPS only, no cookies, no custom headers that identify the user or device, honest generic User-Agent. All responses are untrusted: validate with Zod, drop records that fail, never execute or render raw HTML.
- **Rate and politeness:** fetch only on user action (open screen, change filter, pull to refresh), never in the background, debounce typing, respect robots.txt and each site's terms. This is also a courtesy: we are using their servers for free.
- **Permissions:** `INTERNET` is added. The release overlay (`plugins/release-no-internet.js`) and `npm run check:manifest` must be reworked to allow it, while still asserting no other network-related surprises. Play Data Safety wording changes if publishing to Play.

### Privacy (what still holds)

- No account, no analytics, no backend of ours. Nothing from the rest of the app (medicines, doses, notes) is ever sent anywhere.
- The only data leaving the phone is the request to a hospital site: the specialty or hospital the user chose, plus the IP address the phone always sends. State this plainly in Settings → About and the first-use screen of this feature ("Searching contacts hospital websites. Your medicines are never shared.").
- No location permission and no GPS. Division is a user-chosen setting.
- Add an **off switch** in Settings: "Doctor search (uses internet)". When off, the feature shows only the offline hospital list with phone numbers.

### Sub-features (build in this order)

1. **Research** (owner, outside the app). Choose the 10 hospitals by a written rule. For each, find the live source type (table above) and save sample responses as fixtures. See "Research checklist".
2. **ADR + manifest change.** Decide and document; update CLAUDE.md; rework the manifest plugin and check.
3. **Hospital registry and division filter.** Eight divisions: Dhaka, Chattogram, Rajshahi, Khulna, Barishal, Sylhet, Rangpur, Mymensingh. Default to the division saved in Settings (new setting). Works offline.
4. **First adapter end to end** (pick the hospital with the cleanest API): http wrapper, parser with fixtures, Zod validation, memory cache, loading/error/offline states.
5. **Specialty and disease search.** Keyword map (English and Bangla), no diagnosis wording.
6. **Doctor profile screen.** Name, designation, specialty, qualifications, hospital and branch, chamber days and times, fee if published, hospital phone and hotline, booking steps, source and fetched-at time.
7. **Make an appointment.** Call button (`tel:` intent, no permission) and copyable details. **Save as appointment** creates a reminder through Feature 1 (pre-filled doctor, hospital, next matching day; the user sets the time). Only the doctor name, hospital and time are copied into local data, because the user chose to save that appointment; this is the one place doctor data is stored, and it is the user's own appointment record.
8. **Remaining adapters**, one hospital at a time, each behind its own PR and fixtures.
9. **Later:** district filter, more hospitals, favorites stored as ids only (not doctor data), Bangla doctor names.

### Proposed response shape (in memory only; draft, evolve via ADR)

```
hospital   id, name_en, name_bn, division, district, address, phone[], hotline, website,
           source_type (api | page | link_out)
doctor     hospital_id, name, designation, specialties[], qualifications[],
           chamber[{ days[], from, to }], fee_bdt?, booking_note?, source_url, fetched_at
```

Chamber times are local wall-clock `"HH:mm"` and weekdays (same convention as CLAUDE.md 4.2). `doctor` exists only as a parsed in-memory object; there is no table for it.

### Research checklist (owner)

- Choose the top 10 by a stated, written rule (size, specialty coverage, spread across divisions) and record the rule. Do not rely on a ranking site alone.
- Cover several divisions, otherwise "search by division" returns empty for most users. If the top 10 are all in Dhaka and Chattogram, add one or two regional hospitals per other division as a second batch.
- Starting candidates, **unverified, from memory, confirm each**: Square Hospitals, United Hospital, Evercare Hospital Dhaka, Labaid, Popular Medical College Hospital, Ibn Sina, BSMMU (Dhaka); Chevron or Max Hospital (Chattogram); North Bengal or Rajshahi Medical College Hospital (Rajshahi); MAG Osmani Medical College Hospital (Sylhet).
- For each hospital record: the exact URL or endpoint that returns doctors and schedules, whether it needs login/captcha/app-only access, the response format, the filter parameters it accepts (specialty, name, day), and a saved sample response.
- Read each site's terms of use and robots.txt. If automated access is forbidden, mark the hospital `link_out` and do not build an adapter for it. When in doubt, ask the hospital for permission in writing.
- Note update behavior: does the schedule page change in real time or weekly?

### Non-goals for this feature

- No ratings, reviews, "best doctor" ranking or paid placement. Order results alphabetically or by hospital, never by implied quality.
- No medical advice, no diagnosis, no drug or dosage suggestions. The disclaimer from onboarding and Settings → About applies here too.
- No booking inside the app, no accounts, no server of ours, no paid or key-based services.
- No doctor data on disk, no background fetching, no sending anything about the user's medicines.

### Open questions

- Which 10 hospitals, by what rule? (research decides)
- For how many of them does a free, permitted, live source exist? If very few, is the feature still worth building, or should it be a hospital contact list with link-outs? Decide after research, before the ADR.
- Firestore (Spark, REST only, whole-hospital documents) vs static JSON on GitHub Pages vs direct-to-hospital adapters? Who writes the data, and how often?
- Is a free proxy of our own ever acceptable? (It would break 1.1 and the "no server" promise; default no.)
- TTL and cache cap: 5 minutes and about 200 entries are starting values; tune after the first adapter.
- Stale-serving when offline: show stale cached results marked clearly (leaning yes) or show nothing?
- ADR needed before building: "network use for the doctor directory": direct-to-hospital adapters, manifest change, privacy promise rewrite, cache policy, off switch.

### Definition of done (extra, on top of CLAUDE.md section 5)

- Each parser has fixture-based unit tests in `src/domain` (no network in tests); invalid or hostile responses are dropped, not rendered.
- Cache tests: TTL expiry, cap eviction, stale-when-offline marking, never persisted.
- Failure states shown for timeout, no connection, hospital down, parse failure; the rest of the app is unaffected.
- Registry, division filter and hospital phone numbers work in airplane mode.
- English and Bangla strings, palette roles only, 48dp touch targets, TalkBack labels.
- `check:manifest` updated and passing; no network calls outside `src/features/directory/`.
- APK size delta reported (expected near zero: no dataset, no new dependency).

---

## Feature 4 — Medicine ordering (refill order)

### Goal

When a medicine is running low, the user can prepare an order and send it to a pharmacy in a few taps, instead of retyping names and strengths. The app helps the user ask; it does not sell, price or deliver medicine.

### Tiers (build in order, stop at any tier)

**Tier 1 — Order list and share. Offline, no network, no new permission.**

1. Needs Feature 3 (stock count and low-stock state). Entry points: a "Running low" card on Today and Medicines, a refill reminder notification action, or "Order" on a medicine's screen.
2. **Order list screen:** pick medicines (low ones pre-ticked); for each: name, form, strength, quantity. Suggested quantity = doses per day from the active schedule times the number of days the user wants ("enough for 30 days"), computed locally, always editable. It is arithmetic, not a dosage recommendation.
3. **Send:** system share sheet (WhatsApp, Messenger, SMS, email, anything the user has) and "Copy as text". Plain readable text, Bangla or English following the app language.
4. **My pharmacy:** optional saved contacts (name, phone, notes). Buttons: Call (`tel:`), Message (`sms:` or WhatsApp link). These open the phone's own apps, so no `SEND_SMS` and no `INTERNET` permission. Stored in SQLite and included in backups.
5. **Mark ordered / Mark received:** "ordered on" silences the low-stock reminder; "received, add N" adds to stock. Keeps stock honest.

**Tier 2 — Link out to an online pharmacy. Needs an ADR (touches the offline promise only through the phone browser).**

- A short list of online pharmacies (name, website or app link) shown on the order screen; tapping opens the pharmacy's site or app. If the pharmacy supports a search URL, pre-fill the medicine name. No checkout, no login, no data sent by our app: only a link opens.
- Candidates (unverified, from memory; confirm they operate legally and have a stable link): Arogga, MedEasy, Lazz Pharma. Choosing who to list is a trust decision, so decide by a written rule (licensed, has a physical pharmacy license, no paid placement).

**Tier 3 — In-app checkout. Out of scope.** Payments, address book, delivery tracking, own pharmacy backend or accounts. Conflicts with the no-server, no-accounts, zero-cost rules and adds legal exposure. Revisit only with a new ADR.

### Rules and risks

- **Regulation:** Bangladesh pharmacies are licensed (Directorate General of Drug Administration, DGDA), and some drugs need a prescription. The app is not a pharmacy and must not claim to be. Get the legal position checked before Tier 2 and never start Tier 3 without it. Show the disclaimer: "The pharmacy decides what it can supply. Prescription medicines need a valid prescription."
- **No substitution advice:** no brand or generic suggestions, no price comparison, no "cheaper alternative". That needs a licensed drug database and counts as medical advice (CLAUDE.md non-goals).
- **Privacy:** an order list names medicines, which is health data. It leaves the phone only through the user's explicit Share or Send tap. Never logged, never in diagnostics, never sent by the app itself. The share text is shown for review before sending.
- **Prescription photos:** not stored by the app. If wanted later, the user attaches one from the gallery inside the share sheet; the app does not keep a copy.
- **Safety:** quantity is a suggestion; the screen says "check with your pharmacist".

### Data (draft, Tier 1)

```
pharmacies    id, name, phone, whatsapp (optional), notes, created_at, updated_at
medications   + last_ordered_at (nullable)
```

Order lists are generated on demand and not stored. Backup format bumps (v3) to include pharmacies and `last_ordered_at`; old files keep importing (CLAUDE.md 4.5).

### Open questions

- Is Tier 1 enough for the owner's use? It likely covers most of the value at near-zero cost.
- Which share text layout works for Bangladeshi pharmacists who read WhatsApp or SMS: one line per medicine ("Napa 500 mg tablet x 30") with or without the form? Try with a real pharmacist.
- WhatsApp link (`https://wa.me/...`) is a browser link, so it falls under Tier 2's ADR; plain `sms:` and the share sheet do not. Decide whether Tier 1 includes WhatsApp.
- Legal check for Tier 2: does merely linking to an online pharmacy create any obligation for the app?

### Definition of done (extra, on top of CLAUDE.md section 5)

- Quantity and days arithmetic in `src/domain` with tests (daily, every N days, weekdays, PRN excluded, ended courses).
- Share text builder tested in English and Bangla; no medicine name in logs.
- Works in airplane mode (Tier 1); no new permission in the manifest; `check:manifest` still passes.
- English and Bangla strings, palette roles only, 48dp touch targets, TalkBack labels.
- Backup v3 golden file; v1 and v2 files still import.

---

## Feature 8: Custom alarm sound (for "Ring reminders as an alarm")

Status: not started. Decided with the owner on 2026-11-29; build it on its own branch.

- **What:** a row "Alarm sound" under the alarm checkbox in Settings, Reminders. The default stays the bundled 60 second tone. Tapping the row opens Android's own alarm sound picker (the phone's alarm sounds plus audio files in the Alarms or Ringtones folders); "Use Medicare tone" resets it.
- **Length rule (owner):** the alarm lasts at most 60 seconds. A sound shorter than that plays **once** for its own length (the light version was chosen; repeating until 60 s needs an own alarm player, see below). A sound longer than 60 s is cut at 60 s by removing the reminder from the shade (the dose stays in Today).
- **Why not "upload any file":** the system plays channel sounds, and it often cannot read files in the app's private storage, so a copied file can go silent after a reboot. A sound from the system picker is readable by the system.
- **Needs:** a small local Expo module (Kotlin) to show the picker, create the alarm channel with any sound URI (expo-notifications only takes bundled sounds), check that a chosen sound still exists (fall back to the bundled tone if not, so an alarm is never silent) and an AlarmManager timer plus receiver that removes the notification after 60 s. A new channel id per sound (Android cannot change a channel's sound). The chosen sound stays out of the backup (the URI only means something on that phone).
- **Later, if wanted:** repeat a short sound until 60 s, like the Clock app. That needs an own alarm player (receiver, short foreground service looping the sound, own handling of Taken/Snooze/Skip and of reboots): a much bigger change to the reminder pipeline.

---

## Ideas inspired by DocTime-style apps (2026-12-03)

DocTime is a Bangladesh telehealth app: on-demand video, audio and chat consultations, doctor search by specialty, price and gender, medicine delivery, home lab tests, plus medicine and follow-up reminders, prescription history and family members (from its app-store listing; not checked beyond that). Medicare is a personal, offline, zero-cost tool, so the useful part to borrow is **the personal health record around the doctor visit**, not the marketplace.

### Out of scope (and why)

- **Booking, video or chat consultation, payments, lab-test booking, medicine delivery (item 18).** Each needs a company's server, doctors on the other side, payments and licences. That breaks the offline and zero-cost rules and is a business, not a feature. What stays possible is a **link-out**: a saved doctor or hospital can carry a phone number and a booking page, and the app opens the dialer or the browser. Opening a link does not need the `INTERNET` permission, so the offline promise holds.
- **Drug database, interaction checks, dosage advice** (CLAUDE.md non-goals).

### Suggested order

1. **Family profiles (item 9).** Fixes the mix-up that already happened (symptoms and the share summary landing on the wrong person) and unlocks 10, 12, 13, 14. Biggest change, so plan and ADR first.
2. **My doctors (item 11).** Small, offline, no new library. Makes the visit form faster and is the bridge to a future online directory (Feature 2).
3. **Automatic local backup (item 15).** Data loss is the app's main risk; a backup nobody remembers to make is not a backup.
4. **Health readings (item 10).** High value for blood pressure and diabetes, common in Bangladesh; also makes the doctor summary stronger.
5. **Emergency card (item 13)**, then **prescriptions and reports vault (item 12)**, then **vaccination schedule (item 14)**.

### Item 9: Family profiles

Person switcher in the header band (avatar becomes "TB ▾"): Me, Mom, and so on, each with a name and colour. Per person: medicines, dose history, visits, symptoms, readings. Today and History show the selected person; an "Everyone" view on Today shows all doses of the day (caregiver view). Reminder notifications name the person ("Mom: time for Napa"). The share summary lists that person's medicines, which removes the "include my medicines?" question. Data: a `people` table and a `person_id` on medications, appointments, loose symptoms; existing rows become "Me". Backup: schema version bump, old files import as "Me". Needs an ADR (costly to reverse) and a migration test from the current schema.

### Item 10: Health readings

Log blood pressure (two numbers), blood sugar (with fasting or after meal), weight and temperature with date and time; a small chart per kind (drawn with the existing `react-native-svg`, no chart library); an optional reminder to measure; the last readings go into the visit summary. No judgement on values (no "high" or "normal" labels; not a medical device). Data: a `readings` table (person, kind, value1, value2, unit, measured_at, note); backup version bump.

### Item 11: My doctors

Save a doctor once: name, specialty, hospital, branch address, phone, chamber days and hours, booking page link. The new-visit form offers saved doctors (type to filter) and fills the rest; "Call" and "Open booking page" are buttons that hand off to the dialer and the browser. Optional "next chamber day" hint when picking a date. Data: a `doctors` table; visits keep their own copy of the text so old visits do not change when a doctor is edited. Backup version bump. No network code.

### Item 12: Prescriptions and reports vault

Attach photos or PDFs of prescriptions and test reports to a visit; view them full screen. Decisions needed first: storage (app-private files, not SQLite), how they go into a backup (the JSON backup would become huge: either a separate zip with the files, or "files are not included" stated plainly), and the picker (a new dependency such as an image or document picker, which must pass the dependency gate: license, last release, no network calls). Never uploaded anywhere.

### Item 13: Emergency card

One screen per person: blood group, allergies, long-term conditions, current medicines (from the app), emergency contacts with a call button, and the national emergency number. Shown from Profile and, if the owner wants, a lock-screen shortcut or notification. Offline, no new library.

### Item 14: Vaccination schedule

For children: a bundled, editable schedule (Bangladesh EPI) with due dates computed from the date of birth, reminders, and a "given on" log per dose. Needs family profiles (date of birth) and a reviewed source for the schedule, which the owner must confirm before it ships. Not medical advice: shows the published schedule only.

### Item 15: Automatic local backup

Weekly (and after big changes) write an encrypted or plain backup file into a folder the person picks (Android's folder access, `takePersistableUriPermission`), keep the last 5, show "Last backup" on Profile. Uses the existing backup writer. Needs a background task (already used for reminders) and a clear message when the folder is no longer available. Does not replace the manual share-sheet backup.

### Item 16: Grouped symptoms ("problems")

A problem such as "Stomach pain" holds several symptoms; the Visits tab gets a Visits | Symptoms switch; a problem can be attached to a visit as a group. The owner reviewed the mockup on 2026-11-29 and chose to keep the current flat design for now; revisit once family profiles exist.
