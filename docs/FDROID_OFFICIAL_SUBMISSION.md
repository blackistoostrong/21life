# F-Droid publication

The initial inclusion [MR44721](https://gitlab.com/fdroid/fdroiddata/-/merge_requests/44721) is merged. The live catalog reports 9.3.1/90301 as checked on 11 December 2026. A new version is an update to the existing package, not a new inclusion request.


The 9.3.2 update [MR61734](https://gitlab.com/fdroid/fdroiddata/-/merge_requests/61734) merged on 11 December 2026 after a successful pipeline. Official metadata now selects 9.3.2/90302 at f886882bfe68a8b7d05ba5eb13d92b25b0dfa47e. The public catalog API still reports 9.3.1/90301 as checked at 15:09 UTC; the next F-Droid build/index cycle is external.

## Sources and branch roles

Use fdroid-prep for the F-Droid variant, Dev for development, main for the standard web/APK/IPA release. The package ID remains com.phyrexianarena.app. The authoritative accepted recipe is in [fdroiddata](https://gitlab.com/fdroid/fdroiddata/-/blob/master/metadata/com.phyrexianarena.app.yml). The local fdroid/metadata recipe contains the current build only; when submitting an update, append it to the official recipe and preserve previous accepted builds.

## Update procedure

1. Integrate the shared release on fdroid-prep while preserving the Google/push/Sentry exclusions. Pass quality and authenticated phone/tablet CI; verify the final remote merge SHA and clean tree.
2. Read the merge-failure register and prebuild checklist. Confirm 9.3.2/90302 across manifests and locks; create an annotated immutable fdroid-v9.3.2 tag at the final fdroid-prep commit.
3. Run the F-Droid reproducible reference workflow. It requires two identical unsigned APK builds, identity/permission checks, the accepted signing key and public APK/checksum assets. The release is a prerelease and does not replace the standard GitHub latest release.
4. Check official metadata first: tag auto-updates may already have prepared the new version. Otherwise append the new build on a fresh fork branch based on official master and submit a merge request. Use the exact full tagged source SHA in the submitted recipe. Preserve AntiFeatures, prior versions, pinned toolchain and reviewed scanner rules.
5. Follow the submission pipeline and correct actionable failures. Confirm the public package API and store listing after F-Droid's build/index cycle. Publishing a GitHub reference APK or opening a merge request does not by itself publish a new official catalog version.

## Verification

On the F-Droid branch, install both locked dependency trees, run npm run verify:fdroid, npm run quality and npm --prefix expo run quality. Export APP_VARIANT=fdroid, EXPO_PUBLIC_FDROID_BUILD=true, EXPO_PUBLIC_SENTRY_ENABLED=false and EXPO_PUBLIC_DISABLE_PUSH_NOTIFICATIONS=true before prebuild. The native Gradle command is:

```sh
./gradlew :app:assembleRelease -PfdroidBuild=true -PreactNativeArchitectures=arm64-v8a -PreactNativeDevServerIp=localhost --no-daemon --console=plain
```

For 9.3.2 the source is f886882bfe68a8b7d05ba5eb13d92b25b0dfa47e and the reference run is [48749696943](https://github.com/blackistoostrong/21life/actions/runs/48749696943). Current publication evidence belongs in [the release report](RELEASE_9.3.2_2026-12-11.md). Store text and PNGs are canonical in fastlane/metadata/android/en-US and it-IT; see [screenshot provenance](FDROID_STORE_9.3.2.md).

## Verified reference toolchain

The reference workflow uses Node24.21.0/npm12.0.2 to match the pinned Debian snapshot recipe, JDK21 and Gradle9.3.1. Keep the source/binary scan, R8, source-only Expo autolinking and two clean unsigned builds. Before a new reference release also run the environment preparation contract, doctor:ci and the Android bundle check from the F-Droid branch; the workflow and accepted recipe remain authoritative for exact pins.
