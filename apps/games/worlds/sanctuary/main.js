// OBLIVION'S SANCTUARY: an original Oneshot World for dom 95, built in voxels.
// A grey fishing town full of ghosts who don't know they're dead, and a castle on the crag that keeps them that way.
import { World, THREE } from "../engine/engine.js";
import { humanoid, wisp, flat } from "../engine/figures.js";
import { makeKit } from "../engine/kit.js";
import { voxTerrain, voxSea } from "../engine/voxel.js";
import { PREMISE, AREAS, EVENTS, GHOSTS, POET, LORD, DEMON } from "./story.js";

const PI = Math.PI, NORTH = 0, SOUTH = PI, EAST = -PI / 2, WEST = PI / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const S = { lights: -1, fumed: false, hits: 0, drunk: false, dreamt: false, restored: new Set(), lordDown: false, lute: false, poet: false };

const W = new World({
  title: "Oblivion's Sanctuary", party: [], cutaway: ["roof"], killY: -30, aerialMax: 300, aerialOffset: [-40, 60, 60],
  dmPanel: () => dmPanel(), dmAction: (a) => DM[a] && DM[a](),
});
const DAY = { bg: 0x8e969e, fog: 0x98a0a8 };
W.scene.background = new THREE.Color(DAY.bg); W.fogDensity = 0.011; W.scene.fog = new THREE.FogExp2(DAY.fog, 0.011);
W.hemi.color.set(0xc8d0d8); W.hemi.groundColor.set(0x3a3a34); W.hemi.intensity = 0.75; W.sun.color.set(0xfff0d8); W.sun.intensity = 0.9; W.setShadowSpan(80);

const K = makeKit(W);
const { M, B } = K;
const mat = (c, o = {}) => W.mat({ color: c, rough: 0.92, ...o });
const glow = (c, ei = 1.4) => W.mat({ color: 0x111111, emissive: c, ei, noShadow: true });
const P_ = {
  wall: [mat(0xd8d0c0), mat(0xc0c8c8), mat(0xc8b8a0), mat(0xa8b0b8)], roof: [mat(0x4a5058), mat(0x6a3a2a), mat(0x3a4048)], timber: mat(0x3a2e24),
  stone: W.mat({ map: M.stone.map, color: 0x9a9aa0, s: 4 }), stoneD: W.mat({ map: M.stone.map, color: 0x6a6a72, s: 5 }), cob: W.mat({ map: M.stone.map, color: 0x8a8680, s: 2 }),
  gold: mat(0xd8a02a, { metal: 0.8, rough: 0.3 }), wine: glow(0x8a0a2a, 0.6), cloth: mat(0x6a1a2a), hedge: mat(0x3a3a2a), lamp: glow(0x8ac8ff, 1.8), win: glow(0xffd8a0, 0.6), fire: glow(0xff6a1a, 2), mud: mat(0x4a3a2a),
};

// ------------------------------------------------------------------ the coast: voxel terrain and sea
const nz = (x, z) => Math.sin(x * 0.06 + 0.7) * Math.cos(z * 0.05) * 1.4 + Math.sin(x * 0.021 + z * 0.027) * 2.2;
const MY = 28, RAMP = { x0: -3, x1: 3, zs: -12, ze: -56 };
function H(x, z) {
  let h = 2 + (40 - z) * -0.02 + nz(x, z) * 0.35;           // town slopes gently down toward the sea
  h = h * (1 - sm(40, 60, z)) + (-4 + nz(x, z) * 0.6) * sm(40, 60, z); // seabed
  if (z > 42 && z < 58 && x > -20 && x < 30) h = Math.max(h, 1.2);     // the quay
  const c = sm(-46, -62, z); h = h * (1 - c) + (MY + nz(x * 2, z * 2) * 0.5) * c;
  if (x > RAMP.x0 && x < RAMP.x1 && z < RAMP.zs && z > RAMP.ze - 6) h = 2.6 + clamp((RAMP.zs - z) / (RAMP.zs - RAMP.ze), 0, 1) * (MY - 2.6);
  const lh = Math.hypot(x + 34, z - 64); if (lh < 7) h = Math.max(h, 3 - lh * 0.2);
  h += sm(90, 120, Math.abs(x)) * 30 + sm(-130, -150, z) * 10;
  return h;
}
const T = voxTerrain(W, {
  x0: -128, z0: -150, nx: 256, nz: 260, vs: 1, minTop: -60, height: H,
  color: (x, z, h) => {
    if (h < -0.5) return 0x6a6a5a;
    if (h < 0.8) return 0xa89a78;
    if (z < -44 && z > -64 && h > 5 && !(x > RAMP.x0 && x < RAMP.x1)) return (h * 5) % 3 < 1 ? 0x6a6a70 : 0x7a7a80;
    if (x > RAMP.x0 - 0.5 && x < RAMP.x1 + 0.5 && z < -8) return 0x6a6458;
    if (Math.abs(x) < 26 && z > -6 && z < 42) return (Math.floor(x) + Math.floor(z)) % 2 ? 0x8a8680 : 0x7e7a74;
    if (z < -60) return (Math.floor(x * 3 + z * 5) & 7) === 0 ? 0x5a6a4a : 0x6a7058;
    return (Math.floor(x * 5 + z * 3) & 7) === 0 ? 0x5a6a48 : 0x6a7a54;
  },
});
W.terrain = { h: T.h, deep: -0.8, stepUp: 1.05 };
voxSea(W, { vs: 2, n: 70, level: 0, color: 0x3a4a52, crest: 0x8a9aa0, ground: T.h, amp: 0.4 });
const gy = (x, z) => T.h(x, z) + 0.02;

