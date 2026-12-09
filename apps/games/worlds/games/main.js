// PLAYGROUND RULES: an original Oneshot World for dom 95, built in voxels.
// Six children's games on a hidden island, a dormitory of bunk beds and a jar of money that fills up every time someone loses.
import { World, THREE } from "../engine/engine.js";
import { humanoid, flat } from "../engine/figures.js";
import { makeKit } from "../engine/kit.js";
import { canvas, tex } from "../engine/tex.js";
import { PREMISE, START, RULES, GAMES, STAFF, AREAS } from "./story.js";

const PI = Math.PI, NORTH = 0, SOUTH = PI, EAST = -PI / 2, WEST = PI / 2;
const S = { left: START, game: 0, votes: 0, meals: 0, deal: false, hen: null, bridge: 0, tug: 0, marbles: 0 };

const W = new World({
  title: "Playground Rules", party: Object.values(STAFF), cutaway: ["roof"], killY: -40, aerialMax: 260, aerialOffset: [-30, 50, 40],
  fallText: "Everything goes white for a second. You're back at the start.",
  dmPanel: () => dmPanel(), dmAction: (a) => DM[a] && DM[a](),
});
W.scene.background = new THREE.Color(0x1a1a22); W.fogDensity = 0.004; W.scene.fog = new THREE.FogExp2(0x1a1a22, 0.004);
W.hemi.color.set(0xf0f0ff); W.hemi.groundColor.set(0x5a5050); W.hemi.intensity = 1.0; W.sun.intensity = 0.8; W.setShadowSpan(90);

const K = makeKit(W);
const { M, B } = K;
const mat = (c, o = {}) => W.mat({ color: c, rough: 0.8, ...o });
const glow = (c, ei = 1.5) => W.mat({ color: 0x111111, emissive: c, ei, noShadow: true });
const C = {
  pink: mat(0xf08ab0), mint: mat(0x7ad8b8), sky: mat(0x8ac8f0), cloud: mat(0xf8f8ff), sand: mat(0xe8d0a0), grass: mat(0x8ab858), wall: mat(0xe8e0d0), teal: mat(0x3a8a8a), green: mat(0x3a7a5a),
  yellow: mat(0xf0c83a), orange: mat(0xf08a3a), red: mat(0xd83a3a), blue: mat(0x3a6ad8), purple: mat(0x8a5ad8), white: mat(0xffffff), black: mat(0x181818), wood: W.mat({ map: M.wood.map, color: 0xb88a5a, s: 2 }),
  glass: W.mat({ color: 0xaee8ff, rough: 0.05, metal: 0.3 }), gold: mat(0xe8b82a, { metal: 0.8, rough: 0.3 }), coin: glow(0xffc83a, 1.1), lamp: glow(0xfff0c8, 1.6), brittle: mat(0xd8902a, { rough: 0.5 }),
};
const PASTEL = [C.pink, C.mint, C.yellow, C.sky, C.purple, C.orange];

// ------------------------------------------------------------------ people: players, staff, guests
const PLAYER = (o = {}) => ({ skin: [0xf0c8a8, 0xd8a47c, 0xa8784e, 0x8a5a3a][o.i % 4 || 0], hair: [0x1a1a1a, 0x3a2a1a, 0x6a4a2a, 0xd8c070][(o.i >> 2) % 4 || 0], style: ["crop", "pony", "swept", "cap", "long", "bald"][o.i % 6 || 0], hat: 0xf08a3a, top: 0xf08a3a, pants: 0xf08a3a, boots: 0xf0f0f0, accent: 0xffffff, ...o });
function staff(rank, x, y, z, yaw) {
  const f = humanoid({ skin: 0x111111, helmet: 0x111111, top: 0xe8508a, pants: 0xe8508a, boots: 0x111111, accent: 0x111111, prop: rank > 1 ? "rifle" : undefined });
  const head = f.root.getObjectByName?.("head") || f.root;
  for (let i = 0; i < rank; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.02), flat(0xffffff, 0xffffff, 0.6)); s.position.set(-0.08 * (rank - 1) / 2 + i * 0.08, 1.58, -0.18); f.root.add(s); }
  W.actor(f, x, y, z, yaw); return f;
}
const staffInfo = (f, kind, zone) => W.interact({ kind: "npc", zone, label: STAFF[kind].name, pos: f.root.position, prompt: () => `Look at the ${STAFF[kind].name.split(" (")[0]}`, use: () => W.card({ kicker: "Staff", ...STAFF[kind] }) });

