// Oneshot Worlds voxel layer: sparse chunked voxel grids, an AO face-culling mesher, texture-sampled voxelizers,
// voxel terrain columns, a voxel sea, voxel particles, and destruction (voxel debris + tumbling rigid chunks).
// Inspired by how hand-built voxel scenes work: every surface is a grid of coloured cubes, hidden faces are culled
// and each corner is shaded by its neighbours (ambient occlusion).
import * as THREE from "three";

const LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const AOC = [0.5, 0.68, 0.85, 1.0];
const hash3 = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function jit(rgb, k, amt) {
  const f = 1 + (k - 0.5) * 2 * amt;
  const r = Math.min(255, ((rgb >> 16) & 255) * f) | 0, g = Math.min(255, ((rgb >> 8) & 255) * f) | 0, b = Math.min(255, (rgb & 255) * f) | 0;
  return (r << 16) | (g << 8) | b;
}

// Face table: for each of the 6 faces, the 4 corner offsets plus the two side neighbours and the corner neighbour used for AO.
const FT = [];
for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
  const u = (a + 1) % 3, w = (a + 2) % 3, n = [0, 0, 0]; n[a] = s;
  const order = s > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]];
  FT.push({ n, a, verts: order.map(([du, dw]) => {
    const v = [0, 0, 0]; v[a] = s > 0 ? 1 : 0; v[u] = du; v[w] = dw;
    const s1 = [...n]; s1[u] += du ? 1 : -1; const s2 = [...n]; s2[w] += dw ? 1 : -1;
    const c = [...n]; c[u] += du ? 1 : -1; c[w] += dw ? 1 : -1;
    return [...v, ...s1, ...s2, ...c];
  }) });
}

class Buf {
  constructor() { this.vc = 1024; this.ic = 1536; this.p = new Float32Array(this.vc * 3); this.n = new Int8Array(this.vc * 3); this.c = new Float32Array(this.vc * 3); this.i = new Uint32Array(this.ic); this.vn = 0; this.inn = 0; }
  ensure() {
    if (this.vn + 4 > this.vc) { this.vc *= 2; const g = (a) => { const b = new a.constructor(this.vc * 3); b.set(a); return b; }; this.p = g(this.p); this.n = g(this.n); this.c = g(this.c); }
    if (this.inn + 6 > this.ic) { this.ic *= 2; const b = new Uint32Array(this.ic); b.set(this.i); this.i = b; }
  }
  geometry(shift) {
    const g = new THREE.BufferGeometry(), p = this.p.slice(0, this.vn * 3);
    if (shift) for (let k = 0; k < p.length; k += 3) { p[k] -= shift.x; p[k + 1] -= shift.y; p[k + 2] -= shift.z; }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(this.n.slice(0, this.vn * 3), 3, true));
    g.setAttribute("color", new THREE.BufferAttribute(this.c.slice(0, this.vn * 3), 3));
    g.setIndex(new THREE.BufferAttribute(this.i.slice(0, this.inn), 1));
    g.computeBoundingSphere(); return g;
  }
}

const KEY = (x, y, z) => ((x + 32768) * 65536 + (y + 32768)) * 65536 + (z + 32768);
const UNKEY = (k) => { const z = (k % 65536) - 32768; k = Math.floor(k / 65536); const y = (k % 65536) - 32768; const x = Math.floor(k / 65536) - 32768; return [x, y, z]; };

