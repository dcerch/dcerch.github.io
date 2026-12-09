// PITCH BLACK: an original Oneshot World for dom 95, built in voxels.
// A gothic estate gone to rot: a Hamlet under the cliff, the manor above it, and expeditions into the dark
// where torchlight burns down, stress builds and hunger checks come whether you like it or not.
import { World, THREE } from "../engine/engine.js";
import { humanoid, hound, drone, wisp, flat } from "../engine/figures.js";
import { makeKit } from "../engine/kit.js";
import { voxTerrain } from "../engine/voxel.js";
import { PREMISE, NARRATOR, CLASSES, AREAS, FOES, REGION_FOES, CURIOS, RULES, HAMLET } from "./story.js";

const PI = Math.PI, NORTH = 0, SOUTH = PI, EAST = -PI / 2, WEST = PI / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const S = { hero: null, party: [], light: 100, stress: 0, hp: 30, maxHp: 30, food: 4, torches: 6, dark: 0, hunger: 0, psyche: false, farm: 0 };

const W = new World({
  title: "Pitch Black", party: CLASSES, cutaway: ["roof"], killY: -50, aerialMax: 320, aerialOffset: [-30, 55, 45], walk: 4.2, run: 7,
  fallText: "You catch yourself on a root at the edge.",
  dmPanel: () => dmPanel(), dmAction: (a) => DM[a] && DM[a](),
});
const NIGHT = new THREE.Color(0x07080c);
W.scene.background = NIGHT.clone(); W.fogDensity = 0.02; W.scene.fog = new THREE.FogExp2(0x0a0c12, 0.02);
W.hemi.color.set(0x5a6a8a); W.hemi.groundColor.set(0x14100c); W.hemi.intensity = 0.35;
W.sun.color.set(0x8aa0d0); W.sun.intensity = 0.35; W.setShadowSpan(70);

const K = makeKit(W);
const { M, B } = K;
const mat = (c, o = {}) => W.mat({ color: c, rough: 0.95, ...o });
const glow = (c, ei = 1.6) => W.mat({ color: 0x111111, emissive: c, ei, noShadow: true });
const P_ = {
  plaster: W.mat({ map: M.concrete.map, color: 0x8a8070, s: 3 }), timber: mat(0x3a2a1c), slate: mat(0x2a2c34, { rough: 0.7 }), thatch: mat(0x5a4a2a),
  stoneD: W.mat({ map: M.stone.map, color: 0x7a7a80, s: 4 }), rock: W.mat({ map: M.stone.map, color: 0x5a5a64, s: 6 }), moss: mat(0x2a3a22),
  bark: mat(0x2a241e), fungus: glow(0xc8f0a0, 0.9), win: glow(0xffb050, 1.3), winR: glow(0xff4a2a, 1.6), blood: mat(0x4a0a0a, { rough: 0.6 }),
  flesh: mat(0x5a1a1c, { rough: 0.5 }), vein: glow(0xff2a2a, 1.4), teal: glow(0x3ae0c8, 1.2), wet: W.mat({ map: M.stone.map, color: 0x3a5a5a, s: 4, rough: 0.35, metal: 0.3 }),
  crystal: glow(0xe05aff, 1.8), hedge: mat(0x1a2a18), marble: mat(0xb8b4a8, { rough: 0.6 }), straw: mat(0x8a7a3a), red: mat(0x6a1414),
};

// ------------------------------------------------------------------ the estate: voxel terrain
const nz = (x, z) => Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.06) * 1.2 + Math.sin(x * 0.023 - z * 0.031) * 2 + Math.sin(x * 0.19 + z * 0.13) * 0.35;
const RAMP = { x0: 22, x1: 30, zs: -48, ze: -88, top: 22 };
function H(x, z) {
  let h = nz(x, z) * sm(18, 46, Math.hypot(x, z + 4));
  const c = sm(-64, -76, z);
  h = h * (1 - c) + (RAMP.top + nz(x * 2, z * 2) * 0.4) * c;
  if (x > RAMP.x0 && x < RAMP.x1 && z < RAMP.zs && z > RAMP.ze - 4) h = clamp((RAMP.zs - z) / (RAMP.zs - RAMP.ze), 0, 1) * RAMP.top;
  if (x > 55) h = Math.min(h, nz(x * 1.7, z * 1.7) < -0.3 ? -1.4 : h); // courtyard pools
  const cr = Math.hypot(x, z - 80); if (cr < 12) h -= (1 - cr / 12) * 4.5; // farmstead crater
  h += sm(100, 124, Math.abs(x)) * 26 + sm(96, 110, z) * 26 + sm(-140, -156, z) * 10;
  return h;
}
const road = (x, z) => Math.abs(x - 26) < 3 && z < -20 && z > -50 || Math.abs(z + 4) < 2.2 && Math.abs(x) < 70 || Math.abs(x) < 2.2 && z > -4 && z < 70;
const T = voxTerrain(W, {
  x0: -128, z0: -160, nx: 256, nz: 272, vs: 1, minTop: -60, height: H,
  color: (x, z, h) => {
    if (h > 6 && z < -62 && z > -82 && !(x > RAMP.x0 && x < RAMP.x1)) return (h * 7) % 3 < 1 ? 0x4a4a54 : 0x55555e;
    if (road(x, z)) return 0x4a3e30;
    if (x > RAMP.x0 && x < RAMP.x1 && z < -46) return 0x4a3e30;
    if (h < -1) return 0x1e2618;
    if (Math.hypot(x, z - 80) < 12) return Math.hypot(x, z - 80) < 4 ? 0x8a3a9a : 0x4a2e44;
    if (z > 40 && Math.abs(x) < 55) return Math.floor(x / 2) % 2 ? 0x3a2c1c : 0x4a3a26;
    if (x < -55) return (Math.floor(x * 3 + z * 7) & 7) === 0 ? 0x2a3a22 : 0x1e2a1c;
    if (x > 55) return 0x2a2a1e;
    return (Math.floor(x * 5 + z * 3) & 7) === 0 ? 0x2a3324 : 0x34302a;
  },
});
W.terrain = { h: T.h, deep: -3, stepUp: 1.05 };
const gy = (x, z) => T.h(x, z) + 0.02;
// the moon
const moon = new THREE.Mesh(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: 0xd8e0f0, fog: false }));
moon.position.set(-160, 140, -260); moon.lookAt(0, 0, 0); W.scene.add(moon);