// ------------------------------------------------------------------ the Dormitory
const D = { x0: -24, x1: 24, z0: -20, z1: 20, h: 18 };
K.room(D.x0, 0, D.z0, D.x1, D.h, D.z1, { floor: C.wall, wall: C.teal, ceil: C.teal, open: { n: [[-4, 4, 6]] } });
B.box(D.x0 + 6, 0, D.z0 + 6, D.x1 - 6, 0.05, D.z1 - 6, C.green, { solid: false, vs: 0.5 });
for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
  const x = side < 0 ? D.x0 + 0.4 : D.x1 - 3.4, z = D.z0 + 2 + i * 4.4;
  for (let lv = 0; lv < 5; lv++) { const y = lv * 3.2; B.box(x, y + 0.6, z, x + 3, y + 0.9, z + 2, C.wood, { vs: 0.25 }); B.box(x + 0.1, y + 0.9, z + 0.1, x + 2.9, y + 1.1, z + 1.9, [C.white, C.mint, C.white][lv % 3], { solid: false, vs: 0.25 }); }
  for (const dz of [0, 1.9]) for (const dx of [0, 2.9]) B.box(x + dx, 0, z + dz, x + dx + 0.1, 16, z + dz + 0.1, C.green, { solid: false, vs: 0.1 });
  for (let lv = 1; lv < 5; lv++) B.box(side < 0 ? x + 3 : x - 0.1, lv * 3.2 - 0.8, z + 0.4, side < 0 ? x + 3.1 : x, lv * 3.2 + 0.6, z + 1.6, C.green, { solid: false, vs: 0.1 });
}
// the money jar, hanging over the room
const jar = W.vox.compose([{ geo: (() => { const g = new THREE.CylinderGeometry(4, 4, 7, 24, 1, true).toNonIndexed(); return g; })(), mat: C.glass }, { box: [-3, 3.5, -3, 3, 4.2, 3], mat: C.gold }], { vs: 0.25 });
jar.position.set(0, 9, 4); W.scene.add(jar);
const coinGeo = new THREE.BoxGeometry(0.5, 0.25, 0.5), coins = new THREE.InstancedMesh(coinGeo, new THREE.MeshStandardMaterial({ color: 0xffc83a, emissive: 0xc88a1a, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.3 }), 1600);
coins.count = 0; W.scene.add(coins);
const coinM = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
function fillJar() { const target = Math.min(1600, Math.round(((START - S.left) / START) * 1600)); for (let i = coins.count; i < target; i++) { const a = i * 2.39996, r = 3.6 * Math.sqrt((i % 120) / 120), y = 5.55 + Math.floor(i / 120) * 0.24; e.set(0, a, 0); q.setFromEuler(e); coinM.compose(new THREE.Vector3(Math.cos(a) * r, y, 4 + Math.sin(a) * r), q, new THREE.Vector3(1, 1, 1)); coins.setMatrixAt(i, coinM); } coins.count = target; coins.instanceMatrix.needsUpdate = true; }
// the big screen
const scr = canvas(512, 256, () => {}), scrT = tex(scr, { repeat: false, nearest: false });
function drawScreen() {
  const g = scr.getContext("2d"); g.fillStyle = "#0a0a10"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#e8508a"; g.font = "bold 28px 'Arial Narrow', Arial"; g.textAlign = "center"; g.fillText("PLAYERS LEFT", 256, 64);
  g.fillStyle = "#ffffff"; g.font = "bold 120px 'Arial Narrow', Arial"; g.fillText(String(S.left), 256, 180);
  g.fillStyle = "#ffc83a"; g.font = "bold 26px 'Arial Narrow', Arial"; g.fillText(`PRIZE $${((START - S.left) * 100000).toLocaleString()}`, 256, 232);
  scrT.needsUpdate = true; fillJar();
}
B.box(-6.4, 6, D.z1 - 0.6, 6.4, 13, D.z1 - 0.4, C.black, { vs: 0.25 });
K.sign(scrT, 0, 9.5, D.z1 - 0.65, 12, 6, "-z", 1.1);
for (const [x, z] of [[-10, -10], [10, -10], [-10, 10], [10, 10], [0, 0]]) K.lamp(x, D.h - 0.4, z, 0xf0f8ff, 40, 22, C.lamp);
const crowd = [];
for (let i = 0; i < 26; i++) { const f = humanoid(PLAYER({ i })); const x = -14 + (i % 9) * 3.5, z = -12 + Math.floor(i / 9) * 8 + (i % 2); W.actor(f, x, 0.05, z, (i * 1.3) % (2 * PI)); crowd.push(f); }
const dormGuards = [staff(2, -3, 0.05, -18.5, SOUTH), staff(2, 3, 0.05, -18.5, SOUTH), staff(3, 0, 0.05, -17, SOUTH)];
staffInfo(dormGuards[2], "manager", "dorm"); staffInfo(dormGuards[0], "soldier", "dorm");
const doc = humanoid(PLAYER({ i: 9, glasses: true, style: "bald" })); W.actor(doc, -18, 0.05, 14, EAST);
W.interact({ kind: "npc", zone: "dorm", label: "The doctor (player 307)", pos: doc.root.position, prompt: () => "Talk to the quiet doctor", use: () => W.card({ kicker: "The back room", title: "Player 307", read: "A thin man who used to be a surgeon. He doesn't look at you when he talks. \"Some of the staff and I have an arrangement. Help us after lights out, and I'll know what tomorrow's game is.\"", body: [RULES[3][1]], actions: [{ label: S.deal ? "You already made the deal" : "Take the deal", primary: !S.deal, fn: () => { if (!S.deal) { S.deal = true; W.toast("You'll know the next game before anyone else. Try not to think about how."); } } }] }) });

// ------------------------------------------------------------------ the Stairwell: candy-colored stairs to every game
const SW = { x0: -20, x1: 20, z0: -80, z1: -20 };
K.room(SW.x0, 0, SW.z0, SW.x1, 24, SW.z1, { floor: C.pink, wall: C.mint, ceil: C.pink, open: { s: [[-4, 4, 6]] } });
for (let f = 0; f < 4; f++) for (let i = 0; i < 16; i++) { const y = f * 5 + i * 0.3125, x = (f % 2 ? 1 : -1) * (12 - i * 0.9), z = -32 - f * 11; B.box(x - 0.45, y, z - 2, x + 0.45, y + 0.3, z + 2, PASTEL[(i + f) % 6], { solid: false, vs: 0.25 }); }
for (let i = 0; i < 10; i++) { const x = -18 + (i % 2) * 34, z = -30 - i * 5; B.box(x, 0, z, x + 2, 20, z + 2, PASTEL[i % 6], { vs: 0.5 }); }
const doors = GAMES.map((g, i) => {
  const x = -15 + (i % 3) * 15, z = SW.z0 + 0.4 + (i < 3 ? 0 : 0), y = i < 3 ? 0 : 0;
  const dx = x + (i < 3 ? 0 : 0), dz = i < 3 ? z : z;
  return { g, x: -16.5 + i * 6.6, z: SW.z0 + 0.4 };
});
for (const d of doors) { B.box(d.x - 1.6, 0, d.z - 0.1, d.x + 1.6, 4, d.z + 0.3, PASTEL[d.g.n % 6], { solid: false, vs: 0.25 }); K.sign(K.label(String(d.g.n), { w: 128, h: 128, bg: "#ffffff", fg: "#e8508a", font: "bold 96px 'Arial Narrow', Arial" }), d.x, 4.8, d.z + 0.45, 1, 1, "+z", 0.3); }
const swGuard = staff(1, 0, 0.05, -26, SOUTH); staffInfo(swGuard, "worker", "stairs");

