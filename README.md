# X and O

Tic-tac-toe built with Next.js 14 (App Router), TypeScript and Tailwind CSS.

Features: single games with Easy/Medium/Hard, a five-stage story mode (path to champion, progress saved in the browser), local two-player multiplayer, animated marks and win line, confetti, and four mood themes (Calm, Fired up, Cozy, Midnight).

## Run locally
```
npm install
npm run dev
```
Open http://localhost:3000

## Deploy on Vercel
1. Push this folder to a GitHub repository.
2. In Vercel choose "Add New... > Project", import the repo. Vercel detects Next.js automatically; no settings or environment variables are needed.
3. Click Deploy.

Or with the CLI: `npm i -g vercel` then run `vercel` in this folder.

## Structure
- `lib/game.ts` game rules, computer AI (minimax with a mistake rate), stages, themes
- `components/Game.tsx` UI and game state
- `app/globals.css` theme variables and animations