// ------------------------------------------------------------------ building helpers
function gable(x, y, z, w, d, rise, m, alongX = false) {
  const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.5, 0); s.lineTo(w / 2 + 0.5, 0); s.lineTo(0, rise); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d + 1, bevelEnabled: false }); g.translate(0, 0, -(d + 1) / 2);
  B.geo(g, m, { pos: [x, y, z], rot: [0, alongX ? PI / 2 : 0, 0], tag: "roof", vs: 0.5 }); g.dispose();
}
function house(x, z, w, d, h, o = {}) {
  const y = Math.min(gy(x - w / 2, z - d / 2), gy(x + w / 2, z + d / 2), gy(x, z)) - 0.3;
  B.box(x - w / 2, y - 1, z - d / 2, x + w / 2, y + h, z + d / 2, o.wall || P_.plaster);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(x + a * w / 2 - 0.25, y, z + b * d / 2 - 0.25, x + a * w / 2 + 0.25, y + h, z + b * d / 2 + 0.25, P_.timber, { solid: false, vs: 0.25 });
  B.box(x - w / 2 - 0.1, y + h * 0.55, z - d / 2 - 0.1, x + w / 2 + 0.1, y + h * 0.55 + 0.3, z + d / 2 + 0.1, P_.timber, { solid: false, vs: 0.25 });
  gable(x, y + h, z, o.alongX ? d : w, o.alongX ? w : d, o.rise || w * 0.6, o.roof || P_.slate, o.alongX);
  const face = o.face ?? "s", fz = face === "s" ? z + d / 2 : z - d / 2, sgn = face === "s" ? 1 : -1;
  B.box(x - 0.9, y, fz - 0.05 * sgn, x + 0.9, y + 2.4, fz + 0.12 * sgn, P_.timber, { solid: false, vs: 0.1 });
  for (const wx of [-w / 2 + 1.4, w / 2 - 1.4]) for (const wy of [y + 1.4, y + h * 0.55 + 1]) if (wy + 1.2 < y + h) B.box(x + wx - 0.45, wy, fz - 0.05 * sgn, x + wx + 0.45, wy + 1.1, fz + 0.1 * sgn, (Math.abs(wx * 3 + wy + x) % 3) < 1.6 ? P_.win : M.black, { solid: false, vs: 0.1 });
  if (o.chimney) B.box(x + w / 2 - 1.6, y + h, z - 0.8, x + w / 2 - 0.6, y + h + (o.rise || w * 0.6) + 1, z + 0.2, M.brick, { solid: false, vs: 0.5 });
  return { y, door: new THREE.Vector3(x, y + 0.05, fz + sgn * 1.2) };
}
function deadTree(x, z, s = 1) {
  const y = gy(x, z) - 0.2, h = (6 + ((x * 13 + z * 7) % 4)) * s;
  B.box(x - 0.35 * s, y, z - 0.35 * s, x + 0.35 * s, y + h, z + 0.35 * s, P_.bark, { vs: 0.25 });
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + x, L = (2 + (i % 2)) * s, by = y + h * (0.45 + i * 0.13);
    const g = new THREE.BoxGeometry(0.22 * s, L, 0.22 * s); g.translate(0, L / 2, 0);
    B.geo(g, P_.bark, { pos: [x, by, z], rot: [Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9], vs: 0.25 }); g.dispose();
  }
}
const fence = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.6); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (i % 5 === 3) continue; B.box(x - 0.08, gy(x, z), z - 0.08, x + 0.08, gy(x, z) + 1.3 - (i % 3) * 0.2, z + 0.08, P_.bark, { solid: false, vs: 0.1 }); } };

// ------------------------------------------------------------------ the Hamlet
const SVC = {};
const svc = (id, x, z, w, d, h, o) => { const r = house(x, z, w, d, h, o); SVC[id] = r; return r; };
svc("tavern", -22, -14, 11, 8, 5.5, { chimney: true });
svc("abbey", 18, -26, 9, 16, 9, { wall: P_.stoneD, rise: 7 });
B.box(16.5, gy(18, -34) + 9, -36, 19.5, gy(18, -34) + 19, -33, P_.stoneD, { vs: 0.5 }); B.geo(new THREE.ConeGeometry(2.6, 6, 4), P_.slate, { pos: [18, gy(18, -34) + 22, -34.5], rot: [0, PI / 4, 0], vs: 0.5 });
svc("smith", 24, 6, 8, 7, 4.5, { face: "s", roof: P_.thatch });
svc("sanitarium", -24, -34, 12, 9, 7, { wall: P_.stoneD, chimney: true });
svc("supply", -6, -24, 7, 6, 4.5, { roof: P_.thatch });
house(-34, 6, 7, 6, 4, { roof: P_.thatch }); house(36, -10, 6, 7, 4.5, {}); house(-8, 30, 7, 6, 4, { face: "n" }); house(10, 34, 6, 6, 4, { face: "n", roof: P_.thatch }); house(-40, -22, 6, 8, 5, {});
// forge glow, the campfire, lamp posts
B.box(26, gy(26, 10), 9.6, 28, gy(26, 10) + 1.1, 11, M.brick, { vs: 0.25 }); W.light(27, gy(27, 10) + 1.4, 10.4, 0xff7a2a, 30, 9, (t) => 0.8 + 0.2 * Math.sin(t * 9));
K.emitter({ at: [27, gy(27, 10) + 1.4, 10.3], box: [1, 0.2, 0.6], count: 14, life: 0.9, vel: [0, 1.6, 0], spread: 0.4, size: 1, color: 0xff8a3a, opacity: 0.8, additive: true });
const fireY = gy(0, -4);
for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; B.box(Math.cos(a) * 1.3 - 0.3, fireY, -4 + Math.sin(a) * 1.3 - 0.3, Math.cos(a) * 1.3 + 0.3, fireY + 0.4, -4 + Math.sin(a) * 1.3 + 0.3, M.stone, { vs: 0.25 }); }
K.emitter({ at: [0, fireY + 0.4, -4], box: [1.2, 0.2, 1.2], count: 40, life: 1.1, vel: [0, 2.4, 0], spread: 0.5, size: 1.8, color: 0xff8a3a, opacity: 0.9, additive: true });
W.light(0, fireY + 1.4, -4, 0xff8a3a, 55, 18, (t) => 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 4.3));
for (const [x, z] of [[-10, -4], [10, -4], [0, 10], [0, 24], [-30, -4], [30, -4], [26, -30], [26, -42]]) { const y = gy(x, z); B.box(x - 0.1, y, z - 0.1, x + 0.1, y + 3.4, z + 0.1, M.dark, { solid: false, vs: 0.1 }); B.box(x - 0.25, y + 3.4, z - 0.25, x + 0.25, y + 3.9, z + 0.25, P_.win, { solid: false, vs: 0.1 }); W.light(x, y + 3.5, z, 0xffb060, 18, 10); }
fence(-50, 20, -50, -40); fence(50, 20, 50, -40); fence(-50, 44, 50, 44);
// graveyard
for (let i = 0; i < 18; i++) { const x = 34 + (i % 6) * 2.2, z = 16 + Math.floor(i / 6) * 3, y = gy(x, z); B.box(x - 0.4, y - 0.2, z - 0.12, x + 0.4, y + 0.8 + (i % 3) * 0.25, z + 0.12, P_.stoneD, { vs: 0.1 }); }
// the stagecoach and the nomad wagon
const coachY = gy(-8, 18);
B.box(-10, coachY + 0.8, 16.5, -6, coachY + 3, 19.5, M.black); B.box(-10.2, coachY + 3, 16.3, -5.8, coachY + 3.2, 19.7, M.dark, { solid: false, vs: 0.1 });
for (const [x, z] of [[-9.5, 16.3], [-6.5, 16.3], [-9.5, 19.7], [-6.5, 19.7]]) B.cyl(x, coachY + 0.7, z - 0.1, 0.7, 0.2, P_.timber, { axis: "z", seg: 12, vs: 0.1 });
B.box(-5.6, coachY + 0.4, 17.4, -2.6, coachY + 1.8, 18.6, mat(0x1a1410), { vs: 0.25 }); B.box(-3.2, coachY + 1.6, 17.6, -2.2, coachY + 2.4, 18.4, mat(0x1a1410), { vs: 0.25 });
const wagY = gy(12, 18);
B.box(10, wagY + 0.8, 16.5, 15, wagY + 3.2, 19.5, mat(0x6a2a5a)); B.geo(new THREE.CylinderGeometry(1.6, 1.6, 5, 10, 1, false, 0, PI), mat(0xc8a83a), { pos: [12.5, wagY + 3.2, 18], rot: [0, 0, PI / 2], vs: 0.25 });
for (let i = 0; i < 5; i++) B.box(10.2 + i, wagY + 2.2, 19.5, 10.4 + i, wagY + 2.8, 19.6, glow([0xe05aff, 0x3ae0c8, 0xffb050][i % 3], 1), { solid: false, vs: 0.1 });

