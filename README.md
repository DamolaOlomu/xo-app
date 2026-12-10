# X and O (v2)

Next.js 14 (App Router) + TypeScript + Tailwind. Deploys to Vercel with no configuration.

## What's in it
- Modes: single game (Easy/Medium/Hard), 5-stage story mode, local multiplayer
- Power-ups: Hint (shows the best move), Rewind (undo your move and the reply), Zap (erase an opponent mark)
- Coins, XP and levels, win-streak bonuses, daily login streak (7-day cycle with power-up gifts), 3 daily quests, 7 badges, power-up shop
- 11 themes (neon arcade, CRT, laser grid, boss battle, megacity, Game Boy, and more) unlocked with coins or badges
- Theme studio: change every colour, neon glow, mark thickness, roundness, win-highlight style, scanlines and grid
- All progress is saved in the browser (localStorage)

## Run locally
npm install
npm run dev

## Deploy
Push to GitHub, import the repo in Vercel, click Deploy. Or run `vercel` in this folder.

## Where to change things
- lib/themes.ts      add or edit themes (palette, font, highlight style, unlock rule)
- lib/profile.ts     coin rewards, XP, quests, badges, shop prices
- lib/game.ts        AI strength and story opponents
