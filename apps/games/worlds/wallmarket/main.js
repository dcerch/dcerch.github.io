// TROUBLE ON LANTERN ROW: an original Oneshot World for dom 95, built in voxels.
// Inspired by one of my tabletop oneshots. Names, writing, characters, models and art here are original and drawn in code.
import { World, THREE } from "../engine/engine.js";
import { humanoid, hound, drone, flat } from "../engine/figures.js";
import { makeKit } from "../engine/kit.js";
import { label, canvas, tex } from "../engine/tex.js";
import { PREMISE, CAST, FOES, AREAS, SHOPS, RULES, AFFLICTIONS, VIRTUES, ITEMS } from "./story.js";

const PI = Math.PI, NORTH = 0, SOUTH = PI, EAST = -PI / 2, WEST = PI / 2;
const S = { siege: false, gateLocked: false, wrecker: false, graves: false, flood: 0, recruited: new Set(), hero: null };

const W = new World({
  title: "Trouble on Lantern Row", party: CAST, cutaway: ["roof", "plate"], killY: -40, aerialMax: 300, aerialOffset: [-30, 60, 40],
  dmPanel: () => dmPanel(), dmAction: (a) => DM[a] && DM[a](),
});
W.scene.background = new THREE.Color(0x07060a);
W.fogDensity = 0.012; W.scene.fog = new THREE.FogExp2(0x0e0a12, W.fogDensity);
W.hemi.color.set(0x8a7aa8); W.hemi.groundColor.set(0x1a1014); W.hemi.intensity = 0.55;
W.sun.intensity = 0.15; W.sun.color.set(0x8090c0);

const K = makeKit(W);
const { M, B } = K;
const neon = (c, ei = 1.3) => W.mat({ color: 0x111111, emissive: c, ei, noShadow: true });
const N = { pink: neon(0xff3aa8), cyan: neon(0x3af0ff), amber: neon(0xffb03a), green: neon(0x6aff6a), red: neon(0xff3a3a), violet: neon(0xb05aff), white: neon(0xfff0d8, 1.6) };
const FL = { pink: neon(0xff3aa8, 0.35), amber: neon(0xffb03a, 0.3) };
const C = {
  plaster: W.mat({ map: M.concrete.map, color: 0xc8a890, s: 3 }), plaster2: W.mat({ map: M.concrete.map, color: 0x9aa8b8, s: 3 }), plaster3: W.mat({ map: M.concrete.map, color: 0xb8c890, s: 3 }),
  brickR: W.mat({ map: M.brick.map, color: 0xd8a8a0, s: 2.4 }), redLac: W.mat({ color: 0x8a1414, rough: 0.5 }), gold: W.mat({ color: 0xd8a02a, metal: 0.7, rough: 0.35 }),
  carpet: W.mat({ color: 0x9a0e1e, rough: 1 }), cloth: [0xc83a5a, 0x3a8ac8, 0xd8a83a, 0x5ac87a, 0x8a5ac8].map((c) => W.mat({ color: c, rough: 0.95 })),
  water: W.mat({ color: 0x0e1a14, rough: 0.2, metal: 0.4 }), slime: W.mat({ color: 0x2a3a1a, rough: 1 }),
  hay: W.mat({ color: 0xc8a84a, rough: 1 }), white: W.mat({ color: 0xe8e4dc, rough: 0.6 }),
};
const ROW = { x0: -26, x1: 26, z0: -100, z1: 12 };

// ------------------------------------------------------------------ the undercity floor, the plate overhead, the walls
B.box(-140, -3, -200, 140, 0, 90, M.concrete, { vs: 2 });
B.box(-160, 40, -220, 160, 44, 110, M.dark, { vs: 2, tag: "plate", solid: false });
for (const [x, z] of [[-60, -40], [60, -40], [-60, 40], [60, 40], [0, -160], [-90, -120], [90, -120]]) B.box(x - 4, 0, z - 4, x + 4, 40, z + 4, M.dark, { vs: 1 });
for (let i = 0; i < 40; i++) { const x = -40 + (i % 8) * 10 + 5, z = -150 + Math.floor(i / 8) * 40; B.box(x - 0.15, 30, z - 0.15, x + 0.15, 40, z + 0.15, M.steel, { solid: false }); K.lamp(x, 30, z, 0xffc080, 30, 22); }
// the scrap wall around the Row
const wallSeg = (x0, z0, x1, z1, h) => B.box(x0, 0, z0, x1, h, z1, [M.metal, M.rust, M.dark][Math.abs(Math.round(x0 * 7 + z0 * 3)) % 3]);
for (let z = ROW.z0; z < ROW.z1; z += 6) { wallSeg(ROW.x0 - 1, z, ROW.x0, z + 6, 9 + ((z * 13) % 4)); wallSeg(ROW.x1, z, ROW.x1 + 1, z + 6, 9 + ((z * 7) % 4)); }
for (let x = ROW.x0 - 1; x < ROW.x1 + 1; x += 6) if (x + 6 <= -4 || x >= 4) wallSeg(x, ROW.z1, Math.min(x + 6, ROW.x1 + 1), ROW.z1 + 1, 10);
B.box(-4, 4.4, ROW.z1, 4, 10, ROW.z1 + 1, M.rust);
for (let x = ROW.x0 - 1; x < ROW.x1 + 1; x += 6) wallSeg(x, -125, x + 6, -124, 11);
for (let z = -124; z < ROW.z0; z += 6) { wallSeg(ROW.x0 - 1, z, ROW.x0, z + 6, 11); wallSeg(ROW.x1, z, ROW.x1 + 1, z + 6, 11); }
const gate = K.door(-4, 0, ROW.z1 + 0.1, 4, 4.4, ROW.z1 + 0.9, M.hazard, [0, 1, 0], { locked: true, speed: 0.5 }); gate.target = 1; gate.open = 1;
K.sign(label("LANTERN ROW", { w: 1024, h: 160, bg: "#120814", fg: "#ff5ab8", font: "bold 110px 'Arial Narrow', Arial" }), 0, 7.4, ROW.z1 + 1.05, 9, 1.4, "+z", 0.9);
// Ward 6 outside: slum shacks
for (let i = 0; i < 26; i++) { const x = -70 + (i % 13) * 11 + ((i * 7) % 4), z = 24 + Math.floor(i / 13) * 14 + ((i * 3) % 5); if (Math.abs(x) < 10) continue; const h = 3 + (i % 4); B.box(x, 0, z, x + 6, h, z + 5, [M.metal, M.rust, C.plaster2][i % 3]); B.box(x - 0.4, h, z - 0.4, x + 6.4, h + 0.3, z + 5.4, M.dark, { solid: false }); }