// ------------------------------------------------------------------ the town
function gable(x, y, z, w, d, rise, m) {
  const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.4, 0); s.lineTo(w / 2 + 0.4, 0); s.lineTo(0, rise); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d + 0.8, bevelEnabled: false }); g.translate(0, 0, -(d + 0.8) / 2);
  B.geo(g, m, { pos: [x, y, z], tag: "roof", vs: 0.5 }); g.dispose();
}
function house(x, z, w, d, h, i, face = 1) {
  const y = Math.min(gy(x - w / 2, z - d / 2), gy(x + w / 2, z + d / 2)) - 0.4;
  B.box(x - w / 2, y - 2, z - d / 2, x + w / 2, y + h, z + d / 2, P_.wall[i % 4]);
  gable(x, y + h, z, w, d, w * 0.55, P_.roof[i % 3]);
  const fz = z + (face * d) / 2;
  B.box(x - 0.7, y, fz - 0.06, x + 0.7, y + 2.2, fz + 0.06, P_.timber, { solid: false, vs: 0.1 });
  for (const wx of [-w / 2 + 1.2, w / 2 - 1.2]) B.box(x + wx - 0.4, y + 1.2, fz - 0.06, x + wx + 0.4, y + 2.2, fz + 0.06, (i + wx) % 3 > 1 ? P_.win : M.black, { solid: false, vs: 0.1 });
  if (h > 5) for (const wx of [-w / 2 + 1.2, 0, w / 2 - 1.2]) B.box(x + wx - 0.4, y + h - 2.2, fz - 0.06, x + wx + 0.4, y + h - 1.2, fz + 0.06, M.black, { solid: false, vs: 0.1 });
  return y;
}
let hi = 0;
for (const [x, z, w, d, h, f] of [[-20, 20, 8, 7, 6, -1], [-30, 26, 7, 6, 5, -1], [-38, 16, 6, 8, 5, 1], [16, 26, 7, 6, 5, -1], [-12, 34, 7, 6, 4.5, 1], [6, 36, 6, 6, 4.5, 1], [-26, 38, 7, 6, 4, 1],
  [-40, 2, 7, 7, 5, 1], [-30, -6, 8, 6, 6, 1], [40, 26, 7, 7, 5, -1], [44, 12, 6, 8, 5, 1], [-50, 26, 6, 6, 4, 1], [52, 30, 6, 6, 4, -1], [-14, -4, 6, 6, 5, 1], [14, -6, 7, 6, 5.5, 1]]) house(x, z, w, d, h, hi++, f);
// chapel with bell tower
{ const x = -18, z = 6, y = gy(x, z) - 0.4; B.box(x - 4, y - 2, z - 7, x + 4, y + 7, z + 3, P_.stone); gable(x, y + 7, z - 2, 8, 10, 5, P_.roof[0]); B.box(x - 2, y - 2, z + 3, x + 2, y + 15, z + 7, P_.stone); B.geo(new THREE.ConeGeometry(3, 5, 4), P_.roof[0], { pos: [x, y + 17.5, z + 5], rot: [0, PI / 4, 0], vs: 0.5 }); B.box(x - 1, y + 11, z + 6.95, x + 1, y + 13, z + 7.05, M.black, { solid: false, vs: 0.1 }); }
// infirmary and inn
const infY = house(22, 12, 12, 7, 5, 1, -1); const innY = house(34, 0, 9, 8, 6.5, 2, -1);
K.sign(K.label("THE DROWSY GULL", { w: 512, h: 96, bg: "#2a2420", fg: "#e8d8b8", font: "bold 54px Georgia, serif" }), 34, innY + 4.4, 4.08, 3.4, 0.64, "+z", 0.25);
// square: fountain, benches, lamp posts
const sqY = gy(0, 14);
B.cyl(0, sqY - 0.3, 14, 3.2, 1.0, P_.stone, { seg: 16, vs: 0.25 }); B.cyl(0, sqY + 0.7, 14, 2.8, 0.1, P_.stoneD, { seg: 16, vs: 0.25 }); B.cyl(0, sqY, 14, 0.5, 2.6, P_.stone, { seg: 10, vs: 0.25 }); B.cyl(0, sqY + 2.6, 14, 1.2, 0.3, P_.stone, { seg: 12, vs: 0.25 });
for (const [x, z] of [[-8, 8], [8, 8], [-8, 22], [8, 22], [0, 30], [14, 40], [-14, 40], [2, -8]]) { const y = gy(x, z); B.box(x - 0.1, y, z - 0.1, x + 0.1, y + 3.2, z + 0.1, M.dark, { solid: false, vs: 0.1 }); B.box(x - 0.22, y + 3.2, z - 0.22, x + 0.22, y + 3.7, z + 0.22, P_.lamp, { solid: false, vs: 0.1 }); W.light(x, y + 3.3, z, 0x8ac8ff, 10, 8); }
// the harbor: quay edge, pier, boats, the Gannet's mast, the lighthouse
B.box(-20, -2, 56, 30, 1.25, 58, P_.stoneD);
for (let z = 58; z < 84; z += 2) B.box(8, 0.8, z, 12, 1.1, z + 1.8, P_.timber, { vs: 0.25 });
for (let z = 60; z < 84; z += 4) for (const x of [8, 11.6]) B.box(x, -3, z, x + 0.4, 1.4, z + 0.4, P_.timber, { solid: false, vs: 0.1 });
W.addCollider(7.8, -2, 58, 12.2, 1.1, 84);
for (const [x, z, r] of [[-8, 64, 0.3], [24, 66, -0.4], [-14, 72, 0.8]]) { const g = new THREE.BoxGeometry(2.4, 1.2, 6); B.geo(g, P_.timber, { pos: [x, 0.2, z], rot: [0.15, r, 0.25], vs: 0.25 }); g.dispose(); }
B.box(20, -2, 76, 20.4, 7, 76.4, P_.timber, { solid: false, vs: 0.1 }); B.box(18, 5, 76.1, 22.4, 5.2, 76.3, P_.timber, { solid: false, vs: 0.1 });
{ const x = -34, z = 64, y = gy(x, z); B.cyl(x, y - 1, z, 2.2, 14, P_.wall[0], { r2: 1.6, seg: 12, vs: 0.25 }); B.cyl(x, y + 13, z, 1.9, 2.4, M.dark, { seg: 10, vs: 0.25 }); B.cyl(x, y + 13.4, z, 1.2, 1.6, P_.lamp, { seg: 10, vs: 0.25 }); W.light(x, y + 14, z, 0x8ac8ff, 60, 40, (t) => 0.6 + 0.4 * Math.max(0, Math.sin(t * 0.8))); }

