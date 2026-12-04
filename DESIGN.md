---
name: 21Life
description: Approved A identity for a shared Commander table.
colors:
  primary: "#b5f374"
  primary-light: "#c9f69e"
  on-primary: "#14220b"
  background: "#070908"
  card: "#111812"
  elevated: "#18251b"
  foreground: "#f3f7f4"
  muted: "#aebcaf"
  border: "#36493b"
  border-accent: "#456248"
  native-input: "#0a0c0b"
  native-destructive: "#ef4444"
  web-destructive: "hsl(0 84% 60%)"
  web-on-destructive: "hsl(0 0% 3%)"
typography:
  wordmark:
    fontFamily: "Marcellus, serif"
    fontWeight: 400
  hero:
    fontFamily: "Inter, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: "34px"
  title:
    fontFamily: "Inter, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: "28px"
  subtitle:
    fontFamily: "Inter, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: "22px"
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  caption:
    fontFamily: "Inter, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  label:
    fontFamily: "Inter, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: "14px"
    letterSpacing: "0.5px"
rounded:
  web-button: "10px"
  web-input: "9px"
  web-panel: "14px"
  native-sm: "8px"
  native-md: "12px"
  native-lg: "16px"
  native-xl: "20px"
  native-pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  xxl: "24px"
  xxxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.web-button}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.primary-light}"
  button-destructive:
    backgroundColor: "{colors.web-destructive}"
    textColor: "{colors.web-on-destructive}"
    rounded: "{rounded.web-button}"
    padding: "8px 16px"
  panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.web-panel}"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.web-input}"
---

# Design System: 21Life

## Overview

The approved identity is direction A with the refined Sigillo: a legible table interface on dark green-black surfaces, with pale lime actions and a restrained illustrated seal. This describes the current 9.3.0 implementation, not a new identity proposal.

The shared device is a working surface for Commander players. Life totals, player identity, selections and recovery actions take priority over decoration. Web and Android share the core palette, assets and icon geometry while retaining their own navigation and measurements.

Key characteristics:

- Pale lime actions with dark labels.
- Opaque surfaces separated by visible borders.
- Inter interface text; Marcellus only for the 21Life brand wordmark.
- Approved Sigillo identity with a transparent display derivative and immutable opaque masters.

## Colors

The primary accent is pale lime against green-black neutrals. Frontmatter hex values come from `expo/constants/theme.ts`; the base `:root` in `app/globals.css` expresses the matching core web roles in HSL. Preserve each platform's source format when editing code.

### Primary

Primary marks the principal action, selected state and focus; on-primary supplies its dark label. Primary-light is the web primary hover and a native button border/selection accent.

### Neutral

Background frames the screen; card contains ordinary groups; elevated supports contextual help. Foreground carries essential content and muted supports secondary explanations. Border separates surfaces and border-accent emphasizes contextual boundaries.

Native retains additional semantic danger, warning, success, information and game-state tokens in its theme. The frontmatter extracts reused identity primitives rather than replacing that complete semantic palette. Do not equate damage, danger, selected and saved solely through color.

Web destructive actions use the bright destructive surface with a dark foreground; preserve the HSL primitives from the web source. Native retains its existing destructive red and native destructive button treatment. These platforms do not share the same destructive-button label/surface pairing.

## Typography

**Brand:** Marcellus regular, only for the 21Life wordmark. Size follows the existing horizontal or stacked logo variant; do not make a single display size universal. Native sm uses 22 units and md uses 27 units for the wordmark; their square image plates remain 40 and 54 units respectively.

**Interface:** Inter. Web loads `@fontsource-variable/inter` through the root layout; its actual CSS family alias is **Inter Variable**, used before Inter and system fallbacks in the body stack. A detector reporting this alias as undeclared does not establish a missing font. Native loads local static regular, medium, semibold and bold faces in `expo/app/_layout.tsx`; `expo/components/ui/text.tsx` maps declared weights to those faces. Explicit family overrides remain possible. Inputs specify the regular face separately.

The numeric frontmatter hierarchy records the native theme scale, where numbers are device-independent units. Its `px` strings are portable schema notation, not physical Android pixels. Web keeps its existing responsive utility sizes; its final page-heading rule uses weight 650 and tracking −0.03em. Do not force the native scale onto every web element. Native labels are uppercase; ordinary body and navigation text remain readable sentence case. Life totals remain dominant and numeric metrics use tabular figures where implemented.

## Layout

Prioritize modern phones, with the approved 411×923 logical viewport as a reference, plus shared tablets and desktop web at 1440px. Legacy 320px layouts must preserve access through scrolling rather than compressing every control into one viewport. These are review targets, not a claim of captured runtime coverage.

Web's desktop shell changes at 1024px and caps content at 1280px. The dashboard lists Playgroups in one column and places its summary alongside the main content on desktop, with a 300px secondary column and 40px gap in the final rule. Help copy caps at 70ch; actions can wrap and tab strips can scroll horizontally.