// ------------------------------------------------------------------ street furniture: lantern strings, stalls, scrap
B.box(-6, -0.2, ROW.z0, 6, 0.05, ROW.z1, M.stone, { vs: 0.5 });
const lanternMats = [N.red, N.amber, N.pink, N.amber];
for (let z = 8; z > ROW.z0; z -= 7) {
  for (let x = -7; x <= 7; x += 1) { const y = 6.6 - Math.cos((x / 7) * PI * 0.5) * 0.9; B.box(x, y, z - 0.04, x + 1, y + 0.04, z + 0.04, M.dark, { solid: false, vs: 0.1 }); }
  for (let x = -6; x <= 6; x += 2) { const y = 6.6 - Math.cos((x / 7) * PI * 0.5) * 0.9 - 0.45; B.box(x - 0.22, y - 0.3, z - 0.22, x + 0.22, y + 0.2, z + 0.22, lanternMats[(x + z) & 3], { solid: false, vs: 0.1 }); }
  W.light(0, 5.8, z, [0xff6a4a, 0xffb04a][Math.abs(z) % 2], 26, 13);
}
const stall = (x, z, cm) => {
  for (const [dx, dz] of [[0, 0], [2.4, 0], [0, 1.8], [2.4, 1.8]]) B.box(x + dx - 0.06, 0, z + dz - 0.06, x + dx + 0.06, 2.4, z + dz + 0.06, M.wood, { solid: false, vs: 0.1 });
  B.box(x - 0.2, 2.4, z - 0.2, x + 2.6, 2.55, z + 2, cm, { solid: false, vs: 0.1 }); B.box(x + 0.1, 0, z + 0.2, x + 2.3, 0.9, z + 0.9, M.wood, { vs: 0.25 });
};
[[-5.5, -6], [3.2, -14], [-5.5, -38], [3.2, -42], [-5.5, -66], [3.2, -84]].forEach(([x, z], i) => stall(x, z, C.cloth[i % 5]));
const scrap = (x, z, s = 1) => { for (let i = 0; i < 7; i++) B.geo(new THREE.BoxGeometry(0.8 + (i % 3) * 0.6, 0.4 + (i % 2) * 0.5, 0.6 + (i % 4) * 0.4), [M.rust, M.metal, M.dark, M.steel][i % 4], { pos: [x + Math.sin(i * 2.1) * 1.2 * s, 0.4 + Math.floor(i / 3) * 0.6, z + Math.cos(i * 1.7) * 1.2 * s], rot: [i * 0.4, i * 0.9, i * 0.3], vs: 0.25 }); };
scrap(-8, -66, 1.3); scrap(-7.6, -72, 1); scrap(7.6, -92, 1.2);

// ------------------------------------------------------------------ shops
const shopFig = (spec, x, z, yaw) => { const f = humanoid(spec); W.actor(f, x, 0.05, z, yaw); return f; };
function shop(id, side, z0, z1, wallMat, neonMat, title, h = 6, keeper) {
  const x0 = side === "w" ? ROW.x0 : 6, x1 = side === "w" ? -6 : ROW.x1, zc = (z0 + z1) / 2;
  const door = [[zc - 1.6, zc + 1.6, 3.2]];
  K.room(x0, 0.05, z0, x1, h, z1, { floor: M.wood, wall: wallMat, ceil: M.dark, open: side === "w" ? { e: door } : { w: door } });
  const fx = side === "w" ? x1 : x0, out = side === "w" ? 1 : -1;
  B.box(fx + out * 0.05, h - 0.4, z0 + 0.4, fx + out * 2.2, h - 0.2, z1 - 0.4, C.cloth[Math.abs(z0) % 5], { solid: false, vs: 0.25 });
  B.box(fx + out * 0.05, 3.7, zc - 3, fx + out * 0.25, 3.82, zc + 3, neonMat, { solid: false, vs: 0.1 });
  B.box(fx + out * 0.05, 5.1, zc - 3, fx + out * 0.25, 5.22, zc + 3, neonMat, { solid: false, vs: 0.1 });
  K.sign(label(title, { w: 768, h: 128, bg: "#0a0610", fg: "#" + neonMat.emissive.getHexString(), font: "bold 72px 'Arial Narrow', Arial" }), fx + out * 0.32, 4.45, zc, 5.6, 0.9, side === "w" ? "+x" : "-x", 0.75);
  const cx = side === "w" ? x0 + 3 : x1 - 3;
  B.box(cx - 0.6, 0.05, z0 + 2, cx + 0.6, 1.05, z1 - 2, M.wood);
  for (let k = 0; k < 3; k++) B.box(side === "w" ? x0 + 0.4 : x1 - 0.9, 0.6 + k * 0.9, z0 + 1, side === "w" ? x0 + 0.9 : x1 - 0.4, 0.7 + k * 0.9, z1 - 1, M.wood, { solid: false, vs: 0.1 });
  for (let k = 0; k < 9; k++) B.box(side === "w" ? x0 + 0.45 : x1 - 0.85, 0.7 + (k % 3) * 0.9, z0 + 1.4 + Math.floor(k / 3) * 2.2, side === "w" ? x0 + 0.85 : x1 - 0.45, 1.0 + (k % 3) * 0.9, z0 + 2 + Math.floor(k / 3) * 2.2, C.cloth[k % 5], { solid: false, vs: 0.1 });
  W.light((x0 + x1) / 2, h - 0.8, zc, 0xffd8a0, 26, 12);
  const k = keeper && shopFig(keeper, side === "w" ? cx - 1.6 : cx + 1.6, zc, side === "w" ? EAST : WEST);
  if (SHOPS[id]) W.interact({ kind: "npc", zone: zc > -47 ? "south" : "north", label: SHOPS[id].title, pos: k ? k.root.position : new THREE.Vector3(cx, 0.05, zc), r: 3.2, prompt: () => `Talk to the owner · ${SHOPS[id].title}`, use: () => W.card({ kicker: "Lantern Row", title: SHOPS[id].title, read: SHOPS[id].read, dm: SHOPS[id].dm }) });
  return { x0, x1, z0, z1, h, fx, zc };
}
const folk = (top, skin, hair, style, extra = {}) => ({ skin, hair, style, top, pants: 0x2a2a30, accent: 0x5a4a3a, ...extra });
const B_ = {};
B_.inn = shop("inn", "w", -6, 6, C.plaster, N.amber, "THE LANTERN INN", 7, folk(0x6a4a2a, 0xe0b090, 0x4a3a2a, "crop"));
B_.item = shop("item", "w", -19, -8, M.metal, N.cyan, "ITEM", 6, null);
B_.diner = shop("diner", "w", -31, -21, C.plaster2, N.cyan, "BLUE PLATE DINER", 6, folk(0xe8e8e8, 0xc89a72, 0x1a1a1a, "cap", { hat: 0xe8e8e8 }));
B_.pharm = shop("pharmacy", "e", -4, 6, C.plaster3, N.green, "PHARMACY", 6, folk(0xe8f0e8, 0xf0c8a8, 0x8a8a8a, "bald", { glasses: true }));
B_.bout = shop("boutique", "e", -16, -6, C.brickR, N.pink, "SEAMS & SEQUINS", 7, folk(0xc83a8a, 0xe0b090, 0xd8c070, "pony"));
B_.shard = shop("shards", "e", -28, -18, C.plaster2, N.violet, "PRISM & SHARD", 6, folk(0x5a3a8a, 0xa8784e, 0x1a1a1a, "topknot"));
B_.bar = shop("bar", "w", -62, -50, M.brick, N.amber, "THE DROWNED RAT", 7, folk(0x3a2a1a, 0xd8a47c, 0x2a1a10, "crop", { beard: 0x2a1a10 }));
B_.guns = shop("guns", "w", -76, -64, M.metal, N.red, "BIG GUNS", 6, folk(0x4a5a32, 0x9a6a48, 0x111111, "bald", { build: "big" }));
B_.gym = shop("gym", "w", -90, -78, C.brickR, N.white, "THE IRON BROTHERS", 7, folk(0xe83a8a, 0x8a5a3a, 0xf0d070, "swept", { build: "big" }));
B_.orchid = shop("orchid", "e", -60, -50, C.plaster3, N.violet, "THE ORCHID ROOM", 7, null);
B_.stables = shop("stables", "e", -80, -62, M.wood, N.amber, "HOOPER'S HAULING", 8, null);
// item shop: terminal and turret
B.box(-24.4, 0.05, -14.5, -23.6, 1.4, -12.5, M.steel); B.box(-23.62, 0.8, -14.2, -23.6, 1.3, -12.8, M.screen, { solid: false, vs: 0.1 });
B.box(-24.6, 4.8, -14, -23.4, 5.4, -13, M.dark, { solid: false, vs: 0.25 }); B.box(-23.4, 5.0, -13.65, -21.8, 5.2, -13.35, M.dark, { solid: false, vs: 0.1 }); B.box(-24.2, 5.1, -13.7, -23.8, 5.3, -13.3, N.red, { solid: false, vs: 0.1 });
// stables: hay, crates, strider birds
for (let i = 0; i < 6; i++) B.box(20 + (i % 2) * 2.5, 0.05, -78 + i * 2.6, 22 + (i % 2) * 2.5, 1.1 + (i % 3) * 0.4, -76.2 + i * 2.6, i % 2 ? C.hay : M.wood, { vs: 0.25 });
function strider(x, z, yaw, col = 0xd8a83a) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 1.6;
  const m = (w, h, d, c, px, py, pz, p = body) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(c)); o.position.set(px, py, pz); o.castShadow = true; p.add(o); return o; };
  m(0.9, 0.8, 1.4, col, 0, 0, 0); m(0.6, 0.5, 0.4, col, 0, 0.2, 0.8); m(0.3, 1.1, 0.3, col, 0, 0.8, -0.6); m(0.45, 0.45, 0.6, col, 0, 1.4, -0.8); m(0.2, 0.15, 0.4, 0xe8902a, 0, 1.35, -1.25);
  const legs = [-1, 1].map((s) => { const L = new THREE.Group(); L.position.set(s * 0.3, -0.3, 0); body.add(L); m(0.15, 1.3, 0.15, 0xe8902a, 0, -0.65, 0, L); return L; });
  let ph = Math.random() * 6;
  const fig = { root, height: 3.2, anim(dt) { ph += dt * 1.5; body.position.y = 1.6 + Math.sin(ph * 2) * 0.03; body.children[3].rotation.x = Math.sin(ph) * 0.2; legs[0].rotation.x = Math.sin(ph * 0.3) * 0.1; } };
  W.actor(fig, x, 0.05, z, yaw); return fig;
}
strider(18, -66, WEST); strider(15, -70, WEST - 0.5, 0xc8c8a8); strider(18, -74, WEST + 0.3, 0x8a5a3a);
// orchid room: gong and stones
B.box(23, 0.05, -56, 25, 3, -55.6, M.wood, { solid: false, vs: 0.1 }); B.cyl(24, 1.5, -55.8, 0.9, 0.12, C.gold, { axis: "z", seg: 16, vs: 0.1 });
for (let i = 0; i < 4; i++) B.box(9 + i * 2.6, 0.05, -58.5, 10.8 + i * 2.6, 0.6, -57, M.stone, { vs: 0.25 });
// gym: ring
B.box(-22, 0.05, -88, -14, 0.8, -80, M.stone, { vs: 0.25 }); for (const [a, b] of [[-22, -88], [-14, -88], [-22, -80], [-14, -80]]) B.box(a - 0.15, 0.8, b - 0.15, a + 0.15, 2.4, b + 0.15, N.white, { solid: false, vs: 0.1 });
for (const y of [1.4, 2.0]) { B.box(-22, y, -88.05, -14, y + 0.06, -87.95, C.redLac, { solid: false, vs: 0.1 }); B.box(-22, y, -80.05, -14, y + 0.06, -79.95, C.redLac, { solid: false, vs: 0.1 }); }
// big guns: the owner's tank
B.box(-24, 0.05, -75, -19, 1.4, -71, M.pipe); B.box(-23, 1.4, -74.2, -20, 2.4, -71.8, M.pipe); B.cyl(-20, 1.9, -73, 0.18, 3, M.dark, { axis: "x", seg: 8, vs: 0.1 });

