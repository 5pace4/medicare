# Contributing to Medicare

Thanks for helping. Medicare is a small, privacy-first, offline medicine reminder app. Bug reports, test results from real phones, translations and code are all welcome.

## Ground rules

These keep the app trustworthy; changes that break them cannot be merged.

1. **Offline only.** No networking code, backend, accounts, analytics, ads or crash-reporting SDKs. The release build must not declare the `INTERNET` permission (`npm run check:manifest` verifies it).
2. **Open-source, free dependencies only.** Before adding a package, check that it is maintained (a release in the last 12 months), that its license is permissive (MIT, Apache-2.0, BSD, ISC), that it makes no network calls and has no paid tier. Record it in [doc/dependencies.md](doc/dependencies.md). No GPL or AGPL code in the app.
3. **Keep it small.** No unused libraries; prefer platform APIs. Say what a new dependency adds to the APK size.
4. **Health data is sensitive.** Never log medicine names or notes.
5. **Reminders are the product.** Notification and schedule code needs tests first, and must not be described as working until it has been tried with the app killed on a real phone.

## Reporting a bug

Open an issue with: the phone model, Android version, what you did, what you expected and what happened. For reminder problems also say whether the battery setting for Medicare is "Unrestricted". Please do not paste backup files or screenshots that show your real medicines.

## Making a change

1. Fork the repository and create a branch (`feat/...`, `fix/...`, `chore/...`).
2. Run the app (see [doc/running.md](doc/running.md)) and make the change.
3. Make sure these pass:

   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run check:manifest
   ```

4. Add or update tests (pure logic lives in `src/domain` and is tested with plain Jest; database code is tested on real SQLite, see `src/db/testing`).
5. Update the docs for what you changed (`doc/changelog.md`, and an ADR in `doc/adr/` for decisions that are costly to reverse).
6. Use clear commit messages in the Conventional Commits style (`feat:`, `fix:`, `docs:`) and open a pull request describing what and why.

UI rules: colours only from `src/components/palette.ts`, strings only through `useT()` with both `en.ts` and `bn.ts`, minimum touch target 48dp, status never by colour alone. See [doc/design.md](doc/design.md).

## Translations

Add `src/locales/<code>.ts` typed as `Translation` (the compiler lists missing keys), register it in `src/lib/i18n.ts` and in the language settings page.

## License of contributions

The project is published under the [PolyForm Noncommercial License 1.0.0](LICENSE): free for noncommercial use, no commercial use. By submitting a contribution you confirm that you wrote it (or have the right to submit it) and that it is licensed under that same license. There is no separate contributor license agreement.

Please be kind and constructive in issues and reviews.
