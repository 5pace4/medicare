# ADR-0006: Doctor visits (appointments, symptoms, questions) and backup format v2

Status: accepted · Date: 2026-11-29

## Context

People see a doctor a few times a year and forget half of what they meant to say: what hurt, since when, how badly, and what to ask. A reminder for the visit alone solves only the smaller problem. The feature has to help in the room and afterwards, while staying fully offline like the rest of the app.

## Decision

**Data (SQLite, migration `0002`)**

- `appointments`: doctor or clinic, optional specialty, reason, place, phone; `date` and `time` as floating local wall-clock text (same policy as dose times); `notes` (before the visit), `visit_notes` (after); `status` `upcoming | done | cancelled`; `reminders_json` (minutes before the visit).
- `appointment_symptoms`: text, `severity` (`mild | moderate | severe`), `started_on` (a date), `position`. `appointment_id` is nullable: a symptom with no visit is a plain note ("Symptoms I am watching") for someone not yet sure a doctor is needed. Notes can be put on a visit when it is created or later, are never deleted with a visit, and keep counting days up to today. The start date is stored, not a day count, so "5 days" becomes "8 days" by itself. For a visit that is over, days are counted to the visit date and stop changing.
- `appointment_questions`: text, `asked`, `answer`, `position`. Writing an answer also ticks the question.
- Symptoms that belong to a visit and its questions cascade-delete with it. Appointments are never auto-changed: a visit whose time passed without being marked shows as "Not marked", it is not silently marked done or missed.

**Reminders**

- One notification per chosen lead time (at the time, 1 h, 3 h, 1 day, 2 days before), identifier `appt:<id>:<minutes>`, own high-importance channel `appointments`, same `alarmClock` delivery as doses.
- Planned by a pure function (`planAppointmentReminders`): passed lead times are skipped, but if all of them passed and the visit is still ahead, one reminder rings at the visit time. At most 30 reminders are handed to the OS (visits are few, so no rolling window).
- The same `syncReminders` pass handles doses and visits. A reminder carries the visit's `updatedAt` as `rev`, so editing the visit replaces already scheduled text instead of leaving stale reminders. `force` (language change) rebuilds both. Tapping a reminder opens the visit (`NotificationRouter`, also when the tap started the app).

**Share summary**

- A plain-text summary (who and when, symptoms with strength and days, questions with answers, the medicines taken now, notes) goes through the system share sheet (`Share` from React Native, no new dependency). Nothing is sent anywhere unless the person picks an app.

**Backup format v2**

- `schemaVersion` 2 adds `appointments`, `appointmentSymptoms`, `appointmentQuestions`. A version 1 file is still read (as a v2 file with none); the golden v1 test stays and a golden v2 file was added. Files with a version above 2 are refused as "unsupported", so an older app never half-imports a newer file.
- Why a version bump and not optional extra fields: an older app that ignored unknown fields would restore a v2 file and quietly lose every visit. Refusing is safer than losing data without a word.
- Merge: rows are matched by id and kept as they are; new symptoms and questions are added even to a visit already on the phone. Replace removes the phone's visits (cascading) and takes the file's.
- Same bounds and normalization as v1: size limits, dangling symptoms and questions (no visit in the file) dropped, duplicate ids keep the first.

## Consequences

- Backups made by this version cannot be restored by an app version from before this feature. The backup screen already shows "this version cannot open" for that case.
- Reminder text is fixed when scheduled (language and visit edits trigger a rebuild); symptom and question counts are not part of the reminder on purpose, because they would go stale.
- Not built, on purpose: recurring visits (each follow-up is a new visit created from the old one, with symptoms and unasked questions copied), attachments or photos of reports, severity history over time, a per-symptom reminder.

## Addendum (2026-11-29)

- `appointments.address` (migration 0003): the hospital goes in `location`, the branch address in `address`. In the backup file `address` is optional (a file without it imports as null), so schemaVersion stays 2.