// ------------------------------------------------------------------ the Velvet Hive (east, south end)
const hive = { x0: 6, x1: ROW.x1, z0: -46, z1: -30 };
K.room(hive.x0, 0.05, hive.z0, hive.x1, 8, hive.z1, { floor: M.dark, wall: C.redLac, ceil: M.dark, open: { w: [[-40, -36, 3.6]] } });
for (let ix = 0; ix < 8; ix++) for (let iz = 0; iz < 6; iz++) B.box(12 + ix, 0.05, -44 + iz, 13 + ix, 0.12, -43 + iz, (ix + iz) % 2 ? FL.pink : FL.amber, { solid: false, vs: 0.5 });
for (let i = 0; i < 9; i++) { const y = 0.5 + i * 0.85; B.box(5.8, y, -45.6, 6.0, y + 0.3, -30.4, i % 2 ? N.pink : N.amber, { solid: false, vs: 0.1 }); }
B.geo(new THREE.CylinderGeometry(2.2, 2.2, 1.1, 6), N.amber, { pos: [6.4, 9.2, -38], rot: [0, 0, PI / 2], vs: 0.25 });
K.sign(label("THE VELVET HIVE", { w: 1024, h: 160, bg: "#14040c", fg: "#ff5ab8", font: "bold 100px 'Arial Narrow', Arial" }), 5.6, 7.1, -38, 8, 1.3, "-x", 0.9);
const discos = [0, 1, 2].map((i) => W.light(16, 6, -38, [0xff3aa8, 0x3af0ff, 0xffb03a][i], 55, 14));
W.every((dt, t) => discos.forEach((d, i) => { d.p.set(16 + Math.cos(t * 1.3 + i * 2.1) * 4, 6, -38 + Math.sin(t * 1.7 + i * 2.1) * 4); }));
// the giant screen on the west side
const scr = canvas(512, 256, () => {}), scrT = tex(scr, { repeat: false, nearest: false });
const drawScreen = (t) => {
  const g = scr.getContext("2d"); g.fillStyle = S.siege ? "#2a0404" : "#04121a"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = S.siege ? "#ff4a3a" : "#3af0ff"; g.font = "bold 40px 'Arial Narrow', Arial"; g.textAlign = "center";
  const lines = S.siege ? ["A WAR FOR YOUR SAFETY", "STAY INDOORS · OBEY PUBLIC SAFETY"] : ["HALCYON NEWS", "Rootfall terrorists hiding in the undercity?"];
  g.fillText(lines[0], 256, 100); g.font = "26px 'Arial Narrow', Arial"; g.fillText(lines[1], 256, 150);
  g.fillStyle = "rgba(255,255,255,.08)"; for (let y = (t * 40) % 6; y < 256; y += 6) g.fillRect(0, y, 512, 2);
  scrT.needsUpdate = true;
};
B.box(-6.6, 3, -42, -6.2, 9.2, -33, M.dark, { vs: 0.25 });
const screen = K.sign(scrT, -6.15, 6.1, -37.5, 8.6, 4.3, "+x", 1.3);
let scrTimer = 0; W.every((dt, t) => { scrTimer -= dt; if (scrTimer < 0) { drawScreen(t); scrTimer = 0.25; } });
// the arch between south and north
B.box(-7, 0, -47.5, -6, 8, -46.5, M.dark); B.box(6, 0, -47.5, 7, 8, -46.5, M.dark); B.box(-7, 7, -47.5, 7, 8.5, -46.5, M.dark, { solid: false });
for (let x = -6; x < 6; x += 1.5) B.box(x, 7.05, -46.45, x + 0.9, 7.3, -46.4, [N.pink, N.cyan, N.amber][Math.abs(Math.round(x)) % 3], { solid: false, vs: 0.1 });