// ------------------------------------------------------------------ the cliff, the ramp and Thornwick Manor
for (let z = RAMP.zs; z > RAMP.ze; z -= 3) { const y = clamp((RAMP.zs - z) / (RAMP.zs - RAMP.ze), 0, 1) * RAMP.top; B.box(RAMP.x0 - 0.2, y, z - 0.1, RAMP.x0, y + 1, z + 0.1, P_.bark, { solid: false, vs: 0.1 }); }
const MY = RAMP.top + 0.3;
B.box(-20, MY - 2, -124, 20, MY + 12, -104, P_.stoneD);
for (const x of [-22, 22]) { B.box(x - 4, MY - 2, -126, x + 4, MY + 18, -118, P_.stoneD); B.geo(new THREE.ConeGeometry(5.6, 8, 4), P_.slate, { pos: [x, MY + 22, -122], rot: [0, PI / 4, 0], tag: "roof", vs: 0.5 }); }
gable(0, MY + 12, -114, 40, 20, 10, P_.slate, true);
for (let i = 0; i < 8; i++) for (const r of [0, 1]) { const x = -17 + i * 4.6; B.box(x, MY + 2 + r * 5, -103.95, x + 1.6, MY + 5 + r * 5, -103.85, i === 5 && r ? P_.winR : M.black, { solid: false, vs: 0.1 }); }
B.box(-2.4, MY, -104.2, 2.4, MY + 5, -103.8, P_.timber, { solid: false, vs: 0.25 }); B.box(-3, MY + 5, -104.3, 3, MY + 5.8, -103.7, P_.stoneD, { solid: false, vs: 0.25 });
W.light(8, MY + 8, -102, 0xff4a2a, 26, 12, (t) => 0.7 + 0.3 * Math.sin(t * 0.7));
for (let x = -30; x <= 30; x += 3) if (Math.abs(x - 26) > 4) B.box(x - 0.1, MY - 0.3, -82.2, x + 0.1, MY + 2, -82, M.dark, { solid: false, vs: 0.1 });
deadTree(-14, -96, 1.6); deadTree(12, -92, 1.2);
const manorDoor = new THREE.Vector3(0, MY, -102.6);
for (const x of [-3.6, 3.6]) { B.box(x - 0.2, MY + 2.6, -103.8, x + 0.2, MY + 3.3, -103.4, P_.win, { solid: false, vs: 0.1 }); W.light(x, MY + 3, -102.8, 0xffa050, 22, 10, (t) => 0.85 + 0.15 * Math.sin(t * 7 + x)); }

// ------------------------------------------------------------------ the Weald (west), the Courtyard (east), the Farmstead (south)
for (let i = 0; i < 110; i++) { const x = -60 - ((i * 37) % 50), z = -60 + ((i * 53) % 150) - ((i * 7) % 5); if (Math.abs(z + 4) < 3) continue; deadTree(x, z, 0.8 + (i % 4) * 0.15); }
for (let i = 0; i < 40; i++) { const x = -62 - ((i * 29) % 44), z = -50 + ((i * 41) % 130), y = gy(x, z); B.box(x - 0.3, y, z - 0.3, x + 0.3, y + 0.5, z + 0.3, P_.fungus, { solid: false, vs: 0.1 }); if (i % 6 === 0) W.light(x, y + 0.8, z, 0xc8f0a0, 6, 6); }
for (const [x, z] of [[-80, 10], [-92, -20]]) { const y = gy(x, z); B.geo(new THREE.ConeGeometry(2, 2.6, 4), K.M.tarp, { pos: [x, y + 1.3, z], rot: [0, PI / 4, 0], vs: 0.25 }); }
const bandit = new THREE.Vector3(-86, gy(-86, -4), -4); W.light(bandit.x, bandit.y + 1, bandit.z, 0xff7a2a, 26, 10, (t) => 0.8 + 0.2 * Math.sin(t * 10));
K.emitter({ at: [bandit.x, bandit.y + 0.3, bandit.z], box: [0.8, 0.2, 0.8], count: 20, life: 1, vel: [0, 2, 0], spread: 0.4, size: 1.4, color: 0xff8a3a, opacity: 0.9, additive: true });
// courtyard: hedges, broken colonnade, statues, a red swamp
const water = new THREE.Mesh(new THREE.PlaneGeometry(70, 150), new THREE.MeshStandardMaterial({ color: 0x1a0a08, emissive: 0x2a0404, roughness: 0.15, metalness: 0.5, transparent: true, opacity: 0.88 }));
water.rotation.x = -PI / 2; water.position.set(90, -0.7, -10); W.scene.add(water);
for (let i = 0; i < 9; i++) { const x = 64 + i * 4.2, z = -38, y = gy(x, z); const broken = i % 3 === 1; B.box(x - 0.5, y - 0.3, z - 0.5, x + 0.5, y + (broken ? 2 + (i % 2) : 6), z + 0.5, P_.marble, { vs: 0.25 }); }
B.box(63, gy(70, -38) + 6, -38.6, 82, gy(70, -38) + 6.8, -37.4, P_.marble, { solid: false, vs: 0.25 });
for (let i = 0; i < 14; i++) { const x = 62 + (i % 7) * 6, z = -24 + Math.floor(i / 7) * 34; B.box(x, gy(x, z) - 0.3, z, x + 4, gy(x, z) + 1.6, z + 1.2, P_.hedge, { vs: 0.25 }); }
for (const [x, z] of [[72, -8], [84, 6], [94, -28]]) { const y = gy(x, z); B.box(x - 0.7, y, z - 0.7, x + 0.7, y + 1, z + 0.7, P_.marble, { vs: 0.25 }); B.box(x - 0.3, y + 1, z - 0.25, x + 0.3, y + 2.6, z + 0.25, P_.marble, { vs: 0.1 }); B.box(x - 0.22, y + 2.6, z - 0.22, x + 0.22, y + 3.1, z + 0.22, P_.marble, { vs: 0.1 }); }
const hostessAt = new THREE.Vector3(90, gy(90, -14), -14);
B.box(87, hostessAt.y, -16, 93, hostessAt.y + 0.9, -12, P_.marble); for (let i = 0; i < 5; i++) B.box(87.6 + i * 1.2, hostessAt.y + 0.9, -14.2, 87.9 + i * 1.2, hostessAt.y + 1.3, -13.9, glow(0xff2a2a, 1.2), { solid: false, vs: 0.1 });
// farmstead: barn, windmill, crater
house(-22, 66, 10, 14, 6, { roof: P_.red, wall: mat(0x5a2a1a), face: "n" }); house(24, 60, 6, 6, 4, { roof: P_.thatch, face: "n" });
const millY = gy(30, 76); B.box(28, millY, 74, 32, millY + 12, 78, P_.timber); B.geo(new THREE.ConeGeometry(3, 3, 4), P_.thatch, { pos: [30, millY + 13.5, 76], rot: [0, PI / 4, 0], vs: 0.25 });
const sails = W.vox.compose([{ box: [-0.3, -7, -0.15, 0.3, 7, 0.15], mat: P_.timber }, { box: [-7, -0.3, -0.15, 7, 0.3, 0.15], mat: P_.timber }, { box: [0.3, 1.5, -0.1, 1.6, 7, 0.1], mat: P_.straw }, { box: [-1.6, -7, -0.1, -0.3, -1.5, 0.1], mat: P_.straw }, { box: [1.5, -1.6, -0.1, 7, -0.3, 0.1], mat: P_.straw }, { box: [-7, 0.3, -0.1, -1.5, 1.6, 0.1], mat: P_.straw }], { vs: 0.25 });
sails.position.set(30, millY + 10, 73.6); W.scene.add(sails); W.every((dt) => (sails.rotation.z += dt * 0.25));
for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 2 + (i % 5) * 1.6, x = Math.cos(a) * r, z = 80 + Math.sin(a) * r, y = gy(x, z); B.geo(new THREE.OctahedronGeometry(0.5 + (i % 3) * 0.35), P_.crystal, { pos: [x, y + 0.6, z], rot: [i, i * 2, 0], scale: [0.6, 1.8, 0.6], vs: 0.1 }); }
const star = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), new THREE.MeshBasicMaterial({ color: 0xffd0ff })); star.position.set(0, gy(0, 80) + 3, 80); W.scene.add(star);
W.light(0, gy(0, 80) + 3, 80, 0xe05aff, 80, 30, (t) => 0.7 + 0.3 * Math.sin(t * 1.3));
W.every((dt, t) => { star.rotation.y += dt * 0.4; star.scale.setScalar(1 + Math.sin(t * 1.3) * 0.12); });
for (let i = 0; i < 30; i++) { const x = -40 + (i % 10) * 8, z = 50 + Math.floor(i / 10) * 12; if (Math.hypot(x, z - 80) < 13) continue; const y = gy(x, z); B.box(x - 0.1, y, z - 0.1, x + 0.1, y + 1 + (i % 3) * 0.3, z + 0.1, P_.straw, { solid: false, vs: 0.1 }); }

