// Frost Camp: an original idle-arcade survival parody of the frozen-camp mobile ads.
// All models are built from primitives in art.js; every sound is synthesised by AdKit.sfx.
import * as THREE from "three";
import * as A from "./art.js";

const AK = window.AdKit, SFX = AK.sfx;
const QS = new URLSearchParams(location.search), DEBUG = QS.get("debug") === "1";
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hyp = Math.hypot;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const angOf = (x, z) => Math.atan2(x, z);
const pick = a => a[(Math.random() * a.length) | 0];
function seeded(s) { return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const SRGB = t => { t.colorSpace = THREE.SRGBColorSpace; return t; };

// ------------------------------------------------------------------ renderer (created once, reused everywhere)
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const cvs = renderer.domElement;
cvs.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none";
AK.view.appendChild(cvs);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 9 / 16, 1, 320);
let VW = 360, VH = 640, camDist = 46;
const PITCH = 52 * Math.PI / 180;
const C_DAY = new THREE.Color(0xcfe0f2), C_NIGHT = new THREE.Color(0x0e1b36), C_BLIZ = new THREE.Color(0xe2ecf6), C_BLIZN = new THREE.Color(0x7484a4), C_DUSK = new THREE.Color(0xe8b49a);
scene.background = new THREE.Color(0xcfe0f2);
scene.fog = new THREE.Fog(0xcfe0f2, 50, 130);
const hemi = new THREE.HemisphereLight(0xe4f0ff, 0x7e8aa0, 1.3);
const sun = new THREE.DirectionalLight(0xfff0dc, 1.6); sun.position.set(-22, 40, 16);
const fireLight = new THREE.PointLight(0xff8a30, 0, 30, 1.1); fireLight.position.set(0, 3.0, 1.2);
scene.add(hemi, sun, sun.target, fireLight);

const matV = new THREE.MeshLambertMaterial({ vertexColors: true });
const matChar = new THREE.MeshLambertMaterial({ vertexColors: true });
const matWin = new THREE.MeshBasicMaterial({ color: 0x40383a });
const matFire = new THREE.MeshBasicMaterial({ color: 0xffa040 });
const matFlame = new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });

// ------------------------------------------------------------------ ground, camp floor, heat ring
const snowT = SRGB(A.snowTex()); snowT.repeat.set(30, 30); snowT.anisotropy = 4;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ map: snowT }));
ground.rotation.x = -Math.PI / 2; scene.add(ground);
const campFloor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshLambertMaterial({ map: SRGB(A.campTex()), transparent: true, depthWrite: false }));
campFloor.rotation.x = -Math.PI / 2; campFloor.position.y = .012; scene.add(campFloor);
const heatRing = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: SRGB(A.heatTex()), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: .9 }));
heatRing.rotation.x = -Math.PI / 2; heatRing.position.y = .03; heatRing.renderOrder = 2; scene.add(heatRing);

// ------------------------------------------------------------------ world layout constants
const R_WALL = 11.5, GAP = .23, GAPS = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
const inGapAng = a => GAPS.some(g => Math.abs(angDiff(a, g)) < GAP);
const FUEL_POS = [1.3, 2.8], UPG_POS = [-1.6, 2.8];
const GATE_WAIT = -13.8;
const SLOTS = {
  tent: [[-4.3, 2.4], [4.3, 2.4], [-4.4, -1.0], [4.4, -1.0]], cabin: [[-5.4, 7.2], [5.4, 7.2]],
  lumber: [[-8.4, 3.0]], coal: [[8.4, 3.0]], cook: [[-7.2, -4.6]], hunter: [[7.2, -4.6]], hall: [[-3.2, -7.4]]
};
const BDEF = {
  tent: { name: "Tent", icon: "⛺", cost: { wood: 10 }, day: 0, shelter: 4, warm: 14, geo: A.tentGeo, r: 1.35 },
  lumber: { name: "Lumber Hut", icon: "🪓", cost: { wood: 20 }, day: 1, jobs: 2, res: "wood", geo: A.lumberGeo, r: 1.6 },
  cook: { name: "Cookhouse", icon: "🍲", cost: { wood: 20, coal: 4 }, day: 2, geo: A.cookGeo, r: 1.7 },
  cabin: { name: "Cabin", icon: "🏠", cost: { wood: 24, coal: 10 }, day: 3, shelter: 8, warm: 22, geo: A.cabinGeo, r: 1.65 },
  coal: { name: "Coal Mine", icon: "⛏️", cost: { wood: 26 }, day: 3, jobs: 2, res: "coal", geo: A.coalMineGeo, r: 1.5 },
  hunter: { name: "Hunter's Lodge", icon: "🏹", cost: { wood: 24, meat: 4 }, day: 4, jobs: 2, res: "meat", geo: A.hunterGeo, r: 1.6 },
  hall: { name: "Hero Hall", icon: "🛡️", cost: { wood: 30, coal: 16 }, day: 5, geo: A.hallGeo, r: 2.3 }
};
const HDEF = {
  archer: { name: "Ranger", icon: "🏹", cost: { meat: 10, wood: 10 }, hp: 150, dmg: 16, range: 6.5, cd: 1.0, coat: 0x3f7a3a, hood: 0x2d5a2a, tool: 1 },
  smith: { name: "Blacksmith", icon: "🔨", cost: { coal: 16, wood: 6 }, hp: 280, dmg: 30, range: 1.4, cd: .95, coat: 0x4a4e5a, hood: 0xc2621f, tool: 1 },
  medic: { name: "Medic", icon: "💉", cost: { meat: 8, wood: 10 }, hp: 170, dmg: 8, range: 1.4, cd: 1.0, heal: 1, coat: 0xf2efe8, hood: 0xd23a3a, tool: 0 }
};
const HERO_ORDER = ["archer", "smith", "medic"];
const UPG = [null, null, { wood: 16, coal: 6 }, { wood: 24, coal: 16 }, { wood: 30, coal: 26 }, { wood: 36, coal: 36 }];
const MAXLVL = [1, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5];
const FUELCAP = [0, 40, 60, 80, 105, 130];
const FUELVAL = { wood: 2, coal: 5, meat: 0 };
const RES_ICON = { wood: "🪵", coal: "⚫", meat: "🍖" };
// hall faces the furnace: hero pads stand in front of it
const HALL_DIR = (() => { const [x, z] = SLOTS.hall[0], l = hyp(x, z); return [-x / l, -z / l]; })();
const HERO_PADS = [-1, 0, 1].map(k => [SLOTS.hall[0][0] + HALL_DIR[0] * 3.1 + -HALL_DIR[1] * k * 2.7, SLOTS.hall[0][1] + HALL_DIR[1] * 3.1 + HALL_DIR[0] * k * 2.7]);
const COOK_DROP = (() => { const [x, z] = SLOTS.cook[0], l = hyp(x, z); return [x - x / l * 2.6, z - z / l * 2.6]; })();

// ------------------------------------------------------------------ static scenery
const GEO = {};
const geoOf = (k, f) => GEO[k] || (GEO[k] = f());
function inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; scene.add(m); return m; }
const _m = new THREE.Matrix4(), _b = new THREE.Matrix4(), _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color(), _c2 = new THREE.Color();
const setM = (mesh, i, x, y, z, ry = 0, s = 1, sy = s, rx = 0, rz = 0) => {
  _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, sy, s)); mesh.setMatrixAt(i, _m);
};
(function scenery() {
  const r = seeded(1234);
  // palisade
  const stakes = [];
  for (let a = 0; a < TAU; a += .36 / R_WALL) if (!inGapAng(a)) stakes.push(a);
  const st = inst(A.stakeGeo(), matV, stakes.length);
  stakes.forEach((a, i) => setM(st, i, Math.sin(a) * R_WALL, 0, Math.cos(a) * R_WALL, a + r() * 2, 1, .8 + r() * .35));
  st.count = stakes.length;
  // gate (north) and lamps at the other gaps
  const gate = A.gateGeo();
  const gm = new THREE.Mesh(gate.body, matV); gm.position.set(0, 0, -R_WALL); scene.add(gm);
  const gg = new THREE.Mesh(gate.glow, matWin); gg.position.copy(gm.position); scene.add(gg);
  const lamp = A.lampGeo(), lb = inst(lamp.body, matV, 6), lg = inst(lamp.glow, matWin, 6); let li = 0;
  [0, Math.PI / 2, -Math.PI / 2].forEach(g => [-1, 1].forEach(s => {
    const a = g + s * (GAP + .03); setM(lb, li, Math.sin(a) * R_WALL, 0, Math.cos(a) * R_WALL); setM(lg, li, Math.sin(a) * R_WALL, 0, Math.cos(a) * R_WALL); li++;
  }));
  lb.count = lg.count = li;
  // decorative forest
  const skip = (x, z) => {
    const d = hyp(x, z);
    if (d < 13.6) return true;
    if (x < -12.5 && x > -25 && Math.abs(z) < 9.5) return true;
    if (x > 12.5 && x < 25 && Math.abs(z) < 9.5) return true;
    if (Math.abs(x) < 10 && z > 12.5 && z < 25) return true;
    if (Math.abs(x) < 4 && z < -11) return true;
    if (d < 30 && (Math.abs(z) < 2.6 || Math.abs(x) < 2.6)) return true;
    return false;
  };
  const pts = [];
  for (let k = 0; k < 4000 && pts.length < 330; k++) {
    const a = r() * TAU, d = 13.6 + Math.pow(r(), .8) * 40, x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (skip(x, z) || pts.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 3.2)) continue;
    pts.push([x, z]);
  }
  const pa = inst(A.pineGeo(), matV, pts.length);
  pts.forEach(([x, z], i) => { const s = .95 + r() * .9; setM(pa, i, x, 0, z, r() * TAU, s, s * (.9 + r() * .35)); });
  pa.count = pts.length;
  const rk = inst(A.rockGeo(), matV, 40); let ri = 0;
  for (let k = 0; k < 400 && ri < 40; k++) { const a = r() * TAU, d = 13 + r() * 30, x = Math.sin(a) * d, z = Math.cos(a) * d; if (skip(x, z) && d > 13.6) continue; setM(rk, ri++, x, 0, z, r() * TAU, .6 + r() * .9); }
  rk.count = ri;
  const dr = inst(A.driftGeo(), matV, 70); let di = 0;
  for (let k = 0; k < 600 && di < 70; k++) { const a = r() * TAU, d = 12.6 + r() * 36, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 3 && z < -11) continue; setM(dr, di++, x, -.05, z, r() * TAU, .8 + r() * 1.6, .7 + r() * .8); }
  dr.count = di;
  // crates near the empty side of the hall
  const cr = inst(A.crateGeo(), matV, 3);
  [[3.3, -7.6, .3], [4.3, -6.9, 1.2], [-9.6, -1.6, .7]].forEach(([x, z, a], i) => setM(cr, i, x, 0, z, a)); cr.count = 3;
})();

// ------------------------------------------------------------------ dynamic instanced pools
const blobTex = SRGB(A.radialTex("rgba(255,255,255,1)", "rgba(255,255,255,.5)", 64));
const blobGeo = new THREE.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
const blobs = inst(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, color: 0x203050, transparent: true, opacity: .42, depthWrite: false }), 140);
blobs.renderOrder = 1;
let blobI = 0;
const blob = (x, z, s) => { if (blobI < 140) setM(blobs, blobI++, x, .04, z, 0, s); };

const RIG_N = 100, RIG_PARTS = ["legL", "legR", "torso", "armL", "armR", "hood", "face", "trim", "tool"];
const rig = {};
RIG_PARTS.forEach(k => { rig[k] = inst(A.rigGeo[k.replace(/[LR]$/, "")], matChar, RIG_N); rig[k].setColorAt(0, _c.set(0xffffff)); });
let rigI = 0;

const wolfB = inst(A.wolfBodyGeo(), matV, 30), wolfF = inst(A.wolfLegsGeo(), matV, 30), wolfH = inst(A.wolfLegsGeo(), matV, 30);
const elkM = inst(A.elkGeo(), matV, 8);
const treeM = inst(A.pineGeo(), matV, 20), stumpM = inst(A.stumpGeo(), matV, 20), coalM = inst(A.coalRockGeo(), matV, 14);
const ITEM_N = 160;
const itemM = {}; ["wood", "coal", "meat"].forEach(t => itemM[t] = inst(A.itemGeo[t], matV, ITEM_N));
const itemI = { wood: 0, coal: 0, meat: 0 };
const drawItem = (t, mtx) => { if (itemI[t] < ITEM_N) itemM[t].setMatrixAt(itemI[t]++, mtx); };
const chipM = inst(new THREE.BoxGeometry(.13, .13, .13), new THREE.MeshLambertMaterial(), 90); chipM.setColorAt(0, _c.set(0xffffff));
const arrowM = inst(new THREE.BoxGeometry(.05, .05, .7), new THREE.MeshBasicMaterial({ color: 0x5a3a20 }), 24);
const flameGeo = new THREE.ConeGeometry(.22, .7, 6); flameGeo.translate(0, .35, 0);
const flames = inst(flameGeo, matFlame, 8);

// furnace (rebuilt when the level changes)
const furnace = new THREE.Group(); scene.add(furnace);
let furnTop = 4.5, furnLvl = 0;
function setFurnace(lvl) {
  if (furnLvl === lvl) return; furnLvl = lvl;
  furnace.clear();
  const f = geoOf("furn" + lvl, () => A.furnaceGeo(lvl));
  furnace.add(new THREE.Mesh(f.body, matV), new THREE.Mesh(f.glow, matFire));
  furnTop = f.top;
}

// particles: falling snow, chimney smoke, embers
function pointsSys(n, mat, alpha) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  if (alpha) g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  const p = new THREE.Points(g, mat); p.frustumCulled = false; scene.add(p); return p;
}
const dotTex = SRGB(A.radialTex("rgba(255,255,255,1)", "rgba(255,255,255,.6)", 32));
const SNOW_N = 1100;
const snowP = pointsSys(SNOW_N, new THREE.PointsMaterial({ map: dotTex, size: .2, transparent: true, depthWrite: false, opacity: .95, color: 0xffffff, fog: false }));
const snowV = [];
{ const a = snowP.geometry.attributes.position.array; for (let i = 0; i < SNOW_N; i++) { a[i * 3] = rand(-24, 24); a[i * 3 + 1] = rand(0, 22); a[i * 3 + 2] = rand(-24, 24); snowV.push(rand(1.2, 2.4), rand(0, TAU)); } }
const SMOKE_N = 70;
const smokeP = pointsSys(SMOKE_N, new THREE.PointsMaterial({ map: SRGB(A.radialTex("rgba(255,255,255,.9)", "rgba(255,255,255,.4)", 64)), size: 2.4, transparent: true, depthWrite: false, vertexColors: true }), true);
const smoke = []; for (let i = 0; i < SMOKE_N; i++) smoke.push({ x: 0, y: -99, z: 0, age: 9, life: 1, vx: 0 });
const EMBER_N = 60;
const emberP = pointsSys(EMBER_N, new THREE.PointsMaterial({ map: dotTex, size: .22, transparent: true, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending, fog: false }), true);
const embers = []; for (let i = 0; i < EMBER_N; i++) embers.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, age: 9, life: 1 });