// ------------------------------------------------------------------ the Bellacqua Manor
B.box(-26, 0, -95, -4, 9, -94, C.redLac); B.box(4, 0, -95, 26, 9, -94, C.redLac); B.box(-4, 6, -95, 4, 9, -94, C.redLac, { solid: false });
B.box(-4.5, 6, -95.3, 4.5, 6.4, -93.7, C.gold, { solid: false, vs: 0.25 });
for (const x of [-4.6, 3.6]) B.box(x, 0, -95.4, x + 1, 7, -93.6, C.gold, { vs: 0.25 });
const MX0 = -16, MX1 = 16, MZ0 = -122, MZ1 = -98, F2 = 5;
K.room(MX0, 0.05, MZ0, MX1, F2, MZ1, { floor: M.wood, wall: C.redLac, ceil: M.dark, noCeil: true, open: { s: [[-2, 2, 3.6]] } });
B.box(-6, 0.05, -120, 6, 0.1, -99, C.carpet, { solid: false, vs: 0.25 });
for (let i = 0; i < 20; i++) B.box(-15.6, 0.05, -100 - i * 0.5, -12.6, 0.05 + (i + 1) * 0.25, -120, M.wood, { vs: 0.25 });
K.floor(MX0, F2 - 0.3, MZ0, MX1, F2, MZ1, M.wood, [-15.8, -110.2, -12.4, -99.6]);
K.room(MX0, F2, MZ0, MX1, F2 + 5, MZ1, { floor: M.wood, wall: C.redLac, ceil: C.redLac, noFloor: true });
B.box(-2, F2, -120, 2, F2 + 0.06, -100, C.carpet, { solid: false, vs: 0.25 });
B.box(-3.5, F2, -119, 3.5, F2 + 1.1, -117, C.gold); B.box(-1, F2, -121.5, 1, F2 + 2.6, -121.6, C.gold, { solid: false });
for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * 5, z = -104 - i * 5; B.box(x - 0.5, F2, z - 0.5, x + 0.5, F2 + 0.8, z + 0.5, M.stone, { vs: 0.25 }); B.box(x - 0.3, F2 + 0.8, z - 0.3, x + 0.3, F2 + 2.6, z + 0.3, C.gold, { vs: 0.1 }); }
for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * 8, z = -104 - i * 6; B.box(x - 0.5, 0.05, z - 0.5, x + 0.5, 4.9, z + 0.5, C.redLac, { vs: 0.25 }); B.box(x - 0.55, 4.2, z - 0.55, x + 0.55, 4.9, z + 0.55, C.gold, { solid: false, vs: 0.1 }); }
B.geo(new THREE.ConeGeometry(18, 5, 4), C.redLac, { pos: [0, F2 + 7.5, -110], rot: [0, PI / 4, 0], tag: "roof" });
K.sign(label("BELLACQUA", { w: 768, h: 128, bg: "#3a0404", fg: "#ffd060", font: "bold 90px 'Arial Narrow', Arial" }), 0, 7.6, -93.65, 5, 0.85, "+z", 1.2);
for (const [x, z] of [[-8, -102], [8, -102], [0, -112], [-8, -116], [8, -116]]) K.lamp(x, 4.7, z, 0xffb070, 34, 12, N.amber);
for (const [x, z] of [[0, -104], [0, -114]]) K.lamp(x, F2 + 4.7, z, 0xff9a6a, 34, 12, N.amber);
const lever = new THREE.Vector3(3.2, F2, -116.5);
B.box(3, F2, -117, 3.4, F2 + 1.2, -116.6, M.dark, { solid: false, vs: 0.1 }); B.box(3.1, F2 + 1.1, -117.1, 3.3, F2 + 1.3, -116.9, N.red, { solid: false, vs: 0.1 });

// ------------------------------------------------------------------ the sewers under the Row
const SY = -12;
K.room(-9, SY, -126, 9, -3.5, -14, { floor: C.slime, wall: M.brick, ceil: M.dark });
B.box(-3, SY - 1.5, -126, 3, SY, -14, C.slime, { solid: false });
for (const s of [-1, 1]) B.box(s > 0 ? 3 : -9, SY, -126, s > 0 ? 9 : -3, SY + 0.8, -14, M.stone, { vs: 0.5 });
W.addCollider(-3, SY - 2, -126, 3, SY - 1.6, -14);
const water = new THREE.Mesh(new THREE.PlaneGeometry(6, 112), new THREE.MeshStandardMaterial({ color: 0x14241a, emissive: 0x0a2a14, emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.9 }));
water.rotation.x = -PI / 2; water.position.set(0, SY - 0.4, -70); W.scene.add(water);
for (let z = -122; z < -16; z += 10) { K.lamp(-8.5, SY + 4, z, 0x8aff8a, 18, 10, N.green); B.cyl(-8.6, SY + 5.4, z - 1, 0.6, 18, M.rust, { axis: "x", vs: 0.25 }); }
const eyes = W.vox.compose([{ box: [-0.9, 0, 0, -0.4, 0.25, 0.3], mat: N.amber }, { box: [0.4, 0, 0, 0.9, 0.25, 0.3], mat: N.amber }], { vs: 0.1 }); eyes.position.set(0, SY - 0.3, -100); W.scene.add(eyes);
W.every((dt, t) => { eyes.position.z = -100 + Math.sin(t * 0.2) * 14; eyes.visible = Math.sin(t * 0.7) > -0.6; water.position.y = SY - 0.4 + S.flood * 2.2; });

