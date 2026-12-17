import kaboom from "kaboom";

export type OreId = "BTC" | "ETH" | "LTC" | "POL" | "LINK" | "BOP";
export type OreNode = { id: number; x: number; y: number; asset: OreId; hp: number; maxHp: number };
export type GameSnapshot = {
  player: { x: number; y: number };
  ores: OreNode[];
  inventory: Record<OreId, number>;
  level: number;
  xp: number;
  message: string;
};
export type GameSave = {
  player: { x: number; y: number };
  ores: OreNode[];
  inventory: Record<OreId, number>;
  level: number;
  xp: number;
};

const TILE = 32;
const COLS = 18;
const ROWS = 13;
const W = COLS * TILE;
const H = ROWS * TILE;

const PALETTE: Record<OreId, [number, number, number]> = {
  BTC: [224, 157, 48], ETH: [151, 133, 219], LTC: [192, 204, 196],
  POL: [188, 112, 207], LINK: [91, 158, 216], BOP: [129, 214, 113],
};
const GLYPH: Record<OreId, string> = { BTC: "B", ETH: "E", LTC: "L", POL: "P", LINK: "C", BOP: "$" };

const initialOres: OreNode[] = [
  { id: 1, x: 5, y: 4, asset: "LTC", hp: 1, maxHp: 1 },
  { id: 2, x: 12, y: 3, asset: "ETH", hp: 2, maxHp: 2 },
  { id: 3, x: 14, y: 8, asset: "POL", hp: 2, maxHp: 2 },
  { id: 4, x: 4, y: 9, asset: "LINK", hp: 3, maxHp: 3 },
  { id: 5, x: 9, y: 2, asset: "BTC", hp: 4, maxHp: 4 },
  { id: 6, x: 10, y: 10, asset: "BOP", hp: 3, maxHp: 3 },
];

const walls = new Set<string>();
for (let x = 0; x < COLS; x++) { walls.add(`${x},0`); walls.add(`${x},${ROWS - 1}`); }
for (let y = 0; y < ROWS; y++) { walls.add(`0,${y}`); walls.add(`${COLS - 1},${y}`); }
[[3,2],[3,3],[3,4],[7,5],[8,5],[9,5],[7,6],[7,7],[15,3],[15,4],[15,5],[2,7],[2,8],[2,9],[12,9],[13,9],[14,9],[6,10],[7,10]].forEach(([x,y])=>walls.add(`${x},${y}`));