// A sparse voxel grid of 8³ chunks. Values: 0 = empty, else 0x1000000 | sRGB.
export class VoxGrid {
  constructor(V, vs, temp = false) {
    this.V = V; this.vs = vs; this.temp = temp; this.chunks = new Map(); this.R = Math.max(3, Math.round((vs >= 2 ? 96 : 56) / vs / 8));
    this.regions = new Map(); this.dirty = new Set(); this._k = -1; this._c = null;
  }
  chunk(cx, cy, cz, make) {
    const k = KEY(cx, cy, cz); if (k === this._k) return this._c;
    let c = this.chunks.get(k);
    if (!c && make) { c = { cx, cy, cz, col: new Uint32Array(512), kind: new Uint8Array(512), mask: new Uint8Array(512), n: 0 }; this.chunks.set(k, c); }
    if (c) { this._k = k; this._c = c; }
    return c;
  }
  get(ix, iy, iz) { const c = this.chunk(ix >> 3, iy >> 3, iz >> 3, false); return c ? c.col[(ix & 7) | ((iz & 7) << 3) | ((iy & 7) << 6)] : 0; }
  kindAt(ix, iy, iz) { const c = this.chunk(ix >> 3, iy >> 3, iz >> 3, false); return c ? c.kind[(ix & 7) | ((iz & 7) << 3) | ((iy & 7) << 6)] : 0; }
  set(ix, iy, iz, rgb, kind, mask = 0) {
    const c = this.chunk(ix >> 3, iy >> 3, iz >> 3, true), i = (ix & 7) | ((iz & 7) << 3) | ((iy & 7) << 6);
    if (!c.col[i]) c.n++;
    c.col[i] = (rgb & 0xffffff) | 0x1000000; c.kind[i] = kind; c.mask[i] = mask;
    if (!this.temp) this.dirty.add(KEY(Math.floor(c.cx / this.R), Math.floor(c.cy / this.R), Math.floor(c.cz / this.R)));
  }
  clear(ix, iy, iz) {
    const c = this.chunk(ix >> 3, iy >> 3, iz >> 3, false); if (!c) return;
    const i = (ix & 7) | ((iz & 7) << 3) | ((iy & 7) << 6); if (!c.col[i]) return;
    c.col[i] = 0; c.n--;
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const x = ix + dx, y = iy + dy, z = iz + dz, n = this.chunk(x >> 3, y >> 3, z >> 3, false);
      if (n) n.mask[(x & 7) | ((z & 7) << 3) | ((y & 7) << 6)] = 0;
    }
    const R = this.R * 8;
    for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) this.dirty.add(KEY(Math.floor((ix + dx) / R), Math.floor((iy + dy) / R), Math.floor((iz + dz) / R)));
  }
  // Mesh a list of chunks into per-kind buffers.
  meshChunks(list, kinds, noAO = false) {
    const bufs = new Map(), vs = this.vs, ao = [0, 0, 0, 0];
    for (const c of list) {
      if (!c.n) continue;
      const { cx, cy, cz, col } = c, bx = cx * 8, by = cy * 8, bz = cz * 8;
      const G = (x, y, z) => ((x >> 3) === cx && (y >> 3) === cy && (z >> 3) === cz) ? col[(x & 7) | ((z & 7) << 3) | ((y & 7) << 6)] : this.get(x, y, z);
      for (let i = 0; i < 512; i++) {
        const v = col[i]; if (!v) continue;
        const x = bx + (i & 7), z = bz + ((i >> 3) & 7), y = by + (i >> 6), kind = c.kind[i], K = kinds[kind];
        const useAO = !noAO && !(K && K.glow);
        let b = bufs.get(kind); if (!b) { b = new Buf(); bufs.set(kind, b); }
        const r = LIN[(v >> 16) & 255], g = LIN[(v >> 8) & 255], bl = LIN[v & 255];
        const mk = c.mask[i];
        for (let f = 0; f < 6; f++) {
          if ((mk >> f) & 1) continue;
          const F = FT[f], nn = F.n;
          if (G(x + nn[0], y + nn[1], z + nn[2])) continue;
          b.ensure(); const vb = b.vn;
          for (let q = 0; q < 4; q++) {
            const V = F.verts[q]; let a = 3;
            if (useAO) {
              const s1 = G(x + V[3], y + V[4], z + V[5]) ? 1 : 0, s2 = G(x + V[6], y + V[7], z + V[8]) ? 1 : 0, cc = G(x + V[9], y + V[10], z + V[11]) ? 1 : 0;
              a = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
            }
            ao[q] = a; const sh = AOC[a] * (f === 3 ? 0.72 : 1), o = b.vn * 3;
            b.p[o] = (x + V[0]) * vs; b.p[o + 1] = (y + V[1]) * vs; b.p[o + 2] = (z + V[2]) * vs;
            b.n[o] = nn[0] * 127; b.n[o + 1] = nn[1] * 127; b.n[o + 2] = nn[2] * 127;
            b.c[o] = r * sh; b.c[o + 1] = g * sh; b.c[o + 2] = bl * sh;
            b.vn++;
          }
          const I = b.i, o = b.inn;
          if (ao[0] + ao[2] > ao[1] + ao[3]) { I[o] = vb + 1; I[o + 1] = vb + 2; I[o + 2] = vb + 3; I[o + 3] = vb + 1; I[o + 4] = vb + 3; I[o + 5] = vb; }
          else { I[o] = vb; I[o + 1] = vb + 1; I[o + 2] = vb + 2; I[o + 3] = vb; I[o + 4] = vb + 2; I[o + 5] = vb + 3; }
          b.inn += 6;
        }
      }
    }
    return bufs;
  }
  meshRegion(rk) {
    const [rx, ry, rz] = UNKEY(rk), R = this.R, list = [];
    for (let cx = rx * R; cx < rx * R + R; cx++) for (let cy = ry * R; cy < ry * R + R; cy++) for (let cz = rz * R; cz < rz * R + R; cz++) { const c = this.chunks.get(KEY(cx, cy, cz)); if (c && c.n) list.push(c); }
    const old = this.regions.get(rk);
    if (old) for (const m of old) { this.V.W.scene.remove(m); m.geometry.dispose(); }
    const meshes = [];
    for (const [kind, b] of this.meshChunks(list, this.V.kinds)) {
      if (!b.vn) continue;
      const K = this.V.kinds[kind], m = new THREE.Mesh(b.geometry(), this.V.matFor(K, this.vs));
      m.castShadow = K.shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.tag = K.tag;
      m.visible = !this.V.hidden[K.tag];
      this.V.W.scene.add(m); meshes.push(m);
    }
    this.regions.set(rk, meshes);
  }
}

