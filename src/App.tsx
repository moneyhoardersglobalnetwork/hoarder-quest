import { useEffect, useRef, useState } from "react";
import { createHoarderGame, type GameSnapshot, type GameSave, type OreId } from "./game";

const SAVE_KEY = "hoarder-quest-save-v1";
const assets: { id: OreId; name: string; color: string }[] = [
  { id: "BTC", name: "Bitcoin Gold", color: "#e0a33b" },
  { id: "ETH", name: "Ether Crystal", color: "#9785db" },
  { id: "LTC", name: "Litecoin Silver", color: "#c0ccc4" },
  { id: "POL", name: "Polygon Shard", color: "#bc70cf" },
  { id: "LINK", name: "Oracle Gem", color: "#5b9ed8" },
  { id: "BOP", name: "BOP Ore", color: "#81d671" },
];

const empty: GameSnapshot = {
  player: { x: 8, y: 8 }, ores: [], inventory: { BTC: 0, ETH: 0, LTC: 0, POL: 0, LINK: 0, BOP: 0 },
  level: 1, xp: 0, message: "Loading Hoarder Valley...",
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ReturnType<typeof createHoarderGame> | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot>(empty);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createHoarderGame(canvas, setSnapshot);
    gameRef.current = game;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) setSaved(true);
    } catch { /* Private browsing may disable local storage. */ }
    return () => { game.dispose(); gameRef.current = null; };
  }, []);

  function saveGame() {
    try {
      const state = gameRef.current?.saveState();
      if (!state) return;
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, savedAt: new Date().toISOString() }));
      setSaved(true);
    } catch { setSaved(false); }
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as GameSave;
      gameRef.current?.loadState(data);
    } catch { setSnapshot(s => ({ ...s, message: "Could not read the local save." })); }
  }

  const totalOre = Object.values(snapshot.inventory).reduce((a, b) => a + b, 0);

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">HQ</span><div><strong>HOARDER QUEST</strong><small>MHGN HOARDER LABS</small></div></div>
        <div className="status"><span className="dot" /> OFFLINE ADVENTURE <span className="wallet">WALLET NOT REQUIRED</span></div>
      </header>

      <section className="hero">
        <div><p className="eyebrow">THE LOST BLOCKCHAIN</p><h1>HOARDER <em>QUEST</em></h1><p className="intro">Explore the forgotten mines. Discover six legendary digital minerals. Build your mining legacy.</p></div>
        <div className="rank-card"><small>HOARDER RANK</small><strong>ROOKIE</strong><span>MINING LEVEL {snapshot.level}</span></div>
      </section>

      <section className="game-layout">
        <div className="game-frame">
          <div className="screen-head"><span>HOARDER VALLEY · TRAINING MINE</span><span>LVL {snapshot.level} · XP {snapshot.xp}</span></div>
          <div className="canvas-wrap"><canvas ref={canvasRef} aria-label="Hoarder Quest mining game map" /></div>
          <div className="game-message"><span className="message-icon">!</span>{snapshot.message}</div>
          <div className="controls-row">
            <div className="keyboard-hint"><b>MOVE</b> WASD / ARROWS <span>·</span> <b>MINE</b> SPACE / ENTER / M</div>
            <button className="action-button" onClick={() => gameRef.current?.mine()}>⛏ MINE</button>
          </div>
        </div>

        <aside className="side-panel">
          <section className="panel"><div className="panel-title"><span>MINER PROFILE</span><span className="tiny-tag">ROOKIE</span></div><div className="profile-row"><div className="avatar">H</div><div><strong>New Hoarder</strong><small>Guild recruit · Level {snapshot.level}</small></div></div><div className="stat-grid"><div><small>MINING XP</small><strong>{snapshot.xp}</strong></div><div><small>ORE COLLECTED</small><strong>{totalOre}</strong></div></div><button className="subtle-button" onClick={saveGame}>SAVE PROGRESS</button><button className="subtle-button" onClick={loadSave}>LOAD LOCAL SAVE {saved ? "✓" : ""}</button></section>
          <section className="panel"><div className="panel-title"><span>MINERAL INVENTORY</span><span className="tiny-tag">{totalOre} TOTAL</span></div><div className="asset-list">{assets.map(a => <div className="asset-row" key={a.id}><span className="ore-icon" style={{ background: a.color }}>{a.id === "BOP" ? "$" : a.id[0]}</span><div className="asset-name"><strong>{a.id}</strong><small>{a.name}</small></div><b className="asset-count">{snapshot.inventory[a.id]}</b></div>)}</div></section>
          <section className="panel bop-panel"><div className="panel-title"><span>MHGN BOP REWARDS</span><span className="tiny-tag">COMING LATER</span></div><p>Wallet connection will be optional. Verified missions may unlock BOP token claims in a future release.</p><div className="reward-lock">◎ &nbsp; REAL BOP CLAIMS NOT ENABLED IN THIS PROTOTYPE</div></section>
        </aside>
      </section>

      <section className="bottom-bar"><div><strong>HOW TO PLAY</strong><span>Move one tile at a time · Stand next to ore · Press MINE to break deposits</span></div><div className="mobile-pad"><button onClick={() => gameRef.current?.move(0, -1)}>▲</button><div><button onClick={() => gameRef.current?.move(-1, 0)}>◀</button><button onClick={() => gameRef.current?.move(0, 1)}>▼</button><button onClick={() => gameRef.current?.move(1, 0)}>▶</button></div></div></section>
      <footer>© MHGN HOARDER LABS · HOARDER QUEST PROTOTYPE · GAMEPLAY FIRST, WALLET OPTIONAL</footer>
    </main>
  );
}