// ------------------------------------------------------------------ arena helpers
function arena(x0, z0, x1, z1, h, floor, wall, o = {}) { K.room(x0, 0, z0, x1, h, z1, { floor, wall, ceil: o.ceil || wall, ...o }); }
const AR = {};

// ---- Game 1: Stop & Go. Painted sky walls, a field, the wind-up Hen.
AR.hen = { x0: 160, z0: -70, x1: 220, z1: 70 };
arena(AR.hen.x0, AR.hen.z0, AR.hen.x1, AR.hen.z1, 30, C.sand, C.sky, { ceil: C.sky });
for (let i = 0; i < 26; i++) { const side = i % 2, z = AR.hen.z0 + 4 + ((i * 29) % 130), y = 10 + ((i * 7) % 16); B.box(side ? AR.hen.x1 - 0.6 : AR.hen.x0 + 0.4, y, z, side ? AR.hen.x1 - 0.4 : AR.hen.x0 + 0.6, y + 2 + (i % 3), z + 6 + (i % 4) * 2, C.cloud, { solid: false, vs: 0.5 }); }
for (let x = AR.hen.x0 + 1; x < AR.hen.x1 - 1; x += 1) B.box(x, 0, -44.2, x + 0.5, 0.06, -43.8, C.red, { solid: false, vs: 0.1 });
B.box(AR.hen.x0 + 0.4, 0, -60, AR.hen.x1 - 0.4, 0.04, AR.hen.z0 + 0.4, C.grass, { solid: false, vs: 0.5 });
const henX = 190, henZ = -62;
const hen = new THREE.Group(); hen.position.set(henX, 0, henZ); hen.scale.setScalar(1.6); W.scene.add(hen);
const henBody = W.vox.compose([
  { geo: (() => { const g = new THREE.SphereGeometry(4.2, 18, 14).toNonIndexed(); g.scale(1, 1.1, 1.2); g.translate(0, 6.5, 0); return g; })(), mat: C.white },
  { box: [-0.6, 0, -0.6, 0.6, 2.6, 0.6], mat: C.yellow }, { box: [-1.6, 0, -1.4, 1.6, 0.4, 0.6], mat: C.yellow },
  { geo: (() => { const g = new THREE.ConeGeometry(2.2, 4, 6).toNonIndexed(); g.rotateX(-PI / 2.4); g.translate(0, 8.8, 5); return g; })(), mat: C.white },
  { box: [-0.3, 6, 4.8, 0.3, 8.6, 6.2], mat: C.gold }, { box: [-1.4, 7.8, 5.8, 1.4, 8.6, 6.3], mat: C.gold },
], { vs: 0.35 });
hen.add(henBody);
const henHead = W.vox.compose([
  { geo: (() => { const g = new THREE.SphereGeometry(2.3, 14, 12).toNonIndexed(); return g; })(), mat: C.white },
  { box: [-0.6, 1.6, -1.2, 0.6, 3.2, 1.2], mat: C.red }, { box: [-0.5, -0.4, -3.2, 0.5, 0.4, -2], mat: C.yellow }, { box: [-0.4, -1.6, -2.4, 0.4, -0.5, -1.6], mat: C.red },
  { box: [-1.4, 0.4, -2.2, -0.7, 1.1, -1.9], mat: C.black }, { box: [0.7, 0.4, -2.2, 1.4, 1.1, -1.9], mat: C.black },
], { vs: 0.25 });
henHead.position.set(0, 11.6, -2.2); hen.add(henHead);
const henEyes = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.1), new THREE.MeshBasicMaterial({ color: 0xff2020 })); m.position.set(s * 1.05, 0.75, -2.27); henHead.add(m); m.visible = false; return m; });
const crowd1 = [];
for (let i = 0; i < 40; i++) { const f = humanoid(PLAYER({ i: i + 3 })); const x = AR.hen.x0 + 6 + (i % 10) * 5, z = 56 - Math.floor(i / 10) * 3; W.actor(f, x, 0.05, z, NORTH); crowd1.push({ f, z0: z, speed: 0.7 + ((i * 37) % 10) / 20, out: false }); }
for (let i = 0; i < 6; i++) { const f = staff(2, AR.hen.x0 + 3 + (i % 2) * (AR.hen.x1 - AR.hen.x0 - 6), 0.05, 40 - Math.floor(i / 2) * 36, i % 2 ? WEST : EAST); if (i === 0) staffInfo(f, "soldier", "hen"); }

// ---- Game 2: Brittle. A giant playground.
AR.brittle = { x0: 160, z0: 110, x1: 230, z1: 190 };
arena(AR.brittle.x0, AR.brittle.z0, AR.brittle.x1, AR.brittle.z1, 26, C.sand, C.pink, { ceil: C.sky });
{ const x = 196, z = 130; B.box(x - 6, 0, z - 6, x + 6, 14, z + 6, C.yellow); for (let i = 0; i < 30; i++) { const y = 14 - i * 0.45; B.box(x - 2.4, y, z + 6 + i * 0.8, x + 2.4, y + 0.5, z + 6.8 + i * 0.8, C.blue, { vs: 0.5 }); } B.geo(new THREE.ConeGeometry(8.6, 6, 4), C.red, { pos: [x, 17, z], rot: [0, PI / 4, 0], vs: 0.5 }); }
for (let i = 0; i < 4; i++) { const x = 172 + i * 3; B.box(x - 0.1, 0, 170, x + 0.1, 6, 170.2, C.red, { solid: false, vs: 0.1 }); } B.box(171.8, 5.8, 169.9, 181.2, 6.1, 170.3, C.red, { solid: false, vs: 0.1 });
for (let i = 0; i < 30; i++) { const f = humanoid(PLAYER({ i: i + 7 })); const x = 168 + (i % 10) * 5, z = 152 + Math.floor(i / 10) * 9; W.actor(f, x, 0.05, z, (i * 0.7) % (2 * PI)); f.root.scale.y = 0.75; }
const tins = ["Circle", "Triangle", "Crescent"].map((n, i) => { const x = 186 + i * 4, z = 176, t = W.vox.compose([{ box: [-0.6, 0, -0.6, 0.6, 0.25, 0.6], mat: C.gold }, { box: [-0.5, 0.25, -0.5, 0.5, 0.32, 0.5], mat: C.brittle }], { vs: 0.05 }); t.position.set(x, 0.9, z); W.scene.add(t); B.box(x - 0.8, 0, z - 0.8, x + 0.8, 0.9, z + 0.8, C.wood, { vs: 0.25 }); return { n, x, z, t, dc: [5, 10, 15][i] }; });
staffInfo(staff(3, 196, 0.05, 186, NORTH), "manager", "brittle");

