/* Gate Runner art: every mesh and texture is built here from primitives and canvas drawings. No assets. */
import * as THREE from "three";

export const SRGB = THREE.SRGBColorSpace;
export const lambert = (color, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color }, o));
export const basic = (color, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color }, o));

export function hash(i) {
  let h = Math.imul((i | 0) ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = SRGB; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function noise(g, w, h, n, a, light = false) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${light ? "255,255,255" : "0,0,0"},${Math.random() * a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
}

// ------------------------------------------------------------ merged, vertex-coloured box models
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export const P = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0, geo = null) => ({ w, h, d, x, y, z, c, rx, ry, rz, geo });
export function merge(parts, scale = 1) {
  const pos = [], nor = [], col = [], col3 = new THREE.Color();
  for (const p of parts) {
    let g = p.geo ? p.geo.clone() : new THREE.BoxGeometry(p.w, p.h, p.d);
    if (g.index) g = g.toNonIndexed();
    _m.compose(_p.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(p.rx, p.ry, p.rz)), _s);
    g.applyMatrix4(_m); g.scale(scale, scale, scale);
    const a = g.attributes.position.array, n = g.attributes.normal.array;
    col3.set(p.c);
    for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(n[i]); }
    for (let i = 0; i < a.length / 3; i++) col.push(col3.r, col3.g, col3.b);
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

// soldier faces -z (away from camera); legs are a separate instanced mesh pivoting at the hip
export const SOLDIER = merge([
  P(.34, .36, .24, 0, .62, 0, 0x2f6bff), P(.39, .24, .28, 0, .64, 0, 0x2756d0),
  P(.24, .22, .22, 0, .9, 0, 0xf2c094), P(.3, .12, .31, 0, 1.04, .01, 0x3d7cff), P(.3, .05, .1, 0, .99, -.17, 0x2a5ad8),
  P(.26, .28, .13, 0, .66, .18, 0x2350c8), P(.2, .06, .14, 0, .8, .19, 0x8fd0ff),
  P(.09, .09, .32, .2, .67, -.12, 0x2f6bff), P(.09, .09, .32, -.2, .67, -.12, 0x2f6bff),
  P(.08, .09, .54, .09, .7, -.3, 0x17171c), P(.05, .05, .12, .09, .74, -.6, 0xffd23a)
], 1.3);
export const LEG = merge([P(.13, .44, .15, 0, -.2, 0, 0x24357a), P(.15, .08, .21, 0, -.41, -.03, 0x0e0e12)], 1.3);
export const HIP = .44 * 1.3, LEGX = .09 * 1.3;
// zombie faces +z (toward the squad); shirt is light so per-instance tints read
export const ZOMBIE = merge([
  P(.42, .46, .27, 0, .68, 0, 0xd9d1b8), P(.3, .3, .28, 0, 1.06, .03, 0x86c95a), P(.32, .1, .3, 0, 1.24, 0, 0x4d7a2e),
  P(.07, .06, .02, .07, 1.09, .175, 0xff2a1a), P(.07, .06, .02, -.07, 1.09, .175, 0xff2a1a), P(.16, .05, .02, 0, .97, .175, 0x2a1010),
  P(.1, .1, .48, .24, .83, .22, 0x86c95a, -.15), P(.1, .1, .48, -.24, .78, .2, 0x86c95a, .1),
  P(.15, .46, .17, .1, .23, 0, 0x48405f), P(.15, .46, .17, -.1, .23, .05, 0x48405f)
], 1.3);
export const DOG = merge([
  P(.34, .32, .84, 0, .52, 0, 0x5c4636), P(.3, .3, .34, 0, .72, .5, 0x5c4636), P(.17, .15, .24, 0, .64, .73, 0x2e221a),
  P(.06, .05, .02, .08, .78, .675, 0xff3020), P(.06, .05, .02, -.08, .78, .675, 0xff3020),
  P(.08, .16, .06, .1, .92, .44, 0x2e221a), P(.08, .16, .06, -.1, .92, .44, 0x2e221a),
  P(.1, .4, .1, .12, .2, .3, 0x2e221a), P(.1, .4, .1, -.12, .2, .3, 0x2e221a), P(.1, .4, .1, .12, .2, -.3, 0x2e221a), P(.1, .4, .1, -.12, .2, -.3, 0x2e221a),
  P(.07, .07, .34, 0, .66, -.52, 0x5c4636, .7), P(.36, .06, .2, 0, .6, .3, 0xc22a2a)
], 1.35);

export const blobTex = canvasTex(128, 128, (g, w, h) => {
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(0,0,0,.5)"); r.addColorStop(.7, "rgba(0,0,0,.28)"); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, w, h);
}, false);

// ------------------------------------------------------------ world-anchored strips + recycled instanced decor
export function strip(mat, ax, ay, bx, by, period, uRep = 1, lane = true) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array([ax, ay, 0, bx, by, 0, ax, ay, 0, bx, by, 0]);
  const uv = new Float32Array([0, 0, uRep, 0, 0, 0, uRep, 0]);
  let nx = -(by - ay), ny = bx - ax; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array([nx, ny, 0, nx, ny, 0, nx, ny, 0, nx, ny, 0]), 3));
  geo.setIndex([0, 1, 2, 2, 1, 3]);
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
  return {
    mesh, lane,
    update(d0, d1) {
      mesh.visible = d1 > d0; if (!mesh.visible) return;
      pos[2] = pos[5] = -d0; pos[8] = pos[11] = -d1;
      uv[1] = uv[3] = d0 / period; uv[5] = uv[7] = d1 / period;
      geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
    }
  };
}
const _o = new THREE.Object3D();
export function setInst(mesh, i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz); _o.scale.set(sx, sy, sz); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
}
export function decor(geo, mat, max, spacing, offset, fill, lane = true) {
  const mesh = new THREE.InstancedMesh(geo, mat, max); mesh.frustumCulled = false; mesh.count = 0;
  let c0 = NaN, c1 = NaN;
  return {
    mesh, lane,
    update(d0, d1) {
      const k0 = Math.ceil((d0 - offset) / spacing), k1 = Math.floor((d1 - offset) / spacing);
      if (k0 === c0 && k1 === c1) return; c0 = k0; c1 = k1;
      let c = 0;
      for (let k = k0; k <= k1 && c < max; k++) c = fill(mesh, c, k, k * spacing + offset, max);
      mesh.count = c; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  };
}
const _c = new THREE.Color();
const tint = (mesh, i, hex) => mesh.setColorAt(i, _c.set(hex));
function skyTex(stops) {
  return canvasTex(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, false);
}
function plane(w, h, mat, x, y, z, rx = -Math.PI / 2) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.x = rx; return m; }
function boxm(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function reTex(t, rx, ry) { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; }

// ------------------------------------------------------------ chapter 1: lab hallway
function lab() {
  const floorT = canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? "#d5dce6" : "#c8d0dc"; g.fillRect(i * 128, j * 128, 128, 128);
    }
    noise(g, w, h, 600, .05); g.fillStyle = "#8f9bb0"; g.fillRect(0, 0, w, 5); g.fillRect(0, 0, 5, h); g.fillRect(0, 126, w, 4); g.fillRect(126, 0, 4, h);
  });
  const wallT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#e6ebf2"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#c3ccd9"; g.fillRect(0, 0, 22, h);
    g.fillStyle = "#2f6bff"; g.fillRect(118, 0, 26, h); g.fillStyle = "#88b4ff"; g.fillRect(144, 0, 6, h);
    g.fillStyle = "#3b4558"; g.fillRect(226, 0, 30, h);
    g.fillStyle = "#b5bfcf"; g.fillRect(0, 0, w, 4); noise(g, w, h, 300, .04);
  });
  const roofT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#3a4152"; g.fillRect(0, 0, w, h); noise(g, w, h, 900, .12);
    g.fillStyle = "#2a2f3c"; g.fillRect(0, 0, 8, h); g.fillRect(0, 0, w, 6);
    g.fillStyle = "#566078"; for (let i = 0; i < 3; i++) g.fillRect(40 + i * 70, 90, 40, 60);
    g.fillStyle = "#23283a"; for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) g.fillRect(44 + i * 70, 96 + k * 11, 32, 5);
  });
  const hazT = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = "#ffcc1a"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b1b1b";
    for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16 + 64, h); g.lineTo(i * 32 + 64, h); g.fill(); }
  });
  const fm = lambert(0xffffff, { map: floorT }), wm = lambert(0xffffff, { map: wallT, side: THREE.DoubleSide }), rm = lambert(0xffffff, { map: roofT, side: THREE.DoubleSide });
  const hm = lambert(0xffffff, { map: hazT });
  const strips = [
    strip(fm, -5, 0, 5, 0, 4, 2.5), strip(hm, -5, .005, -4.55, .005, 1, .5), strip(hm, 4.55, .005, 5, .005, 1, .5),
    strip(wm, -5, 4.5, -5, 0, 6), strip(wm, 5, 4.5, 5, 0, 6),
    strip(rm, -26, 4.5, -5, 4.5, 8, 2.6), strip(rm, 5, 4.5, 26, 4.5, 8, 2.6)
  ];
  const lightM = basic(0xeaf6ff), wl = basic(0x9fe8ff), door = lambert(0x34415e);
  const decors = [
    decor(new THREE.BoxGeometry(.9, .14, 3), lightM, 48, 9, 0, (m, c, k, d) => { setInst(m, c, -5.45, 4.52, -d); setInst(m, c + 1, 5.45, 4.52, -d); return c + 2; }),
    decor(new THREE.BoxGeometry(.12, .5, 1.8), wl, 48, 9, 4.5, (m, c, k, d) => { setInst(m, c, -4.93, 3.3, -d); setInst(m, c + 1, 4.93, 3.3, -d); return c + 2; }),
    decor(merge([P(.16, 2.8, 2, 0, 1.4, 0, 0x34415e), P(.2, .18, 2.3, 0, 2.85, 0, 0x9aa6bd), P(.2, .5, .5, 0, 1.4, .6, 0xff4d4d)]),
      lambert(0xffffff, { vertexColors: true }), 16, 27, 13, (m, c, k, d) => { const s = hash(k) < .5 ? -1 : 1; setInst(m, c, s * 4.93, 0, -d, 0, s < 0 ? 0 : Math.PI); return c + 1; })
  ];
  // the arena: a wide containment room with tanks
  const A = new THREE.Group();
  A.add(plane(36, 80, lambert(0xffffff, { map: reTex(floorT, 9, 20) }), 0, 0, -40));
  const ring = new THREE.Mesh(new THREE.RingGeometry(7, 7.8, 48), basic(0xffcc1a)); ring.rotation.x = -Math.PI / 2; ring.position.set(0, .02, -40); A.add(ring);
  for (const s of [-1, 1]) {
    const wmsh = strip(wm, s * 18, 6.5, s * 18, 0, 6); wmsh.update(0, 80); A.add(wmsh.mesh);
    const rf = strip(rm, s * 18, 6.5, s * 40, 6.5, 8, 2.6); rf.update(-2, 80); A.add(rf.mesh);
    const cap = boxm(13, 4.5, .6, rm, s * 11.5, 2.25, 0); A.add(cap);
    for (let i = 0; i < 3; i++) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 5, 16, 1, true), basic(0x6cff9a, { transparent: true, opacity: .35, side: THREE.DoubleSide }));
      tank.position.set(s * 14.5, 2.5, -14 - i * 18); A.add(tank);
      A.add(boxm(3.4, .5, 3.4, lambert(0x56607a), s * 14.5, .25, -14 - i * 18), boxm(3.4, .5, 3.4, lambert(0x56607a), s * 14.5, 5.2, -14 - i * 18));
      const blob = new THREE.Mesh(new THREE.SphereGeometry(.8, 10, 8), lambert(0x86c95a)); blob.position.set(s * 14.5, 2.4, -14 - i * 18); A.add(blob);
    }
  }
  A.add(boxm(36, 7, .6, lambert(0x56607a), 0, 3.5, -80), boxm(10, 6, .8, lambert(0xc4161c), 0, 3, -79.6));
  return { strips, decors, arena: A, bg: new THREE.Color(0x141c2c), fog: [0x1b2436, 45, 140], hemi: [0xdfe9ff, 0x4a5066, 1.9], sun: 1.4, arenaW: 17.5 };
}

