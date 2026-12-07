/* GATE RUNNER: an original parody of the math-gate squad runner from mobile game ads. Built on AdKit (../kit.js).
   World: the squad runs toward -z; "d" is distance along the lane (world z = -d). Lane is x in [-5, 5]. */
import * as THREE from "three";
import { LEVELS, DEMO, WEAPONS } from "./levels.js";
import { SOLDIER, LEG, HIP, LEGX, ZOMBIE, DOG, blobTex, buildTheme, buildBoss, canvasTex, lambert, basic, SRGB, hash } from "./art.js";

const AK = window.AdKit;
const LANE = 5, VMAX = 500, ZMAX = 320, DMAX = 80, BMAX = 240, PMAX = 280, RUN = 13, SPAWN = 140;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ------------------------------------------------------------ renderer (created once)
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
let PR = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(PR);
renderer.outputColorSpace = SRGB;
AK.view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 9 / 16, 0.5, 300);
const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.8);
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 10, 6);
scene.add(hemi, sun);
scene.fog = new THREE.Fog(0x000000, 50, 150);
let SW = 360, SH = 640;
AK.onResize(s => {
  SW = s.w; SH = s.h; renderer.setSize(s.w, s.h, false);
  camera.aspect = s.w / s.h;
  camera.fov = clamp(2 * Math.atan(Math.tan(20.5 * Math.PI / 180) / camera.aspect) * 180 / Math.PI, 50, 80);
  camera.updateProjectionMatrix();
});