// ------------------------------------------------------------------ zones
const Z = (id, b, spawn, lab, extra = {}) => W.zoneAdd({ id, b, spawn, label: lab, name: AREAS[id] ? AREAS[id].name : extra.name, read: AREAS[id] ? AREAS[id].read : extra.read, dm: AREAS[id] ? AREAS[id].dm : extra.dm, kicker: "Lantern Row", hum: 0.25, ...extra });
Z("sewers", [-10, -20, -127, 10, -3, -13], [0, SY + 0.8, -30, NORTH], [0, -6, -70], { indoor: true });
Z("office", [MX0, F2 - 0.4, MZ0, MX1, F2 + 6, MZ1], [0, F2, -101, NORTH], [0, F2 + 4, -110], { indoor: true });
Z("manor", [MX0, -1, MZ0, MX1, F2 - 0.4, MZ1], [0, 0.05, -100, NORTH], [0, 4, -110], { indoor: true });
Z("hive", [hive.x0, -1, hive.z0, hive.x1, 9, hive.z1], [9, 0.05, -38, EAST], [16, 8, -38], { indoor: true });
Z("gate", [-30, -1, 6, 30, 12, 60], [0, 0.05, 16, NORTH], [0, 9, 13]);
Z("south", [-30, -1, -47, 30, 12, 6], [0, 0.05, 2, NORTH], [0, 9, -20]);
Z("north", [-30, -1, -95, 30, 12, -47], [0, 0.05, -50, NORTH], [0, 9, -70]);
W.zoneAdd({ id: "under", b: [-200, -20, -260, 200, 60, 160], name: "Ward 6", kicker: "Corvane undercity", read: "The slums of Ward 6, under the steel plate. Shacks, smoke and puddles that never dry.", spawn: [0, 0.05, 30, NORTH], label: [0, 0, 0], hiddenInList: true });

// ------------------------------------------------------------------ the cast: pick one, recruit the rest
const LOOKS = {
  don: { skin: 0xe0b090, hair: 0x2a1a10, style: "swept", top: 0x8a1414, coat: 0x5a0a0a, pants: 0x1a1a1a, accent: 0xd8a02a, build: "round", beard: 0x2a1a10 },
  rafael: { skin: 0xc89a72, hair: 0x1a1a1a, style: "topknot", top: 0x1a1a1a, pants: 0xe8e4dc, accent: 0xff5ab8, mark: 0xff5ab8, build: "big" },
  hank: { skin: 0xa8784e, hair: 0x3a2a1a, style: "cap", hat: 0xd8a83a, top: 0x6a4a2a, coat: 0x8a6a3a, pants: 0x3a3a2a, accent: 0x5a3a1a, build: "big" },
  orchid: { skin: 0xe8c8a8, hair: 0x6a2a8a, style: "pony", top: 0x5a2a6a, robe: 0x8a3a9a, pants: 0x2a1a2a, accent: 0xd8a02a },
};
const POSTS = { don: [0, F2, -112, SOUTH], rafael: [10, 0.05, -38, WEST], hank: [10, 0.05, -70, WEST], orchid: [10, 0.05, -55, WEST] };
const npc = {};
function recruit(id, it) {
  if (S.recruited.has(id)) return; S.recruited.add(id); it.hidden = true;
  const f = npc[id]; W.actors.splice(W.actors.indexOf(f), 1); W.follower(f, id); W.crumbs.push(W.P.pos.clone());
  W.toast(`${CAST.find((c) => c.id === id).name} joins you (${S.recruited.size}/4).`); W.sound.blip(990, 0.2);
}
function setupCast(hero) {
  S.hero = hero; S.recruited.add(hero); W.setPlayer(humanoid(LOOKS[hero]));
  for (const c of CAST) {
    if (c.id === hero) continue;
    const [x, y, z, yaw] = POSTS[c.id], f = humanoid(LOOKS[c.id]); W.actor(f, x, y, z, yaw); npc[c.id] = f;
    const it = W.interact({ kind: "npc", zone: c.id === "don" ? "office" : c.id === "rafael" ? "hive" : "north", label: c.name, pos: f.root.position,
      prompt: () => (S.recruited.has(c.id) ? null : `Talk to ${c.name}`),
      use: () => W.card({ kicker: "Not yet with you", title: c.name, sub: c.sub, read: c.read, stats: c.stats, abilities: c.abilities, actions: [{ label: "Round them up", primary: true, fn: () => recruit(c.id, it) }] }) });
  }
}

