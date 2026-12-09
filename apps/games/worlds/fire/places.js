// World on Fire: Smolder (the detailed opening city) and a landmark for every region on the world map.
import { canvas, tex, label, rng } from "../engine/tex.js";
import { humanoid, balloon, tank, boar, wisp } from "../engine/figures.js";
import { ground, SMOLDER, VOLCANOES, CENTERS } from "./terrain.js";

const T = (fn, w = 256, h = 384) => tex(canvas(w, h, fn), { repeat: false, nearest: false });
const F = "'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";

export function sigils() {
  const cinder = T((g, w, h) => {
    g.fillStyle = "#5a0e0a"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2a0605"; g.fillRect(0, h - 40, w, 40);
    g.strokeStyle = "#e0a828"; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, 150, 78, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#e0a828"; g.beginPath(); g.moveTo(w / 2, 82); g.bezierCurveTo(w / 2 + 60, 150, w / 2 + 40, 210, w / 2, 214); g.bezierCurveTo(w / 2 - 40, 210, w / 2 - 60, 150, w / 2 - 6, 120); g.bezierCurveTo(w / 2 - 10, 150, w / 2 + 6, 160, w / 2, 82); g.fill();
    g.fillStyle = "#e0a828"; for (let x = 10; x < w; x += 28) { g.beginPath(); g.moveTo(x, h - 40); g.lineTo(x + 14, h); g.lineTo(x + 28, h - 40); g.fill(); }
  });
  const rebel = T((g, w, h) => {
    g.fillStyle = "#123a2a"; g.fillRect(0, 0, w, h);
    const cols = ["#e8742a", "#4ac86a", "#4aa8e8", "#e8e8e0"];
    cols.forEach((c, i) => { const a = (i / 4) * Math.PI * 2 - Math.PI / 4; g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 34, 160 + Math.sin(a) * 34, 46, 0, Math.PI * 2); g.stroke(); });
    g.fillStyle = "#e8e8e0"; g.font = `bold 34px ${F}`; g.textAlign = "center"; g.fillText("RISE", w / 2, 330);
  });
  return { cinder, rebel };
}

function poster(title, line, bg, fg) {
  return T((g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = "#e0a828"; g.beginPath(); g.arc(w / 2, 140, 70, Math.PI, 0); g.fill();
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; g.fillRect(w / 2 + Math.cos(a) * 80 - 3, 140 + Math.sin(a) * 80 - 3, 6, 6); }
    g.fillStyle = fg; g.font = `bold 38px ${F}`; g.textAlign = "center"; g.fillText(title, w / 2, 250);
    g.font = `20px ${F}`; g.fillText(line, w / 2, 290);
    g.font = `12px ${F}`; g.fillText("BY ORDER OF THE PYROGUARD COUNCIL", w / 2, 360);
  });
}