// ------------------------------------------------------------------ DOM overlay
const ui = AK.h(`<div id="fc-ui">
  <div class="fc-vig"></div><div class="fc-warmvig"></div><div class="fc-wind"></div><div class="fc-red"></div>
  <div class="fc-labels"></div>
  <div class="fc-hud">
    <div class="fc-row"><div class="fc-chip fc-temp"><i>🌡️</i><span><span class="tv">-8°C</span><small class="to">outside -8°</small></span></div>
      <div class="fc-chip fc-clock">🕖 <b>07:00</b></div></div>
    <div class="fc-row"><div class="fc-chip">👥 <b class="pop">0</b></div><div class="fc-chip">🍖 <b class="food">0</b></div>
      <div class="fc-chip fc-fuel">🔥<div class="bar"><u></u></div><b class="lv">Lv1</b></div></div>
    <div class="fc-obj"></div>
  </div>
  <div class="fc-arrow"><i></i></div>
  <div class="fc-joy"><i></i></div>
  <div class="fc-hint"></div><div class="fc-alert"></div><div class="fc-cold"></div>
  <div class="fc-rest"><button class="ak-btn orange">⏩ Skip to dawn</button></div>
</div>`);
AK.stage.appendChild(ui);
const $u = s => ui.querySelector(s);
const U = {
  vig: $u(".fc-vig"), warm: $u(".fc-warmvig"), wind: $u(".fc-wind"), red: $u(".fc-red"), labels: $u(".fc-labels"),
  temp: $u(".fc-temp"), tv: $u(".tv"), to: $u(".to"), clock: $u(".fc-clock"), clockB: $u(".fc-clock b"), pop: $u(".pop"), food: $u(".food"),
  fuel: $u(".fc-fuel"), fuelU: $u(".fc-fuel u"), lv: $u(".fc-fuel .lv"), obj: $u(".fc-obj"), arrow: $u(".fc-arrow"), arrowI: $u(".fc-arrow i"),
  joy: $u(".fc-joy"), knob: $u(".fc-joy i"), hint: $u(".fc-hint"), alert: $u(".fc-alert"), rest: $u(".fc-rest"), cold: $u(".fc-cold"), hud: $u(".fc-hud"), rows: ui.querySelectorAll(".fc-row")
};
U.vig.style.backgroundImage = `url(${A.frostDataURL()})`;
const setMode = m => { ui.className = m; };

// world-anchored labels
const labels = new Set();
function label(cls, html = "", prio = 1) {
  const el = document.createElement("div"); el.className = "fc-lbl " + cls; el.innerHTML = html; U.labels.appendChild(el);
  const L = { el, x: 0, y: 0, z: 0, on: true, dead: false, prio, sz: null, dy: 0, remove() { el.remove(); labels.delete(L); L.dead = true; } };
  labels.add(L); return L;
}
function clearLabels() { [...labels].forEach(l => l.remove()); U.labels.innerHTML = ""; }
const _pv = new THREE.Vector3();
function toScreen(x, y, z) { _pv.set(x, y, z).project(camera); return [(_pv.x * .5 + .5) * VW, (-_pv.y * .5 + .5) * VH, _pv.z]; }
const floats = [];
function float(x, y, z, text, cls = "") {
  if (!G || G.mode === "menu") return;
  const [sx, sy0] = toScreen(x, y, z);
  const now = performance.now();
  for (let i = floats.length - 1; i >= 0; i--) if (floats[i].end < now) floats.splice(i, 1);
  const w = Math.max(VW * .12, text.length * VW * .026), h = VW * .06;
  const lim = blockers();
  let sy = null;
  for (const dy of [0, -h, h, -2 * h, 2 * h]) {
    const r = [sx - w / 2, sy0 + dy - h, sx + w / 2, sy0 + dy];
    if (r[1] < lim.top || r[3] > VH * .9 || hitAny(r, lim.rects) || hitAny(r, floats)) continue;
    sy = sy0 + dy; floats.push(Object.assign(r, { end: now + 900 })); break;
  }
  if (sy === null) return;
  const el = document.createElement("div"); el.className = "fc-float " + cls; el.textContent = text;
  el.style.transform = `translate(${sx | 0}px,${sy | 0}px) translate(-50%,-100%)`; U.labels.appendChild(el);
  setTimeout(() => el.remove(), 900);
}
// screen areas labels must never sit under: kit HUD + our stat rows (top band) and the objectives chip
const hitAny = (r, list) => list.some(b => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]);
let _blk = { top: 0, rects: [] }, _blkT = 0;
function blockers() {
  const now = performance.now(); if (now - _blkT < 250) return _blk; _blkT = now;
  const R = ui.getBoundingClientRect(), kx = VW / (R.width || 1), ky = VH / (R.height || 1);
  const rel = el => { const r = el.getBoundingClientRect(); return r.width ? [(r.left - R.left) * kx, (r.top - R.top) * ky, (r.right - R.left) * kx, (r.bottom - R.top) * ky] : null; };
  let top = VW * .14; const rects = [];
  U.rows.forEach(e => { const r = rel(e); if (r) top = Math.max(top, r[3] + 4); });
  const o = rel(U.obj); if (o) rects.push([o[0] - 4, o[1] - 4, o[2] + 4, o[3] + 4]);
  _blk = { top, rects }; return _blk;
}
let alertT = 0;
function alertMsg(t, ms = 2200) { U.alert.textContent = t; U.alert.classList.add("on"); alertT = ms / 1000; }
let redT = 0;
const flashRed = () => { redT = .35; };


// ------------------------------------------------------------------ harvest nodes (trees west, coal east, elk south)
const nodes = [];
(function () {
  const r = seeded(77);
  const add = (type, x, z, max, extra = {}) => nodes.push(Object.assign({ type, x, z, hx: x, hz: z, max, amt: max, regrow: 0, shake: 0, grow: 1, ry: r() * TAU, s: .9 + r() * .35, busy: 0 }, extra));
  const ok = (x, z, d) => !nodes.some(n => (n.x - x) ** 2 + (n.z - z) ** 2 < d * d);
  add("wood", -14.6, 1.1, 6);
  for (let k = 0; k < 500 && nodes.filter(n => n.type === "wood").length < 16; k++) { const x = -14.3 - r() * 9, z = -7.5 + r() * 15; if (ok(x, z, 2.0)) add("wood", x, z, 6); }
  for (let k = 0; k < 500 && nodes.filter(n => n.type === "coal").length < 11; k++) { const x = 14.3 + r() * 9, z = -7.5 + r() * 15; if (ok(x, z, 2.3)) add("coal", x, z, 5); }
  for (let k = 0; k < 500 && nodes.filter(n => n.type === "meat").length < 6; k++) { const x = -7 + r() * 14, z = 15 + r() * 7; if (ok(x, z, 2.6)) add("meat", x, z, 3, { wx: x, wz: z, wt: 0 }); }
})();
const NODE_REGROW = { wood: 20, coal: 24, meat: 22 };

// ------------------------------------------------------------------ the 12 days
const DAYS = [
  { name: "First Fire", day: 120, night: 55, amb: [-8, -22], obj: [["lit"], ["build", "tent", 2], ["survive"]] },
  { name: "Many Hands", day: 130, night: 55, amb: [-9, -24], obj: [["build", "lumber", 1], ["lvl", 2], ["survive"]], ev: [[11, "ref", 3]] },
  { name: "Hot Meals", day: 135, night: 60, amb: [-10, -26], obj: [["build", "cook", 1], ["cook", 18], ["survive"]], ev: [[12.5, "ref", 2], [21, "wolf", 2]] },
  { name: "Black Gold", day: 140, night: 60, amb: [-11, -27], obj: [["build", "coal", 1], ["pop", 12], ["survive"]], ev: [[10, "ref", 3], [15, "ref", 3], [21, "wolf", 3]] },
  { name: "The Hunt", day: 140, night: 60, amb: [-12, -28], obj: [["build", "hunter", 1], ["build", "cabin", 1], ["survive"]], ev: [[11, "ref", 3], [20.5, "wolf", 4]] },
  { name: "Heroes Rise", day: 150, night: 65, amb: [-12, -29], obj: [["build", "hall", 1], ["heroes", 1], ["survive", "Survive the wolf pack"]], ev: [[20, "wolf", 4], [24, "wolf", 4]] },
  { name: "Fire Within", day: 150, night: 65, amb: [-14, -31], obj: [["lvl", 3], ["pop", 16], ["survive"]], ev: [[10, "ref", 3], [14, "ref", 3], [21, "wolf", 5]] },
  { name: "The Great Blizzard", day: 150, night: 75, amb: [-15, -30], bliz: [18, 31], obj: [["build", "cabin", 2], ["alive", 14], ["survive", "Survive the Great Blizzard"]], ev: [[23, "wolf", 3]] },
  { name: "Raiders", day: 150, night: 65, amb: [-15, -32], obj: [["heroes", 2], ["survive", "Survive the raid"]], ev: [[11, "ref", 3], [21, "raid", 4], [25, "wolf", 3]] },
  { name: "Iron Will", day: 160, night: 70, amb: [-16, -34], obj: [["lvl", 4], ["pop", 20], ["survive"]], ev: [[10, "ref", 3], [14, "ref", 3], [21, "raid", 4], [24, "wolf", 4]] },
  { name: "Last Stand", day: 160, night: 70, amb: [-17, -36], bliz: [20, 26], obj: [["heroes", 3], ["food", 130], ["survive", "Survive the last stand"]], ev: [[21, "raid", 5], [23, "wolf", 5], [25, "raid", 4]] },
  { name: "Eternal Night", day: 160, night: 95, amb: [-20, -46], bliz: [22, 28], obj: [["lvl", 5], ["survive", "Survive the Eternal Night"]], ev: [[20, "wolf", 5], [23, "raid", 5], [26, "wolf", 5]] }
];
const POP = [4, 4, 7, 9, 12, 14, 14, 17, 17, 18, 21, 21];
function objLabel(o) {
  const [k, a, n] = o;
  if (k === "lit") return "Light the furnace";
  if (k === "build") return a === "tent" || a === "cabin" ? (n > 1 ? `Build ${n} ${BDEF[a].name.toLowerCase()}s` : `Build a ${BDEF[a].name.toLowerCase()}`) : `Build the ${BDEF[a].name}`;
  if (k === "lvl") return `Upgrade furnace to Lv ${a}`;
  if (k === "pop") return `Have ${a} survivors`;
  if (k === "cook") return `Cook ${a} meals`;
  if (k === "food") return `Stockpile ${a} food`;
  if (k === "heroes") return a > 1 ? `Recruit ${a} heroes` : "Recruit a hero";
  if (k === "alive") return `Keep ${a} alive`;
  return a || "Survive the night";
}
function preset(d) {
  const built = { tent: 0, cabin: 0, lumber: 0, cook: 0, coal: 0, hunter: 0, hall: 0 }, heroes = [];
  let lvl = 1;
  if (d >= 1) built.tent = 2;
  if (d >= 2) { built.lumber = 1; lvl = 2; }
  if (d >= 3) built.cook = 1;
  if (d >= 4) { built.coal = 1; built.tent = 3; }
  if (d >= 5) { built.hunter = 1; built.cabin = 1; }
  if (d >= 6) { built.hall = 1; heroes.push("archer"); }
  if (d >= 7) { lvl = 3; built.tent = 4; }
  if (d >= 8) built.cabin = 2;
  if (d >= 9) heroes.push("smith");
  if (d >= 10) lvl = 4;
  if (d >= 11) heroes.push("medic");
  return { lvl, built, heroes, pop: POP[d], food: 18 + 2 * d, fuelFrac: d ? .6 : 0, lit: d > 0, paid: {} };
}
const SNAP = n => "frost.snap." + n;
function loadSnap(n) { if (!n) return null; try { const s = JSON.parse(localStorage.getItem(SNAP(n)) || "null"); return s && s.built ? s : null; } catch (e) { return null; } }

// ------------------------------------------------------------------ game state
let G = null, mode = "idle";
const NPC_COATS = [0x3f6fb0, 0xb0463f, 0x4f8a4a, 0x8a5ab0, 0xc08a2a, 0x3a9a9a, 0x7a5a3a, 0x5a6a8a, 0xa05a7a];
const SKINS = [0xf0c8a0, 0xd8a47a, 0xa8714a, 0x7a4e30];
let npcId = 0;

function teardown() {
  if (!G) return;
  G.buildings.forEach(b => scene.remove(b.grp));
  G.pads.forEach(p => { scene.remove(p.mesh); p.mesh.material.dispose(); });
  clearLabels();
  G = null;
}
const padTexture = SRGB(A.padTex());
function newGame(day, m, snap) {
  teardown();
  const def = DAYS[day], st = snap || preset(day);
  G = {
    mode: m, day, def, t: 7, clockOn: true, lvl: clamp(st.lvl, 1, 5), lit: !!st.lit, food: st.food, cooked: 0, deaths: 0,
    built: { tent: 0, cabin: 0, lumber: 0, cook: 0, coal: 0, hunter: 0, hall: 0 }, buildings: [], pads: new Map(), paid: JSON.parse(JSON.stringify(st.paid || {})),
    npcs: [], heroes: [], enemies: [], fliers: [], chips: [], arrows: [], stack: [],
    p: { x: 0, z: 4.6, ry: Math.PI, walk: 0, spd: 0, swing: 0, swingT: 0, cd: 0, atk: 0, lbl: null, harvestT: 0, padT: 0 },
    ev: (def.ev || []).map(e => ({ t: e[0], k: e[1], n: e[2], done: false })), refQ: [], modal: false, over: false, outT: 0, ts: 1, rest: false,
    objs: def.obj.concat(def.obj.some(o => o[0] === "survive") ? [] : [["survive"]]).map(o => ({ o, done: false, el: null, just: 0 })),
    heatR: 0, amb: def.amb[0], night: 0, bliz: 0, cheer: 0, hint: "", moved: false, auto: null, demoFast: 1, noLose: m !== "play", time: 0,
    startPop: st.pop, fx: 0, fz: 0, alertFire: 0, freezeFast: 0, padsDirty: true, sync: 0, objT: 0, forceObj: false
  };
  G.fuelCap = FUELCAP[G.lvl];
  G.fuel = (st.fuelFrac || 0) * G.fuelCap;
  setFurnace(G.lvl);
  for (const k in st.built) for (let i = 0; i < Math.min(st.built[k] || 0, (SLOTS[k] || []).length); i++) addBuilding(k, true);
  for (let i = 0; i < st.pop; i++) {
    const a = i * 2.4 + rand(-.3, .3), r = rand(3.2, 6.5);
    addNPC(Math.sin(a) * r, Math.cos(a) * r, day ? 100 : 72);
  }
  (st.heroes || []).forEach(h => addHero(h, true));
  nodes.forEach(n => { n.amt = n.max; n.regrow = 0; n.grow = 1; n.busy = 0; if (n.type === "meat") { n.x = n.hx; n.z = n.hz; } });
  G.fx = G.p.x; G.fz = G.p.z - 1.5;
  assignHomes(); assignJobs(); syncPads();
  return G;
}

