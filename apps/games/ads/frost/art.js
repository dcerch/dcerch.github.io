// Frost Camp art: every model is built here from three.js primitives (merged into single vertex-coloured meshes)
// and every texture is drawn on a canvas. No external assets.
import * as THREE from "three";

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();

export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl5: new THREE.CylinderGeometry(1, 1, 1, 5), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
  cyl10: new THREE.CylinderGeometry(1, 1, 1, 10), cone4: new THREE.ConeGeometry(1, 1, 4), cone5: new THREE.ConeGeometry(1, 1, 5),
  cone7: new THREE.ConeGeometry(1, 1, 7), cone8: new THREE.ConeGeometry(1, 1, 8), sph: new THREE.SphereGeometry(1, 8, 6), ico: new THREE.IcosahedronGeometry(1, 0),
  dod: new THREE.DodecahedronGeometry(1, 0), torus: new THREE.TorusGeometry(1, 0.32, 5, 10), prism: prismGeo(),
  taper: new THREE.CylinderGeometry(0.82, 1, 1, 7)
};
function prismGeo() {
  const A0 = [-.5, 0, -.5], B0 = [-.5, 0, .5], C0 = [-.5, 1, 0], A1 = [.5, 0, -.5], B1 = [.5, 0, .5], C1 = [.5, 1, 0];
  const t = [A0, B0, C0, A1, C1, B1, A0, A1, B1, A0, B1, B0, A0, C0, C1, A0, C1, A1, B0, B1, C1, B0, C1, C0];
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(t.flat(), 3)); g.computeVertexNormals(); return g;
}
// part: geometry, colour, position, rotation, scale
export const P = (geo, color, pos = [0, 0, 0], scl = [1, 1, 1], rot = [0, 0, 0]) => ({ geo, color, pos, scl, rot });
export function merge(parts) {
  const pos = [], col = [];
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    _m.compose(_p.set(p.pos[0], p.pos[1], p.pos[2]), _q.setFromEuler(_e.set(p.rot[0], p.rot[1], p.rot[2])), _s.set(p.scl[0], p.scl[1], p.scl[2]));
    g.applyMatrix4(_m);
    const a = g.attributes.position.array; _c.set(p.color);
    for (let i = 0; i < a.length; i++) pos.push(a[i]);
    for (let i = 0; i < a.length / 3; i++) col.push(_c.r, _c.g, _c.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  out.computeVertexNormals(); out.computeBoundingSphere();
  return out;
}

// ------------------------------------------------------------ palette
export const COL = {
  snow: 0xeef5ff, snow2: 0xdbe8f5, wood: 0x7a4c2a, wood2: 0x5c3820, wood3: 0x9a6a3e, pine: 0x2c5a48, pine2: 0x3b6e55, iron: 0x3a3f4b, iron2: 0x2a2e37,
  bronze: 0x9a6430, stone: 0x7d8491, stone2: 0x5d6370, coal: 0x1d1f24, canvas: 0xc79b62, canvas2: 0xa97c48, red: 0xc6382c, dark: 0x1a1d24, meat: 0xc2434d
};

// ------------------------------------------------------------ nature
export function pineGeo(snowy = 1) {
  const p = [P(G.cyl5, COL.wood2, [0, .4, 0], [.17, .8, .17])];
  const tiers = [[1.15, 1.25, 1.25], [.9, 1.05, 1.9], [.62, .9, 2.5]];
  tiers.forEach(([r, h, y], i) => {
    p.push(P(G.cone7, i % 2 ? COL.pine2 : COL.pine, [0, y, 0], [r, h, r], [0, i * .5, 0]));
    if (snowy) p.push(P(G.cone7, COL.snow, [0, y + h * .22, 0], [r * .66, h * .56, r * .66], [0, i * .5, 0]));
  });
  return merge(p);
}
export function stumpGeo() {
  return merge([P(G.cyl6, COL.wood, [0, .2, 0], [.22, .4, .22]), P(G.cyl6, COL.wood3, [0, .41, 0], [.2, .03, .2]),
    P(G.box, COL.wood2, [.35, .07, .1], [.5, .1, .12], [0, .6, 0]), P(G.box, COL.wood2, [-.2, .06, -.3], [.4, .1, .1], [0, -.4, 0])]);
}
export function rockGeo() {
  return merge([P(G.ico, COL.stone, [0, .35, 0], [.75, .6, .65], [.3, .5, 0]), P(G.ico, COL.snow, [0, .62, 0], [.55, .22, .48], [.3, .5, 0]),
    P(G.ico, COL.stone2, [.55, .2, .2], [.35, .3, .35])]);
}
export function coalRockGeo() {
  return merge([P(G.ico, COL.stone2, [0, .45, 0], [.85, .75, .8], [.2, .4, 0]), P(G.ico, COL.snow, [0, .82, 0], [.6, .24, .55], [.2, .4, 0]),
    P(G.dod, COL.coal, [.45, .5, .45], [.32, .3, .3]), P(G.dod, COL.coal, [-.35, .35, .55], [.28, .26, .28]),
    P(G.dod, COL.coal, [.1, .7, .55], [.22, .2, .2]), P(G.dod, COL.coal, [.6, .25, -.2], [.3, .25, .3])]);
}
export function driftGeo() { return merge([P(G.sph, COL.snow, [0, 0, 0], [1, .35, .7]), P(G.sph, COL.snow2, [.6, -.05, .2], [.6, .25, .5])]); }
export function elkGeo() {
  const b = 0x7b5535, d = 0x4e3420, l = 0xe8dccb;
  const p = [P(G.box, b, [0, 1.05, 0], [.6, .55, 1.25]), P(G.box, l, [0, .98, -.55], [.5, .4, .3]),
    P(G.box, b, [0, 1.45, .62], [.32, .55, .32], [-.6, 0, 0]), P(G.box, b, [0, 1.72, .86], [.28, .28, .5]), P(G.box, d, [0, 1.66, 1.12], [.2, .18, .12]),
    P(G.box, l, [0, 1.32, .55], [.36, .3, .3])];
  [[-.2, .45], [.2, .45], [-.2, -.45], [.2, -.45]].forEach(([x, z]) => p.push(P(G.box, d, [x, .4, z], [.13, .8, .13])));
  [-1, 1].forEach(s => {
    p.push(P(G.box, 0xd8c8a8, [s * .2, 2.05, .78], [.06, .5, .06], [0, 0, s * .5]));
    p.push(P(G.box, 0xd8c8a8, [s * .38, 2.25, .78], [.06, .3, .06], [0, 0, s * 1.1]));
    p.push(P(G.box, 0xd8c8a8, [s * .3, 2.2, .66], [.05, .25, .05], [-.6, 0, 0]));
  });
  return merge(p);
}
export function wolfBodyGeo(color = 0x8c939e) {
  const d = 0x4b4f58;
  return merge([P(G.box, color, [0, .62, 0], [.42, .42, .95]), P(G.box, 0xc9ccd2, [0, .5, .1], [.36, .2, .7]),
    P(G.box, color, [0, .82, .55], [.36, .34, .36]), P(G.box, color, [0, .75, .82], [.2, .17, .3]), P(G.box, d, [0, .79, .98], [.1, .08, .06]),
    P(G.cone4, d, [-.11, 1.05, .52], [.07, .18, .07]), P(G.cone4, d, [.11, 1.05, .52], [.07, .18, .07]),
    P(G.box, 0xffd23a, [-.1, .88, .73], [.06, .04, .02]), P(G.box, 0xffd23a, [.1, .88, .73], [.06, .04, .02]),
    P(G.box, color, [0, .72, -.62], [.12, .12, .5], [.7, 0, 0])]);
}
export function wolfLegsGeo() { return merge([P(G.box, 0x5f646e, [-.14, -.22, 0], [.1, .44, .1]), P(G.box, 0x5f646e, [.14, -.22, 0], [.1, .44, .1])]); }

// ------------------------------------------------------------ camp structures. Each returns { body, glow } geometries
export function stakeGeo() {
  return merge([P(G.cyl5, COL.wood, [0, 1, 0], [.17, 2, .17]), P(G.cone5, COL.wood3, [0, 2.17, 0], [.17, .35, .17]), P(G.cyl5, COL.snow, [0, 1.9, 0], [.19, .12, .19])]);
}
function logWalls(w, h, d, c1 = COL.wood, c2 = COL.wood2) {
  const p = [P(G.box, c1, [0, h / 2, 0], [w, h, d])];
  for (let y = .22; y < h; y += .3) { p.push(P(G.box, c2, [0, y, d / 2 + .01], [w + .02, .05, .02])); p.push(P(G.box, c2, [w / 2 + .01, y, 0], [.02, .05, d + .02])); p.push(P(G.box, c2, [-w / 2 - .01, y, 0], [.02, .05, d + .02])); }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => p.push(P(G.cyl5, c2, [sx * w / 2, h / 2, sz * d / 2], [.13, h + .15, .13])));
  return p;
}
function roof(w, d, h, y, color = 0x5a3a28) {
  return [P(G.prism, color, [0, y, 0], [w, h, d]), P(G.prism, COL.snow, [0, y + h * .42, 0], [w + .08, h * .62, d * .62 + .05])];
}
export function tentGeo() {
  const p = [P(G.cone4, COL.canvas, [0, .8, 0], [1.45, 1.6, 1.45], [0, Math.PI / 4, 0]), P(G.cone4, COL.snow, [0, 1.25, 0], [.7, .72, .7], [0, Math.PI / 4, 0]),
    P(G.prism, 0x3a2a1c, [0, 0, 1.0], [.1, .85, .9], [0, Math.PI / 2, 0]), P(G.cyl5, COL.wood2, [0, 1.65, 0], [.05, .4, .05]),
    P(G.box, COL.canvas2, [.35, .03, 1.15], [.5, .06, .5], [0, .3, 0]), P(G.sph, COL.snow, [-.8, .05, .7], [.5, .2, .4])];
  return { body: merge(p), glow: merge([P(G.prism, 0xffffff, [0, .02, 1.03], [.06, .55, .55], [0, Math.PI / 2, 0])]) };
}
export function cabinGeo() {
  const p = [...logWalls(2.4, 1.35, 2.0), ...roof(2.9, 2.5, 1.05, 1.35), P(G.box, 0x3a2614, [0, .55, 1.01], [.6, 1.05, .04]),
    P(G.box, COL.stone2, [.85, 2.0, -.3], [.35, 1.0, .35]), P(G.sph, COL.snow, [1.4, .1, .8], [.5, .25, .5])];
  return { body: merge(p), glow: merge([P(G.box, 0xffffff, [-.7, .8, 1.02], [.45, .38, .03]), P(G.box, 0xffffff, [1.21, .8, 0], [.03, .38, .45])]) };
}
export function lumberGeo() {
  const p = [...logWalls(2.0, 1.2, 1.7), ...roof(2.5, 2.2, .9, 1.2), P(G.box, 0x3a2614, [0, .5, .86], [.55, .95, .04])];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) p.push(P(G.cyl6, COL.wood3, [1.65, .18 + i * .3, -.5 + j * .34 + i * .17], [.16, 1.3, .16], [Math.PI / 2, 0, 0]));
  p.push(P(G.cyl8, 0x9aa0a8, [-1.45, .7, .6], [.45, .05, .45], [Math.PI / 2, 0, 0]), P(G.box, COL.wood2, [-1.45, .35, .6], [.12, .7, .12]));
  p.push(P(G.box, COL.wood3, [0, 1.9, 1.0], [1.0, .3, .05]), P(G.cyl6, COL.wood, [-.12, 1.9, 1.04], [.08, .7, .08], [0, 0, Math.PI / 2]));
  return { body: merge(p), glow: merge([P(G.box, 0xffffff, [.6, .75, .86], [.4, .32, .03])]) };
}
export function cookGeo() {
  const p = [...logWalls(2.4, 1.3, 2.0, 0x8a5a33), ...roof(2.9, 2.5, 1.0, 1.3, 0x6a3426), P(G.box, 0x3a2614, [-.5, .55, 1.01], [.55, 1.05, .04]),
    P(G.box, COL.stone, [-.8, 2.0, 0], [.45, 1.3, .45]), P(G.box, COL.stone2, [-.8, 2.7, 0], [.55, .14, .55]),
    P(G.cyl8, COL.iron, [1.65, .45, 1.0], [.42, .55, .42]), P(G.cyl8, COL.iron2, [1.65, .74, 1.0], [.46, .06, .46]),
    P(G.box, COL.wood2, [1.65, .1, 1.0], [.9, .12, .12], [0, .5, 0]), P(G.box, COL.wood2, [1.65, .1, 1.0], [.9, .12, .12], [0, -.5, 0])];
  return { body: merge(p), glow: merge([P(G.box, 0xffffff, [.6, .8, 1.02], [.5, .4, .03]), P(G.cyl8, 0xffffff, [1.65, .2, 1.0], [.3, .1, .3])]) };
}
export function coalMineGeo() {
  const p = [P(G.cyl8, COL.stone2, [0, .12, 0], [1.4, .24, 1.4]), P(G.cyl8, 0x0b0c10, [0, .25, 0], [1.0, .04, 1.0])];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => p.push(P(G.box, COL.wood, [sx * .7, 1.5, sz * .7], [.18, 3.0, .18], [sz * .18, 0, -sx * .18])));
  p.push(P(G.box, COL.wood2, [0, 2.85, 0], [1.3, .18, 1.3]), P(G.cyl8, COL.iron, [0, 3.05, 0], [.55, .14, .55], [Math.PI / 2, 0, 0]),
    P(G.box, COL.wood2, [0, 1.5, .7], [1.4, .14, .14]), P(G.box, COL.wood2, [0, 1.5, -.7], [1.4, .14, .14]), P(G.box, COL.snow, [0, 2.97, 0], [1.25, .06, 1.25]));
  p.push(P(G.box, COL.iron, [1.8, .45, .9], [.8, .45, .55]), P(G.cyl6, COL.iron2, [1.5, .18, 1.2], [.13, .06, .13], [0, 0, Math.PI / 2]), P(G.cyl6, COL.iron2, [2.1, .18, 1.2], [.13, .06, .13], [0, 0, Math.PI / 2]));
  for (let i = 0; i < 5; i++) p.push(P(G.dod, COL.coal, [1.65 + (i % 3) * .18, .72 + (i > 2 ? .12 : 0), .85 + (i % 2) * .15], [.16, .14, .16]));
  for (let i = 0; i < 7; i++) p.push(P(G.dod, COL.coal, [-1.7 + Math.sin(i * 2) * .5, .2 + (i % 3) * .12, .8 + Math.cos(i * 3) * .4], [.3, .25, .3]));
  return { body: merge(p), glow: merge([P(G.sph, 0xffffff, [.75, 1.0, .75], [.12, .12, .12]), P(G.sph, 0xffffff, [-.75, 1.0, .75], [.12, .12, .12])]) };
}
export function hunterGeo() {
  const p = [...logWalls(2.2, 1.25, 1.9, 0x6e4a2c), ...roof(2.7, 2.4, 1.05, 1.25, 0x4a5a3a), P(G.box, 0x3a2614, [0, .55, .96], [.6, 1.05, .04]),
    P(G.box, 0xe0d2b6, [0, 1.55, 1.0], [.3, .22, .1])];
  [-1, 1].forEach(s => { p.push(P(G.box, 0xe0d2b6, [s * .3, 1.8, 1.02], [.06, .45, .06], [0, 0, s * .6])); p.push(P(G.box, 0xe0d2b6, [s * .48, 1.95, 1.02], [.05, .25, .05], [0, 0, s * 1.2])); });
  p.push(P(G.box, COL.wood2, [-1.6, .7, .3], [.1, 1.4, .1]), P(G.box, COL.wood2, [-1.6, .7, 1.3], [.1, 1.4, .1]), P(G.box, COL.wood2, [-1.6, 1.35, .8], [.08, .08, 1.1]),
    P(G.box, 0xa8774a, [-1.6, .95, .8], [.05, .7, .8]));
  return { body: merge(p), glow: merge([P(G.box, 0xffffff, [-.75, .8, .96], [.4, .34, .03]), P(G.box, 0xffffff, [.75, .8, .96], [.4, .34, .03])]) };
}
export function hallGeo() {
  const p = [P(G.box, COL.stone2, [0, .15, 0], [3.8, .3, 2.6]), ...logWalls(3.4, 1.6, 2.2, 0x6a4026).map(q => ({ ...q, pos: [q.pos[0], q.pos[1] + .3, q.pos[2]] })),
    ...roof(4.0, 2.8, 1.3, 1.9, 0x3d3f52), P(G.box, 0x3a2614, [0, .9, 1.11], [.9, 1.2, .05])];
  [-1.25, 1.25].forEach(x => { p.push(P(G.box, 0xb22a2a, [x, 1.25, 1.13], [.55, .95, .03]), P(G.box, 0xffd23a, [x, 1.3, 1.15], [.25, .25, .02], [0, 0, Math.PI / 4])); });
  p.push(P(G.box, COL.wood2, [0, 3.3, 0], [.12, .7, .12]), P(G.box, 0xb22a2a, [.3, 3.45, 0], [.5, .32, .03]));
  [-1.95, 1.95].forEach(x => p.push(P(G.cyl6, COL.wood2, [x, .75, 1.45], [.07, 1.5, .07])));
  return { body: merge(p), glow: merge([P(G.cone5, 0xffffff, [-1.95, 1.65, 1.45], [.13, .3, .13]), P(G.cone5, 0xffffff, [1.95, 1.65, 1.45], [.13, .3, .13]),
    P(G.box, 0xffffff, [-1.71, 1.2, 0], [.03, .4, .5]), P(G.box, 0xffffff, [1.71, 1.2, 0], [.03, .4, .5])]) };
}
export function gateGeo() {
  const p = [];
  [-2.4, 2.4].forEach(x => { p.push(P(G.cyl6, COL.wood, [x, 1.6, 0], [.28, 3.2, .28]), P(G.cone5, COL.wood3, [x, 3.35, 0], [.3, .4, .3]), P(G.cyl6, COL.snow, [x, 3.15, 0], [.3, .12, .3])); });
  p.push(P(G.box, COL.wood2, [0, 2.75, 0], [5.2, .26, .3]), P(G.box, COL.snow, [0, 2.92, 0], [5.2, .08, .32]), P(G.box, COL.wood3, [0, 2.35, .18], [1.6, .5, .06]));
  [-2.4, 2.4].forEach(x => p.push(P(G.cyl6, COL.iron, [x + Math.sign(x) * .45, 1.9, .2], [.06, .5, .06])));
  return { body: merge(p), glow: merge([P(G.cone5, 0xffffff, [-2.85, 2.3, .2], [.12, .32, .12]), P(G.cone5, 0xffffff, [2.85, 2.3, .2], [.12, .32, .12])]) };
}
export function crateGeo() {
  return merge([P(G.box, COL.wood3, [0, .3, 0], [.6, .6, .6]), P(G.box, COL.wood2, [0, .3, .31], [.62, .1, .02]), P(G.box, COL.snow, [0, .62, 0], [.62, .06, .62]),
    P(G.cyl8, COL.wood, [.75, .35, .1], [.27, .7, .27]), P(G.cyl8, COL.iron, [.75, .5, .1], [.29, .05, .29]), P(G.cyl8, COL.snow, [.75, .71, .1], [.27, .04, .27])]);
}
export function lampGeo() {
  return { body: merge([P(G.cyl5, COL.wood2, [0, .9, 0], [.07, 1.8, .07]), P(G.box, COL.iron, [0, 1.85, 0], [.3, .08, .3]), P(G.cone4, COL.iron, [0, 2.2, 0], [.25, .2, .25], [0, Math.PI / 4, 0])]),
    glow: merge([P(G.box, 0xffffff, [0, 2.0, 0], [.2, .24, .2])]) };
}
export function furnaceGeo(lvl) {
  const p = [], gl = [];
  p.push(P(G.cyl8, COL.stone, [0, .2, 0], [1.7, .4, 1.7]), P(G.cyl8, COL.stone2, [0, .42, 0], [1.5, .06, 1.5]));
  p.push(P(G.cyl10, COL.iron, [0, 1.15, 0], [1.2, 1.5, 1.2]), P(G.cyl10, COL.bronze, [0, .55, 0], [1.26, .12, 1.26]), P(G.cyl10, COL.bronze, [0, 1.8, 0], [1.26, .12, 1.26]));
  p.push(P(G.sph, COL.iron2, [0, 1.9, 0], [1.2, .62, 1.2]));
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; p.push(P(G.box, COL.bronze, [Math.sin(a) * 1.24, 1.18, Math.cos(a) * 1.24], [.08, .08, .08], [0, a, 0])); }
  const ch = 2.0 + lvl * .45;
  p.push(P(G.cyl8, COL.iron, [0, 2.3 + ch / 2, 0], [.33, ch, .33]), P(G.cyl8, COL.iron2, [0, 2.35 + ch, 0], [.45, .2, .45]), P(G.cyl8, COL.bronze, [0, 2.4 + ch * .5, 0], [.37, .1, .37]));
  p.push(P(G.box, COL.iron2, [0, 1.0, 1.15], [1.05, .85, .16]));
  gl.push(P(G.box, 0xffffff, [0, .98, 1.2], [.82, .62, .1]));
  for (let i = 0; i < 4; i++) gl.push(P(G.box, 0xffffff, [-.27 + i * .18, 1.55, 1.12], [.07, .18, .1]));
  if (lvl >= 2) [-1, 1].forEach(s => { p.push(P(G.cyl6, COL.iron, [s * 1.0, 2.7, -.3], [.18, 1.6, .18]), P(G.cyl6, COL.bronze, [s * 1.0, 3.55, -.3], [.24, .14, .24])); });
  if (lvl >= 3) for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; const x = Math.sin(a) * 1.85, z = Math.cos(a) * 1.85;
    p.push(P(G.cyl6, COL.stone2, [x, .6, z], [.2, 1.2, .2]), P(G.cyl6, COL.iron, [x, 1.25, z], [.3, .12, .3])); gl.push(P(G.cone5, 0xffffff, [x, 1.5, z], [.2, .4, .2])); }
  if (lvl >= 4) p.push(P(G.torus, COL.bronze, [0, 2.15, 0], [1.05, 1.05, 1.05], [Math.PI / 2, 0, 0]), P(G.cyl10, COL.bronze, [0, 2.3 + ch * .25, 0], [.4, .1, .4]));
  if (lvl >= 5) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; p.push(P(G.cone4, 0xffc93a, [Math.sin(a) * .42, 2.65 + ch, Math.cos(a) * .42], [.09, .35, .09])); }
    p.push(P(G.cyl10, 0xffc93a, [0, 1.15, 0], [1.23, .1, 1.23])); }
  return { body: merge(p), glow: merge(gl), top: 2.45 + ch };
}

