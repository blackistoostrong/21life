# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

Web and Android are the approved 9.3.0 delivery targets. The repository also contains iOS support; this task does not establish iOS runtime validation.

## Users

Commander players organizing games and Playgroups, often sharing a phone or tablet at the table. Returning users need quick entry to their own Playgroup and a specific active game. Creators benefit from more guidance than invited players, who often receive help from friends.

## Product Purpose

21Life provides a life counter, deck analytics, match history and Playgroup tools for Commander. Users can run a live game on the shared device or record a result after a game has already ended. These are distinct workflows.

## Core Workflows

- Create or join a Playgroup; optional initial guidance can be dismissed. Persistent and reopenable Help controls are omitted, as requested by the PM.
- Invite registered users first, with guests available as an alternative. An account is not required for every participant.
- Prepare a live game through player count, starting life, layout, then player/deck assignments. Existing presets and recovery behavior remain part of the product.
- Adjust life and damage with feedback and undo/redo. Tools → Assign damage provides an explicit source/target selection and confirmation alternative to dragging.
- Leave while retaining a game, discard it, or conclude and save a result through distinct actions.
- Review the result, start a rematch with the same decks, change decks, or return to the Playgroup. Sharing remains voluntary.

## Terminology and Constraints

Use **Playgroup** in product copy. Existing internal Arena names and account/group identifiers are implementation details and remain compatible.

Preserve the existing backend, journal, domain rules, identity and account behavior. Local/pending state and a displayed recap do not establish remote save success. Never invent statistics, synchronization confirmations or invitations from prototype demonstration data.

Primary visual review targets are modern phones from 2022 onward, the approved 411×923 logical phone reference, shared tablets and 1440px web. Keep legacy 320px access and enlarged-text access usable with scrolling. Shared native controls use the existing 48-unit target policy; individual custom controls still require verification.

## Brand Commitments

The PM approved direction A, refined Sigillo, Marcellus 400 for the 21Life wordmark and Inter for interface text. Preserve the exact approved logo raster and its provenance. Current tokens and platform differences are documented in DESIGN.md.

## Evidence and Scope

Confirmed product context comes from `docs/UX_FLOW_BRIEF_9.3.0_2026-12-01.md`, the recorded visual selection at `artifacts/dev26/uiux-audit/sigillo-study/selection.json`, and current application source. The prototype uses synthetic data and does not establish production runtime behavior. The brief's earlier proposal-only delivery language is historical; the PM subsequently authorized implementing the approved proposal in 9.3.0 web and Android. This authorization does not request a remote release or production deployment.
