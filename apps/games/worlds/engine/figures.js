// Voxel characters and machines for Oneshot Worlds. Everything is built from boxes, cylinders and cones.
import * as THREE from "three";

const cache = new Map();
export function flat(color, emissive = 0x000000, ei = 1, rough = 0.78, metal = 0.12) {
  const k = [color, emissive, ei, rough, metal].join("|");
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, roughness: rough, metalness: metal, flatShading: true }));
  return cache.get(k);
}

const BOX = new THREE.BoxGeometry(1, 1, 1);
function bx(parent, w, h, d, color, x, y, z, mat) {
  const m = new THREE.Mesh(BOX, mat || flat(color));
  m.scale.set(w, h, d); m.position.set(x, y, z);
  m.castShadow = true; parent.add(m);
  return m;
}
function grp(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

// ---------------------------------------------------------------- humanoids
// spec: {skin, hair, style, top, pants, boots, accent, build:'slim'|'big'|'round', prop, helmet, visor, coat}
export function humanoid(spec) {
  const S = Object.assign({ skin: 0xd9a47c, hair: 0x2b2018, style: "crop", top: 0x445566, pants: 0x2a2f36, boots: 0x1b1b1b, accent: 0x888888, build: "slim" }, spec);
  const wide = S.build === "big" ? 1.28 : S.build === "round" ? 1.2 : 1;
  const deep = S.build === "round" ? 1.35 : S.build === "big" ? 1.15 : 1;
  const root = new THREE.Group();
  const body = grp(root);
  const hip = 0.9;
  const legs = [-1, 1].map((s) => {
    const L = grp(body, s * 0.12 * wide, hip, 0);
    bx(L, 0.2 * wide, 0.62, 0.22, S.pants, 0, -0.31, 0);
    bx(L, 0.22 * wide, 0.3, 0.27, S.boots, 0, -0.76, 0.02);
    return L;
  });
  const torso = grp(body, 0, hip, 0);
  bx(torso, 0.5 * wide, 0.62, 0.3 * deep, S.top, 0, 0.31, 0);
  if (S.coat) { bx(torso, 0.52 * wide, 0.5, 0.32 * deep, S.coat, 0, -0.02, 0); }
  bx(torso, 0.52 * wide, 0.08, 0.32 * deep, S.accent, 0, 0.02, 0); // belt
  if (S.robe) bx(torso, 0.56 * wide, 0.62, 0.36 * deep, S.robe, 0, -0.3, 0);
  if (S.pauldrons) for (const s of [-1, 1]) bx(torso, 0.2, 0.12, 0.34, S.pauldrons, s * (0.25 * wide + 0.08), 0.62, 0);
  const head = grp(torso, 0, 0.62, 0);
  bx(head, 0.14, 0.08, 0.14, S.skin, 0, 0.04, 0);
  bx(head, 0.3, 0.32, 0.3, S.skin, 0, 0.24, 0);
  bx(head, 0.05, 0.04, 0.02, 0x111111, -0.07, 0.27, -0.155);
  bx(head, 0.05, 0.04, 0.02, 0x111111, 0.07, 0.27, -0.155);
  hair(head, S);
  const arms = [-1, 1].map((s) => {
    const A = grp(torso, s * (0.25 * wide + 0.09), 0.56, 0);
    bx(A, 0.16, 0.58, 0.18, S.coat || S.top, 0, -0.27, 0);
    bx(A, 0.13, 0.13, 0.14, S.gloves || S.skin, 0, -0.62, 0);
    return A;
  });
  prop(S, torso, arms);
  const fig = { root, body, legs, arms, head, torso, phase: Math.random() * 6, height: 1.86, spec: S };
  fig.anim = (dt, speed) => {
    const amt = Math.min(1, speed / 4);
    fig.phase += dt * (4 + speed * 1.6);
    const sw = Math.sin(fig.phase) * 0.7 * amt;
    legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
    if (!S.lockRight) arms[1].rotation.x = sw * 0.7;
    arms[0].rotation.x = -sw * 0.7;
    body.position.y = Math.abs(Math.cos(fig.phase)) * 0.05 * amt;
    const t = performance.now() / 1000;
    torso.rotation.x = amt ? 0.05 * amt : Math.sin(t * 1.3 + fig.phase) * 0.015;
  };
  return fig;
}

function hair(head, S) {
  const c = S.hair;
  if (S.helmet) {
    bx(head, 0.36, 0.2, 0.36, S.helmet, 0, 0.36, 0.01);
    bx(head, 0.34, 0.08, 0.04, S.visor || 0xff3030, 0, 0.28, -0.17, flat(0x220000, S.visor || 0xff2a2a, 2.2));
    return;
  }
  switch (S.style) {
    case "bald": bx(head, 0.31, 0.05, 0.31, S.skin, 0, 0.41, 0); if (S.beard) bx(head, 0.3, 0.1, 0.06, S.beard, 0, 0.12, -0.14); break;
    case "pony":
      bx(head, 0.32, 0.1, 0.32, c, 0, 0.42, 0); bx(head, 0.32, 0.22, 0.06, c, 0, 0.3, 0.15);
      bx(head, 0.1, 0.32, 0.1, c, 0, 0.2, 0.22); break;
    case "beanie": bx(head, 0.34, 0.14, 0.34, S.hat || c, 0, 0.43, 0); bx(head, 0.35, 0.05, 0.35, S.hatBand || c, 0, 0.36, 0); break;
    case "cap": bx(head, 0.33, 0.1, 0.33, S.hat || c, 0, 0.42, 0); bx(head, 0.26, 0.03, 0.14, S.hat || c, 0, 0.38, -0.2); break;
    case "swept":
      bx(head, 0.33, 0.1, 0.34, c, 0, 0.42, 0.01); bx(head, 0.33, 0.3, 0.07, c, 0, 0.26, 0.16);
      bx(head, 0.06, 0.2, 0.28, c, -0.16, 0.3, 0.03); bx(head, 0.06, 0.2, 0.28, c, 0.16, 0.3, 0.03);
      bx(head, 0.2, 0.08, 0.12, c, -0.06, 0.45, -0.12); break;
    case "long":
      bx(head, 0.33, 0.1, 0.33, c, 0, 0.42, 0); bx(head, 0.34, 0.55, 0.08, c, 0, 0.12, 0.16);
      bx(head, 0.06, 0.3, 0.26, c, -0.17, 0.26, 0.02); bx(head, 0.06, 0.3, 0.26, c, 0.17, 0.26, 0.02); break;
    case "topknot":
      bx(head, 0.32, 0.08, 0.32, c, 0, 0.42, 0); bx(head, 0.12, 0.12, 0.12, c, 0, 0.52, 0.04); bx(head, 0.32, 0.14, 0.05, c, 0, 0.33, 0.15); break;
    case "wolf":
      bx(head, 0.32, 0.08, 0.32, c, 0, 0.42, 0); bx(head, 0.32, 0.16, 0.05, c, 0, 0.32, 0.15); bx(head, 0.08, 0.14, 0.08, c, 0, 0.42, 0.2); break;
    default: bx(head, 0.32, 0.08, 0.32, c, 0, 0.42, 0); bx(head, 0.32, 0.12, 0.05, c, 0, 0.34, 0.15);
  }
  if (S.collar) bx(head, 0.2, 0.06, 0.2, 0, 0, 0.0, 0, flat(0x001a2a, S.collar, 2.2));
  if (S.mark) { bx(head, 0.04, 0.12, 0.02, S.mark, -0.08, 0.18, -0.155); bx(head, 0.04, 0.12, 0.02, S.mark, 0.08, 0.18, -0.155); }
  if (S.goggles) { bx(head, 0.32, 0.06, 0.06, 0x2a2a2a, 0, 0.4, -0.13); bx(head, 0.08, 0.06, 0.03, 0x88ddff, -0.07, 0.4, -0.165, flat(0x113344, 0x66ccff, 0.8)); bx(head, 0.08, 0.06, 0.03, 0x88ddff, 0.07, 0.4, -0.165, flat(0x113344, 0x66ccff, 0.8)); }
  if (S.glasses) { bx(head, 0.26, 0.04, 0.02, 0x222222, 0, 0.27, -0.165); }
  if (S.scarf) { bx(head, 0.36, 0.1, 0.36, S.scarf, 0, 0.02, 0); }
}

function prop(S, torso, arms) {
  switch (S.prop) {
    case "slab": { // an oversized cleaver on the back
      const b = grp(torso, 0.04, 0.3, 0.2); b.rotation.z = 0.5;
      bx(b, 0.08, 0.32, 0.08, 0x3a2a1c, 0, 0.75, 0);
      bx(b, 0.18, 0.06, 0.1, 0x777777, 0, 0.58, 0);
      bx(b, 0.26, 1.15, 0.05, 0x9aa3a8, 0, 0, 0, flat(0x9aa3a8, 0, 1, 0.35, 0.7));
      bx(b, 0.03, 1.1, 0.055, 0x6ef0d0, 0.13, 0, 0, flat(0x103028, 0x4fffd0, 0.7));
      break;
    }
    case "rivet": { // a rivet cannon bolted to the right forearm
      S.lockRight = true;
      const A = arms[1]; A.rotation.x = -0.25;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.55, 8), flat(0x4a4f52, 0, 1, 0.5, 0.6));
      c.position.set(0, -0.68, -0.05); A.add(c);
      bx(A, 0.06, 0.06, 0.06, 0, 0, -0.97, -0.05, flat(0x331100, 0xff8a2a, 2.4));
      bx(A, 0.22, 0.12, 0.22, 0x8a5a2a, 0, -0.45, 0);
      break;
    }
    case "rifle": { const A = arms[1]; A.rotation.x = -0.9; S.lockRight = true; bx(A, 0.08, 0.12, 0.7, 0x222222, 0, -0.55, -0.25); break; }
    case "claws": for (const A of arms) for (let i = -1; i <= 1; i++) bx(A, 0.025, 0.25, 0.03, 0xcfd6da, i * 0.05, -0.8, -0.04, flat(0xcfd6da, 0, 1, 0.3, 0.8)); break;
    case "pack": bx(torso, 0.38, 0.42, 0.2, S.accent, 0, 0.32, 0.25); bx(torso, 0.3, 0.1, 0.1, 0xe0c060, 0, 0.56, 0.25); break;
    case "tools": bx(torso, 0.18, 0.14, 0.08, 0x6a4a2a, 0.16, 0.0, -0.17); bx(torso, 0.04, 0.2, 0.04, 0x999999, 0.2, 0.05, -0.2); break;
    case "satchel": bx(torso, 0.2, 0.22, 0.12, 0x5a3a24, -0.25, 0.02, 0.0); bx(torso, 0.04, 0.7, 0.04, 0x5a3a24, 0, 0.32, -0.16).rotation.z = 0.7; break;
    case "clipboard": { const A = arms[0]; A.rotation.x = -0.8; bx(A, 0.22, 0.02, 0.3, 0xd8c8a0, 0, -0.55, -0.15); break; }
    case "scroll": { const A = arms[0]; A.rotation.x = -0.7; bx(A, 0.08, 0.08, 0.34, 0xe8d8a8, 0, -0.6, -0.12); break; }
    case "glider": bx(torso, 0.08, 0.9, 0.08, 0x8a5a2a, 0.12, 0.3, 0.2); bx(torso, 0.5, 0.06, 0.05, 0xd89a2a, 0.12, 0.7, 0.22); bx(torso, 0.3, 0.3, 0.16, 0x6a5a4a, -0.1, 0.32, 0.22); break;
    case "hands": for (const A of arms) bx(A, 0.15, 0.15, 0.16, 0, 0, -0.62, 0, flat(0x331100, S.handGlow || 0xff6a1a, 2)); break;
    case "water": { const A = arms[1]; A.rotation.x = -0.5; S.lockRight = true; const w = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 14), flat(0x0a2a3a, 0x6ad8ff, 1.6)); w.position.set(0, -0.74, -0.06); w.rotation.x = Math.PI / 2; A.add(w); break; }
    case "chains": for (const A of arms) bx(A, 0.19, 0.08, 0.2, 0x555555, 0, -0.5, 0); break;
  }
}

