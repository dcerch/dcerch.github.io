// Shared materials, textures and helpers for Oneshot Worlds: rooms, walls, railings, signs, doors, lamps and particles.
import { THREE } from "./engine.js";
import { PAINT, canvas, tex, windows, label, softDot, rng } from "./tex.js";
import { voxEmitter } from "./voxel.js";

export function makeKit(W) {
  const B = W.B;
  const tx = (p, n) => tex(canvas(n, n, PAINT[p]));
  const M = {
    concrete: W.mat({ map: tx("concrete", 64), s: 4 }),
    stone: W.mat({ map: tx("stone", 128), s: 5 }),
    metal: W.mat({ map: tx("metal", 64), s: 3, metal: 0.35, rough: 0.7 }),
    dark: W.mat({ map: tx("dark", 64), s: 2.5, metal: 0.4, rough: 0.6 }),
    grate: W.mat({ map: tx("grate", 32), s: 1.2, metal: 0.5, rough: 0.6 }),
    brick: W.mat({ map: tx("brick", 64), s: 2.4 }),
    hazard: W.mat({ map: tx("hazard", 32), s: 1 }),
    wood: W.mat({ map: tx("wood", 64), s: 2 }),
    tiles: W.mat({ map: tx("tiles", 64), s: 3 }),
    shell: W.mat({ map: tx("shell", 128), s: 9, metal: 0.45, rough: 0.6 }),
    steel: W.mat({ color: 0x6c767c, metal: 0.6, rough: 0.45 }),
    pipe: W.mat({ color: 0x55665c, metal: 0.55, rough: 0.5 }),
    rust: W.mat({ color: 0x6b4a34, metal: 0.4, rough: 0.75 }),
    rail: W.mat({ color: 0x9aa0a4, metal: 0.85, rough: 0.3 }),
    trim: W.mat({ color: 0x3d4a45, metal: 0.3, rough: 0.6 }),
    tarp: W.mat({ color: 0x2a5a8a, rough: 0.95, side: THREE.DoubleSide }),
    locker: W.mat({ color: 0x4a5a6a, metal: 0.45, rough: 0.5 }),
    black: W.mat({ color: 0x07090a, rough: 1 }),
    gravel: W.mat({ color: 0x2d2a26, rough: 1 }),
    red: W.mat({ color: 0x300000, emissive: 0xff2a2a, ei: 1.6, noShadow: true }),
    amber: W.mat({ color: 0x332200, emissive: 0xffbe5c, ei: 1.4, noShadow: true }),
    white: W.mat({ color: 0x333333, emissive: 0xe4f2ff, ei: 1.15, noShadow: true }),
    purple: W.mat({ color: 0x200830, emissive: 0xb060ff, ei: 2.2, noShadow: true }),
    screen: W.mat({ color: 0x041a10, emissive: 0x38e090, ei: 1.5, noShadow: true }),
    ichor: W.mat({ color: 0x0a2a1e, emissive: 0x40ffb0, ei: 1.5, noShadow: true }),
    seam: W.mat({ color: 0x0a2a1e, emissive: 0x3ce0a0, ei: 1.1, noShadow: true }),
    vend: W.mat({ color: 0x223030, emissive: 0xd8f0ff, ei: 0.7, noShadow: true }),
    trainBody: W.mat({ color: 0x8c8574, metal: 0.45, rough: 0.5 }),
    trainStripe: W.mat({ color: 0x1f6f5a, metal: 0.3, rough: 0.5 }),
  };
  const city = windows(4, 0.45);
  M.tower = W.mat({ map: city.map, emissive: 0xffffff, emissiveMap: city.emissive, ei: 1.25, s: 8 }); M.tower.userData.vs = 2;
  const under = windows(9, 0.32);
  M.under = W.mat({ map: under.map, emissive: 0xffd8a8, emissiveMap: under.emissive, ei: 4.5, s: 6, noShadow: true });

  // ------------------------------------------------------------ helpers
  const K = { M, B, W, THREE, rng, label, softDot, canvas, tex };

  K.floor = (x0, y0, z0, x1, y1, z1, mat, hole, o = {}) => {
    if (!hole) return B.box(x0, y0, z0, x1, y1, z1, mat, o);
    const [hx0, hz0, hx1, hz1] = hole;
    B.box(x0, y0, z0, x1, y1, hz0, mat, o); B.box(x0, y0, hz1, x1, y1, z1, mat, o);
    B.box(x0, y0, hz0, hx0, y1, hz1, mat, o); B.box(hx1, y0, hz0, x1, y1, hz1, mat, o);
  };
  // A wall that runs along `axis` between from..to, with openings [[a, b, height], ...].
  K.wallRun = (axis, f0, f1, from, to, y0, y1, mat, openings = [], o = {}) => {
    const seg = (u0, u1, v0, v1) => {
      if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) return;
      if (axis === "x") B.box(u0, v0, f0, u1, v1, f1, mat, o); else B.box(f0, v0, u0, f1, v1, u1, mat, o);
    };
    let cur = from;
    for (const [a, b, h] of [...openings].sort((p, q) => p[0] - q[0])) { seg(cur, a, y0, y1); seg(a, b, y0 + h, y1); cur = b; }
    seg(cur, to, y0, y1);
  };
  // An enclosed room: floor, four walls with openings, and a ceiling tagged "roof" so the aerial view can lift it off.
  K.room = (x0, y0, z0, x1, y1, z1, o = {}) => {
    const t = o.t ?? 0.4, op = o.open || {}, wall = o.wall || M.metal;
    if (!o.noFloor) K.floor(x0, y0 - 0.4, z0, x1, y0, z1, o.floor || M.dark, o.hole);
    if (!o.noCeil) K.floor(x0, y1, z0, x1, y1 + 0.4, z1, o.ceil || M.dark, o.ceilHole, { tag: "roof" });
    K.wallRun("x", z0, z0 + t, x0, x1, y0, y1, wall, op.n);
    K.wallRun("x", z1 - t, z1, x0, x1, y0, y1, wall, op.s);
    K.wallRun("z", x0, x0 + t, z0 + t, z1 - t, y0, y1, wall, op.w);
    K.wallRun("z", x1 - t, x1, z0 + t, z1 - t, y0, y1, wall, op.e);
  };
  K.lamp = (x, y, z, color = 0xffd9a0, intensity = 30, dist = 14, mat = M.amber, fn) => {
    intensity *= 1.6; dist *= 1.25;
    B.box(x - 0.3, y - 0.08, z - 0.3, x + 0.3, y + 0.04, z + 0.3, mat, { solid: false });
    return W.light(x, y - 0.4, z, color, intensity, dist, fn);
  };
  K.rail = (axis, f, from, to, y, o = {}) => { // visual railing + invisible collider
    const h = o.h ?? 1.1, mat = o.mat || M.steel;
    if (axis === "x") {
      B.box(from, y + h - 0.08, f - 0.05, to, y + h, f + 0.05, mat, { solid: false, vs: 0.25 });
      B.box(from, y + h * 0.5 - 0.04, f - 0.03, to, y + h * 0.5 + 0.02, f + 0.03, mat, { solid: false, vs: 0.25 });
      for (let x = from; x <= to + 1e-3; x += 2) B.box(x - 0.04, y, f - 0.04, x + 0.04, y + h, f + 0.04, mat, { solid: false });
      W.addCollider(from, y, f - 0.08, to, y + 1.3, f + 0.08);
    } else {
      B.box(f - 0.05, y + h - 0.08, from, f + 0.05, y + h, to, mat, { solid: false, vs: 0.25 });
      B.box(f - 0.03, y + h * 0.5 - 0.04, from, f + 0.03, y + h * 0.5 + 0.02, to, mat, { solid: false, vs: 0.25 });
      for (let z = from; z <= to + 1e-3; z += 2) B.box(f - 0.04, y, z - 0.04, f + 0.04, y + h, z + 0.04, mat, { solid: false });
      W.addCollider(f - 0.08, y, from, f + 0.08, y + 1.3, to);
    }
  };
  // A flat sign or poster. face: direction it looks toward ('+x','-x','+z','-z').
  K.sign = (texture, x, y, z, w, h, face = "+z", glow = 0.55) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: texture, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: glow, roughness: 0.7 }));
    m.position.set(x, y, z);
    m.rotation.y = { "+z": 0, "-z": Math.PI, "+x": Math.PI / 2, "-x": -Math.PI / 2 }[face];
    W.scene.add(m);
    return m;
  };
  // Sliding door with its own collider. dir: [dx,dy,dz] slide direction (unit), dist in meters.
  K.door = (x0, y0, z0, x1, y1, z1, mat, dir = [0, 1, 0], o = {}) => {
    const c = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    let m;
    if (W.vox) m = W.vox.compose([{ box: [x0, y0, z0, x1, y1, z1], mat }], { vs: o.vs ?? 0.25, center: c });
    else { m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.castShadow = m.receiveShadow = true; m.position.copy(c); }
    W.scene.add(m);
    const col = W.addCollider(x0, y0, z0, x1, y1, z1);
    const dist = o.dist ?? (Math.abs(dir[0]) * (x1 - x0) + Math.abs(dir[1]) * (y1 - y0) + Math.abs(dir[2]) * (z1 - z0)) * 0.96;
    const d = { m, col, open: 0, target: 0, auto: !!o.auto, locked: !!o.locked, c };
    W.every((dt) => {
      if (d.auto && !d.locked) {
        const p = W.P.pos, near = Math.hypot(p.x - c.x, p.z - c.z) < 3.6 && Math.abs(p.y - y0) < 3;
        const fNear = W.followers.some((f) => f.root.position.distanceTo(c) < 3.2);
        d.target = near || fNear ? 1 : 0;
      }
      const before = d.open;
      d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * (o.speed ?? 1.4));
      if ((before === 0 && d.open > 0) || (before === 1 && d.open < 1)) W.sound.clank();
      m.position.set(c.x + dir[0] * dist * d.open, c.y + dir[1] * dist * d.open, c.z + dir[2] * dist * d.open);
      col.on = d.open < 0.55;
    });
    return d;
  };

  // ------------------------------------------------------------ particles
  const dot = softDot(64);
  K.emitter = (o) => {
    if (W.vox && !o.soft) return voxEmitter(W, o);
    const n = o.count || 60, pos = new Float32Array(n * 3), age = new Float32Array(n), vel = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aAge", new THREE.BufferAttribute(age, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: dot }, uColor: { value: new THREE.Color(o.color ?? 0xffffff) }, uOpacity: { value: o.opacity ?? 0.5 }, uSize: { value: o.size ?? 2 }, uScale: { value: innerHeight * 0.5 }, uGrow: { value: o.grow ?? 1.5 } },
      vertexShader: `attribute float aAge; uniform float uSize; uniform float uScale; uniform float uGrow; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
          vA = smoothstep(0.0,0.12,aAge) * (1.0 - smoothstep(0.55,1.0,aAge));
          gl_PointSize = uSize * (0.6 + aAge * uGrow) * uScale / -mv.z; }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uColor; uniform float uOpacity; varying float vA;
        void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(uColor, t.a * vA * uOpacity); }`,
      transparent: true, depthWrite: false, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; W.scene.add(pts);
    const E = { pts, mat, on: !o.off, o };
    const spawn = (i, a) => {
      const s = E.o, b = s.box || [0, 0, 0];
      pos[i * 3] = s.at[0] + (Math.random() - 0.5) * b[0]; pos[i * 3 + 1] = s.at[1] + (Math.random() - 0.5) * b[1]; pos[i * 3 + 2] = s.at[2] + (Math.random() - 0.5) * b[2];
      const v = s.vel || [0, 2, 0], sp = s.spread ?? 0.4;
      vel[i * 3] = v[0] + (Math.random() - 0.5) * sp; vel[i * 3 + 1] = v[1] * (0.7 + Math.random() * 0.6); vel[i * 3 + 2] = v[2] + (Math.random() - 0.5) * sp;
      age[i] = a;
    };
    for (let i = 0; i < n; i++) spawn(i, o.off ? 1 : Math.random());
    W.every((dt) => {
      const life = E.o.life || 3, grav = E.o.gravity || 0;
      mat.uniforms.uScale.value = innerHeight * 0.5;
      for (let i = 0; i < n; i++) {
        age[i] += dt / life;
        if (age[i] >= 1) { if (E.on) spawn(i, 0); else { age[i] = 1; continue; } }
        vel[i * 3 + 1] -= grav * dt;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      }
      g.attributes.position.needsUpdate = true; g.attributes.aAge.needsUpdate = true;
    });
    return E;
  };
  return K;
}