// ------------------------------------------------------------------ the castle road and the Sanctuary
for (let z = RAMP.zs; z > RAMP.ze; z -= 4) { const y = gy(RAMP.x0 - 1, z); for (const x of [RAMP.x0 - 1.2, RAMP.x1 + 0.4]) B.box(x, gy(x, z) - 0.3, z - 1.2, x + 0.8, gy(x, z) + 1, z + 1.2, P_.hedge, { vs: 0.25 }); if ((z | 0) % 8 === 0) { const sx = RAMP.x1 + 2; B.box(sx - 0.4, gy(sx, z), z - 0.4, sx + 0.4, gy(sx, z) + 0.6, z + 0.4, P_.stone, { vs: 0.1 }); B.box(sx - 0.25, gy(sx, z) + 0.6, z - 0.2, sx + 0.25, gy(sx, z) + 2.2, z + 0.2, P_.stone, { vs: 0.1 }); B.box(sx - 0.2, gy(sx, z) + 2.2, z - 0.2, sx + 0.2, gy(sx, z) + 2.6, z + 0.2, P_.stone, { vs: 0.1 }); } }
// outer wall with a broken gap and a gatehouse
const wallR = (x0, z0, x1, z1, h = 8) => B.box(x0, MY - 1, z0, x1, MY + h, z1, P_.stoneD);
wallR(-36, -66, -5, -64); wallR(5, -66, 36, -64); wallR(-36, -126, 36, -124); wallR(-36, -124, -34, -66); wallR(34, -124, 36, -66, 5);
wallR(-7, -67, -4, -62, 11); wallR(4, -67, 7, -62, 11); B.box(-4, MY + 6, -67, 4, MY + 11, -62, P_.stoneD);
for (let x = -35; x < 35; x += 2) B.box(x, MY + 8, -66, x + 1, MY + 9, -64, P_.stoneD, { solid: false, vs: 0.5 });
// the keep: dining hall (west), Lord's hall (east), rafters above the dining hall
const KX0 = -18, KX1 = 18, KZ0 = -110, KZ1 = -88, KH = 16;
K.room(KX0, MY, KZ0, KX1, MY + KH, KZ1, { floor: P_.stone, wall: P_.stoneD, ceil: P_.stoneD, open: { s: [[-10, -6, 4], [6, 10, 4]] } });
K.wallRun("z", -0.4, 0.4, KZ0 + 0.4, KZ1 - 0.4, MY, MY + KH, P_.stoneD);
for (const x of [KX0 - 2, KX1 - 2]) { B.box(x, MY - 1, KZ0 - 2, x + 4, MY + KH + 6, KZ0 + 2, P_.stoneD); B.geo(new THREE.ConeGeometry(3.2, 5, 4), P_.roof[0], { pos: [x + 2, MY + KH + 8.5, KZ0], rot: [0, PI / 4, 0], tag: "roof", vs: 0.5 }); }
for (let i = 0; i < 6; i++) { const x = KX0 + 3 + i * 6; if (Math.abs(x) < 2) continue; B.box(x, MY + 6, KZ1 - 0.05, x + 1.2, MY + 11, KZ1 + 0.05, glow(0xffe8b0, 0.4), { solid: false, vs: 0.1 }); }
const hallDoor = K.door(-10, MY, KZ1 - 0.35, -6, MY + 4, KZ1 - 0.05, P_.timber, [1, 0, 0], { dist: 3.9 }); hallDoor.target = 1;
// dining hall
B.box(-14, MY, -102, -4, MY + 1, -96, P_.timber); B.box(-14.2, MY + 1, -102.2, -3.8, MY + 1.06, -95.8, P_.cloth, { solid: false, vs: 0.1 });
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) B.box(-13 + i * 1.8, MY, -99 + s * 3.6 - 0.4, -12.2 + i * 1.8, MY + 1.6, -99 + s * 3.6 + 0.4, P_.timber, { vs: 0.25 });
const chalices = [];
for (let i = 0; i < 8; i++) {
  const c = W.vox.compose([{ box: [-0.14, 0, -0.14, 0.14, 0.06, 0.14], mat: P_.gold }, { box: [-0.04, 0.06, -0.04, 0.04, 0.26, 0.04], mat: P_.gold }, { box: [-0.16, 0.26, -0.16, 0.16, 0.5, 0.16], mat: P_.gold }, { box: [-0.12, 0.44, -0.12, 0.12, 0.5, 0.12], mat: P_.wine }], { vs: 0.04 });
  const home = new THREE.Vector3(-13 + (i % 4) * 2.8, MY + 1.06, -99 + (i < 4 ? -1.6 : 1.6)); c.position.copy(home); W.scene.add(c); chalices.push({ c, home, ph: i * 0.8 });
}
for (const [x, z] of [[-9, -104], [-9, -94]]) K.lamp(x, MY + 7, z, 0xffc880, 50, 16);
// stairs to the rafters and the rafter platform
for (let i = 0; i < 22; i++) B.box(-2 - (i + 1) * 0.5, MY, KZ0 + 0.4, -2 - i * 0.5, MY + (i + 1) * 0.5, KZ0 + 2, P_.timber, { vs: 0.25 });
const RY = MY + 11;
B.box(-17.6, RY - 0.3, KZ0 + 0.4, -12.8, RY, -100, P_.timber, { vs: 0.25 });
for (let z = KZ0 + 2; z < KZ1; z += 3) B.box(KX0 + 0.4, RY - 0.4, z, -0.4, RY, z + 0.5, P_.timber, { solid: false, vs: 0.25 });
const chest = W.vox.compose([{ box: [-0.6, 0, -0.4, 0.6, 0.6, 0.4], mat: P_.timber }, { box: [-0.62, 0.6, -0.42, 0.62, 0.8, 0.42], mat: M.rust }, { box: [-0.1, 0.4, 0.4, 0.1, 0.6, 0.46], mat: P_.gold }], { vs: 0.1 });
chest.position.set(-15.5, RY, -103); W.scene.add(chest); W.light(-15.5, RY + 1.2, -103, 0x8a6a4a, 8, 6);
// the Lord's hall
B.box(10, MY, -108, 16, MY + 1.2, -102, P_.stone); B.box(12, MY + 1.2, -107.6, 14, MY + 2.4, -105.6, P_.stoneD, { vs: 0.25 }); B.box(12, MY + 2.4, -107.8, 14, MY + 6, -107.4, P_.stoneD, { vs: 0.25 });
for (let i = 0; i < 4; i++) for (const x of [3.2, 16]) B.box(x - 0.6, MY, -104 + i * 4 - 0.6, x + 0.6, MY + KH, -104 + i * 4 + 0.6, P_.stone, { vs: 0.25 });
W.light(13, MY + 6, -104, 0xbfe8ff, 50, 22, (t) => 0.7 + 0.3 * Math.sin(t * 0.6));
// the cliff edge (where Death's Door walks you)
const EDGE = new THREE.Vector3(24, MY, -62);

