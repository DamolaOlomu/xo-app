"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Cell, DIFFS, Diff, STAGES, Sym, bestMove, cpuMove, winner } from "@/lib/game";
import { THEMES, applyTheme } from "@/lib/themes";
import { PKey, Profile, claimDaily, claimable, DAILY, fresh, level, load, save, settle, tick } from "@/lib/profile";
import Studio from "./Studio";
import Rewards from "./Rewards";

type Mode = "quick" | "story" | "two";
type Screen = "menu" | "game" | "studio" | "rewards";
const empty = (): Cell[] => Array(9).fill(null);

function Mark({ s }: { s: Sym }) {
  return s === "X" ? (
    <svg className="mark-x" viewBox="0 0 100 100" aria-hidden>
      <path pathLength={1} d="M10 10L90 90" />
      <path pathLength={1} d="M90 10L10 90" style={{ animationDelay: ".12s" }} />
    </svg>
  ) : (
    <svg className="mark-o" viewBox="0 0 100 100" aria-hidden>
      <circle pathLength={1} cx="50" cy="50" r="40" />
    </svg>
  );
}

function Confetti({ id }: { id: number }) {
  const parts = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => {
        const a = Math.random() * Math.PI * 2;
        const d = 120 + Math.random() * 220;
        return {
          dx: Math.cos(a) * d, dy: Math.sin(a) * d + 160, r: Math.random() * 720 - 360,
          c: ["var(--x)", "var(--o)", "var(--win)", "var(--ink)"][i % 4],
        };
      }),
    [id]
  );
  if (!id) return null;
  return (
    <div className="conf" aria-hidden>
      {parts.map((p, i) => (
        <span key={i} style={{ background: p.c, "--dx": `${p.dx}px`, "--dy": `${p.dy}px`, "--r": `${p.r}deg` } as React.CSSProperties} />
      ))}
    </div>
  );
}