// ------------------------------------------------------------------------------------------------ the voxel world
export class VoxWorld {
  constructor(W) {
    this.W = W; this.grids = new Map(); this.kinds = [{ tag: undefined, glow: null, shadow: true }]; this.kindKey = new Map([["|", 0]]);
    this.samplers = new Map(); this.lit = new Map(); this.glows = new Map(); this.hidden = {}; this.ready = false;
    this.debris = new Debris(this); this.clumps = [];
  }
  grid(vs) { if (!this.grids.has(vs)) this.grids.set(vs, new VoxGrid(this, vs)); return this.grids.get(vs); }
  kind(tag, glowSrc) {
    const k = (tag || "") + "|" + (glowSrc ? glowSrc.uuid : "");
    if (!this.kindKey.has(k)) { this.kinds.push({ tag, glow: glowSrc || null, shadow: !glowSrc && tag !== "far" }); this.kindKey.set(k, this.kinds.length - 1); }
    return this.kindKey.get(k);
  }
  matFor(K, vs) {
    if (K.glow) {
      if (!this.glows.has(K.glow)) { const m = new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.color.setScalar(K.glow.emissiveIntensity); this.glows.set(K.glow, m); }
      return this.glows.get(K.glow);
    }
    if (!this.lit.has(vs)) { const o = vs <= 0.25 ? -2 : vs <= 0.5 ? -1 : vs <= 1 ? 0 : 1; this.lit.set(vs, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.06, polygonOffset: o !== 0, polygonOffsetFactor: o, polygonOffsetUnits: o })); }
    return this.lit.get(vs);
  }
  setTagHidden(tag, h) { this.hidden[tag] = h; for (const G of this.grids.values()) for (const ms of G.regions.values()) for (const m of ms) if (m.userData.tag === tag) m.visible = !h; }
  // Colour lookup for a material at a world position, projected the same way the box UVs were.
  sampler(mat) {
    if (this.samplers.has(mat)) return this.samplers.get(mat);
    const img = (t) => { const cv = t && t.image; if (!cv || !cv.getContext) return null; return { w: cv.width, h: cv.height, d: cv.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height).data }; };
    const M = img(mat.map), E = img(mat.emissiveMap), s = mat.userData.s || 2;
    const base = mat.color.getHex(), br = (base >> 16) & 255, bg = (base >> 8) & 255, bb = base & 255;
    const em = mat.emissive ? mat.emissive.getHex() : 0, er = (em >> 16) & 255, eg = (em >> 8) & 255, eb = em & 255;
    const glowAll = !E && em && mat.emissiveIntensity >= 0.5 && er + eg + eb > 60;
    const at = (T, u, v) => { const px = Math.min(T.w - 1, Math.floor((u - Math.floor(u)) * T.w)), py = Math.min(T.h - 1, T.h - 1 - Math.floor((v - Math.floor(v)) * T.h)); return (py * T.w + px) * 4; };
    const fn = (wx, wy, wz, ax, fp = 0) => {
      let u, v; if (ax === 0) { u = wz; v = wy; } else if (ax === 1) { u = wx; v = -wz; } else { u = wx; v = wy; }
      u /= s; v /= s;
      let r = br, g = bg, b = bb;
      if (M) { // average the texture over the voxel's footprint so thin lines blend instead of becoming black cubes
        const h = (fp / s) * 0.36; let sr = 0, sg = 0, sb = 0;
        for (let a = -1; a <= 1; a++) for (let c2 = -1; c2 <= 1; c2++) { const k = at(M, u + a * h, v + c2 * h); sr += M.d[k]; sg += M.d[k + 1]; sb += M.d[k + 2]; }
        r = (r * sr) / 2295; g = (g * sg) / 2295; b = (b * sb) / 2295;
      }
      fn.glow = false;
      if (E) { const k = at(E, u, v), l = E.d[k] + E.d[k + 1] + E.d[k + 2]; if (l > 90) { fn.glow = true; return (((E.d[k] * er) / 255) << 16) | (((E.d[k + 1] * eg) / 255) << 8) | ((E.d[k + 2] * eb) / 255); } }
      if (glowAll) { fn.glow = true; return M ? ((((er * r) / 255) | 0) << 16) | ((((eg * g) / 255) | 0) << 8) | (((eb * b) / 255) | 0) : em; }
      return ((r | 0) << 16) | ((g | 0) << 8) | (b | 0);
    };
    this.samplers.set(mat, fn); return fn;
  }
  pickVS(dx, dy, dz, o, mat) {
    if (o.vs) return o.vs; if (mat.userData.vs) return mat.userData.vs;
    const mn = Math.min(dx, dy, dz), mx = Math.max(dx, dy, dz);
    if (o.tag === "far") return 4;
    if (mx < 6) return mn < 1.2 ? 0.25 : 0.5;
    return mx >= 40 ? 1 : 0.5;
  }
  // Solid box, voxelised as a shell (the inside is never seen).
  fillBox(G, x0, y0, z0, x1, y1, z1, mat, tag) {
    const vs = G.vs, S = this.sampler(mat), J = mat.userData.jit ?? 0.07, kl = this.kind(tag, null);
    const r = (a, b) => { let i0 = Math.ceil(a / vs - 0.5), i1 = Math.floor(b / vs - 0.5); if (i1 < i0) i0 = i1 = Math.floor((a + b) / 2 / vs); return [i0, i1]; };
    const [ax0, ax1] = r(x0, x1), [ay0, ay1] = r(y0, y1), [az0, az1] = r(z0, z1);
    for (let iy = ay0; iy <= ay1; iy++) {
      const yb = iy === ay0 || iy === ay1;
      for (let iz = az0; iz <= az1; iz++) {
        const zb = yb || iz === az0 || iz === az1, step = zb ? 1 : Math.max(1, ax1 - ax0);
        for (let ix = ax0; ix <= ax1; ix += step) {
          const ax = yb ? 1 : ix === ax0 || ix === ax1 ? 0 : 2;
          const rgb = S((ix + 0.5) * vs, (iy + 0.5) * vs, (iz + 0.5) * vs, ax, vs);
          const mask = (ix < ax1 ? 1 : 0) | (ix > ax0 ? 2 : 0) | (iy < ay1 ? 4 : 0) | (iy > ay0 ? 8 : 0) | (iz < az1 ? 16 : 0) | (iz > az0 ? 32 : 0);
          G.set(ix, iy, iz, jit(rgb, hash3(ix, iy, iz), J), S.glow ? this.kind(tag, mat) : kl, mask);
        }
      }
    }
  }
  box(x0, y0, z0, x1, y1, z1, mat, o = {}) { this.fillBox(this.grid(this.pickVS(x1 - x0, y1 - y0, z1 - z0, o, mat)), x0, y0, z0, x1, y1, z1, mat, o.tag); }
  // Any triangle soup (world space, non-indexed): voxelise its surface.
  fillGeo(G, g, mat, tag) {
    const vs = G.vs, S = this.sampler(mat), J = mat.userData.jit ?? 0.07, kl = this.kind(tag, null), P = g.attributes.position.array, st = vs * 0.55;
    for (let t = 0; t < P.length; t += 9) {
      const ax = P[t], ay = P[t + 1], az = P[t + 2], e1x = P[t + 3] - ax, e1y = P[t + 4] - ay, e1z = P[t + 5] - az, e2x = P[t + 6] - ax, e2y = P[t + 7] - ay, e2z = P[t + 8] - az;
      const nx = Math.abs(e1y * e2z - e1z * e2y), ny = Math.abs(e1z * e2x - e1x * e2z), nz = Math.abs(e1x * e2y - e1y * e2x);
      const axis = nx >= ny && nx >= nz ? 0 : ny >= nz ? 1 : 2;
      const n1 = Math.max(1, Math.ceil(Math.hypot(e1x, e1y, e1z) / st)), n2 = Math.max(1, Math.ceil(Math.hypot(e2x, e2y, e2z) / st));
      for (let i = 0; i <= n1; i++) for (let j = 0; j <= n2; j++) {
        const u = i / n1, v = j / n2; if (u + v > 1.0001) continue;
        const px = ax + e1x * u + e2x * v, py = ay + e1y * u + e2y * v, pz = az + e1z * u + e2z * v;
        const ix = Math.floor(px / vs), iy = Math.floor(py / vs), iz = Math.floor(pz / vs);
        if (G.get(ix, iy, iz)) continue;
        const rgb = S((ix + 0.5) * vs, (iy + 0.5) * vs, (iz + 0.5) * vs, axis, vs);
        G.set(ix, iy, iz, jit(rgb, hash3(ix, iy, iz), J), S.glow ? this.kind(tag, mat) : kl);
      }
    }
  }
  geo(g, mat, o = {}) { g.computeBoundingBox(); const b = g.boundingBox; this.fillGeo(this.grid(this.pickVS(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z, o, mat)), g, mat, o.tag); }
  // A standalone voxel object (doors, trains, cars...) built from boxes, centred on `center`.
  compose(parts, { vs = 0.25, center } = {}) {
    const G = new VoxGrid(this, vs, true);
    for (const p of parts) { if (p.geo) this.fillGeo(G, p.geo, p.mat, p.tag); else this.fillBox(G, ...p.box, p.mat, p.tag); }
    const grp = new THREE.Group();
    for (const [kind, b] of G.meshChunks([...G.chunks.values()], this.kinds)) {
      if (!b.vn) continue;
      const K = this.kinds[kind], m = new THREE.Mesh(b.geometry(center), this.matFor(K, vs)); m.castShadow = K.shadow; m.receiveShadow = true; grp.add(m);
    }
    if (center) grp.position.copy(center);
    grp.userData.grid = G; return grp;
  }
  async build(onProgress) {
    const jobs = []; for (const G of this.grids.values()) { for (const k of G.dirty) jobs.push([G, k]); G.dirty.clear(); }
    let t0 = performance.now();
    for (let i = 0; i < jobs.length; i++) {
      jobs[i][0].meshRegion(jobs[i][1]);
      if (performance.now() - t0 > 30) { onProgress && onProgress(i / jobs.length); await new Promise((r) => requestAnimationFrame(r)); t0 = performance.now(); }
    }
    this.ready = true; onProgress && onProgress(1);
  }
  remesh() { for (const G of this.grids.values()) { const d = [...G.dirty]; G.dirty.clear(); for (const k of d) G.meshRegion(k); } }
  // Top of the voxel (or terrain) directly under a point, or -Infinity.
  hitTop(x, y, z) {
    let top = this.W.terrain ? this.W.terrain.h(x, z) : -Infinity;
    if (top > y) return top;
    for (const G of this.grids.values()) { const vs = G.vs, iy = Math.floor(y / vs); if (G.get(Math.floor(x / vs), iy, Math.floor(z / vs))) top = Math.max(top, (iy + 1) * vs); }
    return top;
  }
  // ---------------------------------------------------------------- destruction
  // Remove voxels in a sphere (or box) and throw some of them as debris; optionally keep chunks as tumbling rigid pieces.
  blast(cx, cy, cz, r, o = {}) {
    const removed = [];
    for (const G of this.grids.values()) {
      if (o.grids && !o.grids.includes(G.vs)) continue;
      const vs = G.vs, i0 = Math.floor((cx - r) / vs), i1 = Math.floor((cx + r) / vs), j0 = Math.floor((cy - r) / vs), j1 = Math.floor((cy + r) / vs), k0 = Math.floor((cz - r) / vs), k1 = Math.floor((cz + r) / vs);
      if ((i1 - i0) * (j1 - j0) * (k1 - k0) > 6e6) continue;
      for (let iy = j0; iy <= j1; iy++) for (let iz = k0; iz <= k1; iz++) for (let ix = i0; ix <= i1; ix++) {
        const x = (ix + 0.5) * vs, y = (iy + 0.5) * vs, z = (iz + 0.5) * vs;
        if (o.box) { const b = o.box; if (x < b[0] || x > b[3] || y < b[1] || y > b[4] || z < b[2] || z > b[5]) continue; }
        else { const d = Math.hypot(x - cx, y - cy, z - cz) + (hash3(ix, iy, iz) - 0.5) * r * 0.25; if (d > r) continue; }
        const v = G.get(ix, iy, iz); if (!v) continue;
        removed.push({ x, y, z, vs, v, glow: !!this.kinds[G.kindAt(ix, iy, iz)].glow }); G.clear(ix, iy, iz);
      }
    }
    this.remesh();
    this.scatter(removed, cx, cy, cz, o);
    return removed.length;
  }
  scatter(removed, cx, cy, cz, o = {}) {
    const power = o.power ?? 9, up = o.up ?? 4, keep = o.debris ?? 0.5, max = o.max ?? 900;
    if (o.clumps) {
      const cell = o.cell ?? 1.6, groups = new Map();
      for (const p of removed) { const k = KEY(Math.floor(p.x / cell), Math.floor(p.y / cell), Math.floor(p.z / cell)); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
      const big = [...groups.values()].filter((g) => g.length > 6).sort((a, b) => b.length - a.length).slice(0, o.clumps);
      const used = new Set(big.flat());
      for (const g of big) this.addClump(g, cx, cy, cz, power, up);
      removed = removed.filter((p) => !used.has(p));
    }
    const n = Math.min(max, Math.ceil(removed.length * keep));
    for (let i = 0; i < n; i++) {
      const p = removed[Math.floor(Math.random() * removed.length)];
      const dx = p.x - cx, dy = p.y - cy, dz = p.z - cz, d = Math.hypot(dx, dy, dz) || 1, s = power * (0.4 + Math.random() * 0.9);
      this.debris.add(p.x, p.y, p.z, p.vs, p.v, p.glow, (dx / d) * s + (o.dir ? o.dir[0] : 0), (dy / d) * s + up * Math.random(), (dz / d) * s + (o.dir ? o.dir[2] : 0), o.life ?? 5 + Math.random() * 4);
    }
  }
  addClump(pts, cx, cy, cz, power, up) {
    const vs = Math.min(...pts.map((p) => p.vs)), G = new VoxGrid(this, vs, true);
    let mx = 0, my = 0, mz = 0; for (const p of pts) { mx += p.x; my += p.y; mz += p.z; } mx /= pts.length; my /= pts.length; mz /= pts.length;
    for (const p of pts) G.set(Math.floor(p.x / vs), Math.floor(p.y / vs), Math.floor(p.z / vs), p.v, 0);
    const grp = new THREE.Group(), inner = new THREE.Group(); grp.add(inner);
    for (const [, b] of G.meshChunks([...G.chunks.values()], this.kinds)) { if (!b.vn) continue; const m = new THREE.Mesh(b.geometry(new THREE.Vector3(mx, my, mz)), this.matFor(this.kinds[0], vs)); m.castShadow = true; m.receiveShadow = true; inner.add(m); }
    grp.position.set(mx, my, mz); this.W.scene.add(grp);
    const dx = mx - cx, dy = my - cy, dz = mz - cz, d = Math.hypot(dx, dy, dz) || 1, s = power * (0.5 + Math.random() * 0.6);
    let ex = 0; for (const p of pts) ex = Math.max(ex, Math.abs(p.x - mx), Math.abs(p.y - my), Math.abs(p.z - mz));
    const c = { grp, v: new THREE.Vector3((dx / d) * s, (dy / d) * s + up * (0.6 + Math.random()), (dz / d) * s), w: new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6), ex: ex + vs / 2, rest: 0 };
    c.pts = [[-1, -1, -1], [1, -1, -1], [-1, -1, 1], [1, -1, 1], [-1, 1, -1], [1, 1, -1], [-1, 1, 1], [1, 1, 1]].map((q) => new THREE.Vector3(...q).multiplyScalar(c.ex * 0.8));
    this.clumps.push(c);
    if (this.clumps.length > 60) { const o = this.clumps.shift(); this.W.scene.remove(o.grp); }
  }
  // Turn a figure (boxes, cylinders...) into a burst of voxel debris.
  shatterObject(obj, o = {}) {
    obj.updateMatrixWorld(true);
    const cell = o.cell ?? 0.2, pts = [], v = new THREE.Vector3(), c = new THREE.Vector3();
    obj.traverse((m) => {
      if (!m.isMesh || !m.visible) return;
      m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
      const col = m.material.emissive && m.material.emissiveIntensity > 1 ? m.material.emissive : m.material.color || new THREE.Color(0x888888);
      const hex = col.getHex(), glow = !!(m.material.emissive && m.material.emissiveIntensity > 1) || m.material.isMeshBasicMaterial;
      const sz = new THREE.Vector3(); b.getSize(sz); sz.multiply(m.getWorldScale(new THREE.Vector3()));
      const nx = Math.max(1, Math.round(sz.x / cell)), ny = Math.max(1, Math.round(sz.y / cell)), nz = Math.max(1, Math.round(sz.z / cell));
      if (nx * ny * nz > 4000) return;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
        v.set(b.min.x + ((i + 0.5) / nx) * (b.max.x - b.min.x), b.min.y + ((j + 0.5) / ny) * (b.max.y - b.min.y), b.min.z + ((k + 0.5) / nz) * (b.max.z - b.min.z)).applyMatrix4(m.matrixWorld);
        pts.push({ x: v.x, y: v.y, z: v.z, vs: cell, v: hex, glow });
      }
    });
    obj.visible = false;
    const box = new THREE.Box3().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, p.y, p.z))); box.getCenter(c);
    this.scatter(pts, c.x, box.min.y, c.z, { power: o.power ?? 5, up: o.up ?? 5, debris: 1, max: o.max ?? 1500, life: o.life, clumps: o.clumps, cell: o.clumpCell });
  }
  update(dt) {
    for (const [src, m] of this.glows) m.color.setScalar(src.emissiveIntensity);
    this.debris.update(dt);
    for (const c of this.clumps) {
      if (c.rest > 2) continue;
      c.v.y -= 18 * dt; c.grp.position.addScaledVector(c.v, dt);
      const q = c.grp.quaternion, w = c.w, dq = new THREE.Quaternion(w.x * dt * 0.5, w.y * dt * 0.5, w.z * dt * 0.5, 0).multiply(q);
      q.set(q.x + dq.x, q.y + dq.y, q.z + dq.z, q.w + dq.w).normalize();
      let pen = 0; const p = new THREE.Vector3();
      for (const s of c.pts) { p.copy(s).applyQuaternion(q).add(c.grp.position); const t = this.hitTop(p.x, p.y, p.z); if (t > p.y && t - p.y < 3) pen = Math.max(pen, t - p.y); }
      if (pen > 0) {
        c.grp.position.y += pen; if (c.v.y < 0) c.v.y *= -0.22;
        c.v.x *= 0.82; c.v.z *= 0.82; c.w.multiplyScalar(0.8);
        if (c.v.lengthSq() < 0.5) c.rest += dt; else c.rest = 0;
      }
      if (c.grp.position.y < -400) c.rest = 99;
    }
  }
}

