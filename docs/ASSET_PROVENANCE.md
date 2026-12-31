# Asset provenance

All distributed assets have a documented origin and redistribution right.

| Asset group | Paths | Owner/source | License or permission | Status |
|---|---|---|---|---|
| Native app icon, transparent logo, and splash | `expo/assets/brand-master.png`, `expo/assets/brand-logo-transparent.png`, `expo/assets/icon.png`, `expo/assets/adaptive-icon.png`, `expo/assets/logo.png`, `expo/assets/splash-icon.png`, `expo/assets/favicon.png` | Supplied and approved by blackistoostrong; generated with ChatGPT | Authorized project brand asset | APPROVED |
| App background | Solid code-defined color; no bundled artwork | Original project UI | MIT | APPROVED |
| Web artwork | `public/logo-*.png`, `public/icon-*.png`, `public/apple-touch-icon.png` | Derived from the approved native brand master | Authorized project brand asset | APPROVED |
| Color-identity indicators | Code-defined colored circles with text initials | Original project UI; no third-party symbols | MIT | APPROVED |
| Commander card imagery | Downloaded at runtime from Scryfall; not bundled in the APK | Wizards of the Coast / credited artists | Wizards Fan Content Policy and source terms | Runtime only |
| GitHub 9.4.1 screenshots | `docs/screenshots/android-balance.png`, `android-quick-game.png`, `android-rankings.png` | Android demo captures from 30 December 2026. See [artists and sources](screenshots/README.md) | Project UI and runtime artwork under the Wizards Fan Content Policy linked in the credits | GitHub documentation only. Separate F-Droid review required |
| GitHub 9.3 screenshots | `docs/screenshots/android-home.png`, `android-playgroup.png`, `web-live-table.png` | Actual app captures with disposable demo data; card artwork and artists listed in [screenshot credits](screenshots/README.md) | Project UI; artwork shown as freely accessible unofficial fan content under the linked Wizards policy | Documented for GitHub; separate F-Droid review required |

Store/repository screenshots must be added here before publication, including
their capture source and confirmation that every visible third-party asset is
permitted.

For F-Droid-style distribution, screenshots must avoid showing runtime-fetched
third-party card art unless the source and permission are documented for that
specific screenshot.