// ------------------------------------------------------------------ buildings
function addBuilding(type, instant) {
  const i = G.built[type], slot = SLOTS[type][i]; if (!slot) return;
  const def = BDEF[type], [x, z] = slot, ry = Math.atan2(-x, -z);
  const g = geoOf(type, def.geo);
  const grp = new THREE.Group(); grp.add(new THREE.Mesh(g.body, matV), new THREE.Mesh(g.glow, matWin));
  grp.position.set(x, 0, z); grp.rotation.y = ry; scene.add(grp);
  const b = { type, i, x, z, ry, r: def.r, grp, popT: instant ? 9 : 0, dx: Math.sin(ry), dz: Math.cos(ry) };
  G.buildings.push(b); G.built[type]++;
  if (!instant) {
    SFX.levelup(); burst(x, 1.2, z, 0xc89a62, 16); burst(x, 1.2, z, 0xffffff, 10);
    float(x, 3.2, z, `${def.icon} ${def.name}!`, "res");
    G.cheer = 1.5;
  }
  if (G.npcs) { assignHomes(); assignJobs(); }
  G.padsDirty = true;
  return b;
}
const doorOf = b => [b.x + b.dx * (b.r + .5), b.z + b.dz * (b.r + .5)];

// ------------------------------------------------------------------ pads (pay to build / feed / recruit)
const PAD_COL = { build: 0x9fdcff, fuel: 0xffa040, upg: 0xffd040, meat: 0xff8a6a, hero: 0xffd84a };
function wantPads() {
  const w = [];
  w.push({ key: "fuel", kind: "fuel", x: FUEL_POS[0], z: FUEL_POS[1] });
  if (G.lvl < MAXLVL[G.day]) w.push({ key: "upg" + (G.lvl + 1), kind: "upg", x: UPG_POS[0], z: UPG_POS[1], need: UPG[G.lvl + 1], lvl: G.lvl + 1 });
  for (const t in BDEF) {
    if (G.day < BDEF[t].day || G.built[t] >= SLOTS[t].length || (!G.lit && G.mode !== "menu")) continue;
    const [x, z] = SLOTS[t][G.built[t]];
    w.push({ key: t + "#" + G.built[t], kind: "build", type: t, x, z, need: BDEF[t].cost });
  }
  if (G.built.cook) w.push({ key: "meat", kind: "meat", x: COOK_DROP[0], z: COOK_DROP[1] });
  if (G.built.hall) HERO_ORDER.forEach((h, k) => { if (!G.heroes.some(e => e.type === h)) w.push({ key: "hero:" + h, kind: "hero", type: h, x: HERO_PADS[k][0], z: HERO_PADS[k][1], need: HDEF[h].cost }); });
  return w;
}
function syncPads() {
  G.padsDirty = false;
  const want = wantPads(), keys = new Set(want.map(w => w.key));
  G.pads.forEach((p, k) => { if (!keys.has(k)) { scene.remove(p.mesh); p.mesh.material.dispose(); p.lbl && p.lbl.remove(); G.pads.delete(k); } });
  want.forEach(w => {
    if (G.pads.has(w.key)) return;
    const size = w.kind === "build" ? (BDEF[w.type].r * 2 + .2) : 1.8;
    const mesh = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: padTexture, color: PAD_COL[w.kind], transparent: true, depthWrite: false, fog: false }));
    mesh.scale.set(size, 1, size); mesh.position.set(w.x, .05, w.z); mesh.renderOrder = 3; scene.add(mesh);
    const p = Object.assign(w, { mesh, size, half: size / 2 + .15, paid: G.paid[w.key] || (G.paid[w.key] = {}), pend: {}, html: "" });
    p.lbl = label("fc-pad" + (w.kind === "fuel" || w.kind === "meat" ? " fuel" : w.kind === "hero" ? " hero" : ""), "", w.kind === "fuel" ? 4 : 3);
    p.lbl.x = w.x; p.lbl.y = w.kind === "build" ? .4 : .3; p.lbl.z = w.z + (w.kind === "build" ? 0 : .2);
    G.pads.set(w.key, p);
  });
}
const left = (p, r) => (p.need && p.need[r] || 0) - (p.paid[r] || 0) - (p.pend[r] || 0);
function padAccepts(p, r) {
  if (p.kind === "fuel") return FUELVAL[r] > 0 && G.fuel + (p.pend.fuel || 0) + FUELVAL[r] <= G.fuelCap + 1.5;
  if (p.kind === "meat") return r === "meat";
  return left(p, r) > 0;
}
function padDone(p) { if (!p.need) return false; for (const r in p.need) if ((p.paid[r] || 0) < p.need[r]) return false; return true; }
function padHTML(p) {
  const cost = () => Object.keys(p.need).map(r => { const l = p.need[r] - (p.paid[r] || 0); return l > 0 ? `<span>${RES_ICON[r]} ${l}</span>` : `<s>${RES_ICON[r]} ✓</s>`; }).join("");
  const prog = () => { let a = 0, b = 0; for (const r in p.need) { a += Math.min(p.need[r], p.paid[r] || 0); b += p.need[r]; } return Math.round(a / b * 100); };
  if (p.kind === "fuel") { const f = G.fuel / G.fuelCap; return [G.lit ? `<b>${f > .97 ? "FULL" : "🔥 Fuel"}</b><u style="--p:${Math.round(f * 100)}%"></u>` : `<b>🔥 Light the fire</b><div class="cost"><span>🪵</span></div>`, f > .97]; }
  if (p.kind === "meat") return [`<b>🍲 Cookhouse</b><div class="cost"><span>🍖 → 🍲</span></div>`, false];
  if (p.kind === "upg") return [`<b>⬆️ Furnace Lv${p.lvl}</b><div class="cost">${cost()}</div><u style="--p:${prog()}%"></u>`, false];
  if (p.kind === "hero") { const h = HDEF[p.type]; return [`<b>${h.icon} ${h.name}</b><div class="cost">${cost()}</div><u style="--p:${prog()}%"></u>`, false]; }
  const d = BDEF[p.type]; return [`<b>${d.icon} ${d.name}</b><div class="cost">${cost()}</div><u style="--p:${prog()}%"></u>`, false];
}
function updPadLabels() {
  G.pads.forEach(p => {
    const [h, full] = padHTML(p);
    if (h !== p.html) { p.html = h; p.lbl.el.innerHTML = h; p.lbl.sz = null; }
    p.lbl.el.classList.toggle("full", full);
  });
}
// send one item from (x,y,z) to a pad; its effect lands with the item
function sendItem(p, r, x, y, z) {
  if (p.kind === "fuel") p.pend.fuel = (p.pend.fuel || 0) + FUELVAL[r]; else p.pend[r] = (p.pend[r] || 0) + 1;
  G.fliers.push({ r, x0: x, y0: y, z0: z, x1: p.x + rand(-.25, .25), z1: p.z + rand(-.25, .25), t: 0, dur: .32 + Math.random() * .08, pad: p, h: 1.6 + Math.random() * .6, ry: Math.random() * TAU });
}
function landItem(f) {
  const p = f.pad, r = f.r;
  if (!G.pads.has(p.key) || G.pads.get(p.key) !== p) return;
  if (p.kind === "fuel") {
    p.pend.fuel -= FUELVAL[r];
    G.fuel = Math.min(G.fuelCap, G.fuel + FUELVAL[r]);
    if (!G.lit) { G.lit = true; SFX.boom(); burst(0, 1.4, 1.2, 0xffa040, 16); if (G.mode === "play") AK.toast("🔥 The fire is lit!", "#ffc06a"); }
    SFX.tone(300 + Math.random() * 80, .08, "sine", .07, -120); embersBurst(4);
    return;
  }
  p.pend[r]--;
  if (p.kind === "meat") { G.food += 3; G.cooked += 3; float(p.x, 1.6, p.z, "+3 🍲", "heal res"); SFX.tone(700, .06, "triangle", .06); return; }
  p.paid[r] = (p.paid[r] || 0) + 1;
  SFX.tone(520 + Math.min(20, p.paid[r]) * 18, .05, "square", .04);
  if (padDone(p) && !Object.values(p.pend).some(v => v > 0)) completePad(p);
}
function completePad(p) {
  delete G.paid[p.key];
  scene.remove(p.mesh); p.mesh.material.dispose(); p.lbl.remove(); G.pads.delete(p.key);
  if (p.kind === "build") addBuilding(p.type, false);
  else if (p.kind === "upg") {
    G.lvl = p.lvl; G.fuelCap = FUELCAP[G.lvl]; setFurnace(G.lvl); furnPop = 0;
    SFX.levelup(); SFX.boom(); burst(0, 2, 0, 0xffc040, 24); embersBurst(30);
    float(0, furnTop + .5, 0, `🔥 Furnace Lv${G.lvl}!`, "res"); G.cheer = 1.5;
  } else if (p.kind === "hero") addHero(p.type, false);
  G.padsDirty = true;
}
let furnPop = 9;


// ------------------------------------------------------------------ movement helpers
function obstacles() {
  if (!G.obst || G.obstN !== G.buildings.length) { G.obst = [{ x: 0, z: 0, r: 1.9 }, ...G.buildings]; G.obstN = G.buildings.length; }
  return G.obst;
}
function route(e, tx, tz) {
  const re = hyp(e.x, e.z), rt = hyp(tx, tz), ein = re < R_WALL, tin = rt < R_WALL;
  if (ein === tin) return [tx, tz];
  const ae = angOf(e.x, e.z), at = angOf(tx, tz);
  let best = GAPS[0], bc = 1e9;
  for (const g of GAPS) { const c = Math.abs(angDiff(ae, g)) * re + Math.abs(angDiff(at, g)) * rt; if (c < bc) { bc = c; best = g; } }
  const side = ein ? -1 : 1;
  if (Math.abs(angDiff(ae, best)) < GAP * .85 && Math.abs(re - R_WALL) < 1.6) { const r2 = R_WALL - side * 1.8; return [Math.sin(best) * r2, Math.cos(best) * r2]; }
  const r1 = R_WALL + side * 1.3; return [Math.sin(best) * r1, Math.cos(best) * r1];
}
function avoid(e, dx, dz, tx, tz) {
  const dt2 = hyp(tx - e.x, tz - e.z);
  for (const o of obstacles()) {
    const ox = o.x - e.x, oz = o.z - e.z, d = hyp(ox, oz), rr = o.r + .5;
    if (d > rr + 1.2 || dt2 < d - .2) continue;
    const dot = (dx * ox + dz * oz) / d; if (dot < .15) continue;
    let px = -oz / d, pz = ox / d; if (px * (tx - e.x) + pz * (tz - e.z) < 0) { px = -px; pz = -pz; }
    const k = (1 - clamp((d - rr) / 1.2, 0, 1)) * 1.8 * dot; dx += px * k; dz += pz * k;
  }
  const l = hyp(dx, dz) || 1; return [dx / l, dz / l];
}
function collide(e, rad = .3) {
  for (const o of obstacles()) {
    const dx = e.x - o.x, dz = e.z - o.z, d = hyp(dx, dz), rr = o.r + rad;
    if (d < rr && d > 1e-4) { e.x = o.x + dx / d * rr; e.z = o.z + dz / d * rr; }
  }
  const r = hyp(e.x, e.z);
  if (Math.abs(r - R_WALL) < .45 + rad && !inGapAng(angOf(e.x, e.z))) { const t = r < R_WALL ? R_WALL - .45 - rad : R_WALL + .45 + rad; e.x *= t / r; e.z *= t / r; }
}
const turn = (a, b, k) => a + angDiff(b, a) * Math.min(1, k);
function moveTo(e, tx, tz, spd, dt, arrive = .35) {
  const dd = hyp(tx - e.x, tz - e.z);
  if (dd < arrive) { e.spd = 0; return true; }
  const [wx, wz] = route(e, tx, tz);
  let dx = wx - e.x, dz = wz - e.z; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
  [dx, dz] = avoid(e, dx, dz, wx, wz);
  const st = Math.min(spd * dt, dd);
  e.x += dx * st; e.z += dz * st; collide(e, .28);
  e.ry = turn(e.ry, Math.atan2(dx, dz), dt * 10); e.spd = spd; e.walk += spd * dt * 2.2;
  return false;
}
const face = (e, x, z, dt) => { e.ry = turn(e.ry, Math.atan2(x - e.x, z - e.z), dt * 10); };

// ------------------------------------------------------------------ heat & time
const isBed = () => G.mode !== "menu" && (G.t >= 19.6 && G.t < 30.4) || G.bliz > .5;
function tempAt(x, z) {
  let T = G.amb;
  if (G.heatR > .3) { const d = hyp(x, z); T += G.boost * (1 - sstep(G.heatR - .6, G.heatR + 1.4, d)) * (1 + .3 * clamp(1 - d / G.heatR, 0, 1)); }
  return T;
}
const campNPCs = () => G.npcs.filter(n => !n.dead && (n.st !== "arrive" && n.st !== "gate" && n.st !== "leave"));
const aliveCount = () => campNPCs().length;