// ------------------------------------------------------------------------------------------------ voxel debris
class Debris {
  constructor(V, n = 2400) {
    this.V = V; this.n = n; this.ptr = 0; this.ng = 0;
    const box = new THREE.BoxGeometry(1, 1, 1);
    this.lit = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.85 }), n);
    this.glow = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4) }), Math.floor(n / 3));
    for (const m of [this.lit, this.glow]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m === this.lit; const Z = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color(1, 1, 1); for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, Z); m.setColorAt(i, c); } }
    this.added = false;
    this.P = new Map();
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3(); this.col = new THREE.Color();
  }
  add(x, y, z, size, v, glow, vx, vy, vz, life) {
    if (!this.added) { this.V.W.scene.add(this.lit, this.glow); this.added = true; }
    const mesh = glow ? this.glow : this.lit, slot = glow ? this.ng++ % this.glow.count : this.ptr++ % this.n;
    const rgb = v & 0xffffff; this.col.setRGB(LIN[(rgb >> 16) & 255], LIN[(rgb >> 8) & 255], LIN[rgb & 255]); mesh.setColorAt(slot, this.col); mesh.instanceColor.needsUpdate = true;
    const key = (glow ? "g" : "l") + slot;
    this.P.set(key, { key, mesh, slot, x, y, z, vx, vy, vz, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, wx: (Math.random() - 0.5) * 12, wy: (Math.random() - 0.5) * 12, wz: (Math.random() - 0.5) * 12, size, age: 0, life, rest: false });
  }
  update(dt) {
    if (!this.P.size) return;
    const V = this.V;
    for (const d of this.P.values()) {
      d.age += dt;
      if (!d.rest) {
        d.vy -= 18 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        d.rx += d.wx * dt; d.ry += d.wy * dt; d.rz += d.wz * dt;
        const top = V.hitTop(d.x, d.y - d.size / 2, d.z);
        if (top > d.y - d.size / 2 && top - (d.y - d.size / 2) < 1.5 && d.vy < 0) {
          d.y = top + d.size / 2; d.vy *= -0.3; d.vx *= 0.6; d.vz *= 0.6; d.wx *= 0.5; d.wy *= 0.5; d.wz *= 0.5;
          if (Math.abs(d.vy) < 1.2 && Math.hypot(d.vx, d.vz) < 0.6) { d.rest = true; d.rx = Math.round(d.rx / (Math.PI / 2)) * Math.PI / 2; d.rz = Math.round(d.rz / (Math.PI / 2)) * Math.PI / 2; }
        }
        if (d.y < -300) d.age = d.life;
      }
      const k = d.age > d.life - 1 ? Math.max(0, d.life - d.age) : 1;
      this.e.set(d.rx, d.ry, d.rz); this.q.setFromEuler(this.e); this.s.setScalar(d.size * k * 0.96); this.p.set(d.x, d.y, d.z);
      this.m4.compose(this.p, this.q, this.s); d.mesh.setMatrixAt(d.slot, this.m4);
      if (d.age >= d.life) { this.P.delete(d.key); }
    }
    this.lit.instanceMatrix.needsUpdate = true; this.glow.instanceMatrix.needsUpdate = true;
  }
}