// ---- Game 3: Tug of War. Two towers over a long drop.
AR.tug = { x0: 260, z0: -60, x1: 340, z1: 60 };
arena(AR.tug.x0, AR.tug.z0, AR.tug.x1, AR.tug.z1, 40, C.black, C.black, { ceil: C.black });
const TY = 16;
for (const s of [-1, 1]) { const z0 = s < 0 ? -50 : 10, z1 = s < 0 ? -10 : 50; B.box(292, 0, z0, 308, TY, z1, C.wall, { vs: 1 }); B.box(292, TY, z0, 308, TY + 0.2, z1, C.red, { solid: false, vs: 0.5 }); }
const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 56, 8), flat(0xc8a86a)); rope.rotation.x = PI / 2; rope.position.set(300, TY + 1.2, 0); W.scene.add(rope);
const blade = W.vox.compose([{ box: [-0.2, -2, -1, 0.2, 0, 1], mat: C.gold }], { vs: 0.1 }); blade.position.set(300, TY + 5, 0); W.scene.add(blade);
const teams = [[], []];
for (const [ti, s] of [[0, -1], [1, 1]]) for (let i = 0; i < 10; i++) { const f = humanoid(PLAYER({ i: i + ti * 10 + 20 })); const z = s * (12 + i * 2.2); W.actor(f, 299 + (i % 2) * 2, TY + 0.2, z, s < 0 ? SOUTH : NORTH); teams[ti].push(f); }
for (const [x, z] of [[300, -30], [300, 30]]) W.light(x, TY + 14, z, 0xfff0d8, 80, 30);
B.box(298, TY + 0.2, 8, 302, TY + 0.22, 9, C.white, { solid: false, vs: 0.1 });

// ---- Game 4: Marbles. A fake neighborhood at dusk.
AR.marbles = { x0: 260, z0: 100, x1: 340, z1: 200 };
arena(AR.marbles.x0, AR.marbles.z0, AR.marbles.x1, AR.marbles.z1, 22, C.sand, mat(0x3a2a4a), { ceil: mat(0x2a1a3a) });
for (let i = 0; i < 12; i++) { const x = 266 + (i % 4) * 18, z = 108 + Math.floor(i / 4) * 30; B.box(x, 0, z, x + 10, 6, z + 8, [C.wall, C.pink, C.mint, C.yellow][i % 4]); B.geo(new THREE.ConeGeometry(7.6, 3, 4), [C.red, C.blue, C.green][i % 3], { pos: [x + 5, 7.5, z + 4], rot: [0, PI / 4, 0], tag: "roof", vs: 0.5 }); B.box(x + 4, 0, z + 8, x + 6, 2.4, z + 8.1, C.wood, { solid: false, vs: 0.1 }); K.lamp(x + 5, 3, z + 8.8, 0xffb060, 22, 10); for (let k = 0; k < 6; k++) B.box(x + 1 + k, 3.6, z + 8.6, x + 1.6 + k, 4.6, z + 8.7, PASTEL[(k + i) % 6], { solid: false, vs: 0.1 }); }
const pairs = [];
for (let i = 0; i < 10; i++) { const x = 276 + (i % 5) * 12, z = 120 + Math.floor(i / 5) * 30 + 12; for (const s of [-1, 1]) { const f = humanoid(PLAYER({ i: i * 2 + (s > 0) + 40 })); W.actor(f, x + s * 0.9, 0.05, z, s > 0 ? WEST : EAST); f.root.scale.y = 0.72; pairs.push(f); } }
const marbleMats = PASTEL.map((m) => m);
for (let i = 0; i < 60; i++) { const x = 274 + ((i * 13) % 60), z = 128 + ((i * 7) % 40); B.box(x, 0, z, x + 0.15, 0.15, z + 0.15, marbleMats[i % 6], { solid: false, vs: 0.05 }); }
W.light(300, 18, 150, 0xffa060, 60, 70);
const partner = humanoid(PLAYER({ i: 1, style: "bald", beard: 0x888888, hair: 0x888888 })); W.actor(partner, 296, 0.05, 166, SOUTH);

// ---- Game 5: The Skylight Bridge. Glass panels over a long drop.
AR.bridge = { x0: 360, z0: -70, x1: 420, z1: 70 };
arena(AR.bridge.x0, AR.bridge.z0, AR.bridge.x1, AR.bridge.z1, 30, C.black, mat(0x1a1a2a), { ceil: mat(0x1a1a2a), noFloor: true });
const BY = 12, PANES = 18;
B.box(AR.bridge.x0, BY - 2, 50, AR.bridge.x1, BY, AR.bridge.z1, C.wall); B.box(AR.bridge.x0, BY - 2, AR.bridge.z0, AR.bridge.x1, BY, -52, C.wall);
B.box(AR.bridge.x0, -24, AR.bridge.z0, AR.bridge.x1, -22, AR.bridge.z1, C.black, { solid: false });
for (const x of [384.6, 395]) B.box(x, BY - 0.6, -52, x + 0.4, BY - 0.2, 50, M.steel, { solid: false, vs: 0.1 });
const panes = [];
function buildPanes() {
  panes.forEach((p) => { if (p.m.parent) p.m.parent.remove(p.m); p.col.on = false; });
  panes.length = 0;
  for (let i = 0; i < PANES; i++) for (const side of [0, 1]) {
    const x0 = side ? 391 : 385, z0 = 47 - (i + 1) * 5.5, m = W.vox.compose([{ box: [x0, BY - 0.3, z0, x0 + 4, BY, z0 + 4], mat: C.glass }], { vs: 0.25, center: new THREE.Vector3(x0 + 2, BY - 0.15, z0 + 2) });
    W.scene.add(m); const col = W.addCollider(x0, BY - 0.3, z0, x0 + 4, BY, z0 + 4);
    panes.push({ i, side, m, col, x0, z0, weak: false, broken: false });
  }
  for (let i = 0; i < PANES; i++) { const w = Math.random() < 0.5 ? 0 : 1; panes.find((p) => p.i === i && p.side === w).weak = true; }
}
for (const [x, z] of [[390, 30], [390, 0], [390, -30]]) W.light(x, 26, z, 0xd8f0ff, 60, 30);
for (let i = 0; i < 8; i++) { const f = humanoid(PLAYER({ i: i + 60 })); W.actor(f, 380 + i * 2.6, BY + 0.05, 56, NORTH); }