// ------------------------------------------------------------ chapter 2: city highway
function highway() {
  const roadT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#4a4e57"; g.fillRect(0, 0, w, h); noise(g, w, h, 2500, .18); noise(g, w, h, 600, .06, true);
    g.fillStyle = "#f2f2f2"; g.fillRect(83, 0, 5, 120); g.fillRect(168, 0, 5, 120);
    g.fillStyle = "#ffcc1a"; g.fillRect(4, 0, 6, h); g.fillRect(246, 0, 6, h);
  });
  const shT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#6b6f78"; g.fillRect(0, 0, w, h); noise(g, w, h, 900, .15); });
  const grassT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#6c9a45"; g.fillRect(0, 0, w, h); noise(g, w, h, 1200, .18); noise(g, w, h, 300, .1, true); });
  const concT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = "#d9d6cf"; g.fillRect(0, 0, w, h); noise(g, w, h, 300, .1); g.fillStyle = "#9a958a"; g.fillRect(0, 0, w, 3); g.fillStyle = "#c44"; g.fillRect(0, 40, w, 8); });
  const rm = lambert(0xffffff, { map: roadT }), sm = lambert(0xffffff, { map: shT }), gm = lambert(0xffffff, { map: grassT });
  const cm = lambert(0xffffff, { map: concT, side: THREE.DoubleSide });
  const strips = [
    strip(rm, -5, 0, 5, 0, 8, 1), strip(sm, -11, 0, -5, 0, 6, 1.5), strip(sm, 5, 0, 11, 0, 6, 1.5),
    strip(gm, -90, -.05, -11, -.05, 16, 5, false), strip(gm, 11, -.05, 90, -.05, 16, 5, false),
    strip(cm, -5.15, 0, -5.15, 1, 4), strip(cm, -5.15, 1, -5.6, 1, 4, .3), strip(cm, 5.15, 0, 5.15, 1, 4), strip(cm, 5.15, 1, 5.6, 1, 4, .3)
  ];
  const vc = lambert(0xffffff, { vertexColors: true });
  const lampG = merge([P(.16, 7, .16, 0, 3.5, 0, 0x8b93a3), P(1.8, .12, .12, .9, 7, 0, 0x8b93a3), P(.7, .16, .4, 1.6, 6.9, 0, 0xfff1b0)]);
  const carG = merge([P(1.8, .7, 3.9, 0, .6, 0, 0xffffff), P(1.55, .62, 2, 0, 1.25, .25, 0x2a3446), P(1.6, .1, 2.1, 0, 1.6, .25, 0xffffff),
    P(.3, .6, .6, .85, .3, 1.2, 0x15151a), P(.3, .6, .6, -.85, .3, 1.2, 0x15151a), P(.3, .6, .6, .85, .3, -1.2, 0x15151a), P(.3, .6, .6, -.85, .3, -1.2, 0x15151a),
    P(.4, .2, .05, .55, .7, -1.96, 0xff3030), P(.4, .2, .05, -.55, .7, -1.96, 0xff3030), P(.4, .2, .05, .55, .7, 1.96, 0xfff6c0), P(.4, .2, .05, -.55, .7, 1.96, 0xfff6c0)]);
  const winT = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 12) for (let x = 5; x < w; x += 14) { g.fillStyle = Math.random() < .3 ? "#ffe9a8" : "#5d7391"; g.fillRect(x, y, 8, 7); }
  }, false);
  const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0);
  const carCols = [0xe23b3b, 0x2f7de1, 0xf2f2f2, 0xffc21a, 0x3a3f4a, 0x3fae5a, 0xff7a1a];
  const bCols = [0xc9cfd8, 0xd9c2a5, 0xa9b7c9, 0xe0d7c8, 0x9aa5b8];
  const decors = [
    decor(lampG, vc, 20, 24, 6, (m, c, k, d) => { setInst(m, c, -5.9, 0, -d); setInst(m, c + 1, 5.9, 0, -d - 12, 0, Math.PI); return c + 2; }),
    decor(carG, vc, 36, 9, 3, (m, c, k, d) => {
      const h = hash(k * 7 + 1); if (h < .35) return c;
      const s = hash(k * 3) < .5 ? -1 : 1, x = s * (7.2 + hash(k * 5) * 2.8);
      setInst(m, c, x, 0, -d, 0, (hash(k * 11) - .5) * 1.1 + (h > .8 ? Math.PI : 0)); tint(m, c, carCols[(hash(k * 13) * carCols.length) | 0]);
      return c + 1;
    }, false),
    decor(bGeo, lambert(0xffffff, { map: winT }), 44, 11, 0, (m, c, k, d) => {
      for (const s of [-1, 1]) {
        const hh = hash(k * 17 + s * 3), w = 7 + hash(k * 19 + s) * 7, H = 10 + hh * hh * 34;
        setInst(m, c, s * (19 + w / 2 + hash(k * 23 + s) * 8), -.05, -d, 0, 0, 0, w, H, 8 + hash(k * 29 + s) * 3);
        tint(m, c, bCols[(hash(k * 31 + s) * bCols.length) | 0]); c++;
      }
      return c;
    }, false)
  ];
  decors[1].mesh.setColorAt(0, _c.set(0xffffff)); decors[2].mesh.setColorAt(0, _c.set(0xffffff));
  const A = new THREE.Group();
  A.add(plane(44, 84, lambert(0xffffff, { map: reTex(shT, 8, 14) }), 0, 0, -42));
  const white = basic(0xf2f2f2);
  for (let i = 0; i < 9; i++) A.add(plane(1.2, 5, white, -9.6 + i * 2.4, .02, -4));
  for (let i = 0; i < 9; i++) A.add(plane(1.2, 5, white, -9.6 + i * 2.4, .02, -76));
  const ring = new THREE.Mesh(new THREE.RingGeometry(7, 7.6, 48), basic(0xffcc1a)); ring.rotation.x = -Math.PI / 2; ring.position.set(0, .02, -40); A.add(ring);
  const cars = new THREE.InstancedMesh(carG, vc, 12);
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; setInst(cars, i, s * (14 + hash(i) * 5), 0, -8 - i * 6, 0, hash(i * 3) * 3, i % 5 === 0 ? Math.PI : 0); cars.setColorAt(i, _c.set(carCols[i % carCols.length])); }
  A.add(cars);
  const fireM = basic(0xff7a1a), fireM2 = basic(0xffd23a);
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1, z = -16 - i * 16;
    const f = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.6, 7), fireM); f.position.set(s * 15, 2.2, z); f.name = "fire"; A.add(f);
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.6, 7), fireM2); f2.position.set(s * 15, 1.9, z + .1); f2.name = "fire"; A.add(f2);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) A.add(boxm(.5, 1, 4, lambert(0xd9d6cf, { map: concT }), s * 21.5, .5, -6 - i * 9.5));
  return { strips, decors, arena: A, bg: skyTex([[0, "#3d7fd8"], [.55, "#8fc0ee"], [1, "#d6e6f5"]]), fog: [0xd2e2f2, 60, 175], hemi: [0xffffff, 0x6a7a55, 1.7], sun: 1.8, arenaW: 20 };
}