// ------------------------------------------------------------------------------------------------ voxel particles
// Smoke, sparks, steam, rain: cubes that grow, drift and shrink away. Compatible with the old emitter interface.
export function voxEmitter(W, o) {
  const n = o.count || 60, additive = !!o.additive;
  const mat = additive ? new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }) : new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, n);
  inst.frustumCulled = false; inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage); inst.castShadow = false;
  W.scene.add(inst);
  const pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), age = new Float32Array(n), rot = new Float32Array(n * 3), jt = new Float32Array(n);
  const U = { uColor: { value: new THREE.Color(o.color ?? 0xffffff) }, uOpacity: { value: o.opacity ?? 0.5 }, uSize: { value: o.size ?? 2 } };
  const E = { pts: inst, mat: { uniforms: U }, on: !o.off, o };
  let lastHex = -1, lastOp = -1;
  const recolor = () => {
    const c = U.uColor.value, k = additive ? 1.6 + U.uOpacity.value * 1.6 : 0.55 + U.uOpacity.value * 0.6, col = new THREE.Color();
    for (let i = 0; i < n; i++) { col.copy(c).multiplyScalar(k * (0.85 + jt[i] * 0.3)); inst.setColorAt(i, col); }
    inst.instanceColor.needsUpdate = true; lastHex = c.getHex(); lastOp = U.uOpacity.value;
  };
  const spawn = (i, a) => {
    const s = E.o, b = s.box || [0, 0, 0];
    pos[i * 3] = s.at[0] + (Math.random() - 0.5) * b[0]; pos[i * 3 + 1] = s.at[1] + (Math.random() - 0.5) * b[1]; pos[i * 3 + 2] = s.at[2] + (Math.random() - 0.5) * b[2];
    const v = s.vel || [0, 2, 0], sp = s.spread ?? 0.4;
    vel[i * 3] = v[0] + (Math.random() - 0.5) * sp; vel[i * 3 + 1] = v[1] * (0.7 + Math.random() * 0.6); vel[i * 3 + 2] = v[2] + (Math.random() - 0.5) * sp;
    rot[i * 3] = Math.random() * 6; rot[i * 3 + 1] = Math.random() * 6; rot[i * 3 + 2] = Math.random() * 6; jt[i] = Math.random();
    age[i] = a;
  };
  for (let i = 0; i < n; i++) spawn(i, o.off ? 1 : Math.random());
  recolor();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  W.every((dt) => {
    if (U.uColor.value.getHex() !== lastHex || U.uOpacity.value !== lastOp) recolor();
    const life = E.o.life || 3, grav = E.o.gravity || 0, size = U.uSize.value * (additive ? 0.45 : 0.26), grow = E.o.grow ?? 1.5, streak = E.o.streak || 1;
    for (let i = 0; i < n; i++) {
      age[i] += dt / life;
      if (age[i] >= 1) { if (E.on) spawn(i, 0); else { age[i] = 1; m4.makeScale(0, 0, 0); inst.setMatrixAt(i, m4); continue; } }
      vel[i * 3 + 1] -= grav * dt;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      const a = age[i], fade = Math.min(1, a / 0.12) * (1 - Math.max(0, (a - 0.55) / 0.45));
      const s = size * (0.6 + a * grow) * fade * (0.8 + jt[i] * 0.4);
      e.set(rot[i * 3] + a * 2, rot[i * 3 + 1], rot[i * 3 + 2]); q.setFromEuler(streak > 1 ? e.set(0, 0, 0) : e);
      sc.set(s, s * streak, s); p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      m4.compose(p, q, sc); inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;
  });
  return E;
}