export default function Game() {
  const [p, setP] = useState<Profile>(fresh());
  const pr = useRef(p);
  pr.current = p;
  const [ready, setReady] = useState(false);
  const [daily, setDaily] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [screen, setScreen] = useState<Screen>("menu");
  const [mode, setMode] = useState<Mode>("quick");
  const [diff, setDiff] = useState<Diff>("medium");
  const [stage, setStage] = useState(0);
  const [board, setBoard] = useState<Cell[]>(empty());
  const [turn, setTurn] = useState<Sym>("X");
  const [starter, setStarter] = useState<Sym>("X");
  const [score, setScore] = useState({ X: 0, O: 0, D: 0 });
  const [burst, setBurst] = useState(0);
  const [hint, setHint] = useState<number | null>(null);
  const [zapMode, setZapMode] = useState(false);
  const [snaps, setSnaps] = useState<Cell[][]>([]);
  const [used, setUsed] = useState(0);

  const w = winner(board);
  const draw = !w && board.every(Boolean);
  const over = !!w || draw;
  const two = mode === "two";
  const story = mode === "story";
  const err = story ? STAGES[stage].err : DIFFS[diff];
  const opp = story ? STAGES[stage].name : "Computer";
  const matchWon = story && score.X >= 2;
  const matchLost = story && score.O >= 2;
  const bad = draw || (!!w && !two && w.s === "O");

  useEffect(() => {
    const t = tick(load());
    setP(t.p); setReady(true);
    if (t.fresh) setDaily(true);
  }, []);
  useEffect(() => { if (ready) save(p); }, [p, ready]);
  useEffect(() => {
    if (!ready) return;
    applyTheme(THEMES.find((t) => t.id === p.theme) || THEMES[0], p.custom);
  }, [ready, p.theme, p.custom]);
  useEffect(() => {
    if (!notes.length) return;
    const t = setTimeout(() => setNotes([]), 4500);
    return () => clearTimeout(t);
  }, [notes]);

  /* computer's turn */
  useEffect(() => {
    if (screen !== "game" || two || over || turn !== "O") return;
    const t = setTimeout(() => placeAt(cpuMove(board, err)), 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, two, over, turn, board, err]);

  function finish(res: "win" | "draw" | "loss", next: Cell[]) {
    const newX = score.X + (res === "win" ? 1 : 0);
    const mul = story ? 1 + stage * 0.4 : { easy: 0.5, medium: 1, hard: 2 }[diff];
    const r = settle(pr.current, {
      res, power: used, tough: story ? stage >= 2 : diff === "hard",
      moves: next.filter((c) => c === "X").length, mul,
      matchWin: story && res === "win" && newX >= 2, stage, story,
    });
    setP(r.p); setNotes(r.notes);
  }

  function placeAt(i: number) {
    if (over || board[i]) return;
    if (!two && turn === "X") setSnaps((s) => [...s, board]);
    const next = [...board];
    next[i] = turn;
    setBoard(next); setHint(null);
    const r = winner(next);
    if (r) {
      setScore((s) => ({ ...s, [r.s]: s[r.s] + 1 }));
      if (two || r.s === "X") setBurst((b) => b + 1);
      if (!two) finish(r.s === "X" ? "win" : "loss", next);
    } else if (next.every(Boolean)) {
      setScore((s) => ({ ...s, D: s.D + 1 }));
      if (!two) finish("draw", next);
    } else {
      setTurn(turn === "X" ? "O" : "X");
    }
  }

  function clickCell(i: number) {
    if (zapMode) {
      if (board[i] !== "O") return;
      const next = [...board];
      next[i] = null;
      setBoard(next); setZapMode(false); setTurn("O"); setHint(null);
      spend("zap");
      return;
    }
    placeAt(i);
  }

  function spend(k: PKey) {
    setP((q) => ({ ...q, inv: { ...q.inv, [k]: Math.max(0, q.inv[k] - 1) } }));
    setUsed((u) => u + 1);
  }
  const canPower = screen === "game" && !two && !over && turn === "X";
  function useHint() {
    if (!canPower || p.inv.hint < 1) return;
    setHint(bestMove(board, "X")); spend("hint");
  }
  function useUndo() {
    if (!canPower || p.inv.undo < 1 || !snaps.length) return;
    setBoard(snaps[snaps.length - 1]); setSnaps(snaps.slice(0, -1)); setHint(null); setZapMode(false);
    spend("undo");
  }
  function useZap() {
    if (!canPower || p.inv.zap < 1 || !board.includes("O")) return;
    setZapMode(!zapMode);
  }

  function resetRound(s: Sym) {
    setStarter(s); setTurn(s); setBoard(empty()); setHint(null); setZapMode(false); setSnaps([]); setUsed(0);
  }
  const newRound = () => resetRound(starter === "X" ? "O" : "X");
  function startFresh() { setScore({ X: 0, O: 0, D: 0 }); resetRound("X"); }
  function start(m: Mode) {
    setMode(m);
    if (m === "story") setStage(p.story >= 5 ? 0 : p.story);
    startFresh();
    setScreen("game");
  }
  function act() {
    if (matchWon) { setStage(stage >= 4 ? 0 : stage + 1); startFresh(); }
    else if (matchLost) startFresh();
    else newRound();
  }

  const status = zapMode ? "Tap an O to zap it"
    : matchWon ? (stage >= 4 ? "You’re the champion!" : `You beat ${opp}!`)
    : matchLost ? `${opp} takes the match.`
    : w ? (two ? `Player ${w.s} wins!` : w.s === "X" ? "You win!" : `${opp} wins.`)
    : draw ? "It’s a draw."
    : two ? `Player ${turn}’s move` : turn === "X" ? "Your move" : "Thinking…";
  const actLabel = matchWon ? (stage >= 4 ? "Play the path again" : "Next opponent")
    : matchLost ? "Rematch" : story && over ? "Next round" : "New round";
  const modeLabel = two ? "Multiplayer" : story ? `Story ${stage + 1}/5 · first to 2` : `Single game · ${diff}`;
  const pt = (n: number) => [(n % 3) * 100 + 50, Math.floor(n / 3) * 100 + 50];

  const goal = THEMES.filter((t) => t.unlock.t === "coins" && !p.themes.includes(t.id))
    .sort((a, b) => (a.unlock.t === "coins" && b.unlock.t === "coins" ? a.unlock.n - b.unlock.n : 0))[0];
  const goalCost = goal && goal.unlock.t === "coins" ? goal.unlock.n : 0;
  const claim = claimable(p);
  const dIdx = p.streak > 0 ? (p.streak - 1) % 7 : 0;
  const dReward = DAILY[dIdx];
  const push = (n: string[]) => setNotes(n);

  return (
    <main>
      <h1><span style={{ color: "var(--x)" }}>X</span> <span style={{ color: "var(--ink)", textShadow: "none" }}>and</span> <span style={{ color: "var(--o)" }}>O</span></h1>

      {screen === "menu" && (
        <section>
          <div className="glass">
            <div className="stats"><span>🪙 {p.coins}</span><span>Level {level(p.xp)}</span><span>🔥 {p.streak} day{p.streak === 1 ? "" : "s"}</span></div>
            <div className="bar" style={{ marginTop: 10 }}><i style={{ width: `${p.xp % 100}%` }} /></div>
            <p className="hint-t">
              {100 - (p.xp % 100)} XP to level {level(p.xp) + 1}
              {goal ? ` · ${p.coins >= goalCost ? `you can unlock ${goal.label}!` : `${goalCost - p.coins} coins to unlock ${goal.label}`}` : ""}
            </p>
          </div>

          <div className="glass card">
            <b>Single game</b><span>One round at a time against the computer.</span>
            <div className="row" style={{ marginTop: 10 }} role="group" aria-label="Difficulty">
              {(Object.keys(DIFFS) as Diff[]).map((d) => (
                <button key={d} className="pill" aria-pressed={diff === d} onClick={() => setDiff(d)}>{d[0].toUpperCase() + d.slice(1)}</button>
              ))}
            </div>
            <button className="act" style={{ width: "100%", marginTop: 10 }} onClick={() => start("quick")}>Play</button>
          </div>
          <button className="glass card btn" onClick={() => start("story")}>
            <b>Story mode</b>
            <span>
              {p.story >= 5 ? "You’re the champion. Play the path again."
                : p.story > 0 ? `Continue: stage ${p.story + 1} of 5, ${STAGES[p.story].name}.`
                : "Beat five opponents on the path to champion."}
            </span>
          </button>
          <button className="glass card btn" onClick={() => start("two")}>
            <b>Multiplayer</b><span>Two players, one screen. No power-ups, pure skill.</span>
          </button>
          <div className="row">
            <button className="pill" onClick={() => setScreen("studio")}>🎨 Themes</button>
            <button className="pill" onClick={() => setScreen("rewards")}>
              🎁 Rewards{claim > 0 && <span className="dot">{claim}</span>}
            </button>
          </div>
        </section>
      )}

      {screen === "studio" && <Studio p={p} setP={setP} push={push} back={() => setScreen("menu")} />}
      {screen === "rewards" && <Rewards p={p} setP={setP} push={push} back={() => setScreen("menu")} />}

      {screen === "game" && (
        <section>
          <div className="top">
            <button className="pill" onClick={() => setScreen("menu")}>Menu</button>
            <span className="mode">{modeLabel} · 🪙 {p.coins}</span>
          </div>

          {story && (
            <div className="path" aria-label="Story path">
              {STAGES.map((s, i) => (
                <div key={s.name} className={`node${i < stage || i < p.story ? " done" : ""}${i === stage ? " cur" : ""}`}>
                  <i>{i < stage || i < p.story ? "✓" : i + 1}</i>{s.name}
                </div>
              ))}
            </div>
          )}

          <div className="score">
            <div className="glass sx"><b key={score.X}>{score.X}</b><span>{two ? "Player X" : "You (X)"}</span></div>
            <div className="glass"><b key={score.D}>{score.D}</b><span>Draws</span></div>
            <div className="glass so"><b key={score.O}>{score.O}</b><span>{two ? "Player O" : `${opp} (O)`}</span></div>
          </div>

          <p className="status" aria-live="polite">{status}</p>

          <div style={{ position: "relative" }}>
            <div className={`board${over && bad ? " shake" : ""}`} role="grid" aria-label="Game board">
              {board.map((c, i) => (
                <button
                  key={i}
                  className={`cell${w?.line.includes(i) ? " win" : ""}${hint === i ? " hint" : ""}${zapMode && c === "O" ? " zap" : ""}`}
                  disabled={over || (zapMode ? c !== "O" : !!c || (!two && turn !== "X"))}
                  aria-label={`Square ${i + 1}, ${c ?? "empty"}`}
                  onClick={() => clickCell(i)}
                >
                  {c && <Mark s={c} />}
                </button>
              ))}
            </div>
            {w && (
              <svg className="strike" viewBox="0 0 300 300" aria-hidden>
                <line pathLength={1} x1={pt(w.line[0])[0]} y1={pt(w.line[0])[1]} x2={pt(w.line[2])[0]} y2={pt(w.line[2])[1]} />
              </svg>
            )}
          </div>

          {!two && (
            <div className="row powers" role="group" aria-label="Power-ups">
              <button className="pill" disabled={!canPower || p.inv.hint < 1} onClick={useHint}>💡 Hint<small>×{p.inv.hint}</small></button>
              <button className="pill" disabled={!canPower || p.inv.undo < 1 || !snaps.length} onClick={useUndo}>↶ Rewind<small>×{p.inv.undo}</small></button>
              <button className={`pill${zapMode ? " on" : ""}`} disabled={!canPower || p.inv.zap < 1 || !board.includes("O")} onClick={useZap}>⚡ Zap<small>×{p.inv.zap}</small></button>
            </div>
          )}

          <button className="act" onClick={act}>{actLabel}</button>
        </section>
      )}

      {daily && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Daily reward">
          <div className="glass">
            <h2 style={{ margin: 0 }}>{p.back ? "Welcome back!" : "Daily reward"}</h2>
            <p className="hint-t">🔥 Day {p.streak} streak</p>
            <div className="pips">
              {DAILY.map((d, i) => <i key={i} className={i <= dIdx ? "on" : ""}>{d.i ? "🎁" : d.c}</i>)}
            </div>
            <p>+{dReward.c + (p.back ? 15 : 0)} coins{dReward.i ? ` and a free ${dReward.i}` : ""}</p>
            <button className="act" style={{ width: "100%" }} onClick={() => { const r = claimDaily(p); setP(r.p); setNotes(r.notes); setDaily(false); }}>
              Claim
            </button>
          </div>
        </div>
      )}

      <div className="toasts" aria-live="polite">{notes.map((n, i) => <div key={i}>{n}</div>)}</div>
      <Confetti key={burst} id={burst} />
    </main>
  );
}