// ------------------------------------------------------------------ region entrances on the surface
const ent = {};
{ const x = 70, z = -58, y = gy(x, z); B.box(x - 6, y - 1, z - 2, x - 2, y + 9, z + 2, P_.stoneD); B.box(x + 2, y - 1, z - 2, x + 6, y + 7, z + 2, P_.stoneD); B.box(x - 2, y + 5, z - 2, x + 2, y + 7, z + 2, P_.stoneD); B.box(x - 2, y + 2.6, z - 0.2, x + 2, y + 5, z + 0.2, M.grate, { solid: false, vs: 0.1 }); B.box(x - 1.8, y - 0.3, z - 1.8, x + 1.8, y, z + 1.8, M.black, { solid: false }); ent.ruins = new THREE.Vector3(x, y, z + 2.5); }
{ const x = -42, z = 26, y = gy(x, z); B.box(x - 3, y - 1, z - 2, x + 3, y + 1.2, z + 2, M.brick); B.box(x - 1.6, y - 0.5, z + 1.95, x + 1.6, y + 0.9, z + 2.05, M.black, { solid: false, vs: 0.1 }); B.box(x - 1.5, y + 0.9, z + 1.9, x + 1.5, y + 1.1, z + 2.1, M.grate, { solid: false, vs: 0.1 }); ent.warrens = new THREE.Vector3(x, gy(x, z + 3.5), z + 3.5); }
{ const x = -24, z = -66, y = gy(x, z + 4); B.box(x - 2.4, y - 1, z - 0.5, x + 2.4, y + 4, z + 0.5, M.black, { solid: false }); for (let i = 0; i < 6; i++) B.box(x - 3 + i, y + 3.6 + (i % 2) * 0.6, z - 0.2, x - 2 + i, y + 4.6, z + 1, P_.rock, { solid: false, vs: 0.5 }); ent.cove = new THREE.Vector3(x, y, z + 3.5); W.light(x, y + 1.6, z + 1, 0x3ae0c8, 14, 8); }

// ------------------------------------------------------------------ the expeditions: voxel dungeons built off the map
const DY = -20;
const PAL = {
  ruins: { floor: M.stone, wall: P_.stoneD, ceil: M.dark, prop: "ruins" }, warrens: { floor: M.brick, wall: M.brick, ceil: M.dark, prop: "warrens" },
  cove: { floor: P_.wet, wall: P_.rock, ceil: P_.rock, prop: "cove" }, dungeon: { floor: P_.flesh, wall: P_.blood, ceil: P_.blood, prop: "dungeon" },
};
const DUN = {};
function dungeon(id, zc) {
  const pal = PAL[id], rooms = [], X0 = 170;
  for (let k = 0; k < 5; k++) {
    const x0 = X0 + k * 26, x1 = x0 + 16, z0 = zc - 8, z1 = zc + 8, door = [[zc - 2, zc + 2, 4]];
    K.room(x0, DY, z0, x1, DY + 7, z1, { floor: pal.floor, wall: pal.wall, ceil: pal.ceil, open: { w: k ? door : [], e: k < 4 ? door : [] } });
    if (k < 4) { B.box(x1, DY - 0.4, zc - 2.4, x1 + 10, DY, zc + 2.4, pal.floor); B.box(x1, DY, zc - 2.8, x1 + 10, DY + 4.4, zc - 2.4, pal.wall); B.box(x1, DY, zc + 2.4, x1 + 10, DY + 4.4, zc + 2.8, pal.wall); B.box(x1, DY + 4, zc - 2.8, x1 + 10, DY + 4.4, zc + 2.8, pal.ceil, { tag: "roof" }); }
    rooms.push({ x0, x1, z0, z1, cx: (x0 + x1) / 2 });
    props(pal.prop, x0, x1, z0, z1, k);
  }
  DUN[id] = { rooms, zc, spawn: [X0 + 3, DY + 0.05, zc, EAST] };
  return DUN[id];
}
function props(kind, x0, x1, z0, z1, k) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (kind === "ruins") {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { B.box(cx + sx * 5 - 0.6, DY, cz + sz * 4.6 - 0.6, cx + sx * 5 + 0.6, DY + 7, cz + sz * 4.6 + 0.6, P_.stoneD, { vs: 0.25 }); }
    if (k % 2) for (let i = 0; i < 3; i++) B.box(x0 + 3 + i * 4, DY, z1 - 3, x0 + 5.2 + i * 4, DY + 1, z1 - 1.2, P_.stoneD, { vs: 0.25 });
    for (const sx of [-1, 1]) B.box(cx + sx * 2 - 0.7, DY + 2, z0 + 0.41, cx + sx * 2 + 0.7, DY + 6, z0 + 0.5, P_.red, { solid: false, vs: 0.1 });
    if (k === 1 || k === 3) for (let i = 0; i < 4; i++) B.box(cx - 3 + i * 2, DY, cz - 0.6, cx - 2.6 + i * 2 + (i % 2) * 0.4, DY + 0.25, cz - 0.4 + (i % 2) * 0.6, P_.marble, { solid: false, vs: 0.1 });
  } else if (kind === "warrens") {
    B.box(x0 + 0.4, DY - 0.4, cz - 1, x1 - 0.4, DY + 0.02, cz + 1, mat(0x1e2a14, { rough: 0.3 }), { solid: false });
    for (let i = 0; i < 5; i++) B.cyl(x0 + 2 + i * 2.8, DY, z0 + 1.6 + (i % 2) * 0.9, 0.55, 1.2, P_.timber, { seg: 10, vs: 0.1 });
    for (let i = 0; i < 4; i++) { const x = x0 + 4 + i * 2.6; B.box(x - 0.04, DY + 4, z1 - 2, x + 0.04, DY + 7, z1 - 1.9, M.steel, { solid: false, vs: 0.1 }); B.box(x - 0.3, DY + 2.6, z1 - 2.25, x + 0.3, DY + 4, z1 - 1.65, P_.flesh, { solid: false, vs: 0.1 }); }
  } else if (kind === "cove") {
    B.box(cx - 4, DY - 0.4, cz - 3, cx + 2, DY + 0.02, cz + 3, mat(0x0a2a2a, { rough: 0.1, metal: 0.4 }), { solid: false });
    for (let i = 0; i < 6; i++) { const x = x0 + 1.5 + ((i * 5) % 13), z = (i % 2 ? z0 + 1.2 : z1 - 1.2); B.geo(new THREE.ConeGeometry(0.4, 1.6 + (i % 3) * 0.6, 5), P_.teal, { pos: [x, DY + 0.8, z], vs: 0.1 }); }
    for (let i = 0; i < 5; i++) B.geo(new THREE.ConeGeometry(0.7, 2.4, 5), P_.rock, { pos: [x0 + 2 + i * 3, DY + 5.8, cz + (i % 2 ? 3 : -3)], rot: [PI, 0, 0], vs: 0.25 });
    W.light(cx, DY + 1.2, cz, 0x3ae0c8, 10, 10);
  } else {
    for (let i = 0; i < 8; i++) { const z = z0 + 0.45, x = x0 + 1 + i * 1.9; B.box(x, DY + 0.5 + (i % 3), z - 0.05, x + 0.3, DY + 6.5 - (i % 2), z + 0.05, P_.vein, { solid: false, vs: 0.1 }); B.box(x, DY + 0.5 + (i % 2), z1 - 0.5, x + 0.3, DY + 6 - (i % 3), z1 - 0.4, P_.vein, { solid: false, vs: 0.1 }); }
    for (let i = 0; i < 3; i++) B.geo(new THREE.SphereGeometry(0.9 + i * 0.2, 10, 8), P_.flesh, { pos: [x0 + 3 + i * 5, DY + 0.4, (i % 2 ? z0 + 2 : z1 - 2)], vs: 0.25 });
  }
}
dungeon("ruins", 160); dungeon("warrens", 200); dungeon("cove", 240); dungeon("dungeon", 280);
// the Heart Below
const heartR = DUN.dungeon.rooms[4], heart = W.vox.compose([
  { geo: (() => { const g = new THREE.SphereGeometry(3, 16, 12).toNonIndexed(); g.scale(1, 1.15, 0.9); return g; })(), mat: P_.flesh },
  { box: [-0.5, 2.6, -0.5, 0.5, 4.6, 0.5], mat: P_.blood }, { box: [1.2, 2.2, -0.4, 2, 4, 0.4], mat: P_.blood },
  { box: [-3.05, -1, -0.15, -2.9, 2, 0.15], mat: P_.vein }, { box: [2.9, -1.4, -0.15, 3.05, 1.6, 0.15], mat: P_.vein }, { box: [-0.2, -2, 2.6, 0.2, 2, 2.75], mat: P_.vein },
], { vs: 0.2 });
heart.position.set(heartR.cx + 2, DY + 3.6, DUN.dungeon.zc); W.scene.add(heart);
W.light(heartR.cx, DY + 4, DUN.dungeon.zc, 0xff2a2a, 50, 16, (t) => { const b = (t * 1.1) % 1; return 0.4 + (b < 0.12 ? 1 : b < 0.28 ? 0.5 : 0.1); });
W.every((dt, t) => { const b = (t * 1.1) % 1, s = 1 + (b < 0.12 ? 0.08 : b < 0.28 ? 0.04 : 0); heart.scale.setScalar(s); });