// ------------------------------------------------------------------ the locals, the visitors, the goons
const goon = (x, z, yaw) => { const f = humanoid({ skin: 0xd8a47c, hair: 0x1a1a1a, style: "crop", top: 0x1a1a1a, coat: 0x2a2a2a, pants: 0x1a1a1a, accent: 0xd8a02a, build: "big", glasses: true }); W.actor(f, x, f.root.position.y, z, yaw); f.root.position.y = 0.05; foe("goon", f, "manor"); return f; };
const modOf = (s) => +(/\(([-+]\d+)\)/.exec(s) || [0, 0])[1];
function foe(kind, fig, zone, extra = {}) {
  const F = FOES[kind];
  const it = W.interact({ kind: extra.boss ? "boss" : "enemy", zone, label: extra.label || F.name, pos: fig.root.position, r: extra.r || 3, my: (fig.height || 2) + 0.4, noLabel: extra.noLabel, hidden: extra.hidden,
    prompt: () => (it.done ? `${F.name} (down)` : extra.prompt || `Size up the ${F.name}`),
    use: () => W.card({ kicker: it.done ? "Down" : extra.boss ? "Boss" : "Enemy", title: F.name, sub: F.sub, read: F.read, stats: F.stats, abilities: F.abilities, dm: extra.dm,
      actions: [{ label: "Roll initiative", roll: { mod: modOf(F.stats.DEX), dc: null } }, ...(it.done ? [] : [{ label: extra.downLabel || "Mark defeated", primary: true, fn: () => { it.done = true; (extra.onDown || (() => defeat(fig)))(); W.sound.zap(); } }])] }) });
  fig.it = it; return it;
}
function defeat(fig) { if (fig.machine) W.vox.shatterObject(fig.root, { power: 4, up: 5, clumps: 4, clumpCell: 0.8 }); else { fig.root.rotation.x = -PI / 2; fig.root.position.y += 0.25; } }
goon(-2.5, -96.2, NORTH); goon(2.5, -96.2, NORTH);
const bouncer = humanoid({ skin: 0x8a5a3a, style: "bald", top: 0x1a1a1a, coat: 0x1a1a1a, pants: 0x1a1a1a, build: "big", glasses: true, accent: 0xd8a02a });
W.actor(bouncer, 0, 0.05, -92.6, SOUTH);
W.interact({ kind: "npc", zone: "north", label: "The bouncer", pos: bouncer.root.position, prompt: () => "Talk to the bouncer", use: () => W.card({ kicker: "Bellacqua Manor", title: "The bouncer", read: "\"Ladies only tonight. The Don's auditions.\" He looks you up and down. \"You're not a lady.\"", dm: "The visitors need a full disguise to get past him: dress, wig, cologne, tiara, make-up, underthings. Score each piece 1 to 3; 12 or more and he waves them in.", actions: [{ label: "Disguise score", roll: { mod: 0, dc: 12 } }] }) });
const merc = humanoid({ skin: 0xe2b48c, hair: 0x22232a, style: "swept", top: 0x2b3a44, coat: 0x22282d, pants: 0x23262b, accent: 0x6ef0d0, scarf: 0x1f8f7a, prop: "slab" });
const flower = humanoid({ skin: 0xf0c8a8, hair: 0x8a5a2a, style: "pony", top: 0xe88aa8, robe: 0xd85a8a, pants: 0x5a2a3a, accent: 0xffd060 });
W.actor(merc, -3.5, 0.05, 4, NORTH); W.actor(flower, -2.2, 0.05, 4.6, NORTH + 0.3);
W.interact({ kind: "npc", zone: "south", label: "The visitors", pos: flower.root.position, prompt: () => "Talk to the two strangers", use: () => W.card({ kicker: "South Lantern Row", title: "A mercenary and a flower seller", read: "A tall man with an enormous blade on his back, and a young woman with a basket of flowers that couldn't possibly grow down here. \"We need to see Don Bellacqua,\" she says. \"Tonight.\"", dm: "This is the hook. The trio can help them (and profit), or sell them out to Graves. Either way, Graves comes." }) });
const lamp = (x, z, yaw, range) => {
  const root = new THREE.Group(), m = (w, h, d, c, px, py, pz, mat) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || flat(c)); o.position.set(px, py, pz); o.castShadow = true; root.add(o); return o; };
  m(0.7, 0.9, 0.6, 0x3a4a3a, 0, 0.45, 0); m(0.6, 0.5, 0.5, 0x4a5a4a, 0, 1.1, 0); m(0.16, 0.08, 0.04, 0, -0.12, 1.12, -0.26, flat(0x221100, 0xffd060, 2.5)); m(0.16, 0.08, 0.04, 0, 0.12, 1.12, -0.26, flat(0x221100, 0xffd060, 2.5));
  m(0.2, 0.25, 0.2, 0, 0.45, 0.7, -0.2, flat(0x221100, 0xffb040, 3)); m(0.04, 0.35, 0.04, 0xcccccc, -0.42, 0.6, -0.25);
  let ph = Math.random() * 10; const z0 = z;
  const fig = { root, height: 1.3, anim(dt) { ph += dt * 0.12; root.position.z = z0 + Math.sin(ph) * range; root.rotation.y = Math.cos(ph) > 0 ? SOUTH : NORTH; } };
  W.actor(fig, x, SY + 0.8, z, yaw); W.light(x, SY + 1.6, z, 0xffb040, 10, 5).obj = root; foe("lamplighter", fig, "sewers"); return fig;
};
lamp(-6, -40, 0, 12); lamp(6, -80, 0, 16); lamp(-5.5, -108, 0, 8);
W.interact({ kind: "boss", zone: "sewers", label: "Something in the water", pos: eyes.position, getPos: () => eyes.position, r: 8, prompt: () => "Watch the dark water", use: () => W.card({ kicker: "The Sewers", title: "Something in the water", read: "Two amber eyes, a long way apart, slide just under the surface. The water swells as it passes, then settles.", dm: "The Drain King. Use whatever sewer horror suits your table; it guards the way to the Don's trapdoor." }) });

// ------------------------------------------------------------------ the manor lever and the sewer ways
W.interact({ kind: "door", zone: "office", label: "The lever", pos: lever, prompt: () => "Pull the lever behind the desk", use: () => { W.sound.clank(); W.flash("#000", 600); W.fade(() => { W.place(0, SY + 0.8, -112, SOUTH); W.toast("The floor drops out. You land in the sewers, ankle-deep and very unhappy."); }); } });
W.interact({ kind: "door", zone: "sewers", label: "Ladder up", pos: new THREE.Vector3(0, SY + 0.8, -24), prompt: () => "Climb out through the street grate", use: () => W.fade(() => W.place(0, 0.05, -21, NORTH)) });
B.box(-1, 0.04, -22, 1, 0.1, -20, M.grate, { solid: false, vs: 0.25 });
W.interact({ kind: "door", zone: "south", label: "Sewer grate", pos: new THREE.Vector3(0, 0.05, -21), prompt: () => "Climb down the sewer grate", use: () => W.fade(() => W.place(0, SY + 0.8, -26, NORTH)) });