// ------------------------------------------------------------------ resource nodes
function nearestNode(type, x, z, maxD = 1e9) {
  let best = null, bd = maxD * maxD;
  for (const n of nodes) if (n.type === type && n.amt > 0) { const d = (n.x - x) ** 2 + (n.z - z) ** 2 + n.busy * 6; if (d < bd) { bd = d; best = n; } }
  return best;
}
const CHIP_COL = { wood: [0x8a5a30, 0xd9b27a, 0x2c5a48], coal: [0x1d1f24, 0x5d6370, 0xeef5ff], meat: [0xc2434d, 0x7b5535, 0xeef5ff] };
function hitNode(n, loud) {
  n.amt--; n.shake = .25;
  const c = CHIP_COL[n.type]; for (let i = 0; i < 5; i++) chip(n.x, n.type === "wood" ? 1.1 : .8, n.z, pick(c));
  if (loud) { if (n.type === "wood") { SFX.noise(.07, .22, 1700, "bandpass", 0, 2); SFX.tone(190, .05, "square", .05); } else if (n.type === "coal") { SFX.noise(.06, .25, 3200, "bandpass", 0, 3); SFX.tone(900, .04, "square", .04); } else SFX.noise(.08, .2, 600, "lowpass"); }
  if (n.amt <= 0) { n.regrow = NODE_REGROW[n.type]; if (n.type === "meat") burst(n.x, .8, n.z, 0xeef5ff, 10); }
}
function updNodes(dt) {
  for (const n of nodes) {
    n.shake = Math.max(0, n.shake - dt); n.busy = 0;
    if (n.amt <= 0) { n.regrow -= dt; if (n.regrow <= 0) { n.amt = n.max; n.grow = 0; if (n.type === "meat") { n.x = n.hx + rand(-2, 2); n.z = n.hz + 6; n.wx = n.hx; n.wz = n.hz; } } }
    n.grow = Math.min(1, n.grow + dt * 1.5);
    if (n.type === "meat" && n.amt > 0) {
      const near = hyp(G.p.x - n.x, G.p.z - n.z) < 2.6 || G.npcs.some(m => m.node === n && hyp(m.x - n.x, m.z - n.z) < 2.6);
      if (near) continue;
      n.wt -= dt;
      if (n.wt <= 0 || hyp(n.wx - n.x, n.wz - n.z) < .2) { n.wt = rand(2, 5); n.wx = clamp(n.hx + rand(-3, 3), -8, 8); n.wz = clamp(n.hz + rand(-2.5, 2.5), 14.5, 23); }
      const dx = n.wx - n.x, dz = n.wz - n.z, d = hyp(dx, dz);
      if (d > .2) { const s = Math.min(d, .8 * dt); n.x += dx / d * s; n.z += dz / d * s; n.ry = turn(n.ry, Math.atan2(dx, dz), dt * 3); }
    }
  }
}

// ------------------------------------------------------------------ survivors
function addNPC(x, z, w = 100, st = "idle") {
  const n = {
    id: npcId++, x, z, ry: rand(0, TAU), w, h: 100, st, tx: x, tz: z, wait: rand(0, 2), job: null, phase: "go", node: null, home: null, hidden: false,
    carry: [], sick: false, dead: false, walk: 0, spd: 0, swing: 0, coat: pick(NPC_COATS), pants: pick([0x2e3440, 0x4a3a2a, 0x3a4050]), skin: pick(SKINS),
    spot: rand(0, TAU), spotR: rand(2.6, 3.5), harvT: 0, dropT: 0, hop: rand(0, 6), T: 0, lblS: ""
  };
  n.lbl = label("fc-wb", "<i></i><em></em>"); n.lbl.el.style.display = "none"; n.bar = n.lbl.el.firstChild; n.icon = n.lbl.el.lastChild;
  G.npcs.push(n); return n;
}
function assignHomes() {
  const shelters = G.buildings.filter(b => BDEF[b.type].shelter).sort((a, b) => BDEF[b.type].warm - BDEF[a.type].warm);
  const cap = new Map(shelters.map(b => [b, BDEF[b.type].shelter]));
  campNPCs().forEach(n => { n.home = null; for (const b of shelters) if (cap.get(b) > 0) { cap.set(b, cap.get(b) - 1); n.home = b; break; } });
}
function assignJobs() {
  const cn = campNPCs();
  cn.forEach(n => { if (n.job && !G.buildings.includes(n.job)) n.job = null; });
  G.buildings.filter(b => BDEF[b.type].jobs).forEach(b => {
    let have = cn.filter(n => n.job === b).length;
    for (const n of cn) { if (have >= BDEF[b.type].jobs) break; if (!n.job && n.st !== "enter") { n.job = b; n.phase = "go"; have++; } }
  });
}
function killNPC(n) {
  const inCamp = n.st !== "gate" && n.st !== "arrive";
  n.dead = true; n.hidden = false; n.job = null; n.carry.length = 0; n.spd = 0;
  if (inCamp && G.mode === "play") G.deaths++;
  n.lbl.remove();
  if (G.mode !== "menu") { if (!(G.frzT > 0)) { G.frzN = 0; if (G.mode !== "demo") float(n.x, 2.2, n.z, "❄️ Frozen", "hurt"); } G.frzN = (G.frzN || 0) + 1; G.frzT = 1.2; SFX.tone(1400, .3, "sine", .05, -900); burst(n.x, 1, n.z, 0xbfe8ff, 8); }
  assignHomes(); assignJobs();
}
function dropFor(res, x, z) {
  if (res === "meat") {
    const m = G.pads.get("meat"); if (m) return m;
  } else {
    const f = G.pads.get("fuel");
    if (f && G.fuel + (f.pend.fuel || 0) < G.fuelCap * .85) return f;
  }
  // helpers only feed the fire and the kitchen; building and upgrading is the player's job
  const f = G.pads.get("fuel"); return f && padAccepts(f, res) ? f : null;
}
function updNPC(n, dt) {
  if (n.dead) return;
  n.swing = Math.max(0, n.swing - dt * 2.5);
  const T = n.hidden && n.home ? tempAt(n.home.x, n.home.z) + BDEF[n.home.type].warm : tempAt(n.x, n.z);
  n.T = T;
  const hungry = G.food <= 0, fm = G.freezeFast || 1;
  if (T >= 0 || G.mode === "menu") n.w = Math.min(100, n.w + (5 + .25 * T) * dt * (G.warmFast || 1));
  else n.w = Math.max(0, n.w - (-T) * .07 * (hungry ? 1.5 : 1) * fm * dt);
  if (n.w < 12) n.h -= 3.2 * dt * fm; else if (n.w > 45 && !hungry) n.h = Math.min(100, n.h + 2 * dt);
  if (n.h < 50) n.sick = true; else if (n.h > 85) n.sick = false;
  if (n.h <= 0) return killNPC(n);
  const st = n.st;
  if (st === "arrive") { if (moveTo(n, n.tx, n.tz, 2.3, dt, .2)) n.st = "gate"; return; }
  if (st === "gate") { n.spd = 0; face(n, n.x, n.z + 5, dt); return; }
  if (st === "leave") { if (moveTo(n, n.tx, n.tz, 2.3, dt, .5)) { n.dead = true; n.gone = true; n.lbl.remove(); } return; }
  if (st === "enter") { if (moveTo(n, n.tx, n.tz, 3.0, dt, .5)) { n.st = "idle"; n.wait = rand(0, 1); assignHomes(); assignJobs(); } return; }
  if (G.mode === "demo" && G.demoHold) { n.spd = 0; return; }
  if (isBed()) {
    n.st = "home";
    if (n.home) { const [dx, dz] = doorOf(n.home); if (!n.hidden && moveTo(n, dx, dz, 2.6, dt, .5)) n.hidden = true; }
    else if (moveTo(n, Math.sin(n.spot) * n.spotR, Math.cos(n.spot) * n.spotR, 2.6, dt)) face(n, 0, 0, dt);
    return;
  }
  if (n.hidden) { n.hidden = false; if (n.home) { const [dx, dz] = doorOf(n.home); n.x = dx; n.z = dz; } n.st = "idle"; }
  if (n.sick || n.w < 35 || (n.st === "warm" && n.w < 92)) {
    n.st = "warm";
    if (moveTo(n, Math.sin(n.spot) * n.spotR, Math.cos(n.spot) * n.spotR, n.sick ? 1.6 : 2.6, dt)) face(n, 0, 0, dt);
    return;
  }
  if (n.job) { n.st = "job"; return work(n, dt); }
  n.st = "idle";
  if (n.wait > 0) { n.wait -= dt; n.spd = 0; return; }
  if (moveTo(n, n.tx, n.tz, 1.8, dt)) {
    n.wait = rand(1.5, 5);
    for (let k = 0; k < 6; k++) { const a = rand(0, TAU), r = rand(3, 8.5), x = Math.sin(a) * r, z = Math.cos(a) * r; if (!obstacles().some(o => hyp(o.x - x, o.z - z) < o.r + .8)) { n.tx = x; n.tz = z; break; } }
  }
}
function work(n, dt) {
  const b = n.job, res = BDEF[b.type].res;
  if (n.phase === "go") {
    if (n.carry.length >= 4) { n.phase = "deliver"; return; }
    if (!n.node || n.node.amt <= 0) n.node = nearestNode(res, n.x, n.z);
    if (!n.node) { if (n.carry.length) n.phase = "deliver"; else { const [dx, dz] = doorOf(b); moveTo(n, dx, dz, 2.2, dt); } return; }
    n.node.busy++;
    if (moveTo(n, n.node.x, n.node.z, 2.5, dt, res === "meat" ? 1.6 : 1.3)) { n.phase = "harvest"; n.harvT = .9; }
  } else if (n.phase === "harvest") {
    const nd = n.node;
    if (!nd || nd.amt <= 0 || hyp(nd.x - n.x, nd.z - n.z) > 2.2) { n.phase = n.carry.length >= 2 ? "deliver" : "go"; return; }
    face(n, nd.x, nd.z, dt); n.spd = 0;
    n.harvT -= dt;
    if (n.harvT < .35 && n.swing <= 0) n.swing = 1;
    if (n.harvT <= 0) { n.harvT = .9; hitNode(nd, false); n.carry.push(res); if (n.carry.length >= 4 || nd.amt <= 0) n.phase = n.carry.length >= 2 || nd.amt > 0 ? "deliver" : "go"; }
  } else {
    if (!n.carry.length) { n.phase = "go"; return; }
    const p = dropFor(res, n.x, n.z);
    if (!p) { const [dx, dz] = doorOf(b); moveTo(n, dx, dz, 2.2, dt); return; }
    if (moveTo(n, p.x, p.z, 2.5, dt, .8)) {
      n.dropT -= dt;
      if (n.dropT <= 0) { n.dropT = .14; if (padAccepts(p, res)) { n.carry.pop(); sendItem(p, res, n.x, 1.1 + n.carry.length * .25, n.z); } }
    }
  }
}

// ------------------------------------------------------------------ refugees at the gate
function spawnRefugees(n) {
  const grp = { m: [], asked: false };
  for (let i = 0; i < n; i++) {
    const r = addNPC(rand(-1.2, 1.2), -31 - i * 1.3, rand(62, 75), "arrive");
    r.tx = n > 1 ? -2 + i * 4 / (n - 1) : 0; r.tz = GATE_WAIT - (i % 2) * .9; r.coat = pick([0x6a6a70, 0x7a6450, 0x5a6470, 0x806a5a]);
    grp.m.push(r);
  }
  G.refQ.push(grp);
  if (G.mode === "play") alertMsg("🚶 Survivors approach the gate!", 2000);
}
async function askRefugees(grp) {
  grp.asked = true;
  const live = grp.m.filter(m => !m.dead); if (!live.length) return;
  const g = G; g.modal = true; SFX.tone(660, .15, "triangle", .1); SFX.tone(880, .2, "triangle", .1, 0, .15);
  const i = await AK.choose({
    title: "Strangers at the gate!", sub: `${live.length} freezing survivors beg to come in.<br>More hands to work · more mouths to feed.`,
    options: [{ icon: "🤝", label: "Let them in" }, { icon: "🚪", label: "Turn away" }]
  });
  if (g !== G) return;
  G.modal = false;
  admit(grp, i === 0);
}
function admit(grp, yes) {
  const live = grp.m.filter(m => !m.dead);
  if (yes) {
    live.forEach((m, k) => { m.st = "enter"; const a = rand(-1, 1) + (k % 2 ? Math.PI : 0), r = rand(3, 6); m.tx = Math.sin(a) * r; m.tz = Math.cos(a) * r; });
    if (G.mode === "play") AK.toast(`+${live.length} survivors!`, "#8dff9b");
    G.cheer = 1.2; SFX.coin();
  } else live.forEach(m => { m.st = "leave"; m.tx = m.x + rand(-3, 3); m.tz = -36; });
}

// ------------------------------------------------------------------ heroes
function addHero(type, instant) {
  const d = HDEF[type], k = HERO_ORDER.indexOf(type), [hx, hz] = HERO_PADS[k];
  const h = { type, d, k, x: hx, z: hz, ry: Math.atan2(-hx, -hz), hp: d.hp, max: d.hp, ko: false, cd: 0, walk: 0, spd: 0, swing: 0, healT: 0 };
  h.lbl = label("fc-wb ally", `<i></i><em>${d.icon}</em>`, 2); h.lbl.tall = true; h.bar = h.lbl.el.firstChild; h.lblS = "";
  G.heroes.push(h);
  if (!instant) {
    SFX.levelup(); burst(hx, 1.2, hz, 0xffd84a, 18); float(hx, 2.8, hz, `${d.icon} ${d.name} joined!`, "res"); G.cheer = 1.2;
    if (G.mode === "play") AK.toast(`${d.icon} ${d.name} joined the squad!`, "#ffd84a");
  }
  G.padsDirty = true;
  return h;
}
function nearestEnemy(x, z, maxD) {
  let best = null, bd = maxD;
  for (const e of G.enemies) if (!e.flee && e.hp > 0) { const d = hyp(e.x - x, e.z - z); if (d < bd) { bd = d; best = e; } }
  return best;
}
function hurtEnemy(e, dmg, kx, kz) {
  if (e.hp <= 0) return;
  e.hp -= dmg; e.hit = .15;
  float(e.x, 1.6, e.z, "-" + Math.round(dmg), "dmg");
  if (kx !== undefined) { const d = hyp(e.x - kx, e.z - kz) || 1; e.x += (e.x - kx) / d * .35; e.z += (e.z - kz) / d * .35; }
  if (e.hp <= 0) {
    burst(e.x, .8, e.z, e.kind === "wolf" ? 0x8c939e : 0x6a2a2a, 12); SFX.hit();
    e.lbl.remove();
    if (e.kind === "wolf" && Math.random() < .5) { G.food += 2; float(e.x, 1.2, e.z, "+2 🍖", "heal res"); }
  }
}
function updHero(h, dt) {
  h.swing = Math.max(0, h.swing - dt * 2.5);
  if (h.ko) { h.spd = 0; return; }
  const d = h.d;
  if (d.heal) {
    h.healT -= dt;
    let tgt = null, worst = .92;
    for (const o of G.heroes) if (!o.ko && o.hp / o.max < worst) { worst = o.hp / o.max; tgt = o; }
    for (const n of G.npcs) if (!n.dead && !n.hidden && n.st !== "gate" && n.st !== "arrive" && n.h / 100 < worst && hyp(n.x, n.z) < 12) { worst = n.h / 100; tgt = n; }
    if (tgt && tgt !== h) {
      if (moveTo(h, tgt.x, tgt.z, 3.4, dt, 2.2)) {
        face(h, tgt.x, tgt.z, dt);
        if (tgt.max) tgt.hp = Math.min(tgt.max, tgt.hp + 14 * dt); else { tgt.h = Math.min(100, tgt.h + 14 * dt); tgt.w = Math.min(100, tgt.w + 8 * dt); }
        if (h.healT <= 0) { h.healT = .8; float(tgt.x, 2, tgt.z, "+", "heal"); h.swing = 1; }
      }
      return;
    }
  }
  const foe = nearestEnemy(h.x, h.z, 30);
  if (foe && hyp(foe.x, foe.z) < 15) {
    h.cd -= dt;
    if (moveTo(h, foe.x, foe.z, 3.8, dt, d.range)) {
      face(h, foe.x, foe.z, dt);
      if (h.cd <= 0) {
        h.cd = d.cd; h.swing = 1;
        if (d.range > 2) { G.arrows.push({ x: h.x, y: 1.2, z: h.z, tgt: foe, t: 0 }); SFX.shoot(); }
        else { hurtEnemy(foe, d.dmg, h.x, h.z); SFX.hit(); }
      }
    }
    return;
  }
  h.cd = Math.max(0, h.cd - dt);
  if (h.hp < h.max) h.hp = Math.min(h.max, h.hp + 3 * dt);
  const [hx, hz] = HERO_PADS[h.k];
  if (moveTo(h, hx, hz, 3, dt)) face(h, 0, 0, dt);
}