// ---- Game 6: The Kite Game. A sand court under rain.
AR.kite = { x0: 360, z0: 110, x1: 420, z1: 190 };
arena(AR.kite.x0, AR.kite.z0, AR.kite.x1, AR.kite.z1, 30, C.sand, mat(0x2a2e34), { ceil: mat(0x2a2e34) });
const kite = [[390, 120], [404, 140], [390, 172], [376, 140]];
for (let i = 0; i < 4; i++) { const [ax, az] = kite[i], [bx, bz] = kite[(i + 1) % 4], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5); for (let k = 0; k < n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; B.box(x - 0.25, 0, z - 0.25, x + 0.25, 0.06, z + 0.25, C.white, { solid: false, vs: 0.25 }); } }
B.cyl(390, 0, 122, 3, 0.06, C.white, { seg: 20, vs: 0.25 }); for (let x = 376; x < 404; x += 0.5) B.box(x, 0, 140 - 0.25, x + 0.5, 0.06, 140 + 0.25, C.white, { solid: false, vs: 0.25 });
const rain = K.emitter({ at: [390, 24, 150], box: [50, 2, 70], count: 260, life: 1.2, vel: [0, -22, 0], spread: 0.2, size: 0.25, color: 0xa8c8e8, opacity: 0.6, streak: 7 });
for (const [x, z] of [[364, 114], [416, 114], [364, 186], [416, 186]]) { B.box(x - 0.3, 0, z - 0.3, x + 0.3, 18, z + 0.3, M.steel, { vs: 0.25 }); B.box(x - 1, 18, z - 1, x + 1, 19, z + 1, C.lamp, { solid: false, vs: 0.25 }); W.light(x, 17, z, 0xf0f8ff, 70, 50); }
const finalists = [humanoid(PLAYER({ i: 2, style: "crop" })), humanoid(PLAYER({ i: 5, style: "swept" }))];
W.actor(finalists[0], 390, 0.05, 170, NORTH); W.actor(finalists[1], 390, 0.05, 128, SOUTH);

// ---- The Guests' Lounge: gold masks behind glass
AR.lounge = { x0: 230, z0: -120, x1: 290, z1: -90 };
arena(AR.lounge.x0, AR.lounge.z0, AR.lounge.x1, AR.lounge.z1, 9, C.wood, mat(0x2a1a10), { ceil: mat(0x1a1008) });
B.box(AR.lounge.x0 + 4, 3, AR.lounge.z1 - 0.5, AR.lounge.x1 - 4, 7, AR.lounge.z1 - 0.4, C.glass, { solid: false, vs: 0.25 });
const GUEST_MASKS = ["lion", "bull", "panther", "elk", "falcon", "bear"];
GUEST_MASKS.forEach((m, i) => { const f = humanoid({ skin: 0xe8b82a, helmet: 0xe8b82a, top: 0x1a1a1a, coat: 0x2a1a1a, pants: 0x1a1a1a, accent: 0xe8b82a, build: i % 2 ? "round" : "big" }); W.actor(f, 238 + i * 8, 0.05, -100, SOUTH); B.box(236 + i * 8, 0.05, -104, 240 + i * 8, 1, -101, mat(0x8a1a1a), { vs: 0.25 }); });
const ring = humanoid({ skin: 0x111111, helmet: 0x111111, top: 0x111111, coat: 0x111111, pants: 0x111111, accent: 0x333333, pauldrons: 0x111111 });
W.actor(ring, 260, 0.05, -114, NORTH);
W.interact({ kind: "boss", zone: "lounge", label: STAFF.ringmaster.name, pos: ring.root.position, prompt: () => "Face the Ringmaster", use: () => W.card({ kicker: "Staff", ...STAFF.ringmaster }) });
W.interact({ kind: "npc", zone: "lounge", label: STAFF.guests.name, pos: new THREE.Vector3(258, 0.05, -100), prompt: () => "Look at the guests", use: () => W.card({ kicker: "Guests", ...STAFF.guests, body: [`Masks: ${GUEST_MASKS.join(", ")}.`] }) });
for (const x of [240, 260, 280]) K.lamp(x, 8.6, -105, 0xffb060, 30, 14, C.coin);