// ------------------------------------------------------------------ the nightmare battlefield, off the map
const DX = 220, DZ = 0, DYB = 0;
B.box(DX - 50, DYB - 3, DZ - 40, DX + 50, DYB, DZ + 40, P_.mud, { vs: 1 });
for (let i = 0; i < 14; i++) { const x = DX - 40 + ((i * 37) % 80), z = DZ - 30 + ((i * 23) % 60); B.box(x - 1.5, DYB, z - 0.3, x + 1.5, DYB + 1, z + 0.3, M.wood, { vs: 0.25 }); B.box(x - 0.15, DYB, z - 0.15, x + 0.15, DYB + 2.4, z + 0.15, M.wood, { vs: 0.1 }); }
for (let i = 0; i < 10; i++) { const x = DX - 45 + i * 10; B.box(x - 1, DYB, DZ - 38, x + 1, DYB + 1.2, DZ - 36, M.rust, { vs: 0.25 }); }
const armies = [];
for (const [side, col, bx] of [[1, 0x2a4a8a, -24], [-1, 0x8a1a1a, 24]]) {
  for (let i = 0; i < 14; i++) {
    const f = humanoid({ skin: 0xd8b090, helmet: 0x5a5a5a, top: col, coat: col, pants: 0x2a2a2a, accent: 0x888888, prop: i % 3 ? "rifle" : "claws" });
    const z = DZ - 18 + (i % 7) * 6, x = DX + bx + Math.floor(i / 7) * 4 * -side;
    W.actor(f, x, DYB, z, side > 0 ? EAST : WEST); armies.push({ f, side, x0: x, z });
  }
  const flag = W.vox.compose([{ box: [-0.1, 0, -0.1, 0.1, 7, 0.1], mat: M.dark }, { box: [0.1, 4.6, -0.05, 2.8, 6.6, 0.05], mat: mat(col) }], { vs: 0.1 }); flag.position.set(DX + bx * 1.4, DYB, DZ); W.scene.add(flag);
}
const smoke = K.emitter({ at: [DX, DYB + 1, DZ], box: [60, 1, 50], count: 70, life: 5, vel: [0.6, 1.2, 0], spread: 0.6, size: 6, color: 0x3a3030, opacity: 0.35, grow: 2, soft: true });

// ------------------------------------------------------------------ zones
const Z = (id, b, spawn, label, o = {}) => W.zoneAdd({ id, b, spawn, label, name: AREAS[id].name, read: AREAS[id].read, dm: AREAS[id].dm, kicker: "Hollowmere", hum: 0.3, ...o });
Z("dream", [DX - 60, -20, DZ - 50, DX + 60, 40, DZ + 50], [DX, DYB, DZ + 20, NORTH], [DX, 12, DZ], { hiddenInList: true, onEnter: () => atmos("dream") });
Z("rafters", [KX0, RY - 0.5, KZ0, 0, MY + KH, KZ1], [-14, RY, -102, EAST], [-9, RY + 3, -99], { indoor: true });
Z("hall", [KX0, MY - 1, KZ0, 0, RY - 0.5, KZ1], [-8, MY, -92, NORTH], [-9, MY + 9, -99], { indoor: true, onEnter: () => { atmos("day"); angel(); } });
Z("throne", [0, MY - 1, KZ0, KX1, MY + KH, KZ1], [8, MY, -92, NORTH], [9, MY + 9, -99], { indoor: true, onEnter: () => atmos("day") });
Z("bailey", [-40, MY - 6, -130, 40, 80, -62], [0, MY, -70, NORTH], [0, MY + 18, -80], { onEnter: () => atmos("day") });
Z("road", [-12, -10, -62, 12, 60, -12], [0, gy(0, -14), -14, NORTH], [8, 20, -36], { onEnter: () => { atmos("day"); if (S.lights < 0) startLights(); } });
Z("harbor", [-60, -10, 44, 60, 40, 100], [10, gy(10, 50), 50, SOUTH], [10, 8, 64], { onEnter: () => atmos("day") });
Z("infirmary", [14, -10, -8, 60, 40, 20], [24, gy(24, 18), 18, NORTH], [28, 9, 8], { onEnter: () => atmos("day") });
Z("lanes", [-70, -10, -10, -12, 40, 44], [-14, gy(-14, 26), 26, WEST], [-34, 9, 20], { onEnter: () => atmos("day") });
Z("square", [-130, -10, -150, 130, 80, 130], [0, gy(0, 26), 26, NORTH], [0, 9, 14], { onEnter: () => atmos("day") });

