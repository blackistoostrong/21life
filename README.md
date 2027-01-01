<p align="center"><img src="public/logo-transparent.png" width="128" alt="21Life — the 21 die seal"></p>
<h1 align="center">21Life</h1>
<p align="center"><strong>Your Commander table. Your playgroup’s story.</strong></p>
<p align="center"><a href="https://app.21life.win">Open the web app</a> · <a href="https://github.com/blackistoostrong/21life/releases/latest">Download Android</a> · <a href="https://21life.win">Website</a></p>
<p align="center"><a href="https://github.com/blackistoostrong/21life/releases/latest"><img src="https://img.shields.io/badge/Android-v9.4.2-b9f56a" alt="Android version 9.4.2"></a> <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-b9f56a" alt="MIT license"></a></p>

21Life is a free, open-source companion for Commander nights. Put one phone or tablet in the middle of the table, play a game, and keep the result with your group. Player rankings, deck performance and your local meta grow from the same match history.

Available on the web and Android. English and Italian are supported.

## From deck choice to the leaderboard

| Deck balance | Match result | Player leaderboard |
| :---: | :---: | :---: |
| ![Atraxa, Sliver Overlord and Urza with deck scores relative to the table average](docs/screenshots/android-balance.png) | ![Urza wins a three-player game against Sliver Overlord and Grand Arbiter Augustin IV](docs/screenshots/android-match.png) | ![Win rates and commander artwork for three players after four games](docs/screenshots/android-rankings.png) |

**How balanced are the decks?** A fuller bar means the decks are closer in estimated strength. The numbers below it show how far each deck sits above or below the table average. The estimate uses brackets and recent Playgroup results.

Open a recorded match to see who won and which commanders faced off. Switch to the player leaderboard to compare win rates across the season. Under **Previous seasons → Most played decks**, see the ten decks that saw the most play, including draws.

[Android 9.4.1 demo screenshots and artwork credits](docs/screenshots/README.md) · [Changelog](CHANGELOG.md)

## Look up a card

Search by name or scan a card with the Android camera. CardVision shows the card text, rulings and prices by printing. Confirm the set, language and finish before comparing prices. Cardmarket guide prices cover all languages. CardTrader offers exclude shipping. Card lookup requires a connection.

## At the table

- **Play Game:** track life, commander damage, infect and eliminations for 2–6 players. Choose a table layout, use hold controls, undo a change and confirm the result when the game ends.
- **Record Match:** add a game you played without the tracker, including guests, decks, notes and its winning condition.
- **Resume quickly:** return to an unfinished game from your Playgroup. Live play preserves local state and pending changes during a temporary disconnection.
- **Quick game:** use the local life counter without signing in.
- **Table presets:** reuse a familiar setup instead of assigning the same players and decks every night.

Playgroup access, shared history, imports and synchronization require a connection. Local play and recovery do not replace a completed server sync.

## Between games

Keep private Playgroups with an invite code, registered friends and guests. Review complete match history, filter by season and bracket, and compare players, decks, commanders and color identities. Draws and small samples are shown explicitly; calculation details are available beside the rankings.

Build your deck collection manually or import supported lists from Archidekt, Moxfield and ManaBox. Choose commander artwork, keep favorites, archive retired decks and inspect their performance. Awards and optional Playgroup recaps help you look back at a session without publishing your group’s data automatically.

## Start playing

1. Open the [web app](https://app.21life.win) or install the Android APK.
2. Create an account and a Playgroup, or join your friends with their invite code. The first-access guide is optional.
3. Add your decks and invite players; use guests for friends without an account.
4. Choose **Play Game** for a shared live table or **Record Match** for a finished game.

In Italian, the same actions are **Gioca** and **Registra partita**.

## Install and update

| Platform | Distribution |
| --- | --- |
| Web | [app.21life.win](https://app.21life.win), including installation as a PWA from a supported browser |
| Android | Signed APK and checksums in [GitHub Releases](https://github.com/blackistoostrong/21life/releases/latest) |
| Obtainium | Add `https://github.com/blackistoostrong/21life` as a GitHub source to follow standard APK releases |

Install updates over your existing production app. Dev builds use a separate application and backend. Android release assets include integrity and dependency reports. F-Droid distribution is being prepared separately.

[Read the latest release notes](https://github.com/blackistoostrong/21life/releases/latest) · [Browse the changelog](CHANGELOG.md)

## Development

The repository contains the Next.js web app, the Expo native app and shared TypeScript packages for game rules, data contracts and features. Supabase provides authentication, PostgreSQL, storage and realtime services.

Use the Node version in [.node-version](.node-version). Install dependencies in both projects:

```sh
npm ci
cd expo
npm ci
cd ..
```

Copy [.env.example](.env.example) to `.env.local` and configure your own development services. Configure the native environment using [expo/.env.example](expo/.env.example). Keep server credentials out of public variables and source control.

```sh
npm run dev                 # web
npm run quality             # web lint, types, tests and repository checks
cd expo
npm run quality             # native checks
```

Native build profiles live in [expo/eas.json](expo/eas.json). Database migrations are in [supabase/migrations](supabase/migrations); deployment and operational instructions are documented in the repository. Use a separate development backend for tests.

`Dev` is the integration branch, `main` is the production source, and `fdroid-prep` maintains the distribution-specific variant.

## Feedback and contributions

Found a problem? [Open an issue](https://github.com/blackistoostrong/21life/issues) with your app version, platform and reproduction steps, or contact [support@21life.win](mailto:support@21life.win). Remove invite codes and personal data from public reports.

For code changes, describe the user-facing behavior and include relevant verification. Read [AGENTS.md](AGENTS.md) and the project workflow before working on releases or migrations.

## License and credits

Source code is released under the [MIT License](LICENSE). Third-party assets retain their own rights; see [third-party notices](THIRD_PARTY_NOTICES.md) and [asset provenance](docs/ASSET_PROVENANCE.md).

Card data and artwork are supplied at runtime through [Scryfall](https://scryfall.com). Magic artwork and related materials belong to Wizards of the Coast and their respective artists.

21Life is unofficial fan content under the [Wizards Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy), without Wizards’ endorsement. Wizards-owned materials remain © Wizards of the Coast LLC.