// ------------------------------------------------------------------ wolves & raiders
function spawnEnemies(kind, n) {
  for (let i = 0; i < n; i++) {
    const a = kind === "wolf" ? pick([-Math.PI / 2, Math.PI / 2, 0, Math.PI * .75, -Math.PI * .75]) + rand(-.25, .25) : Math.PI + rand(-.3, .3), r = 30 + rand(0, 4);
    const hp = kind === "wolf" ? 40 + 3 * G.day : 80 + 4 * G.day;
    const e = { kind, x: Math.sin(a) * r, z: Math.cos(a) * r, ry: a + Math.PI, hp, max: hp, spd: kind === "wolf" ? 3.6 : 2.6, dmg: kind === "wolf" ? 9 : 12, cd: rand(0, 1), walk: 0, hit: 0, flee: false, tgt: null, retT: 0, swing: 0, stealT: 0 };
    e.lbl = label("fc-wb hp", "<i></i>", 1.5); e.bar = e.lbl.el.firstChild; e.lblS = "";
    G.enemies.push(e);
  }
  if (G.mode === "play") {
    alertMsg(kind === "wolf" ? "🐺 A wolf pack is coming!" : "🏴 Raiders! Protect the furnace!", 2400);
    if (kind === "wolf") { SFX.tone(380, 1.1, "sine", .09, 260); SFX.tone(420, 1.3, "sine", .06, 300, .5); } else SFX.boom();
  }
}
function pickTarget(e) {
  let best = null, bd = 1e9;
  const consider = (o, w = 1) => { const d = hyp(o.x - e.x, o.z - e.z) * w; if (d < bd) { bd = d; best = o; } };
  if (e.kind === "raider") {
    consider(G.p, 1); G.heroes.forEach(h => !h.ko && consider(h));
    return bd < 3.5 ? best : "furnace";
  }
  consider(G.p, 1.15); G.heroes.forEach(h => !h.ko && consider(h));
  G.npcs.forEach(n => !n.dead && !n.hidden && n.st !== "leave" && consider(n, .9));
  return best;
}
function hurt(t, dmg, from) {
  if (t === G.p) {
    flashRed();
    if (G.stack.length) { const r = G.stack.pop(); chip(G.p.x, 1.4, G.p.z, CHIP_COL[r][0]); float(G.p.x, 2.4, G.p.z, `-1 ${RES_ICON[r]}`, "hurt"); }
    else float(G.p.x, 2.4, G.p.z, "ouch!", "hurt");
    SFX.hit(); return;
  }
  if (t.max) {
    t.hp -= dmg; float(t.x, 2.2, t.z, "-" + dmg, "hurt");
    if (t.hp <= 0) { t.hp = 0; t.ko = true; float(t.x, 2.6, t.z, "KO!", "hurt"); SFX.tone(220, .4, "sawtooth", .07, -120); }
    return;
  }
  t.h -= dmg; t.w = Math.max(0, t.w - dmg * .5); float(t.x, 2, t.z, "-" + dmg, "hurt");
  if (t.h <= 0) killNPC(t);
}
function updEnemy(e, dt) {
  e.hit = Math.max(0, e.hit - dt); e.swing = Math.max(0, e.swing - dt * 2.5);
  if (e.hp <= 0) return;
  if (e.flee) {
    const r = hyp(e.x, e.z) || 1;
    moveTo(e, e.x / r * 40, e.z / r * 40, e.spd * 1.2, dt);
    if (r > 33) { e.hp = 0; e.lbl.remove(); }
    return;
  }
  e.retT -= dt;
  if (e.retT <= 0 || !e.tgt || (e.tgt !== "furnace" && (e.tgt.dead || e.tgt.ko || e.tgt.hidden))) { e.retT = .5; e.tgt = pickTarget(e); }
  e.cd -= dt;
  if (e.tgt === "furnace") {
    const r = hyp(e.x, e.z) || 1;
    if (moveTo(e, e.x / r * 2.6, e.z / r * 2.6, e.spd, dt, .5)) {
      face(e, 0, 0, dt);
      if (G.fuel > 0) { G.fuel = Math.max(0, G.fuel - 2.5 * dt); e.stealT -= dt; if (e.stealT <= 0) { e.stealT = .8; e.swing = 1; float(e.x, 2, e.z, "-🔥", "hurt"); SFX.noise(.1, .15, 900, "bandpass"); } }
    }
    return;
  }
  const t = e.tgt; if (!t) return;
  if (moveTo(e, t.x, t.z, e.spd, dt, 1.05)) {
    face(e, t.x, t.z, dt);
    if (e.cd <= 0) { e.cd = 1.05; e.swing = 1; hurt(t, e.dmg, e); }
  }
}


// ------------------------------------------------------------------ effects: chips, flying items, arrows, embers
function chip(x, y, z, col, sp = 1) {
  if (G.chips.length > 85) G.chips.shift();
  G.chips.push({ x, y, z, vx: rand(-2, 2) * sp, vy: rand(2, 4.5) * sp, vz: rand(-2, 2) * sp, life: .8, c: col, r: rand(0, TAU) });
}
function burst(x, y, z, col, n) { if (!G) return; for (let i = 0; i < n; i++) chip(x, y, z, col, 1.5); }
function embersBurst(n) { for (let i = 0; i < n; i++) spawnEmber(true); }
function spawnEmber(big) {
  const e = embers.find(e => e.age >= e.life); if (!e) return;
  const top = Math.random() < .5;
  e.x = top ? rand(-.2, .2) : rand(-.35, .35); e.y = top ? furnTop : 1.3; e.z = top ? rand(-.2, .2) : 1.25;
  e.vx = rand(-.5, .5) * (big ? 3 : 1); e.vy = rand(1.5, 3.2) * (big ? 1.5 : 1); e.vz = rand(-.5, .5) * (big ? 3 : 1); e.age = 0; e.life = rand(.8, 1.6);
}
function updFx(dt) {
  for (let i = G.chips.length - 1; i >= 0; i--) {
    const c = G.chips[i]; c.vy -= 12 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += dt * 8;
    if (c.y < .07) { c.y = .07; c.vy *= -.3; c.vx *= .6; c.vz *= .6; }
    c.life -= dt; if (c.life <= 0) G.chips.splice(i, 1);
  }
  for (let i = G.fliers.length - 1; i >= 0; i--) {
    const f = G.fliers[i]; f.t += dt / f.dur;
    if (f.t >= 1) { G.fliers.splice(i, 1); landItem(f); }
  }
  for (let i = G.arrows.length - 1; i >= 0; i--) {
    const a = G.arrows[i], t = a.tgt;
    const dx = t.x - a.x, dz = t.z - a.z, dy = .8 - a.y, d = hyp(dx, dy, dz), s = 22 * dt;
    a.ry = Math.atan2(dx, dz);
    if (t.hp <= 0 || d < s + .2) { G.arrows.splice(i, 1); if (t.hp > 0) hurtEnemy(t, HDEF.archer.dmg, a.x, a.z); continue; }
    a.x += dx / d * s; a.y += dy / d * s; a.z += dz / d * s;
  }
}

