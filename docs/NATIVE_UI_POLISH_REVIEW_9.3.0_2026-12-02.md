disposition: ship

## persistence

Pass for the reviewed native UI refinement. Method: fresh independent full native finish review after the PM contradicted the previous approval; this is not a verdict limited to a fix list. No native detector ran because HTML/CSS detection does not assess Android. No product files were edited by this reviewer.

Authority: the PM requirements recorded in `docs/NATIVE_UI_POLISH_9.3.0_2026-12-02.md`, `PRODUCT.md`, and the approved A identity in `DESIGN.md`. The current DESIGN and `.impeccable/design.json` retain the identity and document fixed/wrapping tabs, compact season treatment, removed persistent Help, and calculation disclosures. PRODUCT's initial-guidance wording was reconciled with the PM instruction before this verdict. This is a narrow code-led extension of an established operational interface; a new concept roll, approved comp, quality board and comp-build state are not applicable. Image generation exists, but this refinement creates no raster assets or replacement identity.

Reviewed source/APK identity: `b4391d818b01dd586e952e37a22cddfd82ed55a6`; package `com.phyrexianarena.app.dev`, version 9.3.0/90300. APK SHA-256 `a6db7a10c3940bd790eb4f3b3dc2ba5c87b033aeea95e2fcc1822646e2a7530f`, 85,317,814 bytes. `apk-proof.json`, `installed-apk-proof.json` and `device-proof.json` agree, including the hash of the installed base APK pulled through ADB. The device is the Pixel_9 AVD, model `sdk_gphone16k_x86_64`, Android 17/API 37; the stock emulator's system chrome is not evidence of an iOS capture.

All 22 required final PNGs under `artifacts/dev26/native-polish/` were opened anew and checked against their filenames. No permission prompts, error fallbacks, malformed blank frames or mismatched surfaces appeared. All PNG dimensions match `capture-matrix.json`; all 22 corresponding UIAutomator XML files parse. The dark empty page field on sparse home/tablet screens is the actual approved background, not missing capture content.

Required evidence inspected:

- Phone 1080×2424, density 420, font scale 1: `phone-home`, `phone-group`, `phone-players`, `phone-decks`, `phone-decks-info`, `phone-awards`, `phone-awards-info`, `phone-meta`, `phone-matches`, `phone-notifications`, `phone-profile`, `phone-settings`, `phone-setup`, `phone-record`.
- The same phone at font scale 1.3: `phone130-group`, `phone130-notifications`.
- Emulated tablet override 1600×2560, density 240: `tablet-home`, `tablet-group`, `tablet-decks`, `tablet-notifications`; landscape override 2560×1600: `tablet-landscape-group`.
- Legacy viewport override 320×640, density 160: `legacy-group`.

Phone evidence is approximately 411×923 logical units; tablet overrides exercise expanded layout on the same emulator, not physical tablets. Night mode is recorded per capture, primarily yes; `phone-record` records no. `settings-restored.json` records physical size 1080×2424, density 420, font scale 1 and night mode no after the matrix.

`walkthrough-runtime-fixed.log` records taps on all five phone sections and opening/closing deck and award calculation disclosures. Its null-root XML failure at Record was rejected rather than accepted from cache; the fresh Record capture and subsequent successful matrix are recorded in `walkthrough-resumed.log` and `viewport-matrix.log`. Earlier intermediate failures are not the final captures. `runtime-regression-proof.json` and the supplied `runtime-after-fix.log` record cold launch followed by repeated routes/font/viewport changes with zero JS errors and no repeated-channel callback collision. The parent reports native quality 874 passed/3 skipped and the installed-SDK regression 3/3; this reviewer did not rerun builds or tests.

## fidelity