// ------------------------------------------------------------ chapter 3: bridge at sunset
function bridge() {
  const deckT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#3e3a40"; g.fillRect(0, 0, w, h); noise(g, w, h, 2500, .2); noise(g, w, h, 500, .06, true);
    g.fillStyle = "#ffcc1a"; g.fillRect(125, 0, 6, 110);
    g.fillStyle = "#26232a"; g.fillRect(0, 250, w, 6); g.fillStyle = "#77707d"; g.fillRect(0, 247, w, 3);
    g.fillStyle = "#f2f2f2"; g.fillRect(6, 0, 5, h); g.fillRect(245, 0, 5, h);
  });
  const walkT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = "#a89a8c"; g.fillRect(0, 0, w, h); noise(g, w, h, 300, .15); g.fillStyle = "#7d7064"; g.fillRect(0, 0, w, 3); });
  const steelT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = "#c8462a"; g.fillRect(0, 0, w, h); noise(g, w, h, 200, .15); g.fillStyle = "#8f2c18"; for (let i = 4; i < h; i += 16) g.fillRect(0, i, w, 2); });
  const waterT = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#3c2a6a"); gr.addColorStop(.5, "#6a3a7a"); gr.addColorStop(1, "#3c2a6a");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * w, y = Math.random() * h, l = 6 + Math.random() * 26, c = Math.abs(x - w / 2) < 50 ? "255,190,110" : "190,150,230";
      g.fillStyle = `rgba(${c},${.25 + Math.random() * .5})`; g.fillRect(x, y, l, 2);
    }
  });
  const railT = canvasTex(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = "#e8e2da"; g.fillRect(0, 0, 10, h); g.fillRect(28, 0, 6, h); g.fillRect(54, 0, 10, h);
    for (let i = 0; i < h; i += 16) g.fillRect(0, i, w, 4);
  });
  const dm = lambert(0xffffff, { map: deckT }), wk = lambert(0xffffff, { map: walkT }), st = lambert(0xffffff, { map: steelT, side: THREE.DoubleSide });
  const wa = basic(0xffffff, { map: waterT }), ra = lambert(0xffffff, { map: railT, transparent: true, alphaTest: .5, side: THREE.DoubleSide });
  const strips = [
    strip(dm, -5, 0, 5, 0, 8, 1), strip(wk, -7.3, 0, -5, 0, 2, 1), strip(wk, 5, 0, 7.3, 0, 2, 1),
    strip(st, -7.3, 0, -7.3, -1.4, 4), strip(st, 7.3, 0, 7.3, -1.4, 4),
    strip(ra, -5.1, 1.1, -5.1, 0, 2.2, 1), strip(ra, 5.1, 1.1, 5.1, 0, 2.2, 1),
    strip(st, -7.4, 7.6, -6.6, 7.6, 4, .2), strip(st, -6.6, 7.6, -6.6, 6.9, 4, .2), strip(st, 6.6, 7.6, 7.4, 7.6, 4, .2), strip(st, 6.6, 7.6, 6.6, 6.9, 4, .2),
    strip(wa, -320, -9, 320, -9, 40, 16, false)
  ];
  const red = lambert(0xc8462a), cab = lambert(0x5a2e2a), stone = lambert(0x9c8e86);
  const towerG = merge([P(2.2, 46, 2.2, -9.5, 14, 0, 0xc8462a), P(2.2, 46, 2.2, 9.5, 14, 0, 0xc8462a), P(21, 2, 2, 0, 33, 0, 0xc8462a), P(21, 1.4, 1.6, 0, 24, 0, 0xa83a22),
    P(4, 6, 4, -9.5, -9, 0, 0x9c8e86), P(4, 6, 4, 9.5, -9, 0, 0x9c8e86)]);
  const sag = d => { const t = (((d - 100) % 160) + 160) % 160 - 80; return 7.6 + 25 * (t / 80) * (t / 80); };
  const decors = [
    decor(new THREE.BoxGeometry(.45, 7.6, .45), red, 80, 6, 0, (m, c, k, d) => { setInst(m, c, -7, 3.8, -d); setInst(m, c + 1, 7, 3.8, -d); return c + 2; }),
    decor(new THREE.BoxGeometry(.28, 8.6, .28), red, 80, 6, 3, (m, c, k, d) => { const a = k % 2 ? .7 : -.7; setInst(m, c, -7, 3.8, -d, a); setInst(m, c + 1, 7, 3.8, -d, a); return c + 2; }),

    decor(towerG, lambert(0xffffff, { vertexColors: true }), 3, 160, 100, (m, c, k, d) => { setInst(m, c, 0, 0, -d); return c + 1; }, false),
    decor(new THREE.BoxGeometry(.1, 1, .1), cab, 120, 4, 0, (m, c, k, d) => { const h = sag(d) - 7.6; if (h < .3) return c; setInst(m, c, -7.9, 7.6 + h / 2, -d, 0, 0, 0, 1, h, 1); setInst(m, c + 1, 7.9, 7.6 + h / 2, -d, 0, 0, 0, 1, h, 1); return c + 2; }, false),
    decor(new THREE.BoxGeometry(.3, .3, 1), cab, 120, 4, 2, (m, c, k, d) => {
      const y0 = sag(d - 2), y1 = sag(d + 2), a = Math.atan2(y1 - y0, 4), l = Math.hypot(4, y1 - y0);
      setInst(m, c, -7.9, (y0 + y1) / 2, -d, a, 0, 0, 1, 1, l); setInst(m, c + 1, 7.9, (y0 + y1) / 2, -d, a, 0, 0, 1, 1, l); return c + 2;
    }, false)
  ];
  const A = new THREE.Group();
  A.add(plane(38, 84, lambert(0xffffff, { map: reTex(deckT, 4, 10) }), 0, 0, -42));
  const ring = new THREE.Mesh(new THREE.RingGeometry(7, 7.6, 48), basic(0xffcc1a)); ring.rotation.x = -Math.PI / 2; ring.position.set(0, .02, -40); A.add(ring);
  for (const s of [-1, 1]) {
    const rail = strip(ra, s * 18.8, 1.1, s * 18.8, 0, 2.2); rail.update(0, 84); A.add(rail.mesh);
    A.add(boxm(.6, 1.4, 84, red, s * 19.3, -.7, -42), boxm(12, .4, 1.5, stone, s * 12.5, .2, 0));
    for (let i = 0; i < 4; i++) A.add(boxm(1.6, 12, 1.6, red, s * 20, 4, -10 - i * 20));
  }
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false, depthWrite: false, map: canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 10, 64, 64, 64); r.addColorStop(0, "rgba(255,250,210,1)"); r.addColorStop(.35, "rgba(255,210,120,.9)"); r.addColorStop(1, "rgba(255,140,80,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }, false) }));
  sun.scale.set(90, 90, 1); sun.renderOrder = -1;
  return { strips, decors, arena: A, sunSprite: sun, bg: skyTex([[0, "#2c1850"], [.35, "#8a3a78"], [.65, "#f06a4a"], [.85, "#ffb35a"], [1, "#ffd892"]]),
    fog: [0xf0a070, 55, 180], hemi: [0xffe0c0, 0x5a3a6a, 1.7], sun: 2, sunCol: 0xffc890, arenaW: 18.5 };
}