export function buildPlaces(K, lava) {
  const { M, B, W, THREE } = K;
  const H = { npcs: {}, stones: {}, banners: {}, foes: [] };
  const G = ground, PI = Math.PI;
  const r = rng(7);
  const mat = (o) => W.mat(o);
  const S = { ...M,
    house: mat({ map: M.concrete.map, color: 0xb8a088, s: 3 }),
    roof: mat({ color: 0x5a2a20, rough: 0.8 }), roof2: mat({ color: 0x3a3430, rough: 0.8 }),
    cloth: [0x8a2a1a, 0x2a5a3a, 0xc89a2a, 0x3a4a7a, 0x7a3a5a].map((c) => mat({ color: c, rough: 0.95, side: THREE.DoubleSide })),
    bronze: mat({ color: 0x8a6a3a, metal: 0.7, rough: 0.4 }),
    gold: mat({ color: 0xc8962a, metal: 0.8, rough: 0.35 }),
    red: mat({ color: 0x7a1a14, rough: 0.7 }),
    ice: mat({ color: 0xcfe6f2, rough: 0.25, metal: 0.05 }),
    snow: mat({ color: 0xeef2f4, rough: 0.9 }),
    trunk: mat({ color: 0x4a3424, rough: 1 }), leaf: [0x2f6a2a, 0x3a7a32, 0x4a8a3a, 0x2a5a26].map((c) => mat({ color: c, rough: 0.9 })),
    burnt: mat({ color: 0x1a1614, rough: 1 }),
    rock: mat({ map: M.stone.map, color: 0x8a7a70, s: 6 }),
    slag: mat({ color: 0x2a3a10, emissive: 0xb8e040, ei: 0.9 }),
    furnace: mat({ color: 0x331100, emissive: 0xff7a1a, ei: 1.1, noShadow: true }),
    cabbage: mat({ color: 0x6aa83a, rough: 0.8 }),
    pale: mat({ color: 0xc8bca8, rough: 0.9 }),
    copper: mat({ color: 0xb87333, metal: 0.8, rough: 0.35 }),
    water: mat({ color: 0x0a3a4a, emissive: 0x40c8e8, ei: 0.9, noShadow: true }),
  };
  H.S = S;
  const sig = sigils(); H.sig = sig;
  // place a box standing on the ground at (x, z)
  const on = (x0, z0, x1, z1, h, m, o = {}) => { const y = o.y ?? Math.min(G(x0, z0), G(x1, z0), G(x0, z1), G(x1, z1), G((x0 + x1) / 2, (z0 + z1) / 2)) - (o.sink ?? 0.4); return B.box(x0, y, z0, x1, y + h + (o.sink ?? 0.4), z1, m, o); };
  const top = (x, z) => G(x, z);
  const person = (spec, x, z, yaw) => { const f = humanoid(spec); W.actor(f, x, top(x, z), z, yaw); return f; };
  const banner = (x, z, h = 7, face = 0, tx = sig.cinder) => {
    const y = top(x, z);
    B.box(x - 0.12, y - 0.3, z - 0.12, x + 0.12, y + h, z + 0.12, M.dark);
    B.box(x - 0.9, y + h - 0.15, z - 0.06, x + 0.9, y + h, z + 0.06, M.dark, { solid: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.15 }));
    m.position.set(x, y + h - 1.4, z + 0.1); m.rotation.y = face; W.scene.add(m);
    return m;
  };
  H.banner = banner;
  const C = SMOLDER, Y = C.y;

  // ============================================================ Smolder: Collections Plaza
  B.cyl(C.x, Y - 0.5, C.z, 22, 0.56, M.stone, { seg: 32, solid: false });
  W.addCollider(C.x - 15.5, Y - 0.5, C.z - 15.5, C.x + 15.5, Y + 0.06, C.z + 15.5);
  // phoenix statue
  B.box(C.x - 1.6, Y, C.z - 1.6, C.x + 1.6, Y + 2.2, C.z + 1.6, M.stone); B.box(C.x - 1.8, Y + 2.2, C.z - 1.8, C.x + 1.8, Y + 2.5, C.z + 1.8, S.bronze);
  B.box(C.x - 0.6, Y + 2.6, C.z - 0.5, C.x + 0.6, Y + 4.4, C.z + 0.5, S.bronze, { solid: false });
  B.geo(new THREE.ConeGeometry(0.6, 1.6, 5), S.bronze, { pos: [C.x, Y + 5, C.z - 0.6], rot: [-1.1, 0, 0] });
  for (const s of [-1, 1]) B.geo(new THREE.BoxGeometry(3.4, 0.2, 1.4), S.bronze, { pos: [C.x + s * 1.9, Y + 4.8, C.z], rot: [0, 0, s * 0.55] });
  B.geo(new THREE.BoxGeometry(0.5, 0.3, 2.4), S.bronze, { pos: [C.x, Y + 3.2, C.z + 1.2], rot: [0.6, 0, 0] });
  // tax table
  B.box(C.x - 3, Y, C.z - 12, C.x + 3, Y + 0.95, C.z - 10.8, M.wood);
  B.box(C.x - 3.2, Y + 0.95, C.z - 12.2, C.x + 3.2, Y + 1.0, C.z - 10.6, S.red, { solid: false });
  B.box(C.x - 2.2, Y + 1.0, C.z - 11.8, C.x - 1.2, Y + 1.25, C.z - 11.1, S.gold, { solid: false });
  B.box(C.x + 1, Y + 1.0, C.z - 11.9, C.x + 2.4, Y + 1.5, C.z - 11.1, M.wood, { solid: false });
  H.npcs.scribe = person({ skin: 0xd8a47c, hair: 0x111111, style: "topknot", top: 0x8a6a1a, robe: 0x7a1a14, pants: 0x3a1a10, accent: 0xd8a020, prop: "scroll" }, C.x, C.z - 13.2, 0);
  H.npcs.t1 = person({ skin: 0xd8a47c, helmet: 0x3a3a3a, visor: 0xff5a1a, top: 0x4a4a4a, pauldrons: 0x7a1a14, pants: 0x2a2a2a, build: "big", prop: "rifle", accent: 0x7a1a14 }, C.x - 4.5, C.z - 12, 0.3);
  H.npcs.t2 = person({ skin: 0xd8a47c, helmet: 0x3a3a3a, visor: 0xff5a1a, top: 0x4a4a4a, pauldrons: 0x7a1a14, pants: 0x2a2a2a, build: "big", prop: "rifle", accent: 0x7a1a14 }, C.x + 4.5, C.z - 12, -0.3);
  const folk = [0x6a5a3a, 0x4a5a3a, 0x5a4a5a, 0x7a6a4a, 0x3a4a4a, 0x6a4a3a, 0x5a5a4a];
  for (let i = 0; i < 7; i++) person({ skin: [0xe0b090, 0xc89a72, 0xa8784e, 0x8a5a3a][i % 4], hair: [0x1a1410, 0x3a2a1a, 0x6a6a6a][i % 3], style: ["crop", "long", "bald", "topknot"][i % 4], top: folk[i], pants: 0x3a3026, accent: 0x5a4a3a }, C.x + (i % 2 ? 0.3 : -0.3), C.z - 8.5 + i * 1.3, PI);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2 + PI / 8; banner(C.x + Math.cos(a) * 19, C.z + Math.sin(a) * 19, 8, -a + PI / 2); }
  K.lamp(C.x, Y + 7.5, C.z - 11.4, 0xffb060, 24, 14);

  // ============================================================ Smolder: Foundry Row (east)
  H.stacks = [];
  for (const [i, z] of [[0, -24], [1, -4], [2, 16]]) {
    const x0 = -128, x1 = -110;
    on(x0, z, x1, z + 14, 9, M.metal);
    on(x0 - 0.2, z - 0.2, x1 + 0.2, z + 14.2, 0.6, M.dark, { y: Y + 9, sink: 0 });
    B.box(x0 - 0.05, Y + 0.4, z + 4, x0, Y + 4, z + 10, S.furnace, { solid: false });
    W.light(x0 - 2, Y + 2.5, z + 7, 0xff7a2a, 60, 16, (t) => 0.8 + 0.2 * Math.sin(t * 7 + i * 2) * Math.sin(t * 2.3));
    for (const sz of [z + 3, z + 11]) { B.cyl(x1 - 3, Y + 9.6, sz, 1.2, 14, M.dark, { seg: 10 }); H.stacks.push([x1 - 3, Y + 24, sz]); }
    for (let k = 0; k < 3; k++) B.box(x0 - 7 + k * 0.1, Y, z + 1 + k * 0.2, x0 - 4 + k * 0.1, Y + 0.3 + k * 0.3, z + 3.5 + k * 0.2, M.steel);
    B.box(x0 - 4, Y, z + 6, x0 - 3, Y + 0.9, z + 7, M.dark);
    H.npcs["slave" + i] = person({ skin: [0xc89a72, 0xa8784e, 0xe0b090][i], hair: 0x2a2018, style: "crop", top: 0x5a4a3a, pants: 0x3a3026, collar: 0x40c0ff, prop: "chains", accent: 0x3a3026 }, x0 - 3.5, z + 8, EAST());
    H.npcs["over" + i] = person({ skin: 0xd8a47c, helmet: 0x3a3a3a, visor: 0xff5a1a, top: 0x4a4a4a, pauldrons: 0x7a1a14, pants: 0x2a2a2a, build: "big", prop: "rifle", accent: 0x7a1a14 }, x0 - 8, z + 11, -PI / 2 - 0.4);
  }
  // the slag heap (radiation)
  B.geo(new THREE.ConeGeometry(4, 3, 7), S.slag, { pos: [-102, Y + 1.3, 26], solid: true });
  H.slag = new THREE.Vector3(-102, Y, 26);
  for (let z = -26; z < 34; z += 6) B.box(-106.5, Y + 4.5, z, -105.5, Y + 5.2, z + 5.5, M.pipe, { solid: false });
  for (let z = -26; z < 34; z += 12) B.box(-106.4, Y, z, -105.6, Y + 4.5, z + 0.6, M.steel);

  // ============================================================ Smolder: market (west) and Greenleaf Cabbage Co.
  for (let i = 0; i < 8; i++) {
    const x = -198 + (i % 2) * 12, z = -21 + Math.floor(i / 2) * 11, cm = S.cloth[i % 5];
    for (const [dx, dz] of [[0, 0], [4, 0], [0, 3], [4, 3]]) B.box(x + dx - 0.08, Y, z + dz - 0.08, x + dx + 0.08, Y + 2.6, z + dz + 0.08, M.wood, { solid: false });
    B.geo(new THREE.BoxGeometry(4.6, 0.08, 3.8), cm, { pos: [x + 2, Y + 2.75, z + 1.5], rot: [0.12, 0, 0] });
    B.box(x + 0.2, Y, z + 0.1, x + 3.8, Y + 0.9, z + 1.1, M.wood);
    for (let k = 0; k < 4; k++) B.box(x + 0.4 + k * 0.85, Y + 0.9, z + 0.3, x + 0.9 + k * 0.85, Y + 1.2 + r() * 0.2, z + 0.8, [S.cabbage, S.copper, M.rust, S.pale][(i + k) % 4], { solid: false });
  }
  B.box(-186.4, Y + 0.9, -9.7, -185.6, Y + 1.4, -9.2, S.copper, { solid: false });
  H.npcs.michigan = new THREE.Vector3(-184, Y, -8.2);
  // the warehouse
  on(-214, -44, -196, -30, 7, M.metal);
  B.box(-214.2, Y + 7, -44.2, -195.8, Y + 7.6, -29.8, S.roof2, { solid: false });
  K.sign(label("GREENLEAF CABBAGE CO.", { w: 768, h: 128, bg: "#1e3a1a", fg: "#c8f0a0", font: `bold 64px ${F}` }), -205, Y + 5.6, -29.95, 9, 1.4, "+z", 0.6);
  B.box(-201, Y, -27, -197, Y + 1.2, -24.6, M.wood);
  for (let k = 0; k < 9; k++) B.geo(new THREE.IcosahedronGeometry(0.42, 0), S.cabbage, { pos: [-200.5 + (k % 3) * 1.2, Y + 1.5 + Math.floor(k / 3) * 0.15, -26.4 + Math.floor(k / 3) * 0.7] });
  for (const dx of [-201.4, -196.6]) B.cyl(dx, Y + 0.5, -25.8, 0.5, 0.3, M.wood, { axis: "z", seg: 10 });
  H.npcs.boomey = new THREE.Vector3(-203, Y, -26);

  // ============================================================ Smolder: the Ember garrison (north)
  const gz0 = -78, gz1 = -46, gx0 = -184, gx1 = -136;
  K.wallRun("x", gz1 - 0.6, gz1, gx0, gx1, Y, Y + 5, M.dark, [[-163, -157, 4.2]]);
  K.wallRun("x", gz0, gz0 + 0.6, gx0, gx1, Y, Y + 5, M.dark);
  K.wallRun("z", gx0, gx0 + 0.6, gz0, gz1, Y, Y + 5, M.dark); K.wallRun("z", gx1 - 0.6, gx1, gz0, gz1, Y, Y + 5, M.dark);
  for (const x of [gx0, gx1 - 2]) for (const z of [gz0, gz1 - 2]) B.box(x, Y, z, x + 2, Y + 7, z + 2, M.dark);
  on(-180, -74, -160, -62, 6, S.house); B.box(-180.4, Y + 6, -74.4, -159.6, Y + 6.4, -61.6, S.roof, { solid: false });
  on(-150, -74, -140, -60, 8, M.metal);
  banner(-163.5, -45.4, 9, 0); banner(-156.5, -45.4, 9, 0); banner(-170, -70, 10, 0); banner(-145, -55, 10, 0);
  const tk = tank(); W.actor(tk, -152, Y, -52, PI); H.tank = tk;
  const moored = balloon(); W.actor(moored, -168, Y + 10, -52, 0);
  for (let i = 0; i < 4; i++) B.box(-168.05, Y, -52.05, -167.95, Y + 12, -51.95, M.dark, { solid: false });
  H.npcs.athari = new THREE.Vector3(-160, Y, -42.5);
  K.sign(label("PYROGUARD ORDERS", { w: 512, h: 96, bg: "#3a0a08", fg: "#e0a828", font: `bold 54px ${F}` }), -152, Y + 3, -45.38, 2.6, 0.5, "+z", 0.6);
  K.sign(poster("WORK IS LOYALTY", "Production up. Doubts down.", "#5a0e0a", "#f2e6d0"), -152, Y + 1.6, -45.37, 1.2, 1.8, "+z", 0.3);

  // ============================================================ Smolder: medic tent (south-east) and houses
  const tx = -134, tz = 30;
  B.geo(new THREE.BoxGeometry(12, 0.15, 6), S.pale, { pos: [tx, Y + 3.4, tz - 2.3], rot: [0.55, 0, 0] });
  B.geo(new THREE.BoxGeometry(12, 0.15, 6), S.pale, { pos: [tx, Y + 3.4, tz + 2.3], rot: [-0.55, 0, 0] });
  for (const dx of [-5.5, 5.5]) B.box(tx + dx - 0.1, Y, tz - 0.1, tx + dx + 0.1, Y + 4.6, tz + 0.1, M.wood, { solid: false });
  for (let k = 0; k < 3; k++) B.box(tx - 4 + k * 3.2, Y, tz - 1.6, tx - 2.4 + k * 3.2, Y + 0.6, tz + 1.6, S.pale);
  W.actor(Object.assign(humanoid({ skin: 0xd8a47c, top: 0x4a4a4a, pants: 0x2a2a2a, accent: 0x7a1a14, style: "crop" }), {}), tx - 0.8, Y + 0.7, tz, 0).root.rotation.x = -PI / 2;
  H.npcs.gon = new THREE.Vector3(tx + 1.5, Y, tz + 2.4);
  K.lamp(tx, Y + 4, tz, 0xffe0b0, 14, 8);
  const busy = [[-138, -60, -100, -26], [-215, -50, -190, 30], [-186, -80, -134, -42], [-142, 20, -124, 40], [-176, -16, -144, 16]];
  let houses = 0;
  for (let i = 0; i < 300 && houses < 70; i++) {
    const a = r() * PI * 2, d = 30 + r() * 40, x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d;
    if ([0, PI / 2, PI, -PI / 2, PI * 2].some((ra) => Math.abs(Math.atan2(Math.sin(a - ra), Math.cos(a - ra))) < 0.12)) continue;
    const w = 4 + r() * 3, dd = 4 + r() * 3;
    if (busy.some(([a0, b0, a1, b1]) => x + w > a0 && x < a1 && z + dd > b0 && z < b1)) continue;
    const ht = 3 + r() * 2.5;
    on(x, z, x + w, z + dd, ht, S.house);
    B.box(x - 0.35, Y + ht, z - 0.35, x + w + 0.35, Y + ht + 0.5, z + dd + 0.35, r() < 0.5 ? S.roof : S.roof2, { solid: false });
    B.box(x + w * 0.3, Y + ht + 0.5, z + dd * 0.3, x + w * 0.7, Y + ht + 1.1, z + dd * 0.7, r() < 0.5 ? S.roof : S.roof2, { solid: false });
    houses++;
  }
  for (const [x, z, t] of [[-176, 18, "DOUBT IS DISLOYALTY"], [-142, -18, "THE PHOENIX PROVIDES"]]) K.sign(poster(t.split(" ").slice(0, 2).join(" "), t, "#2a0605", "#f2e6d0"), x, Y + 2, z, 1.4, 2.1, "+x", 0.3);
  for (const [x, z] of [[-160, 20], [-160, -20], [-140, 0], [-180, 0], [-148, -36], [-176, 36]]) K.lamp(x, Y + 4.5, z, 0xffb060, 22, 14);
  for (const [x, z] of [[-160, 20], [-160, -20], [-140, 0], [-180, 0], [-148, -36], [-176, 36]]) B.box(x - 0.1, Y, z - 0.1, x + 0.1, Y + 4.5, z + 0.1, M.dark, { solid: false });

  // ============================================================ Shina's volcano and cave
  const [vx, vz] = VOLCANOES[3];
  const cx = -208, cz = -40, cy = top(cx, cz);
  B.box(cx - 3, cy - 1, cz - 5, cx + 3, cy + 5, cz - 3.5, S.rock); B.box(cx - 3, cy - 1, cz + 3.5, cx + 3, cy + 5, cz + 5, S.rock);
  B.box(cx - 3, cy + 3.6, cz - 3.5, cx + 3, cy + 5.2, cz + 3.5, S.rock);
  B.box(cx - 10, cy - 1, cz - 5, cx - 3, cy + 6, cz + 5, S.rock);
  const lavaPool = new THREE.Mesh(new THREE.CircleGeometry(1.6, 16), lava); lavaPool.rotation.x = -PI / 2; lavaPool.position.set(cx - 1.5, cy + 0.08, cz); W.scene.add(lavaPool);
  W.light(cx - 1, cy + 1.5, cz, 0xff6a1a, 40, 12, (t) => 0.8 + 0.2 * Math.sin(t * 5));
  H.npcs.shina = new THREE.Vector3(cx + 4.5, top(cx + 4.5, cz), cz + 1);
  for (const [x, z, rr, ht, cr] of VOLCANOES) {
    const y = top(x, z) + 0.6, m = new THREE.Mesh(new THREE.CircleGeometry(cr * 0.85, 24), lava);
    m.rotation.x = -PI / 2; m.position.set(x, y, z); W.scene.add(m);
    W.light(x, y + 6, z, 0xff5a1a, 120, 60);
    K.emitter({ at: [x, y + 2, z], box: [cr, 1, cr], count: 30, life: 8, vel: [1.5, 5, 0], spread: 1.5, size: 16, color: 0x2a1a14, opacity: 0.55, grow: 2 });
  }

  // ============================================================ Igni
  const stone = (id, x, z) => { const y = top(x, z); B.box(x - 0.8, y - 0.5, z - 0.5, x + 0.8, y + 3.4, z + 0.5, S.rock); B.box(x - 0.6, y + 2.6, z - 0.52, x + 0.6, y + 3.0, z - 0.5, M.seam, { solid: false }); H.stones[id] = new THREE.Vector3(x, y, z - 1.2); H.banners[id] = banner(x + 2.5, z, 6, 0); };
  stone("smolder", C.x - 12, C.z + 9);
  stone("igni", -262, -60);
  // ============================================================ Thunderbluff
  const tbx = -50, tbz = -100;
  stone("thunderbluff", tbx - 6, tbz + 6);
  H.rods = [];
  for (const [dx, dz] of [[14, -16], [22, 8], [-6, -26], [6, 22]]) {
    const x = tbx + dx, z = tbz + dz, y = top(x, z);
    B.box(x - 0.5, y - 0.5, z - 0.5, x + 0.5, y + 22, z + 0.5, M.dark);
    for (let k = 0; k < 4; k++) B.cyl(x, y + 4 + k * 4.5, z, 1.1, 0.5, S.copper, { seg: 10 });
    B.box(x - 0.15, y + 22, z - 0.15, x + 0.15, y + 26, z + 0.15, S.copper, { solid: false });
    H.rods.push(new THREE.Vector3(x, y + 26, z));
  }
  { const x = tbx + 4, z = tbz - 4, y = top(x, z);
    for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) B.box(x + dx - 0.12, y, z + dz - 0.12, x + dx + 0.12, y + 4, z + dz + 0.12, M.dark);
    for (let k = -3; k <= 3; k += 0.75) { B.box(x + k - 0.04, y, z - 3.04, x + k + 0.04, y + 4, z - 2.96, M.dark, { solid: false }); B.box(x + k - 0.04, y, z + 2.96, x + k + 0.04, y + 4, z + 3.04, M.dark, { solid: false }); B.box(x - 3.04, y, z + k - 0.04, x - 2.96, y + 4, z + k + 0.04, M.dark, { solid: false }); }
    W.addCollider(x - 3.1, y, z - 3.1, x + 3.1, y + 4, z + 3.1);
    B.box(x - 3.2, y + 4, z - 3.2, x + 3.2, y + 4.3, z + 3.2, M.dark, { solid: false });
    B.box(x - 0.6, y, z - 0.6, x + 0.6, y + 1.2, z + 0.6, M.metal, { solid: false }); B.box(x - 0.6, y + 1.2, z + 0.3, x + 0.6, y + 2.6, z + 0.6, M.metal, { solid: false });
    B.cyl(x, y + 2.6, z, 0.5, 1.2, S.copper, { seg: 8 });
    H.cage = new THREE.Vector3(x - 3.6, y, z);
    W.light(x, y + 3, z, 0x80b0ff, 30, 10, (t) => (Math.sin(t * 17) > 0.3 ? 1 : 0.2));
  }
  // ============================================================ Burning Vitality
  const [fx, fz] = CENTERS.vitality;
  stone("vitality", fx + 18, fz - 30);
  for (let i = 0; i < 360; i++) {
    const a = r() * PI * 2, d = Math.sqrt(r()) * 95, x = fx + Math.cos(a) * d, z = fz + Math.sin(a) * d, y = top(x, z);
    if (y < 1.5 || Math.hypot(x - (fx + 10), z - (fz - 6)) < 14) continue;
    const scar = Math.hypot(x - (fx - 40), z - (fz + 20)) < 26, h = 3 + r() * 4;
    B.box(x - 0.3, y - 0.3, z - 0.3, x + 0.3, y + h, z + 0.3, scar ? S.burnt : S.trunk, { tag: "far" });
    if (!scar) { const lm = S.leaf[i % 4], w = 1.6 + r() * 1.6; B.box(x - w, y + h - 0.6, z - w, x + w, y + h + 1.6, z + w, lm, { solid: false }); B.box(x - w * 0.6, y + h + 1.6, z - w * 0.6, x + w * 0.6, y + h + 2.6, z + w * 0.6, lm, { solid: false }); }
  }
  H.grove = new THREE.Vector3(fx + 10, top(fx + 10, fz - 6), fz - 6);
  // ============================================================ Searing Pig
  const [px, pz] = CENTERS.pig, py = top(px, pz);
  stone("pig", px - 14, pz - 10);
  for (let i = 0; i < 9; i++) { const x = px - 20 + (i % 3) * 14 + r() * 3, z = pz - 4 + Math.floor(i / 3) * 12 + r() * 3; if (Math.abs(x - px) < 6 && Math.abs(z - pz - 8) < 6) continue; on(x, z, x + 6, z + 5, 3.5, S.house); B.box(x - 0.3, top(x, z) + 3.5, z - 0.3, x + 6.3, top(x, z) + 4, z + 5.3, S.roof, { solid: false }); B.cyl(x + 4.5, top(x, z) + 4, z + 1, 0.4, 2.2, M.dark, { seg: 6 }); K.emitter({ at: [x + 4.5, top(x, z) + 6.5, z + 1], box: [0.4, 0.3, 0.4], count: 14, life: 4, vel: [0.6, 2, 0], spread: 0.4, size: 3, color: 0x3a3230, opacity: 0.4, grow: 2 }); }
  const pen = [px - 4, pz + 4, px + 8, pz + 14];
  K.wallRun("x", pen[1], pen[1] + 0.15, pen[0], pen[2], py, py + 1.1, M.wood); K.wallRun("x", pen[3] - 0.15, pen[3], pen[0], pen[2], py, py + 1.1, M.wood);
  K.wallRun("z", pen[0], pen[0] + 0.15, pen[1], pen[3], py, py + 1.1, M.wood); K.wallRun("z", pen[2] - 0.15, pen[2], pen[1], pen[3], py, py + 1.1, M.wood);
  H.boars = [];
  for (let i = 0; i < 6; i++) { const b = boar(); W.actor(b, pen[0] + 2 + r() * 8, top(px, pz + 9), pen[1] + 2 + r() * 6, r() * 6); b.home = pen; b.tgt = null; H.boars.push(b); }
  H.npcs.butcher = person({ skin: 0xe0b090, style: "bald", beard: 0x5a3a1a, top: 0xd8c8b0, robe: 0x8a2a1a, pants: 0x3a2a1a, build: "round", accent: 0x5a3a1a }, px + 10, pz + 2, PI / 2 + 0.6);
  banner(px - 6, pz - 8, 8, 0); banner(px + 10, pz - 8, 8, 0);
  // ============================================================ Torchlight Vault
  const [vlx, vlz] = CENTERS.vault;
  stone("vault", vlx - 34, vlz - 14);
  const cxv = vlx - 18, cyv = top(cxv, vlz);
  B.box(cxv, cyv - 2, vlz - 30, cxv + 12, cyv + 22, vlz - 3, S.rock); B.box(cxv, cyv - 2, vlz + 3, cxv + 12, cyv + 22, vlz + 30, S.rock);
  B.box(cxv, cyv + 4, vlz - 3, cxv + 12, cyv + 22, vlz + 3, S.rock);
  B.box(cxv + 12, cyv - 2, vlz - 30, cxv + 30, cyv + 22, vlz + 30, S.rock);
  B.box(cxv + 0.6, cyv - 0.5, vlz - 3, cxv + 12, cyv, vlz + 3, M.wood);
  for (const z of [vlz - 2.6, vlz + 2.2]) for (let y = 0.4; y < 3.6; y += 0.8) B.box(cxv + 2, cyv + y, z, cxv + 11, cyv + y + 0.06, z + 0.4, M.wood, { solid: false });
  for (const z of [vlz - 2.6, vlz + 2.2]) for (let x = cxv + 2.2; x < cxv + 11; x += 0.35) B.box(x, cyv + 0.47, z + 0.05, x + 0.25, cyv + 0.47 + 0.3 + (x % 0.7) * 0.2, z + 0.35, [S.red, S.pale, S.gold, M.rust][Math.floor(x * 3) % 4], { solid: false });
  B.box(cxv + 9.6, cyv, vlz - 0.6, cxv + 10.6, cyv + 1.1, vlz + 0.6, S.gold);
  K.lamp(cxv + 6, cyv + 3.8, vlz, 0xffc060, 30, 10);
  H.vaultDoor = K.door(cxv - 0.6, cyv - 0.5, vlz - 3, cxv + 0.6, cyv + 4, vlz + 3, S.rock, [0, 0, 1], { locked: true, speed: 0.5 });
  H.vaultDoorPos = new THREE.Vector3(cxv - 1.6, cyv, vlz);
  H.tome = new THREE.Vector3(cxv + 9, cyv, vlz);
  // ============================================================ Firestorm Palace
  const [pcx, pcz] = CENTERS.palace, pcy = top(pcx, pcz);
  stone("palace", pcx - 40, pcz + 6);
  const tiers = [[24, 6, S.red], [17, 6, S.gold], [11, 6, S.red], [6, 5, S.gold]];
  let ty = pcy;
  tiers.forEach(([hw, h, m], i) => {
    B.box(pcx - hw + 4, ty, pcz - hw, pcx + hw + 4, ty + h, pcz + hw, i % 2 ? S.house : m);
    B.box(pcx - hw + 2.6, ty + h, pcz - hw - 1.4, pcx + hw + 5.4, ty + h + 0.6, pcz + hw + 1.4, S.roof, { solid: false });
    ty += h + 0.6;
  });
  for (let i = 0; i < 16; i++) B.box(pcx - 20 - 16 + i, pcy, pcz - 3, pcx - 19 - 16 + i + 0.0, pcy + (i + 1) * 0.37, pcz + 3, M.stone);
  for (const dz of [-6, 6]) for (let x = pcx - 70; x < pcx - 24; x += 10) {
    const y = top(x, pcz + dz); B.box(x - 0.5, y - 0.3, pcz + dz - 0.5, x + 0.5, y + 2.2, pcz + dz + 0.5, M.dark);
    K.emitter({ at: [x, y + 2.6, pcz + dz], box: [0.6, 0.2, 0.6], count: 14, life: 0.9, vel: [0, 3, 0], spread: 0.5, size: 1.6, color: 0xff8a2a, opacity: 0.9, additive: true, grow: 0.6 });
    W.light(x, y + 3, pcz + dz, 0xff8a3a, 30, 12, (t) => 0.8 + 0.2 * Math.sin(t * 9 + x));
  }
  for (const dz of [-4, 4]) person({ skin: 0xd8a47c, helmet: 0x3a3a3a, visor: 0xff5a1a, top: 0x4a4a4a, pauldrons: 0x7a1a14, pants: 0x2a2a2a, build: "big", prop: "rifle", accent: 0x7a1a14 }, pcx - 38, pcz + dz, -PI / 2);
  banner(pcx - 30, pcz - 10, 12, 0); banner(pcx - 30, pcz + 10, 12, 0);
  H.dynasty = new THREE.Vector3(pcx - 37, top(pcx - 37, pcz), pcz);
  // ============================================================ Frostfire
  const [ffx, ffz] = CENTERS.frostfire;
  stone("frostfire", ffx + 10, ffz + 18);
  H.geysers = [];
  for (const [dx, dz] of [[0, 0], [22, -14], [-20, -8], [8, 24], [-14, 20]]) {
    const x = ffx + dx, z = ffz + dz, y = top(x, z);
    B.cyl(x, y - 0.4, z, 2.6, 0.5, M.stone, { seg: 14 });
    B.cyl(x, y + 0.06, z, 1.9, 0.05, S.water, { seg: 14 });
    const e = K.emitter({ at: [x, y + 0.5, z], box: [1, 0.2, 1], count: 50, life: 2.2, vel: [0, 14, 0], spread: 2, gravity: 6, size: 2.4, color: 0xdff4ff, opacity: 0.5, grow: 1.6, off: true });
    K.emitter({ at: [x, y + 0.3, z], box: [2.5, 0.2, 2.5], count: 12, life: 4, vel: [0, 1.4, 0], spread: 0.3, size: 3, color: 0xe8f4ff, opacity: 0.2, grow: 2 });
    H.geysers.push({ e, t: r() * 8 });
  }
  // ============================================================ Heated Springs
  const [hsx, hsz] = CENTERS.springs;
  stone("springs", hsx - 30, hsz + 34);
  H.slabs = [];
  for (let ix = -6; ix < 6; ix++) for (let iz = -6; iz < 6; iz++) {
    const x0 = hsx + ix * 8, z0 = hsz + iz * 8;
    if (Math.hypot(x0 + 4 - hsx, z0 + 4 - hsz) > 46) continue;
    const col = B.box(x0 + 0.05, -1.2, z0 + 0.05, x0 + 7.95, 1.4, z0 + 7.95, S.ice, { solid: true });
    H.slabs.push({ x0, z0, col });
  }
  H.huts = [];
  for (const [dx, dz] of [[-14, -10], [10, -16], [16, 8], [-8, 16], [-22, 6], [2, -2]]) {
    const x = hsx + dx, z = hsz + dz;
    B.geo(new THREE.SphereGeometry(3, 10, 6, 0, PI * 2, 0, PI / 2), S.snow, { pos: [x, 1.4, z], solid: true });
    B.box(x - 0.8, 1.4, z + 2.4, x + 0.8, 2.8, z + 3.6, S.snow, { solid: false });
    B.box(x - 0.55, 1.4, z + 3.58, x + 0.55, 2.5, z + 3.62, M.black, { solid: false });
    H.huts.push([x, z]);
  }
  for (const [dx, dz] of [[-2, 12], [12, -4], [-16, -20]]) {
    const x = hsx + dx, z = hsz + dz;
    B.cyl(x, 1.38, z, 2.4, 0.05, S.water, { seg: 16 });
    K.emitter({ at: [x, 1.6, z], box: [3, 0.2, 3], count: 18, life: 3.5, vel: [0, 1.6, 0], spread: 0.4, size: 3.2, color: 0xe8f4ff, opacity: 0.22, grow: 2 });
  }
  H.elder = new THREE.Vector3(hsx + 4, 1.4, hsz + 2);
  // ============================================================ Ruins of the Wind Temple
  const ax = 66, az = 262, ay = top(ax, az);
  stone("air", ax - 12, az + 12);
  B.box(ax - 10, ay - 1, az - 10, ax + 10, ay + 0.8, az + 10, M.stone);
  for (const [dx, dz, h] of [[-8, -8, 9], [8, -8, 4], [-8, 8, 6], [8, 8, 2.5], [0, -9, 3]]) B.box(ax + dx - 0.9, ay + 0.8, az + dz - 0.9, ax + dx + 0.9, ay + 0.8 + h, az + dz + 0.9, S.pale);
  B.box(ax - 9, ay + 9.8, az - 9, ax - 1, ay + 10.6, az - 7, S.pale, { solid: false });
  for (let i = 0; i < 7; i++) B.geo(new THREE.BoxGeometry(1.6 + r(), 0.5, 1 + r()), S.pale, { pos: [ax - 4 + r() * 10, ay + 1.0, az - 4 + r() * 10], rot: [r() * 0.4, r() * 3, r() * 0.4] });
  B.cyl(ax + 2, ay + 0.8, az + 2, 2.2, 12, S.pale, { seg: 8, solid: true });
  B.geo(new THREE.ConeGeometry(3, 3, 8), S.roof2, { pos: [ax + 2, ay + 14.3, az + 2], rot: [0.2, 0, 0.15] });
  H.flags = [];
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), new THREE.MeshStandardMaterial({ color: [0xd8902a, 0xe8d8a8, 0x4aa8e8, 0xc84a2a, 0x6ab84a][i % 5], side: THREE.DoubleSide })); m.position.set(ax - 9 + i * 1.6, ay + 6 - Math.abs(i - 4.5) * 0.4, az - 8); W.scene.add(m); H.flags.push(m); }
  B.box(ax - 9, ay + 0.8, az - 8.1, ax + 7, ay + 0.9, az - 7.9, M.wood, { solid: false });

  // ============================================================ causeways
  const deck = (x0, z0, x1, z1) => { B.box(x0, -2, z0, x1, 1.0, z1, M.stone, { s: 3 }); for (const zz of (z1 - z0 > x1 - x0 ? [] : [z0, z1])) K.rail("x", zz, x0, x1, 1.0); for (const xx of (z1 - z0 > x1 - x0 ? [x0, x1] : [])) K.rail("z", xx, z0, z1, 1.0); };
  deck(-40, 97, 128, 104);
  for (let x = -30; x < 126; x += 14) B.box(x, -14, 98, x + 2, -2, 103, M.stone, { solid: false });
  deck(-2, 186, 5, 242); deck(-2, 236, 34, 243);
  H.customs = new THREE.Vector3(44, 1.0, 100.5);
  B.box(40, 1.0, 96, 48, 5, 97, M.dark); B.box(40, 1.0, 104, 48, 5, 105, M.dark); B.box(40, 5, 96, 48, 5.6, 105, S.red, { solid: false });
  banner(44, 95.6, 8, 0);
  return H;
}

function EAST() { return -Math.PI / 2; }
