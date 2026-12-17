import kaboom from "kaboom";

export type OreId = "BTC" | "ETH" | "LTC" | "POL" | "LINK" | "BOP";
export type OreNode = { id: number; x: number; y: number; asset: OreId; hp: number; maxHp: number };
export type QuestStatus = "not_started" | "active" | "complete";
export type GameSnapshot = {
  player: { x: number; y: number };
  ores: OreNode[];
  inventory: Record<OreId, number>;
  level: number;
  xp: number;
  message: string;
  location: "mine" | "town";
  questStatus: QuestStatus;
  questProgress: number;
};
export type GameSave = {
  player: { x: number; y: number };
  ores: OreNode[];
  inventory: Record<OreId, number>;
  level: number;
  xp: number;
  location?: "mine" | "town";
  questStatus?: QuestStatus;
  questProgress?: number;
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

const mineWalls = new Set<string>();
for (let x = 0; x < COLS; x++) { mineWalls.add(`${x},0`); mineWalls.add(`${x},${ROWS - 1}`); }
for (let y = 0; y < ROWS; y++) { mineWalls.add(`0,${y}`); mineWalls.add(`${COLS - 1},${y}`); }
[[3,2],[3,3],[3,4],[7,5],[8,5],[9,5],[7,6],[7,7],[15,3],[15,4],[15,5],[2,7],[2,8],[2,9],[12,9],[13,9],[14,9],[6,10],[7,10]].forEach(([x,y])=>mineWalls.add(`${x},${y}`));

// Hoarderville's houses, trees, and fences are solid tiles.
const townWalls = new Set<string>();
for (let x = 0; x < COLS; x++) { townWalls.add(`${x},0`); townWalls.add(`${x},${ROWS - 1}`); }
for (let y = 0; y < ROWS; y++) { townWalls.add(`0,${y}`); townWalls.add(`${COLS - 1},${y}`); }
[
  [2,2],[3,2],[4,2],[2,3],[4,3],[2,4],[3,4],[4,4],
  [13,2],[14,2],[15,2],[13,3],[15,3],[13,4],[14,4],[15,4],
  [2,8],[2,9],[3,9],[14,8],[15,8],[15,9],
  [5,2],[6,2],[11,2],[12,2],[5,10],[6,10],[11,10],[12,10],
].forEach(([x,y])=>townWalls.add(`${x},${y}`));

const NPC = { x: 8, y: 5 };
const TOWN_GATE = { x: 8, y: 11 };
const MINE_EXIT = { x: 16, y: 10 };
const QUEST_GOAL = 2;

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
  let location: "mine" | "town" = "mine";
  let questStatus: QuestStatus = "not_started";
  let questProgress = 0;
  let disposed = false;

  const publish = () => onChange({
    player: { ...player }, ores: ores.map(o => ({ ...o })),
    inventory: { ...inventory }, level, xp, message, location, questStatus, questProgress,
  });

  function addXp(amount: number) {
    xp += amount;
    while (xp >= level * 50) {
      xp -= level * 50;
      level += 1;
      miningPower = Math.min(3, miningPower + 1);
      message += ` Level up! You are now level ${level}.`;
    }
  }

  function drawPlayer() {
    const px = player.x * TILE, py = player.y * TILE;
    k.add([k.rect(18, 22), k.pos(px + 7, py + 7), k.color(47, 91, 52), k.outline(2, [25, 54, 34])]);
    k.add([k.rect(12, 9), k.pos(px + 10, py + 3), k.color(222, 190, 133), k.outline(1, [85, 68, 46])]);
    k.add([k.rect(17, 5), k.pos(px + 7, py + 1), k.color(61, 107, 58)]);
    k.add([k.rect(12, 3), k.pos(px + 19, py + 17), k.color(211, 205, 170)]);
  }

  function drawMine() {
    k.background = [30, 57, 40];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const shade: [number, number, number] = (x + y) % 2 === 0 ? [119, 164, 111] : [108, 153, 101];
      k.add([k.rect(TILE, TILE), k.pos(x * TILE, y * TILE), k.color(...shade), k.outline(1, [83, 125, 83])]);
      if (mineWalls.has(`${x},${y}`)) {
        k.add([k.rect(TILE - 2, TILE - 2), k.pos(x * TILE + 1, y * TILE + 1), k.color(57, 91, 64), k.outline(2, [35, 67, 47])]);
        k.add([k.rect(10, 5), k.pos(x * TILE + 5, y * TILE + 6), k.color(85, 119, 79)]);
      }
    }
    k.add([k.rect(26, 26), k.pos(MINE_EXIT.x * TILE + 3, MINE_EXIT.y * TILE + 3), k.color(205, 190, 119), k.outline(2, [89, 87, 52])]);
    k.add([k.text("TOWN", { size: 7 }), k.pos(MINE_EXIT.x * TILE + 3, MINE_EXIT.y * TILE + 12), k.color(38, 56, 37)]);
    for (const ore of ores) {
      const c = PALETTE[ore.asset];
      k.add([k.rect(23, 23), k.pos(ore.x * TILE + 4, ore.y * TILE + 4), k.color(...c), k.outline(3, [49, 73, 49])]);
      k.add([k.text(GLYPH[ore.asset], { size: 15, font: "monospace" }), k.pos(ore.x * TILE + 10, ore.y * TILE + 7), k.color(35, 51, 35)]);
      k.add([k.text(`${ore.hp}`, { size: 8 }), k.pos(ore.x * TILE + 24, ore.y * TILE + 22), k.color(255, 255, 220)]);
    }
    drawPlayer();
  }

  function drawTown() {
    k.background = [39, 76, 48];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const path = (x >= 7 && x <= 9) || (y >= 7 && y <= 9 && x >= 4 && x <= 13);
      const shade: [number, number, number] = path
        ? ((x + y) % 2 === 0 ? [190, 174, 119] : [179, 163, 108])
        : ((x + y) % 2 === 0 ? [105, 153, 88] : [95, 143, 80]);
      k.add([k.rect(TILE, TILE), k.pos(x * TILE, y * TILE), k.color(...shade), k.outline(1, path ? [150, 137, 92] : [77, 122, 69])]);
      if (townWalls.has(`${x},${y}`)) {
        k.add([k.rect(TILE - 2, TILE - 2), k.pos(x * TILE + 1, y * TILE + 1), k.color(49, 91, 59), k.outline(2, [32, 65, 42])]);
      }
    }

    // Guild hall, market cottage, and garden.
    const building = (x: number, y: number, width: number, height: number, wall: [number,number,number], roof: [number,number,number]) => {
      k.add([k.rect(width * TILE, height * TILE), k.pos(x * TILE, y * TILE), k.color(...wall), k.outline(3, [45, 61, 38])]);
      k.add([k.rect(width * TILE + 8, 12), k.pos(x * TILE - 4, y * TILE - 6), k.color(...roof), k.outline(2, [54, 63, 38])]);
      k.add([k.rect(12, 22), k.pos((x + width / 2) * TILE - 6, (y + height) * TILE - 22), k.color(101, 72, 43), k.outline(1, [54, 43, 31])]);
    };
    building(2, 2, 3, 3, [184, 169, 125], [93, 76, 53]);
    building(13, 2, 3, 3, [174, 188, 139], [119, 86, 54]);
    k.add([k.text("GUILD", { size: 7 }), k.pos(2 * TILE + 20, 2 * TILE + 35), k.color(42, 57, 37)]);
    k.add([k.text("SHOP", { size: 7 }), k.pos(13 * TILE + 24, 2 * TILE + 35), k.color(42, 57, 37)]);

    // Trees around the village square.
    for (const [x,y] of [[5,5],[12,5],[4,10],[13,10],[10,3]] as number[][]) {
      k.add([k.rect(8, 15), k.pos(x * TILE + 12, y * TILE + 14), k.color(102, 70, 43)]);
      k.add([k.rect(23, 20), k.pos(x * TILE + 4, y * TILE + 2), k.color(48, 104, 57), k.outline(2, [34, 77, 45])]);
    }

    // Guild guide NPC: a blue-capped villager.
    const nx = NPC.x * TILE, ny = NPC.y * TILE;
    k.add([k.rect(18, 21), k.pos(nx + 7, ny + 8), k.color(75, 103, 153), k.outline(2, [39, 58, 88])]);
    k.add([k.rect(12, 9), k.pos(nx + 10, ny + 3), k.color(225, 190, 142), k.outline(1, [89, 68, 49])]);
    k.add([k.rect(19, 6), k.pos(nx + 6, ny), k.color(71, 116, 174), k.outline(1, [38, 62, 99])]);
    k.add([k.text("MARA", { size: 7 }), k.pos(nx + 2, ny - 10), k.color(248, 246, 207)]);

    // Town gate at the southern edge.
    k.add([k.rect(28, 8), k.pos(TOWN_GATE.x * TILE + 2, TOWN_GATE.y * TILE + 12), k.color(115, 78, 45), k.outline(2, [67, 49, 32])]);
    k.add([k.text("MINE", { size: 7 }), k.pos(TOWN_GATE.x * TILE + 5, TOWN_GATE.y * TILE + 2), k.color(39, 60, 39)]);
    drawPlayer();
  }

  function draw() {
    if (disposed) return;
    k.destroyAll();
    if (location === "town") drawTown();
    else drawMine();
    publish();
  }

  function move(dx: number, dy: number) {
    const nx = player.x + dx, ny = player.y + dy;
    const blocked = location === "town" ? townWalls : mineWalls;
    const npcTile = location === "town" && nx === NPC.x && ny === NPC.y;
    if (nx < 1 || nx >= COLS - 1 || ny < 1 || ny >= ROWS - 1 || blocked.has(`${nx},${ny}`) || npcTile ||
      (location === "mine" && ores.some(o => o.x === nx && o.y === ny))) {
      message = "That way is blocked. Try another path.";
      publish();
      return;
    }
    player = { x: nx, y: ny };
    if (location === "mine" && nx === MINE_EXIT.x && ny === MINE_EXIT.y) {
      location = "town";
      player = { x: 8, y: 9 };
      message = "Welcome to Hoarderville! Find Mara in the village square and press E to talk.";
    } else if (location === "town" && nx === TOWN_GATE.x && ny === TOWN_GATE.y) {
      location = "mine";
      player = { x: 16, y: 9 };
      message = "Back in Hoarder Valley. The deposits are waiting.";
    } else if (location === "town") {
      message = "Hoarderville is home. Find Mara near the center of town.";
    } else {
      message = "Explore the mine. Stand beside a deposit and press MINE.";
    }
    draw();
  }

  function interact() {
    if (location !== "town" || Math.abs(player.x - NPC.x) + Math.abs(player.y - NPC.y) !== 1) {
      message = location === "town" ? "Move next to Mara to speak with her." : "There is nobody nearby to talk to.";
      publish();
      return;
    }
    if (questStatus === "not_started") {
      questStatus = "active";
      questProgress = 0;
      message = "Mara: Welcome, rookie! Mine any 2 ore deposits in Hoarder Valley, then come back. The Guild is counting on you.";
    } else if (questStatus === "active" && questProgress >= QUEST_GOAL) {
      questStatus = "complete";
      addXp(40);
      message = "Mara: Excellent work! You have earned the Guild's trust. Take these 40 bonus XP and keep exploring!";
    } else if (questStatus === "active") {
      message = `Mara: Keep at it, rookie. You have mined ${questProgress} of ${QUEST_GOAL} deposits. Bring me two!`;
    } else {
      message = "Mara: The Guild is proud of you. Hoarderville will always be your home.";
    }
    draw();
  }

  function mine() {
    if (location !== "mine") {
      message = "Mining is done in Hoarder Valley. Take the southern gate to return.";
      publish();
      return;
    }
    const target = ores.find(o => Math.abs(o.x - player.x) + Math.abs(o.y - player.y) === 1);
    if (!target) { message = "No ore beside you. Move next to a deposit first."; publish(); return; }
    target.hp = Math.max(0, target.hp - miningPower);
    if (target.hp === 0) {
      inventory[target.asset] += 1;
      xp += target.maxHp * 10;
      if (questStatus === "active") questProgress = Math.min(QUEST_GOAL, questProgress + 1);
      message = `You mined 1 ${target.asset} deposit! +${target.maxHp * 10} mining XP.`;
      addXp(0);
      ores = ores.filter(o => o.id !== target.id);
      if (questStatus === "active" && questProgress >= QUEST_GOAL) message += " Quest complete! Return to Mara in Hoarderville.";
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
    k.onKeyPress("e", interact),
  ];
  draw();

  return {
    move, mine, interact,
    saveState: (): GameSave => ({
      player: { ...player }, ores: ores.map(o => ({ ...o })),
      inventory: { ...inventory }, level, xp, location, questStatus, questProgress,
    }),
    loadState: (data: GameSave) => {
      if (!data || !data.player || !Array.isArray(data.ores) || !data.inventory) return;
      location = data.location === "town" ? "town" : "mine";
      const maxX = COLS - 2, maxY = ROWS - 2;
      player = {
        x: Math.max(1, Math.min(maxX, Number(data.player.x) || 1)),
        y: Math.max(1, Math.min(maxY, Number(data.player.y) || 1)),
      };
      const blocked = location === "town" ? townWalls : mineWalls;
      if (blocked.has(`${player.x},${player.y}`) || (location === "town" && player.x === NPC.x && player.y === NPC.y)) {
        player = location === "town" ? { x: 8, y: 9 } : { x: 8, y: 8 };
      }
      ores = data.ores.filter(o => Number.isInteger(o.x) && Number.isInteger(o.y) && PALETTE[o.asset] && Number.isFinite(o.hp) && o.hp > 0).map(o => ({ ...o }));
      for (const id of Object.keys(inventory) as OreId[]) inventory[id] = Math.max(0, Number(data.inventory[id]) || 0);
      level = Math.max(1, Number(data.level) || 1);
      xp = Math.max(0, Number(data.xp) || 0);
      miningPower = Math.min(3, level);
      questStatus = data.questStatus === "complete" || data.questStatus === "active" ? data.questStatus : "not_started";
      questProgress = Math.max(0, Math.min(QUEST_GOAL, Number(data.questProgress) || 0));
      message = "Your Hoarder Quest save has been restored.";
      draw();
    },
    dispose: () => { disposed = true; unbind.forEach(fn => fn.cancel()); k.quit(); },
  };
}