export function createHoarderGame(
  canvas: HTMLCanvasElement,
  onChange: (snapshot: GameSnapshot) => void,
) {
  const k = kaboom({
    canvas, width: W, height: H, scale: 1, crisp: true,
    background: [30, 57, 40], global: false, touchToMouse: true,
  });

  const inventory: Record<OreId, number> = { BTC: 0, ETH: 0, LTC: 0, POL: 0, LINK: 0, BOP: 0 };
  let player = { x: 8, y: 8 };
  let ores = initialOres.map(o => ({ ...o }));
  let xp = 0;
  let message = "Welcome, rookie! Find an ore deposit and mine it.";
  let miningPower = 1;
  let level = 1;
  let disposed = false;

  const publish = () => onChange({
    player: { ...player }, ores: ores.map(o => ({ ...o })),
    inventory: { ...inventory }, level, xp, message,
  });

  function draw() {
    if (disposed) return;
    k.destroyAll();
    // Checkerboard grass floor, cave paths and walls.
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const shade: [number, number, number] = (x + y) % 2 === 0 ? [119, 164, 111] : [108, 153, 101];
      k.add([k.rect(TILE, TILE), k.pos(x * TILE, y * TILE), k.color(...shade), k.outline(1, [83, 125, 83])]);
      if (walls.has(`${x},${y}`)) {
        k.add([k.rect(TILE - 2, TILE - 2), k.pos(x * TILE + 1, y * TILE + 1), k.color(57, 91, 64), k.outline(2, [35, 67, 47])]);
        k.add([k.rect(10, 5), k.pos(x * TILE + 5, y * TILE + 6), k.color(85, 119, 79)]);
      }
    }
    // Entrance and mining tracks.
    k.add([k.rect(26, 26), k.pos(16 * TILE + 3, 10 * TILE + 3), k.color(205, 190, 119), k.outline(2, [89, 87, 52])]);
    k.add([k.text("EXIT", { size: 7 }), k.pos(16 * TILE + 6, 10 * TILE + 12), k.color(38, 56, 37)]);
    for (const ore of ores) {
      const c = PALETTE[ore.asset];
      k.add([k.rect(23, 23), k.pos(ore.x * TILE + 4, ore.y * TILE + 4), k.color(...c), k.outline(3, [49, 73, 49])]);
      k.add([k.text(GLYPH[ore.asset], { size: 15, font: "monospace" }), k.pos(ore.x * TILE + 10, ore.y * TILE + 7), k.color(35, 51, 35)]);
      k.add([k.text(`${ore.hp}`, { size: 8 }), k.pos(ore.x * TILE + 24, ore.y * TILE + 22), k.color(255, 255, 220)]);
    }
    // Player: green tunic, face and pickaxe.
    const px = player.x * TILE, py = player.y * TILE;
    k.add([k.rect(18, 22), k.pos(px + 7, py + 7), k.color(47, 91, 52), k.outline(2, [25, 54, 34])]);
    k.add([k.rect(12, 9), k.pos(px + 10, py + 3), k.color(222, 190, 133), k.outline(1, [85, 68, 46])]);
    k.add([k.rect(17, 5), k.pos(px + 7, py + 1), k.color(61, 107, 58)]);
    k.add([k.rect(12, 3), k.pos(px + 19, py + 17), k.color(211, 205, 170)]);
    publish();
  }

  function move(dx: number, dy: number) {
    const nx = player.x + dx, ny = player.y + dy;
    if (nx < 1 || nx >= COLS - 1 || ny < 1 || ny >= ROWS - 1 || walls.has(`${nx},${ny}`) || ores.some(o => o.x === nx && o.y === ny)) {
      message = "That way is blocked. Explore another path.";
    } else {
      player = { x: nx, y: ny };
      message = "Explore the mine. Stand beside a deposit and press MINE.";
    }
    draw();
  }

  function mine() {
    const target = ores.find(o => Math.abs(o.x - player.x) + Math.abs(o.y - player.y) === 1);
    if (!target) { message = "No ore beside you. Move next to a deposit first."; publish(); return; }
    target.hp = Math.max(0, target.hp - miningPower);
    if (target.hp === 0) {
      inventory[target.asset] += 1;
      xp += target.maxHp * 10;
      if (xp >= level * 50) { xp -= level * 50; level += 1; miningPower = Math.min(3, miningPower + 1); }
      message = `You mined 1 ${target.asset} deposit! +${target.maxHp * 10} mining XP.`;
      ores = ores.filter(o => o.id !== target.id);
    } else {
      message = `${target.asset} deposit damaged. ${target.hp} durability remaining.`;
    }
    draw();
  }

  const unbind = [
    k.onKeyPress("up", () => move(0, -1)), k.onKeyPress("w", () => move(0, -1)),
    k.onKeyPress("down", () => move(0, 1)), k.onKeyPress("s", () => move(0, 1)),
    k.onKeyPress("left", () => move(-1, 0)), k.onKeyPress("a", () => move(-1, 0)),
    k.onKeyPress("right", () => move(1, 0)), k.onKeyPress("d", () => move(1, 0)),
    k.onKeyPress("space", mine), k.onKeyPress("enter", mine), k.onKeyPress("m", mine),
  ];
  draw();

  return {
    move, mine,
    getSnapshot: () => ({ player: { ...player }, ores: ores.map(o => ({ ...o })), inventory: { ...inventory }, level, xp, message }),
    saveState: (): GameSave => ({
      player: { ...player }, ores: ores.map(o => ({ ...o })),
      inventory: { ...inventory }, level, xp,
    }),
    loadState: (data: GameSave) => {
      if (!data || !data.player || !Array.isArray(data.ores) || !data.inventory) return;
      player = { x: Math.max(1, Math.min(COLS - 2, data.player.x)), y: Math.max(1, Math.min(ROWS - 2, data.player.y)) };
      ores = data.ores.filter(o => Number.isInteger(o.x) && Number.isInteger(o.y) && PALETTE[o.asset]).map(o => ({ ...o }));
      for (const id of Object.keys(inventory) as OreId[]) inventory[id] = Math.max(0, Number(data.inventory[id]) || 0);
      level = Math.max(1, Number(data.level) || 1);
      xp = Math.max(0, Number(data.xp) || 0);
      miningPower = Math.min(3, level);
      message = "Your Hoarder Quest save has been restored.";
      draw();
    },
    dispose: () => { disposed = true; unbind.forEach(fn => fn.cancel()); k.quit(); },
  };
}
