# 21Life website

Static source for `21life.win`. It is independent of the application at `app.21life.win` and its release builds.

## Direction

Mode: Persuade on the home, download and comparison pages; Read on the features, guide and support pages. The comparison leads with 21Life benefits and uses a sourced factual table. Preserve the existing six routes, Italian/English switch, download channels, privacy links, visit analytics and click counters.

The approved A identity is binding: transparent Sigillo, Marcellus wordmark, Inter interface text and the charcoal/green/lime palette in the root `DESIGN.md`. This is an extension of that identity, not a new identity exercise. The opening shows the actual shared Commander table; Android captures show the next steps. No invented user counts, reviews or performance claims.

The initial source is the production static package captured on 4 December 2026, SHA256 `874e57e7f22a125a77573016d8eabd1c0ad8f5f97758faf80d4f7998f7648771`. Its source was a Dokploy drop, previously outside Git. Keep subsequent changes here.

## Copy

Italian and English copy describes the actual tasks and controls. Use the same names as the app: Gioca / Registra partita and Play Game / Record Match. Avoid generic taglines and repeated free/open-source banners. Give licensing one section, keep support FAQs in one place, and explain deck imports in the guide. Comparison copy should make the 21Life benefits prominent and state verified competitor facts directly, with dated primary-source links. Do not turn missing evidence into a negative claim. Structured FAQ data must match questions visible on that route.

## Build and verification

Run `node website/build.mjs` from the repository root. This refreshes the six English HTML fallbacks from the same functions used by the language switch, and recalculates exact inline JSON-LD CSP hashes in both `nginx.conf` and `dist/_headers`. Run it after changing templates, FAQ text or inline structured data. Run root npm ci first; the builder uses the existing pinned htmlparser2 dependency to collect inline-script CSP hashes according to HTML parsing rules. An optional output directory argument supports isolated verification fixtures.

The Docker context is this directory. `Dockerfile` serves `dist` with the existing pinned unprivileged nginx image. Preserve security headers, hostname and route behavior when publishing. Website files are not application inputs.

Check all routes in both languages at phone, tablet and desktop widths; open/close the menu and FAQ with the keyboard, check the copy action and validate local assets and CSP. Verify the actual official APK before enabling a new direct versioned download. F-Droid follows a separate release schedule; do not imply that the standard release version is already in its catalog.

## Assets and rights

The interface uses the approved transparent `public/brand/sigillo-transparent.png`, copied from the production application's existing image optimizer at width128/quality75 as `emblem.webp` (7.5KB). No new rendering or background removal is applied. Launcher/social icons retain the approved opaque derivatives from `public/icon-192.png` and `public/icon-512.png`. Marcellus and Inter are self-hosted with their OFL notices.

The three unmodified application captures are copied from `docs/screenshots`. They show disposable demonstration accounts, not real player data. See the [capture provenance and card/artist credits](../docs/screenshots/README.md). Magic card art belongs to Wizards of the Coast and the respective artists, under the Wizards Fan Content Policy, without endorsement. These images are not MIT source assets or F-Droid store assets.

The existing landscape was supplied with the previous deployed website and has not been regenerated. The public Cloudflare collection token remains in `analytics.js`; analytics are enabled only on the production hostname. Owner dashboards and credentials are not shipped.

The PM authorized publication on 4 December 2026 after the local review and comparison rewrite. The official 9.3.2 Android release and downloaded APK checksum have been verified; the direct download is enabled. The 9.3.2 website deployment 93c1394ad960 completed on 11 December 2026 and all six public pages plus config/app/brand asset matched the source manifest. Deploy only the independent `website` Docker context to the existing `21life.win` Dokploy drop application. Preserve a checksum-verified backup before replacing its source, and retain the deployment receipt separately from app release artifacts.
