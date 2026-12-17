# Hoarder Quest

A retro Game Boy-inspired crypto-mining RPG prototype from MHGN Hoarder Labs.

## Current prototype

- Kaboom-powered 8-bit tile map.
- Four-direction grid movement (arrow keys or WASD).
- Adjacent mining (Space, Enter, M, or the MINE button).
- Six collectible in-game mineral types: BTC, ETH, LTC, POL, LINK, and BOP.
- Ore durability, mining XP, level progression, and a basic inventory.
- Full local save/load for player position, remaining deposits, inventory, level, and XP.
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
- Mobile: use the on-screen directional pad and MINE button.

## Planned next work

1. Persist and restore the complete world state (position, depleted deposits, inventory, level).
2. Add dedicated sprite sheets, tile maps, sound effects, and character animations.
3. Add Hoarder Town, NPC dialogue, quests, equipment shop, and upgrade progression.
4. Add account-based cloud saves without requiring a wallet.
5. Design the optional BOP reward service, anti-cheat checks, claim flow, and contract independently.