// ---------------------------------------------------------------- creatures and machines
export function hound() {
  const root = new THREE.Group(), body = grp(root, 0, 0.62, 0);
  const plate = 0x3a3f44, fur = 0x4a3a2e;
  bx(body, 0.38, 0.36, 1.05, fur, 0, 0, 0);
  bx(body, 0.42, 0.14, 0.8, plate, 0, 0.2, 0.05);
  const head = grp(body, 0, 0.16, -0.58);
  bx(head, 0.3, 0.3, 0.32, fur, 0, 0, 0);
  bx(head, 0.2, 0.16, 0.24, fur, 0, -0.06, -0.24);
  bx(head, 0.32, 0.05, 0.06, 0, 0, 0.04, -0.17, flat(0x220000, 0xff3030, 2.4));
  bx(head, 0.07, 0.14, 0.06, plate, -0.1, 0.2, 0.06); bx(head, 0.07, 0.14, 0.06, plate, 0.1, 0.2, 0.06);
  const legs = [];
  for (const [x, z] of [[-0.13, -0.38], [0.13, -0.38], [-0.13, 0.38], [0.13, 0.38]]) {
    const L = grp(body, x, -0.12, z); bx(L, 0.11, 0.5, 0.12, fur, 0, -0.25, 0); bx(L, 0.13, 0.08, 0.16, plate, 0, -0.49, -0.02); legs.push(L);
  }
  const tail = grp(body, 0, 0.08, 0.52);
  let t = tail; const segs = [];
  for (let i = 0; i < 5; i++) { const s = grp(t, 0, 0, i ? 0.2 : 0); s.rotation.x = 0.28; bx(s, 0.07, 0.07, 0.22, i % 2 ? plate : fur, 0, 0, 0.1); if (i === 4) bx(s, 0.14, 0.04, 0.04, 0xcccccc, 0, 0, 0.2); segs.push(s); t = s; }
  let ph = Math.random() * 6;
  return {
    root, height: 1.1,
    anim(dt, speed) {
      ph += dt * (3 + speed * 2);
      const a = Math.min(1, speed / 4), s = Math.sin(ph) * 0.6 * a;
      legs[0].rotation.x = s; legs[3].rotation.x = s; legs[1].rotation.x = -s; legs[2].rotation.x = -s;
      body.position.y = 0.62 + Math.sin(ph * 0.5) * 0.015;
      segs.forEach((g, i) => (g.rotation.y = Math.sin(ph * 1.5 + i * 0.6) * 0.25));
    },
  };
}