// ------------------------------------------------------------------ input: floating joystick + keys
const keys = new Set(), MOVE_KEYS = ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"];
addEventListener("keydown", e => { const k = e.key.toLowerCase(); if (mode === "play" && MOVE_KEYS.includes(k)) { keys.add(k); e.preventDefault(); } });
addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());
const joy = { on: false, id: -1, ox: 0, oy: 0, dx: 0, dy: 0 };
const joyR = () => VW * .14;
function joyShow(x, y, dx, dy) {
  U.joy.classList.add("on"); U.joy.style.transform = `translate(${x}px,${y}px)`; U.knob.style.transform = `translate(${dx}px,${dy}px)`;
}
function joyOff() { joy.on = false; joy.dx = joy.dy = 0; U.joy.classList.remove("on"); }
cvs.addEventListener("pointerdown", e => {
  if (mode !== "play" || !G || AK.paused || G.modal || G.over) return;
  const r = AK.stage.getBoundingClientRect();
  joy.on = true; joy.id = e.pointerId; joy.ox = e.clientX - r.left; joy.oy = e.clientY - r.top; joy.dx = joy.dy = 0;
  try { cvs.setPointerCapture(e.pointerId); } catch (_) { }
  joyShow(joy.ox, joy.oy, 0, 0);
});
cvs.addEventListener("pointermove", e => {
  if (!joy.on || e.pointerId !== joy.id) return;
  const r = AK.stage.getBoundingClientRect(), R = joyR();
  let dx = e.clientX - r.left - joy.ox, dy = e.clientY - r.top - joy.oy; const d = hyp(dx, dy);
  if (d > R) { joy.ox += dx / d * (d - R); joy.oy += dy / d * (d - R); dx = dx / d * R; dy = dy / d * R; }
  joy.dx = dx; joy.dy = dy; joyShow(joy.ox, joy.oy, dx, dy);
});
["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => cvs.addEventListener(ev, e => { if (e.pointerId === joy.id) joyOff(); }));

// ------------------------------------------------------------------ the player
const carryCap = () => 8 + 2 * (G.day + 1);
function updPlayer(dt) {
  const p = G.p;
  let ix = 0, iz = 0;
  if (G.auto) { ix = G.auto[0]; iz = G.auto[1]; }
  else if (mode === "play") {
    if (keys.has("a") || keys.has("arrowleft")) ix -= 1; if (keys.has("d") || keys.has("arrowright")) ix += 1;
    if (keys.has("w") || keys.has("arrowup")) iz -= 1; if (keys.has("s") || keys.has("arrowdown")) iz += 1;
    if (joy.on) { const R = joyR(); ix += joy.dx / R; iz += joy.dy / R; }
  }
  const m = Math.min(1, hyp(ix, iz));
  if (m > .12) {
    if (!G.moved) G.moved = true;
    if (G.rest && !G.auto) setRest(false);
    const l = hyp(ix, iz), spd = (G.mode === "demo" ? 7.5 : 5.6) * m;
    p.x += ix / l * spd * dt; p.z += iz / l * spd * dt; collide(p, .35);
    p.ry = turn(p.ry, Math.atan2(ix, iz), dt * 14); p.walk += spd * dt * 2.2; p.spd = spd;
  } else p.spd = 0;
  const r = hyp(p.x, p.z); if (r > 24) { p.x *= 24 / r; p.z *= 24 / r; }
  p.swing = Math.max(0, p.swing - dt * 3.4);
  p.cd -= dt; p.harvestT -= dt * G.demoFast;
  const foe = nearestEnemy(p.x, p.z, 2.3);
  if (foe) {
    if (p.cd <= 0) { p.cd = .42; p.swing = 1; face(p, foe.x, foe.z, 1); hurtEnemy(foe, 14 + 3 * G.day, p.x, p.z); SFX.hit(); }
  } else if (G.stack.length < carryCap()) {
    let nd = null, bd = 1e9;
    for (const n of nodes) if (n.amt > 0) { const d = hyp(n.x - p.x, n.z - p.z); if (d < (n.type === "meat" ? 2.1 : n.type === "coal" ? 1.9 : 1.75) && d < bd) { bd = d; nd = n; } }
    if (nd && p.harvestT <= 0) {
      p.harvestT = .32; p.swing = 1; if (p.spd === 0) face(p, nd.x, nd.z, 1);
      hitNode(nd, true); G.stack.push(nd.type); SFX.tone(700 + G.stack.length * 15, .05, "triangle", .05, 0, .04);
      if (G.stack.length >= carryCap()) { float(p.x, 3.6, p.z, "MAX!", "res"); SFX.tone(1000, .12, "square", .05); }
    }
  }
  // deposit while standing on a pad
  p.padT -= dt * G.demoFast;
  if (G.stack.length && p.padT <= 0) {
    for (const pad of G.pads.values()) {
      if (Math.abs(pad.x - p.x) > pad.half || Math.abs(pad.z - p.z) > pad.half) continue;
      for (let i = G.stack.length - 1; i >= 0; i--) if (padAccepts(pad, G.stack[i])) {
        const r = G.stack.splice(i, 1)[0];
        sendItem(pad, r, p.x - Math.sin(p.ry) * .45, 1.2 + i * .22, p.z - Math.cos(p.ry) * .45);
        p.padT = .06; break;
      }
      if (p.padT > 0) break;
    }
  }
}

// ------------------------------------------------------------------ objectives
function objState(ob) {
  const [k, a, n] = ob.o, al = aliveCount();
  if (G.forceObj && k !== "survive") return [true, ""];
  switch (k) {
    case "lit": return [G.lit, ""];
    case "build": return [G.built[a] >= n, `${Math.min(G.built[a], n)}/${n}`];
    case "lvl": return [G.lvl >= a, `Lv${G.lvl}`];
    case "pop": return [al >= a, `${al}/${a}`];
    case "cook": return [G.cooked >= a, `${Math.min(G.cooked, a)}/${a}`];
    case "food": return [G.food >= a, `${Math.min(a, Math.floor(G.food))}/${a}`];
    case "heroes": return [G.heroes.length >= a, `${G.heroes.length}/${a}`];
    case "alive": return [al >= a, `${al}/${a}`];
    default: return [G.t >= 31, G.t < 19 ? "☀️" : "🌙"];
  }
}
function updObjectives() {
  if (U.obj._g !== G) {
    U.obj.innerHTML = ""; U.obj._g = G;
    G.objs.forEach(ob => { ob.el = document.createElement("div"); ob.el.innerHTML = `${objLabel(ob.o)}<span></span>`; ob.sp = ob.el.lastChild; U.obj.appendChild(ob.el); });
  }
  G.objs.forEach(ob => {
    const [ok, txt] = objState(ob), k = ob.o[0];
    const done = k === "alive" ? ok : ob.done || ok;
    if (done && !ob.done && k !== "survive" && k !== "alive" && G.mode === "play") { ob.el.classList.remove("just"); void ob.el.offsetWidth; ob.el.classList.add("just"); SFX.coin(); }
    ob.done = done;
    ob.el.classList.toggle("done", done);
    if (ob.sp.textContent !== txt) ob.sp.textContent = done && k !== "alive" ? "" : txt;
  });
}
const tasksDone = () => G.objs.every(ob => ob.o[0] === "survive" || ob.o[0] === "alive" || ob.done);
function setRest(on) {
  if (!G) return;
  G.rest = on; G.ts = on ? 5 : 1;
  if (on) { AK.toast("⏩ Resting until dawn…", "#ffd77a"); joyOff(); }
}
U.rest.querySelector("button").addEventListener("click", e => { e.stopPropagation(); SFX.click(); if (G && mode === "play" && !G.over) setRest(true); });

// ------------------------------------------------------------------ end of a day
function winDay() {
  G.over = true; U.alert.classList.remove("on"); joyOff(); setRest(false);
  const alive = aliveCount(), dead = G.deaths;
  const stars = dead === 0 ? 3 : dead <= Math.max(1, Math.round(G.startPop * .1)) ? 2 : 1;
  if (G.day < DAYS.length - 1) {
    try {
      localStorage.setItem(SNAP(G.day + 1), JSON.stringify({ lvl: G.lvl, built: G.built, heroes: G.heroes.map(h => h.type), pop: alive, food: Math.round(G.food), fuelFrac: Math.max(.4, G.fuel / G.fuelCap), lit: true, paid: G.paid }));
    } catch (e) { }
  }
  G.cheer = 3;
  AK.levelWon(stars, 30 + 8 * (G.day + 1) + 2 * alive);
}
function loseDay(kind) {
  G.over = true; U.alert.classList.remove("on"); joyOff(); setRest(false);
  if (kind === "fire") AK.levelLost({ title: "The fire went out", sub: "The furnace died and the cold crept in.<br>Keep feeding it wood and coal!", emoji: "🧊" });
  else if (kind === "frozen") AK.levelLost({ title: "FROZEN!", sub: "Everyone froze solid.<br>Only 1% of players keep them all alive…", emoji: "🥶" });
  else {
    const miss = G.objs.filter(ob => !ob.done && ob.o[0] !== "survive").map(ob => objLabel(ob.o).toLowerCase()).join(", ");
    AK.levelLost({ title: "Not ready!", sub: `Dawn came, but the camp still had to: ${miss}.`, emoji: "🌅" });
  }
}

// ------------------------------------------------------------------ one simulation step
function step(dt) {
  const def = G.def;
  G.time += dt;
  if (G.clockOn) G.t += (G.t < 19 ? 12 / def.day : 12 / def.night) * dt;
  G.night = sstep(18.2, 20, G.t) * (1 - sstep(29.2, 31, G.t));
  const bz = def.bliz;
  G.bliz = G.forceBliz !== undefined ? G.forceBliz : bz ? sstep(bz[0], bz[0] + .8, G.t) * (1 - sstep(bz[1] - .8, bz[1], G.t)) : 0;
  G.amb = lerp(def.amb[0], def.amb[1], G.night) - 14 * G.bliz;
  const ff = G.fuel / G.fuelCap;
  const tr = G.fuel > 0 ? (3.6 + 1.6 * G.lvl) * (.5 + .5 * ff) : 0;
  G.heatR = lerp(G.heatR, tr, 1 - Math.exp(-dt * (tr > G.heatR ? 3 : 1.2)));
  G.boost = 26 + 6 * G.lvl;
  const alive = aliveCount();
  if (G.lit && G.fuel > 0) G.fuel = Math.max(0, G.fuel - (.14 + .012 * alive) * (1 + .4 * G.night) * (1 + .6 * G.bliz) * (1 + .08 * (G.lvl - 1)) * (G.burnMul || 1) * dt);
  G.food = Math.max(0, G.food - .011 * alive * dt);
  G.cheer = Math.max(0, G.cheer - dt);

  if (G.mode === "play") {
    for (const e of G.ev) if (!e.done && G.t >= e.t) {
      e.done = true;
      if (e.k === "ref") {
        let n = e.n; const po = G.objs.find(o => o.o[0] === "pop");
        if (po && !po.done) { const later = G.ev.filter(x => !x.done && x.k === "ref").length; n = Math.max(n, Math.ceil((po.o[1] - aliveCount()) / (later + 1))); }
        spawnRefugees(clamp(n, 1, 6));
      } else spawnEnemies(e.k === "wolf" ? "wolf" : "raider", e.n);
    }
    for (const grp of G.refQ) if (!grp.asked && grp.m.every(m => m.dead || m.st === "gate") && !G.modal && !G.over) { askRefugees(grp); return; }
  }
  updNodes(dt);
  updPlayer(dt);
  for (const n of G.npcs) updNPC(n, dt);
  if (G.npcs.some(n => n.gone)) G.npcs = G.npcs.filter(n => !n.gone);
  for (const h of G.heroes) updHero(h, dt);
  for (const e of G.enemies) updEnemy(e, dt);
  if (G.enemies.some(e => e.hp <= 0)) G.enemies = G.enemies.filter(e => e.hp > 0);
  if (G.t >= 30.3 && !G.dawned) {
    G.dawned = true; G.enemies.forEach(e => e.flee = true);
    G.heroes.forEach(h => { if (h.ko) { h.ko = false; h.hp = h.max * .6; } });
    if (G.mode === "play") { alertMsg("🌅 Dawn is breaking!", 1800); SFX.levelup(); }
  }
  updFx(dt);
  if (G.padsDirty) syncPads();
  if (G.mode !== "play" || G.over) return;
  // fire-out rule
  const out = (G.lit && G.fuel <= 0) || (!G.lit && G.t >= 19);
  if (out) {
    G.outT += dt;
    if (G.alertFire <= 0) { G.alertFire = 5; alertMsg(G.lit ? "❄️ The fire is OUT! Feed it now!" : "🔥 Light the furnace!", 2600); SFX.tone(300, .4, "sawtooth", .06, -100); }
    if (G.outT > (G.night > .5 ? 28 : 45)) return loseDay("fire");
  } else {
    G.outT = Math.max(0, G.outT - dt * 2);
    if (G.lit && ff < .18 && G.alertFire <= 0) { G.alertFire = 8; alertMsg("🔥 The fire is dying!", 2000); }
  }
  G.alertFire -= dt;
  if (G.bliz > .3 && !G.blizWarned) { G.blizWarned = true; alertMsg("🌨️ BLIZZARD! Everyone inside!", 2600); SFX.noise(1.6, .15, 500, "bandpass", 0, 1); }
  G.objT -= dt;
  if (G.objT <= 0) { G.objT = .2; updObjectives(); }
  if (aliveCount() === 0 && !G.npcs.some(n => !n.dead && n.st === "enter")) return loseDay("frozen");
  if (G.t >= 31) { updObjectives(); return G.objs.every(o => o.done || o.o[0] === "survive") ? winDay() : loseDay("dawn"); }
}


// ------------------------------------------------------------------ drawing: characters
const WHITE = 0xffffff, METAL = 0xc8ccd4;
function part(k, i, x, y, z, rx, rz, col, sc = 1) {
  _l.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, 0, rz, "XYZ")), _s.set(sc, sc, sc));
  _m.multiplyMatrices(_b, _l); rig[k].setMatrixAt(i, _m); rig[k].setColorAt(i, _c.set(col));
}
function swingAng(s) { if (s <= 0) return 0; const ph = 1 - s; return ph < .35 ? lerp(0, -2.7, ph / .35) : lerp(-2.7, -.4, (ph - .35) / .65); }
// o: {x,z,ry,walk,spd,swing}; c: {coat,pants,hood,skin,trim,tool}
function drawChar(o, c, sc = 1, extra = {}) {
  if (rigI >= RIG_N) return -1;
  const i = rigI++, y = extra.y || 0;
  _b.compose(_v.set(o.x, y, o.z), _q.setFromEuler(_e.set(extra.lie || 0, o.ry, 0, "YXZ")), _s.set(sc, sc, sc));
  const amp = Math.min(1, (o.spd || 0) / 2.5), sw = Math.sin(o.walk || 0) * .75 * amp;
  part("legL", i, -.1, .47, 0, sw, 0, c.pants); part("legR", i, .1, .47, 0, -sw, 0, c.pants);
  part("torso", i, 0, .78, 0, 0, 0, c.coat);
  const aL = extra.armsUp ? -2.6 : extra.carry ? -.9 : -sw * .8, aR = o.swing > 0 ? swingAng(o.swing) : extra.armsUp ? -2.6 : extra.carry ? -.9 : sw * .8;
  part("armL", i, -.25, 1.02, 0, aL, -.12, c.coat); part("armR", i, .25, 1.02, 0, aR, .12, c.coat);
  part("hood", i, 0, 1.27, 0, 0, 0, c.hood); part("face", i, 0, 1.25, .15, 0, 0, c.skin); part("trim", i, 0, 1.25, .13, 0, 0, c.trim);
  if (c.tool) part("tool", i, .25, 1.02, 0, aR, .12, c.tool); else part("tool", i, 0, 0, 0, 0, 0, 0, 0);
  if (!extra.noBlob) blob(o.x, o.z, extra.lie ? 1.3 : .9 * sc);
  return i;
}
const _cc = {};
function tinted(base, k, to) { return k <= 0 ? base : _c2.set(base).lerp(_c.set(to), k).getHex(); }
function npcCols(n) {
  if (n.dead) return { coat: 0xcbeaff, pants: 0xa8d4f4, hood: 0xd8f0ff, skin: 0xe4f6ff, trim: WHITE, tool: 0 };
  const k = clamp((62 - n.w) / 62, 0, .7);
  _cc.coat = tinted(n.coat, k, 0xa8d4ff); _cc.pants = tinted(n.pants, k, 0xa8d4ff); _cc.hood = tinted(n.coat, k * .8 + .1, 0x203040);
  _cc.skin = n.sick ? 0xa8cf86 : tinted(n.skin, k, 0xcfe6ff); _cc.trim = 0xf4efe6; _cc.tool = n.job && n.st === "job" ? METAL : 0;
  return _cc;
}
const PLAYER_C = { coat: 0xff7a1a, pants: 0x2a3550, hood: 0xe8651a, skin: 0xf0c8a0, trim: 0xfff6ea, tool: METAL };
const RAIDER_C = { coat: 0x5a2a2a, pants: 0x2a2a2a, hood: 0x1f1f22, skin: 0xb98a6a, trim: 0x6a6a6a, tool: 0x8a8a8a };
function stackOn(o, list, sc, back = -.42) {
  let y = 0, col = 0;
  for (let k = 0; k < list.length; k++) {
    const t = list[k], h = A.ITEM_H[t];
    if (y > 2.9) { y = 0; col++; }
    _b.compose(_v.set(o.x, 0, o.z), _q.setFromEuler(_e.set(0, o.ry, 0)), _s.set(sc, sc, sc));
    _l.compose(_v.set(0, 1.0 + y + h / 2, back - col * .42), _q.setFromEuler(_e.set(0, (k % 3 - 1) * .12, 0)), _s.set(1, 1, 1));
    _m.multiplyMatrices(_b, _l); drawItem(t, _m); y += h;
  }
}