// ------------------------------------------------------------------------------------------------ voxel terrain
// A heightfield drawn as columns of cubes: a top face per column and stacked side faces wherever a neighbour is lower.
export function voxTerrain(W, { x0, z0, nx, nz, vs, height, color, tile = 48, minTop = -16 }) {
  const N = (nx + 2) * (nz + 2), T = new Int16Array(N), C = new Int32Array(N);
  const id = (ix, iz) => (iz + 1) * (nx + 2) + (ix + 1);
  for (let iz = -1; iz <= nz; iz++) for (let ix = -1; ix <= nx; ix++) {
    const x = x0 + (ix + 0.5) * vs, z = z0 + (iz + 0.5) * vs, t = Math.max(minTop, Math.round(height(x, z) / vs));
    T[id(ix, iz)] = t;
  }
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) C[id(ix, iz)] = color(x0 + (ix + 0.5) * vs, z0 + (iz + 0.5) * vs, T[id(ix, iz)] * vs);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.02 });
  const meshes = [];
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let tz = 0; tz < nz; tz += tile) for (let tx = 0; tx < nx; tx += tile) {
    const b = new Buf();
    for (let iz = tz; iz < Math.min(nz, tz + tile); iz++) for (let ix = tx; ix < Math.min(nx, tx + tile); ix++) {
      const t = T[id(ix, iz)], rgb = jit(C[id(ix, iz)], hash3(ix, t, iz), 0.06);
      const r = LIN[(rgb >> 16) & 255], g = LIN[(rgb >> 8) & 255], bl = LIN[rgb & 255];
      const X = x0 + ix * vs, Z = z0 + iz * vs, Y = t * vs;
      // top face with AO from taller neighbours
      { b.ensure(); const vb = b.vn, ao = [];
        const corners = [[0, 0], [0, 1], [1, 1], [1, 0]];
        for (const [cx, cz] of corners) {
          const sx = cx ? 1 : -1, sz = cz ? 1 : -1;
          const s1 = T[id(ix + sx, iz)] > t ? 1 : 0, s2 = T[id(ix, iz + sz)] > t ? 1 : 0, cc = T[id(ix + sx, iz + sz)] > t ? 1 : 0;
          const a = s1 && s2 ? 0 : 3 - (s1 + s2 + cc); ao.push(a);
          const o = b.vn * 3, sh = AOC[a];
          b.p[o] = X + cx * vs; b.p[o + 1] = Y; b.p[o + 2] = Z + cz * vs; b.n[o] = 0; b.n[o + 1] = 127; b.n[o + 2] = 0;
          b.c[o] = r * sh; b.c[o + 1] = g * sh; b.c[o + 2] = bl * sh; b.vn++;
        }
        const I = b.i, o = b.inn;
        if (ao[0] + ao[2] > ao[1] + ao[3]) { I[o] = vb + 1; I[o + 1] = vb + 2; I[o + 2] = vb + 3; I[o + 3] = vb + 1; I[o + 4] = vb + 3; I[o + 5] = vb; }
        else { I[o] = vb; I[o + 1] = vb + 1; I[o + 2] = vb + 2; I[o + 3] = vb; I[o + 4] = vb + 2; I[o + 5] = vb + 3; }
        b.inn += 6; }
      // side faces, one cube tall each, darker as they go down
      for (const [dx, dz] of D) {
        const tn = T[id(ix + dx, iz + dz)]; if (tn >= t) continue;
        for (let k = Math.max(tn, t - 24); k < t; k++) {
          b.ensure(); const vb = b.vn, depth = t - 1 - k, sh = (k === tn ? 0.62 : 0.86) * Math.max(0.55, 1 - depth * 0.05) * (dz < 0 ? 0.8 : 1);
          const rs = r * 0.92, gs = g * 0.88, bs = bl * 0.85;
          let quad;
          if (dx === 1) quad = [[X + vs, k, Z], [X + vs, k + 1, Z], [X + vs, k + 1, Z + vs], [X + vs, k, Z + vs]];
          else if (dx === -1) quad = [[X, k, Z + vs], [X, k + 1, Z + vs], [X, k + 1, Z], [X, k, Z]];
          else if (dz === 1) quad = [[X + vs, k, Z + vs], [X + vs, k + 1, Z + vs], [X, k + 1, Z + vs], [X, k, Z + vs]];
          else quad = [[X, k, Z], [X, k + 1, Z], [X + vs, k + 1, Z], [X + vs, k, Z]];
          for (const [px, py, pz] of quad) {
            const o = b.vn * 3, lo = py === k && k === tn ? 0.7 : 1;
            b.p[o] = px; b.p[o + 1] = py * vs; b.p[o + 2] = pz; b.n[o] = dx * 127; b.n[o + 1] = 0; b.n[o + 2] = dz * 127;
            b.c[o] = rs * sh * lo; b.c[o + 1] = gs * sh * lo; b.c[o + 2] = bs * sh * lo; b.vn++;
          }
          const I = b.i, o = b.inn; I[o] = vb; I[o + 1] = vb + 1; I[o + 2] = vb + 2; I[o + 3] = vb; I[o + 4] = vb + 2; I[o + 5] = vb + 3; b.inn += 6;
        }
      }
    }
    if (!b.vn) continue;
    const m = new THREE.Mesh(b.geometry(), mat); m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false;
    W.scene.add(m); meshes.push(m);
  }
  const h = (x, z) => {
    const ix = Math.floor((x - x0) / vs), iz = Math.floor((z - z0) / vs);
    if (ix < -1 || iz < -1 || ix > nx || iz > nz) return minTop * vs;
    return T[id(ix, iz)] * vs;
  };
  return { h, meshes, vs, top: (ix, iz) => T[id(ix, iz)] };
}