// ------------------------------------------------------------------ zones
const Z = (id, b, spawn, label, o = {}) => W.zoneAdd({ id, b, spawn, label, name: AREAS[id].name, read: AREAS[id].read, dm: AREAS[id].dm, kicker: "Thornwick Estate", hum: 0.3, ...o, onEnter: (first) => { setAtmos(o.light); if (first && NARRATOR[id]) W.toast(`"${NARRATOR[id]}"`, 7000); } });
for (const id of ["ruins", "warrens", "cove", "dungeon"]) { const d = DUN[id]; Z(id, [165, DY - 3, d.zc - 12, 300, DY + 9, d.zc + 12], d.spawn, [235, DY + 8, d.zc], { light: "torch", indoor: true, onTravel: () => { S.light = 100; S.dark = 0; } }); }
Z("manor", [-40, 15, -160, 40, 60, -82], [0, MY, -98, NORTH], [0, MY + 20, -112]);
Z("weald", [-130, -30, -64, -52, 60, 100], [-56, gy(-56, -4), -4, WEST], [-86, 14, -4], { light: "torch" });
Z("courtyard", [54, -30, -64, 130, 60, 100], [56, gy(56, -4), -4, EAST], [84, 12, -10], { light: "blood" });
Z("farmstead", [-52, -30, 44, 54, 60, 130], [0, gy(0, 46), 46, SOUTH], [0, 10, 76], { light: "farm" });
Z("hamlet", [-130, -30, -160, 130, 60, 130], [-4, gy(-4, 14), 14, NORTH], [0, 14, -4]);

// ------------------------------------------------------------------ atmosphere: torchlight, bloodlight, the farmstead's breathing light
const torch = W.light(0, 0, 0, 0xffa050, 30, 14);
const FARM = [["Miasma", 0x24301a, 0.04], ["Blazing", 0x3a1a08, 0.016], ["Haunting", 0x1a1430, 0.035], ["Gleaming", 0x1a2a3a, 0.018], ["Splendorous", 0x2a0a30, 0.014]];
let atmos = null;
function setAtmos(kind) { atmos = kind || null; }
const fogC = new THREE.Color(), tmpC = new THREE.Color();
W.every((dt, t) => {
  const p = W.P.pos; torch.p.set(p.x, p.y + 1.9, p.z);
  let fogTarget = 0x0a0c12, dens = 0.02, hemi = 0.35;
  if (atmos === "torch") {
    if (!W.paused && !W.cardOpen) S.light = Math.max(0, S.light - dt * 0.42);
    const k = S.light / 100; torch.intensity = 8 + 40 * k; torch.distance = 7 + 12 * k;
    fogTarget = 0x020203; dens = 0.04 + (1 - k) * 0.1; hemi = 0.06 + 0.12 * k;
    if (S.light <= 0 && !W.cardOpen) { S.dark += dt; if (S.dark > 10) { S.dark = 0; addStress(10, "The dark gnaws at you."); } }
  } else if (atmos === "blood") { torch.intensity = 26; torch.distance = 12; fogTarget = 0x2a0404; dens = 0.035; hemi = 0.25; W.hemi.color.set(0xa03a3a); }
  else if (atmos === "farm") {
    S.farm += dt / 20; const i = Math.floor(S.farm) % 5, f = FARM[i]; torch.intensity = 26; torch.distance = 12; fogTarget = f[1]; dens = f[2]; hemi = 0.3;
    if (S.farmState !== i) { S.farmState = i; W.toast(`The light shifts: ${f[0]}.`); }
  } else { torch.intensity = 22; torch.distance = 12; }
  if (atmos !== "blood") W.hemi.color.set(0x5a6a8a);
  if (atmos === "torch" || atmos === "blood" || atmos === "farm") { S.hunger += W.paused || W.cardOpen ? 0 : dt; if (S.hunger > 150) { S.hunger = 0; hungerCheck(); } }
  fogC.set(fogTarget); W.scene.fog.color.lerp(fogC, 1 - Math.exp(-dt * 2)); W.scene.background.copy(W.scene.fog.color);
  if (!Number.isFinite(W.fogDensity)) W.fogDensity = 0.02;
  W.fogDensity += (dens - W.fogDensity) * (1 - Math.exp(-dt * 2)); W.scene.fog.density = W.fogDensity * (W.mode === "aerial" ? 0.35 : 1);
  if (W.mode === "aerial") hemi = Math.max(hemi, 0.7);
  W.hemi.intensity += (hemi - W.hemi.intensity) * (1 - Math.exp(-dt * 2));
  W.sun.intensity = atmos === "torch" && W.zone && W.zone.indoor ? 0 : 0.35;
  hud(t);
});

