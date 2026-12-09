// The world map of World on Fire as one heightfield: the Stone Kingdoms continent, the Cinder Empire's islands,
// the polar ice and the wind temple island. Everything is analytic so physics and placement can ask height(x, z).
import { THREE } from "../engine/engine.js";

const fract = (v) => v - Math.floor(v);
const hash = (x, z) => fract(Math.sin(x * 127.1 + z * 311.7) * 43758.5453);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
export function fbm(x, z, o = 4) { let a = 0, amp = 0.5, f = 1; for (let i = 0; i < o; i++) { a += amp * vnoise(x * f, z * f); f *= 2.03; amp *= 0.5; } return a / 0.9375; }

export const SMOLDER = { x: -160, z: 0, y: 12 };
export const CENTERS = {
  smolder: [-160, 0], igni: [-312, -85], thunderbluff: [-50, -100], vitality: [-262, 122], pig: [192, 132],
  vault: [252, -72], palace: [332, 60], frostfire: [-160, -258], springs: [150, -258], air: [70, 266],
};
export const VOLCANOES = [[-312, -85, 62, 72, 11], [-352, -28, 38, 44, 7], [-268, -138, 34, 38, 6], [-236, -60, 40, 50, 8]];
const BLOBS = [[-200, 20, 200, 150], [-60, -60, 110, 90], [-280, 120, 110, 80], [-300, -80, 100, 80], [-80, -170, 45, 38], [-40, 160, 70, 50],
  [192, 126, 75, 55], [250, -70, 70, 55], [332, 60, 75, 70], [270, 30, 60, 40], [240, 85, 40, 30], [70, 266, 55, 45]];
const ROADS = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

function cone(x, z, cx, cz, r, ht, cr) {
  const d = Math.hypot(x - cx, z - cz); if (d > r) return 0;
  let v = ht * Math.pow(1 - d / r, 1.35);
  if (d < cr) v -= ht * 0.32 * (1 - (d / cr) ** 2);
  return v;
}

export function height(x, z) {
  let L = -1;
  for (const [cx, cz, rx, rz] of BLOBS) L = Math.max(L, 1 - Math.hypot((x - cx) / rx, (z - cz) / rz));
  L += (fbm(x / 70, z / 70) - 0.5) * 0.3;
  let h = L > 0 ? L * 16 + fbm(x / 35 + 3, z / 35) * 10 * Math.min(1, L * 3) : Math.max(-14, L * 40);
  // the polar ice cap
  const I = smooth((-182 - z) / 30);
  if (I > 0) h = lerp(h, Math.max(h, 1.6 + fbm(x / 25, z / 25) * 2.2), I);
  // the Heated Springs bay: open water under the ice sheet
  const ds = Math.hypot(x - 150, z + 258);
  if (ds < 54) h = lerp(-6, h, smooth((ds - 42) / 12));
  for (const [cx, cz, r, ht, cr] of VOLCANOES) h += cone(x, z, cx, cz, r, ht, cr);
  // Thunderbluff: a plateau with cliffs, and a long ramp up the west side
  { const cx = -50, cz = -100, d = Math.hypot(x - cx, z - cz), a = Math.atan2(z - cz, x - cx), r = 52;
    const w = 5 + 38 * Math.pow(Math.max(0, -Math.cos(a)), 3);
    h += 22 * smooth((r - d) / w); }
  // the wind temple peaks
  for (const [cx, cz, r, ht] of [[90, 246, 22, 46], [52, 288, 20, 40], [96, 286, 14, 26]]) { const d = Math.hypot(x - cx, z - cz); if (d < r) h += ht * Math.pow(1 - d / r, 1.5); }
  { const d = Math.hypot(x - 66, z - 262); if (d < 26) h = lerp(19, h, smooth((d - 16) / 10)); }
  // the Firestorm caldera, open to the west
  { const cx = 332, cz = 60, d = Math.hypot(x - cx, z - cz), a = Math.atan2(z - cz, x - cx);
    h += 26 * Math.exp(-(((d - 50) / 10) ** 2)) * (1 - 0.92 * Math.pow(Math.max(0, -Math.cos(a)), 10));
    if (d < 44) h = lerp(14, h, smooth((d - 32) / 12)); }
  // Smolder sits in a flattened basin ringed by hills, with four roads out
  { const cx = SMOLDER.x, cz = SMOLDER.z, d = Math.hypot(x - cx, z - cz), a = Math.atan2(z - cz, x - cx);
    let gap = 0; for (const r of ROADS) gap = Math.max(gap, Math.pow(Math.max(0, Math.cos(a - r)), 60));
    const ring = 15 * Math.exp(-(((d - 112) / 16) ** 2)) * (1 - 0.95 * gap);
    h = lerp(SMOLDER.y, h + ring, smooth((d - 72) / 26)); }
  // the map fades into open sea at its edges
  const edge = Math.min(x + 440, 440 - x, z + 340, 330 - z);
  h = lerp(-14, h, smooth((edge - 6) / 40));
  return h;
}