Native layout constants distinguish compact 360, phone 600, tablet 700 and desktop 1024. Screen padding is 12 below 360, 14 from 360, and 16 from 400. Content, form and tab-content limits are 960, 560 and 720 respectively. At 700 and above, the tab navigator becomes a 200-unit left rail with explicit width and minimum width, top safe-area padding and bottom inset accommodation; smaller widths retain bottom navigation. Home calculates grid columns from available width after subtracting the rail. Navigation items retain a 48-unit minimum height.

Content and native navigation labels support a maximum font multiplier of 2 where supplied. Bottom navigation adds `32 × max(0, fontScale − 1)` device-independent units to its base height. Tablet navigation items use a minimum height of `56 + 24 × max(0, fontScale − 1)`; their inner Pressable explicitly retains a 48-unit minimum. The compact notification badge alone caps its number at multiplier 1; the notifications control's accessibility label includes the actual unread count.

Native home uses an open header: logo and notifications, followed by heading/supporting copy and join/create actions. The page header is no longer enclosed in a framed panel; the Playgroup list remains the main working content.

The spacing primitives record the native scale. Sibling card rows use md; stacked sections use lg. Web also uses its existing utility spacing and larger desktop gaps.

## Elevation & Depth

Web identity panels are opaque, border-defined and shadow-free in the final global rule; background shorthand removes the older body gradient. Do not reintroduce translucent glass into these shared panels. Native still retains platform elevation: ordinary panel presets use elevations 2/3 with zero iOS shadow opacity; modals and card artwork have stronger dedicated shadow presets. The native primary button retains its small elevation and subtle shadow. Flat web panels do not imply that every native overlay is shadowless.

## Shapes

Web buttons, inputs and panels have separate gently rounded corners, as recorded in frontmatter. Native uses its own sm through xl radius scale; the common button uses lg and the input shell uses md. Pills remain for compact filter/status shapes. Keep borders visible against their neighboring surface. Display the Sigillo with its approved transparent exterior and breathing gaps; the dark die faces remain part of the mark, not a square background plate.

## Components

### Buttons and inputs

Web shared buttons have a 48px minimum height in the final global rule, wrap text, and retain visible keyboard focus rings, disabled opacity and active feedback. Primary hover uses primary-light. Shared inputs also have a 48px minimum height, visible focus treatment, labels and muted placeholders. Other bespoke controls require individual target checks; these shared rules do not certify every web control.

Native shared buttons and input shells have a minimum height of 48 device-independent units. Buttons wrap their labels through shrink behavior, expose disabled state, and respond with ripple/opacity/scale. Inputs pair a persistent label with inline error or hint text. Preserve explanatory text when a validation state disables progression.

Native filter chips keep a compact visual height of 32 units, with 8 units of hit slop on each side toward the 48-unit target. Their selected border uses primary-light, the background uses the existing primary-surface token and the text uses foreground. Available touch area still depends on parent bounds; a small drawing plus hit slop is not a blanket accessibility result.

### Cards and navigation

Use the shared panel surface and clear borders to group related work. The dashboard's simplified Playgroup list preserves a specific resume action for its own active game. Navigation uses native bottom tabs or tablet rail and the existing desktop web shell. Selected items need explicit accessible state, beyond their accent color.

All five native Playgroup section tabs remain visible: normally equal-width items in one fixed row, switching to two rows below 360 units or when font scale exceeds 1.1. They never scroll horizontally and keep their full labels without automatic font shrinking. This native policy supersedes the earlier scrolling-tab guidance; the web tab strip retains its own behavior.

The Playgroup command panel is the focal surface: a shared people mark, a prominent group name, supporting description and a compact, separately toned season tile with dates. The invite code remains secondary. Its season label is accessibility text only; no eyebrow or permanent gameplay explanation. Actions read Play Game / Record Match (Gioca / Registra partita), with Resume game preserved for an active session. Back actions retain a 48-unit target. Profile archive navigation sits below filters; the redundant highest-mastery annotation and best-deck ranking summary are omitted. Comebacker is retired from award generation and rendering; historical metrics are preserved.

The notifications screen gives its title a full-width row and places its wrapping actions below it. Notification cards use full borders rather than a decorative side stripe; known legacy product titles normalize to Playgroup without rewriting user-authored names or bodies. Compact deck cards likewise omit the decorative left accent. Ranking numerals use dark on-primary text over their lime or bronze badge surfaces.

Web's language switcher sits in an ordinary document-flow footer with safe-area padding; it is not a floating overlay. `AppLocalizer` omits it on the login screen and `/table/:id/play`, preserving the fullscreen live table surface.

The live toolbar groups back, status, undo/redo, tools and end actions. Advanced randomizers and landscape controls sit in the labeled tools dialog. There is no persistent or reopenable Help action, including in live tools. Keep the primary table readable while preserving access to its game actions.