// ------------------------------------------------------------------ HUD: light, stress, health, supplies
const $hud = document.createElement("div"); $hud.className = "pb-hud";
$hud.innerHTML = `<div class="pb-m"><small>Light <em data-l></em></small><i><b data-lb></b></i></div><div class="pb-m st"><small>Stress <em data-s></em></small><i><b data-sb></b></i></div><div class="pb-m hp"><small>Health <em data-h></em></small><i><b data-hb></b></i></div><div class="pb-sup"><span data-t></span><span data-f></span><button data-torch>Light a torch (T)</button></div>`;
document.body.appendChild($hud);
const q = (s) => $hud.querySelector(s);
q("[data-torch]").onclick = () => useTorch();
addEventListener("keydown", (e) => { if (e.code === "KeyT" && !W.cardOpen) useTorch(); });
const lightName = () => (atmos === "blood" ? "Bloodlight" : atmos === "farm" ? FARM[S.farmState || 0][0] : S.light > 75 ? "Radiant" : S.light > 50 ? "Dim" : S.light > 25 ? "Shadowy" : S.light > 0 ? "Dark" : "Pitch black");
let hudT = 0;
function hud(t) {
  if (t - hudT < 0.2) return; hudT = t;
  $hud.classList.toggle("on", !!S.hero);
  q("[data-l]").textContent = atmos ? lightName() : "Hamlet"; q("[data-lb]").style.width = (atmos === "torch" ? S.light : 100) + "%";
  q("[data-lb]").style.background = atmos === "blood" ? "#c82a2a" : atmos === "farm" ? "#" + new THREE.Color(FARM[S.farmState || 0][1]).getHexString() : "";
  q("[data-s]").textContent = Math.round(S.stress) + " / 200"; q("[data-sb]").style.width = (S.stress / 2) + "%";
  q("[data-h]").textContent = Math.round(S.hp) + " / " + S.maxHp; q("[data-hb]").style.width = (100 * S.hp / S.maxHp) + "%";
  q("[data-t]").textContent = `🔥 ${S.torches}`; q("[data-f]").textContent = `🍖 ${S.food}`;
  document.body.classList.toggle("pb-dark", atmos === "torch" && S.light <= 0);
}
function useTorch() { if (!S.hero) return; if (S.torches <= 0) return W.toast("No torches left."); if (atmos !== "torch") return W.toast("Save your torches for the dark."); S.torches--; S.light = Math.min(100, S.light + 25); W.sound.whoosh(); W.toast("You light a fresh torch. The dark backs off."); }
function addStress(n, why) {
  const before = S.stress; S.stress = clamp(S.stress + n, 0, 200);
  if (n > 0) { W.toast(`${why} +${n} stress`); W.shake = Math.max(W.shake, 0.15); }
  const c = CLASSES.find((c) => c.id === S.hero);
  if (before < 100 && S.stress >= 100 && !S.psyche) { S.psyche = true; setTimeout(() => W.card({ kicker: "Resolve tested", title: `${c.psyche[0]}`, sub: `${c.name} · ${c.cls}`, read: c.psyche[1], dm: "This flaw sticks until it's cured at the Sanitarium or stress drops below 50." }), 300); }
  if (before < 200 && S.stress >= 200) { S.hp = 0; S.stress = 150; setTimeout(() => W.card({ kicker: "Heart attack", title: "Death's Door", read: "Your heart seizes. You drop to your knees and the torch rolls away from your hand.", dm: "The hero is at 0 health. The next hit is a death blow check." }), 300); }
}
function hungerCheck() {
  const max = S.maxHp;
  W.card({ kicker: "Can't be skipped", title: "Hunger check", body: RULES.hunger.body, actions: [
    S.food > 0 ? { label: `Eat (${S.food} food left)`, primary: true, fn: () => { S.food--; S.hp = Math.min(max, S.hp + 10); W.toast("You eat. +10 health."); } } : { label: "Go hungry", primary: true, fn: () => { S.hp = Math.max(0, S.hp - max * 0.2); addStress(10, "Your stomach knots."); } },
  ] });
}

// ------------------------------------------------------------------ foes and curios in the regions
function foeFig(kind) {
  const H = (o) => humanoid(o);
  switch (kind) {
    case "bones": return H({ skin: 0xd8d0b8, hair: 0xd8d0b8, style: "bald", top: 0x5a1a3a, coat: 0x3a1a2a, pants: 0xd8d0b8, boots: 0xd8d0b8, accent: 0xc8a83a, collar: 0x5a8aff });
    case "acolyte": return H({ skin: 0xa8a090, style: "bald", top: 0x6a0a0a, robe: 0x8a1010, pants: 0x2a0a0a, accent: 0x111111, hands: true, prop: "hands", handGlow: 0xff3a3a });
    case "hogman": return H({ skin: 0xe8a0a0, style: "bald", top: 0xd8d0c0, pants: 0x3a2a2a, accent: 0x8a2a2a, build: "big" });
    case "rats": { const h = hound(); h.root.scale.setScalar(0.55); return h; }
    case "husk": return H({ skin: 0xb8c0a0, hair: 0xe8f0c8, style: "beanie", hat: 0xe8f0c8, top: 0x4a4a3a, pants: 0x3a3a2a, accent: 0xc8f0a0, collar: 0xc8f0a0 });
    case "cutthroat": return H({ skin: 0xc89a72, hair: 0x1a1a1a, style: "swept", top: 0x3a2a1a, coat: 0x2a1a10, pants: 0x2a2a2a, scarf: 0x6a1a1a, accent: 0x888888, prop: "claws" });
    case "drowned": return H({ skin: 0x5a7a72, hair: 0x2a3a3a, style: "long", top: 0x2a3a3a, pants: 0x1a2a2a, accent: 0x3ae0c8, prop: "chains", build: "big" });
    case "crab": { const root = new THREE.Group(), m = (w, h, d, x, y, z, c = 0xa83a2a) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(c)); o.position.set(x, y, z); o.castShadow = true; root.add(o); return o; };
      m(2.4, 0.9, 1.8, 0, 0.9, 0); m(2, 0.3, 1.4, 0, 1.45, 0, 0x6a2a1a); const cl = [m(0.7, 0.5, 0.9, -1.2, 1, -1.2), m(0.7, 0.5, 0.9, 1.2, 1, -1.2)];
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) m(1, 0.15, 0.15, s * 1.5, 0.5, -0.5 + i * 0.55); m(0.12, 0.3, 0.12, -0.3, 1.5, -0.9, 0x111111); m(0.12, 0.3, 0.12, 0.3, 1.5, -0.9, 0x111111);
      let ph = 0; return { root, height: 1.7, anim(dt) { ph += dt * 2; cl.forEach((c, i) => (c.rotation.x = Math.sin(ph + i) * 0.3)); } }; }
    case "gnats": return drone(0xff2a2a);
    case "harvester": return H({ skin: 0x9a8a7a, hair: 0x5a4a3a, style: "cap", hat: 0x8a7a4a, top: 0x5a4a3a, pants: 0x3a3a2a, accent: 0xe05aff, collar: 0xe05aff, build: "big" });
    case "hostess": return H({ skin: 0xe8d8d0, hair: 0x2a0a0a, style: "long", top: 0x8a0a1a, robe: 0x6a0a14, pants: 0x2a0a0a, accent: 0xd8a02a, collar: 0xff2a2a });
    default: return wisp(0xe05aff);
  }
}
const statMod = () => 0;
function foeAt(kind, x, y, z, zone, yaw = WEST, boss = false) {
  const f = foeFig(kind), F = FOES[kind]; W.actor(f, x, y, z, yaw);
  const it = W.interact({ kind: boss ? "boss" : "enemy", zone, label: F.name, pos: f.root.position, r: boss ? 5 : 3, my: (f.height || 2) + 0.4,
    prompt: () => (it.done ? null : `Face the ${F.name}`),
    use: () => W.card({ kicker: boss ? "Boss" : "Enemy", title: F.name, sub: F.sub, read: F.read, stats: F.stats, abilities: F.abilities,
      body: [atmos === "torch" && S.light < 50 ? "<b>Low light:</b> foes get +damage and +crit; loot is better." : ""],
      actions: [{ label: "Horror check (resist stress)", roll: { mod: 0, dc: boss ? 14 : 10 }, onResult: (ok) => { if (!ok) setTimeout(() => addStress(boss ? 20 : 10, "Horror!"), 900); } },
        { label: "Mark defeated", primary: true, fn: () => { it.done = true; if (f.root.children.length) W.vox.shatterObject(f.root, { power: 4, up: 4, clumps: boss ? 8 : 3, clumpCell: 0.5 }); W.sound.zap(); } }] }) });
  return it;
}
function curioAt(region, x, y, z, zone, i) {
  const [name, desc] = CURIOS[region][i % CURIOS[region].length];
  const box = W.vox.compose([{ box: [-0.5, 0, -0.4, 0.5, 0.8, 0.4], mat: region === "dungeon" ? P_.flesh : P_.timber }, { box: [-0.52, 0.8, -0.42, 0.52, 0.95, 0.42], mat: M.trim }, { box: [-0.1, 0.4, 0.4, 0.1, 0.6, 0.45], mat: glow(0xffd060, 1.2) }], { vs: 0.1 });
  box.position.set(x, y, z); W.scene.add(box);
  const it = W.interact({ kind: "item", zone, label: name, pos: box.position, prompt: () => (it.done ? null : `Investigate the ${name}`),
    use: () => W.card({ kicker: "Curio", title: name, read: desc, actions: [{ label: "Investigate (luck)", roll: { mod: 0, dc: 11 }, onResult: (ok) => { it.done = true; setTimeout(() => {
      if (ok) { const r = Math.random(); if (/food/.test(desc) || region === "warrens") { S.food += 2; W.toast("Found food. +2"); } else if (r < 0.35) { S.torches += 1; W.toast("Found a torch. +1"); } else W.toast("Something valuable. Into the pack it goes."); W.vox.shatterObject(box, { power: 2, up: 3, clumps: 0 }); }
      else addStress(12, "That was a mistake.");
    }, 900); } }] }) });
}
const sconce = (x, z, zone, wallZ) => {
  B.box(x - 0.15, DY + 2.2, wallZ - 0.2, x + 0.15, DY + 2.9, wallZ + 0.2, M.dark, { solid: false, vs: 0.1 });
  const it = W.interact({ kind: "item", zone, label: "Wall torch", pos: new THREE.Vector3(x, DY + 0.05, z), prompt: () => (it.done ? null : "Take the wall torch (+25 light)"),
    use: () => { it.done = true; S.light = Math.min(100, S.light + 25); W.toast("You pull the old torch from its bracket. +25 light."); W.sound.whoosh(); } });
};
for (const id of ["ruins", "warrens", "cove", "dungeon"]) {
  const d = DUN[id], kinds = REGION_FOES[id];
  d.rooms.forEach((r, k) => {
    if (k === 0) {
      W.interact({ kind: "door", zone: id, label: "Retreat", pos: new THREE.Vector3(r.x0 + 1.4, DY + 0.05, d.zc), prompt: () => "Retreat to the Hamlet", use: () => W.fade(() => { W.place(-4, gy(-4, 14), 14, NORTH); W.toast("You stagger back to the Hamlet. The fire's still going."); }) });
      sconce(r.cx, r.z0 + 1.2, id, r.z0 + 0.45);
      return;
    }
    if (id === "dungeon" && k === 4) { foeAt("heart", heart.position.x - 3, DY + 0.05, d.zc, id, WEST, true); return; }
    foeAt(kinds[k % kinds.length], r.cx + 3, DY + 0.05, d.zc - 3, id); if (k % 2) foeAt(kinds[(k + 1) % kinds.length], r.cx + 4, DY + 0.05, d.zc + 3, id);
    curioAt(id, r.cx - 4, DY + 0.05, r.z1 - 2, id, k);
    if (k === 2) { sconce(r.cx, r.z0 + 1.2, id, r.z0 + 0.45); W.light(r.cx, DY + 2.6, r.z0 + 1, 0xff9a40, 12, 8, (t) => 0.8 + 0.2 * Math.sin(t * 9)); }
  });
}
FOES.heart && (FOES.heart.name = FOES.heart.name);
// surface encounters
foeAt("husk", -74, gy(-74, -14), -14, "weald", EAST); foeAt("cutthroat", -84, gy(-84, -2), -2, "weald", EAST); foeAt("cutthroat", -88, gy(-88, -7), -7, "weald", EAST); foeAt("husk", -96, gy(-96, 30), 30, "weald", EAST);
curioAt("weald", -80, gy(-80, 12), 12, "weald", 0); curioAt("weald", -70, gy(-70, -30), -30, "weald", 1); curioAt("weald", -86, gy(-86, -6), -6, "weald", 2);
foeAt("gnats", 76, gy(76, -4) + 1.5, -4, "courtyard", WEST); foeAt("gnats", 82, gy(82, -20) + 1.5, -20, "courtyard", WEST); foeAt("hostess", 90, hostessAt.y + 0.9, -14.5, "courtyard", WEST, true);
curioAt("courtyard", 70, gy(70, -30), -30, "courtyard", 0); curioAt("courtyard", 86, gy(86, 4), 4, "courtyard", 1);
foeAt("harvester", -8, gy(-8, 66), 66, "farmstead", NORTH); foeAt("harvester", 12, gy(12, 72), 72, "farmstead", NORTH); foeAt("star", 0, gy(0, 80) + 1, 80, "farmstead", NORTH, true);
curioAt("farmstead", -16, gy(-16, 76), 76, "farmstead", 1); curioAt("farmstead", 8, gy(8, 86), 86, "farmstead", 0);
// entrances
const go = (id) => W.fade(() => { const s = DUN[id].spawn; S.light = Math.max(S.light, 100); S.dark = 0; W.place(...s); });
W.interact({ kind: "door", zone: "hamlet", label: "The Ruins", pos: ent.ruins, prompt: () => "Enter the Ruins", use: () => go("ruins") });
W.interact({ kind: "door", zone: "hamlet", label: "The Warrens", pos: ent.warrens, prompt: () => "Climb down into the Warrens", use: () => go("warrens") });
W.interact({ kind: "door", zone: "hamlet", label: "The Cove", pos: ent.cove, prompt: () => "Enter the sea cave", use: () => go("cove") });
W.interact({ kind: "door", zone: "manor", label: "The Pitch", pos: manorDoor, prompt: () => "Open the study door and go down", use: () => W.card({ kicker: "Thornwick Manor", title: "The stair down", read: "Behind your ancestor's desk, a door stands open on a stair that goes down much further than the cliff is tall. Warm air breathes up it.", actions: [{ label: "Go down", primary: true, fn: () => go("dungeon") }] }) });

