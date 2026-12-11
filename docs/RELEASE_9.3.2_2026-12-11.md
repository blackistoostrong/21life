# 21Life 9.3.2 — 11 December 2026

The production release uses main commit 21551a80445aee9de568ebc8b19d51ccdaef250c, annotated tag v9.3.2. PR306 passed all quality checks before merge; its final tree matched the tested candidate. [Public release](https://github.com/blackistoostrong/21life/releases/tag/v9.3.2).

| Platform | Verified result |
| --- | --- |
| Web app | Dokploy deployment __1Xq0YpLWujfQms5phzQ completed. Public readiness reports 9.3.2, the expected source SHA and a healthy database. Home, login, health, manifest and icon return 200. |
| Android | Signed production APK 9.3.2/90302, com.phyrexianarena.app, nondebuggable, arm64-v8a and x86_64. Public file and checksum match; the established signing certificate and production API/backend URLs are verified. Build 48741651186 succeeded. |
| iOS | EAS c8603e8f-444c-4b7f-9213-e9529bb75e2f finished from the same main SHA. Device IPA9.3.2/90302, iPhone/iPad, minimum iOS 16.4; no embedded provisioning or app signing resources. Unsigned TrollStore Lite IPA and checksum uploaded, downloaded and verified publicly. Device installation is not claimed. |
| 21life.win | Independent source 93c1394ad960cc4c38210cb9eef537a6e15d22fd and deployment 6vsZATgj95vyNPG-nktB_ completed. Six public pages plus config/app/brand asset match the candidate manifest. Direct Android download points to 9.3.2. |

APK SHA-256: faba0aa244d1c74a9b76757f8c501f4e3b0ee830557a80a56a0fb68039d3526b.
IPA SHA-256: e94e8dda61045d888084f1838f8f648bb060ce5818a550368a17e4f7c33dee27.
Android certificate SHA-256: 5d25e32cdf901becfba81adf93189e1d755e50a90b897efa21da4c2ab3002106.

## Backend

A fresh production backup and isolated restore passed before the changes: 65 tables, Auth/REST, Storage, owner/ACL, encrypted off-site verification and cleanup. The additive telemetry migration 20261210094433 was applied and its checksum, five columns and aggregate verified. Recommendation migration 20261210154758 was applied only after the APK was public; recommendation 9.3.2 and one release note are confirmed. Existing minimum 8.1.0, URLs and flags are preserved. Original Dokploy auto-deploy configuration was restored and read back.

## F-Droid

PR 307 merged at f886882bfe68a8b7d05ba5eb13d92b25b0dfa47e after full quality, three consecutive authenticated phone cores and one fresh-emulator tablet core; all four cleanup checks passed using the same CI APK. The final tree matches the tested candidate and includes main 21551a80 while preserving the variant exclusions.

Annotated fdroid-v9.3.2 points to that final source. [Reference build 48749696943](https://github.com/blackistoostrong/21life/actions/runs/48749696943) succeeded: two unsigned builds were byte-identical; scanner, identity, permission and signing checks passed. The [public reference APK](https://github.com/blackistoostrong/21life/releases/tag/fdroid-v9.3.2) was downloaded and checked against its checksum and the established signing key. SHA-256: 59ee3a3f3d562db86f38f18eddcf76b6c2cd8c734f73530b8c99a674b83d9ef5.

[Official update MR 61734](https://gitlab.com/fdroid/fdroiddata/-/merge_requests/61734) is merged, pipeline 3184915364 succeeded. Official metadata contains 9.3.2/90302 at the exact tagged SHA and retains all accepted older builds. The catalog API still listed 9.3.1 at 15:09 UTC on 11 December 2026; the official build/index cycle is the remaining external step.

The tagged source includes refreshed English/Italian descriptions and changelogs, byte-identical copies of the approved icon, and six raw native screenshots. [Capture provenance](FDROID_STORE_9.3.2.md).

## Post-release maintenance

The separate Dev maintenance candidate preserves the deployed source and immutable tags. It consolidates the website source, removes only the two unreferenced legacy match-fetch adapters, preserves coverage thresholds for retained files, patches Terser in both lockfiles, updates verified pinned Actions and groups dependency reviews. SDK 57 remains unchanged. Current operations and F-Droid guides replace obsolete statements; historical incident reports remain evidence.

Local maintenance quality passed:1088 web tests plus100 script contracts,897 Expo tests; coverage ratchets161 web and154 native files. Retained per-file floors and global thresholds are unchanged. Three previously omitted shared TypeScript modules now appear in the native report; zero-floor entries require their continued measurement, without claiming native unit execution. Explicit ESM test configs and a separate Node tools typecheck remove the configuration warnings. A native environment-list callback receives an explicit string type; its runtime expression is unchanged. The HTML-based CSP collector has an isolated regression for mixed-case tags, closing whitespace, newlines, data-src attributes, external scripts and comments. Live integration, remote CI and repository cleanup evidence are recorded in [PR308](https://github.com/blackistoostrong/21life/pull/308), [PR309](https://github.com/blackistoostrong/21life/pull/309) and [PR310](https://github.com/blackistoostrong/21life/pull/310). Published native artifacts remain on their immutable release tags; post-release maintenance has separate source history. Credentials, database backups and private build logs remain in ignored artifacts, never in the release or source.