// ------------------------------------------------------------------ the siege
const troops = [], rotors = [], shells = [], fires = [];
function rotor(x, z, i) {
  const f = humanoid({ skin: 0xd8a47c, helmet: 0x2a3550, visor: 0x3af0ff, top: 0x1f2c4a, pants: 0x1a2238, boots: 0x111111, prop: "rifle", accent: 0x888888 });
  const r = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.25), flat(0x333333)); r.position.set(0, 2.25, 0.1); f.root.add(r);
  const r2 = r.clone(); r2.rotation.y = PI / 2; f.root.add(r2); f.rotor = [r, r2]; f.i = i;
  W.actor(f, x, 8, z, 0); f.root.visible = false; foe("rotor", f, "south", { hidden: true }); rotors.push(f); return f;
}
for (let i = 0; i < 3; i++) rotor(0, -10 - i * 18, i);
const troopSpecs = [["officer", 0x1f2c4a], ["officer", 0x1f2c4a], ["trooper", 0x3a1f1f], ["officer", 0x1f2c4a]];
troopSpecs.forEach(([k, c], i) => {
  const f = humanoid({ skin: 0xd8a47c, helmet: k === "trooper" ? 0x3a1f1f : 0x2a3550, visor: 0xff3030, top: c, pants: 0x1a2238, boots: 0x111111, prop: k === "trooper" ? "claws" : "rifle", accent: 0x888888, build: k === "trooper" ? "big" : "slim" });
  W.actor(f, -6 + i * 4, 0.05, 20 + (i % 2) * 2, NORTH); f.root.visible = false; foe(k, f, "gate", { hidden: true }); troops.push(f);
});
const hnd = hound(); W.actor(hnd, 8, 0.05, 18, NORTH); hnd.root.visible = false; foe("hound", hnd, "gate", { hidden: true }); troops.push(hnd);
const graves = humanoid({ skin: 0xe8c8a8, hair: 0xd8d0c0, style: "crop", top: 0x2a3a5a, coat: 0x1a2a4a, pants: 0x1a2238, accent: 0xd8a02a, build: "round", beard: 0xd8d0c0 });
W.actor(graves, 0, 0.05, 26, NORTH); graves.root.visible = false;
foe("graves", graves, "gate", { boss: true, hidden: true, r: 4, downLabel: "Graves breaks (Reinforcements)", onDown: () => gravesEscapes(), dm: "At 20% health his Limit Break calls a gunship. One round later he's gone." });
const gunship = W.vox.compose([
  { box: [-3, 0, -6, 3, 2.4, 4], mat: M.dark }, { box: [-1.6, -0.6, -7, 1.6, 1.6, -5], mat: M.metal }, { box: [-0.6, 0.6, 4, 0.6, 1.4, 10], mat: M.dark },
  { box: [-2.5, 0.9, -7.05, 2.5, 1.5, -6.95], mat: N.cyan }, { box: [-0.3, 2.4, -0.3, 0.3, 3.2, 0.3], mat: M.steel }, { box: [-4.5, -0.6, -2, -3, 0.2, 2], mat: M.dark }, { box: [3, -0.6, -2, 4.5, 0.2, 2], mat: M.dark },
], { vs: 0.25 });
const blades = W.vox.compose([{ box: [-8, 3.2, -0.3, 8, 3.4, 0.3], mat: M.steel }, { box: [-0.3, 3.2, -8, 0.3, 3.4, 8], mat: M.steel }], { vs: 0.25 });
gunship.add(blades); gunship.visible = false; W.scene.add(gunship);
const searchMat = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const beams = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.ConeGeometry(5, 40, 16, 1, true), searchMat); m.visible = false; W.scene.add(m); return m; });
function startSiege() {
  if (S.siege) return; S.siege = true; S.gateLocked = true;
  gate.target = 0; gate.locked = true; W.sound.klaxon(true); setTimeout(() => W.sound.klaxon(false), 6000);
  troops.forEach((f) => { f.root.visible = true; f.it.hidden = false; }); graves.root.visible = true; graves.it.hidden = false;
  rotors.forEach((f) => { f.root.visible = true; f.it.hidden = false; });
  beams.forEach((b) => (b.visible = true));
  W.alarmTarget = 0.35; W.titleCard("Marshal Graves", "The siege of Lantern Row");
  W.toast("HAW HAW HAW! The Ward 6 gate slams shut. Shells start falling.", 5000);
  if (W.$journal.classList.contains("open")) W.renderJournal();
}
function shellAt(x, y, z) {
  W.sound.boom(0.55); W.shake = Math.max(W.shake, 0.8);
  W.vox.blast(x, y, z, 2.2 + Math.random() * 1.6, { clumps: 3, cell: 1.2, power: 9, up: 6, debris: 0.45, max: 260 });
  let f = fires.find((e) => !e.on);
  if (!f && fires.length < 8) { f = K.emitter({ at: [x, y, z], box: [1.5, 0.6, 1.5], count: 34, life: 1.4, vel: [0, 3.2, 0], spread: 0.8, size: 2.2, color: 0xff7a2a, opacity: 0.9, additive: true, grow: 0.8, off: true }); fires.push(f); }
  if (f) { f.o.at = [x, Math.max(0.3, y - 1), z]; f.on = true; f.t = 12; }
  const a = W.light(x, y + 1, z, 0xff7a2a, 40, 14, (t) => 0.7 + 0.3 * Math.sin(t * 13 + x)); setTimeout(() => (a.on = false), 12000);
}
const targets = () => { const bs = Object.values(B_).concat([{ x0: 6, x1: ROW.x1, z0: -46, z1: -30, h: 8, fx: 6 }]); const b = bs[Math.floor(Math.random() * bs.length)]; return [b.fx + (b.fx > 0 ? 0.2 : -0.2), 2 + Math.random() * (b.h - 2.5), b.z0 + 1 + Math.random() * (b.z1 - b.z0 - 2)]; };
let nextShell = 6;
W.every((dt, t) => {
  fires.forEach((f) => { if (f.on && (f.t -= dt) < 0) f.on = false; });
  if (!S.siege) return;
  rotors.forEach((f) => { if (f.it.done) return; const a = t * 0.35 + f.i * 2.1; f.root.position.set(Math.sin(a) * 9, 8 + Math.sin(t + f.i) * 0.8, -35 + Math.cos(a * 0.7) * 35); f.root.rotation.y = a; f.rotor.forEach((r) => (r.rotation.y += dt * 30)); });
  beams.forEach((b, i) => { const x = Math.sin(t * 0.4 + i * 2) * 14, z = -40 + Math.cos(t * 0.3 + i) * 45; b.position.set(x * 0.6, 20, z * 0.8 + 4); b.lookAt(x, 0, z); b.rotateX(-PI / 2); });
  if (t > nextShell) { nextShell = t + 4 + Math.random() * 6; const [x, y, z] = targets(); shellAt(x, y, z); }
  S.flood = Math.min(1, S.flood + dt / 240);
});
function gravesEscapes() {
  if (S.graves) return; S.graves = true;
  gunship.visible = true; gunship.position.set(0, 30, 60);
  let k = 0;
  const fly = (dt) => {
    k += dt; blades.rotation.y += dt * 24;
    if (k < 4) gunship.position.lerp(new THREE.Vector3(0, 9, 26), dt * 1.2);
    else { gunship.position.y += dt * 6; gunship.position.z += dt * 18; graves.root.position.copy(gunship.position).add(new THREE.Vector3(0, -2.2, 0)); }
    if (k > 4 && k < 4.1) W.toast("HAW HAW HAW! Graves grabs the skid and the gunship hauls him into the dark.", 5000);
    if (k > 12) { gunship.visible = false; graves.root.visible = false; W.updaters.splice(W.updaters.indexOf(fly), 1); }
  };
  W.every(fly);
}
// the Home Wrecker: the Don's limit break, a house on legs that wrecks whatever it walks into
let wreck = null;
function homeWrecker() {
  if (wreck) return;
  const H = W.vox.compose([
    { box: [-3, 2, -3, 3, 6, 3], mat: C.plaster }, { box: [-3.3, 1.6, -3.3, 3.3, 2.0, 3.3], mat: M.wood },
    { geo: (() => { const g = new THREE.ConeGeometry(4.6, 3.2, 4).toNonIndexed(); g.rotateY(PI / 4); g.translate(0, 7.6, 0); return g; })(), mat: neon(0xff6ab8, 0.5) },
    { box: [-1, 2, 2.95, 1, 4.6, 3.1], mat: M.wood }, { box: [-2.6, 4.2, 2.95, -1.6, 5.2, 3.1], mat: N.amber }, { box: [1.6, 4.2, 2.95, 2.6, 5.2, 3.1], mat: N.amber },
    { box: [1.2, 6.5, -1, 2, 9, -0.2], mat: M.brick },
  ], { vs: 0.25 });
  const legs = [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]].map(([x, z]) => { const l = W.vox.compose([{ box: [-0.35, -2, -0.35, 0.35, 0, 0.35], mat: M.dark }, { box: [-0.6, -2.3, -0.6, 0.6, -2, 0.6], mat: M.steel }], { vs: 0.25 }); l.position.set(x, 2, z); H.add(l); return l; });
  const arms = [-1, 0, 1].map((i) => { const a = W.vox.compose([{ box: [-0.2, -0.2, 0, 0.2, 0.2, 3.2], mat: M.steel }, { box: [-0.5, -0.5, 3.2, 0.5, 0.5, 4], mat: N.red }], { vs: 0.2 }); a.position.set(i * 2.2, 4.5, 3); H.add(a); return a; });
  W.scene.add(H); H.position.set(0, 0, -96); H.rotation.y = 0;
  wreck = { H, legs, arms, z: -96, dir: 1, t: 0, it: null };
  const fig = { root: H, height: 9, it: null };
  wreck.it = foe("wrecker", fig, "north", { boss: true, r: 6, onDown: () => { W.vox.shatterObject(H, { power: 7, up: 8, clumps: 16, clumpCell: 1.4, life: 12 }); wreck.dead = true; } });
  W.buildLabels();
  W.titleCard("House Party", "The Home Wrecker");
  W.sound.boom(0.8); W.shake = 1.5;
}
W.every((dt, t) => {
  if (!wreck || wreck.dead) return;
  wreck.t += dt; const w = wreck;
  w.z += w.dir * dt * 2.2; if (w.z > 2) w.dir = -1; if (w.z < -90) w.dir = 1;
  w.H.position.set(Math.sin(w.t * 0.6) * 1.2, Math.abs(Math.sin(w.t * 3)) * 0.5, w.z); w.H.rotation.y = w.dir > 0 ? 0 : PI;
  w.legs.forEach((l, i) => (l.rotation.x = Math.sin(w.t * 3 + i * PI) * 0.4));
  w.arms.forEach((a, i) => (a.rotation.x = Math.sin(w.t * 4 + i) * 0.5 - 0.2));
  if (Math.random() < dt * 0.5) { const side = Math.random() < 0.5 ? -6.2 : 6.2; W.vox.blast(side, 1.5 + Math.random() * 3, w.z + (Math.random() - 0.5) * 4, 1.8, { clumps: 2, power: 6, up: 5, debris: 0.4, max: 120 }); W.sound.clank(); W.shake = Math.max(W.shake, 0.4); }
  troops.forEach((f) => { if (!f.it.done && f.root.visible && Math.abs(f.root.position.z - w.z) < 3 && Math.abs(f.root.position.x - w.H.position.x) < 4) { f.it.done = true; defeat(f); W.toast(`The Home Wrecker flattens a ${f.it.label}.`); } });
});