| Element or requirement | State | Final evidence and judgment |
| --- | --- | --- |
| TYPE | match | Marcellus wordmark and Inter interface remain visibly distinct. Headings, body copy and action labels retain the approved hierarchy; default-phone Record result now fits on one line. |
| MATERIAL | match | Approved Sigillo raster remains the brand mark; domain icons use consistent drawn geometry. No raster replacement, fake physical material or new asset obligation is introduced. Existing card artwork remains content. |
| GROUND | match | Sampled home field is RGB(7,9,8), exactly DESIGN's `#070908`; green-black surfaces and pale lime actions retain the accepted A identity. |
| Persistent Help removal | match | No persistent Help control appears in the reviewed home/group/settings/setup surfaces. Dismissed guidance returns no control in source; live Tools Help removal is source-verified rather than represented as a new live-game runtime check. Initial guidance remains dismissible by the recorded PM exception. |
| Playgroup people symbol | match | Home uses the people symbol instead of the rejected cube, on phone and tablet. |
| Compact group hierarchy | match | Name and description lead; season/calendar/date form a secondary text group. The permanent Play live explanation and oversized season tile are absent. Invite code and distinct live/result actions remain available. |
| Ranking explanations | match | Players and Decks expose a small question-mark action with paragraphs collapsed. Deck open/closed captures demonstrate disclosure; Awards uses the same pattern with matching open/closed evidence. No formula change is inferred from presentation changes. |
| All five section buttons | match | Matches, Players, Decks, Awards and Meta fit in one row on the default phone and tablets. Taps reach all five sections. The XML exposes labels, selection and clickable targets; no horizontal strip is needed. |
| Enlarged text and legacy access | adaptation | At 130% and 320 logical width, the five sections wrap into a three-plus-two arrangement with readable labels. This follows the PM requirement to expose all five and PRODUCT's enlarged-text/legacy access requirement. Vertical scrolling remains available. |
| Notifications hierarchy | match | Title owns its row; actions sit below it. The word does not split on the default phone or at 130%. Cards use a full boundary and leading icon without the decorative side stripe; known legacy titles now use Playgroup while fixture names/body text remain intact. |
| Analogous contrast and card defects | match | Player rank numerals now use dark on-primary against lime. Compact deck cards no longer carry the rejected left accent; award decorative TOP 3 eyebrows are absent. |
| Native layout and navigation | match | Phone has four labeled bottom destinations; expanded home/notifications use a rail. Group routes preserve their Back affordance. Controls and content remain clear of the captured system bars; landscape content is constrained to a readable centered region. |
| Wider walkthrough | match within evidence | Profile, Settings, setup step 1 and the Record form are valid app screens with readable content and distinguishable actions. Record was cancelled. These captures do not establish later setup steps, gameplay, result persistence or every form/error state. |

The first viewport now communicates the Playgroup and its two working actions, followed by every section destination, rather than a help/tutorial preamble. The memory test is the actual group and game action, not explanatory chrome.

Measured checks: default section targets are about 67×54 logical units; the calculation control's XML bounds are 126×126 physical pixels at density 420, or 48×48 logical units. The rank pairing `#14220b`/`#b5f374` has 12.69:1 contrast; declared foreground and muted text against elevated `#18251b` have 14.72:1 and 8.04:1 respectively. This verifies those pairings, not a whole-app contrast or TalkBack certification.

Cognitive load: low on the reviewed core journey. One boundary remains intentional: five section choices exceed the rubric's four-item heuristic, but they form a single familiar navigation group and the PM explicitly requires them all visible. Progressive disclosure, recognizable section labels and a distinct live action reduce the need to hold instructions in memory.

Heuristic scores for the inspected UI and supplied interactions, 0–4: system status 3; real-world match 3; user control 3; consistency 3; error prevention 2; recognition 3; efficiency 3; visual economy 3; error recovery 2; contextual help 3. Prevention and recovery are deliberately limited by the absence of induced submission/network failures; scores are not certification of untested flows. No score of 4 is supported by this evidence.

Persona check: the returning table organizer can enter a group and choose its live action without permanent instructions; the distracted phone user can see all sections and read notifications without sideways scrolling or broken words; the enlarged-text user retains every section through wrapping. The first-time player's guidance remains a source-verified initial-flow exception. Screen-reader and physical one-handed performance remain outside the captured evidence.

## ceiling

Reached for this narrow operational refinement in the approved world. No new visual-world ambition, raster material or decorative motion is owed by this contract. The retained Sigillo, hierarchy and lime action vocabulary carry the identity without restoring oversized explanation panels.

Scope stops at the 22 final emulator captures, sampled source, supplied logs and inspected interactions. English is the primary runtime language; Italian long-copy behavior is not independently captured here. The pass does not certify physical phone/tablet hardware, TalkBack, predictive Back gestures, keyboard/IME coverage, system reduced-motion behavior, all loading/error/empty states, full live gameplay, result writes, push delivery or server-side DELETE notification delivery. Live Tools Help removal was checked in source. The repaired realtime subscription path has repeat-navigation log evidence and an installed-SDK regression, not unrestricted transport certification. Fixture cleanup and artifact delivery remain the parent's close-out duties rather than visual findings.

## material_fixes

None within the reviewed native refinement and the stated evidence scope. This full-review ship disposition does not approve a production deployment or expand the verification claims listed above.

## keep

Preserve the accepted Sigillo/Marcellus/Inter A identity, compact group context, distinct Play live and Record result actions, all five visible sections, optional calculation disclosures, readable enlarged text, and the absence of persistent Help.