// ------------------------------------------------------------------ zones
const Z = (id, b, spawn, label, o = {}) => W.zoneAdd({ id, b, spawn, label, kicker: "Playground Rules", hum: 0.25, indoor: true, ...o });
const G = (id) => GAMES.find((g) => g.id === id);
const gameZone = (id, a, spawn, label) => { const g = G(id); Z(id, [a.x0, -30, a.z0, a.x1, 40, a.z1], spawn, label, { name: `Game ${g.n}: ${g.name}`, read: g.read, dm: g.rule, onEnter: () => enterGame(g) }); };
gameZone("hen", AR.hen, [190, 0.05, 60, NORTH], [190, 24, 0]);
gameZone("brittle", AR.brittle, [196, 0.05, 186, NORTH], [196, 20, 150]);
gameZone("tug", AR.tug, [300, TY + 0.2, 46, NORTH], [300, 30, 0]);
gameZone("marbles", AR.marbles, [300, 0.05, 192, NORTH], [300, 18, 150]);
gameZone("bridge", AR.bridge, [390, BY + 0.05, 58, NORTH], [390, 24, 0]);
gameZone("kite", AR.kite, [390, 0.05, 184, NORTH], [390, 22, 150]);
Z("lounge", [AR.lounge.x0, -5, AR.lounge.z0, AR.lounge.x1, 20, AR.lounge.z1], [260, 0.05, -94, SOUTH], [260, 8, -105], { name: AREAS.lounge.name, read: AREAS.lounge.read, dm: AREAS.lounge.dm });
Z("stairs", [SW.x0, -5, SW.z0, SW.x1, 30, SW.z1], [0, 0.05, -24, NORTH], [0, 20, -50], { name: AREAS.stairs.name, read: AREAS.stairs.read, dm: AREAS.stairs.dm });
Z("dorm", [-200, -50, -200, 600, 80, 400], [0, 0.05, 12, NORTH], [0, 16, 0], { name: AREAS.dorm.name, read: AREAS.dorm.read, dm: AREAS.dorm.dm, onEnter: () => W.setTimer(null) });

// ------------------------------------------------------------------ the game flow
function eliminate(n, why) { const before = S.left; S.left = Math.max(1, S.left - n); drawScreen(); if (why) W.toast(`${why} ${before - S.left} players eliminated. ${S.left} left.`, 4500); W.sound.boom(0.3); }
function enterGame(g) {
  S.game = Math.max(S.game, g.n);
  if (S.left > g.left + 5 && g.n > 1) { S.left = g.left + 5; drawScreen(); }
  W.card({ kicker: `Game ${g.n} · ${S.left} players`, title: g.name, read: g.read, body: [`<b>Rules:</b> ${g.rule}`, g.play ? `<i>${g.play}</i>` : ""], dm: S.deal ? "The back-room deal: this player knew what was coming. Give them advantage." : null });
}
W.interact({ kind: "door", zone: "dorm", label: "The big doors", pos: new THREE.Vector3(0, 0.05, -18.6), prompt: () => "Follow the staff out", use: () => W.fade(() => W.place(0, 0.05, -24, NORTH)) });
for (const d of doors) W.interact({ kind: "door", zone: "stairs", label: `Game ${d.g.n}`, pos: new THREE.Vector3(d.x, 0.05, d.z + 1.2), prompt: () => `Go through door ${d.g.n}: ${d.g.name}`, use: () => W.travel(W.zones.find((z) => z.id === d.g.id)) });
W.interact({ kind: "door", zone: "stairs", label: "The Guests' Lounge", pos: new THREE.Vector3(18, 0.05, -50), prompt: () => "A door marked STAFF ONLY", use: () => W.travel(W.zones.find((z) => z.id === "lounge")) });
for (const id of ["hen", "brittle", "tug", "marbles", "bridge", "kite", "lounge"]) { const z = W.zones.find((z) => z.id === id); W.interact({ kind: "door", zone: id, label: "Back to the dorm", pos: new THREE.Vector3(z.spawn[0] + 3, z.spawn[1], z.spawn[2]), prompt: () => "Back to the dormitory", use: () => afterGame() }); }
function afterGame() {
  W.fade(() => { W.place(0, 0.05, 12, NORTH); W.setTimer(null); });
  setTimeout(() => W.card({ kicker: `${S.left} players left`, title: "Back in the dorm", read: "The lights come up. Workers wheel in a cart of small meals, exactly one per player. A Manager stands under the screen. \"You may now vote on whether to continue.\"", body: [`<b>${RULES[1][0]}:</b> ${RULES[1][1]}`, `<b>${RULES[2][0]}:</b> ${RULES[2][1]}`],
    actions: [{ label: "Vote O: keep playing", fn: () => vote(true) }, { label: "Vote X: go home", fn: () => vote(false) }, { label: "Grab an extra meal (DEX 12)", roll: { mod: 0, dc: 12 }, onResult: (ok) => W.toast(ok ? "Nobody saw. You eat twice tonight." : "Someone saw. They'll remember.") }] }), 1100);
}
function vote(goOn) { S.votes++; const yes = goOn ? Math.random() < 0.6 : Math.random() < 0.4; W.toast(yes ? "The vote's close, but the games go on." : "The vote passes. Everyone goes home... for now. Most of them come back.", 5000); }

