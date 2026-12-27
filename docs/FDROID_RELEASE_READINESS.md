# F-Droid release readiness

The [catalog API](https://f-droid.org/api/v1/packages/com.phyrexianarena.app) recommends 9.3.2/90302 as of 27 December 2026. Its [recipe](https://gitlab.com/fdroid/fdroiddata/-/merge_requests/61734) uses f886882bfe68a8b7d05ba5eb13d92b25b0dfa47e.

The [9.4.0 candidate](FDROID_STORE_9.4.0.md) uses version code 90400. After release approval, merge into fdroid-prep and tag the reviewed source. Verify the signed reference build before submitting the new recipe with its immutable source commit to fdroiddata. Preserve all earlier builds.

## Variant and source

Use fdroid-prep for this variant. Dev and main include the standard Google, push and Sentry integrations; running the F-Droid verifier on a standard installation is expected to reject those dependencies. Shared fixes come from main with reviewed variant adaptations.

The F-Droid build removes Sentry and expo-notifications from the mobile dependency graph, hides Google sign-in and keeps email/password and in-app notifications. This variant excludes the image picker and ML Kit camera scanner. Expo Android modules build from source. The release recipe preserves R8, reproducibility patches, a pinned toolchain and the reviewed source/binary scanner rules.

## Non-Free Network Services

NonFreeNet discloses fixed hosted and third-party services: the 21Life backend, Scryfall, Archidekt, Moxfield, EDHREC, Resend and Turnstile. Network access is required for accounts, shared data, artwork and imports; local recovery is not a claim that every feature works offline.

## Tethered Network Services

TetheredNet discloses the fixed 21Life backend for account and Playgroup features. Tracking discloses authenticated access records and aggregate game-sync diagnostics sent by default. Sentry and native push are excluded; the telemetry counters do not include gameplay content.

## Build and verification

Use these settings on a clean fdroid-prep checkout:

```sh
APP_VARIANT=fdroid
EXPO_PUBLIC_FDROID_BUILD=true
EXPO_PUBLIC_SENTRY_ENABLED=false
EXPO_PUBLIC_DISABLE_PUSH_NOTIFICATIONS=true
npm ci
npm --prefix expo ci
npm run verify:fdroid
npm run quality
npm --prefix expo run quality
```

Generate Android with those variables exported, then build unsigned with -PfdroidBuild=true and arm64-v8a. The tagged reference workflow builds twice and requires byte-identical unsigned APKs before signing the reference with the existing developer key. The official recipe in fdroiddata preserves all accepted historical versions.

## Listing and publication

English and Italian descriptions, changelogs, approved icons and three real screenshots per language live in fastlane/metadata/android. See [capture provenance](FDROID_STORE_9.3.2.md), [submission procedure](FDROID_OFFICIAL_SUBMISSION.md) and [release evidence](RELEASE_9.3.2_2026-12-11.md). The repository is blackistoostrong/21life; old repository names are historical redirects, not a pending rename.