// ------------------------------------------------------------------ the Hamlet's people and services
const townsfolk = (o, x, z, yaw) => { const f = humanoid({ skin: 0xd8b090, pants: 0x2a2a2a, ...o }); W.actor(f, x, gy(x, z), z, yaw); return f; };
const service = (id, fig, extra = []) => W.interact({ kind: "npc", zone: "hamlet", label: HAMLET[id].title, pos: fig ? fig.root.position : SVC[id].door, prompt: () => `Visit ${HAMLET[id].title}`, use: () => W.card({ kicker: "The Hamlet", title: HAMLET[id].title, read: HAMLET[id].read, dm: HAMLET[id].dm, actions: extra }) });
service("tavern", townsfolk({ hair: 0x5a3a2a, style: "crop", top: 0x6a4a2a, accent: 0x3a2a1a, build: "round" }, -22, -8.4, SOUTH), [{ label: "Drink and gamble (-40 stress)", primary: true, fn: () => { S.stress = Math.max(0, S.stress - 40); if (S.stress < 50) S.psyche = false; W.toast("A long night at the Last Candle. -40 stress."); } }]);
service("abbey", townsfolk({ style: "bald", top: 0x2a2a2a, robe: 0x1a1a1a, accent: 0xd8a02a }, 18, -16.6, SOUTH), [{ label: "Pray (-60 stress)", primary: true, fn: () => { S.stress = Math.max(0, S.stress - 60); if (S.stress < 50) S.psyche = false; W.toast("Silence, candles, cold stone. -60 stress."); } }]);
service("smith", townsfolk({ hair: 0x1a1a1a, style: "crop", top: 0x3a2a1a, accent: 0x5a3a1a, build: "big" }, 25, 11, SOUTH));
service("sanitarium", townsfolk({ hair: 0xd8d0c0, style: "swept", top: 0xe8e4dc, coat: 0xe8e4dc, accent: 0x8a1a1a, glasses: true }, -24, -28.6, SOUTH), [{ label: "Cure your Psyche flaw", primary: true, fn: () => { S.psyche = false; W.toast("The doctor's methods are unpleasant. The flaw is gone."); } }]);
service("supply", townsfolk({ hair: 0x8a5a2a, style: "pony", top: 0x5a6a3a, accent: 0x3a2a1a }, -6, -20, SOUTH), [{ label: "Restock (4 torches, 4 food)", primary: true, fn: () => { S.torches += 4; S.food += 4; W.toast("Packs filled. +4 torches, +4 food."); } }]);
service("wagon", townsfolk({ hair: 0x1a1a1a, style: "long", top: 0x6a2a5a, robe: 0x4a1a4a, accent: 0xc8a83a, scarf: 0xc8a83a }, 12.5, 21, SOUTH));
const coachman = townsfolk({ style: "cap", hat: 0x111111, top: 0x1a1a1a, coat: 0x111111, accent: 0x333333 }, -8, 21, SOUTH);
const LOOKS = {
  reformer: { skin: 0xe0b090, helmet: 0x8a8e94, top: 0xb0b4b8, robe: 0xe8e4dc, accent: 0xa01818, pants: 0x6a6e74, boots: 0x3a3a3a, build: "big" },
  helper: { skin: 0xf0c8a8, hair: 0x2a1a10, style: "long", top: 0xe8e4dc, robe: 0xe8e4dc, accent: 0xd8a02a, pants: 0x2a2a2a },
  achiever: { skin: 0xc8b090, style: "cap", hat: 0x1a1a1a, goggles: true, top: 0x2a2a2a, coat: 0x1a1a1a, pants: 0x1a1a1a, accent: 0x6a8a3a, prop: "satchel", scarf: 0xd8c8a0 },
  individualist: { skin: 0xc8b090, helmet: 0xd8c890, top: 0xa89a70, robe: 0x8a7a5a, accent: 0x5a4a3a, prop: "slab", build: "big" },
  investigator: { skin: 0xe8c8a8, hair: 0x5a3a2a, style: "pony", top: 0x6a3a8a, robe: 0x4a2a6a, accent: 0xd8a02a, prop: "satchel", glasses: true },
  loyalist: { skin: 0xc89a72, hair: 0x3a2a1a, style: "cap", hat: 0x4a3a2a, top: 0x5a4a3a, coat: 0x3a2a1a, pants: 0x2a2a2a, accent: 0x8a6a3a },
  enthusiast: { skin: 0xe8d8c8, style: "beanie", hat: 0xc81a3a, hatBand: 0xe8c83a, top: 0xc81a3a, pants: 0x1a1a1a, accent: 0xe8c83a, mark: 0x111111 },
  challenger: { skin: 0xd8a47c, hair: 0xc84a1a, style: "wolf", top: 0x5a3a2a, pants: 0x3a2a1a, accent: 0xc84a1a, mark: 0x3a6ac8, build: "big" },
  peacemaker: { skin: 0xa8784e, helmet: 0x6a6e74, top: 0x6a5a3a, coat: 0x4a3a2a, pants: 0x3a3a3a, accent: 0x8a8e94, build: "big", prop: "pack" },
};
function hire(id) {
  if (S.party.includes(id)) return; if (S.party.length >= 4) return W.toast("Four heroes is all the coach can carry.");
  S.party.push(id); const f = humanoid(LOOKS[id]); W.follower(f, id); f.root.position.copy(W.P.pos);
  if (id === "loyalist") { const d = hound(); W.follower(d, "hound"); d.root.position.copy(W.P.pos); }
  W.resetCrumbs(); const c = CLASSES.find((c) => c.id === id); W.toast(`${c.name} (${c.cls}) signs on.`); W.sound.blip(990, 0.2);
}
W.interact({ kind: "npc", zone: "hamlet", label: HAMLET.coach.title, pos: coachman.root.position, prompt: () => "Talk to the coachman",
  use: () => W.card({ kicker: "The Hamlet", title: HAMLET.coach.title, read: HAMLET.coach.read, body: [`Party: ${S.party.map((id) => CLASSES.find((c) => c.id === id).cls).join(", ")} (${S.party.length}/4)`], dm: HAMLET.coach.dm,
    actions: CLASSES.filter((c) => !S.party.includes(c.id)).slice(0, 8).map((c) => ({ label: `Hire ${c.name.replace("The ", "")} (${c.cls})`, fn: () => hire(c.id) })) }) });