// ------------------------------------------------------------------ drawing: the whole frame
const easeBack = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function draw(now, dt) {
  blobI = 0; rigI = 0; itemI.wood = itemI.coal = itemI.meat = 0;
  let ti = 0, si = 0, ci = 0, ei = 0, wi = 0, chI = 0;
  const T = now / 1000;
  // nodes
  for (const n of nodes) {
    const sh = n.shake > 0 ? Math.sin(T * 70) * n.shake * .35 : 0;
    if (n.type === "wood") {
      if (n.amt > 0) { const s = n.s * (.6 + .4 * n.amt / n.max) * easeBack(n.grow); setM(treeM, ti++, n.x, 0, n.z, n.ry, s, s, sh * .5, sh); blob(n.x, n.z, 1.8 * s); }
      else setM(stumpM, si++, n.x, 0, n.z, n.ry, n.s);
    } else if (n.type === "coal") {
      if (n.amt > 0) { const s = n.s * (.55 + .45 * n.amt / n.max) * easeBack(n.grow); setM(coalM, ci++, n.x + sh * .3, 0, n.z, n.ry, s); }
    } else if (n.amt > 0) {
      const s = easeBack(n.grow); setM(elkM, ei++, n.x + sh * .3, 0, n.z, n.ry, s); blob(n.x, n.z, 1.6 * s);
    }
  }
  treeM.count = ti; stumpM.count = si; coalM.count = ci; elkM.count = ei;
  if (G) {
    const p = G.p, cold = G.mode === "menu" ? 0 : 0;
    drawChar(p, PLAYER_C, 1.4, { carry: G.stack.length > 0 && p.swing <= 0 });
    stackOn(p, G.stack, 1.4);
    for (const n of G.npcs) {
      if (n.hidden || n.gone) continue;
      const hop = !n.dead && G.cheer > 0 && n.spd < .1 ? Math.abs(Math.sin(T * 9 + n.hop)) * .35 : 0;
      drawChar(n, npcCols(n), 1.25, { y: hop, armsUp: hop > 0, carry: n.carry.length > 0 && !n.dead });
      if (n.carry.length) stackOn(n, n.carry, 1.25);
    }
    for (const h of G.heroes) {
      const d = h.d, c = { coat: d.coat, pants: 0x2a2f3a, hood: d.hood, skin: 0xe8b890, trim: 0xf4efe6, tool: d.tool ? (h.type === "smith" ? 0x9aa0ac : 0x8a6a3a) : 0 };
      drawChar(h, c, 1.45, h.ko ? { lie: -1.45 } : {});
    }
    for (const e of G.enemies) {
      if (e.hp <= 0) continue;
      if (e.kind === "raider") { drawChar(e, e.hit > 0 ? { ...RAIDER_C, coat: 0xff6a6a } : RAIDER_C, 1.3); continue; }
      if (wi >= 30) continue;
      const sw = Math.sin(e.walk || 0) * .8 * Math.min(1, e.spd / 2), lunge = e.swing > 0 ? Math.sin(e.swing * Math.PI) * .45 : 0;
      _b.compose(_v.set(e.x + Math.sin(e.ry) * lunge, 0, e.z + Math.cos(e.ry) * lunge), _q.setFromEuler(_e.set(0, e.ry, 0)), _s.set(1.15, 1.15, 1.15));
      wolfB.setMatrixAt(wi, _b); wolfB.setColorAt(wi, _c.set(e.hit > 0 ? 0xff7070 : WHITE));
      _l.compose(_v.set(0, .44, .3), _q.setFromEuler(_e.set(sw, 0, 0)), _s.set(1, 1, 1)); _m.multiplyMatrices(_b, _l); wolfF.setMatrixAt(wi, _m);
      _l.compose(_v.set(0, .44, -.3), _q.setFromEuler(_e.set(-sw, 0, 0)), _s.set(1, 1, 1)); _m.multiplyMatrices(_b, _l); wolfH.setMatrixAt(wi, _m);
      blob(e.x, e.z, 1.3); wi++;
    }
    // flying items
    for (const f of G.fliers) {
      const t = f.t, x = lerp(f.x0, f.x1, t), z = lerp(f.z0, f.z1, t), y = lerp(f.y0, .3, t) + f.h * 4 * t * (1 - t);
      _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(t * 5, f.ry + t * 6, 0)), _s.set(1, 1, 1)); drawItem(f.r, _m);
    }
    for (const c of G.chips) { if (chI >= 90) break; setM(chipM, chI, c.x, c.y, c.z, c.r, Math.min(1, c.life * 2), undefined, c.r * .7); chipM.setColorAt(chI++, _c.set(c.c)); }
    let ai = 0;
    for (const a of G.arrows) { if (ai >= 24) break; setM(arrowM, ai++, a.x, a.y, a.z, a.ry); }
    arrowM.count = ai;
    // building pop
    for (const b of G.buildings) if (b.popT < 1) { b.popT = Math.min(1, b.popT + dt * 1.6); const s = easeBack(b.popT); b.grp.scale.set(s, s, s); } else if (b.popT !== 9) { b.popT = 9; b.grp.scale.set(1, 1, 1); }
    if (furnPop < 1) { furnPop = Math.min(1, furnPop + dt * 1.5); const s = .6 + .4 * easeBack(furnPop); furnace.scale.set(s, s, s); } else furnace.scale.set(1, 1, 1);
    // pads pulse
    G.pads.forEach(pd => { pd.mesh.material.opacity = .65 + .3 * Math.sin(T * 4 + pd.x); });
  } else { arrowM.count = 0; }
  // furnace flames
  const ff = G && G.fuel > 0 ? clamp(G.fuel / G.fuelCap, .15, 1) : 0;
  let fi = 0;
  if (ff > 0) for (let k = 0; k < 6; k++) {
    const a = k / 6 * TAU + T * .6, fl = .7 + .3 * Math.sin(T * 13 + k * 2.1) + .2 * Math.sin(T * 7.3 + k);
    setM(flames, fi++, Math.sin(a) * .22, furnTop - .1, Math.cos(a) * .22, a, (.7 + .5 * ff) * (.8 + .2 * fl), (1 + 1.3 * ff) * fl);
  }
  flames.count = fi;
  rig.legL; RIG_PARTS.forEach(k => { rig[k].count = rigI; rig[k].instanceMatrix.needsUpdate = true; if (rig[k].instanceColor) rig[k].instanceColor.needsUpdate = true; });
  wolfB.count = wolfF.count = wolfH.count = wi;
  chipM.count = chI; blobs.count = blobI;
  ["wood", "coal", "meat"].forEach(t => { itemM[t].count = itemI[t]; itemM[t].instanceMatrix.needsUpdate = true; });
  [treeM, stumpM, coalM, elkM, wolfB, wolfF, wolfH, chipM, arrowM, flames, blobs].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
}

// ------------------------------------------------------------------ environment: light, fog, particles, vignettes
const _bg = new THREE.Color();
function env(now, dt) {
  const T = now / 1000;
  const n0 = G ? G.night : 0, bz = G ? G.bliz : 0, t = G ? G.t : 12;
  // the ad shows the camp at dusk-ish brightness so the furnace, people and gate stay readable
  const n = G && G.mode === "demo" ? n0 * .45 : n0;
  const dusk = sstep(16.5, 18.6, t) * (1 - sstep(19.4, 21, t)) + sstep(28.6, 29.8, t) * (1 - sstep(30.2, 31.2, t));
  _bg.copy(C_DAY).lerp(C_DUSK, dusk * .55).lerp(C_NIGHT, n).lerp(n > .5 ? C_BLIZN : C_BLIZ, bz * .8);
  scene.background.copy(_bg); scene.fog.color.copy(_bg);
  scene.fog.near = camDist * lerp(.85, .62, bz); scene.fog.far = camDist * lerp(2.2, 1.7, bz);
  hemi.intensity = lerp(1.35, .62, n) * (1 - .15 * bz);
  hemi.color.setHex(0xe4f0ff).lerp(_c.setHex(0x7894e0), n); hemi.groundColor.setHex(0x7e8aa0).lerp(_c.setHex(0x26345a), n);
  sun.intensity = lerp(1.7, .35, n) * (1 - .55 * bz);
  sun.color.setHex(0xfff0dc).lerp(_c.setHex(0xffa070), dusk * .7).lerp(_c.setHex(0x8fb0ff), n);
  // fire
  const ff = G && G.fuel > 0 ? clamp(G.fuel / G.fuelCap, 0, 1) : 0, lit = ff > 0;
  const flick = .85 + .1 * Math.sin(T * 17) + .06 * Math.sin(T * 31 + 1);
  const lvl = G ? G.lvl : 1;
  fireLight.intensity = lit ? (5 + 1.5 * lvl) * (.5 + .5 * ff) * flick * (.3 + .9 * n) : 0;
  fireLight.distance = G ? 4 + G.heatR * 1.5 : 12;
  matFire.color.setHex(0x2a2224).lerp(_c.setHex(0xffb050), lit ? (.4 + .6 * ff) * flick : 0);
  matWin.color.setHex(0x40383a).lerp(_c.setHex(0xffc070), sstep(.15, .7, Math.max(n, bz * .7)));
  heatRing.scale.set(G ? Math.max(.01, G.heatR) : 6, G ? Math.max(.01, G.heatR) : 6, 1);
  heatRing.material.opacity = lit || !G ? (.35 + .5 * n + .2 * bz) * (.9 + .1 * flick) : 0;
  // smoke
  if (G) {
    const rate = lit ? 5 + 4 * ff : G.lit ? 2 : 0;
    if (Math.random() < rate * dt) { const s = smoke.find(s => s.age >= s.life); if (s) { s.x = rand(-.15, .15); s.y = furnTop + .2; s.z = rand(-.15, .15); s.age = 0; s.life = rand(2.6, 3.6); s.vx = rand(.2, .6); s.dark = !lit; } }
    if (lit && Math.random() < (6 + 20 * ff) * dt) spawnEmber(false);
  }
  const wind = .5 + bz * 9;
  { const pa = smokeP.geometry.attributes.position.array, ca = smokeP.geometry.attributes.color.array;
    smoke.forEach((s, i) => {
      s.age += dt;
      if (s.age < s.life) { s.y += dt * 1.3; s.x += dt * (s.vx + wind * .12); s.z += dt * .15; }
      const a = s.age < s.life ? (1 - s.age / s.life) * Math.min(1, s.age * 3) * (1 - .75 * bz) * (1 - .45 * n) : 0, g = s.dark ? .4 : lerp(.85, .62, n);
      pa[i * 3] = s.x; pa[i * 3 + 1] = s.age < s.life ? s.y : -99; pa[i * 3 + 2] = s.z;
      ca[i * 4] = ca[i * 4 + 1] = g; ca[i * 4 + 2] = g + .04; ca[i * 4 + 3] = a * .55;
    });
    smokeP.geometry.attributes.position.needsUpdate = smokeP.geometry.attributes.color.needsUpdate = true; }
  { const pa = emberP.geometry.attributes.position.array, ca = emberP.geometry.attributes.color.array;
    embers.forEach((e, i) => {
      e.age += dt;
      if (e.age < e.life) { e.x += (e.vx + wind * .3) * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.vy -= .6 * dt; }
      const a = e.age < e.life ? 1 - e.age / e.life : 0;
      pa[i * 3] = e.x; pa[i * 3 + 1] = a > 0 ? e.y : -99; pa[i * 3 + 2] = e.z;
      ca[i * 4] = 1; ca[i * 4 + 1] = .45 + .4 * a; ca[i * 4 + 2] = .1; ca[i * 4 + 3] = a;
    });
    emberP.geometry.attributes.position.needsUpdate = emberP.geometry.attributes.color.needsUpdate = true; }
  // snow around the camera focus
  { const pa = snowP.geometry.attributes.position.array, cx = camera.position.x, cz = G ? G.fz : 0, sp = 1 + bz * 1.8;
    for (let i = 0; i < SNOW_N; i++) {
      let x = pa[i * 3], y = pa[i * 3 + 1], z = pa[i * 3 + 2];
      y -= snowV[i * 2] * sp * dt; x += (Math.sin(T * 1.3 + snowV[i * 2 + 1]) * .4 + wind) * dt;
      if (y < 0) { y += 22; }
      if (x < cx - 24) x += 48; else if (x > cx + 24) x -= 48;
      if (z < cz - 24) z += 48; else if (z > cz + 24) z -= 48;
      pa[i * 3] = x; pa[i * 3 + 1] = y; pa[i * 3 + 2] = z;
    }
    snowP.geometry.attributes.position.needsUpdate = true;
    snowP.material.size = .2 + bz * .12; snowP.material.opacity = lerp(.95, .7, n); }
}