// ------------------------------------------------------------------ ghosts: neutral citizens doing their living tasks
const ghostMat = new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false });
function ghostify(fig, m = ghostMat) { fig.root.traverse((o) => { if (o.isMesh) { o.material = m; o.castShadow = false; } }); return fig; }
const ghostLook = (o) => ({ skin: 0xffffff, pants: 0xffffff, accent: 0xffffff, ...o });
function wander(f, pts, speed = 0.6) { let i = 0, k = 0; const v = new THREE.Vector3(); W.every((dt) => { if (!f.root.visible) return; const a = pts[i], b = pts[(i + 1) % pts.length]; k += (dt * speed) / Math.max(0.1, a.distanceTo(b)); if (k >= 1) { k = 0; i = (i + 1) % pts.length; } v.lerpVectors(a, b, k); f.root.position.set(v.x, gy(v.x, v.z), v.z); f.root.rotation.y = Math.atan2(-(b.x - a.x), -(b.z - a.z)); }); }
const V = (x, z) => new THREE.Vector3(x, 0, z);
const extras = [];
for (const [o, pts, sp] of [
  [{ style: "long", top: 0xffffff, robe: 0xffffff }, [V(-6, 10), V(-6, 18), V(-2, 20)], 0.5], [{ style: "cap", top: 0xffffff }, [V(10, 40), V(-8, 40)], 0.7],
  [{ style: "pony", top: 0xffffff, prop: "satchel" }, [V(-24, 30), V(-24, 12), V(-12, 12)], 0.6], [{ style: "bald", top: 0xffffff, build: "round" }, [V(4, 2), V(10, 2)], 0.3],
  [{ style: "beanie", top: 0xffffff, prop: "pack" }, [V(-4, 48), V(20, 50)], 0.5], [{ style: "swept", top: 0xffffff }, [V(-36, 8), V(-36, 30)], 0.6],
]) { const f = ghostify(humanoid(ghostLook(o))); W.actor(f, pts[0].x, gy(pts[0].x, pts[0].z), pts[0].z); wander(f, pts, sp); extras.push(f); }
const G = {};
function ghostNPC(id, spec, x, z, yaw, zone, pts) {
  const g = GHOSTS[id], f = ghostify(humanoid(ghostLook(spec))); W.actor(f, x, gy(x, z), z, yaw); if (pts) wander(f, pts, 0.45);
  const it = W.interact({ kind: "npc", zone, label: g.name, pos: f.root.position, prompt: () => (S.restored.has(id) ? null : `Speak with ${g.name}`),
    use: () => W.card({ kicker: "A ghost of Hollowmere", title: g.name, sub: g.task, read: g.read, body: [`<b>Missing soul piece:</b> ${g.piece}`, `<b>Ritual:</b> ${g.ritual}`], dm: "Neutral. Doesn't know they're dead. Restoring the piece lets them rest.",
      actions: [{ label: "Perform the ritual", roll: { mod: 0, dc: +(/(\d+)\)/.exec(g.ritual) || [0, 14])[1] }, onResult: (ok) => ok && setTimeout(() => restore(id), 900) }] }) });
  G[id] = { f, it }; return f;
}
ghostNPC("fear", { style: "cap", top: 0xffffff, prop: "tools" }, -30, 20, 0, "lanes", [V(-30, 30), V(-30, 10), V(-44, 10), V(-44, 30)]);
ghostNPC("denial", { style: "long", top: 0xffffff, robe: 0xffffff }, 10, 82, SOUTH, "harbor");
ghostNPC("sickness", { style: "pony", top: 0xffffff }, 22, 10.6, NORTH, "infirmary");
function release(f) {
  const p = f.root.position.clone(); f.root.visible = false;
  const e = K.emitter({ at: [p.x, p.y + 1, p.z], box: [0.8, 1.6, 0.8], count: 30, life: 2, vel: [0, 2, 0], spread: 0.6, size: 1.4, color: 0xbfe8ff, opacity: 0.9, additive: true });
  setTimeout(() => (e.on = false), 1800); W.sound.blip(1320, 0.3);
}
function restore(id) {
  if (S.restored.has(id)) return; S.restored.add(id); release(G[id].f); W.toast(`${GHOSTS[id].name} remembers, and rests. (${S.restored.size}/3)`, 4000);
  if (S.restored.size === 3 && !S.lordDown) setTimeout(() => { W.toast("Up in the Sanctuary, the Lord of Clarity lowers his empty hands.", 5000); lordFades(); }, 2500);
}

// ------------------------------------------------------------------ the Lord of Clarity
const lordMat = new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
const lord = ghostify(humanoid(ghostLook({ style: "long", robe: 0xffffff, top: 0xffffff, pauldrons: 0xffffff, build: "big" })), lordMat);
lord.root.scale.setScalar(1.7); W.actor(lord, 13, MY + 2.4, -106.6, SOUTH);
const crown = W.vox.compose([{ box: [-0.5, 0, -0.5, 0.5, 0.2, 0.5], mat: glow(0xd8f0ff, 2) }, ...[-0.4, 0, 0.4].map((x) => ({ box: [x - 0.08, 0.2, -0.5, x + 0.08, 0.5, -0.42], mat: glow(0xd8f0ff, 2) }))], { vs: 0.05 });
crown.position.set(13, MY + 2.4 + 3.6, -106.6); W.scene.add(crown);
const shards = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), new THREE.MeshBasicMaterial({ color: [0xff9a9a, 0x9ac8ff, 0xd8ff9a][i] })); W.scene.add(m); return m; });
W.every((dt, t) => { shards.forEach((s, i) => { if (!s.visible) return; const a = t * 0.8 + (i * PI * 2) / 3; s.position.set(13 + Math.cos(a) * 1.4, MY + 4.6 + Math.sin(t * 2 + i) * 0.2, -105.6 + Math.sin(a) * 0.6); s.rotation.y += dt * 2; }); lord.root.position.y = MY + 2.4 + Math.sin(t * 0.9) * 0.08; });
const ids = ["fear", "denial", "sickness"];
W.every(() => ids.forEach((id, i) => (shards[i].visible = !S.restored.has(id) && lord.root.visible)));
function lordFades() { if (S.lordDown) return; S.lordDown = true; release(lord); crown.visible = false; ids.forEach((id) => { if (!S.restored.has(id)) { S.restored.add(id); release(G[id].f); } }); lordIt.done = true; }
const lordIt = W.interact({ kind: "boss", zone: "throne", label: LORD.name, pos: new THREE.Vector3(13, MY, -104), r: 5, prompt: () => (S.lordDown ? null : "Approach the Lord of Clarity"),
  use: () => W.card({ kicker: "Boss", title: LORD.name, sub: LORD.sub, read: LORD.read, stats: LORD.stats, abilities: LORD.abilities, dm: `Soul pieces restored: ${S.restored.size}/3. ${EVENTS.lord.body[2]}`,
    actions: [{ label: "Clarity (WIS save)", roll: { mod: 0, dc: 16 } }, { label: "The Lord falls", primary: true, fn: () => { lordFades(); W.vox.blast(13, MY + 4, -107.6, 2.4, { clumps: 3, power: 6, up: 4, debris: 0.4 }); W.shake = 1; W.sound.boom(0.6); W.toast("He breaks apart into light. All over Hollowmere, the ghosts look up.", 5000); } }] }) });

