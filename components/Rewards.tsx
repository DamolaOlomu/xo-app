"use client";

import {
  BADGES, DAILY, PKey, PRICES, Profile, buyPower, claimDaily, claimQuest, questDone, todays,
} from "@/lib/profile";

type Props = {
  p: Profile;
  setP: (f: (p: Profile) => Profile) => void;
  push: (n: string[]) => void;
  back: () => void;
};

const POWERS: [PKey, string, string][] = [
  ["hint", "💡 Hint", "Shows your best move"],
  ["undo", "↶ Rewind", "Takes back your last move and the reply"],
  ["zap", "⚡ Zap", "Erase one opponent mark (uses your turn)"],
];

export default function Rewards({ p, setP, push, back }: Props) {
  const idx = p.streak > 0 ? (p.streak - 1) % 7 : -1;
  const canClaim = !!p.lastDay && p.claimed !== p.lastDay;
  return (
    <section>
      <div className="top">
        <button className="pill" onClick={back}>Menu</button>
        <span className="mode">🪙 {p.coins}</span>
      </div>

      <h2>Daily streak 🔥 {p.streak}</h2>
      <div className="glass">
        <div className="pips">
          {DAILY.map((d, i) => <i key={i} className={i <= idx ? "on" : ""}>{d.i ? "🎁" : d.c}</i>)}
        </div>
        <button
          className="act" style={{ width: "100%" }} disabled={!canClaim}
          onClick={() => { const r = claimDaily(p); setP(() => r.p); push(r.notes); }}
        >
          {canClaim ? "Claim today’s reward" : "Come back tomorrow for more"}
        </button>
      </div>

      <h2>Today’s quests</h2>
      <div className="glass">
        {todays(p).map((q) => {
          const done = questDone(p, q), got = p.qDone.includes(q.id);
          const n = Math.min(p.qProg[q.key] || 0, q.target);
          return (
            <div className="q" key={q.id}>
              <div className="top"><span>{q.label}</span><span>{n}/{q.target}</span></div>
              <div className="bar" style={{ margin: "6px 0" }}><i style={{ width: `${(n / q.target) * 100}%` }} /></div>
              <button
                className="pill" style={{ width: "100%" }} disabled={!done || got}
                onClick={() => { setP((pr) => claimQuest(pr, q.id)); push([`Quest done: +${q.reward} coins`]); }}
              >
                {got ? "Claimed" : done ? `Claim +${q.reward} coins` : `Reward: ${q.reward} coins`}
              </button>
            </div>
          );
        })}
      </div>

      <h2>Power-up shop</h2>
      <div className="glass">
        {POWERS.map(([k, name, desc]) => (
          <div className="q" key={k}>
            <div className="top"><span>{name} (owned: {p.inv[k]})</span>
              <button className="pill" disabled={p.coins < PRICES[k]} onClick={() => setP((pr) => buyPower(pr, k))}>
                🪙 {PRICES[k]}
              </button>
            </div>
            <p className="hint-t">{desc}</p>
          </div>
        ))}
      </div>

      <h2>Badges ({p.badges.length}/{BADGES.length})</h2>
      <div className="badges">
        {BADGES.map((b) => (
          <div key={b.id} className={`badge${p.badges.includes(b.id) ? " got" : ""}`}>
            <b>{b.label}</b>{b.desc}
          </div>
        ))}
      </div>
    </section>
  );
}