export function drone(eye = 0xff3030) {
  const root = new THREE.Group(), core = grp(root, 0, 1.4, 0);
  const shellM = flat(0x6d7478, 0, 1, 0.4, 0.7);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), shellM); ball.castShadow = true; core.add(ball);
  bx(core, 0.82, 0.06, 0.2, 0x3b4044, 0, 0.05, 0);
  const lens = bx(core, 0.18, 0.18, 0.06, 0, 0, 0.02, -0.36, flat(0x220000, eye, 3));
  const drill = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 6), flat(0xb8bec2, 0, 1, 0.3, 0.9));
  drill.rotation.x = Math.PI; drill.position.y = -0.55; core.add(drill);
  for (const s of [-1, 1]) { const f = bx(core, 0.04, 0.3, 0.26, 0x3b4044, s * 0.42, 0.12, 0.05); f.rotation.z = s * 0.4; }
  let ph = Math.random() * 6;
  return {
    root, core, lens, height: 1.9,
    anim(dt) { ph += dt; core.position.y = 1.4 + Math.sin(ph * 2) * 0.12; drill.rotation.y += dt * 14; core.rotation.z = Math.sin(ph * 1.3) * 0.08; },
  };
}

export function plow() {
  const root = new THREE.Group(), dark = 0x2c3134, hull = 0x56616a;
  for (const s of [-1, 1]) { bx(root, 0.6, 0.7, 2.8, dark, s * 0.95, 0.35, 0); for (let i = -1; i <= 1; i++) bx(root, 0.62, 0.08, 0.3, 0x111111, s * 0.95, 0.72, i * 0.9); }
  const body = grp(root, 0, 0.7, 0);
  bx(body, 1.4, 0.9, 2.2, hull, 0, 0.45, 0);
  bx(body, 1.5, 0.1, 2.3, 0xc89a2a, 0, 0.92, 0);
  const blade = grp(root, 0, 0.5, -1.65); blade.rotation.x = 0.35;
  bx(blade, 2.6, 0.9, 0.12, 0x7a8186, 0, 0, 0, flat(0x7a8186, 0, 1, 0.4, 0.7));
  for (let i = -2; i <= 2; i++) bx(blade, 0.4, 0.08, 0.14, 0xc89a2a, i * 0.5, -0.38, -0.02);
  const turret = grp(body, 0, 1.05, 0.1);
  bx(turret, 0.9, 0.45, 0.9, hull, 0, 0.2, 0);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 6), flat(0x222222)); c.rotation.x = Math.PI / 2; c.position.set(s * 0.22, 0.22, -0.7); turret.add(c); }
  bx(turret, 0.5, 0.1, 0.05, 0, 0, 0.3, -0.46, flat(0x221100, 0xffa030, 2.5));
  for (const s of [-1, 1]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 6), flat(0x333333)); v.position.set(s * 0.5, 1.15, 0.8); body.add(v); }
  return { root, turret, height: 2.6, anim(dt) { turret.rotation.y = Math.sin(performance.now() / 1300) * 0.5; } };
}