export function buildTheme(i) {
  const t = [lab, highway, bridge][i]();
  t.group = new THREE.Group();
  t.strips.forEach(s => t.group.add(s.mesh)); t.decors.forEach(d => t.group.add(d.mesh)); t.group.add(t.arena);
  if (t.sunSprite) t.group.add(t.sunSprite);
  t.update = (d0, d1, len) => {
    const lc = Math.min(d1, len);
    for (const s of t.strips) s.update(d0, s.lane ? lc : d1);
    for (const d of t.decors) d.update(d0, d.lane ? lc : d1);
  };
  return t;
}

// ------------------------------------------------------------ bosses (face +z, toward the squad)
export function buildBoss(kind) {
  if (kind === "tank") return tank();
  const cfg = {
    mutant: { skin: 0x7bbf4a, pants: 0x3b2f5a, eye: 0xff2020, s: 1, spikes: 0x9be36a },
    brute: { skin: 0xb0508a, pants: 0x2a2440, eye: 0xffe14a, s: 1.2, spikes: 0xffd0a0 },
    titan: { skin: 0x8a94a8, pants: 0x3b4252, eye: 0x30e0ff, s: 2.1, spikes: 0xff3b3b, metal: true }
  }[kind];
  const s = cfg.s, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = lambert(cfg.skin, { emissive: 0x000000 }), pants = lambert(cfg.pants), eye = basic(cfg.eye), dark = lambert(0x221c22), spike = lambert(cfg.spikes);
  const mats = [skin, pants, eye, dark, spike];
  const limb = (w, h, d, mat, px, py, pz) => { const p = new THREE.Group(); p.position.set(px, py, pz); const m = boxm(w, h, d, mat, 0, -h / 2, 0); p.add(m); return p; };
  const legL = limb(1.25 * s, 2.5 * s, 1.35 * s, pants, -.95 * s, 2.5 * s, 0), legR = limb(1.25 * s, 2.5 * s, 1.35 * s, pants, .95 * s, 2.5 * s, 0);
  legL.add(boxm(1.4 * s, .5 * s, 1.8 * s, dark, 0, -2.4 * s, .2 * s)); legR.add(boxm(1.4 * s, .5 * s, 1.8 * s, dark, 0, -2.4 * s, .2 * s));
  body.add(legL, legR);
  body.add(boxm(3.6 * s, 3 * s, 2.3 * s, skin, 0, 4.1 * s, 0), boxm(3.8 * s, .6 * s, 2.4 * s, pants, 0, 2.75 * s, 0));
  body.add(boxm(2.6 * s, 1.4 * s, .4 * s, cfg.metal ? eye : skin, 0, 4.5 * s, 1.2 * s));
  body.add(boxm(1.6 * s, 1.35 * s, 1.5 * s, skin, 0, 6.2 * s, .4 * s), boxm(1.4 * s, .5 * s, 1.3 * s, dark, 0, 5.45 * s, .55 * s));
  body.add(boxm(.34 * s, .2 * s, .06 * s, eye, -.38 * s, 6.35 * s, 1.16 * s), boxm(.34 * s, .2 * s, .06 * s, eye, .38 * s, 6.35 * s, 1.16 * s));
  const armL = limb(1.05 * s, 3.3 * s, 1.05 * s, skin, -2.35 * s, 5.2 * s, 0), armR = limb(1.05 * s, 3.3 * s, 1.05 * s, skin, 2.35 * s, 5.2 * s, 0);
  armL.add(boxm(1.4 * s, 1.3 * s, 1.4 * s, cfg.metal ? dark : skin, 0, -3.6 * s, 0)); armR.add(boxm(1.4 * s, 1.3 * s, 1.4 * s, cfg.metal ? dark : skin, 0, -3.6 * s, 0));
  body.add(armL, armR);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(.35 * s, 1.2 * s, 6), spike); c.position.set((i - 1.5) * .8 * s, 5.4 * s, -1.2 * s); c.rotation.x = -.8; body.add(c);
  }
  for (const x of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.4 * s, 1.3 * s, 6), spike); c.position.set(x * 2.4 * s, 6.1 * s, 0); body.add(c); }
  return { g, body, legL, legR, armL, armR, mats, flash: skin, r: 1.6 * s, w: 3 * s, h: 7 * s, kind };
}
function tank() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const olive = lambert(0x5d6e3a, { emissive: 0x000000 }), dk = lambert(0x2b2f25), tr = lambert(0x1c1c1f), red = basic(0xff3030);
  body.add(boxm(4.8, 1.6, 7, olive, 0, 1.5, 0), boxm(4.2, .6, 6, dk, 0, 2.5, -.3));
  const tl = boxm(1.3, 1.6, 7.6, tr, -2.9, .9, 0), trr = boxm(1.3, 1.6, 7.6, tr, 2.9, .9, 0); body.add(tl, trr);
  const turret = new THREE.Group(); turret.position.set(0, 3.1, -.4); body.add(turret);
  turret.add(boxm(3.2, 1.3, 3.4, olive, 0, .4, 0));
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.28, .32, 5.2, 10), dk); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, .5, 3.6); turret.add(barrel);
  turret.add(boxm(.5, .25, .1, red, -.8, .7, 1.71), boxm(.5, .25, .1, red, .8, .7, 1.71));
  body.add(boxm(4.9, .4, .5, red, 0, 1.6, 3.5));
  g.scale.setScalar(1.35);
  return { g, body, turret, barrel, treads: [tl, trr], mats: [olive, dk, tr, red], flash: olive, r: 5.1, w: 4.6, h: 5.7, kind: "tank" };
}
