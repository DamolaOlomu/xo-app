"use client";

import { useEffect, useMemo, useState } from "react";
import { Cell, DIFFS, Diff, STAGES, Sym, THEMES, cpuMove, winner } from "@/lib/game";

type Mode = "quick" | "story" | "two";
const empty = (): Cell[] => Array(9).fill(null);

function Mark({ s }: { s: Sym }) {
  return s === "X" ? (
    <svg viewBox="0 0 100 100" aria-hidden>
      <path className="mx" pathLength={1} d="M10 10L90 90" />
      <path className="mx" pathLength={1} d="M90 10L10 90" style={{ animationDelay: ".12s" }} />
    </svg>
  ) : (
    <svg viewBox="0 0 100 100" aria-hidden>
      <circle className="mo" pathLength={1} cx="50" cy="50" r="40" />
    </svg>
  );
}

function Confetti({ id }: { id: number }) {
  const parts = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => {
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
  const [screen, setScreen] = useState<"menu" | "game">("menu");
  const [mode, setMode] = useState<Mode>("quick");
  const [diff, setDiff] = useState<Diff>("medium");
  const [stage, setStage] = useState(0);
  const [unlocked, setUnlocked] = useState(0);
  const [theme, setThemeState] = useState<string | null>(null);
  const [board, setBoard] = useState<Cell[]>(empty());
  const [turn, setTurn] = useState<Sym>("X");
  const [starter, setStarter] = useState<Sym>("X");
  const [score, setScore] = useState({ X: 0, O: 0, D: 0 });
  const [burst, setBurst] = useState(0);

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

  /* restore saved theme + story progress */
  useEffect(() => {
    try {
      const t = localStorage.getItem("xo-theme");
      if (t) { document.documentElement.setAttribute("data-theme", t); setThemeState(t); }
      const u = parseInt(localStorage.getItem("xo-story") || "0", 10);
      if (!isNaN(u)) setUnlocked(u);
    } catch {}
  }, []);

  function setTheme(t: string) {
    document.documentElement.setAttribute("data-theme", t);
    setThemeState(t);
    try { localStorage.setItem("xo-theme", t); } catch {}
  }

  /* save story progress when a match is won */
  useEffect(() => {
    if (!matchWon) return;
    const next = Math.max(unlocked, stage + 1);
    if (next !== unlocked) {
      setUnlocked(next);
      try { localStorage.setItem("xo-story", String(next)); } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchWon, stage]);

  /* computer's turn */
  useEffect(() => {
    if (screen !== "game" || two || over || turn !== "O") return;
    const t = setTimeout(() => placeAt(cpuMove(board, err)), 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, two, over, turn, board, err]);

  function placeAt(i: number) {
    if (over || board[i]) return;
    const next = [...board];
    next[i] = turn;
    setBoard(next);
    const r = winner(next);
    if (r) {
      setScore((s) => ({ ...s, [r.s]: s[r.s] + 1 }));
      if (two || r.s === "X") setBurst((b) => b + 1);
    } else if (next.every(Boolean)) {
      setScore((s) => ({ ...s, D: s.D + 1 }));
    } else {
      setTurn(turn === "X" ? "O" : "X");
    }
  }

  function newRound() {
    const s: Sym = starter === "X" ? "O" : "X";
    setStarter(s); setTurn(s); setBoard(empty());
  }
  function startFresh() {
    setScore({ X: 0, O: 0, D: 0 }); setStarter("X"); setTurn("X"); setBoard(empty());
  }
  function start(m: Mode) {
    setMode(m);
    if (m === "story") setStage(unlocked >= 5 ? 0 : unlocked);
    startFresh();
    setScreen("game");
  }
  function act() {
    if (matchWon) { setStage(stage >= 4 ? 0 : stage + 1); startFresh(); }
    else if (matchLost) startFresh();
    else newRound();
  }

  const status = matchWon
    ? stage >= 4 ? "You’re the champion!" : `You beat ${opp}!`
    : matchLost ? `${opp} takes the match.`
    : w ? (two ? `Player ${w.s} wins!` : w.s === "X" ? "You win!" : `${opp} wins.`)
    : draw ? "It’s a draw."
    : two ? `Player ${turn}’s move`
    : turn === "X" ? "Your move" : "Thinking…";

  const actLabel = matchWon ? (stage >= 4 ? "Play the path again" : "Next opponent")
    : matchLost ? "Rematch" : story && over ? "Next round" : "New round";

  const modeLabel = two ? "Multiplayer"
    : story ? `Story: stage ${stage + 1} of 5, first to 2 rounds` : `Single game: ${diff}`;

  const pt = (n: number) => [(n % 3) * 100 + 50, Math.floor(n / 3) * 100 + 50];

  return (
    <main>
      <h1><span style={{ color: "var(--x)" }}>X</span> and <span style={{ color: "var(--o)" }}>O</span></h1>

      <div className="themes" role="group" aria-label="Theme by mood">
        {THEMES.map((t) => (
          <button key={t.id} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>{t.label}</button>
        ))}
      </div>

      {screen === "menu" ? (
        <section className="menu">
          <div className="card">
            <b>Single game</b><span>One round at a time against the computer.</span>
            <div className="seg" role="group" aria-label="Difficulty">
              {(Object.keys(DIFFS) as Diff[]).map((d) => (
                <button key={d} aria-pressed={diff === d} onClick={() => setDiff(d)}>{d[0].toUpperCase() + d.slice(1)}</button>
              ))}
            </div>
            <div className="seg"><button onClick={() => start("quick")}>Play</button></div>
          </div>
          <button className="card" onClick={() => start("story")}>
            <b>Story mode</b>
            <span>
              {unlocked >= 5 ? "You’re the champion. Play the path again."
                : unlocked > 0 ? `Continue: stage ${unlocked + 1} of 5, ${STAGES[unlocked].name}.`
                : "Beat five opponents on the path to champion."}
            </span>
          </button>
          <button className="card" onClick={() => start("two")}>
            <b>Multiplayer</b><span>Two players, one screen. Pass the device between turns.</span>
          </button>
        </section>
      ) : (
        <section className="menu">
          <div className="top">
            <button className="back" onClick={() => setScreen("menu")}>Menu</button>
            <span className="mode">{modeLabel}</span>
          </div>

          {story && (
            <div className="path" aria-label="Story path">
              {STAGES.map((s, i) => (
                <div key={s.name} className={`node${i < stage || i < unlocked ? " done" : ""}${i === stage ? " cur" : ""}`}>
                  <i>{i < stage || i < unlocked ? "✓" : i + 1}</i>{s.name}
                </div>
              ))}
            </div>
          )}

          <div className="score">
            <div className="sx"><b key={score.X}>{score.X}</b><span>{two ? "Player X" : "You (X)"}</span></div>
            <div><b key={score.D}>{score.D}</b><span>Draws</span></div>
            <div className="so"><b key={score.O}>{score.O}</b><span>{two ? "Player O" : `${opp} (O)`}</span></div>
          </div>

          <p className="status" aria-live="polite">{status}</p>

          <div style={{ position: "relative" }}>
            <div className={`board${over && bad ? " shake" : ""}`} role="grid" aria-label="Game board">
              {board.map((c, i) => (
                <button
                  key={i}
                  className={`cell${w?.line.includes(i) ? " win" : ""}`}
                  disabled={over || !!c || (!two && turn !== "X")}
                  aria-label={`Square ${i + 1}, ${c ?? "empty"}`}
                  onClick={() => placeAt(i)}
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

          <button className="act" onClick={act}>{actLabel}</button>
        </section>
      )}

      <Confetti key={burst} id={burst} />
    </main>
  );
}
