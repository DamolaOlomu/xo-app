"use client";

import { Custom, HL, THEMES } from "@/lib/themes";
import { Profile, buyTheme } from "@/lib/profile";

type Props = {
  p: Profile;
  setP: (f: (p: Profile) => Profile) => void;
  push: (n: string[]) => void;
  back: () => void;
};
type CK = "x" | "o" | "line" | "win" | "bg" | "panel" | "ink";

const COLORS: [CK, string][] = [
  ["x", "X marks"], ["o", "O marks"], ["line", "Board lines"], ["win", "Win highlight"],
  ["bg", "Background"], ["panel", "Panels"], ["ink", "Text"],
];
const SLIDERS: ["glow" | "mark" | "radius", string, number, number, number][] = [
  ["glow", "Neon glow", 0, 1.6, 0.1], ["mark", "Mark thickness", 6, 16, 1], ["radius", "Roundness", 0, 36, 2],
];

export default function Studio({ p, setP, push, back }: Props) {
  const th = THEMES.find((t) => t.id === p.theme) || THEMES[0];
  const m = { ...th.v, ...p.custom };
  const hl: HL = p.custom.hl ?? th.hl;
  const scan = p.custom.scan ?? !!th.scan;
  const grid = p.custom.grid ?? !!th.grid;
  const set = (k: keyof Custom, v: unknown) => setP((pr) => ({ ...pr, custom: { ...pr.custom, [k]: v } }));

  return (
    <section>
      <div className="top">
        <button className="pill" onClick={back}>Menu</button>
        <span className="mode">🪙 {p.coins}</span>
      </div>
      <h2>Themes</h2>
      <div className="tgrid">
        {THEMES.map((t) => {
          const own = p.themes.includes(t.id);
          const u = t.unlock;
          const label = own ? (p.theme === t.id ? "Equipped" : "Tap to equip")
            : u.t === "coins" ? `🔒 ${u.n} coins${p.coins >= u.n ? ", tap to unlock" : ""}`
            : u.t === "badge" ? `🔒 ${u.hint}` : "";
          const tap = () => {
            if (own) setP((pr) => ({ ...pr, theme: t.id, custom: {} }));
            else if (u.t === "coins" && p.coins >= u.n) {
              const r = buyTheme(p, t.id, u.n);
              setP(() => ({ ...r.p, theme: t.id, custom: {} }));
              push([`Unlocked ${t.label}`, ...r.notes]);
            }
          };
          return (
            <button key={t.id} className={`tcard${p.theme === t.id ? " on" : ""}`} onClick={tap} style={{ opacity: own ? 1 : 0.75 }}>
              <div className="sw">
                {[t.v.bg, t.v.x, t.v.o, t.v.line].map((c, i) => <i key={i} style={{ background: c }} />)}
              </div>
              <b>{t.label}</b>
              <small>{t.mood}</small>
              <small>{label}</small>
            </button>
          );
        })}
      </div>

      <h2>Make it yours</h2>
      <div className="glass">
        {COLORS.map(([k, label]) => (
          <label className="field" key={k}>
            {label}
            <input type="color" value={String(m[k])} onChange={(e) => set(k, e.target.value)} />
          </label>
        ))}
        {SLIDERS.map(([k, label, min, max, step]) => (
          <label className="field" key={k}>
            {label}
            <input type="range" min={min} max={max} step={step} value={m[k]} onChange={(e) => set(k, Number(e.target.value))} />
          </label>
        ))}
        <label className="field">
          Win highlight style
          <select value={hl} onChange={(e) => set("hl", e.target.value)}>
            <option value="fill">Fill</option>
            <option value="glow">Glow</option>
            <option value="pulse">Pulse</option>
          </select>
        </label>
        <label className="field">
          CRT scanlines
          <input type="checkbox" checked={scan} onChange={(e) => set("scan", e.target.checked)} />
        </label>
        <label className="field">
          Grid background
          <input type="checkbox" checked={grid} onChange={(e) => set("grid", e.target.checked)} />
        </label>
        <button className="pill" style={{ width: "100%", marginTop: 8 }} onClick={() => setP((pr) => ({ ...pr, custom: {} }))}>
          Reset to theme defaults
        </button>
      </div>
    </section>
  );
}