// ------------------------------------------------------------------ rules: Breaking Point
function breakingCard() {
  W.card({ kicker: "Special rule", title: RULES.breaking.title, body: RULES.breaking.body.concat([`<b>Afflictions:</b> ${AFFLICTIONS.map(([a, b]) => `${a} (${b})`).join(" · ")}`, `<b>Virtues:</b> ${VIRTUES.map(([a, b]) => `${a} (${b})`).join(" · ")}`]),
    actions: [{ label: "CON save", roll: { mod: 0, dc: 15 }, onResult: (ok) => setTimeout(() => { const L = ok ? VIRTUES : AFFLICTIONS, [n, d] = L[Math.floor(Math.random() * L.length)]; W.card({ kicker: ok ? "Virtue" : "Affliction", title: n, read: d }); }, 900) }] });
}
function itemsCard() { W.card({ kicker: "Lantern Row", title: "What the shops sell", body: [ITEMS.map(([n, c, d]) => `<b>${n}</b> (${c} marks): ${d}`).join("<br>")] }); }

// ------------------------------------------------------------------ DM panel
function dmPanel() {
  return `<p class="ow-muted">The night's big switches. The siege is designed to wreck the place for real: buildings break where shells land.</p>
    <div class="ow-col">
      <button data-dm="siege">${S.siege ? "The siege is on" : "Begin the siege (Graves locks the gate)"}</button>
      <button data-dm="shell">Drop a shell on the Row</button>
      <button data-dm="wrecker">House Party: summon the Home Wrecker</button>
      <button data-dm="graves">Graves calls his gunship</button>
      <button data-dm="breaking">Breaking Point (at 0 health)</button>
      <button data-dm="items">Shop price list</button>
      <button data-dm="recruit">Bring the trio together</button>
    </div><p class="ow-muted">Sewer flood level: ${Math.round(S.flood * 100)}%</p>`;
}
const DM = {
  siege: startSiege, shell: () => { const [x, y, z] = targets(); shellAt(x, y, z); }, wrecker: () => { if (!S.siege) startSiege(); homeWrecker(); }, graves: () => { if (!S.siege) startSiege(); gravesEscapes(); },
  breaking: breakingCard, items: itemsCard,
  recruit: () => { CAST.forEach((c) => { if (!S.recruited.has(c.id)) recruit(c.id, W.interactables.find((i) => i.label === c.name)); }); W.resetCrumbs(); },
};
W.interact({ kind: "lore", zone: "gate", label: "Ward 6 gate", pos: new THREE.Vector3(0, 0.05, 10), prompt: () => (S.siege ? "The gate is locked" : "Look out through the gate"), use: () => W.card({ kicker: "The Ward 6 Gate", title: S.siege ? "Locked" : "Ward 6", read: S.siege ? "The gate is chained from the outside. Through the bars you can see troopers, floodlights, and a man in a white coat, laughing." : "The road out to Ward 6. Quiet. Too quiet, given who's been asking questions tonight.", actions: S.siege ? [] : [{ label: "Begin the siege", primary: true, fn: startSiege }] }) });

// ------------------------------------------------------------------ title and arrival
W.paused = true;
W.cinematic = { t: 0, update(dt, cam) { this.t += dt; const a = this.t * 0.05; cam.position.set(Math.sin(a) * 50, 26, -40 + Math.cos(a) * 70); cam.lookAt(0, 3, -45); } };
W.place(0, 0.05, 16, NORTH, { cut: true });
W.start();
W.camera.fov = 55; W.camera.updateProjectionMatrix();
document.querySelector(".ow-premise").innerHTML = PREMISE.split("\n\n").map((p) => `<p>${p}</p>`).join("");
const pick = document.querySelector(".ow-pick");
pick.innerHTML = CAST.map((c) => `<button data-hero="${c.id}"><i style="background:#${LOOKS[c.id].top.toString(16).padStart(6, "0")}"></i><b>${c.name}</b><small>${c.sub.split("·")[1].trim()}</small></button>`).join("");
pick.querySelectorAll("[data-hero]").forEach((b) => (b.onclick = () => begin(b.dataset.hero)));
function begin(id) {
  document.querySelector(".ow-intro").classList.add("gone"); W.sound.init(); setupCast(id); W.buildLabels();
  const cam = W.camera, p0 = cam.position.clone(); let t = 0;
  W.cinematic = { update(dt) {
    t += dt; const k = Math.min(1, t / 4.5), e = k * k * (3 - 2 * k);
    cam.position.lerpVectors(p0, new THREE.Vector3(0, 1.7, 18), e); cam.lookAt(0, 3 - e * 1.2, -20);
    if (t > 4.6) { W.cinematic = null; W.paused = false; W.camera.fov = W.mode === "first" ? 72 : 62; W.camera.updateProjectionMatrix(); W.place(0, 0.05, 16, NORTH); W.startBlend(null, null); W.titleCard("Ward 6", "Lantern Row"); setTimeout(() => W.toast(`You're ${CAST.find((c) => c.id === id).name}. Round up the others, then the night gets loud. Press J for the journal.`, 6500), 1500); }
  } };
}
const _build = W.buildLabels.bind(W);
W.buildLabels = function () { this.$labels.querySelectorAll(".ow-lab").forEach((e) => e.remove()); _build(); };
window.OW = W;