// ---- Stop & Go: the Hen sings, then turns. Move while it watches and you're out.
const hens = { phase: "idle", t: 0, watch: false, timer: 60 };
let notes = 0;
function startHen() { hens.phase = "sing"; hens.t = 3 + Math.random() * 2; hens.timer = 60; hens.watch = false; crowd1.forEach((c) => { c.out = false; c.f.root.rotation.set(0, NORTH, 0); c.f.root.position.z = c.z0; c.f.root.position.y = 0.05; c.f.root.visible = true; }); W.place(190, 0.05, 60, NORTH); W.toast("The Hen starts to sing. Run!"); }
const lastP = new THREE.Vector3();
W.every((dt) => {
  if (W.zone?.id !== "hen" && hens.phase !== "idle") { hens.phase = "idle"; W.setTimer(null); }
  if (W.zone?.id !== "hen" || hens.phase === "idle" || W.cardOpen) { lastP.copy(W.P.pos); return; }
  hens.timer -= dt; hens.t -= dt;
  W.setTimer(`Stop & Go ${Math.max(0, Math.ceil(hens.timer))}s · ${hens.watch ? "FREEZE" : "GO"}`);
  if (hens.phase === "sing" && (notes -= dt) < 0) { notes = 0.28; W.sound.blip(520 + ((Math.random() * 4) | 0) * 130, 0.08); }
  if (hens.t < 0) { hens.watch = !hens.watch; hens.phase = hens.watch ? "watch" : "sing"; hens.t = hens.watch ? 2.5 + Math.random() * 2 : 2 + Math.random() * 3.5; if (hens.watch) { W.sound.blip(180, 0.25); crowd1.forEach((c) => { if (!c.out && Math.random() < 0.12) { c.out = true; c.f.root.rotation.x = -PI / 2; c.f.root.position.y = 0.25; S.left = Math.max(1, S.left - 1); } }); drawScreen(); } }
  henHead.rotation.y += ((hens.watch ? PI : 0) - henHead.rotation.y) * (1 - Math.exp(-dt * 10)); henEyes.forEach((m) => (m.visible = hens.watch));
  crowd1.forEach((c) => { if (!c.out && !hens.watch && c.f.root.position.z > -44) c.f.root.position.z -= c.speed * dt * 4; });
  const p = W.P.pos, moved = Math.hypot(p.x - lastP.x, p.z - lastP.z) / Math.max(dt, 1e-3); lastP.copy(p);
  if (hens.watch && hens.phase === "watch" && moved > 0.6 && moved < 30 && Math.abs(henHead.rotation.y - PI) < 0.3) { hens.phase = "idle"; W.flash("#f00", 600); W.sound.boom(0.6); W.card({ kicker: "Stop & Go", title: "Eliminated", read: "The Hen's red eyes find you mid-step. There's a very loud noise.", actions: [{ label: "Try again", primary: true, fn: startHen }] }); }
  if (p.z < -44) { hens.phase = "idle"; W.setTimer(null); W.card({ kicker: "Stop & Go", title: "You made it", read: "You cross the red line and your legs give out. Behind you, the field is very quiet.", actions: [{ label: "Back to the dorm", primary: true, fn: () => { eliminate(Math.max(0, S.left - G("brittle").left - 5)); afterGame(); } }] }); }
  if (hens.timer <= 0) { hens.phase = "idle"; W.card({ kicker: "Stop & Go", title: "Time's up", read: "The music stops for good. Everyone still on the field is out.", actions: [{ label: "Try again", primary: true, fn: startHen }] }); }
});
W.interact({ kind: "boss", zone: "hen", label: "The wind-up Hen", pos: new THREE.Vector3(190, 0.05, 54), r: 3.5, prompt: () => (hens.phase === "idle" ? "Step up to the start line" : null), use: () => W.card({ kicker: "Game 1", title: "Stop & Go", body: [G("hen").rule, "<b>Controls:</b> move while the Hen sings. Stop completely when its head turns."], actions: [{ label: "Start the game", primary: true, fn: startHen }, { label: "Trip check (STR or DEX)", roll: { mod: 0, dc: 4 } }] }) });

// ---- Brittle: pick a tin, carve.
tins.forEach((t) => W.interact({ kind: "item", zone: "brittle", label: `${t.n} tin`, pos: t.t.position, prompt: () => `Pick the ${t.n.toLowerCase()} tin`, use: () => W.card({ kicker: "Game 2 · Brittle", title: t.n, read: `You open the tin. A ${t.n.toLowerCase()} is stamped into the honey brittle.`, body: ["Carve it out with the needle without cracking the outline."], actions: [{ label: "Carve (DEX save)", roll: { mod: 0, dc: t.dc }, onResult: (ok) => setTimeout(() => { if (ok) W.toast("It comes free in one piece. You're through."); else { W.flash("#f00", 500); W.toast("A hairline crack runs through the outline. A soldier walks over."); W.vox.shatterObject(t.t, { power: 2, up: 2, clumps: 0 }); } }, 900) }] }) }));

// ---- Tug of War: three pulls in a row.
let tugLean = 0;
W.interact({ kind: "boss", zone: "tug", label: "The rope", pos: new THREE.Vector3(300, TY + 0.2, 8), prompt: () => "Take up the rope", use: () => W.card({ kicker: "Game 3 · Tug of War", title: `Pull! (${S.tug}/3 in a row)`, body: [G("tug").rule], actions: [{ label: "Pull (1d10 + STR, beat 6)", roll: { mod: 0, dc: 6 }, onResult: (ok) => setTimeout(() => tugPull(ok), 800) }] }) });
function tugPull(ok) {
  S.tug = ok ? S.tug + 1 : 0; tugLean += ok ? 2 : -2; W.sound.clank();
  if (S.tug >= 3) { W.toast("One last heave. The other team goes over the edge. The blade comes down on the rope."); dropTeam(0); S.tug = 0; }
  else W.toast(ok ? `Good pull. ${S.tug} in a row.` : "They pull you back. Start again.");
}
function dropTeam(ti) { blade.position.y = TY + 1.4; teams[ti].forEach((f, i) => setTimeout(() => { const v = { y: TY + 0.2 }; const fall = (dt) => { v.y -= dt * 18; f.root.position.y = v.y; f.root.rotation.x += dt * 3; if (v.y < -5) { f.root.visible = false; W.updaters.splice(W.updaters.indexOf(fall), 1); } }; W.every(fall); }, i * 90)); W.vox.blast(300, TY, -10, 2.2, { clumps: 2, power: 5, up: 2, debris: 0.5 }); eliminate(10); }
W.every((dt) => { if (W.zone?.id !== "tug") return; const off = Math.sin(W.time * 6) * 0.05 + tugLean * 0.1; rope.position.z = off; teams.flat().forEach((f, i) => { if (f.root.position.y > 0) f.root.rotation.x = -0.25; }); });