// ------------------------------------------------------------------ the Poet's Heart
const bard = humanoid({ skin: 0xd8b090, hair: 0x6a5a4a, style: "long", top: 0x6a5a3a, coat: 0x4a3a2a, pants: 0x3a3a2a, accent: 0x8a6a3a, scarf: 0x8a2a2a, beard: 0x6a5a4a });
W.actor(bard, 2.6, sqY + 0.7, 16, WEST + 0.4);
const lute = W.vox.compose([{ box: [-0.25, 0, -0.08, 0.25, 0.5, 0.08], mat: P_.timber }, { box: [-0.05, 0.5, -0.04, 0.05, 1.1, 0.04], mat: P_.timber }], { vs: 0.05 }); lute.position.set(0.1, 0.8, -0.3); lute.rotation.z = 0.8; bard.root.add(lute);
W.every((dt, t) => { lute.rotation.x = Math.sin(t * 6) * 0.05; });
W.interact({ kind: "npc", zone: "square", label: "The ragged bard", pos: bard.root.position, prompt: () => (S.poet ? null : "Listen to the bard"),
  use: () => W.card({ kicker: EVENTS.poet.title, title: "The ragged bard", read: POET.verse.join("\n") + "\n\n\"Tell me, friend. Who's my heart singing about?\"", body: EVENTS.poet.body,
    actions: POET.choices.map(([label, ok]) => ({ label, fn: () => { S.poet = true; setTimeout(() => W.card({ kicker: EVENTS.poet.title, title: ok ? "He gives you the lute" : "He takes it badly", read: ok ? POET.right : POET.wrong }), 200); if (ok) { S.lute = true; bard.root.remove(lute); } else W.sound.zap(); } })) }) });