export let ground = height;

export function regionAt(x, z) {
  let best = "smolder", bd = Infinity;
  for (const [id, [cx, cz]] of Object.entries(CENTERS)) { const d = Math.hypot(x - cx, z - cz); if (d < bd) { bd = d; best = id; } }
  return best;
}

const RC = {
  smolder: 0x5a4a38, igni: 0x2e2724, thunderbluff: 0x5a5666, vitality: 0x3c6a30, pig: 0x6a3e2a,
  vault: 0x5e3628, palace: 0x4e2824, frostfire: 0xdfe8ee, springs: 0xdfe8ee, air: 0x7d8a5e,
};
function colorAt(x, z, h, c) {
  const reg = regionAt(x, z), icy = z < -180 && h > 0.2;
  c.setHex(icy ? 0xdfe8ee : RC[reg]);
  if (!icy && h < 1.0) c.setHex(h < -0.5 ? 0x2a2a24 : 0x8a7a58);
  else if (!icy && h > 34 && reg !== "palace") c.lerp(new THREE.Color(0x4a4440), smooth((h - 34) / 10));
  if (!icy && h > 52 && (reg === "air" || reg === "thunderbluff")) c.setHex(0xe8eef0);
  for (const [cx, cz, r] of VOLCANOES) { const d = Math.hypot(x - cx, z - cz); if (d < r) c.lerp(new THREE.Color(0x1c1716), smooth(1 - d / r) * 0.9); }
  const ds = Math.hypot(x - SMOLDER.x, z - SMOLDER.z);
  if (ds < 200) for (const r of ROADS) {
    const ax = Math.cos(r), az = Math.sin(r), t = (x - SMOLDER.x) * ax + (z - SMOLDER.z) * az, off = Math.abs((x - SMOLDER.x) * az - (z - SMOLDER.z) * ax);
    if (t > 60 && off < 3.2) c.setHex(0x3a332c);
  }
  const j = (fbm(x / 6, z / 6) - 0.5) * 0.16; c.offsetHSL(0, 0, j);
  return c;
}

