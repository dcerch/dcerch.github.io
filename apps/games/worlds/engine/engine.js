// Oneshot Worlds engine: a small three.js toolkit for walkable tabletop scenes.
// World-space-mapped box builder, AABB physics, first/third-person and aerial cameras,
// party followers, interactables with D&D cards and dice, zones, audio and a HUD.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { marker } from "./figures.js";
import { Sound } from "./sound.js";
import { VoxWorld } from "./voxel.js";

export { THREE };
const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const G = 18;
const MODES = ["first", "third", "aerial"];
const KIND_COLOR = { npc: 0x7fe0ff, enemy: 0xff5050, item: 0xffd34a, lore: 0xb59cff, door: 0x9cff9c, boss: 0xff2a6a };

// ===================================================================== geometry builder
class Builder {
  constructor(w) { this.w = w; this.lists = new Map(); }
  list(mat, tag) {
    const k = mat.uuid + "|" + (tag || "");
    if (!this.lists.has(k)) this.lists.set(k, { mat, tag, pos: [], nor: [], uv: [] });
    return this.lists.get(k);
  }
  // Axis-aligned box from min corner to max corner. UVs are mapped in world space so textures tile seamlessly.
  box(x0, y0, z0, x1, y1, z1, mat, o = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    if (this.w.vox && !o.smooth && !mat.userData.smooth) { this.w.vox.box(x0, y0, z0, x1, y1, z1, mat, o); return o.solid !== false ? this.w.addCollider(x0, y0, z0, x1, y1, z1, o.tag) : undefined; }
    const L = this.list(mat, o.tag), s = o.s || mat.userData.s || 2;
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const F = [
      [[x1, y0, z1], [0, 0, -dz], [0, dy, 0], [1, 0, 0]],
      [[x0, y0, z0], [0, 0, dz], [0, dy, 0], [-1, 0, 0]],
      [[x0, y0, z1], [dx, 0, 0], [0, dy, 0], [0, 0, 1]],
      [[x1, y0, z0], [-dx, 0, 0], [0, dy, 0], [0, 0, -1]],
      [[x0, y1, z1], [dx, 0, 0], [0, 0, -dz], [0, 1, 0]],
      [[x0, y0, z0], [dx, 0, 0], [0, 0, dz], [0, -1, 0]],
    ];
    for (let f = 0; f < 6; f++) {
      if (o.skip && o.skip.includes(f)) continue;
      const [p, U, Vv, n] = F[f];
      const ul = Math.hypot(...U) || 1, vl = Math.hypot(...Vv) || 1;
      const uh = U.map((c) => c / ul), vh = Vv.map((c) => c / vl);
      const q = [p, [p[0] + U[0], p[1] + U[1], p[2] + U[2]], [p[0] + U[0] + Vv[0], p[1] + U[1] + Vv[1], p[2] + U[2] + Vv[2]], [p[0] + Vv[0], p[1] + Vv[1], p[2] + Vv[2]]];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const v = q[i];
        L.pos.push(v[0], v[1], v[2]); L.nor.push(n[0], n[1], n[2]);
        L.uv.push((v[0] * uh[0] + v[1] * uh[1] + v[2] * uh[2]) / s, (v[0] * vh[0] + v[1] * vh[1] + v[2] * vh[2]) / s);
      }
    }
    if (o.solid !== false) return this.w.addCollider(x0, y0, z0, x1, y1, z1, o.tag);
  }
  // Any geometry, transformed and merged into the static batch.
  geo(geometry, mat, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], tag, solid = false, smooth = false, vs } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const m = new THREE.Matrix4().compose(new V3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new V3(...scale));
    g.applyMatrix4(m);
    if (this.w.vox && !smooth && !mat.userData.smooth) {
      this.w.vox.geo(g, mat, { tag, vs });
      if (solid) { g.computeBoundingBox(); const b = g.boundingBox; this.w.addCollider(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, tag); }
      g.dispose(); return;
    }
    const L = this.list(mat, tag);
    L.pos.push(...g.attributes.position.array); L.nor.push(...g.attributes.normal.array);
    if (g.attributes.uv) L.uv.push(...g.attributes.uv.array); else L.uv.push(...new Array((g.attributes.position.count) * 2).fill(0));
    if (solid) { g.computeBoundingBox(); const b = g.boundingBox; this.w.addCollider(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, tag); }
    g.dispose();
  }
  cyl(x, y0, z, r, h, mat, o = {}) {
    const seg = o.seg || 12, axis = o.axis || "y";
    const geo = new THREE.CylinderGeometry(o.r2 ?? r, r, h, seg, 1, !!o.open);
    let pos, rot;
    if (axis === "y") { pos = [x, y0 + h / 2, z]; rot = [0, 0, 0]; }
    else if (axis === "x") { pos = [x + h / 2, y0, z]; rot = [0, 0, Math.PI / 2]; }
    else { pos = [x, y0, z + h / 2]; rot = [Math.PI / 2, 0, 0]; }
    this.geo(geo, mat, { pos, rot, tag: o.tag, solid: o.solid, smooth: o.smooth, vs: o.vs });
    geo.dispose();
  }
  finish() {
    for (const L of this.lists.values()) {
      if (!L.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(L.pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(L.nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(L.uv, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, L.mat);
      m.receiveShadow = true; m.castShadow = !L.mat.userData.noShadow && L.tag !== "far";
      m.matrixAutoUpdate = false; m.updateMatrix();
      this.w.scene.add(m);
      if (L.tag) (this.w.tagged[L.tag] ||= []).push(m);
    }
    this.lists.clear();
  }
}

// ===================================================================== the world
export class World {
  constructor(opts) {
    this.opts = opts;
    const q = new URLSearchParams(location.search);
    this.embed = q.get("embed") === "1";
    this.touch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
    this.quality = localStorage.getItem("ow-quality") || (this.touch ? "low" : "high");
    this.sound = new Sound();
    this.colliders = []; this.anchors = []; this.zones = []; this.interactables = []; this.updaters = []; this.tagged = {}; this.followers = []; this.actors = [];
    this.flags = {}; this.time = 0; this.mode = "first"; this.zone = null; this.cardOpen = false; this.cinematic = null; this.paused = true;
    this.P = { pos: new V3(), vel: new V3(), yaw: 0, pitch: 0, r: 0.34, h: 1.75, step: 0.6, eye: 1.62, onGround: false, safe: new V3(), lift: 0, bob: 0, speed: 0, frozen: false, rideY: null };
    this.tpDist = 4.2; this.alarm = 0; this.alarmTarget = 0; this.shake = 0;
    this.keys = new Set(); this.joy = { x: 0, y: 0, active: false };
    this.crumbs = [];

    const R = (this.renderer = new THREE.WebGLRenderer({ antialias: this.quality === "high", powerPreference: "high-performance" }));
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.2;
    R.shadowMap.enabled = this.quality === "high"; R.shadowMap.type = THREE.PCFShadowMap;
    R.setPixelRatio(Math.min(devicePixelRatio, this.quality === "high" ? 1.75 : 1));
    this.canvas = R.domElement; this.canvas.className = "ow-canvas";
    document.body.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.05, 2200);
    this.scene.add(this.camera);
    this.B = new Builder(this);
    this.vox = opts.voxel === false ? null : new VoxWorld(this);

    this.hemi = new THREE.HemisphereLight(0x9fb6c8, 0x2a2018, 0.6); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xb8c8ff, 0.9);
    this.sun.castShadow = R.shadowMap.enabled;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04;
    this.setShadowSpan(42);
    this.scene.add(this.sun, this.sun.target);
    this.pool = [];
    for (let i = 0; i < (this.quality === "high" ? 12 : 7); i++) { const l = new THREE.PointLight(0xffffff, 0, 16, 2); this.scene.add(l); this.pool.push(l); }
    this.alarmLight = new THREE.PointLight(0xff2020, 0, 22, 1.6); this.scene.add(this.alarmLight);

    this.composer = new EffectComposer(R);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 0.9);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.orbit = new OrbitControls(this.camera, this.canvas);
    this.orbit.enabled = false; this.orbit.enableDamping = true; this.orbit.maxPolarAngle = Math.PI * 0.47; this.orbit.minDistance = 8; this.orbit.maxDistance = opts.aerialMax ?? 260;
    this.orbit.screenSpacePanning = false;
    this.blend = null;

    this.ui();
    this.input();
    addEventListener("resize", () => this.resize());
    this.resize();
  }

  // ---------------------------------------------------------------- building API
  mat(o) {
    const m = new THREE.MeshStandardMaterial({
      color: o.color ?? 0xffffff, map: o.map || null, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0.15,
      emissive: o.emissive ?? 0x000000, emissiveMap: o.emissiveMap || null, emissiveIntensity: o.ei ?? 1,
      transparent: !!o.transparent, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat,
    });
    if (o.transparent) m.depthWrite = false;
    m.userData.s = o.s || 2; m.userData.noShadow = !!o.noShadow;
    return m;
  }
  addCollider(x0, y0, z0, x1, y1, z1, tag) { const c = { x0, y0, z0, x1, y1, z1, on: true, tag }; this.colliders.push(c); return c; }
  light(x, y, z, color = 0xffd9a0, intensity = 30, distance = 14, fn = null) { const a = { p: new V3(x, y, z), color: new THREE.Color(color), intensity, distance, fn, on: true }; this.anchors.push(a); return a; }
  zoneAdd(z) { this.zones.push(z); return z; }
  interact(it) {
    it.r ??= 2.6; it.kind ??= "lore";
    if (it.marker !== false) { it.m = marker(KIND_COLOR[it.kind] || 0xffffff); this.scene.add(it.m); }
    this.interactables.push(it); return it;
  }
  every(fn) { this.updaters.push(fn); }
  actor(fig, x, y, z, yaw = 0) { fig.root.position.set(x, y, z); fig.root.rotation.y = yaw; this.scene.add(fig.root); this.actors.push(fig); return fig; }
  follower(fig, name) { fig.name = name; this.scene.add(fig.root); this.followers.push(fig); return fig; }
  hideTag(tag, hidden) { (this.tagged[tag] || []).forEach((m) => (m.visible = !hidden)); if (this.vox) this.vox.setTagHidden(tag, hidden); }
  setPlayer(fig) {
    if (this.player) this.scene.remove(this.player.root);
    this.player = fig; this.scene.add(fig.root);
    fig.root.position.copy(this.P.pos); fig.root.rotation.y = this.P.yaw;
    fig.root.visible = this.mode !== "first";
  }
  setShadowSpan(s) { const c = this.sun.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.near = 1; c.far = 400; c.updateProjectionMatrix(); }

  // ---------------------------------------------------------------- physics
  groundAt(x, z, maxY) {
    const r = this.P.r * 0.8; let g = this.terrain ? this.terrain.h(x, z) : -Infinity;
    for (const c of this.colliders) {
      if (!c.on || c.y1 > maxY + 1e-4 || c.y1 <= g) continue;
      if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) g = c.y1;
    }
    return g;
  }
  ceilAt(x, z, fromY) {
    const r = this.P.r * 0.8; let h = Infinity;
    for (const c of this.colliders) {
      if (!c.on || c.y0 < fromY || c.y0 >= h) continue;
      if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) h = c.y0;
    }
    return h;
  }
  moveAxis(ax, d) {
    if (!d) return;
    const P = this.P, p = P.pos, r = P.r;
    const T = this.terrain, before = p[ax], th0 = T ? T.h(p.x, p.z) : 0;
    p[ax] += d;
    if (T) { // cliffs and deep water stop you when you're on the terrain itself; gentle slopes don't
      const th = T.h(p.x, p.z), onTerrain = p.y <= th0 + 0.3;
      const cliff = T.stepUp != null ? th - p.y > T.stepUp : th - th0 > Math.abs(d) * (T.maxSlope ?? 1.5) && th > p.y + 0.2;
      if ((onTerrain && th < (T.deep ?? -1.1) && th < th0) || cliff) { p[ax] = before; P.vel[ax] = 0; return; }
    }
    const lo = p.y + P.step, hi = p.y + P.h;
    for (const c of this.colliders) {
      if (!c.on || c.y1 <= lo || c.y0 >= hi) continue;
      if (p.x + r > c.x0 && p.x - r < c.x1 && p.z + r > c.z0 && p.z - r < c.z1) {
        p[ax] = d > 0 ? c[ax + "0"] - r - 1e-3 : c[ax + "1"] + r + 1e-3;
        P.vel[ax] = 0;
      }
    }
  }
  physics(dt) {
    const P = this.P;
    if (P.rideY !== null) { P.pos.y = P.rideY; P.vel.set(0, 0, 0); P.onGround = true; return; }
    const sp = Math.max(Math.abs(P.vel.x), Math.abs(P.vel.z), Math.abs(P.vel.y));
    const n = Math.max(1, Math.ceil((sp * dt) / 0.2)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.moveAxis("x", P.vel.x * h);
      this.moveAxis("z", P.vel.z * h);
      P.vel.y -= G * h;
      let ny = P.pos.y + P.vel.y * h;
      const g = this.groundAt(P.pos.x, P.pos.z, P.pos.y + P.step);
      const snap = P.onGround && P.vel.y <= 0 && P.pos.y - g <= P.step + 0.05;
      if ((P.vel.y <= 0 && ny <= g) || snap) {
        if (g > P.pos.y) P.lift += g - P.pos.y;
        ny = g; P.vel.y = 0; P.onGround = true;
      } else {
        P.onGround = false;
        if (P.vel.y > 0) { const c = this.ceilAt(P.pos.x, P.pos.z, P.pos.y + P.step); if (ny + P.h > c) { ny = c - P.h; P.vel.y = 0; } }
      }
      P.pos.y = ny;
    }
    if (P.onGround && this.zone) P.safe.copy(P.pos);
    if (P.pos.y < (this.opts.killY ?? -60)) {
      P.pos.copy(P.safe); P.vel.set(0, 0, 0);
      this.toast(this.opts.fallText || "You catch a railing just in time.");
      this.resetCrumbs();
    }
  }
  // March a ray through the voxel grids and terrain; returns the distance to the first solid cell.
  voxRay(o, d, max) {
    if (!this.vox && !this.terrain) return max;
    const grids = this.vox ? [...this.vox.grids.values()].filter((g) => g.vs <= 1) : [];
    for (let t = 0.4; t < max; t += 0.2) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (this.terrain && y < this.terrain.h(x, z) + 0.2) return t;
      for (const G of grids) if (G.get(Math.floor(x / G.vs), Math.floor(y / G.vs), Math.floor(z / G.vs))) return t;
    }
    return max;
  }
  rayDist(o, d, max) {
    let best = max;
    for (const c of this.colliders) {
      if (!c.on || c.tag === "nocam") continue;
      let t0 = 0, t1 = best, hit = true;
      for (const ax of ["x", "y", "z"]) {
        const inv = 1 / d[ax];
        let a = (c[ax + "0"] - o[ax]) * inv, b = (c[ax + "1"] - o[ax]) * inv;
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
        if (t0 > t1) { hit = false; break; }
      }
      if (hit && t0 > 0.05 && t0 < best) best = t0;
    }
    return best;
  }

  // ---------------------------------------------------------------- party and placement
  place(x, y, z, yaw, { cut = false } = {}) {
    const P = this.P;
    P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.safe.copy(P.pos); P.lift = 0;
    if (this.mode === "aerial") { const d = new V3().subVectors(this.camera.position, this.orbit.target); this.orbit.target.copy(P.pos); this.camera.position.copy(P.pos).add(d); }
    this.resetCrumbs();
    if (cut) this.blend = null;
  }
  // Gather the party in a loose cluster around the leader (used after any teleport).
  resetCrumbs() {
    const P = this.P, back = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), right = new V3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    const spots = [[-1, 0.5], [1, 0.5], [-0.6, 1.4], [0.6, 1.4], [0, 2.1], [-1.2, 2.2]];
    this.crumbs = [P.pos.clone()];
    this.followers.forEach((f, i) => {
      const [sx, sb] = spots[i % spots.length];
      f.root.position.copy(P.pos).addScaledVector(right, sx).addScaledVector(back, sb);
      f.root.rotation.y = P.yaw;
    });
  }
  updateFollowers(dt) {
    const P = this.P, last = this.crumbs[this.crumbs.length - 1];
    if (P.rideY !== null) { this.followers.forEach((f) => { f.root.position.y = P.pos.y; f.anim(dt, 0); }); return; }
    if (!last || last.distanceToSquared(P.pos) > 0.25) { this.crumbs.push(P.pos.clone()); if (this.crumbs.length > 80) this.crumbs.shift(); }
    this.followers.forEach((f, i) => {
      const idx = this.crumbs.length - 1 - (i + 1) * 3;
      if (idx < 0) { f.anim(dt, 0); return; }
      const tgt = this.crumbs[idx], fp = f.root.position;
      const d = new V3(tgt.x - fp.x, 0, tgt.z - fp.z), dist = d.length();
      let sp = 0;
      if (dist > 0.15) {
        sp = Math.min(dist * 3.2, 8);
        d.multiplyScalar(Math.min(1, (sp * dt) / dist));
        fp.add(d);
        const want = Math.atan2(-d.x, -d.z);
        let dy = want - f.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        f.root.rotation.y += dy * Math.min(1, dt * 8);
      }
      fp.y = damp(fp.y, tgt.y, 14, dt);
      if (P.rideY !== null) fp.y = P.pos.y;
      f.anim(dt, sp);
    });
  }

  // ---------------------------------------------------------------- cameras
  setMode(m, instant = false) {
    if (m === this.mode && !instant) return;
    const prev = this.mode; this.mode = m;
    document.body.dataset.mode = m;
    this.$views.forEach((b) => b.classList.toggle("on", b.dataset.m === m));
    const aerial = m === "aerial";
    (this.opts.cutaway || []).forEach((t) => this.hideTag(t, aerial));
    this.setShadowSpan(aerial ? this.opts.aerialShadow ?? 140 : 42);
    this.sun.shadow.mapSize.set(aerial ? 4096 : 2048, aerial ? 4096 : 2048);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.scene.fog.density = aerial ? this.fogDensity * 0.45 : this.fogDensity;
    if (aerial) {
      if (document.pointerLockElement) document.exitPointerLock();
      this.orbit.target.copy(this.P.pos);
      const off = this.aerialOffset || new V3(...(this.opts.aerialOffset || [-34, 46, 38]));
      this.startBlend(this.P.pos.clone().add(off), this.P.pos.clone());
      this.camera.fov = 45;
    } else {
      if (prev === "aerial") {
        this.aerialOffset = new V3().subVectors(this.camera.position, this.orbit.target);
        const d = new V3().subVectors(this.orbit.target, this.camera.position);
        this.P.yaw = Math.atan2(-d.x, -d.z); this.P.pitch = -0.15;
      }
      this.camera.fov = m === "first" ? 72 : 62;
      if (m === "third" && this.P.pitch > -0.25) this.P.pitch = -0.32;
      this.startBlend(null, null);
    }
    this.camera.updateProjectionMatrix();
    this.orbit.enabled = false;
    if (instant) this.blend = null;
    this.player && (this.player.root.visible = m !== "first");
    this.hint();
  }
  startBlend(pos, look) { this.blend = { t: 0, p0: this.camera.position.clone(), q0: this.camera.quaternion.clone(), pos, look }; }
  poseFor(out) {
    const P = this.P, m = this.mode;
    if (m === "first") {
      const bob = Math.sin(P.bob) * 0.045 * Math.min(1, P.speed / 4);
      out.pos.set(P.pos.x, P.pos.y + P.eye - P.lift + bob, P.pos.z);
      out.quat.setFromEuler(new THREE.Euler(P.pitch, P.yaw, 0, "YXZ"));
    } else if (m === "third") {
      const tgt = new V3(P.pos.x, P.pos.y + 1.55 - P.lift, P.pos.z);
      const dir = new V3(Math.sin(P.yaw) * Math.cos(P.pitch), -Math.sin(P.pitch), Math.cos(P.yaw) * Math.cos(P.pitch));
      const dist = Math.min(this.rayDist(tgt, dir, this.tpDist), this.voxRay(tgt, dir, this.tpDist));
      out.pos.copy(tgt).addScaledVector(dir, Math.max(0.6, dist - 0.25));
      out.quat.setFromEuler(new THREE.Euler(P.pitch, P.yaw, 0, "YXZ"));
    }
    return out;
  }
  updateCamera(dt) {
    const cam = this.camera;
    if (this.cinematic) { this.cinematic.update(dt, cam); }
    else if (this.mode === "aerial") {
      if (this.blend) {
        const b = this.blend;
        if (!b.pos) { this.orbit.target.copy(this.P.pos); b.look = this.P.pos.clone(); b.pos = this.P.pos.clone().add(this.aerialOffset || new V3(...(this.opts.aerialOffset || [-34, 46, 38]))); }
        b.t = Math.min(1, b.t + dt / 0.9); const k = ease(b.t);
        cam.position.lerpVectors(b.p0, b.pos, k);
        const m = new THREE.Matrix4().lookAt(b.pos, b.look, cam.up); const q = new THREE.Quaternion().setFromRotationMatrix(m);
        cam.quaternion.slerpQuaternions(b.q0, q, k);
        if (b.t >= 1) { this.blend = null; this.orbit.enabled = !this.cardOpen; this.orbit.update(); }
      } else {
        const move = new V3().subVectors(this.P.pos, this.orbit.target);
        if (this.aerialFollow && move.lengthSq() > 1e-6) { this.orbit.target.add(move); cam.position.add(move); }
        this.orbit.enabled = !this.cardOpen;
        this.orbit.update();
      }
    } else {
      const pose = this.poseFor({ pos: new V3(), quat: new THREE.Quaternion() });
      if (this.blend) {
        const b = this.blend; b.t = Math.min(1, b.t + dt / 0.7); const k = ease(b.t);
        cam.position.lerpVectors(b.p0, pose.pos, k); cam.quaternion.slerpQuaternions(b.q0, pose.quat, k);
        if (b.t >= 1) this.blend = null;
      } else { cam.position.copy(pose.pos); cam.quaternion.copy(pose.quat); }
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      const s = Math.min(1, this.shake) * 0.25;
      cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s;
    }
    this.P.lift = damp(this.P.lift, 0, 10, dt);
    const cp = cam.position, P = this.P, tx = P.pos.x - cp.x, tz = P.pos.z - cp.z, tl = tx * tx + tz * tz || 1;
    for (const f of this.followers) {
      const p = f.root.position;
      let block = Math.hypot(p.x - cp.x, p.z - cp.z) < 0.9 && Math.abs(p.y + 1 - cp.y) < 1.4;
      if (this.mode === "third" && !this.cinematic) {
        const t = ((p.x - cp.x) * tx + (p.z - cp.z) * tz) / tl;
        if (t > -0.1 && t < 0.95) { const dx = cp.x + tx * t - p.x, dz = cp.z + tz * t - p.z; if (dx * dx + dz * dz < 0.55) block = true; }
      }
      f.root.visible = !f.hidden && (this.mode === "aerial" || !!this.cinematic || !block);
    }
  }

  // ---------------------------------------------------------------- per-frame
  controlPlayer(dt) {
    const P = this.P, K = this.keys;
    let f = (K.has("KeyW") || K.has("ArrowUp") ? 1 : 0) - (K.has("KeyS") || K.has("ArrowDown") ? 1 : 0) - this.joy.y;
    let s = (K.has("KeyD") || K.has("ArrowRight") ? 1 : 0) - (K.has("KeyA") || K.has("ArrowLeft") ? 1 : 0) + this.joy.x;
    if (P.frozen || this.cardOpen || this.cinematic || this.paused) { f = 0; s = 0; }
    const mag = Math.min(1, Math.hypot(f, s));
    let yaw = P.yaw;
    if (this.mode === "aerial") { const d = new V3().subVectors(this.orbit.target, this.camera.position); yaw = Math.atan2(-d.x, -d.z); }
    const run = K.has("ShiftLeft") || K.has("ShiftRight") || Math.hypot(this.joy.x, this.joy.y) > 0.92;
    const speed = (run ? this.opts.run ?? 7.2 : this.opts.walk ?? 4.2) * mag;
    let wx = 0, wz = 0;
    if (mag > 0.01) {
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const dx = fx * f + rx * s, dz = fz * f + rz * s, len = Math.hypot(dx, dz) || 1;
      wx = (dx / len) * speed; wz = (dz / len) * speed;
    }
    const k = P.onGround ? 14 : 3;
    P.vel.x = damp(P.vel.x, wx, k, dt); P.vel.z = damp(P.vel.z, wz, k, dt);
    P.speed = Math.hypot(P.vel.x, P.vel.z);
    if (P.speed > 0.3 && P.onGround) {
      const before = Math.sin(P.bob); P.bob += dt * P.speed * 2.1;
      if (before < 0 && Math.sin(P.bob) >= 0) this.sound.step();
    }
    if (this.player) {
      const fig = this.player;
      fig.root.position.set(P.pos.x, P.pos.y - P.lift, P.pos.z);
      if (P.speed > 0.4) {
        const want = Math.atan2(-P.vel.x, -P.vel.z);
        let dy = want - fig.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        fig.root.rotation.y += dy * Math.min(1, dt * 10);
      }
      fig.anim(dt, P.speed);
    }
  }
  updateLights(dt) {
    const focus = this.mode === "aerial" ? this.orbit.target : this.P.pos;
    const list = this.anchors.filter((a) => a.on);
    for (const a of list) { if (a.obj) a.obj.getWorldPosition(a.p); a.d = a.p.distanceToSquared(focus); }
    list.sort((a, b) => a.d - b.d);
    this.pool.forEach((l, i) => {
      const a = list[i];
      if (!a) { l.intensity = 0; return; }
      l.position.copy(a.p); l.color.copy(a.color); l.distance = a.distance;
      l.intensity = a.intensity * (a.fn ? a.fn(this.time) : 1) * (1 - this.alarm * 0.45);
    });
    const P = this.P;
    this.alarm = damp(this.alarm, this.alarmTarget, 2, dt);
    this.alarmLight.position.set(P.pos.x, P.pos.y + 3.2, P.pos.z);
    this.alarmLight.intensity = this.alarm * (30 + 28 * Math.sin(this.time * 5.5));
    const focusY = this.mode === "aerial" ? this.orbit.target.y : P.pos.y;
    this.sun.position.set(focus.x - 60, focusY + 140, focus.z + 40);
    this.sun.target.position.set(focus.x, focusY, focus.z);
  }
  updateZone() {
    const p = this.P.pos;
    const z = this.zones.find((z) => p.x >= z.b[0] && p.x <= z.b[3] && p.y >= z.b[1] && p.y <= z.b[4] && p.z >= z.b[2] && p.z <= z.b[5]);
    if (z && z !== this.zone) {
      const first = !z.seen; z.seen = true; this.zone = z;
      this.$zone.textContent = z.name;
      if (!this.cinematic) this.titleCard(z.kicker || this.opts.title, z.name);
      this.sound.setHum(z.hum ?? 0.5);
      z.onEnter && z.onEnter(first);
      if (this.$journal.classList.contains("open")) this.renderJournal();
    }
  }
  updateInteract() {
    const p = this.P.pos; let best = null, bd = 1e9;
    for (const it of this.interactables) {
      const ip = it.getPos ? it.getPos() : it.pos;
      if (it.m) {
        it.m.visible = it.hidden ? false : (it.done ? false : true) && !(this.mode === "aerial");
        it.m.position.set(ip.x, ip.y + (it.my ?? 2.35) + Math.sin(this.time * 2 + ip.x) * 0.08, ip.z);
        it.m.rotation.y = this.time * 1.5;
      }
      if (it.hidden || this.cinematic) continue;
      const dy = Math.abs(ip.y - p.y); if (dy > 2.2) continue;
      const d = Math.hypot(ip.x - p.x, ip.z - p.z);
      if (d < it.r && d < bd) { const pr = it.prompt ? it.prompt() : it.label; if (pr) { best = it; bd = d; best._p = pr; } }
    }
    this.near = best;
    if (best && !this.cardOpen) { this.$prompt.innerHTML = `<kbd>${this.touch ? "Tap" : "E"}</kbd> ${esc(best._p)}`; this.$prompt.classList.add("show"); }
    else this.$prompt.classList.remove("show");
  }
  updateLabels() {
    if (this.mode !== "aerial" || this.cinematic) { this.$labels.style.display = "none"; return; }
    this.$labels.style.display = "";
    const w = innerWidth, h = innerHeight, v = new V3();
    for (const el of this.$labels.children) {
      const o = el._o; const ip = o.getPos ? o.getPos() : o.pos;
      v.set(ip.x, ip.y + (o.ly ?? 1.8), ip.z).project(this.camera);
      const show = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && !o.hidden && !(o.done && !o.zone) && (o.zone || !this.opts.labelRange || this.camera.position.distanceTo(ip) < this.opts.labelRange);
      el.style.display = show ? "" : "none";
      if (show) el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%,-100%)`;
    }
    const pv = this.P.pos.clone(); pv.y += 2.6; pv.project(this.camera);
    this.$you.style.transform = `translate(${((pv.x + 1) / 2) * w}px, ${((1 - pv.y) / 2) * h}px) translate(-50%,-100%)`;
  }
  loop() {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.time += dt;
    if (!this.paused) {
      this.controlPlayer(dt);
      this.physics(dt);
      this.updateFollowers(dt);
      this.updateZone();
      this.updateInteract();
    }
    for (const a of this.actors) a.anim && a.anim(dt, a.speed || 0);
    for (const u of this.updaters) u(dt, this.time);
    if (this.vox) this.vox.update(dt);
    this.updateLights(dt);
    this.updateCamera(dt);
    this.updateLabels();
    if (this.quality === "high") this.composer.render(dt); else this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(() => this.loop());
  }
  start() {
    this.B.finish();
    this.last = performance.now();
    const card = document.querySelector(".ow-intro-card");
    let bar = null;
    if (card && this.vox) { bar = document.createElement("div"); bar.className = "ow-loadbar"; bar.innerHTML = "<i></i><span>Building the voxel world…</span>"; card.appendChild(bar); document.body.classList.add("ow-loading"); }
    const progress = (p) => { if (bar) bar.firstChild.style.width = Math.round(p * 100) + "%"; this.opts.onProgress && this.opts.onProgress(p); };
    const ready = () => { document.body.classList.remove("ow-loading"); if (bar) bar.remove(); this.opts.onReady && this.opts.onReady(); };
    if (this.vox) this.vox.build(progress).then(ready);
    else setTimeout(ready, 0);
    this.buildLabels();
    this.setMode(this.touch ? "third" : "first", true);
    this.loop();
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloom.setSize(w / 2, h / 2);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  setQuality(q) { localStorage.setItem("ow-quality", q); location.reload(); }

  // ---------------------------------------------------------------- input
  input() {
    const C = this.canvas;
    addEventListener("keydown", (e) => {
      if (e.target.closest && e.target.closest("input,textarea")) return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      this.sound.init();
      if (e.repeat) return;
      if (e.code === "Escape" && this.cardOpen) return this.closeCard();
      if (e.code === "Escape" && this.$journal.classList.contains("open")) return this.toggleJournal(false);
      if (this.cardOpen) { if (e.code === "KeyR") this.$card.querySelector("[data-roll]")?.click(); return; }
      if (this.paused) return;
      if (e.code === "KeyE" || e.code === "Enter") this.use();
      if (e.code === "Space" && this.P.onGround && !this.P.frozen && !this.cinematic && this.P.rideY === null) { this.P.vel.y = 6.2; this.P.onGround = false; }
      if (e.code === "Digit1") this.setMode("first");
      if (e.code === "Digit2") this.setMode("third");
      if (e.code === "Digit3") this.setMode("aerial");
      if (e.code === "KeyV") this.setMode(MODES[(MODES.indexOf(this.mode) + 1) % 3]);
      if (e.code === "KeyJ" || e.code === "Tab") this.toggleJournal();
      if (e.code === "KeyF") this.aerialFollow = !this.aerialFollow, this.toast(this.aerialFollow ? "Aerial camera follows the party" : "Aerial camera stays put");
    });
    addEventListener("keyup", (e) => this.keys.delete(e.code));
    addEventListener("blur", () => this.keys.clear());
    this.aerialFollow = true;

    const look = (dx, dy, k) => {
      const P = this.P; P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.45, 1.35);
    };
    C.addEventListener("click", () => {
      this.sound.init();
      if (this.mode === "aerial" || this.cardOpen || this.touch || this.paused || this.noLock) return;
      try { const r = C.requestPointerLock({ unadjustedMovement: false }); if (r && r.catch) r.catch(() => (this.noLock = true)); } catch { this.noLock = true; }
    });
    document.addEventListener("pointerlockerror", () => (this.noLock = true));
    document.addEventListener("pointerlockchange", () => { this.locked = document.pointerLockElement === C; document.body.classList.toggle("locked", this.locked); this.hint(); });
    document.addEventListener("mousemove", (e) => { if (this.locked && this.mode !== "aerial") look(e.movementX, e.movementY, 0.0022); });
    let drag = null;
    C.addEventListener("pointerdown", (e) => {
      if (this.mode === "aerial" || this.locked) return;
      if (e.pointerType === "mouse" && !this.noLock && !this.touch) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; C.setPointerCapture(e.pointerId);
    });
    C.addEventListener("pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; look(e.clientX - drag.x, e.clientY - drag.y, e.pointerType === "touch" ? 0.0055 : 0.004); drag.x = e.clientX; drag.y = e.clientY; });
    const end = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
    C.addEventListener("pointerup", end); C.addEventListener("pointercancel", end);
    C.addEventListener("wheel", (e) => { if (this.mode === "third") { this.tpDist = clamp(this.tpDist + Math.sign(e.deltaY) * 0.5, 1.8, 9); e.preventDefault(); } }, { passive: false });

    // touch joystick
    const J = this.$joy, knob = J.firstElementChild; let jid = null, jx = 0, jy = 0;
    J.addEventListener("pointerdown", (e) => { jid = e.pointerId; J.setPointerCapture(jid); const r = J.getBoundingClientRect(); jx = r.left + r.width / 2; jy = r.top + r.height / 2; this.sound.init(); move(e); });
    const move = (e) => { if (e.pointerId !== jid) return; let dx = (e.clientX - jx) / 50, dy = (e.clientY - jy) / 50; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } this.joy.x = dx; this.joy.y = dy; knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; };
    J.addEventListener("pointermove", move);
    const jend = (e) => { if (e.pointerId !== jid) return; jid = null; this.joy.x = this.joy.y = 0; knob.style.transform = ""; };
    J.addEventListener("pointerup", jend); J.addEventListener("pointercancel", jend);
  }
  use() { if (this.near && !this.cardOpen && !this.cinematic) { this.sound.blip(660); this.near.use(); } }

  // ---------------------------------------------------------------- UI
  ui() {
    const o = this.opts;
    const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
    this.$hud = el(`<div class="ow-hud">
      <div class="ow-tl"><div class="ow-world">${esc(o.title)}</div><div class="ow-zone">—</div></div>
      <div class="ow-tr">
        <div class="ow-views" role="group" aria-label="Camera">
          <button data-m="first" title="First person (1)"><svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>First</span></button>
          <button data-m="third" title="Third person (2)"><svg viewBox="0 0 24 24"><circle cx="12" cy="6" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3"/></svg><span>Third</span></button>
          <button data-m="aerial" title="Aerial (3)"><svg viewBox="0 0 24 24"><path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3z"/><path d="M9 4v13M15 7v13"/></svg><span>Aerial</span></button>
        </div>
        <button class="ow-ic" data-a="journal" title="Journal (J)"><svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg></button>
        <button class="ow-ic" data-a="sound" title="Sound"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="w" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg></button>
        <button class="ow-ic" data-a="full" title="Fullscreen"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
      </div>
      <div class="ow-cross"></div>
      <div class="ow-prompt"></div>
      <div class="ow-hint"></div>
      <div class="ow-timer"></div>
      <div class="ow-title"><small></small><b></b></div>
      <div class="ow-toast"></div>
      <div class="ow-joy"><i></i></div>
      <button class="ow-jump">Jump</button>
    </div>`);
    document.body.appendChild(this.$hud);
    this.$labels = el(`<div class="ow-labels"></div>`); document.body.appendChild(this.$labels);
    this.$you = el(`<div class="ow-you">Party</div>`); this.$labels.appendChild(this.$you); this.$you._o = { pos: this.P.pos, hidden: true };
    this.$journal = el(`<aside class="ow-journal" aria-label="Journal"></aside>`); document.body.appendChild(this.$journal);
    this.$card = el(`<div class="ow-cardwrap"><article class="ow-card"></article></div>`); document.body.appendChild(this.$card);
    this.$flash = el(`<div class="ow-flash"></div>`); document.body.appendChild(this.$flash);
    this.$vig = el(`<div class="ow-vignette"></div>`); document.body.appendChild(this.$vig);
    const $ = (s) => this.$hud.querySelector(s);
    this.$zone = $(".ow-zone"); this.$prompt = $(".ow-prompt"); this.$hint = $(".ow-hint"); this.$timer = $(".ow-timer");
    this.$title = $(".ow-title"); this.$toast = $(".ow-toast"); this.$joy = $(".ow-joy");
    this.$views = [...this.$hud.querySelectorAll(".ow-views button")];
    this.$views.forEach((b) => b.addEventListener("click", () => { this.sound.init(); this.setMode(b.dataset.m); }));
    this.$prompt.addEventListener("click", () => this.use());
    $(".ow-jump").addEventListener("pointerdown", (e) => { e.preventDefault(); if (this.P.onGround && this.P.rideY === null) { this.P.vel.y = 6.2; this.P.onGround = false; } });
    $('[data-a="journal"]').addEventListener("click", () => this.toggleJournal());
    const sb = $('[data-a="sound"]');
    sb.classList.toggle("off", !this.sound.on);
    sb.addEventListener("click", () => { this.sound.init(); this.sound.toggle(); sb.classList.toggle("off", !this.sound.on); });
    $('[data-a="full"]').addEventListener("click", () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); });
    this.$card.addEventListener("click", (e) => { if (e.target === this.$card) this.closeCard(); });
    document.body.classList.toggle("touch", this.touch);
    document.body.classList.toggle("embed", this.embed);
  }
  hint() {
    if (this.touch) { this.$hint.textContent = this.mode === "aerial" ? "Drag to orbit · pinch to zoom · stick moves the party" : "Stick to move · drag to look"; return; }
    const m = this.mode;
    this.$hint.textContent = m === "aerial" ? "Drag to orbit · right-drag to pan · scroll to zoom · WASD moves the party · F toggles follow"
      : this.locked ? "WASD move · Shift run · Space jump · E interact · V camera · J journal · Esc frees the mouse"
      : this.noLock ? "Drag to look · WASD move · E interact · V camera · J journal" : "Click to look around · WASD move · E interact · V camera · J journal";
  }
  toast(t, ms = 2600) { this.$toast.textContent = t; this.$toast.classList.add("show"); clearTimeout(this._tt); this._tt = setTimeout(() => this.$toast.classList.remove("show"), ms); }
  titleCard(kicker, name) {
    this.$title.querySelector("small").textContent = kicker; this.$title.querySelector("b").textContent = name;
    this.$title.classList.remove("show"); void this.$title.offsetWidth; this.$title.classList.add("show");
  }
  flash(color = "#fff", ms = 900) { const f = this.$flash; f.style.background = color; f.style.transition = "none"; f.style.opacity = 1; void f.offsetWidth; f.style.transition = `opacity ${ms}ms ease-out`; f.style.opacity = 0; }
  fade(fn, ms = 450) {
    const f = this.$flash; f.style.background = "#000"; f.style.transition = `opacity ${ms}ms`; f.style.opacity = 1;
    setTimeout(() => { fn(); f.style.opacity = 0; }, ms + 60);
  }
  setTimer(text) { this.$timer.textContent = text || ""; this.$timer.classList.toggle("show", !!text); }

  // Cards: the D&D side of the world. Read-aloud text, DM notes, stat blocks, dice.
  card(c) {
    this.cardOpen = true;
    if (document.pointerLockElement) document.exitPointerLock();
    const stats = c.stats ? `<div class="ow-stats">${Object.entries(c.stats).map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join("")}</div>` : "";
    const abil = c.abilities && c.abilities.length ? `<h4>Abilities</h4><ul class="ow-abil">${c.abilities.map((a) => { const i = a.indexOf(":"); return `<li>${i > 0 && i < 70 ? `<b>${esc(a.slice(0, i))}</b>${esc(a.slice(i))}` : esc(a)}</li>`; }).join("")}</ul>` : "";
    const acts = (c.actions || []).map((a, i) => a.roll
      ? `<div class="ow-roll"><span class="ow-mod"><button data-mod="-1" aria-label="Lower modifier">−</button><output>${a.roll.mod >= 0 ? "+" : ""}${a.roll.mod}</output><button data-mod="1" aria-label="Raise modifier">+</button></span><button class="pri" data-roll="${i}">🎲 ${esc(a.label)}</button><span class="ow-die"></span></div>`
      : `<button class="${a.primary ? "pri" : ""}" data-act="${i}">${esc(a.label)}</button>`).join("");
    this.$card.firstElementChild.innerHTML = `
      <button class="ow-x" aria-label="Close">×</button>
      ${c.kicker ? `<div class="ow-kick">${esc(c.kicker)}</div>` : ""}
      <h2>${esc(c.title)}</h2>${c.sub ? `<div class="ow-sub">${esc(c.sub)}</div>` : ""}
      ${c.read ? `<blockquote class="ow-read">${c.read.split("\n\n").map((p) => `<p>${esc(p)}</p>`).join("")}</blockquote>` : ""}
      ${(c.body || []).map((p) => `<p>${p}</p>`).join("")}
      ${stats}${abil}
      ${c.dm ? `<div class="ow-dm"><b>DM</b> ${c.dm}</div>` : ""}
      ${acts ? `<div class="ow-acts">${acts}</div>` : ""}`;
    const root = this.$card.firstElementChild;
    root.querySelector(".ow-x").onclick = () => this.closeCard();
    (c.actions || []).forEach((a, i) => {
      if (a.roll) {
        const wrap = root.querySelector(`[data-roll="${i}"]`).parentElement, out = wrap.querySelector("output");
        let mod = a.roll.mod;
        wrap.querySelectorAll("[data-mod]").forEach((b) => (b.onclick = () => { mod = clamp(mod + +b.dataset.mod, -5, 15); out.textContent = (mod >= 0 ? "+" : "") + mod; }));
        wrap.querySelector("[data-roll]").onclick = () => this.roll(wrap.querySelector(".ow-die"), mod, a.roll.dc, (ok, total, nat) => a.onResult && a.onResult(ok, total, nat));
      } else root.querySelector(`[data-act="${i}"]`).onclick = () => { if (a.close !== false) this.closeCard(); a.fn && a.fn(); };
    });
    this.$card.classList.add("open");
    this.orbit.enabled = false;
  }
  closeCard() { this.$card.classList.remove("open"); this.cardOpen = false; this.sound.blip(440); }
  roll(el, mod, dc, cb) {
    if (el._busy) return; el._busy = true;
    const nat = 1 + Math.floor(Math.random() * 20), total = nat + mod;
    let n = 0; this.sound.dice();
    const spin = setInterval(() => {
      el.innerHTML = `<b class="spin">${1 + Math.floor(Math.random() * 20)}</b>`;
      if (++n > 12) {
        clearInterval(spin); el._busy = false;
        const ok = dc == null ? null : total >= dc;
        const crit = nat === 20 ? " · natural 20!" : nat === 1 ? " · natural 1" : "";
        el.innerHTML = `<b class="${ok === null ? "" : ok ? "ok" : "no"}">${total}</b><small>d20 ${nat} ${mod >= 0 ? "+" : "−"} ${Math.abs(mod)}${dc != null ? ` vs DC ${dc}` : ""}${crit}</small>${ok === null ? "" : `<em class="${ok ? "ok" : "no"}">${ok ? "Success" : "Fail"}</em>`}`;
        this.sound.blip(ok === false ? 220 : 880, 0.12);
        cb(ok, total, nat);
      }
    }, 55);
  }

  // Journal: zones, party, encounters and fast travel.
  toggleJournal(force) {
    const open = force ?? !this.$journal.classList.contains("open");
    this.$journal.classList.toggle("open", open);
    if (open) { if (document.pointerLockElement) document.exitPointerLock(); this.renderJournal(); }
  }
  renderJournal() {
    const o = this.opts, z = this.zone;
    const tab = this.jTab || "here";
    const tabs = [["here", "Here"], ["map", "Places"], ["party", "Party"], ["dm", "DM"]];
    let body = "";
    if (tab === "here" && z) {
      body = `<div class="ow-kick">${esc(z.kicker || o.title)}</div><h3>${esc(z.name)}</h3>
        <blockquote class="ow-read">${z.read.split("\n\n").map((p) => `<p>${esc(p)}</p>`).join("")}</blockquote>
        ${z.dm ? `<div class="ow-dm"><b>DM</b> ${z.dm}</div>` : ""}
        ${this.interactables.filter((it) => it.zone === z.id && !it.hidden).length ? `<h4>Here</h4><ul class="ow-list">${this.interactables.filter((it) => it.zone === z.id && !it.hidden).map((it) => `<li><button data-it="${this.interactables.indexOf(it)}"><i class="k-${it.kind}"></i>${esc(it.label)}${it.done ? " <small>done</small>" : ""}</button></li>`).join("")}</ul>` : ""}`;
    } else if (tab === "map") {
      body = `<p class="ow-muted">Jump the party anywhere. Handy when your players split up or you want to skip ahead.</p><ul class="ow-list">${this.zones.filter((z) => !z.hiddenInList).map((zz, i) => `<li><button data-z="${this.zones.indexOf(zz)}"><i class="k-zone"></i>${esc(zz.name)}${zz === z ? " <small>you are here</small>" : ""}</button></li>`).join("")}</ul>`;
    } else if (tab === "party") {
      body = `<ul class="ow-list">${(o.party || []).map((c, i) => `<li><button data-pc="${i}"><i class="k-npc"></i>${esc(c.name)} <small>${esc(c.sub)}</small></button></li>`).join("")}</ul>`;
    } else if (tab === "dm") {
      body = (o.dmPanel ? o.dmPanel() : "") + `<h4>Graphics</h4><div class="ow-row"><button data-q="high" class="${this.quality === "high" ? "on" : ""}">High (bloom, shadows)</button><button data-q="low" class="${this.quality === "low" ? "on" : ""}">Fast</button></div>`;
    }
    this.$journal.innerHTML = `<header><b>Journal</b><button class="ow-x" aria-label="Close">×</button></header>
      <nav>${tabs.map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("")}</nav><div class="ow-jbody">${body}</div>`;
    const J = this.$journal;
    J.querySelector(".ow-x").onclick = () => this.toggleJournal(false);
    J.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { this.jTab = b.dataset.tab; this.renderJournal(); }));
    J.querySelectorAll("[data-it]").forEach((b) => (b.onclick = () => { this.toggleJournal(false); this.interactables[+b.dataset.it].use(); }));
    J.querySelectorAll("[data-z]").forEach((b) => (b.onclick = () => { this.toggleJournal(false); this.travel(this.zones[+b.dataset.z]); }));
    J.querySelectorAll("[data-pc]").forEach((b) => (b.onclick = () => { const c = o.party[+b.dataset.pc]; this.card({ kicker: "Party", ...c }); }));
    J.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => this.setQuality(b.dataset.q)));
    J.querySelectorAll("[data-dm]").forEach((b) => (b.onclick = () => { this.toggleJournal(false); o.dmAction && o.dmAction(b.dataset.dm); }));
  }
  travel(z) {
    if (this.P.rideY !== null || this.cinematic) return this.toast("Not while the party is moving.");
    this.fade(() => { this.place(...z.spawn); z.onTravel && z.onTravel(); });
  }
  buildLabels() {
    for (const z of this.zones) {
      if (z.hiddenInList) continue;
      const e = document.createElement("button"); e.className = "ow-lab zone"; e.textContent = z.name;
      e._o = { pos: new V3(...z.label), zone: true, ly: 0 };
      e.onclick = () => this.travel(z);
      this.$labels.appendChild(e);
    }
    for (const it of this.interactables) {
      if (it.noLabel) continue;
      const e = document.createElement("button"); e.className = "ow-lab k-" + it.kind; e.textContent = it.label;
      e._o = it; e.onclick = () => it.use();
      this.$labels.appendChild(e);
    }
    this.$you._o.hidden = false;
  }
}
