import type { Custom } from "./themes";

export type Inv = { hint: number; undo: number; zap: number };
export type PKey = keyof Inv;
export type Profile = {
  coins: number; xp: number; streak: number; lastDay: string; claimed: string; back: boolean;
  wins: number; rounds: number; winStreak: number; story: number;
  inv: Inv; themes: string[]; badges: string[];
  qDay: string; qProg: Record<string, number>; qDone: string[];
  theme: string; custom: Custom;
};
export type Ev = {
  res: "win" | "draw" | "loss"; power: number; tough: boolean; moves: number;
  mul: number; matchWin: boolean; stage: number; story: boolean;
};

export const fresh = (): Profile => ({
  coins: 50, xp: 0, streak: 0, lastDay: "", claimed: "", back: false,
  wins: 0, rounds: 0, winStreak: 0, story: 0,
  inv: { hint: 2, undo: 1, zap: 1 }, themes: ["neon-arcade", "daylight"], badges: [],
  qDay: "", qProg: {}, qDone: [], theme: "neon-arcade", custom: {},
});

const KEY = "xo-profile-v2";
export const dayKey = (d = new Date()) => d.toLocaleDateString("en-CA");
export function load(): Profile {
  try { const r = localStorage.getItem(KEY); if (r) return { ...fresh(), ...JSON.parse(r) }; } catch {}
  return fresh();
}
export function save(p: Profile) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} }
export const level = (xp: number) => Math.floor(xp / 100) + 1;

/* ---------- daily login streak ---------- */
export const DAILY: { c: number; i?: PKey }[] = [
  { c: 10 }, { c: 15 }, { c: 20, i: "hint" }, { c: 25 }, { c: 30, i: "undo" }, { c: 40 }, { c: 60, i: "zap" },
];
export function tick(p: Profile): { p: Profile; fresh: boolean } {
  const today = dayKey();
  const q = p.qDay !== today ? { ...p, qDay: today, qProg: {}, qDone: [] } : p;
  if (p.lastDay === today) return { p: q, fresh: false };
  const y = dayKey(new Date(Date.now() - 864e5));
  const streak = p.lastDay === y ? p.streak + 1 : 1;
  return { p: { ...q, lastDay: today, streak, claimed: "", back: !!p.lastDay && p.lastDay !== y }, fresh: true };
}
export function claimDaily(p: Profile): { p: Profile; notes: string[] } {
  if (p.claimed === dayKey()) return { p, notes: [] };
  const d = DAILY[(p.streak - 1) % 7];
  let np: Profile = { ...p, claimed: dayKey(), coins: p.coins + d.c + (p.back ? 15 : 0) };
  if (d.i) np = { ...np, inv: { ...np.inv, [d.i]: np.inv[d.i] + 1 } };
  const a = award(np);
  return { p: a.p, notes: [`Daily reward: +${d.c + (p.back ? 15 : 0)} coins${d.i ? ` and a ${d.i}` : ""}`, ...a.notes] };
}

/* ---------- daily quests ---------- */
export const QUESTS = [
  { id: "win3", label: "Win 3 rounds", key: "wins", target: 3, reward: 20 },
  { id: "play5", label: "Play 5 rounds", key: "rounds", target: 5, reward: 15 },
  { id: "tough", label: "Beat a tough opponent", key: "hardWins", target: 1, reward: 30 },
  { id: "clean", label: "Win 2 rounds without power-ups", key: "cleanWins", target: 2, reward: 25 },
  { id: "power", label: "Use 2 power-ups", key: "powers", target: 2, reward: 15 },
];
export const todays = (p: Profile) => {
  const s = [...p.qDay].reduce((a, c) => a + c.charCodeAt(0), 0);
  return [0, 2, 4].map((o) => QUESTS[(s + o) % 5]);
};
export const questDone = (p: Profile, q: (typeof QUESTS)[number]) => (p.qProg[q.key] || 0) >= q.target;
export function claimQuest(p: Profile, id: string): Profile {
  const q = QUESTS.find((x) => x.id === id);
  if (!q || p.qDone.includes(id) || !questDone(p, q)) return p;
  return { ...p, coins: p.coins + q.reward, qDone: [...p.qDone, id] };
}
export const claimable = (p: Profile) =>
  todays(p).filter((q) => questDone(p, q) && !p.qDone.includes(q.id)).length +
  (p.lastDay && p.claimed !== p.lastDay ? 1 : 0);