// ------------------------------------------------------------ carried items
export const itemGeo = {
  wood: merge([P(G.cyl6, COL.wood, [0, 0, 0], [.12, .66, .12], [0, 0, Math.PI / 2]), P(G.cyl6, 0xd9b27a, [.335, 0, 0], [.1, .02, .1], [0, 0, Math.PI / 2]), P(G.cyl6, 0xd9b27a, [-.335, 0, 0], [.1, .02, .1], [0, 0, Math.PI / 2])]),
  coal: merge([P(G.dod, COL.coal, [0, 0, 0], [.19, .15, .17]), P(G.dod, 0x34373e, [.1, .05, .05], [.08, .08, .08])]),
  meat: merge([P(G.sph, COL.meat, [0, 0, 0], [.2, .13, .16]), P(G.cyl5, 0xf2ead8, [.24, 0, 0], [.04, .2, .04], [0, 0, Math.PI / 2]), P(G.sph, 0xf2ead8, [.34, 0, 0], [.06, .06, .06])])
};
export const ITEM_H = { wood: .22, coal: .26, meat: .24 };

// ------------------------------------------------------------ characters (white vertex colours, tinted per instance)
const W = 0xffffff;
const tr = (g, y) => { g.translate(0, y, 0); return g; };
export const rigGeo = {
  leg: merge([P(G.box, W, [0, -.22, 0], [.17, .44, .2]), P(G.box, W, [0, -.42, .04], [.19, .1, .26])]),
  torso: merge([P(G.taper, W, [0, 0, 0], [.32, .62, .28])]),
  arm: merge([P(G.box, W, [0, -.2, 0], [.13, .42, .14]), P(G.sph, W, [0, -.43, 0], [.08, .08, .08])]),
  hood: merge([P(G.sph, W, [0, 0, -.03], [.3, .29, .29])]),
  face: merge([P(G.sph, W, [0, 0, 0], [.19, .18, .1]), P(G.box, 0x222222, [-.07, .03, .09], [.04, .05, .02]), P(G.box, 0x222222, [.07, .03, .09], [.04, .05, .02])]),
  trim: merge([P(G.torus, W, [0, 0, 0], [.21, .21, .25])]),
  tool: merge([P(G.cyl5, 0x6b4a2e, [0, -.25, 0], [.035, .7, .035]), P(G.box, W, [0, -.6, .1], [.06, .18, .22])])
};
tr(rigGeo.leg, 0);

