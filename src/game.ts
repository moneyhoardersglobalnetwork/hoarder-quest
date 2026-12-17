import kaboom from "kaboom";

export type OreId = "BTC" | "ETH" | "LTC" | "POL" | "LINK" | "BOP";
export type OreNode = { id: number; x: number; y: number; asset: OreId; hp: number; maxHp: number };
export type QuestStatus = "not_started" | "active" | "complete";
export type Location = "mine" | "town" | "forest";
export type GameSnapshot = {
  player: { x: number; y: number }; ores: OreNode[]; inventory: Record<OreId, number>;
  level: number; xp: number; message: string; location: Location;
  questStatus: QuestStatus; questProgress: number;
  forestQuestStatus: QuestStatus; forestQuestProgress: number;
};
export type GameSave = {
  player: { x: number; y: number }; ores: OreNode[]; inventory: Record<OreId, number>;
  level: number; xp: number; location?: Location; questStatus?: QuestStatus; questProgress?: number;
  forestQuestStatus?: QuestStatus; forestQuestProgress?: number; blooms?: { x: number; y: number }[];
};

const TILE = 32, COLS = 18, ROWS = 13, W = COLS * TILE, H = ROWS * TILE;
const PALETTE: Record<OreId, [number, number, number]> = {
  BTC: [239, 164, 48], ETH: [153, 139, 230], LTC: [204, 216, 218],
  POL: [197, 119, 224], LINK: [91, 174, 230], BOP: [145, 224, 119],
};
const GLYPH: Record<OreId, string> = { BTC: "₿", ETH: "◆", LTC: "Ł", POL: "⬡", LINK: "●", BOP: "B" };
const initialOres: OreNode[] = [
  { id: 1, x: 5, y: 4, asset: "LTC", hp: 1, maxHp: 1 },
  { id: 2, x: 12, y: 3, asset: "ETH", hp: 2, maxHp: 2 },
  { id: 3, x: 14, y: 8, asset: "POL", hp: 2, maxHp: 2 },
  { id: 4, x: 4, y: 9, asset: "LINK", hp: 3, maxHp: 3 },
  { id: 5, x: 9, y: 2, asset: "BTC", hp: 4, maxHp: 4 },
  { id: 6, x: 10, y: 10, asset: "BOP", hp: 3, maxHp: 3 },
];
const mineWalls = new Set<string>();
for (let x=0;x<COLS;x++){mineWalls.add(`${x},0`);mineWalls.add(`${x},${ROWS-1}`);}
for(let y=0;y<ROWS;y++){mineWalls.add(`0,${y}`);mineWalls.add(`${COLS-1},${y}`);}
[[3,2],[3,3],[3,4],[7,5],[8,5],[9,5],[7,6],[7,7],[15,3],[15,4],[15,5],[2,7],[2,8],[2,9],[12,9],[13,9],[14,9],[6,10],[7,10]].forEach(([x,y])=>mineWalls.add(`${x},${y}`));
const townWalls = new Set<string>();
for(let x=0;x<COLS;x++){townWalls.add(`${x},0`);townWalls.add(`${x},${ROWS-1}`);}
for(let y=0;y<ROWS;y++){townWalls.add(`0,${y}`);townWalls.add(`${COLS-1},${y}`);}
[[2,2],[3,2],[4,2],[2,3],[4,3],[2,4],[3,4],[4,4],[13,2],[14,2],[15,2],[13,3],[15,3],[13,4],[14,4],[15,4],[2,8],[2,9],[3,9],[14,8],[15,8],[15,9],[5,2],[6,2],[11,2],[12,2],[5,10],[6,10],[11,10],[12,10]].forEach(([x,y])=>townWalls.add(`${x},${y}`));\n[[5,5],[12,5],[4,10],[13,10],[10,3]].forEach(([x,y])=>townWalls.add(`${x},${y}`));
const forestWalls = new Set<string>();
for(let x=0;x<COLS;x++){forestWalls.add(`${x},0`);forestWalls.add(`${x},${ROWS-1}`);}
for(let y=0;y<ROWS;y++){forestWalls.add(`0,${y}`);forestWalls.add(`${COLS-1},${y}`);}
[[2,2],[3,2],[2,3],[5,2],[6,2],[14,2],[15,2],[15,3],[3,8],[4,8],[14,8],[15,8],[5,10],[6,10],[11,10],[12,10]].forEach(([x,y])=>forestWalls.add(`${x},${y}`));\n[[3,4],[15,4],[16,6],[4,10],[14,9],[16,10],[11,2],[6,9]].forEach(([x,y])=>forestWalls.add(`${x},${y}`));
const MARA={x:8,y:5}, RANGER={x:8,y:4};
const TOWN_MINE_GATE={x:8,y:11}, TOWN_FOREST_GATE={x:8,y:1}, MINE_EXIT={x:16,y:10};
const FOREST_GATE={x:8,y:11}, FOREST_BLOOMS=[{x:4,y:4},{x:13,y:5},{x:9,y:8},{x:5,y:7},{x:12,y:9}];
const QUEST_GOAL=2, BLOOM_GOAL=3;