export function buildTerrain(W) {
  const X0 = -440, X1 = 440, Z0 = -340, Z1 = 330, S = 3;
  const nx = Math.round((X1 - X0) / S), nz = Math.round((Z1 - Z0) / S);
  const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz);
  g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  // one height grid feeds the mesh, physics and placement
  const grid = new Float32Array((nx + 1) * (nz + 1));
  for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) grid[iz * (nx + 1) + ix] = height(X0 + ix * S, Z0 + iz * S);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const ix = Math.round((x - X0) / S), iz = Math.round((z - Z0) / S), h = grid[iz * (nx + 1) + ix];
    p.setY(i, h); colorAt(x, z, h, c); c.toArray(col, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0.02 }));
  m.receiveShadow = true; m.castShadow = true; W.scene.add(m);
  ground = (x, z) => {
    const fx = Math.max(0, Math.min(nx - 1e-6, (x - X0) / S)), fz = Math.max(0, Math.min(nz - 1e-6, (z - Z0) / S));
    const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, r = nx + 1;
    return lerp(lerp(grid[iz * r + ix], grid[iz * r + ix + 1], u), lerp(grid[(iz + 1) * r + ix], grid[(iz + 1) * r + ix + 1], u), v);
  };
  // the sea
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0x18201f, roughness: 0.18, metalness: 0.75, emissive: 0x200805, emissiveIntensity: 0.4, transparent: true, opacity: 0.92 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.05; sea.receiveShadow = true; W.scene.add(sea);
  return { mesh: m, sea };
}

// A sky dome of smeared reddish-black cloud. uniforms: uTime, uRed (Phoenix King), uFlare (solar flare), uRain.
export function buildSky(W) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uRed: { value: 0 }, uFlare: { value: 0 }, uRain: { value: 0 }, uSun: { value: new THREE.Vector3(0.55, 0.2, -0.8).normalize() } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vDir; uniform float uTime, uRed, uFlare, uRain; uniform vec3 uSun;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.0, m = 0.5; for (int i = 0; i < 5; i++){ a += m * n(p); p *= 2.02; m *= 0.5; } return a; }
      void main(){
        float y = vDir.y;
        vec3 zen = mix(vec3(0.05,0.02,0.02), vec3(0.16,0.02,0.01), uRed);
        vec3 hor = mix(vec3(0.33,0.12,0.06), vec3(0.6,0.08,0.03), uRed);
        hor = mix(hor, vec3(0.75,0.42,0.16), uFlare); zen = mix(zen, vec3(0.28,0.12,0.05), uFlare);
        hor = mix(hor, vec3(0.16,0.14,0.14), uRain); zen = mix(zen, vec3(0.05,0.05,0.06), uRain);
        vec3 col = mix(hor, zen, smoothstep(-0.05, 0.6, y));
        vec2 uv = vDir.xz / max(0.12, y + 0.25) * 1.4 + vec2(uTime * 0.012, uTime * 0.004);
        float c = fbm(uv);
        vec3 cloud = mix(vec3(0.1,0.03,0.02), vec3(0.45,0.12,0.05) + uRed * vec3(0.5,0.0,0.0), smoothstep(0.45, 0.9, c));
        cloud = mix(cloud, vec3(0.2,0.19,0.2), uRain * 0.7);
        col = mix(col, cloud, smoothstep(0.35, 0.75, c) * smoothstep(-0.02, 0.2, y) * 0.85);
        float s = max(0.0, dot(vDir, uSun));
        col += vec3(1.0,0.35,0.1) * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * (0.25 + uFlare * 0.9)) * (1.0 - uRain * 0.8);
        if (y < 0.0) col = mix(col, vec3(0.06,0.03,0.02), smoothstep(0.0, -0.2, y));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat);
  sky.frustumCulled = false; sky.renderOrder = -10; W.scene.add(sky);
  W.every((dt, t) => { mat.uniforms.uTime.value = t; sky.position.copy(W.camera.position); });
  return mat;
}

// Molten rock: used in craters, Shina's cave and the foundries.
export function lavaMaterial(W) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: `uniform float uTime; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec2 p = vP.xz * 0.35; float a = n(p + uTime * 0.15) * 0.6 + n(p * 2.3 - uTime * 0.2) * 0.4;
        float crack = smoothstep(0.45, 0.62, a);
        vec3 c = mix(vec3(0.25, 0.03, 0.0), vec3(3.2, 1.1, 0.2), crack) + vec3(0.6, 0.12, 0.0) * (1.0 - crack);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  W.every((dt, t) => (m.uniforms.uTime.value = t));
  return m;
}