// ------------------------------------------------------------ instanced pools
function inst(geo, mat, n, colors = false) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (colors) { const o = new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) m.setColorAt(i, o); }
  scene.add(m); return m;
}
const vcMat = lambert(0xffffff, { vertexColors: true });
const soldiers = inst(SOLDIER, vcMat, VMAX), legs = inst(LEG, vcMat, VMAX * 2);
const zombies = inst(ZOMBIE, vcMat, ZMAX, true), dogs = inst(DOG, vcMat, DMAX);
const bullets = inst(new THREE.BoxGeometry(.09, .09, 1), basic(0xffffff), BMAX, true); bullets.count = BMAX;
const parts = inst(new THREE.BoxGeometry(.18, .18, .18), basic(0xffffff), PMAX, true); parts.count = PMAX;
const ZT = [0xffffff, 0xffd0c8, 0xc8d8ff, 0xfff0a8, 0xd0ffd0, 0xe0c8ff].map(o => new THREE.Color(o));
for (let i = 0; i < ZMAX; i++) zombies.setColorAt(i, ZT[i % ZT.length]);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic(0x000000, { map: blobTex, transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = .02; scene.add(shadow);
const bossShadow = shadow.clone(); scene.add(bossShadow);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < BMAX; i++) bullets.setMatrixAt(i, ZERO);
for (let i = 0; i < PMAX; i++) parts.setMatrixAt(i, ZERO);

// raw matrix writers (column-major), no allocations
function mRotY(arr, i, x, y, z, a) {
  const o = i * 16, c = Math.cos(a), s = Math.sin(a);
  arr[o] = c; arr[o + 1] = 0; arr[o + 2] = -s; arr[o + 3] = 0; arr[o + 4] = 0; arr[o + 5] = 1; arr[o + 6] = 0; arr[o + 7] = 0;
  arr[o + 8] = s; arr[o + 9] = 0; arr[o + 10] = c; arr[o + 11] = 0; arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
}
function mRotX(arr, i, x, y, z, a) {
  const o = i * 16, c = Math.cos(a), s = Math.sin(a);
  arr[o] = 1; arr[o + 1] = 0; arr[o + 2] = 0; arr[o + 3] = 0; arr[o + 4] = 0; arr[o + 5] = c; arr[o + 6] = s; arr[o + 7] = 0;
  arr[o + 8] = 0; arr[o + 9] = -s; arr[o + 10] = c; arr[o + 11] = 0; arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
}
function mYZ(arr, i, x, y, z, yaw, roll) {
  const o = i * 16, c1 = Math.cos(yaw), s1 = Math.sin(yaw), c2 = Math.cos(roll), s2 = Math.sin(roll);
  arr[o] = c1 * c2; arr[o + 1] = s2; arr[o + 2] = -s1 * c2; arr[o + 3] = 0; arr[o + 4] = -c1 * s2; arr[o + 5] = c2; arr[o + 6] = s1 * s2; arr[o + 7] = 0;
  arr[o + 8] = s1; arr[o + 9] = 0; arr[o + 10] = c1; arr[o + 11] = 0; arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
}
function mScale(arr, i, x, y, z, sx, sy, sz) {
  const o = i * 16;
  arr[o] = sx; arr[o + 1] = 0; arr[o + 2] = 0; arr[o + 3] = 0; arr[o + 4] = 0; arr[o + 5] = sy; arr[o + 6] = 0; arr[o + 7] = 0;
  arr[o + 8] = 0; arr[o + 9] = 0; arr[o + 10] = sz; arr[o + 11] = 0; arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
}

// ------------------------------------------------------------ themes (lazy)
const themes = [];
let theme = null;
function setTheme(i) {
  if (!themes[i]) { themes[i] = buildTheme(i); scene.add(themes[i].group); }
  themes.forEach((t, k) => t && (t.group.visible = k === i));
  theme = themes[i];
  scene.background = theme.bg;
  scene.fog.color.set(theme.fog[0]); scene.fog.near = theme.fog[1]; scene.fog.far = theme.fog[2];
  hemi.color.set(theme.hemi[0]); hemi.groundColor.set(theme.hemi[1]); hemi.intensity = theme.hemi[2];
  sun.intensity = theme.sun; sun.color.set(theme.sunCol || 0xffffff);
}

// ------------------------------------------------------------ HTML HUD
const hud = AK.h(`<div id="rn-hud" class="off">
  <div class="rn-prog"><i></i><b>★</b><s>💀</s></div>
  <div class="rn-weap"><em>🔫</em><span>RIFLE</span></div>
  <div class="rn-boss"><span>BOSS</span><div><i></i><b></b></div></div>
  <div class="rn-badge" data-s></div>
  <div class="rn-badge red"></div><div class="rn-badge red"></div><div class="rn-badge red"></div>
</div>`);
AK.view.appendChild(hud);
const H = {
  progI: hud.querySelector(".rn-prog i"), progB: hud.querySelector(".rn-prog b"), weap: hud.querySelector(".rn-weap"),
  wIcon: hud.querySelector(".rn-weap em"), wName: hud.querySelector(".rn-weap span"),
  boss: hud.querySelector(".rn-boss"), bossName: hud.querySelector(".rn-boss span"), bossBar: hud.querySelector(".rn-boss i"), bossTxt: hud.querySelector(".rn-boss b"),
  badge: hud.querySelector("[data-s]"), hordes: [...hud.querySelectorAll(".rn-badge.red")]
};
const _v = new THREE.Vector3();
function project(x, y, z) { _v.set(x, y, z).project(camera); return _v.z < 1 && _v.z > -1; }
function popup(text, x, y, d, cls = "") {
  if (S.fast || !project(x, y, -d)) return;
  const el = document.createElement("div"); el.className = "rn-pop " + cls; el.textContent = text;
  el.style.left = ((_v.x + 1) / 2 * SW) + "px"; el.style.top = ((1 - _v.y) / 2 * SH) + "px";
  hud.appendChild(el); el.addEventListener("animationend", () => el.remove());
}
function setWeaponHud() {
  const w = WEAPONS[S.weapon]; H.wIcon.textContent = w.icon; H.wName.textContent = w.name;
  H.weap.classList.remove("pop"); void H.weap.offsetWidth; H.weap.classList.add("pop");
}
const fmt = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + "k" : String(n);

// ------------------------------------------------------------ sound helper
let sfxT = {};
function sfx(k, gap = 0) {
  if (S.fast || S.mode === "menu") return;
  const now = performance.now(); if (gap && now - (sfxT[k] || 0) < gap) return; sfxT[k] = now;
  AK.sfx[k] && AK.sfx[k]();
}
function tone(...a) { if (!S.fast && S.mode !== "menu") AK.sfx.tone(...a); }

// ------------------------------------------------------------ state
let S = { mode: "idle", fast: false };
let act = [];                  // live level objects
const sq = { wx: new Float32Array(VMAX), lz: new Float32Array(VMAX), tx: new Float32Array(VMAX), tz: new Float32Array(VMAX), ph: new Float32Array(VMAX) };
let V = 0;
const B = { x: new Float32Array(BMAX), d: new Float32Array(BMAX), d0: new Float32Array(BMAX), dmg: new Float32Array(BMAX), sp: new Float32Array(BMAX),
  rg: new Float32Array(BMAX), sz: new Float32Array(BMAX), hit: new Float32Array(BMAX), on: new Uint8Array(BMAX), w: new Uint8Array(BMAX) };
let bNext = 0;
const PT = { x: new Float32Array(PMAX), y: new Float32Array(PMAX), z: new Float32Array(PMAX), vx: new Float32Array(PMAX), vy: new Float32Array(PMAX),
  vz: new Float32Array(PMAX), life: new Float32Array(PMAX), s: new Float32Array(PMAX) };
let pNext = 0;
const _col = new THREE.Color();
const WCOL = WEAPONS.map(w => new THREE.Color(w.color));

function layoutSlots() {
  const n = V; if (!n) { S.halfW = .4; S.halfZ = .4; return; }
  const c = clamp(.5 - .0006 * n, .23, .5), R = c * Math.sqrt(n);
  const ex = Math.min(1, (S.wlim || 3.3) / R), ez = 1 / ex;
  for (let i = 0; i < n; i++) { const r = c * Math.sqrt(i + .5), a = i * 2.39996; sq.tx[i] = r * Math.cos(a) * ex; sq.tz[i] = r * Math.sin(a) * ez; }
  S.halfW = R * ex + .25; S.halfZ = R * ez + .3;
}
function setN(n, ox = 0, oz = 0) {
  n = Math.max(0, Math.floor(n));
  const nv = Math.min(n, VMAX);
  if (nv > V) for (let i = V; i < nv; i++) { sq.wx[i] = S.x + ox + rand(-.7, .7); sq.lz[i] = oz + rand(-.7, .7); sq.ph[i] = Math.random() * 6.28; }
  else if (nv < V && !S.fast) for (let i = nv; i < V && i < nv + 16; i++) burst(sq.wx[i], .7, S.d + sq.lz[i], 0x3a6cff, 2, 3);
  if (n !== S.N) S.badgeBump = true;
  V = nv; S.N = n; S.peak = Math.max(S.peak || 0, n);
  layoutSlots();
}
function burst(x, y, d, color, n, spd = 4) {
  if (S.fast) return;
  _col.set(color);
  for (let k = 0; k < n; k++) {
    const i = pNext; pNext = (pNext + 1) % PMAX;
    PT.x[i] = x; PT.y[i] = y; PT.z[i] = -d; PT.vx[i] = rand(-spd, spd); PT.vy[i] = rand(spd * .5, spd * 1.6); PT.vz[i] = rand(-spd, spd);
    PT.life[i] = rand(.5, .9); PT.s[i] = rand(.7, 1.5); parts.setColorAt(i, _col);
  }
  parts.instanceColor.needsUpdate = true;
}

// ------------------------------------------------------------ gate panels (pooled canvas textures)
const panelPool = [[], []];
const planeGeo = new THREE.PlaneGeometry(1, 1), postGeo = new THREE.BoxGeometry(.32, 4, .32), barGeo = new THREE.BoxGeometry(1, .3, .36);
const postMat = lambert(0xe9eef7);
function getPanel(wide) {
  const pool = panelPool[wide ? 1 : 0];
  let p = pool.pop();
  if (!p) {
    const cw = wide ? 512 : 256, ch = 176, o = document.createElement("canvas"); o.width = cw; o.height = ch;
    const tex = new THREE.CanvasTexture(o); tex.colorSpace = SRGB; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const plane = new THREE.Mesh(planeGeo, mat), bar = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0x4aa8ff }));
    const pl = new THREE.Mesh(postGeo, postMat), pr = new THREE.Mesh(postGeo, postMat);
    const g = new THREE.Group(); g.add(plane, bar, pl, pr); scene.add(g);
    p = { g, plane, bar, pl, pr, mat, tex, ctx: o.getContext("2d"), cw, ch, wide };
  }
  p.g.visible = true; p.mat.opacity = 1; p.fade = 0; p.flash = 0; p.dirty = true; p.lastLbl = "";
  return p;
}
function freePanel(p) { p.g.visible = false; panelPool[p.wide ? 1 : 0].push(p); }
const good = p => p.op === "x" || (p.op === "+" && p.v >= 0);
const label = p => p.op === "+" ? (p.v >= 0 ? "+" + p.v : "−" + (-p.v)) : (p.op === "x" ? "×" : "÷") + p.v;
function drawPanel(p) {
  const g = p.ctx, W = p.cw, Hh = p.ch, ok = good(p), txt = label(p);
  p.dirty = false; if (txt === p.lastLbl) return; p.lastLbl = txt;
  g.clearRect(0, 0, W, Hh);
  const gr = g.createLinearGradient(0, 0, 0, Hh);
  gr.addColorStop(0, ok ? "rgba(90,185,255,.72)" : "rgba(255,90,90,.72)"); gr.addColorStop(1, ok ? "rgba(20,90,240,.42)" : "rgba(210,20,30,.42)");
  g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  g.lineWidth = 10; g.strokeStyle = ok ? "rgba(190,235,255,.95)" : "rgba(255,200,200,.95)"; g.strokeRect(5, 5, W - 10, Hh - 10);
  const fs = Math.min(122, 232 / (txt.length * .62));
  g.font = `900 ${fs}px "Arial Black", "Arial Rounded MT Bold", Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = fs * .16; g.strokeStyle = ok ? "#06235e" : "#5a0610"; g.strokeText(txt, W / 2, Hh / 2 + 6);
  g.fillStyle = "#fff"; g.fillText(txt, W / 2, Hh / 2 + 6);
  p.tex.needsUpdate = true;
  p.bar.material.color.set(ok ? 0x4fb4ff : 0xff4a4a);
}
function parseTok(t) { const op = t[0] === "x" ? "x" : t[0] === "/" ? "/" : "+"; return { op, v: op === "+" ? parseInt(t, 10) : parseInt(t.slice(1), 10) }; }
function applyOp(n, p) { return p.op === "+" ? n + p.v : p.op === "x" ? n * p.v : Math.floor(n / p.v); }

// ------------------------------------------------------------ barrels and crates (pooled)
const barrelGeo = new THREE.CylinderGeometry(.78, .78, 1.55, 18), crateGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
const barrelMat = lambert(0xffffff, { map: canvasTex(128, 64, (g, w, h) => {
  g.fillStyle = "#2f6bff"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b3f9e"; g.fillRect(0, 6, w, 6); g.fillRect(0, h - 12, w, 6);
  g.fillStyle = "#ffffff"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(16 + i * 32, 32, 9, 0, 7); g.fill(); }
}) });
const crateMat = lambert(0xffffff, { map: canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = "#c98a3a"; g.fillRect(0, 0, w, h); g.fillStyle = "#8a5a20"; g.lineWidth = 6; g.strokeStyle = "#8a5a20"; g.strokeRect(3, 3, w - 6, h - 6);
  g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, h - 4); g.stroke(); g.fillStyle = "#ffe14a"; g.fillRect(22, 22, 20, 20);
}, false) });
const boxPool = { barrel: [], crate: [] };
function getBox(type) {
  let b = boxPool[type].pop();
  if (!b) {
    const o = document.createElement("canvas"); o.width = 160; o.height = 96;
    const tex = new THREE.CanvasTexture(o); tex.colorSpace = SRGB; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
    sp.scale.set(2.3, 1.38, 1); sp.position.y = 2.6;
    const body = new THREE.Mesh(type === "barrel" ? barrelGeo : crateGeo, type === "barrel" ? barrelMat : crateMat); body.position.y = .8;
    const g = new THREE.Group(); g.add(body, sp); scene.add(g);
    b = { g, body, sp, tex, ctx: o.getContext("2d"), type };
  }
  b.g.visible = true; b.g.rotation.set(0, 0, 0); b.body.rotation.set(0, 0, 0); b.last = -1;
  return b;
}
function freeBox(b) { b.g.visible = false; boxPool[b.type].push(b); }
function drawBox(o) {
  const b = o.m; if (b.last === o.n) return; b.last = o.n;
  const g = b.ctx; g.clearRect(0, 0, 160, 96);
  const crate = o.type === "crate";
  g.fillStyle = crate ? "#ffcf3a" : "#ffffff"; g.strokeStyle = crate ? "#5a3600" : "#0b2c7a"; g.lineWidth = 7;
  g.beginPath(); g.roundRect(6, 10, 148, 76, 30); g.fill(); g.stroke();
  g.font = '900 46px "Arial Black", Arial, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
  const txt = crate ? WEAPONS[Math.min(3, S.weapon + 1)].icon + " " + o.n : "🪖" + o.n;
  g.fillStyle = crate ? "#3a2400" : "#123b9e"; g.fillText(txt, 80, 52, 140);
  b.tex.needsUpdate = true;
}

// ------------------------------------------------------------ level objects
function spawnRow(r) {
  if (r.t === "g" || r.t === "w") {
    const specs = r.t === "w" ? [[-LANE, LANE, r.v]] : [[-LANE, 0, r.a], [0, LANE, r.b]];
    const o = { type: "gate", d: r.d, front: r.d, passed: false, panels: [] };
    for (const [x0, x1, tok] of specs) {
      const p = getPanel(r.t === "w"), w = x1 - x0;
      Object.assign(p, parseTok(tok)); p.x0 = x0; p.x1 = x1;
      p.g.position.set((x0 + x1) / 2, 0, -r.d);
      p.plane.scale.set(w - .35, 3.1, 1); p.plane.position.set(0, 1.95, 0);
      p.bar.scale.set(w, 1, 1); p.bar.position.set(0, 3.65, 0);
      p.pl.position.set(-w / 2, 2, 0); p.pr.position.set(w / 2, 2, 0);
      p.g.scale.set(1, 1, 1);
      drawPanel(p); o.panels.push(p);
    }
    act.push(o);
  } else if (r.t === "b" || r.t === "c") {
    const type = r.t === "b" ? "barrel" : "crate";
    const o = { type, d: r.d, front: r.d - .8, x: r.x, n: r.n, n0: r.n, gone: false, kick: 0, flash: 0 };
    o.m = getBox(type); o.m.g.position.set(r.x, 0, -r.d); drawBox(o);
    act.push(o);
  } else if (r.t === "z" || r.t === "k") {
    const dog = r.t === "k", vis = Math.min(r.n, dog ? 36 : 150), cols = dog ? 6 : 11, sx = dog ? 1.5 : .86, sz = dog ? 1.6 : .8;
    const o = { type: "horde", dog, d: r.d, n: r.n, n0: r.n, hp: r.hp, v: r.v, vis, ox: new Float32Array(vis), oz: new Float32Array(vis),
      ph: new Float32Array(vis), go: false, eng: false, tAcc: 0, dmg: 0, frontOff: 0, back: 0, cost: dog ? 2 : 1 };
    for (let i = 0; i < vis; i++) {
      const row = Math.floor(i / cols), c = i % cols;
      o.ox[i] = (c - (cols - 1) / 2) * sx + rand(-.2, .2); o.oz[i] = row * sz + rand(-.2, .2) + (c % 2) * .25; o.ph[i] = Math.random() * 6.28;
      o.back = Math.max(o.back, o.oz[i]);
    }
    o.front = o.d; act.push(o);
  }
}
function visCount(o) { return o.n <= 0 ? 0 : Math.max(1, Math.ceil(o.vis * o.n / o.n0)); }

// ------------------------------------------------------------ boss
let boss = null;
function makeBoss(cfg, len) {
  const b = buildBoss(cfg.kind);
  Object.assign(b, { type: "boss", d: len + 36, x: 0, hp: cfg.hp, hp0: cfg.hp, v: cfg.v, eat: cfg.eat, name: cfg.name, active: false, contact: false,
    dead: false, deadT: 0, eatAcc: 0, walk: 0, hitT: 0 });
  b.front = b.d - b.r;
  b.g.position.set(0, 0, -b.d); scene.add(b.g);
  boss = b; act.push(b);
}
function disposeBoss() {
  if (!boss) return;
  scene.remove(boss.g);
  boss.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  boss.mats.forEach(m => m.dispose());
  boss = null;
}

// ------------------------------------------------------------ start / stop
function clearLevel() {
  for (const o of act) {
    if (o.type === "gate") o.panels.forEach(freePanel);
    else if (o.m) freeBox(o.m);
  }
  act = []; disposeBoss();
  B.on.fill(0); for (let i = 0; i < BMAX; i++) bullets.setMatrixAt(i, ZERO); bullets.instanceMatrix.needsUpdate = true;
  PT.life.fill(0); for (let i = 0; i < PMAX; i++) parts.setMatrixAt(i, ZERO); parts.instanceMatrix.needsUpdate = true;
  zombies.count = 0; dogs.count = 0;
  hud.querySelectorAll(".rn-pop,.rn-hint").forEach(e => e.remove());
}
function begin(L, mode, o = {}) {
  clearLevel();
  S = { mode, fast: !!o.fast, L, d: 0, x: 0, tx: 0, N: 0, peak: 0, weapon: L.weapon || 0, t: 0, ri: 0, fireAcc: 0, shake: 0, runAmt: 1,
    ended: false, won: false, endT: 0, reported: false, result: null, engaged: false, halfW: .5, halfZ: .5, auto: o.auto || null, keys: 0,
    camX: 0, camY: 10, badgeBump: true, hint: 0 };
  V = 0; setN(L.start);
  for (let i = 0; i < V; i++) { sq.wx[i] = sq.tx[i]; sq.lz[i] = sq.tz[i]; }
  setTheme(L.theme);
  theme.arena.visible = mode !== "menu"; theme.arena.position.z = -L.len;
  if (mode !== "menu") makeBoss(L.boss, L.len);
  hud.classList.toggle("off", mode === "menu" || S.fast);
  H.boss.style.display = "none"; H.weap.style.display = mode === "play" ? "" : "none";
  setWeaponHud();
  last = performance.now();
}
function stop() {
  clearLevel(); S = { mode: "idle", fast: false }; hud.classList.add("off"); drag = null;
  if (tut) { tut.remove(); tut = null; }
}

// ------------------------------------------------------------ simulation step
function xMax() { return S.d > S.L.len + 1 ? Math.max(1.2, (theme ? theme.arenaW : 17) - 2 - S.halfW) : Math.max(1.3, LANE - .35 - S.halfW); }
function fire(dt) {
  const w = WEAPONS[S.weapon], n = S.N;
  if (!n || S.ended) return;
  const rate = Math.min(16, 2.5 + Math.sqrt(n)) * w.rate * (S.mode === "menu" ? .6 : 1);
  S.fireAcc += rate * dt;
  while (S.fireAcc >= 1) {
    S.fireAcc -= 1;
    const s = (Math.random() * V) | 0, i = bNext; bNext = (bNext + 1) % BMAX;
    B.on[i] = 1; B.x[i] = sq.wx[s] + .12 + rand(-.08, .08); B.d[i] = B.d0[i] = S.d + sq.lz[s] + .8; B.dmg[i] = n * w.dps / rate;
    B.sp[i] = w.speed; B.rg[i] = w.range; B.sz[i] = w.size; B.hit[i] = w.hit; B.w[i] = S.weapon;
    if (!S.fast) bullets.setColorAt(i, WCOL[S.weapon]);
    if (S.weapon === 3) sfx("whoosh", 260); else sfx("shoot", 110);
  }
  if (!S.fast) bullets.instanceColor.needsUpdate = true;
}
function hitTest(i, d0, d1) {
  const x = B.x[i];
  for (let k = 0; k < act.length; k++) {
    const o = act[k];
    if (o.front > d1) break;
    if (o.type === "gate") {
      if (o.passed || d0 > o.d + .4) continue;
      const p = o.panels.length === 1 ? o.panels[0] : x < 0 ? o.panels[0] : o.panels[1];
      p.flash = 1;
      if (p.op === "+") { const was = p.v; p.v += B.hit[i]; p.dirty = true; if (was < 0 && p.v >= 0) { sfx("pop"); } }
      return true;
    } else if (o.type === "barrel" || o.type === "crate") {
      if (o.gone || d0 > o.d + .9 || Math.abs(x - o.x) > 1) continue;
      o.n -= B.hit[i]; o.flash = 1; sfx("click", 70);
      if (o.n <= 0) breakBox(o);
      return true;
    } else if (o.type === "horde") {
      if (o.n <= 0 || d0 > o.d + o.back + .5) continue;
      o.dmg += B.dmg[i];
      if (o.dmg >= o.hp) {
        const k2 = Math.min(o.n, Math.floor(o.dmg / o.hp)); o.dmg -= k2 * o.hp;
        const before = visCount(o); o.n -= k2;
        if (!S.fast) { const lost = Math.min(4, before - visCount(o)); if (lost > 0) burst(x, .8, o.d + o.frontOff, o.dog ? 0x7a4a2a : 0x6fd13a, lost * 2, 3.5); }
        if (o.n <= 0) { o.dmg = 0; sfx("pop"); }
      }
      if (B.w[i] === 3) burst(x, .8, d1, 0xffa020, 3, 5);
      return true;
    } else if (o.type === "boss") {
      if (o.dead || Math.abs(x - o.x) > o.w) continue;
      o.hp -= B.dmg[i]; o.hitT = .08;
      if (B.w[i] === 3 || Math.random() < .25) burst(x, 2 + Math.random() * o.h * .6, o.d - o.r, 0xffd23a, 1, 3);
      if (o.hp <= 0) killBoss(o);
      return true;
    }
  }
  return false;
}
function breakBox(o) {
  o.gone = true; o.n = 0;
  burst(o.x, 1, o.d, o.type === "barrel" ? 0x3a8cff : 0xc98a3a, 14, 5);
  if (o.type === "barrel") {
    setN(S.N + o.n0, o.x - S.x, o.d - S.d);
    popup("+" + o.n0, o.x, 2.5, o.d); sfx("coin");
  } else if (S.weapon < 3) {
    S.weapon++; const w = WEAPONS[S.weapon];
    if (!S.fast) { setWeaponHud(); popup(w.icon + " " + w.name + "!", o.x, 2.5, o.d, "gold"); }
    sfx("levelup");
  }
  freeBox(o.m); o.m = null;
}
function killBoss(o) {
  o.dead = true; o.hp = 0;
  if (!S.fast) { for (let k = 0; k < 4; k++) burst(rand(-2, 2), rand(1, o.h), o.d, k % 2 ? 0xff7a1a : 0xffe14a, 18, 7); S.shake = 1; }
  sfx("boom");
  endLevel(true);
}
function endLevel(win, reason = "") {
  if (S.ended) return;
  S.ended = true; S.won = win; S.reason = reason; S.endT = 0;
  S.result = { win, N: S.N, peak: S.peak, reason, t: S.t, d: S.d, weapon: S.weapon };
}
function passGate(o) {
  o.passed = true;
  const p = o.panels.length === 1 ? o.panels[0] : (S.x < 0 ? o.panels[0] : o.panels[1]);
  const before = S.N, after = Math.max(0, applyOp(before, p));
  for (const q of o.panels) q.fade = .001; o.chosen = p;
  setN(after, 0, S.halfZ);
  const txt = label(p);
  popup(txt, (p.x0 + p.x1) / 2, 3.5, o.d, after >= before ? "" : "bad");
  if (after > before) { sfx("pop"); tone(660, .12, "square", .06, 500); } else { sfx("hit"); tone(260, .25, "sawtooth", .07, -120); S.shake = Math.max(S.shake, .35); }
  if (after <= 0) endLevel(false, "gate");
}
function step(dt) {
  S.t += dt;
  const L = S.L;
  if (S.mode !== "menu") while (S.ri < L.rows.length && L.rows[S.ri].d < S.d + SPAWN) spawnRow(L.rows[S.ri++]);
  // steering
  if (S.auto && !S.ended) S.tx = S.auto();
  if (S.keys) S.tx += S.keys * 10 * dt;
  const xm = xMax(); S.tx = clamp(S.tx, -xm, xm);
  S.x += (S.tx - S.x) * Math.min(1, dt * 10);
  // forward motion
  let sp = L.speed || RUN;
  if (S.mode === "menu") sp = 7;
  if (S.engaged) sp *= .45;
  const stopAt = L.len + 3;
  if (!S.wlim && S.mode !== "menu" && S.d > L.len + .5) { S.wlim = 7.5; layoutSlots(); }
  if (S.mode !== "menu" && S.d > L.len - 30) sp = Math.min(sp, Math.max(0, (stopAt - S.d) * 1.6));
  if (S.ended) sp = 0;
  S.d += sp * dt; S.runAmt = Math.min(1, sp / 8);
  // soldiers flow to their slots
  const kx = Math.min(1, dt * 7), kz = Math.min(1, dt * 5), wall = S.d > L.len + 1 ? 16 : LANE - .2;
  for (let i = 0; i < V; i++) {
    const f = .55 + .45 * ((i % 7) / 6);
    sq.wx[i] += (S.x + sq.tx[i] - sq.wx[i]) * kx * f; sq.lz[i] += (sq.tz[i] - sq.lz[i]) * kz;
    if (sq.wx[i] > wall) sq.wx[i] = wall; else if (sq.wx[i] < -wall) sq.wx[i] = -wall;
  }
  fire(dt);
  // sort live objects by their near edge so bullets hit the closest thing first
  for (const o of act) {
    if (o.type === "horde") { const vc = visCount(o); o.frontOff = vc ? o.oz[o.vis - vc] : 0; o.front = o.d + o.frontOff; }
    else if (o.type === "boss") o.front = o.d - o.r;
  }
  for (let i = 1; i < act.length; i++) { const o = act[i]; let j = i - 1; while (j >= 0 && act[j].front > o.front) { act[j + 1] = act[j]; j--; } act[j + 1] = o; }
  // bullets
  for (let i = 0; i < BMAX; i++) {
    if (!B.on[i]) continue;
    const d0 = B.d[i], d1 = d0 + B.sp[i] * dt;
    if (hitTest(i, d0, d1)) { B.on[i] = 0; continue; }
    B.d[i] = d1; if (d1 - B.d0[i] > B.rg[i]) B.on[i] = 0;
  }
  // objects
  const sf = S.d + S.halfZ;
  S.engaged = false;
  for (let k = act.length - 1; k >= 0; k--) {
    const o = act[k];
    if (o.type === "gate") {
      if (!o.passed && S.d >= o.d && !S.ended) passGate(o);
      if (o.passed) for (const p of o.panels) if (p.fade) p.fade += dt;
      if (o.d < S.d - 16) { o.panels.forEach(freePanel); act.splice(k, 1); }
    } else if (o.type === "barrel" || o.type === "crate") {
      if (!o.gone && S.d > o.d + .5) { o.gone = true; o.kick = .001; o.kx = o.x < S.x ? -1 : 1; }
      if (o.kick) o.kick += dt;
      if (o.gone && (!o.m || o.kick > 1)) { if (o.m) freeBox(o.m); act.splice(k, 1); }
    } else if (o.type === "horde") {
      if (o.n <= 0) { act.splice(k, 1); continue; }
      if (!o.go && o.front - sf < 75) o.go = true;
      if (o.go && !S.ended) {
        if (o.front > sf) { o.d -= o.v * dt; if (o.d + o.frontOff < sf) o.d = sf - o.frontOff; }
        if (o.d + o.frontOff <= sf + .01) {
          o.eng = true; S.engaged = true; o.d = sf - o.frontOff;
          o.tAcc += Math.max(22, Math.min(o.n, S.N) * 3) * dt;
          const k2 = Math.min(o.n, Math.floor(o.tAcc));
          if (k2 > 0) {
            o.tAcc -= k2; o.n -= k2; const lost = Math.min(S.N, k2 * o.cost);
            if (!S.fast) burst(S.x + rand(-S.halfW, S.halfW) * .6, .8, sf, o.dog ? 0x7a4a2a : 0x6fd13a, 2, 3);
            setN(S.N - lost); sfx("hit", 120); S.shake = Math.max(S.shake, .25);
            if (S.N <= 0) endLevel(false, o.dog ? "dogs" : "horde");
          }
        }
      }
    } else if (o.type === "boss") {
      if (o.dead) { o.deadT += dt; continue; }
      if (!o.active && S.d > L.len - 20) { o.active = true; tone(80, .9, "sawtooth", .16, -30); tone(120, .7, "square", .06, -60, .1); }
      if (o.active && !S.ended) {
        if (o.d - o.r > sf + .05) { o.d = Math.max(sf + o.r, o.d - o.v * dt); o.walk += dt * o.v; o.contact = false; }
        else {
          o.contact = true; o.eatAcc += o.eat * dt; o.walk += dt * 2;
          const k2 = Math.floor(o.eatAcc);
          if (k2 > 0) { o.eatAcc -= k2; setN(S.N - k2); sfx("hit", 150); S.shake = Math.max(S.shake, .45); if (S.N <= 0) endLevel(false, "boss"); }
        }
      }
      if (o.hitT > 0) o.hitT -= dt;
    }
  }
  // end of level
  if (S.ended) {
    S.endT += dt;
    if (!S.reported && S.mode === "play" && S.endT > (S.won ? 1.5 : 1.1)) { S.reported = true; report(); }
  }
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 2.2);
}
function report() {
  if (S.won) {
    const r = S.N / S.L.par, stars = r >= .6 ? 3 : r >= .25 ? 2 : 1;
    const pct = stars === 3 ? 90 + ((Math.random() * 9) | 0) : stars === 2 ? 70 + ((Math.random() * 15) | 0) : 40 + ((Math.random() * 20) | 0);
    AK.toast(`You beat ${pct}% of players!`, "#ffe14a");
    AK.levelWon(stars, S.N);
  } else {
    const L = S.L;
    const why = {
      gate: { title: "FAIL!", sub: "Wrong gate! Your squad hit zero.", emoji: "🧮" },
      horde: { title: "OVERRUN!", sub: "The horde swallowed your squad. Grow it bigger first!", emoji: "🧟" },
      dogs: { title: "MAULED!", sub: "The attack dogs got you. Shoot them before they arrive!", emoji: "🐕" },
      boss: { title: "EATEN!", sub: `The ${L.boss.name.toLowerCase()} ate your squad. Pick bigger gates!`, emoji: "👹" }
    }[S.reason];
    AK.levelLost(why);
  }
}

// ------------------------------------------------------------ rendering
let last = performance.now();
const camPos = new THREE.Vector3(0, 10, 10), camLook = new THREE.Vector3();
function render(dt) {
  const t = S.t, L = S.L;
  // camera
  const hz = S.halfZ, inArena = boss && (boss.active || S.d > L.len - 30);
  if (S.mode === "menu") {
    const a = Math.sin(t * .13) * .9;
    camPos.set(Math.sin(a) * 9, 4.5 + Math.sin(t * .2), -(S.d - Math.cos(a) * 9));
    camLook.set(0, 1, -(S.d + 4));
  } else {
    const back = 8.5 + hz * .9 + (inArena ? 4 : 0), up = 10.5 + hz * .55 + (inArena ? 3 : 0);
    S.camX += (S.x * .55 - S.camX) * Math.min(1, dt * 4); S.camY += (up - S.camY) * Math.min(1, dt * 2);
    camPos.set(S.camX, S.camY, -(S.d - back));
    camLook.set(S.x * .3, .5, -(S.d + 9 + (inArena ? 6 : 0)));
  }
  if (S.shake) { const s = S.shake * .35; camPos.x += rand(-s, s); camPos.y += rand(-s, s); }
  camera.position.copy(camPos); camera.lookAt(camLook);
  // world
  theme.update(S.d - 30, S.d + 175, S.mode === "menu" ? 1e9 : L.len);
  if (theme.sunSprite) theme.sunSprite.position.set(0, 26, -(S.d + 230));
  if (theme.arena.visible) theme.arena.traverse(o => { if (o.name === "fire") o.scale.y = 1 + Math.sin(t * 13 + o.position.z) * .18; });
  // squad
  const sa = soldiers.instanceMatrix.array, la = legs.instanceMatrix.array, run = S.runAmt, w = 11 + run * 2;
  const yaw = clamp((S.tx - S.x) * -.18, -.45, .45), cheer = S.ended && S.won;
  for (let i = 0; i < V; i++) {
    const x = sq.wx[i], z = -(S.d + sq.lz[i]), ph = t * w + sq.ph[i];
    const bob = cheer ? Math.abs(Math.sin(t * 9 + sq.ph[i])) * .5 : Math.abs(Math.sin(ph)) * .08 * run;
    mRotY(sa, i, x, bob, z, yaw);
    const a = Math.sin(ph) * .8 * run;
    mRotX(la, i * 2, x - LEGX, HIP + bob, z, a); mRotX(la, i * 2 + 1, x + LEGX, HIP + bob, z, -a);
  }
  soldiers.count = V; legs.count = V * 2; soldiers.instanceMatrix.needsUpdate = true; legs.instanceMatrix.needsUpdate = true;
  shadow.visible = V > 0; shadow.position.set(S.x, .02, -S.d); shadow.scale.set(S.halfW * 2.6 + .6, S.halfZ * 2.6 + .6, 1);
  // hordes
  let zc = 0, dc = 0, hb = 0;
  const za = zombies.instanceMatrix.array, da = dogs.instanceMatrix.array, sf = S.d + hz;
  for (const o of act) {
    if (o.type === "gate") {
      for (const p of o.panels) {
        if (p.dirty) drawPanel(p);
        if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 8);
        let s = 1 + p.flash * .06;
        if (p.fade) {
          const k = Math.min(1, p.fade * 2.6), sink = k * k * 4.3;
          p.bar.position.y = 3.65 - sink; p.pl.position.y = p.pr.position.y = 2 - sink;
          if (p === o.chosen) { s = 1 + p.fade * 1.2; p.mat.opacity = Math.max(0, 1 - p.fade * 2.6); p.plane.position.y = 1.95 + p.fade * 2; }
          else { p.mat.opacity = Math.max(0, 1 - k); p.plane.position.y = 1.95 - sink; }
        }
        p.plane.scale.set((p.x1 - p.x0 - .35) * s, 3.1 * s, 1);
      }
    } else if (o.type === "barrel" || o.type === "crate") {
      if (!o.m) continue;
      drawBox(o);
      if (o.flash > 0) o.flash = Math.max(0, o.flash - dt * 8);
      const s = 1 + o.flash * .12; o.m.body.scale.set(s, s, s);
      if (o.type === "crate") o.m.body.rotation.y = t * 1.2;
      if (o.kick) { o.m.g.position.x = o.x + o.kx * o.kick * 7; o.m.g.rotation.z = -o.kx * o.kick * 3; o.m.g.position.y = Math.sin(Math.min(1, o.kick) * Math.PI) * 1.5; }
    } else if (o.type === "horde") {
      const vc = visCount(o), st = o.vis - vc, close = clamp(1 - (o.front - sf) / 30, 0, 1);
      for (let i = st; i < o.vis; i++) {
        const ph = t * (o.dog ? 14 : 6) + o.ph[i], x = o.ox[i] + (S.x - o.ox[i] * .35) * close * .5, z = -(o.d + o.oz[i]);
        if (o.dog) { if (dc < DMAX) { mRotX(da, dc, x, Math.abs(Math.sin(ph)) * .25, z, Math.sin(ph) * .25); dc++; } }
        else if (zc < ZMAX) { mYZ(za, zc, x, Math.abs(Math.sin(ph)) * .1, z, Math.sin(o.ph[i] * 3) * .3, Math.sin(ph) * .14); zc++; }
      }
      if (hb < 3 && o.front - S.d < 95) {
        const el = H.hordes[hb++];
        if (project(0, 2.4, -(o.front + .5))) {
          el.style.display = "block"; const txt = (o.dog ? "🐕 " : "🧟 ") + fmt(o.n); if (el.textContent !== txt) el.textContent = txt;
          el.style.transform = `translate(${((_v.x + 1) / 2 * SW) | 0}px,${((1 - _v.y) / 2 * SH) | 0}px) translate(-50%,-100%)`;
        } else el.style.display = "none";
      }
    }
  }
  for (let i = hb; i < 3; i++) H.hordes[i].style.display = "none";
  zombies.count = zc; dogs.count = dc; zombies.instanceMatrix.needsUpdate = true; dogs.instanceMatrix.needsUpdate = true;
  // boss
  if (boss) renderBoss(boss, dt, t);
  // bullets
  const ba = bullets.instanceMatrix.array;
  for (let i = 0; i < BMAX; i++) {
    if (!B.on[i]) { mScale(ba, i, 0, -50, 0, 0, 0, 0); continue; }
    const tr = (B.d[i] - B.d0[i]) / B.rg[i], s = B.sz[i] * (B.w[i] === 2 ? .5 + tr * 1.6 : 1);
    mScale(ba, i, B.x[i], .95, -B.d[i], s, s, B.w[i] === 2 ? s : B.w[i] === 3 ? 1.2 : 1.3);
  }
  bullets.instanceMatrix.needsUpdate = true;
  // particles
  const pa = parts.instanceMatrix.array;
  for (let i = 0; i < PMAX; i++) {
    if (PT.life[i] <= 0) { mScale(pa, i, 0, -50, 0, 0, 0, 0); continue; }
    PT.life[i] -= dt; PT.vy[i] -= 18 * dt;
    PT.x[i] += PT.vx[i] * dt; PT.y[i] = Math.max(.05, PT.y[i] + PT.vy[i] * dt); PT.z[i] += PT.vz[i] * dt;
    const s = PT.s[i] * Math.min(1, PT.life[i] * 3); mScale(pa, i, PT.x[i], PT.y[i], PT.z[i], s, s, s);
  }
  parts.instanceMatrix.needsUpdate = true;
  // HUD
  if (S.mode !== "menu") {
    const pr = clamp(S.d / L.len, 0, 1);
    H.progI.style.width = `calc(${pr * 100}% - 1.2cqw)`; H.progB.style.left = (pr * 100) + "%";
    if (V > 0 && project(S.x, 1.9 + Math.min(1.2, hz * .15), -(S.d + hz * .3))) {
      const b = H.badge; b.style.display = "block"; const txt = fmt(S.N); if (b.textContent !== txt) b.textContent = txt;
      b.style.transform = `translate(${((_v.x + 1) / 2 * SW) | 0}px,${((1 - _v.y) / 2 * SH) | 0}px) translate(-50%,-100%)`;
      if (S.badgeBump) { S.badgeBump = false; b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
    } else H.badge.style.display = "none";
    if (boss && S.d > L.len - 60) {
      H.boss.style.display = "block"; H.weap.style.display = "none"; H.bossName.textContent = boss.name;
      H.bossBar.style.width = (100 * boss.hp / boss.hp0) + "%"; H.bossTxt.textContent = fmt(Math.ceil(boss.hp)) + " HP";
    }
  }
  renderer.render(scene, camera);
}
function renderBoss(b, dt, t) {
  b.g.position.z = -b.d;
  const f = b.hitT > 0 && (t * 16 | 0) % 2 ? .3 : 0; b.flash.emissive.setRGB(f, f * .8, f * .6);
  bossShadow.position.set(0, .03, -b.d); bossShadow.scale.set(b.w * 2.6, b.r * 3, 1);
  if (b.dead) {
    const k = Math.min(1, b.deadT * 1.3);
    b.body.rotation.x = -k * 1.45; b.g.position.y = -k * k * 1.5;
    return;
  }
  const ph = b.walk * 1.4;
  if (b.kind === "tank") {
    b.body.position.y = Math.abs(Math.sin(ph * 3)) * .08;
    b.turret.rotation.y = Math.sin(t * .8) * .15;
    b.barrel.position.z = 3.6 - (b.contact ? Math.abs(Math.sin(t * 8)) * .6 : 0);
  } else {
    b.legL.rotation.x = Math.sin(ph) * .5; b.legR.rotation.x = -Math.sin(ph) * .5;
    b.body.position.y = Math.abs(Math.cos(ph)) * .2;
    if (b.contact) { const a = Math.sin(t * 7); b.armL.rotation.x = -1.2 - a * .9; b.armR.rotation.x = -1.2 + a * .9; }
    else { b.armL.rotation.x = -Math.sin(ph) * .4 - .2; b.armR.rotation.x = Math.sin(ph) * .4 - .2; }
  }
}

// ------------------------------------------------------------ main loop + fps guard
let frames = 0, fpsT = 0, fpsN = 0, slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  frames++;
  if (S.mode === "idle" || S.fast || AK.paused) return;
  const ns = Math.ceil(dt * 45 - .01); for (let k = 0; k < ns; k++) step(dt / ns);
  render(dt);
  // drop resolution on slow devices
  fpsT += dt; fpsN++;
  if (fpsT > 2) { const ms = fpsT / fpsN * 1000; if (ms > 24 && PR > 1) { if (++slow >= 2) { PR = Math.max(1, PR - .5); renderer.setPixelRatio(PR); renderer.setSize(SW, SH, false); slow = 0; } } else slow = 0; fpsT = 0; fpsN = 0; }
}
requestAnimationFrame(frame);

// ------------------------------------------------------------ input
let drag = null;
const view = AK.view;
view.addEventListener("pointerdown", e => {
  if (S.mode !== "play" || S.ended) return;
  drag = { id: e.pointerId, x: e.clientX, tx: S.tx };
  try { view.setPointerCapture(e.pointerId); } catch (err) {}
  if (tut) { tut.remove(); tut = null; }
});
view.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id || S.mode !== "play") return;
  const want = drag.tx + (e.clientX - drag.x) / SW * 14, xm = xMax();
  S.tx = clamp(want, -xm, xm);
  if (S.tx !== want) drag.tx = S.tx - (e.clientX - drag.x) / SW * 14;
});
const endDrag = e => { if (drag && e.pointerId === drag.id) drag = null; };
view.addEventListener("pointerup", endDrag); view.addEventListener("pointercancel", endDrag);
const keys = new Set();
const keyDir = () => (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0);
addEventListener("keydown", e => {
  const k = e.key === "ArrowLeft" || e.key === "a" || e.key === "A" ? "l" : e.key === "ArrowRight" || e.key === "d" || e.key === "D" ? "r" : null;
  if (!k) return; keys.add(k); if (S.mode === "play") { S.keys = keyDir(); e.preventDefault(); if (tut) { tut.remove(); tut = null; } }
});
addEventListener("keyup", e => {
  const k = e.key === "ArrowLeft" || e.key === "a" || e.key === "A" ? "l" : e.key === "ArrowRight" || e.key === "d" || e.key === "D" ? "r" : null;
  if (!k) return; keys.delete(k); if (S.mode === "play") S.keys = keyDir();
});
addEventListener("blur", () => { keys.clear(); if (S.mode === "play") S.keys = 0; });

// ------------------------------------------------------------ autopilots (ad demo + test bot)
function nextGate() { for (const o of act) if (o.type === "gate" && !o.passed && o.d > S.d - .5) return o; return null; }
function bot(policy) {
  return () => {
    for (const o of act) {
      if (o.type === "gate" && !o.passed && o.d > S.d - .5) {
        if (o.panels.length === 1) return S.tx;
        const a = applyOp(S.N, o.panels[0]), b = applyOp(S.N, o.panels[1]);
        const left = policy === "worst" ? a < b : policy.startsWith("rand") ? (hash(o.d * 13 + +policy.slice(4) * 101) < .25) !== (a >= b) : a >= b;
        return left ? -2.6 : 2.6;
      }
      if (policy === "best" && (o.type === "barrel" || o.type === "crate") && !o.gone && o.d > S.d + 2) return o.x;
    }
    return policy === "worst" ? S.tx : 0;
  };
}

// ------------------------------------------------------------ tutorial hand (level 1)
let tut = null;
async function tutorial() {
  await AK.wait(1700);
  if (S.mode !== "play" || AK.level !== 0 || drag || S.d > 30) return;
  const h = AK.hand(SW / 2, SH * .78, false); tut = h;
  hud.insertAdjacentHTML("beforeend", `<div class="rn-hint">Drag to steer<small>Shoot gates to make them bigger!</small></div>`);
  for (let i = 0; i < 3 && tut === h; i++) { await h.move(SW * .3, SH * .78, 550); if (tut !== h) break; await h.move(SW * .7, SH * .78, 550); }
  if (tut === h) { h.remove(); tut = null; }
}

// ------------------------------------------------------------ the fake ad
async function demo(ak) {
  const runOnce = async (picks, splash) => {
    begin(DEMO, "demo", {
      auto: () => {
        const g = nextGate(); if (!g) return 0;
        const idx = DEMO.rows.filter(r => r.t === "g").findIndex(r => r.d === g.d);
        return picks[idx] < 0 ? -2.6 : 2.6;
      }
    });
    const hand = ak.hand(SW / 2, SH * .8, false);
    const off = splash ? ak.splash(splash) : null;
    let t0 = 0;
    while (ak.alive() && !(S.ended && S.endT > .9)) {
      await ak.wait(50); t0 += 50;
      if (off && t0 > 2200) off();
      hand.el.style.left = (SW / 2 + S.x / LANE * SW * .34) + "px";
    }
    if (off) off();
    hand.remove();
    return ak.alive() && S.won;
  };
  await runOnce([1, 1, 1], "Only <em>1%</em> choose the right gates!");
  if (!ak.alive()) return;
  ak.toast("FAIL!", "#ff3b3b"); ak.sfx.fail();
  await ak.wait(1100); if (!ak.alive()) return;
  const won = await runOnce([-1, -1, -1], "Watch a <em>pro</em> do it!");
  if (!ak.alive()) return;
  if (won) { ak.toast("ARMY OF " + fmt(S.N) + "!", "#ffe14a"); AK.confetti(1500); }
  await ak.wait(1200);
}

// ------------------------------------------------------------ test hook (headless checks)
window.__runner = {
  get S() { return S; }, get frames() { return frames; }, get V() { return V; }, get pr() { return PR; },
  levels: LEVELS.length,
  bot(policy) { if (S.mode === "play") S.auto = policy ? bot(policy) : null; },
  levelData: i => LEVELS[i],
  want: policy => S.mode === "play" ? bot(policy)() : 0,
  sim(i, policy = "best", maxT = 160, over = null) {
    const prev = S.mode, L = Object.assign({}, LEVELS[i]);
    if (over) L.boss = Object.assign({}, L.boss, over);
    begin(L, "play", { fast: true, auto: bot(policy) });
    let t = 0, arrive = 0, tb = 0; const trace = over && over.trace ? [] : null;
    while (!S.result && t < maxT) {
      step(1 / 60); t += 1 / 60;
      if (!arrive && S.d >= L.len - 20) { arrive = S.N; tb = t; }
      if (trace && Math.round(t * 60) % 30 === 0) trace.push((S.d | 0) + ":" + S.N + (S.engaged ? "*" : ""));
    }
    const r = S.result || { win: false, N: S.N, reason: "timeout", t };
    r.bossHp = boss ? Math.ceil(boss.hp) : 0; r.arrive = arrive; r.tBoss = t - tb; if (trace) r.trace = trace.join(" ");
    stop(); if (prev !== "idle") AK.menu();
    return r;
  }
};

// ------------------------------------------------------------ AdKit wiring
AK.init({
  id: "runner",
  title: "Gate<em>Runner</em>",
  windowTitle: "Gate Runner",
  tagline: "Pick the right gates. Build an army. Crush the boss.",
  icon: "🔫",
  accent: "#2f8bff", accent2: "#e0262f",
  background: "#0b1530",
  levels: LEVELS.length,
  status: "Drag or ← → to steer · shoot gates to raise them · R restart · P pause",
  barCredit: "Parody of a Last War ad",
  credit: "An original parody of the math-gate runner from mobile game ads (Last War: Survival). Not affiliated with FirstFun. All code and art original.",
  levelName: n => LEVELS[n].name,
  start(n) {
    begin(LEVELS[n], "play");
    if (n === 0) tutorial();
  },
  stop,
  demo,
  onPause(p) { if (!p) last = performance.now(); keys.clear(); if (S.mode === "play") S.keys = 0; drag = null; },
  menuBackdrop() {
    const st = JSON.parse(localStorage.getItem("ads.runner") || "{}");
    const lv = LEVELS[Math.min(LEVELS.length - 1, st.unlocked || 0)];
    begin({ theme: lv.theme, start: 36, weapon: 0, len: 1e9, rows: [], boss: null, par: 1 }, "menu");
  }
});