// ------------------------------------------------------------ canvas textures
function cv(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; }
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function snowTex() {
  const r = rnd(7);
  const c = cv(256, 256, (g, w, h) => {
    g.fillStyle = "#e6eef8"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, rad = 10 + r() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const c2 = r() < .5 ? "rgba(255,255,255,.55)" : "rgba(196,214,236,.35)"; gr.addColorStop(0, c2); gr.addColorStop(1, "rgba(0,0,0,0)");
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.save(); g.translate(ox, oy); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore(); } }
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? "rgba(255,255,255,.9)" : "rgba(160,190,220,.35)"; g.fillRect(r() * w, r() * h, 1 + r(), 1 + r()); }
  });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function campTex() {
  const r = rnd(3);
  const c = cv(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(120,128,140,.55)"); gr.addColorStop(.55, "rgba(150,160,175,.35)"); gr.addColorStop(1, "rgba(200,210,225,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(110,115,128,.22)"; g.lineWidth = 3;
    for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = r() * w * .42; const x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d;
      g.beginPath(); g.ellipse(x, y, 3, 5, a, 0, 6.283); g.stroke(); }
    // footpaths to the four gaps
    g.strokeStyle = "rgba(120,125,140,.3)"; g.lineWidth = 26; g.lineCap = "round";
    [[0, -1], [0, 1], [1, 0], [-1, 0]].forEach(([dx, dy]) => { g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + dx * w * .5, h / 2 + dy * h * .5); g.stroke(); });
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function radialTex(inner = "rgba(255,255,255,1)", mid = "rgba(255,255,255,.35)", size = 128) {
  const c = cv(size, size, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, inner); gr.addColorStop(.45, mid); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function heatTex() {
  const c = cv(256, 256, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "rgba(255,170,80,.75)"); gr.addColorStop(.6, "rgba(255,120,40,.32)"); gr.addColorStop(.9, "rgba(255,110,30,.22)"); gr.addColorStop(.96, "rgba(255,210,120,.55)"); gr.addColorStop(1, "rgba(255,120,30,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.setLineDash([10, 10]); g.strokeStyle = "rgba(255,230,170,.7)"; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, w / 2, w * .465, 0, 6.283); g.stroke();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function padTex() {
  const c = cv(128, 128, (g, w) => {
    const rr = (x, y, s, r) => { g.beginPath(); g.roundRect(x, y, s, s, r); };
    g.fillStyle = "rgba(255,255,255,.28)"; rr(8, 8, 112, 22); g.fill();
    g.lineWidth = 7; g.strokeStyle = "#fff"; g.setLineDash([16, 9]); rr(10, 10, 108, 20); g.stroke();
    g.setLineDash([]); g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,.6)"; rr(26, 26, 76, 12); g.stroke();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// frost crystals around the screen edges (CSS background for the cold vignette)
export function frostDataURL() {
  const r = rnd(11);
  const c = cv(360, 640, (g, w, h) => {
    g.strokeStyle = "rgba(235,248,255,.7)"; g.lineCap = "round";
    const branch = (x, y, a, len, d) => { if (d > 4 || len < 4) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.lineWidth = Math.max(.6, 2.6 - d * .5); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      branch(x2, y2, a + .5 + r() * .3, len * .62, d + 1); branch(x2, y2, a - .5 - r() * .3, len * .62, d + 1); if (r() < .6) branch(x2, y2, a + (r() - .5) * .3, len * .7, d + 1); };
    for (let i = 0; i < 70; i++) {
      const side = i % 4; let x, y, a;
      if (side === 0) { x = r() * w; y = 0; a = Math.PI / 2; } else if (side === 1) { x = r() * w; y = h; a = -Math.PI / 2; } else if (side === 2) { x = 0; y = r() * h; a = 0; } else { x = w; y = r() * h; a = Math.PI; }
      branch(x, y, a + (r() - .5) * .9, 14 + r() * 26, 0);
    }
    const gr = g.createRadialGradient(w / 2, h / 2, w * .3, w / 2, h / 2, h * .6); gr.addColorStop(0, "rgba(220,240,255,0)"); gr.addColorStop(1, "rgba(220,240,255,.55)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  return c.toDataURL();
}