// ---- Marbles: odd or even with your partner.
let mine = 10;
W.interact({ kind: "npc", zone: "marbles", label: "Your partner", pos: partner.root.position, prompt: () => (mine > 0 && mine < 20 ? "Play marbles with your partner" : null), use: () => marbles() });
function marbles() {
  W.card({ kicker: "Game 4 · Marbles", title: `You have ${mine} marbles`, read: "Your partner is an old man who keeps forgetting which house is his. He holds out a closed fist. \"Odd or even?\"", body: [G("marbles").rule],
    actions: [["Odd", 1], ["Even", 0]].map(([l, par]) => ({ label: l, fn: () => { const n = 1 + ((Math.random() * Math.min(10, 20 - mine)) | 0), win = n % 2 === par; mine = Math.max(0, Math.min(20, mine + (win ? n : -n))); W.sound.dice(); setTimeout(() => { if (mine >= 20) W.card({ kicker: "Marbles", title: "You win", read: "He opens his hand and drops the last marble into yours. \"I was never any good at this one,\" he says, and sits down on a doorstep that isn't his to wait for the soldier." }); else if (mine <= 0) W.card({ kicker: "Marbles", title: "You lose", read: "Your bag is empty. A soldier steps out of the alley." }); else marbles(); }, 300); W.toast(`He had ${n}. ${win ? "You win" : "You lose"} ${n}.`); } })) });
}

// ---- The Skylight Bridge: step forward, hope.
buildPanes();
W.every(() => {
  if (W.zone?.id !== "bridge") return; const p = W.P.pos;
  if (Math.abs(p.y - BY) > 0.2) return;
  for (const pn of panes) if (!pn.broken && pn.weak && p.x > pn.x0 && p.x < pn.x0 + 4 && p.z > pn.z0 && p.z < pn.z0 + 4) {
    pn.broken = true; pn.col.on = false; W.vox.shatterObject(pn.m, { power: 2, up: 1, clumps: 6, clumpCell: 0.5, life: 6 }); W.sound.boom(0.4); W.shake = 0.6; W.toast("The glass shatters under your feet."); S.left = Math.max(1, S.left - 1); drawScreen();
  }
  const prog = Math.max(0, Math.min(PANES, Math.floor((47 - p.z) / 5.5))); if (prog > S.bridge) S.bridge = prog;
  W.setTimer(`Skylight Bridge · pair ${Math.min(PANES, prog)}/${PANES}`);
});
W.interact({ kind: "lore", zone: "bridge", label: "The first pair of panels", pos: new THREE.Vector3(390, BY + 0.05, 50), prompt: () => "Look at the glass", use: () => W.card({ kicker: "Game 5", title: "The Skylight Bridge", body: [G("bridge").rule, "<b>Playable:</b> walk onto a panel. Tempered glass holds. The other kind doesn't."], actions: [{ label: "Reset the bridge (new panels)", fn: () => { buildPanes(); W.toast("Fresh glass. Fresh odds."); } }, { label: "Spot the tempered panel (WIS 17)", roll: { mod: 0, dc: 17 }, onResult: (ok) => ok && setTimeout(() => { const next = panes.find((p) => p.i === S.bridge && !p.weak); if (next) W.toast(`The ${next.side ? "right" : "left"} panel catches the light differently. Probably that one.`); }, 900) }] }) });

// ---- The Kite Game
W.interact({ kind: "boss", zone: "kite", label: "The other finalist", pos: finalists[1].root.position, prompt: () => "Square up", use: () => W.card({ kicker: "Game 6 · The Kite Game", title: "Attack or defend", body: [G("kite").rule], actions: [{ label: "Attack: reach the head (DEX vs 14)", roll: { mod: 0, dc: 14 } }, { label: "Defend: shove them out (STR vs 14)", roll: { mod: 0, dc: 14 } }, { label: "One lucky day", primary: true, fn: () => W.card({ kicker: "The end", title: RULES[4][0], read: "The rain stops. A Worker walks onto the court holding a plain black bank card on a tray.", body: [RULES[4][1]] }) }] }) });

// ------------------------------------------------------------------ DM panel
function dmPanel() {
  return `<p class="ow-muted">${S.left} players left · Game ${S.game || "—"} · Votes held ${S.votes} · Back-room deal ${S.deal ? "made" : "not made"}</p>
    <div class="ow-col">
      <button data-dm="rules">Read the special rules</button><button data-dm="after">End the game: meals and the vote</button>
      <button data-dm="cull">Eliminate 10 players</button><button data-dm="cull1">Eliminate 1 player</button>
      <button data-dm="staff">Staff stat blocks</button>
    </div>`;
}
const DM = {
  rules: () => W.card({ kicker: "Playground Rules", title: "Special rules", body: RULES.map(([t, b]) => `<b>${t}:</b> ${b}`) }), after: afterGame,
  cull: () => eliminate(10, "A soldier works down the line."), cull1: () => eliminate(1, "One shot."),
  staff: () => W.card({ kicker: "Staff", title: "Who runs the games", body: Object.values(STAFF).map((s) => `<b>${s.name}</b> · ${s.sub}<br>${s.read}`) }),
};

// ------------------------------------------------------------------ title and arrival
drawScreen();
W.paused = true;
W.cinematic = { t: 0, update(dt, cam) { this.t += dt; const a = this.t * 0.08; cam.position.set(Math.sin(a) * 14, 12 + Math.sin(this.t * 0.2), Math.cos(a) * 12); cam.lookAt(0, 9, 4); } };
W.place(0, 0.05, 12, NORTH, { cut: true });
W.start();
document.querySelector(".ow-premise").innerHTML = PREMISE.split("\n\n").map((p) => `<p>${p}</p>`).join("");
document.querySelector('[data-go="wake"]').onclick = () => {
  document.querySelector(".ow-intro").classList.add("gone"); W.sound.init();
  W.setPlayer(humanoid(PLAYER({ i: 11, style: "swept" })));
  const cam = W.camera, p0 = cam.position.clone(); let t = 0; const tgt = new THREE.Vector3(0, 1.7, 12);
  W.cinematic = { update(dt) {
    t += dt; const k = Math.min(1, t / 4), ee = k * k * (3 - 2 * k);
    cam.position.lerpVectors(p0, tgt, ee); cam.lookAt(0, 9 - ee * 6, -10);
    if (t > 4.1) { W.cinematic = null; W.paused = false; W.place(0, 0.05, 12, NORTH); W.startBlend(null, null); W.titleCard("Day 1", "The Dormitory"); setTimeout(() => W.toast(`You're player 218. ${S.left} players. One jar. Press J for the journal.`, 6500), 1500); }
  } };
};
window.OW = W; window.PR = S;