// The boss: a Warden-class sentry with eight legs, two arm cannons and a curled stinger.
export function warden() {
  const root = new THREE.Group(), body = grp(root, 0, 0.5, 0);
  const steel = flat(0x4d555b, 0, 1, 0.45, 0.65), dark = flat(0x23282b, 0, 1, 0.6, 0.5), trim = flat(0xb08a2a, 0, 1, 0.5, 0.5);
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff2a2a, emissiveIntensity: 0.2, flatShading: true });
  const coreM = new THREE.MeshStandardMaterial({ color: 0x04140e, emissive: 0x40ffb0, emissiveIntensity: 0.3, flatShading: true });
  bx(body, 3.2, 1.1, 2.2, 0, 0, 0, 0, steel);
  bx(body, 2.6, 0.35, 1.8, 0, -0.1, 0.7, 0, dark);
  bx(body, 3.25, 0.12, 2.25, 0, 0, 0.2, 0, trim);
  bx(body, 1.2, 0.5, 1.2, 0, -0.3, 1.0, 0, coreM);
  const head = grp(body, 1.75, 0.05, 0);
  bx(head, 0.9, 0.8, 1.5, 0, 0, 0, 0, steel);
  bx(head, 0.08, 0.16, 1.2, 0, 0.46, 0.12, 0, eyeM);
  const cannons = [-1, 1].map((s) => {
    const c = grp(body, 1.6, -0.15, s * 1.15);
    bx(c, 0.6, 0.5, 0.5, 0, 0, 0, 0, dark);
    for (const o of [-0.12, 0.12]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.4, 8), steel); b.rotation.z = Math.PI / 2; b.position.set(0.8, o, 0); c.add(b); }
    return c;
  });
  const legs = [];
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const hip = grp(body, -1.2 + k * 0.8, -0.1, s * 1.05);
    const up = grp(hip); bx(up, 0.22, 0.22, 1.6, 0, 0, 0, s * 0.8, steel);
    const knee = grp(up, 0, 0, s * 1.6); bx(knee, 0.26, 0.26, 0.26, 0, 0, 0, 0, trim);
    const low = grp(knee); bx(low, 0.18, 1.8, 0.18, 0, 0, -0.9, 0, dark); bx(low, 0.26, 0.14, 0.26, 0, 0, -1.8, 0, steel);
    legs.push({ s, k, up, knee, low });
  }
  const tail = grp(body, -1.6, 0.35, 0);
  let t = tail; const segs = [];
  for (let i = 0; i < 7; i++) {
    const g = grp(t, i ? -0.62 : 0, 0, 0);
    const w = 0.62 - i * 0.05;
    bx(g, 0.7, w, w, 0, -0.32, 0, 0, i % 2 ? dark : steel);
    segs.push(g); t = g;
  }
  const sting = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 6), coreM);
  sting.rotation.z = Math.PI / 2; sting.position.set(-0.95, 0, 0); t.add(sting);
  const W = { root, body, head, eyeM, coreM, legs, segs, cannons, height: 3.5, rise: 0, target: 0, dead: false, ph: 0 };
  W.anim = (dt) => {
    W.rise += (W.target - W.rise) * (1 - Math.exp(-dt * 2.2));
    const r = W.rise; W.ph += dt * (0.6 + r * 2.2);
    body.position.y = 0.55 + r * 1.2 + Math.sin(W.ph * 2) * 0.05 * r;
    body.rotation.z = W.dead ? -0.12 : 0;
    eyeM.emissiveIntensity = W.dead ? 0 : 0.2 + r * 3.2 + Math.sin(W.ph * 6) * 0.4 * r;
    coreM.emissiveIntensity = W.dead ? 0.05 : 0.4 + r * 2.4;
    for (const L of legs) {
      const step = Math.sin(W.ph * 2 + L.k * 1.6 + (L.s > 0 ? 0 : Math.PI)) * r;
      L.up.rotation.x = -L.s * (0.15 + 0.5 * r);
      L.up.rotation.y = step * 0.15;
      L.knee.rotation.x = L.s * (0.15 + 0.6 * r) + L.s * 0.2 * (1 - r);
    }
    segs.forEach((g, i) => { g.rotation.z = -(0.18 + 0.32 * r) + (i ? Math.sin(W.ph * 1.5 + i * 0.5) * 0.06 * r : 0); g.rotation.y = i ? Math.sin(W.ph + i) * 0.05 * r : 0; });
    cannons.forEach((c, i) => (c.rotation.y = Math.sin(W.ph * 0.8 + i) * 0.15 * r));
  };
  return W;
}