W.interact({ kind: "lore", zone: "hamlet", label: "The campfire", pos: new THREE.Vector3(0, fireY, -1.6), prompt: () => "Sit by the fire", use: () => W.card({ kicker: "The Hamlet", title: "The campfire", read: NARRATOR.hamlet, body: [RULES.stress.body.join(" "), RULES.light.body.join(" ")] }) });

// ------------------------------------------------------------------ DM panel
function dmPanel() {
  return `<p class="ow-muted">Light ${Math.round(S.light)} · Stress ${Math.round(S.stress)} · Health ${Math.round(S.hp)}/${S.maxHp} · Torches ${S.torches} · Food ${S.food}</p>
    <div class="ow-col">
      <button data-dm="stress">Horror: +15 stress</button><button data-dm="relief">Relief: -20 stress</button>
      <button data-dm="hunger">Call a hunger check</button><button data-dm="dark">Snuff the torch (light 0)</button>
      <button data-dm="light">Relight (light 100)</button><button data-dm="supplies">+2 torches, +2 food</button>
      <button data-dm="rules">Show the special rules</button><button data-dm="heart">The Heart wakes</button>
    </div>`;
}
const DM = {
  stress: () => addStress(15, "Something horrible."), relief: () => { S.stress = Math.max(0, S.stress - 20); }, hunger: hungerCheck,
  dark: () => { S.light = 0; }, light: () => { S.light = 100; }, supplies: () => { S.torches += 2; S.food += 2; },
  rules: () => W.card({ kicker: "Special rules", title: "Stress, light and hunger", body: [...RULES.stress.body, ...RULES.light.body, ...RULES.hunger.body] }),
  heart: () => { W.shake = 2; W.sound.boom(1); W.flash("#600", 900); W.toast("Far below, something huge beats once. Everyone feels it. +10 stress"); addStress(10, "The Heart beats."); },
};

// ------------------------------------------------------------------ title and arrival
W.paused = true;
W.cinematic = { t: 0, update(dt, cam) { this.t += dt; const a = this.t * 0.04; cam.position.set(Math.sin(a) * 60, 30, 20 + Math.cos(a) * 50); cam.lookAt(0, 10, -60); } };
W.place(-4, gy(-4, 14), 14, NORTH, { cut: true });
W.start();
document.querySelector(".ow-premise").innerHTML = PREMISE.split("\n\n").map((p) => `<p>${p}</p>`).join("");
const pick = document.querySelector(".ow-pick");
pick.innerHTML = CLASSES.map((c) => `<button data-hero="${c.id}"><i style="background:#${LOOKS[c.id].top.toString(16).padStart(6, "0")}"></i><b>${c.name}</b><small>${c.cls}</small></button>`).join("");
pick.querySelectorAll("[data-hero]").forEach((b) => (b.onclick = () => begin(b.dataset.hero)));
function begin(id) {
  document.querySelector(".ow-intro").classList.add("gone"); W.sound.init();
  const c = CLASSES.find((c) => c.id === id); S.hero = id; S.party = [id]; S.maxHp = S.hp = c.stats.HP;
  W.setPlayer(humanoid(LOOKS[id])); if (id === "loyalist") { const d = hound(); W.follower(d, "hound"); }
  W.opts.party = CLASSES; W.buildLabels();
  const cam = W.camera, p0 = cam.position.clone(); let t = 0; const tgt = new THREE.Vector3(-4, gy(-4, 14) + 1.7, 14);
  W.cinematic = { update(dt) {
    t += dt; const k = Math.min(1, t / 4.5), e = k * k * (3 - 2 * k);
    cam.position.lerpVectors(p0, tgt, e); cam.lookAt(0, 4 + (1 - e) * 6, -30);
    if (t > 4.6) { W.cinematic = null; W.paused = false; W.place(-4, gy(-4, 14), 14, NORTH); W.startBlend(null, null); W.titleCard("Thornwick Estate", "The Hamlet"); setTimeout(() => W.toast(`You're ${c.name}, the ${c.cls}. Hire a party at the coach, stock up at the Provisioner, then pick your poison. T lights a torch · J for the journal.`, 8000), 1500); }
  } };
}
const _build = W.buildLabels.bind(W);
W.buildLabels = function () { this.$labels.querySelectorAll(".ow-lab").forEach((e) => e.remove()); _build(); };
window.OW = W; window.PB = S;