// ------------------------------------------------------------------ Calling Lights: beams that gather, then burn
const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const poolMat = new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
const BEAMS = [[0, 14], [0, -30], [-12, 26], [16, 34], [0, -80], [-20, -90], [10, 48], [-30, 2]].map(([x, z]) => {
  const y = gy(x, z), m = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 90, 20, 1, true), beamMat); m.position.set(x, y + 45, z); W.scene.add(m);
  const p = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), poolMat); p.rotation.x = -PI / 2; p.position.set(x, y + 0.08, z); W.scene.add(p);
  return { x, z, y, a: W.light(x, y + 3, z, 0xfff0c8, 0, 10) };
});
function startLights() { S.lights = 0; W.toast("The clouds pull apart in strange places. Shafts of sunlight come down, and everything else gets darker.", 6000); }
let whisperDone = false;
W.every((dt) => {
  if (S.lights < 0 || W.zone?.id === "dream") return;
  S.lights = Math.min(300, S.lights + dt); const k = S.lights / 300;
  beamMat.opacity = 0.05 + k * 0.3; poolMat.opacity = k * 0.6; BEAMS.forEach((b) => { b.a.intensity = 10 + k * 70; b.a.distance = 10 + k * 6; });
  const left = Math.ceil(300 - S.lights); W.setTimer(left > 0 ? `Calling Lights ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "The light burns");
  if (k >= 1 && !whisperDone) { whisperDone = true; W.card({ kicker: "Calling Lights", title: "The dark whispers", body: EVENTS.lights.body, actions: [{ label: "CHA save", roll: { mod: 0, dc: 18 }, onResult: (ok) => setTimeout(() => (ok ? apparition() : W.toast("You take three steps toward the shadow before you catch yourself.")), 900) }] }); }
  if (k >= 1) { const p = W.P.pos; if (BEAMS.some((b) => Math.hypot(p.x - b.x, p.z - b.z) < 4) && Math.random() < dt * 0.5) { W.toast("The light is scorching here. Get out of the beam!"); W.shake = Math.max(W.shake, 0.2); } }
});
function apparition() { const p = W.P.pos, f = wisp(0xffe8c8); W.actor(f, p.x + 4, p.y + 1, p.z - 4, 0); W.toast("Something you love steps out of the dark. It smiles. It's hostile."); W.interact({ kind: "enemy", zone: W.zone.id, label: "Your comfort", pos: f.root.position, prompt: () => "Face it", use: () => W.card({ kicker: "Apparition", title: "Your comfort", read: "Only you can see it. It looks exactly like the thing you'd call out for in the dark. It wants you to stay.", actions: [{ label: "Banish it", primary: true, fn: () => { f.root.visible = false; } }] }) }); W.buildLabels(); }

// ------------------------------------------------------------------ the Drunken Angel
let angelOn = false;
function angel() {
  if (angelOn || S.drunk) return; angelOn = true; hallDoor.target = 0; hallDoor.locked = true; W.sound.clank();
  W.toast("The doors slam shut behind you. Every chalice on the table rises into the air.", 5000);
  setTimeout(() => W.card({ kicker: "The Dining Hall", title: EVENTS.angel.title, body: EVENTS.angel.body, actions: [{ label: "Keep your mouth shut (CON save)", roll: { mod: 0, dc: 14 }, onResult: (ok) => setTimeout(() => endAngel(ok), 900) }] }), 2200);
}
function endAngel(ok) {
  angelOn = false; hallDoor.locked = false; hallDoor.target = 1;
  if (!ok) { S.drunk = true; wings(); W.toast("Wine floods your mouth. Everything is golden. You have wings, apparently.", 5000); } else W.toast("You turn your head away. The chalices sink back to the table, sulking.");
}
let wingObj = null, goldLight = null;
function wings() {
  wingObj = W.vox.compose([{ box: [-1.8, 0, 0, -0.15, 0.9, 0.08], mat: glow(0xffd860, 1.6) }, { box: [0.15, 0, 0, 1.8, 0.9, 0.08], mat: glow(0xffd860, 1.6) }, { box: [-1.4, -0.5, 0, -0.15, 0, 0.08], mat: glow(0xffd860, 1.2) }, { box: [0.15, -0.5, 0, 1.4, 0, 0.08], mat: glow(0xffd860, 1.2) }], { vs: 0.1 });
  wingObj.position.set(0, 1.1, 0.25); W.player.root.add(wingObj); goldLight = W.light(0, 0, 0, 0xffd860, 18, 6);
}
W.every((dt, t) => {
  const p = W.P.pos;
  chalices.forEach((c) => {
    if (angelOn) { const a = t * 1.4 + c.ph; const tgt = new THREE.Vector3(p.x + Math.cos(a) * 1.4, p.y + 1.6 + Math.sin(t * 3 + c.ph) * 0.2, p.z + Math.sin(a) * 1.4); c.c.position.lerp(tgt, 1 - Math.exp(-dt * 2)); c.c.rotation.z = Math.sin(t * 2 + c.ph) * 0.8; }
    else { c.c.position.lerp(c.home, 1 - Math.exp(-dt * 3)); c.c.rotation.z *= 0.9; }
  });
  if (goldLight) goldLight.p.set(p.x, p.y + 1.6, p.z);
  if (wingObj) { wingObj.rotation.x = Math.sin(t * 6) * 0.15; }
});

// ------------------------------------------------------------------ Death's Door: the rafters chest
const demons = [];
function brimstone(on) {
  S.fumed = on; atmos(on ? "fire" : "day");
  if (on) {
    S.hits = 0;
    for (let i = 0; i < 3; i++) {
      const f = humanoid({ skin: 0x3a0a0a, hair: 0x111111, style: "bald", top: 0x2a0606, pants: 0x1a0404, accent: 0xff4a1a, handGlow: 0xff4a1a, prop: "hands", mark: 0xff6a1a, build: "big" });
      const a = (i / 3) * PI * 2, p = W.P.pos; W.actor(f, p.x + Math.cos(a) * 4, p.y, p.z + Math.sin(a) * 4, a + PI / 2);
      const it = W.interact({ kind: "enemy", zone: W.zone.id, label: DEMON.name, pos: f.root.position, prompt: () => (it.done ? null : "A demon lunges at you"),
        use: () => W.card({ kicker: "Death's Door", title: DEMON.name, sub: DEMON.sub, read: DEMON.read, stats: DEMON.stats, abilities: DEMON.abilities,
          actions: [{ label: "Resist the hit (CHA save)", roll: { mod: 0, dc: 10 }, onResult: (ok) => setTimeout(() => { if (!ok) { S.hits++; W.shake = 0.6; W.toast(`It hits you. (${S.hits}/3)`); if (S.hits >= 3) edge(); } else W.toast("You shrug it off."); }, 900) },
            { label: "Banish it", fn: () => { it.done = true; W.vox.shatterObject(f.root, { power: 4, up: 4, clumps: 2 }); } }] }) });
      demons.push({ f, it });
    }
    W.buildLabels();
  } else demons.splice(0).forEach((d) => { d.f.root.visible = false; d.it.hidden = true; });
}
function edge() { W.fade(() => { W.place(EDGE.x, MY, EDGE.z, SOUTH); brimstone(false); W.card({ kicker: "Death's Door", title: "The edge", read: "You're standing on the castle wall with your toes over the edge, and you don't remember walking here. The fire's gone. The drop isn't.", dm: "They jump unless someone stops them this round." }); }); }
W.every((dt, t) => demons.forEach((d, i) => { if (d.it.done) return; const p = W.P.pos, a = t * 0.6 + (i * PI * 2) / 3; d.f.root.position.set(p.x + Math.cos(a) * 3.2, p.y, p.z + Math.sin(a) * 3.2); d.f.root.rotation.y = -a; }));
const chestIt = W.interact({ kind: "item", zone: "rafters", label: "The chest", pos: chest.position, prompt: () => (chestIt.done ? null : "Open the chest"),
  use: () => W.card({ kicker: "The Rafters", title: EVENTS.door.title, read: "The lid's already loose. Something hisses inside when you touch it.", body: EVENTS.door.body,
    actions: [{ label: "Dodge the fume (DEX save)", roll: { mod: 0, dc: 19 }, onResult: (ok) => { chestIt.done = true; setTimeout(() => { if (ok) W.toast("You throw yourself back as green smoke pours out. Close one."); else { W.toast("You breathe it in. The rafters catch fire. Everything catches fire.", 5000); brimstone(true); } }, 900); } }] }) });
const fume = K.emitter({ at: [chest.position.x, chest.position.y + 0.8, chest.position.z], box: [0.6, 0.2, 0.6], count: 16, life: 3, vel: [0, 0.5, 0], spread: 0.4, size: 0.8, color: 0x6aff6a, opacity: 0.22, grow: 1.2, soft: true });

// ------------------------------------------------------------------ The Kill: the first sleep
let dreamT = 0;
W.interact({ kind: "door", zone: "infirmary", label: "The Drowsy Gull", pos: new THREE.Vector3(34, innY, 5.4), prompt: () => (W.zone?.id === "dream" ? null : "Take a room and sleep"),
  use: () => W.card({ kicker: "The Drowsy Gull", title: "A room for the night", read: "Clean sheets, a cold fire, a window onto the harbor. The innkeeper never looks up.", actions: [{ label: "Sleep", primary: true, fn: () => sleep() }] }) });
function sleep() {
  if (S.dreamt) { W.flash("#000", 1200); W.toast("You sleep. No dreams this time."); return; }
  S.dreamt = true; W.fade(() => { W.place(DX, DYB, DZ + 24, NORTH); dreamT = 0; armies.forEach((a) => (a.f.root.position.x = a.x0)); setTimeout(() => W.card({ kicker: "The first sleep", title: EVENTS.kill.title, body: EVENTS.kill.body, actions: [{ label: "Fight (you don't know who)", roll: { mod: 0, dc: null } }, { label: "Wake up", fn: wake }] }), 1500); }, 900);
}
function wake() { if (S.fumed) brimstone(false); W.fade(() => { W.place(34, innY, 6, SOUTH); W.toast("You wake up in the Drowsy Gull, soaked in sweat. Somebody in your party won't look you in the eye."); }, 900); }
W.every((dt) => {
  if (W.zone?.id !== "dream") return;
  dreamT += dt;
  armies.forEach((a) => { const x = a.x0 + a.side * Math.min(dreamT * 1.6, 18); a.f.root.position.x = x; });
  if (Math.random() < dt * 0.8) { const x = DX - 30 + Math.random() * 60, z = DZ - 25 + Math.random() * 50; W.vox.blast(x, DYB - 0.5, z, 2 + Math.random() * 1.5, { clumps: 2, power: 7, up: 9, debris: 0.5, max: 160 }); W.sound.boom(0.4); W.shake = Math.max(W.shake, 0.4); }
});
W.interact({ kind: "door", zone: "dream", label: "Wake up", pos: new THREE.Vector3(DX, DYB, DZ + 28), prompt: () => "Force yourself awake", use: wake });

// ------------------------------------------------------------------ atmosphere
let mood = "day";
function atmos(m) { mood = m; }
const cBg = new THREE.Color(), cFog = new THREE.Color();
W.every((dt) => {
  const k = S.lights < 0 ? 0 : S.lights / 300;
  let bg = DAY.bg, fog = DAY.fog, dens = 0.011, hemi = 0.75 - k * 0.5, sun = 0.9 - k * 0.6;
  if (mood === "dream") { bg = 0x4a1a10; fog = 0x5a2418; dens = 0.008; hemi = 0.5; sun = 0.6; }
  if (mood === "fire" || S.fumed) { bg = 0x3a0804; fog = 0x5a1004; dens = 0.03; hemi = 0.4; sun = 0.2; }
  if (S.lights >= 0 && mood === "day") { cBg.set(DAY.bg).lerp(new THREE.Color(0x2a2e34), k * 0.8); bg = cBg.getHex(); cFog.set(DAY.fog).lerp(new THREE.Color(0x30343a), k * 0.8); fog = cFog.getHex(); }
  const e = 1 - Math.exp(-dt * 2);
  W.scene.background.lerp(cBg.set(bg), e); W.scene.fog.color.lerp(cFog.set(fog), e);
  W.fogDensity += (dens - W.fogDensity) * e; W.scene.fog.density = W.fogDensity * (W.mode === "aerial" ? 0.4 : 1);
  W.hemi.intensity += (Math.max(W.mode === "aerial" ? 0.6 : 0, hemi) - W.hemi.intensity) * e; W.sun.intensity += (sun - W.sun.intensity) * e;
  W.sun.color.set(mood === "dream" || S.fumed ? 0xff7a3a : 0xfff0d8);
});
const embers = K.emitter({ at: [0, 0, 0], box: [26, 2, 26], count: 50, life: 2.2, vel: [0, 2.2, 0], spread: 1, size: 0.3, grow: 0.2, color: 0xff6a1a, opacity: 0.9, additive: true, off: true });
W.every(() => { embers.on = S.fumed || W.zone?.id === "dream"; const p = W.P.pos; embers.o.at = [p.x, p.y, p.z]; });

// ------------------------------------------------------------------ journal: events, DM panel
function dmPanel() {
  return `<p class="ow-muted">Hollowmere is played ad-hoc around your players' characters. These are the set pieces.</p>
    <div class="ow-col">
      <button data-dm="lights">${S.lights < 0 ? "Start the Calling Lights" : "Calling Lights: skip to the burn"}</button>
      <button data-dm="angel">Drunken Angel: lock the dining hall</button><button data-dm="door">Death's Door: fume the party</button>
      <button data-dm="clear">Clear the fume (back to normal)</button><button data-dm="kill">The Kill: send them into the nightmare</button><button data-dm="wake">Wake them up</button>
      <button data-dm="restore">Restore all three soul pieces</button><button data-dm="rules">Read all six events</button>
    </div><p class="ow-muted">Souls restored ${S.restored.size}/3 · Lute ${S.lute ? "won" : "not yet"} · Fumed ${S.fumed ? "yes" : "no"} · Drunk ${S.drunk ? "yes" : "no"}</p>`;
}
const DM = {
  lights: () => { if (S.lights < 0) startLights(); else S.lights = 299; }, angel: () => { if (W.zone?.id !== "hall") W.travel(W.zones.find((z) => z.id === "hall")); else angel(); },
  door: () => brimstone(true), clear: () => brimstone(false), kill: () => { S.dreamt = false; sleep(); }, wake, restore: () => ids.forEach(restore),
  rules: () => W.card({ kicker: "Oblivion's Sanctuary", title: "The six events", body: Object.values(EVENTS).flatMap((e) => [`<h4>${e.title}</h4>`, ...e.body]) }),
};

// ------------------------------------------------------------------ title and arrival
W.paused = true;
W.cinematic = { t: 0, update(dt, cam) { this.t += dt; const a = this.t * 0.035; cam.position.set(Math.sin(a) * 70, 40, 30 + Math.cos(a) * 70); cam.lookAt(0, 14, -30); } };
W.place(0, gy(0, 40), 40, NORTH, { cut: true });
W.start();
document.querySelector(".ow-premise").innerHTML = PREMISE.split("\n\n").map((p) => `<p>${p}</p>`).join("");
document.querySelector('[data-go="walk"]').onclick = () => {
  document.querySelector(".ow-intro").classList.add("gone"); W.sound.init();
  W.setPlayer(humanoid({ skin: 0xd8b090, hair: 0x3a2a1a, style: "swept", top: 0x4a5a6a, coat: 0x2a3440, pants: 0x2a2a2a, accent: 0x8a8a8a, scarf: 0x8a2a2a }));
  const cam = W.camera, p0 = cam.position.clone(); let t = 0; const tgt = new THREE.Vector3(0, gy(0, 40) + 1.7, 40);
  W.cinematic = { update(dt) {
    t += dt; const k = Math.min(1, t / 4.5), e = k * k * (3 - 2 * k);
    cam.position.lerpVectors(p0, tgt, e); cam.lookAt(0, 4 + (1 - e) * 10, 0);
    if (t > 4.6) { W.cinematic = null; W.paused = false; W.place(0, gy(0, 40), 40, NORTH); W.startBlend(null, null); W.titleCard("Hollowmere", "A grey morning"); setTimeout(() => W.toast("The town's full of people going about their day. Look closer. Press J for the journal.", 6500), 1500); }
  } };
};
window.OW = W; window.OS = S;