export function createHoarderGame(canvas: HTMLCanvasElement,onChange:(snapshot:GameSnapshot)=>void){
 const k=kaboom({canvas,width:W,height:H,scale:1,crisp:true,background:[30,57,40],global:false,touchToMouse:true});
 const inventory:Record<OreId,number>={BTC:0,ETH:0,LTC:0,POL:0,LINK:0,BOP:0};
 let player={x:8,y:8},ores=initialOres.map(o=>({...o})),blooms=FOREST_BLOOMS.map(p=>({...p}));
 let xp=0,level=1,miningPower=1,location:Location="mine",questStatus:QuestStatus="not_started",questProgress=0;
 let forestQuestStatus:QuestStatus="not_started",forestQuestProgress=0,disposed=false;
 let message="Welcome, rookie! Find an ore deposit and mine it.";
 const publish=()=>onChange({player:{...player},ores:ores.map(o=>({...o})),inventory:{...inventory},level,xp,message,location,questStatus,questProgress,forestQuestStatus,forestQuestProgress});
 const rect=(x:number,y:number,w:number,h:number,c:[number,number,number],outline?:[number,number,number])=>{
  k.add([k.rect(w,h),k.pos(x,y),k.color(...c),...(outline?[k.outline(1,outline)]:[])]);
 };
 const txt=(s:string,x:number,y:number,size=7,c:[number,number,number]=[244,241,205])=>k.add([k.text(s,{size,font:"monospace"}),k.pos(x,y),k.color(...c)]);
 function addTree(tx:number,ty:number,variant=0){
  const x=tx*TILE,y=ty*TILE;
  rect(x+12,y+17,9,14,[111,72,43],[67,48,32]);
  rect(x+5,y+6,23,19,variant?[39,111,65]:[48,126,67],[25,78,45]);
  rect(x+9,y+1,15,12,variant?[57,137,75]:[69,151,79],[30,91,49]);
  rect(x+9,y+6,5,4,[119,178,87]);rect(x+20,y+12,5,4,[29,91,48]);
  rect(x+14,y+3,4,3,[151,190,91]);
 }
 function addCharacter(tx:number,ty:number,kind:"player"|"mara"|"ranger"){
  const x=tx*TILE,y=ty*TILE;
  const coat=kind==="player"?[49,111,72] as [number,number,number]:kind==="mara"?[58,112,177] as [number,number,number]:[128,91,55] as [number,number,number];
  const cap=kind==="player"?[57,91,58] as [number,number,number]:kind==="mara"?[65,130,202] as [number,number,number]:[71,119,72] as [number,number,number];
  // Shadow, boots, coat, sleeves, face, hair, cap and readable facial pixels.
  rect(x+7,y+27,19,4,[36,57,39]);
  rect(x+9,y+23,6,7,[72,54,39]);rect(x+19,y+23,6,7,[72,54,39]);
  rect(x+7,y+11,18,14,coat,[31,56,43]);rect(x+4,y+13,5,10,coat);rect(x+23,y+13,5,10,coat);
  rect(x+10,y+4,13,12,[229,188,145],[91,67,48]);
  rect(x+8,y+4,4,7,[101,67,45]);rect(x+21,y+4,4,7,[101,67,45]);
  rect(x+8,y+1,17,5,cap,[35,61,39]);rect(x+5,y+4,22,3,cap);
  rect(x+13,y+9,2,2,[48,43,37]);rect(x+19,y+9,2,2,[48,43,37]);
  rect(x+14,y+13,6,1,[153,76,68]);
  if(kind==="player"){rect(x+12,y+18,3,4,[214,181,89]);rect(x+19,y+18,3,4,[214,181,89]);}
  if(kind==="mara"){rect(x+8,y+17,4,5,[231,205,141]);}
  if(kind==="ranger"){rect(x+22,y+14,5,10,[106,75,42]);rect(x+24,y+11,2,5,[195,211,141]);}
 }
 function drawPlayer(){addCharacter(player.x,player.y,"player");}
 function drawOre(ore:OreNode){
  const x=ore.x*TILE,y=ore.y*TILE,c=PALETTE[ore.asset];
  rect(x+4,y+20,24,7,[43,62,47]);rect(x+5,y+13,7,11,c,[54,64,53]);rect(x+11,y+6,10,19,c,[54,64,53]);rect(x+19,y+12,8,12,c,[54,64,53]);
  rect(x+13,y+8,4,8,[255,244,190]);rect(x+7,y+15,4,4,[255,255,222]);rect(x+21,y+15,3,4,[82,82,80]);
  txt(GLYPH[ore.asset],x+12,y+14,9,[35,43,38]);txt(String(ore.hp),x+24,y+24,7,[255,255,230]);
 }
 function drawMine(){
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
   const s: [number,number,number]=(x+y)%2?[116,157,106]:[128,170,116];rect(x*TILE,y*TILE,TILE,TILE,s,[91,132,91]);
   if(mineWalls.has(`${x},${y}`)){rect(x*TILE+1,y*TILE+1,30,30,[66,102,72],[38,72,49]);rect(x*TILE+4,y*TILE+5,10,5,[91,130,88]);rect(x*TILE+19,y*TILE+18,7,5,[48,79,57]);}
   if((x*7+y*3)%19===0&&!mineWalls.has(`${x},${y}`))rect(x*TILE+14,y*TILE+20,3,3,[153,178,128]);
  }
  rect(MINE_EXIT.x*TILE+2,MINE_EXIT.y*TILE+3,28,26,[218,194,126],[93,79,48]);rect(MINE_EXIT.x*TILE+8,MINE_EXIT.y*TILE+8,16,17,[68,86,59],[43,61,44]);txt("TOWN",MINE_EXIT.x*TILE+3,MINE_EXIT.y*TILE+1,7,[255,246,202]);
  ores.forEach(drawOre);drawPlayer();
 }
 function building(x:number,y:number,w:number,h:number,wall:[number,number,number],roof:[number,number,number],sign:string){
  const px=x*TILE,py=y*TILE;
  rect(px-4,py+3,w*TILE+8,h*TILE-1,[43,57,39]);
  rect(px,py+8,w*TILE,h*TILE-8,wall,[68,59,42]);
  rect(px-5,py,w*TILE+10,13,roof,[48,54,38]);
  // Roof tiles and ridge highlights.
  for(let i=0;i<w;i++){rect(px+i*TILE+3,py+3,13,3,[...roof].map(v=>Math.min(255,v+25)) as [number,number,number]);rect(px+i*TILE+18,py+7,10,3,[...roof].map(v=>Math.max(0,v-18)) as [number,number,number]);}
  rect(px+10,py+17,17,17,[106,159,177],[49,72,66]);rect(px+13,py+20,11,11,[175,215,207]);
  rect(px+w*TILE-27,py+17,17,17,[106,159,177],[49,72,66]);rect(px+w*TILE-24,py+20,11,11,[175,215,207]);
  rect(px+w*TILE/2-7,py+h*TILE-27,14,27,[111,75,45],[57,42,31]);rect(px+w*TILE/2-2,py+h*TILE-14,2,2,[235,194,93]);
  rect(px+w*TILE/2-17,py+h*TILE-37,34,9,[235,215,157],[93,73,43]);txt(sign,px+w*TILE/2-15,py+h*TILE-35,7,[50,62,40]);
 }
 function drawTown(){
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
   const path=(x>=7&&x<=9)||(y>=7&&y<=9&&x>=4&&x<=13);
   const c: [number,number,number]=path?((x+y)%2?[193,177,124]:[181,165,112]):((x+y)%2?[105,157,88]:[95,146,81]);
   rect(x*TILE,y*TILE,TILE,TILE,c,path?[158,143,97]:[77,124,72]);
   if(!path&&(x*5+y*11)%13===0)rect(x*TILE+7,y*TILE+8,3,3,[142,180,94]);
   if(townWalls.has(`${x},${y}`))rect(x*TILE+1,y*TILE+1,30,30,[52,94,60],[31,66,43]);
  }
  building(2,2,3,3,[187,169,126],[112,75,51],"GUILD");
  building(13,2,3,3,[178,190,143],[126,86,54],"SHOP");
  [[5,5],[12,5],[4,10],[13,10],[10,3]].forEach(([x,y],i)=>addTree(x,y,i%2));
  // Well, flower beds, lantern posts and cobblestones.
  rect(7*TILE+3,6*TILE+3,26,25,[105,111,88],[54,67,49]);rect(7*TILE+7,6*TILE+7,18,16,[64,104,125],[42,69,78]);rect(7*TILE+10,6*TILE+10,12,10,[42,77,94]);
  for(const [x,y] of [[5,8],[12,8],[6,6],[11,6]] as number[][]){rect(x*TILE+5,y*TILE+10,22,10,[67,111,59]);rect(x*TILE+9,y*TILE+5,4,5,[239,191,129]);rect(x*TILE+17,y*TILE+4,4,5,[221,139,167]);}
  rect(6*TILE+14,4*TILE+3,4,22,[91,67,43]);rect(6*TILE+9,4*TILE+2,14,4,[248,207,110]);rect(11*TILE+14,4*TILE+3,4,22,[91,67,43]);rect(11*TILE+9,4*TILE+2,14,4,[248,207,110]);
  addCharacter(MARA.x,MARA.y,"mara");txt("MARA",MARA.x*TILE+2,MARA.y*TILE-9,7,[255,248,212]);
  // North path to Crystalwood.
  rect(8*TILE+3,0,26,34,[170,154,104]);rect(8*TILE+5,1,22,8,[205,190,133]);txt("WOOD",8*TILE+2,35,6,[255,246,201]);
  // South mine gate.
  rect(TOWN_MINE_GATE.x*TILE+2,TOWN_MINE_GATE.y*TILE+11,28,9,[117,77,43],[62,47,31]);rect(TOWN_MINE_GATE.x*TILE+5,TOWN_MINE_GATE.y*TILE+6,4,18,[89,61,39]);rect(TOWN_MINE_GATE.x*TILE+23,TOWN_MINE_GATE.y*TILE+6,4,18,[89,61,39]);txt("MINE",TOWN_MINE_GATE.x*TILE+5,TOWN_MINE_GATE.y*TILE+1,7,[255,246,201]);
  drawPlayer();
 }
 function drawBloom(p:{x:number;y:number}){
  const x=p.x*TILE,y=p.y*TILE;
  rect(x+14,y+17,4,11,[65,116,62]);rect(x+8,y+19,7,4,[85,148,75]);rect(x+17,y+20,7,4,[85,148,75]);
  rect(x+12,y+7,8,9,[155,120,225],[79,65,120]);rect(x+7,y+11,7,7,[186,154,246]);rect(x+18,y+11,7,7,[186,154,246]);rect(x+13,y+3,6,6,[208,189,255]);rect(x+14,y+11,4,4,[255,226,135]);
  rect(x+2,y+26,28,3,[41,76,46]);
 }
 function drawForest(){
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
   const path=(x>=7&&x<=10)||(y>=7&&y<=9&&x>=4&&x<=13);
   const c: [number,number,number]=path?((x+y)%2?[158,133,91]:[145,121,83]):((x+y)%2?[57,119,70]:[48,108,63]);
   rect(x*TILE,y*TILE,TILE,TILE,c,path?[120,101,70]:[36,88,52]);
   if(!path&&(x*9+y*7)%11===0)rect(x*TILE+8,y*TILE+18,4,3,[105,158,82]);
   if(forestWalls.has(`${x},${y}`))rect(x*TILE+1,y*TILE+1,30,30,[42,83,52],[26,63,39]);
  }
  // Dense, layered canopy framing a winding woodland trail.
  [[2,2],[3,4],[5,2],[14,2],[15,4],[16,6],[2,8],[4,10],[14,9],[16,10],[11,2],[6,9]] .forEach(([x,y],i)=>addTree(x,y,i%2));
  // Ancient stone arch and luminous runestones.
  rect(6*TILE+2,2*TILE+4,6,28,[111,117,100],[58,72,62]);rect(11*TILE+24,2*TILE+4,6,28,[111,117,100],[58,72,62]);rect(6*TILE+2,2*TILE,28,8,[139,143,116],[69,82,66]);
  rect(7*TILE+12,2*TILE+8,8,18,[61,108,81],[42,76,60]);rect(7*TILE+14,2*TILE+10,4,12,[125,211,155]);
  for(const p of blooms)drawBloom(p);
  // Ranger Elowen, cloak, satchel and lantern.
  addCharacter(RANGER.x,RANGER.y,"ranger");rect(RANGER.x*TILE+25,RANGER.y*TILE+15,6,9,[240,194,94],[103,72,37]);txt("ELOWEN",RANGER.x*TILE-4,RANGER.y*TILE-9,7,[255,246,205]);
  // Woodland exit marker.
  rect(FOREST_GATE.x*TILE+2,FOREST_GATE.y*TILE+10,28,10,[117,77,43],[62,47,31]);txt("TOWN",FOREST_GATE.x*TILE+2,FOREST_GATE.y*TILE+1,7,[255,246,201]);
  drawPlayer();
 }
 function draw(){
  if(disposed)return;k.destroyAll();
  if(location==="mine")drawMine();else if(location==="town")drawTown();else drawForest();
  publish();
 }
 function addXp(amount:number){
  xp+=amount;
  while(xp>=level*50){xp-=level*50;level++;miningPower=Math.min(3,miningPower+1);message+=` Level up! You are now level ${level}.`;}
 }
 function move(dx:number,dy:number){
  const nx=player.x+dx,ny=player.y+dy;
  const blocked=location==="town"?townWalls:location==="forest"?forestWalls:mineWalls;
  const npc=location==="town"?MARA:location==="forest"?RANGER:null;
  if(nx<1||nx>=COLS-1||ny<1||ny>=ROWS-1||blocked.has(`${nx},${ny}`)||(npc&&nx===npc.x&&ny===npc.y)||(location==="mine"&&ores.some(o=>o.x===nx&&o.y===ny))||(location==="forest"&&blooms.some(p=>p.x===nx&&p.y===ny))){
   message="That way is blocked. Try another path.";publish();return;
  }
  player={x:nx,y:ny};
  if(location==="mine"&&nx===MINE_EXIT.x&&ny===MINE_EXIT.y){location="town";player={x:8,y:9};message="Welcome to Hoarderville! Visit Mara or follow the northern trail to Crystalwood.";}
  else if(location==="town"&&nx===TOWN_MINE_GATE.x&&ny===TOWN_MINE_GATE.y){location="mine";player={x:16,y:9};message="Back in Hoarder Valley. The deposits are waiting.";}
  else if(location==="town"&&nx===TOWN_FOREST_GATE.x&&ny===TOWN_FOREST_GATE.y){location="forest";player={x:8,y:10};message="You entered Crystalwood. Find Ranger Elowen beside the ancient stone arch.";}
  else if(location==="forest"&&nx===FOREST_GATE.x&&ny===FOREST_GATE.y){location="town";player={x:8,y:2};message="Back in Hoarderville. The Guild square is just south.";}
  else if(location==="town")message="Hoarderville is home. Visit Mara or explore the northern trail.";
  else if(location==="forest")message="Crystalwood is full of mooncap blooms. Find Elowen and gather three for her lantern.";
  else message="Explore the mine. Stand beside a deposit and press MINE.";
  draw();
 }
 function interact(){
  if(location==="town"&&Math.abs(player.x-MARA.x)+Math.abs(player.y-MARA.y)===1){
   if(questStatus==="not_started"){questStatus="active";questProgress=0;message="Mara: Mine any 2 ore deposits in Hoarder Valley, then return to me. The Guild is counting on you.";}
   else if(questStatus==="active"&&questProgress>=QUEST_GOAL){questStatus="complete";addXp(40);message="Mara: Excellent work! You earned 40 Guild XP. Crystalwood's lanterns are fading; Ranger Elowen may need help.";}
   else if(questStatus==="active")message=`Mara: Keep at it, rookie. You have mined ${questProgress} of ${QUEST_GOAL} deposits.`;
   else message="Mara: The Guild is proud of you. Check on Ranger Elowen in Crystalwood.";
   draw();return;
  }
  if(location==="forest"&&Math.abs(player.x-RANGER.x)+Math.abs(player.y-RANGER.y)===1){
   if(forestQuestStatus==="not_started"){forestQuestStatus="active";forestQuestProgress=0;message="Elowen: The woodland lanterns are dim. Gather 3 mooncap blooms from the glowing patches and bring them back to me.";}
   else if(forestQuestStatus==="active"&&forestQuestProgress>=BLOOM_GOAL){forestQuestStatus="complete";addXp(65);message="Elowen: The lanterns are alive again! Take 65 Guild XP. You have earned the title Friend of Crystalwood.";}
   else if(forestQuestStatus==="active")message=`Elowen: I still need ${BLOOM_GOAL-forestQuestProgress} mooncap blooms. Look for their violet glow along the trail.`;
   else message="Elowen: Crystalwood shines brighter because of you, friend.";
   draw();return;
  }
  if(location==="forest"){
   const idx=blooms.findIndex(p=>Math.abs(p.x-player.x)+Math.abs(p.y-player.y)===1);
   if(idx>=0&&forestQuestStatus==="active"&&forestQuestProgress<BLOOM_GOAL){
    blooms.splice(idx,1);forestQuestProgress++;message=`You gathered a mooncap bloom! ${forestQuestProgress}/${BLOOM_GOAL} collected.`;
    if(forestQuestProgress>=BLOOM_GOAL)message+=" Return to Elowen for your Guild reward.";draw();return;
   }
   message="Find a glowing mooncap bloom and stand beside it. Press E to gather.";publish();return;
  }
  message=location==="town"?"Move next to Mara to speak with her.":"There is nobody nearby to talk to.";publish();
 }
 function mine(){
  if(location!=="mine"){message="Mining is done in Hoarder Valley. Explore Crystalwood or return to the mine.";publish();return;}
  const target=ores.find(o=>Math.abs(o.x-player.x)+Math.abs(o.y-player.y)===1);
  if(!target){message="No ore beside you. Move next to a deposit first.";publish();return;}
  target.hp=Math.max(0,target.hp-miningPower);
  if(target.hp===0){
   inventory[target.asset]++;xp+=target.maxHp*10;if(questStatus==="active")questProgress=Math.min(QUEST_GOAL,questProgress+1);
   message=`You mined 1 ${target.asset} deposit! +${target.maxHp*10} mining XP.`;addXp(0);ores=ores.filter(o=>o.id!==target.id);
   if(questStatus==="active"&&questProgress>=QUEST_GOAL)message+=" Quest complete! Return to Mara in Hoarderville.";
  }else message=`${target.asset} deposit damaged. ${target.hp} durability remaining.`;
  draw();
 }
 const unbind=[
  k.onKeyPress("up",()=>move(0,-1)),k.onKeyPress("w",()=>move(0,-1)),k.onKeyPress("down",()=>move(0,1)),k.onKeyPress("s",()=>move(0,1)),
  k.onKeyPress("left",()=>move(-1,0)),k.onKeyPress("a",()=>move(-1,0)),k.onKeyPress("right",()=>move(1,0)),k.onKeyPress("d",()=>move(1,0)),
  k.onKeyPress("space",mine),k.onKeyPress("enter",()=>location==="forest"?interact():mine()),k.onKeyPress("m",mine),k.onKeyPress("e",interact),
 ];
 draw();
 return {
  move,mine,interact,
  saveState:():GameSave=>({player:{...player},ores:ores.map(o=>({...o})),inventory:{...inventory},level,xp,location,questStatus,questProgress,forestQuestStatus,forestQuestProgress,blooms:blooms.map(p=>({...p}))}),
  loadState:(data:GameSave)=>{
   if(!data||!data.player||!Array.isArray(data.ores)||!data.inventory)return;
   location=data.location==="town"||data.location==="forest"?data.location:"mine";
   player={x:Math.max(1,Math.min(COLS-2,Number(data.player.x)||1)),y:Math.max(1,Math.min(ROWS-2,Number(data.player.y)||1))};
   const blocked=location==="town"?townWalls:location==="forest"?forestWalls:mineWalls;
   if(blocked.has(`${player.x},${player.y}`))player=location==="mine"?{x:8,y:8}:location==="town"?{x:8,y:9}:{x:8,y:10};
   ores=data.ores.filter(o=>Number.isInteger(o.x)&&Number.isInteger(o.y)&&PALETTE[o.asset]&&Number.isFinite(o.hp)&&o.hp>0).map(o=>({...o}));
   for(const id of Object.keys(inventory) as OreId[])inventory[id]=Math.max(0,Number(data.inventory[id])||0);
   level=Math.max(1,Number(data.level)||1);xp=Math.max(0,Number(data.xp)||0);miningPower=Math.min(3,level);
   questStatus=data.questStatus==="complete"||data.questStatus==="active"?data.questStatus:"not_started";questProgress=Math.max(0,Math.min(QUEST_GOAL,Number(data.questProgress)||0));
   forestQuestStatus=data.forestQuestStatus==="complete"||data.forestQuestStatus==="active"?data.forestQuestStatus:"not_started";
   forestQuestProgress=Math.max(0,Math.min(BLOOM_GOAL,Number(data.forestQuestProgress)||0));
   blooms=Array.isArray(data.blooms)?data.blooms.filter(p=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&FOREST_BLOOMS.some(b=>b.x===p.x&&b.y===p.y)).map(p=>({...p})):FOREST_BLOOMS.slice(forestQuestProgress).map(p=>({...p}));message="Your Hoarder Quest save has been restored.";draw();
  },
  dispose:()=>{disposed=true;unbind.forEach(fn=>fn.cancel());k.quit();},
 };
}
