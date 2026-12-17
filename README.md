# Hoarder Quest

A retro pixel-art crypto-mining RPG prototype from MHGN Hoarder Labs.

## Current prototype

- Three explorable areas: Hoarder Valley mine, Hoarderville village, and Crystalwood forest.
- Upgraded 32px tile artwork with layered character sprites, readable faces/clothing, faceted mineral deposits, detailed timber-and-stone buildings, roof tiles, glass windows, garden beds, lanterns, trees, and forest landmarks.
- Four-direction grid movement (arrow keys or WASD).
- Mine deposits for BTC, ETH, LTC, POL, LINK, and fictional BOP Ore.
- Visit Hoarderville, meet Mara, and complete **A Rookie's First Haul** by mining any two deposits for 40 XP.
- Follow the northern village trail into Crystalwood, meet Ranger Elowen, gather three glowing mooncap blooms, and complete **The Lantern Keeper** for 65 XP.
- Mobile directional pad and contextual TALK / GATHER / MINE controls.
- Local save/load preserves location, remaining mine deposits, inventory, level, XP, and both Guild quest tracks.
- Wallet-free gameplay. Real BOP claims are not enabled.

**Important:** In-game BOP Ore is fictional gameplay inventory. Collecting it does not mint, transfer, or guarantee real BOP tokens. Any real-token reward system requires a separate server-verified design and audited contract.

## Run locally

Requirements: Node.js 20+ and npm 10+.

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Controls

- Move: Arrow keys or WASD.
- Mine adjacent ore: Space, Enter, or M.
- Talk / gather: E or the contextual action button.
- Mobile: on-screen directional pad and action button.
- Enter Hoarderville from the mine via the TOWN marker. Use the north trail to reach Crystalwood. Return south from Crystalwood to Hoarderville.

## Milestone

Crystalwood and the second Guild quest are the next playable content milestone. Development is paused here as requested.