export function marker(color) {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  m.scale.y = 1.6;
  return m;
}

// ---------------------------------------------------------------- World on Fire
export function boar() {
  const root = new THREE.Group(), body = grp(root, 0, 0.45, 0), hide = 0x8a5a48, dark = 0x4a2a22;
  bx(body, 0.5, 0.42, 0.9, hide, 0, 0, 0); bx(body, 0.52, 0.12, 0.6, dark, 0, 0.24, 0.05);
  const head = grp(body, 0, 0.05, -0.52); bx(head, 0.36, 0.32, 0.3, hide, 0, 0, 0); bx(head, 0.2, 0.16, 0.12, 0xc88a78, 0, -0.06, -0.18);
  for (const s of [-1, 1]) { bx(head, 0.04, 0.12, 0.04, 0xf0e8d0, s * 0.12, -0.1, -0.2); bx(head, 0.08, 0.1, 0.04, dark, s * 0.13, 0.2, 0.04); }
  const legs = [];
  for (const [x, z] of [[-0.15, -0.3], [0.15, -0.3], [-0.15, 0.3], [0.15, 0.3]]) { const L = grp(body, x, -0.15, z); bx(L, 0.12, 0.3, 0.12, dark, 0, -0.15, 0); legs.push(L); }
  let ph = Math.random() * 6;
  return { root, height: 0.9, anim(dt, sp) { ph += dt * (2 + sp * 3); const a = Math.min(1, sp / 2), s = Math.sin(ph) * 0.5 * a; legs[0].rotation.x = legs[3].rotation.x = s; legs[1].rotation.x = legs[2].rotation.x = -s; head.rotation.x = a ? 0 : Math.sin(ph * 0.4) * 0.15 + 0.15; } };
}

