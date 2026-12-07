export type Sym = "X" | "O";
export type Cell = Sym | null;

export const LINES: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6],
];

export const DIFFS = { easy: 0.75, medium: 0.4, hard: 0 } as const;
export type Diff = keyof typeof DIFFS;

/** err = chance the computer plays a random move instead of the best one */
export const STAGES = [
  { name: "Rookie", err: 0.85 },
  { name: "Rival", err: 0.6 },
  { name: "Tactician", err: 0.4 },
  { name: "Master", err: 0.2 },
  { name: "Champion", err: 0.06 },
];

export const THEMES = [
  { id: "calm", label: "Calm" },
  { id: "fired", label: "Fired up" },
  { id: "cozy", label: "Cozy" },
  { id: "midnight", label: "Midnight" },
];

export function winner(b: Cell[]): { s: Sym; line: number[] } | null {
  for (const l of LINES) {
    const v = b[l[0]];
    if (v && v === b[l[1]] && v === b[l[2]]) return { s: v, line: l };
  }
  return null;
}

function minimax(b: Cell[], s: Sym): { score: number; move: number } {
  const w = winner(b);
  if (w) return { score: w.s === "O" ? 10 : -10, move: -1 };
  const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (!free.length) return { score: 0, move: -1 };
  let best: { score: number; move: number } | null = null;
  for (const i of free) {
    b[i] = s;
    const r = minimax(b, s === "O" ? "X" : "O");
    b[i] = null;
    if (!best || (s === "O" && r.score > best.score) || (s === "X" && r.score < best.score)) {
      best = { score: r.score, move: i };
    }
  }
  return best as { score: number; move: number };
}

export function cpuMove(b: Cell[], err: number): number {
  const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (Math.random() < err) return free[Math.floor(Math.random() * free.length)];
  return minimax(b.slice(), "O").move;
}