// ------------------------------------------------------------------ HUD + labels + guide
const fmtClock = t => { const h = Math.floor(t) % 24, m = Math.floor((t % 1) * 60 / 10) * 10; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`; };
let hudT = 0;
const _vis = [];
const hideL = L => { if (L.vis !== false) { L.vis = false; L.el.style.display = "none"; } };
// greedy declutter: highest priority first; try small vertical nudges, otherwise hide
function placeLabels() {
  const lim = blockers(); _vis.length = 0;
  for (const L of labels) {
    if (!L.on) { hideL(L); continue; }
    const [sx, sy, sz] = toScreen(L.x, L.y, L.z);
    if (sz > 1 || sx < -60 || sx > VW + 60 || sy < -60 || sy > VH + 60) { hideL(L); continue; }
    L.sx = sx; L.sy = sy; _vis.push(L);
  }
  _vis.sort((a, b) => b.prio - a.prio);
  const placed = [];
  for (const L of _vis) {
    const bar = L.el.classList.contains("fc-wb");
    if (bar) { L.w = VW * .085; L.h = VW * (L.tall ? .062 : .026); }
    else if (!L.sz) {
      if (L.vis !== true) { L.vis = true; L.el.style.display = ""; }
      L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; L.sz = L.w > 0;
    }
    const w = L.w, h = L.h, g = bar ? h * .8 : h + 3;
    const tries = bar ? [0, L.dy, -g, g] : [0, L.dy, -g, g, -2 * g, 2 * g];
    if (!bar) for (const b of lim.rects) tries.push(b[3] + 2 - (L.sy - h));
    if (!bar) tries.push(lim.top + 2 - (L.sy - h));
    let dy = null;
    for (const d of tries) {
      if (Math.abs(d) > VH * .12) continue;
      const r = [L.sx - w / 2, L.sy + d - h, L.sx + w / 2, L.sy + d];
      if (r[1] < lim.top || hitAny(r, lim.rects) || hitAny(r, placed)) continue;
      dy = d; placed.push(r); break;
    }
    if (dy === null) { hideL(L); continue; }
    L.dy = dy;
    if (L.vis !== true) { L.vis = true; L.el.style.display = ""; }
    L.el.style.transform = `translate(${L.sx.toFixed(1)}px,${(L.sy + dy).toFixed(1)}px) translate(-50%,-100%)`;
  }
}
function hud(dt) {
  if (!G) return;
  // labels
  const pl = G.p;
  let nCold = 0;
  for (const n of G.npcs) if (!n.dead && !n.gone && !n.hidden && !n.sick && n.w < 25) nCold++;
  const many = nCold >= 3 && G.mode !== "menu";
  for (const n of G.npcs) {
    if (n.dead || n.gone) continue;
    const L = n.lbl, show = !n.hidden && G.mode !== "menu" && (n.w < 92 || n.sick || n.st === "gate");
    L.on = show; if (!show) continue;
    L.x = n.x; L.y = 1.95; L.z = n.z;
    const cls = n.sick ? "fc-lbl fc-wb sick" : n.w < 40 ? "fc-lbl fc-wb cold" : "fc-lbl fc-wb";
    const v = Math.round(n.sick ? n.h : n.w), ic = n.sick ? "🤒" : n.w < 25 ? (many ? "" : "❄️") : n.st === "gate" ? "🙏" : "";
    L.prio = n.sick ? 1.3 : n.w < 25 ? 1.2 : 1; L.tall = !!ic;
    const key = cls + v + ic;
    if (key !== n.lblS) { n.lblS = key; L.el.className = cls; n.bar.style.width = v + "%"; n.icon.textContent = ic; }
  }
  for (const h of G.heroes) { const L = h.lbl; L.on = G.mode !== "menu"; L.x = h.x; L.y = 2.3; L.z = h.z; const v = Math.round(h.hp / h.max * 100) + "%"; if (v !== h.lblS) { h.lblS = v; h.bar.style.width = v; } }
  for (const e of G.enemies) { if (e.hp <= 0) continue; const L = e.lbl; L.on = e.hp < e.max; L.x = e.x; L.y = e.kind === "wolf" ? 1.5 : 2.2; L.z = e.z; const v = Math.round(e.hp / e.max * 100) + "%"; if (v !== e.lblS) { e.lblS = v; e.bar.style.width = v; } }
  if (!pl.lbl) pl.lbl = label("fc-max", "MAX", 5);
  pl.lbl.on = G.mode === "play" && G.stack.length >= carryCap(); pl.lbl.x = pl.x; pl.lbl.y = 1.6 + Math.min(G.stack.length, 13) * .23 + .4; pl.lbl.z = pl.z - .4;
  G.pads.forEach(p => { p.lbl.on = G.mode !== "menu"; p.mesh.visible = G.mode !== "menu"; });
  placeLabels();
  // many freezing people -> one summary chip instead of a pile of icons
  const coldTxt = many ? `🥶 ${nCold} survivors freezing!` : G.frzT > 0 && G.frzN >= 2 ? `🧊 ${G.frzN} survivors froze!` : "";
  G.frzT = (G.frzT || 0) - dt;
  if (U.cold.textContent !== coldTxt) U.cold.textContent = coldTxt;
  U.cold.classList.toggle("on", !!coldTxt && !G.over);
  // vignettes
  const pT = tempAt(pl.x, pl.z);
  const play = G.mode === "play" || G.mode === "demo";
  U.vig.style.opacity = play ? Math.min(G.mode === "demo" ? .55 : .85, clamp((-pT - 4) / 24, 0, 1) * .7 + G.bliz * .3) : 0;
  U.warm.style.opacity = play ? clamp(pT / 15, 0, 1) * .9 : 0;
  U.wind.style.opacity = G.bliz * .9;
  redT = Math.max(0, redT - dt); U.red.style.opacity = redT > 0 ? 1 : 0;
  alertT -= dt; if (alertT <= 0 && U.alert.classList.contains("on")) U.alert.classList.remove("on");
  hudT -= dt; if (hudT > 0) return; hudT = .12;
  if (G.mode === "play") updPadLabels(); else if (G.mode === "demo") updPadLabels();
  const tR = Math.min(20, Math.round(pT)), tO = Math.round(G.amb);
  U.tv.textContent = (tR > 0 ? "+" : "") + tR + "°C"; U.to.textContent = `outside ${tO}°`;
  U.temp.className = "fc-chip fc-temp " + (pT >= 3 ? "warm" : pT > -18 ? "cold" : "deadly");
  U.clockB.textContent = fmtClock(G.t); U.clock.classList.toggle("night", G.night > .5);
  U.clock.firstChild.textContent = G.night > .5 ? "🌙 " : G.t > 17 ? "🌇 " : "☀️ ";
  U.pop.textContent = aliveCount(); U.food.textContent = Math.floor(G.food);
  const ff = G.fuel / G.fuelCap; U.fuelU.style.width = (ff * 100).toFixed(1) + "%"; U.fuel.classList.toggle("low", ff < .2); U.lv.textContent = "Lv" + G.lvl;
  // rest button
  const canRest = G.mode === "play" && !G.over && !G.rest && tasksDone() && G.t < 30 && G.t > 8 && !G.enemies.length;
  U.rest.classList.toggle("on", canRest);
  // hint + guide arrow
  let hint = "";
  if (G.mode === "play" && G.day === 0) {
    if (!G.moved) hint = "👆 Drag anywhere to move";
    else if (!G.lit && !G.stack.length) hint = "🌲 Walk into the trees to chop wood";
    else if (!G.lit) hint = "🔥 Carry the wood to the furnace";
    else if (G.built.tent < 2 && G.time < 200) hint = G.stack.length ? "⛺ Stand on the blue pads to build" : "";
  }
  if (G.mode === "play" && G.food <= 0 && aliveCount() > 0) hint = "🍖 No food! People freeze faster";
  if (G.over) hint = "";
  if (U.hint.textContent !== hint) U.hint.textContent = hint;
  U.hint.classList.toggle("on", !!hint);
  guide();
}
function guideTarget() {
  if (G.mode !== "play" || G.over) return null;
  const p = G.p, ff = G.fuel / G.fuelCap, low = !G.lit || ff < .25;
  const fuelPad = G.pads.get("fuel"), has = r => G.stack.includes(r);
  const near = r => nearestNode(r, p.x, p.z);
  if (low) {
    if (has("wood") || has("coal")) return fuelPad;
    if (G.day <= 2 || !G.lit) return near("wood");
    return null;
  }
  if (G.day > 2) return null;
  let goal = null;
  for (const ob of G.objs) {
    if (ob.done) continue;
    const [k, a] = ob.o;
    G.pads.forEach(pd => { if (goal) return; if (k === "build" && pd.kind === "build" && pd.type === a) goal = pd; else if (k === "lvl" && pd.kind === "upg") goal = pd; else if (k === "cook" && pd.kind === "meat") goal = pd; });
    if (goal) break;
  }
  if (!goal) return null;
  if (goal.kind === "meat") return has("meat") ? goal : near("meat");
  const r = Object.keys(goal.need).find(r => left(goal, r) > 0);
  if (!r) return null;
  return has(r) ? goal : near(r);
}
function guide() {
  const t = guideTarget(), p = G.p;
  if (!t || hyp(t.x - p.x, t.z - p.z) < 1.6) { U.arrow.style.display = "none"; return; }
  let [sx, sy] = toScreen(t.x, t.mesh ? 1.6 : 3.6, t.z);
  const m = VW * .08, top = VW * .5;
  const cx = clamp(sx, m, VW - m), cy = clamp(sy, top, VH - m), clamped = cx !== sx || cy !== sy;
  let rot = 0;
  if (clamped) { const [px, py] = toScreen(p.x, 1, p.z); rot = Math.atan2(sy - py, sx - px) * 180 / Math.PI - 90; }
  U.arrow.style.display = "block";
  U.arrow.style.transform = `translate(${cx.toFixed(0)}px,${cy.toFixed(0)}px) rotate(${rot.toFixed(0)}deg)`;
}

// ------------------------------------------------------------------ camera + resize
function camUpdate(dt, now) {
  camera.aspect = VW / VH;
  camDist = clamp(6.3 / (Math.tan(15 * Math.PI / 180) * camera.aspect), 30, 62);
  camera.updateProjectionMatrix();
  if (!G) { camera.position.set(0, Math.sin(PITCH) * camDist, Math.cos(PITCH) * camDist); camera.lookAt(0, 0, 0); return; }
  if (G.mode === "menu") {
    const a = now / 1000 * .05, d = camDist * 1.05;
    camera.position.set(Math.sin(a) * Math.cos(PITCH) * d, Math.sin(PITCH) * d, Math.cos(a) * Math.cos(PITCH) * d);
    camera.lookAt(0, 0, 0); G.fx = camera.position.x; G.fz = camera.position.z * .3;
    return;
  }
  const tx = G.camT ? G.camT[0] : G.p.x, tz = (G.camT ? G.camT[1] : G.p.z) - 1.2;
  const k = 1 - Math.exp(-dt * 5);
  G.fx = lerp(G.fx, tx, k); G.fz = lerp(G.fz, tz, k);
  camera.position.set(G.fx, Math.sin(PITCH) * camDist, G.fz + Math.cos(PITCH) * camDist);
  camera.lookAt(G.fx, 0, G.fz);
}
AK.onResize(size => {
  VW = Math.max(1, size.w | 0); VH = Math.max(1, size.h | 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(VW, VH, false);
});

// ------------------------------------------------------------------ main loop (always renders, simulates when active)
let last = performance.now(), frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  frames++;
  const rdt = clamp((now - last) / 1000, 0, .05); last = now;
  const active = G && (mode === "play" || mode === "demo" || mode === "menu") && !AK.paused;
  if (active && !G.modal && !G.over) {
    let left = rdt * G.ts;
    while (left > 1e-4 && G && !G.over && !G.modal) { const d = Math.min(.05, left); left -= d; step(d); }
  } else if (active && G.over) {
    // keep the camp alive (fire, cheering) behind the result card
    G.cheer = Math.max(0, G.cheer - rdt); updFx(rdt);
  }
  const vdt = AK.paused ? 0 : rdt;
  if (G) camUpdate(rdt, now); else camUpdate(rdt, now);
  env(now, vdt);
  draw(now, vdt);
  hud(vdt);
  renderer.render(scene, camera);
}


// ------------------------------------------------------------------ AdKit hooks
function stop() {
  mode = "idle"; joyOff(); keys.clear();
  if (G) { G.auto = null; G.rest = false; G.ts = 1; G.modal = false; }
  U.rest.classList.remove("on"); U.arrow.style.display = "none"; U.hint.classList.remove("on"); U.alert.classList.remove("on");
  setMode("");
}
function start(n) {
  mode = "play";
  newGame(n, "play", loadSnap(n));
  AK.hudLabel("Day " + (n + 1));
  setMode("play"); updObjectives();
}
function menuBackdrop() {
  mode = "menu"; setMode("menu");
  newGame(5, "menu", preset(5));
  G.t = 21.2; G.clockOn = false; G.fuel = G.fuelCap * .9; G.burnMul = 0; G.p.x = 2.2; G.p.z = 3.6;
}

// the fake ad: the fire is dying and freezing survivors wait at the gate
async function demo(ak) {
  mode = "demo"; setMode("demo");
  const ok = () => ak.alive() && mode === "demo" && G;
  const setup = () => {
    newGame(0, "demo", { lvl: 1, built: { tent: 2 }, heroes: [], pop: 6, food: 10, fuelFrac: .05, lit: true, paid: {} });
    G.t = 19.3; G.clockOn = false; G.demoHold = true; G.burnMul = 0;
    G.npcs.forEach((n, i) => { const a = i / 6 * TAU + .5; n.x = Math.sin(a) * 3.1; n.z = Math.cos(a) * 3.1; n.w = 34; n.ry = a + Math.PI; });
    spawnRefugees(4); const grp = G.refQ[0]; grp.asked = true;
    grp.m.forEach(m => { m.x = m.tx; m.z = m.tz; m.st = "gate"; m.w = 30; });
    G.p.x = -2.7; G.p.z = .5; G.p.ry = -Math.PI / 2; G.camT = [0, -3.2]; G.fx = 0; G.fz = -4.4;
  };
  const btnPos = i => {
    const b = AK.stage.querySelectorAll(".ak-choices button")[i]; if (!b) return null;
    const r = b.getBoundingClientRect(), s = AK.stage.getBoundingClientRect();
    return [r.left - s.left + r.width * .5, r.top - s.top + r.height * .55, b];
  };
  const pickWith = async (hand, i) => {
    const pr = ak.choose({ title: "The fire is dying!", sub: "Freezing survivors wait at the gate…", options: [{ icon: "🪓", label: "Chop wood" }, { icon: "😴", label: "Go to sleep" }] });
    await ak.wait(500); if (!ok()) return false;
    const p = btnPos(i); if (!p) return false;
    await hand.move(p[0], p[1], 600); if (!ok()) return false;
    await hand.press(); if (!ok()) return false;
    p[2].click(); await pr; return ok();
  };
  const walk = async (hand, pts) => {
    const jx = VW * .5, jy = VH * .8, R = joyR();
    for (const [x, z] of pts) for (let k = 0; k < 120; k++) {
      if (!ok()) return false;
      const dx = x - G.p.x, dz = z - G.p.z, d = hyp(dx, dz); if (d < .35) break;
      const ix = dx / d, iz = dz / d; G.auto = [ix, iz];
      joyShow(jx, jy, ix * R * .8, iz * R * .8);
      hand.el.style.left = (jx + ix * R * .8) + "px"; hand.el.style.top = (jy + iz * R * .8) + "px";
      await ak.wait(40);
    }
    G.auto = null; joyOff(); return ok();
  };
  setup();
  await ak.wait(500); if (!ok()) return;
  const sp = ak.splash("Can you keep them <em>warm</em>?", 1500);
  await ak.wait(1500); if (!ok()) return;
  const hand = ak.hand(VW * .5, VH * .75, false);
  // wrong choice first
  if (!await pickWith(hand, 1)) return hand.remove();
  hand.el.style.opacity = "0";
  G.fuel = 0; G.freezeFast = 28; G.camT = [0, -3.2];
  SFX.noise(1.2, .18, 600, "lowpass");
  for (let k = 0; k < 12 && ok(); k++) { G.t += .12; await ak.wait(70); }
  await ak.wait(1300); if (!ok()) return hand.remove();
  SFX.fail();
  ak.splash(`<b style="color:#ff5b4a;font-size:1.4em">FAIL</b><br>They all <em>froze</em>…`, 1300);
  await ak.wait(1400); if (!ok()) return hand.remove();
  // the right choice
  setup(); hand.el.style.opacity = "";
  if (!await pickWith(hand, 0)) return hand.remove();
  G.camT = null; G.demoFast = 3;
  if (!await walk(hand, [[-13.1, .6]])) return hand.remove();
  hand.el.style.opacity = "0";
  for (let k = 0; k < 30 && ok() && G.stack.length < 6; k++) await ak.wait(50);
  if (!ok()) return hand.remove();
  hand.el.style.opacity = "";
  if (!await walk(hand, [[-2.7, .5], [-2.4, 3.0], [1.0, 2.8]])) return hand.remove();
  hand.remove();
  for (let k = 0; k < 20 && ok() && G.stack.length; k++) await ak.wait(50);
  if (!ok()) return;
  G.fuel = G.fuelCap; G.warmFast = 8; G.demoHold = false; embersBurst(30); SFX.boom(); G.camT = [0, -2];
  admit(G.refQ[0], true); G.cheer = 3;
  ak.toast("+4 survivors!", "#8dff9b"); AK.confetti(1800);
  await ak.wait(900); if (!ok()) return;
  ak.splash("Keep the fire <em>burning!</em>", 1600);
}

function onPause(p) { if (p) { joyOff(); keys.clear(); } }

if (DEBUG) window.frostDebug = {
  get G() { return G; }, get mode() { return mode; }, frames: () => frames,
  speed(s) { if (G) G.ts = s; }, complete() { if (G) G.forceObj = true; }, setT(t) { if (G) G.t = t; },
  win() { if (G) { G.forceObj = true; G.t = 30.95; } },
  kill() { if (G) G.npcs.slice().forEach(n => !n.dead && killNPC(n)); },
  fireout() { if (G) { G.fuel = 0; G.lit = true; G.outT = 60; } },
  give(r, n) { if (G) for (let i = 0; i < n; i++) G.stack.push(r); },
  tp(x, z) { if (G) { G.p.x = x; G.p.z = z; } },
  prof(n = 30) {
    const t = { env: 0, draw: 0, hud: 0, render: 0, step: 0 }, T = performance.now();
    for (let i = 0; i < n; i++) {
      let a = performance.now(); if (G) step(.016); t.step += performance.now() - a;
      a = performance.now(); env(T, .016); t.env += performance.now() - a;
      a = performance.now(); draw(T, .016); t.draw += performance.now() - a;
      a = performance.now(); hud(.016); t.hud += performance.now() - a;
      a = performance.now(); renderer.render(scene, camera); renderer.getContext().finish(); t.render += performance.now() - a;
    }
    for (const k in t) t[k] = +(t[k] / n).toFixed(2); t.calls = renderer.info.render.calls; t.tris = renderer.info.render.triangles; return t;
  }
};

requestAnimationFrame(loop);
AK.init({
  id: "frost", title: "Frost<em>Camp</em>", tagline: "Keep the fire burning. Keep them alive.", icon: "🔥",
  accent: "#5cc8ff", accent2: "#ff7a1a", background: "#0d1830", levels: DAYS.length,
  status: "Drag or WASD to move · stand by trees/rocks to gather · stand on pads to build · P pause",
  barCredit: "Parody of frozen-camp survival ads · original code & art",
  credit: "An original parody of the frozen-camp survival ads (Whiteout Survival). Not affiliated with Century Games. All code and art original.",
  windowTitle: "Frost Camp",
  levelName: n => `Day ${n + 1} · ${DAYS[n].name}`,
  start, stop, demo, onPause, menuBackdrop
});