export function balloon(envelope = 0x6a1410, band = 0xd8a020) {
  const root = new THREE.Group();
  const env = new THREE.Mesh(new THREE.SphereGeometry(6, 14, 10), flat(envelope, 0, 1, 0.7, 0.1)); env.scale.set(1, 1.25, 1); env.position.y = 14; env.castShadow = true; root.add(env);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(6.05, 6.05, 1.2, 14, 1, true), flat(band)); b.position.y = 14; root.add(b);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const r = bx(root, 0.05, 6, 0.05, 0x222222, Math.cos(a) * 1.6, 5.5, Math.sin(a) * 1.6); r.rotation.z = Math.cos(a) * 0.25; r.rotation.x = -Math.sin(a) * 0.25; }
  bx(root, 3.4, 1.3, 3.4, 0x3a2a1c, 0, 2, 0); bx(root, 3.6, 0.2, 3.6, 0x1a1a1a, 0, 2.7, 0);
  const burner = bx(root, 0.6, 0.6, 0.6, 0, 0, 3.6, 0, flat(0x331100, 0xffa030, 3));
  return { root, burner, height: 22 };
}

export function tank() {
  const root = new THREE.Group(), hull = 0x4a3a34, red = 0x7a1a14;
  for (const s of [-1, 1]) bx(root, 0.9, 1.1, 6, 0x1e1e1e, s * 1.7, 0.55, 0);
  bx(root, 3.2, 1.6, 5.6, hull, 0, 1.6, 0); bx(root, 3.3, 0.3, 5.7, red, 0, 2.5, 0);
  const t = grp(root, 0, 2.7, 0.4); bx(t, 2.2, 1.1, 2.4, hull, 0, 0.5, 0);
  const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 4, 8), flat(0x2a2a2a)); gun.rotation.x = Math.PI / 2; gun.position.set(0, 0.6, -2.8); t.add(gun);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 2.2, 8), flat(0x2a2a2a)); stack.position.set(1.1, 3.3, 2.2); root.add(stack);
  bx(t, 0.9, 0.2, 0.05, 0, 0, 0.8, -1.22, flat(0x331100, 0xff5a1a, 2.5));
  return { root, turret: t, height: 4, anim(dt) { t.rotation.y = Math.sin(performance.now() / 2600) * 0.4; } };
}

