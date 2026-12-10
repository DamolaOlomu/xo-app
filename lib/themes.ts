export type Vars = {
  bg: string; panel: string; ink: string; muted: string;
  x: string; o: string; line: string; win: string;
  glow: number; mark: number; radius: number;
};
export type HL = "fill" | "glow" | "pulse";
export type Custom = Partial<Vars> & { hl?: HL; scan?: boolean; grid?: boolean };
export type Unlock = { t: "free" } | { t: "coins"; n: number } | { t: "badge"; hint: string };
export type Theme = {
  id: string; label: string; mood: string; font: "bric" | "orb" | "pix";
  hl: HL; scan?: boolean; grid?: boolean; unlock: Unlock; v: Vars;
};

/* Palettes adapted from popular gaming/retro/cyberpunk palette collections
   (Neon Arcade, CRT Glow Arcade, Laser Grid, Neon Boss Battle, Midnight Megacity,
   Space Invader Mint, Pixel Pulse, Game Boy 4-colour). */
export const THEMES: Theme[] = [
  { id: "neon-arcade", label: "Neon Arcade", mood: "Electric and playful", font: "orb", hl: "glow", unlock: { t: "free" },
    v: { bg: "#0B0F1A", panel: "#121a30", ink: "#F7F7FF", muted: "#8f9bc0", x: "#00F5FF", o: "#FF2DAA", line: "#7C4DFF", win: "#7C4DFF", glow: 1, mark: 10, radius: 22 } },
  { id: "daylight", label: "Daylight", mood: "Clean and bright", font: "bric", hl: "fill", unlock: { t: "free" },
    v: { bg: "#eef0f7", panel: "#ffffff", ink: "#18205a", muted: "#5b6190", x: "#e4572e", o: "#1f6feb", line: "#18205a", win: "#ffd23f", glow: 0, mark: 10, radius: 22 } },
  { id: "game-boy", label: "Game Boy", mood: "Handheld nostalgia", font: "pix", hl: "fill", unlock: { t: "coins", n: 50 },
    v: { bg: "#9bbc0f", panel: "#8bac0f", ink: "#0f380f", muted: "#306230", x: "#0f380f", o: "#306230", line: "#0f380f", win: "#c8e04a", glow: 0, mark: 12, radius: 4 } },
  { id: "crt-glow", label: "CRT Glow", mood: "Late night arcade", font: "pix", hl: "pulse", scan: true, unlock: { t: "coins", n: 60 },
    v: { bg: "#1b1b3a", panel: "#24244d", ink: "#f7f7ff", muted: "#a5a5d6", x: "#4ef3c9", o: "#ff2e88", line: "#ffd166", win: "#ffd166", glow: 0.9, mark: 9, radius: 10 } },
  { id: "space-mint", label: "Space Mint", mood: "Cool and sci-fi", font: "bric", hl: "fill", unlock: { t: "coins", n: 70 },
    v: { bg: "#0d1b2a", panel: "#1b263b", ink: "#e9ecef", muted: "#9fb0c3", x: "#41ead4", o: "#ffd166", line: "#c7f9cc", win: "#41ead4", glow: 0.6, mark: 9, radius: 16 } },
  { id: "laser-grid", label: "Laser Grid", mood: "Synthwave nights", font: "orb", hl: "glow", grid: true, unlock: { t: "coins", n: 80 },
    v: { bg: "#050816", panel: "#0c1230", ink: "#f8f3ff", muted: "#8a86b3", x: "#08d9d6", o: "#ff2e63", line: "#f8f3ff", win: "#ff2e63", glow: 1.1, mark: 9, radius: 12 } },
  { id: "pixel-pulse", label: "Pixel Pulse", mood: "Fast and loud", font: "pix", hl: "pulse", grid: true, unlock: { t: "coins", n: 90 },
    v: { bg: "#0b1026", panel: "#121a45", ink: "#ffffff", muted: "#8d9bd6", x: "#00e5ff", o: "#ff2bd6", line: "#1936d2", win: "#f5ff4f", glow: 1.1, mark: 12, radius: 6 } },
  { id: "boss-battle", label: "Boss Battle", mood: "Final showdown", font: "orb", hl: "pulse", unlock: { t: "coins", n: 100 },
    v: { bg: "#0f0f1e", panel: "#181830", ink: "#ffffff", muted: "#9a9ac0", x: "#ff007f", o: "#00f0ff", line: "#ffe600", win: "#40ff8c", glow: 1.2, mark: 11, radius: 14 } },
  { id: "megacity", label: "Midnight Megacity", mood: "Cyberpunk skyline", font: "orb", hl: "glow", unlock: { t: "coins", n: 120 },
    v: { bg: "#080b1a", panel: "#101a3d", ink: "#f2f5ff", muted: "#8c9ad0", x: "#a3ff12", o: "#ec4899", line: "#2563eb", win: "#a3ff12", glow: 1, mark: 10, radius: 18 } },
  { id: "cozy-cabin", label: "Cozy Cabin", mood: "Warm and slow", font: "bric", hl: "fill", unlock: { t: "coins", n: 40 },
    v: { bg: "#e3ece0", panel: "#f6faf3", ink: "#26402f", muted: "#5d7a68", x: "#b5543a", o: "#3f7f5e", line: "#26402f", win: "#e9c46a", glow: 0, mark: 10, radius: 26 } },
  { id: "champion-gold", label: "Champion Gold", mood: "For the best only", font: "orb", hl: "glow", unlock: { t: "badge", hint: "Beat the Champion in Story mode" },
    v: { bg: "#12100a", panel: "#1e1a0e", ink: "#f4f1de", muted: "#b8ad8a", x: "#ffd166", o: "#f4f1de", line: "#ffd166", win: "#ffd166", glow: 0.8, mark: 10, radius: 20 } },
];

export function applyTheme(t: Theme, c: Custom) {
  const v = { ...t.v, ...c };
  const r = document.documentElement;
  const s = r.style;
  (["bg", "panel", "ink", "muted", "x", "o", "line", "win"] as const).forEach((k) => s.setProperty(`--${k}`, String(v[k])));
  s.setProperty("--glow", String(v.glow));
  s.setProperty("--mark", String(v.mark));
  s.setProperty("--radius", String(v.radius));
  s.setProperty("--font", `var(--f-${t.font})`);
  r.dataset.font = t.font;
  r.dataset.hl = c.hl ?? t.hl;
  r.dataset.scan = String(c.scan ?? !!t.scan);
  r.dataset.grid = String(c.grid ?? !!t.grid);
}