// ------------------------------------------------------------------------------------------------ voxel sea
// Columns of water around the camera that rise and fall with the swell, plus a flat sea beyond.
export function voxSea(W, { vs = 2, n = 64, level = 0, color = 0x1a2628, crest = 0x3a4a48, ground = () => -10, amp = 0.6 }) {
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.35 }), n * n);
  inst.frustumCulled = false; inst.receiveShadow = true; inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage); W.scene.add(inst);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.4 }));
  far.rotation.x = -Math.PI / 2; far.position.y = level - 0.6; W.scene.add(far);
  const c0 = new THREE.Color(color), c1 = new THREE.Color(crest), col = new THREE.Color(), m4 = new THREE.Matrix4();
  for (let i = 0; i < n * n; i++) inst.setColorAt(i, c0);
  W.every((dt, t) => {
    const cam = W.mode === "aerial" ? W.orbit.target : W.camera.position;
    const ox = Math.floor(cam.x / vs) - n / 2, oz = Math.floor(cam.z / vs) - n / 2;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = (ox + i + 0.5) * vs, z = (oz + j + 0.5) * vs, g = ground(x, z);
      if (g >= level - 0.05) { m4.makeScale(0, 0, 0); inst.setMatrixAt(k, m4); continue; }
      const w = Math.sin(x * 0.11 + t * 1.1) * 0.5 + Math.sin(z * 0.08 - t * 0.8) * 0.35 + Math.sin((x + z) * 0.05 + t * 0.5) * 0.4;
      const top = level - 0.4 + Math.round((w * amp) / (vs * 0.25)) * vs * 0.25, bot = Math.max(g, level - 6);
      m4.makeScale(vs, top - bot, vs); m4.setPosition(x, (top + bot) / 2, z); inst.setMatrixAt(k, m4);
      col.copy(c0).lerp(c1, Math.max(0, w) * 0.5); inst.setColorAt(k, col);
    }
    inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  });
  return { inst, far };
}