export function wisp(color = 0x9fe8ff) {
  const root = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshBasicMaterial({ color })); root.add(core);
  const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })); root.add(halo);
  return { root, core, halo };
}

// The phoenix: an emissive body, flapping wings of fire and a long tail.
export function phoenix() {
  const root = new THREE.Group();
  const hot = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const fireM = new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), hot); body.scale.set(1.6, 1.6, 4.2); root.add(body);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.6, 6), hot); head.rotation.x = -Math.PI / 2; head.position.set(0, 0.8, -5); root.add(head);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.4, 5), fireM); crest.position.set(0, 2.2, -4.4); crest.rotation.x = 0.6; root.add(crest);
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -2, 16, 0.5, 2, 0, 0, 2.5, 16, 0.5, 2, 10, 0, 5, 0, 0, 2.5, 16, 0.5, 2, 18, 0, -1, 0, 0, -2], 3));
  wingGeo.computeVertexNormals();
  const wings = [-1, 1].map((s) => { const w = new THREE.Mesh(wingGeo, fireM); w.scale.x = s; root.add(w); return w; });
  const tail = [0, 1, 2].map((i) => { const t = new THREE.Mesh(new THREE.ConeGeometry(0.9 - i * 0.2, 9, 5), fireM); t.rotation.x = Math.PI / 2 + (i - 1) * 0.12; t.rotation.z = (i - 1) * 0.3; t.position.set((i - 1) * 1.2, 0, 8); root.add(t); return t; });
  let ph = 0;
  return { root, body, wings, height: 6, anim(dt, beat = 1) { ph += dt * 2.2 * beat; const f = Math.sin(ph) * 0.55; wings[0].rotation.z = -f; wings[1].rotation.z = f; tail.forEach((t, i) => (t.rotation.y = Math.sin(ph * 0.7 + i) * 0.15)); } };
}

export function egg() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3a1a0a, emissive: 0xff7a2a, emissiveIntensity: 1.2, roughness: 0.4, flatShading: true }));
  m.scale.y = 1.35; return m;
}