/* ---------- badges ---------- */
export const BADGES = [
  { id: "first", label: "First Blood", desc: "Win your first round" },
  { id: "w10", label: "Veteran", desc: "Win 10 rounds" },
  { id: "hot", label: "On Fire", desc: "Win 3 rounds in a row" },
  { id: "speed", label: "Speedrunner", desc: "Win in 3 moves, no power-ups" },
  { id: "champ", label: "Champion", desc: "Beat the Champion in Story mode" },
  { id: "loyal", label: "Regular", desc: "Reach a 7-day streak" },
  { id: "coll", label: "Collector", desc: "Own 6 themes" },
];
export function award(p: Profile, e?: Ev): { p: Profile; notes: string[] } {
  const t: Record<string, boolean> = {
    first: p.wins >= 1, w10: p.wins >= 10, hot: p.winStreak >= 3,
    speed: !!e && e.res === "win" && e.moves === 3 && e.power === 0,
    champ: !!e && e.story && e.stage === 4 && e.matchWin,
    loyal: p.streak >= 7, coll: p.themes.length >= 6,
  };
  const ids = BADGES.filter((b) => t[b.id] && !p.badges.includes(b.id)).map((b) => b.id);
  if (!ids.length) return { p, notes: [] };
  const np: Profile = { ...p, badges: [...p.badges, ...ids], coins: p.coins + 25 * ids.length };
  if (ids.includes("champ") && !np.themes.includes("champion-gold")) np.themes = [...np.themes, "champion-gold"];
  return { p: np, notes: ids.map((i) => `Badge: ${BADGES.find((b) => b.id === i)!.label} (+25 coins)`) };
}

/* ---------- round results ---------- */
export function settle(p: Profile, e: Ev): { p: Profile; notes: string[] } {
  const notes: string[] = [];
  const w = e.res === "win";
  const winStreak = w ? p.winStreak + 1 : 0;
  let coins = w ? Math.round(10 * e.mul) : e.res === "draw" ? 3 : 1;
  if (w) coins += Math.min(10, 2 * (winStreak - 1));
  if (e.matchWin) { coins += 20 + e.stage * 10; notes.push(`Opponent beaten! Bonus +${20 + e.stage * 10} coins`); }
  const xp = w ? 30 : e.res === "draw" ? 10 : 5;
  const l0 = level(p.xp), l1 = level(p.xp + xp);
  if (l1 > l0) { coins += 20 * (l1 - l0); notes.push(`Level ${l1}! +20 coins`); }
  const qp = { ...p.qProg };
  const add = (k: string, n = 1) => { qp[k] = (qp[k] || 0) + n; };
  add("rounds");
  if (w) { add("wins"); if (e.tough) add("hardWins"); if (e.power === 0) add("cleanWins"); }
  if (e.power) add("powers", e.power);
  const np: Profile = {
    ...p, coins: p.coins + coins, xp: p.xp + xp, wins: p.wins + (w ? 1 : 0), rounds: p.rounds + 1,
    winStreak, qProg: qp, story: e.matchWin ? Math.max(p.story, e.stage + 1) : p.story,
  };
  notes.unshift(`+${coins} coins, +${xp} XP${w && winStreak > 1 ? ` (${winStreak} win streak)` : ""}`);
  const a = award(np, e);
  return { p: a.p, notes: [...notes, ...a.notes] };
}

/* ---------- shop ---------- */
export const PRICES: Inv = { hint: 15, undo: 20, zap: 30 };
export function buyPower(p: Profile, k: PKey): Profile {
  if (p.coins < PRICES[k]) return p;
  return { ...p, coins: p.coins - PRICES[k], inv: { ...p.inv, [k]: p.inv[k] + 1 } };
}
export function buyTheme(p: Profile, id: string, cost: number): { p: Profile; notes: string[] } {
  if (p.coins < cost || p.themes.includes(id)) return { p, notes: [] };
  return award({ ...p, coins: p.coins - cost, themes: [...p.themes, id] });
}