Both tools menus expose **Assign damage**, providing an explicit alternative to dragging. Web opens its existing damage editor with source/target selectors. Changing the source to the current target automatically moves the previous source into the target slot, allowing two-player direction reversal without an invalid self-target. Native selects source and target before opening the existing damage confirmation sheet. Preserve the existing confirmation, amount and domain validation rather than adding a second damage model.

### Contextual guidance

Optional initial guidance remains available in its initial flow and can be dismissed. The PM removed persistent and reopenable Help buttons; do not restore them as a general navigation pattern or in live tools. Existing Playgroup guide preferences remain scoped by account, group and mode. Creator and invitee copy differ. Keep registered invitations ahead of guests while leaving guest access visible. Guidance belongs near the current task, not in an obligatory introductory carousel.

Ranking calculations and award methodology use the existing small question-mark control rather than permanent explanatory paragraphs. Native taps toggle an inline disclosure; web supports mouse hover or click, keyboard activation, Escape and blur dismissal. This specific calculation disclosure is distinct from the removed general Help navigation.

Hide completed history-load counters after a successful, fully verified load. Keep loading, error, partial, cached or unverified status and recovery actions visible when applicable; simplifying the resting screen must not conceal incomplete or unreliable data.

### Sigillo and icons

The PM explicitly approved transparent display artwork, superseding the earlier requirement to retain the dark square in UI logos. The canonical display derivative is `public/brand/sigillo-transparent.png`, used directly by the web logo component; `public/logo-transparent.png` and native UI/splash derivatives use the same transparent source. Keep its native alpha, transparent exterior and breathing gaps, with the dark die faces retained. Do not restore an opaque black plate behind the UI logo.

`public/logo-def.png` and `expo/assets/brand-master.png` remain immutable opaque masters. OS launcher assets remain on the existing master-based pipeline; the Android adaptive foreground still uses 64% full-square scale and its measured safe-circle bounds. Approval of a transparent display derivative does not authorize replacing these masters or changing launcher assets.

Source and derivative hashes, the image generation background-extraction method, validation and font licenses are recorded in `public/brand/asset-provenance.json`. The display PNG embeds the exact generation prompt; deterministic derivatives embed their source and resize/padding method. Metadata embedding preserves the generated RGBA pixels. The transparent derivative preserves the approved identity visually; it is not claimed to be byte-identical to the original opaque foreground. Do not add a custom pixel-removal mask, recoloring, glow or another redesign.

The shared icon registry is `packages/features/brand-icons/icons.ts`, with web SVGs in `public/brand/icons`. Its approved icons use a 24-unit viewbox, 1.75 stroke and rounded ends/joins. Playgroup uses the restored people geometry shared with the players symbol. Use these for the corresponding brand/domain symbols; existing platform navigation icons remain platform controls. Accessible names belong on the action, not decorative SVG paths.

## Do's and Don'ts

- **Do** use the approved transparent Sigillo for UI display, preserve opaque masters and launcher assets, and use Marcellus only for the brand wordmark.
- **Do** preserve native and web measurements where their platform conventions differ.
- **Do** keep life totals, seat identity, error recovery and current selection easy to distinguish on a shared device.
- **Do** name the active Playgroup/game in resume actions and distinguish live tracking from recording a finished result.
- **Don't** claim remote persistence from a local recap or pending journal state.
- **Don't** confuse leaving a game screen with pausing its clock, discarding it or saving its final result.
- **Don't** treat this source extraction as browser, emulator, TalkBack or accessibility certification. Finish review requires current rendered captures and interaction evidence.

Shared native modals avoid the keyboard at the container level, including their footer. Scrolling forms also follow the focused input; custom scrolling screens must retain this behavior. Logout confirms push-device revocation before clearing credentials, ends only the current session, and must not attribute every service error to connectivity.

Home amplification, PM3Dec2026: retain the A palette, Sigillo and typography. Increase the masthead's brand presence, give the first existing Playgroup in list order a solid primary-lime surface with dark text and a dark Open action, and keep subsequent groups quieter. This is a visual lead, not a pinned/recommended group; preserve ordering and per-group resume. Supporting Create/Join actions are outlined. Avoid new imagery, decorative gradients and repeated framed metrics. The web home follows the same hierarchy.

Use game for the interactive Play Game command and match for saved results, Edit Match, Record Match, history and rankings. Italian uses Gioca, Modifica partita and Registra partita. Internal identifiers and historical data keep their existing contracts.

Shared table refinement, PM3Dec2026: keep primary life controls and secondary damage/KO/revive actions at least48dp, with horizontal counter touch bounds confined to their visible sides. Constrain large life totals between the side controls and give the digits a local dark backing for light artwork. A cancelled hold must not consume the next tap. Quick-game elimination uses the same explicit confirmation as Playgroup games. Native collection artwork follows the existing virtualized list rather than warming the whole catalog; cache only the primary fallback printing and load alternatives when the art picker needs them. Preserve chosen printing URLs and persistent offline cache.
