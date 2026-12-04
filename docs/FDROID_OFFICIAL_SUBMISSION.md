# F-Droid official submission — 9.3.1

Target branch: `fdroid-prep`; source tag: `fdroid-v9.3.1`; version: 9.3.1 / 90301.

The candidate includes the full standard 9.3.1 feature set with Google login hidden and native push/Firebase and Sentry removed from mobile dependencies. Email/password, inbox and foreground Realtime notifications remain available. No avatar/photo-library dependency is introduced.

## Required sequence

1. Verify F-Droid exclusions, pinned public production environment, web and mobile quality, and Android export.
2. Merge the reviewed candidate into fdroid-prep and verify the final remote SHA and clean source tree.
3. Create and verify the immutable annotated fdroid-v9.3.1 tag on that SHA.
4. Run the F-Droid reference workflow: source scan, source-only Expo autolinking, two clean byte-identical unsigned APKs, R8, arm64, identity/permission/signature verification and signed binary scan. Publish APK/checksum as a prerelease, never Latest.
5. The historical [GitLab MR44721](https://gitlab.com/fdroid/fdroiddata/-/merge_requests/44721) is merged; open a new update MR against current fdroiddata master with the full source SHA, matching reference URL and canonical blackistoostrong/21life URLs.
6. Record the new GitLab pipeline. Maintainer approval and device review remain external gates.

Metadata declares NonFreeNet, TetheredNet and Tracking; the latter covers access records and game synchronization diagnostics sent to the backend by default, independently of Sentry.

Local checks: npm run verify:fdroid; node --test scripts/prepare-fdroid-env.test.mjs; node scripts/prepare-fdroid-env.mjs; npm run quality; npm --prefix expo run quality; npm --prefix expo run doctor:ci; npm --prefix expo run android:bundle:check.

Reference workflow: .github/workflows/fdroid-reproducible-release.yml. It uses Node24.21.0/npm12.0.2 matching the pinned Debian snapshot recipe, JDK21 and Gradle9.3.1. The source recipe retains scanner deletions and the validated build patches.
