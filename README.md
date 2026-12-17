# Hoarder Quest

A retro Game Boy-inspired crypto-mining RPG prototype from MHGN Hoarder Labs.

## Current prototype

- Kaboom-powered 8-bit tile map with two explorable areas: Hoarder Valley and Hoarderville.
- Four-direction grid movement (arrow keys or WASD).
- Walk from the mine into Hoarderville and return through the southern town gate.
- Meet Mara, the Hoarderville Guild guide, and interact with her using **E** or the TALK button.
- First Guild quest: mine any two ore deposits, return to Mara, and claim a 40 XP bonus.
- Six collectible in-game mineral types: BTC, ETH, LTC, POL, LINK, and BOP.
- Ore durability, mining XP, level progression, and a basic inventory.
- Local save/load includes player location, remaining deposits, inventory, level, XP, and Guild quest progress.
- Wallet-free gameplay; real BOP claims are deliberately not enabled.

**Important:** In-game ore is fictional gameplay inventory. Collecting BOP Ore does not mint, transfer, or guarantee real BOP tokens. Real-token rewards will require a separately designed, server-verified reward system and audited contract.

## Requirements

- Node.js 20+
- npm 10+

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

## Controls

- Move: Arrow keys or WASD.
- Mine adjacent deposit: Space, Enter, or M.
- Talk to Mara while beside her: E or the TALK button.
- Mobile: use the on-screen directional pad and action button.
- Enter Hoarderville by walking onto the TOWN marker in Hoarder Valley; return through the southern gate.

## Next milestone

Hoarderville and the first Guild quest are the current prototype milestone. Further game development is intentionally paused here for the next game prototype.
