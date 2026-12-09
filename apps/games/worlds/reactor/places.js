// The level: Ward 1's plate, the platform and station, the reactor grounds, the walkway over the undercity,
// and the reactor's levels going down to the core. Coordinates are meters; y is up; the plate surface is y = 0.
import { POSTERS, routeMap, departures, alarmScreens, clockFace } from "./art.js";

export function buildPlaces(K) {
  const { M, B, W, THREE, rng, label } = K;
  const H = {}; // handles for main.js
  const PI = Math.PI;

  // ============================================================ the plate, the city and the undercity
  B.box(-260, -5, -150, 52, 0, 150, M.concrete, { s: 6 });
  B.box(30, -5, -230, 120, 0, -58, M.concrete, { s: 6 });
  B.box(30, -5, 74, 118, 0, 230, M.concrete, { s: 6 });
  for (let z = -140; z <= 140; z += 14) B.box(44, -9, z, 52, -5, z + 1.2, M.dark, { solid: false, tag: "far" });
  for (const x of [20, 0, -40, -80]) B.box(x, -9, -150, x + 1.5, -5, 150, M.dark, { solid: false, tag: "far" });

  const r = rng(42), towers = [];
  const keep = [[-64, -16, 58, 40], [-262, -6, 0, 13]];
  const clear = (x0, z0, x1, z1) => !keep.some(([a, b, c, d]) => x0 < c && x1 > a && z0 < d && z1 > b) && !towers.some(([a, b, c, d]) => x0 < c + 2 && x1 > a - 2 && z0 < d + 2 && z1 > b - 2);
  for (let i = 0; i < 400 && towers.length < 120; i++) {
    const w = 9 + r() * 16, d = 9 + r() * 16, x = -250 + r() * 290, z = -140 + r() * 280;
    if (!clear(x, z, x + w, z + d)) continue;
    towers.push([x, z, x + w, z + d]);
    const h = 12 + r() * r() * 60 + (Math.hypot(x + 100, z) < 90 ? 10 : 0);
    B.box(x, 0, z, x + w, h, z + d, M.tower);
    if (r() < 0.4) B.box(x + w * 0.3, h, z + d * 0.3, x + w * 0.7, h + 2 + r() * 4, z + d * 0.7, M.dark, { solid: false });
  }
  for (let i = 0; i < 26; i++) { // Ward 8 and the north district, across the crossing walkway
    const x = 34 + r() * 70, w = 8 + r() * 12, north = i % 2, z = north ? -220 + r() * 140 : 82 + r() * 130;
    B.box(x, 0, z, x + w, 14 + r() * 40, z + 8 + r() * 12, M.tower);
  }
  B.box(-500, -152, -500, 600, -150, 500, M.gravel, { solid: false, tag: "far", smooth: true });
  for (let i = 0; i < 150; i++) {
    const x = -380 + r() * 820, z = -380 + r() * 760, w = 8 + r() * 22, d = 8 + r() * 22, h = 10 + r() * 45;
    if (x > 50 && x < 230 && z > -60 && z < 80 && h > 30) continue;
    B.box(x, -150, z, x + w, -150 + h, z + d, M.under, { solid: false, tag: "far" });
  }
  for (const [x, z] of [[-40, -70], [-150, 60], [-110, -110], [10, 110], [-210, -20], [70, -150], [70, 160]]) B.cyl(x, -150, z, 7, 145, M.dark, { tag: "far" });
  // lit smog hanging over the undercity, seen through the gap under the walkway
  const smogTex = K.softDot(128, "rgba(255,170,90,0.55)", "rgba(255,120,60,0)");
  for (const [x, z, s, y] of [[76, 10, 260, -105], [10, -60, 300, -112], [200, 40, 320, -118], [-120, 60, 320, -110]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: smogTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.55 }));
    m.rotation.x = -PI / 2; m.position.set(x, y, z); W.scene.add(m);
  }

  // ============================================================ track, train and Platform W1-04
  B.box(-120, -0.05, -3.2, -6, 0.08, 1.7, M.gravel, { solid: false });
  for (let x = -119.6; x < -6.4; x += 0.8) B.box(x, 0.08, -1.3, x + 0.25, 0.18, 1.3, M.wood, { solid: false });
  for (const z of [-0.8, 0.8]) B.box(-120, 0.18, z - 0.05, -6.2, 0.3, z + 0.05, M.rail, { solid: false });
  B.box(-6.4, 0, -1.5, -6, 1.2, 1.5, M.hazard);
  B.box(-6, 0, -3.4, -5.6, 6, 2, M.dark);
  // the tunnel the train comes out of
  B.box(-120, 0, -14, -80, 22, -3.2, M.tower); B.box(-120, 0, 1.7, -80, 22, 14, M.tower); B.box(-120, 4.8, -3.2, -80, 22, 1.7, M.tower);
  B.box(-80.4, 0, -3.2, -80, 4.8, 1.7, M.black, { solid: false });
  W.addCollider(-79.6, 0, -3.2, -79.2, 6, 1.7);
  K.wallRun("x", -3.4, -3.2, -80, -6, 0, 2.6, M.grate); // fence on the far side of the tracks

  B.box(-54, 0, 1.7, -10, 1.1, 9.4, M.concrete);
  B.box(-54, 1.1, 1.7, -10, 1.13, 2.2, M.hazard, { solid: false });
  B.box(-10, 0, 1.7, -8, 1.1, 3.5, M.concrete); B.box(-10, 0, 8.5, -8, 1.1, 9.4, M.concrete);
  for (let i = 0; i < 4; i++) B.box(-10 + i * 0.5, 0, 3.5, -9.5 + i * 0.5, 1.1 - (i + 1) * 0.275 + 0.02, 8.5, M.concrete, { vs: 0.25 });
  B.box(-54, 0, 9.4, -8, 5.2, 9.8, M.metal);
  B.box(-54.4, 0, 1.7, -54, 5.2, 9.8, M.metal);
  for (let x = -50; x < -12; x += 6) { B.box(x, 1.1, 9.25, x + 3.2, 3.6, 9.4, M.grate, { solid: false }); B.box(x - 0.1, 1.1, 9.2, x, 3.7, 9.4, M.steel, { solid: false }); B.box(x + 3.2, 1.1, 9.2, x + 3.3, 3.7, 9.4, M.steel, { solid: false }); }
  K.sign(label("W1-04", { w: 512, h: 192, bg: "#2a2622", fg: "#f2efe8", font: "bold 150px 'Arial Narrow', Arial" }), -32, 4.2, 9.38, 4.2, 1.6, "-z", 0.25);
  B.box(-54, 5.2, 3.2, -8, 5.5, 9.8, M.dark, { tag: "roof" });
  for (let x = -48; x < -10; x += 9) K.lamp(x, 5.1, 6, 0xffd9a0, 22, 12);
  for (let x = -46; x < -10; x += 12) { B.box(x, 1.1, 8.6, x + 2.4, 1.55, 9.2, M.wood, { solid: true }); }

  // the stolen train (moved during the arrival cinematic), built as a voxel object
  const train = new THREE.Group(); W.scene.add(train); H.train = train;
  const trainParts = [];
  const tb = (x0, y0, z0, x1, y1, z1, mat) => trainParts.push({ box: [x0, y0, z0, x1, y1, z1], mat });
  const winM = W.mat({ color: 0x111111, emissive: 0xffc890, ei: 0.7 });
  for (let i = 0; i < 3; i++) {
    const x0 = -49.2 + i * 12.4, x1 = x0 + 12;
    tb(x0, 0.35, -1.5, x1, 1.0, 1.5, M.black);
    tb(x0, 1.0, -1.5, x1, 3.9, 1.5, M.trainBody);
    tb(x0 + 0.2, 3.9, -1.3, x1 - 0.2, 4.2, 1.3, M.dark);
    tb(x0, 1.6, -1.52, x1, 1.8, 1.52, M.trainStripe);
    for (let k = 0; k < 4; k++) tb(x0 + 0.8 + k * 2.9, 2.2, -1.53, x0 + 2.6 + k * 2.9, 3.2, 1.53, winM);
    tb(x0 + 5.2, 1.1, 1.51, x0 + 6.8, 3.6, 1.56, M.dark);
    for (const bx of [x0 + 2, x1 - 2]) tb(bx - 1, 0.1, -1.2, bx + 1, 0.5, 1.2, M.dark);
    W.addCollider(x0, 0, -1.5, x1, 4.2, 1.5);
  }
  tb(-12.4, 2.4, -1, -12.15, 3.4, 1, winM);
  train.add(W.vox ? W.vox.compose(trainParts, { vs: 0.25 }) : new THREE.Group());
  H.trainLight = W.light(-11, 2.5, 0, 0xfff0d0, 0, 18);

  // ============================================================ Northgate Station
  K.room(-8, 0.02, 2, 18, 6, 24, { floor: M.tiles, wall: M.dark, ceil: M.dark, open: { w: [[4, 8, 3.2]], e: [[12, 15, 3.2]] } });
  K.sign(label("NORTHGATE", { w: 512, h: 128, bg: "#0e1a16", fg: "#3cf0a8", font: "bold 86px 'Arial Narrow', Arial" }), -8.05, 4.3, 6, 4.4, 1.1, "-x", 1.2);
  for (const [a, b] of [[2.4, 5], [6.2, 9], [10.2, 13], [14.2, 21]]) B.box(2, 0.02, a, 2.4, 1.05, b, M.steel);
  for (const z of [5.6, 9.6, 13.6]) B.box(2.1, 0.85, z - 0.5, 2.3, 0.92, z + 0.5, M.red, { solid: false });
  for (const z of [11, 14, 17]) { B.box(-7.6, 0.02, z - 0.5, -6.9, 1.5, z + 0.5, M.steel); B.box(-6.89, 1.0, z - 0.3, -6.88, 1.35, z + 0.3, M.screen, { solid: false }); }
  K.sign(departures(), -1.5, 4.0, 2.42, 4.6, 1.15, "+z", 1.3);
  [0x8a1e1e, 0x1e4a8a, 0x1e8a5a].forEach((c, i) => {
    const x = 4.4 + i * 1.5, m = W.mat({ color: c, metal: 0.3, rough: 0.5 });
    B.box(x, 0.02, 2.4, x + 1.2, 2.1, 3.3, m);
    B.box(x + 0.15, 0.7, 3.3, x + 1.05, 1.9, 3.32, M.vend, { solid: false });
    W.light(x + 0.6, 1.3, 4, [0xff8080, 0x80b0ff, 0x80ffc0][i], 8, 5);
  });
  POSTERS.forEach((p, i) => K.sign(p(), -7.58, 2.3, 9 + i * 2.6, 1.4, 2.1, "+x", 0.35));
  K.sign(routeMap(), -5.4, 2.2, 23.58, 3.6, 2.25, "-z", 0.45);
  for (const [x, z] of [[-3, 6], [-3, 15], [7, 6], [7, 13]]) K.lamp(x, 5.95, z, 0xe8f4ff, 26, 12, M.white);
  // the unfinished upper level
  B.box(4, 3.2, 16, 17.6, 3.5, 23.6, M.wood);
  for (let i = 0; i < 14; i++) B.box(-3 + i * 0.5, 0.02, 21, 4, 0.02 + (i + 1) * 0.248, 23.6, M.wood, { vs: 0.25 });
  K.rail("x", 16.05, 4, 17.6, 3.5); K.rail("z", 4.05, 16, 21, 3.5);
  for (const [x, z] of [[4.2, 16.2], [10, 16.2], [17.2, 16.2]]) B.box(x - 0.15, 0.02, z - 0.15, x + 0.15, 3.2, z + 0.15, M.steel);
  for (let x = 6; x < 17; x += 3) { B.box(x, 3.5, 22.6, x + 0.08, 5.9, 22.68, M.steel, { solid: false }); B.box(x, 5, 17, x + 0.08, 5.08, 23, M.steel, { solid: false }); }
  B.geo(new THREE.PlaneGeometry(9, 2.2), M.tarp, { pos: [11, 4.7, 22.5], rot: [0, 0, 0] });
  B.box(12, 3.5, 18, 14.6, 4.1, 19.2, M.wood); B.box(7, 3.5, 20, 8, 4.3, 21, M.concrete);
  K.lamp(14, 4.4, 20, 0xffb060, 10, 7, M.amber, (t) => 0.8 + 0.2 * Math.sin(t * 13) * Math.sin(t * 3.1));
  // breakroom
  K.wallRun("z", 10, 10.3, 2.4, 10.3, 0.02, 6, M.dark, [[6, 7.4, 2.4]]);
  K.wallRun("x", 10, 10.3, 10.3, 17.6, 0.02, 6, M.dark);
  H.lockerDoors = [];
  for (let i = 0; i < 6; i++) {
    const z = 2.6 + i * 1.15;
    B.box(17, 0.02, z, 17.6, 2.1, z + 1.1, M.locker);
    B.box(16.97, 0.05, z + 0.04, 17, 2.05, z + 1.06, M.trim, { solid: false });
  }
  B.box(12.5, 0.02, 4.5, 14.5, 0.8, 6.5, M.wood); B.box(12, 0.02, 3.7, 12.4, 0.5, 4.1, M.steel); B.box(14.6, 0.02, 6.9, 15, 0.5, 7.3, M.steel);
  K.lamp(14, 5.95, 6, 0xfff2d0, 16, 9, M.white);

  // ============================================================ Reactor Grounds
  B.box(18, -0.1, -12, 52, 0.02, 34, M.stone);
  B.box(18, 0.02, -12.4, 52.4, 5, -12, M.metal);
  K.wallRun("x", 34, 34.4, 18, 52.4, 0.02, 5, M.metal, [[30, 33, 3.4]]);
  K.wallRun("z", 52, 52.4, -12, 34, 0.02, 5, M.metal, [[8.5, 11.5, 4.2]]);
  B.box(18, 0.02, -12, 18.4, 5, 2, M.metal); B.box(18, 0.02, 24, 18.4, 5, 34, M.metal);
  for (const [x, z, w, d] of [[22, -10, 4, 3.5], [38, -10.5, 5, 3], [22, 28, 4, 4.5], [46, -6, 4, 4], [24, 18, 3, 3]]) {
    B.box(x, 0.02, z, x + w, 2.8, z + d, M.metal);
    B.box(x - 0.2, 2.8, z - 0.2, x + w + 0.2, 3.0, z + d + 0.2, M.dark);
    K.lamp(x + w / 2, 2.6, z + d + 0.35, 0xffc070, 18, 9);
  }
  for (let x = 20; x < 52; x += 4) { B.box(x, 0.02, -11.6, x + 0.25, 7, -11.35, M.steel, { solid: false }); }
  B.box(20, 6.8, -11.6, 52, 7.05, -11.3, M.steel, { solid: false });
  for (const y of [1.2, 2.2]) B.cyl(18.4, y, -11.0, 0.35, 33.6, M.pipe, { axis: "x", seg: 10 });
  B.cyl(18.4, 3.6, -10.4, 0.6, 33.6, M.rust, { axis: "x", seg: 12 });
  // the alarm screen
  for (const x of [25.2, 32.6]) B.box(x, 0.02, -6.4, x + 0.3, 6.8, -6.1, M.steel);
  B.box(25.2, 6.5, -6.4, 32.9, 6.8, -6.1, M.steel, { solid: false });
  const [intr, warn] = alarmScreens();
  H.screen = K.sign(intr, 29.05, 4.6, -6.05, 6.6, 3.3, "+z", 1.4);
  H.screenTex = [intr, warn];
  W.light(29, 4, -3, 0xff4030, 26, 12, (t) => (Math.floor(t / 0.7) % 2 ? 0.55 : 1));
  // bunker and clock tower
  B.box(31, 0.02, 5, 39, 3.5, 13, M.dark);
  B.box(33.5, 3.5, 7.5, 36.5, 16, 10.5, M.metal);
  B.box(33, 16, 7, 37, 16.6, 11, M.dark); B.box(34.2, 16.6, 8.2, 35.8, 19, 9.8, M.steel);
  B.box(34.8, 19, 8.8, 35.2, 19.4, 9.2, M.red, { solid: false });
  H.beacon = W.light(35, 19.6, 9, 0xff2020, 40, 30, (t) => (Math.sin(t * 3) > 0.6 ? 1 : 0.1));
  const clock = clockFace(); H.clock = clock;
  for (const [x, z, f] of [[32.98, 9, "-x"], [37.02, 9, "+x"], [35, 6.98, "-z"], [35, 11.02, "+z"]]) K.sign(clock.tex, x, 13.6, z, 2.5, 2.5, f, 0.35);
  K.lamp(35, 3.4, 13.4, 0xffc070, 20, 10);
  // drone deployment rack against the south wall
  B.box(41.5, 0.02, 32.4, 48.5, 0.3, 34, M.dark);
  for (const x of [41.5, 44, 46.3, 48.3]) B.box(x, 0.3, 32.6, x + 0.2, 3.6, 33.8, M.steel);
  B.box(41.5, 3.6, 32.6, 48.5, 3.85, 33.8, M.steel);
  K.lamp(45, 3.7, 31.4, 0x80c0ff, 14, 8, M.white);
  // tall corridor to the walkway gate
  B.box(44, 0.02, 7.5, 52, 8, 7.8, M.metal); B.box(44, 0.02, 12.2, 52, 8, 12.5, M.metal);
  B.box(44, 8, 7.5, 52, 8.3, 12.5, M.dark, { tag: "roof" });
  K.lamp(47, 7.9, 10, 0xfff0d0, 20, 10, M.white);
  B.box(51.2, 1.0, 11.9, 51.8, 1.8, 12.2, M.steel); B.box(51.3, 1.2, 11.88, 51.7, 1.6, 11.9, M.red, { solid: false });
  H.gate = K.door(52, 0.02, 8.5, 52.4, 4.2, 11.5, M.hazard, [0, 1, 0], { locked: true, speed: 0.6 });
  K.sign(label("AUTHORIZED PERSONNEL ONLY", { w: 768, h: 96, bg: "#1a1a1a", fg: "#ffc23a", font: "bold 52px 'Arial Narrow', Arial" }), 51.95, 5.4, 10, 4, 0.5, "-x", 0.6);
  B.box(30, 0.02, 34, 33, 3.4, 34.3, M.dark);
  K.sign(label("WARD 8", { w: 256, h: 96, bg: "#1a1a1a", fg: "#e9efe9", font: "bold 60px 'Arial Narrow', Arial" }), 31.5, 3.9, 33.95, 1.6, 0.6, "-z", 0.5);
  K.lamp(31.5, 4.6, 33.4, 0xffc070, 14, 8);

  // ============================================================ walkway over the undercity
  B.box(52.4, -0.25, 8.5, 96, 0.02, 11.5, M.grate, { s: 1 });
  B.box(74.5, -0.25, -58, 77.5, 0.02, 74, M.grate, { s: 1 });
  K.rail("x", 8.45, 52.4, 74.5, 0.02); K.rail("x", 8.45, 77.5, 96, 0.02);
  K.rail("x", 11.55, 52.4, 74.5, 0.02); K.rail("x", 11.55, 77.5, 96, 0.02);
  K.rail("z", 74.45, -58, 8.5, 0.02); K.rail("z", 74.45, 11.5, 74, 0.02);
  K.rail("z", 77.55, -58, 8.5, 0.02); K.rail("z", 77.55, 11.5, 74, 0.02);
  for (let x = 54; x < 96; x += 4) B.box(x, -1.5, 8.5, x + 0.25, -0.25, 11.5, M.dark, { solid: false });
  B.box(52.4, -1.7, 9.7, 96, -1.5, 10.3, M.dark, { solid: false });
  for (let z = -56; z < 74; z += 4) B.box(74.5, -1.5, z, 77.5, -0.25, z + 0.25, M.dark, { solid: false });
  B.box(75.7, -1.7, -58, 76.3, -1.5, 74, M.dark, { solid: false });
  for (let x = 58; x < 96; x += 12) { B.box(x, 0.02, 11.5, x + 0.15, 4, 11.65, M.steel, { solid: false }); K.lamp(x + 0.1, 4.1, 10.9, 0xffd090, 18, 12); }
  for (const z of [-48, 64]) {
    B.box(74.5, 0.02, z, 77.5, 1.2, z + 0.6, M.hazard);
    W.addCollider(74.5, 0.02, z, 77.5, 4, z + 0.6);
  }
  K.sign(label("WARD 1 · NORTH", { w: 512, h: 96, bg: "#14201c", fg: "#e9efe9", font: "bold 54px 'Arial Narrow', Arial" }), 76, 2.2, -47.38, 2.8, 0.55, "+z", 0.5);
  K.sign(label("WARD 8", { w: 512, h: 96, bg: "#14201c", fg: "#e9efe9", font: "bold 54px 'Arial Narrow', Arial" }), 76, 2.2, 63.98, 2.8, 0.55, "-z", 0.5);

  // ============================================================ the reactor, outside
  const C = { x: 162, z: 10 }, R = 62, N = 40;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * PI * 2, x = C.x + Math.cos(a) * R, z = C.z + Math.sin(a) * R, w = (2 * PI * R) / N + 0.5;
    const put = (y0, y1) => B.geo(new THREE.BoxGeometry(w, y1 - y0, 1.6), M.shell, { pos: [x, (y0 + y1) / 2, z], rot: [0, -a - PI / 2, 0], tag: "shell" });
    if (k === N / 2) { put(-140, -0.5); put(7.5, 34); } else put(-140, 34);
    if (k % 2 && Math.abs(k - N / 2) > 1) B.geo(new THREE.BoxGeometry(0.35, 70, 0.2), M.seam, { pos: [C.x + Math.cos(a) * (R + 0.85), -10, C.z + Math.sin(a) * (R + 0.85)], rot: [0, -a - PI / 2, 0], tag: "shell" });
  }
  for (const y of [12, 26]) B.geo(new THREE.CylinderGeometry(62.95, 62.95, 1.4, 48, 1, true), M.dark, { pos: [C.x, y, C.z], tag: "shell" });
  B.geo(new THREE.CylinderGeometry(63, 63, 2, 48), M.dark, { pos: [C.x, 35, C.z], tag: "shell" });
  B.geo(new THREE.CylinderGeometry(28, 38, 8, 32), M.shell, { pos: [C.x, 40, C.z], tag: "shell" });
  B.geo(new THREE.CylinderGeometry(38.6, 38.6, 0.8, 32, 1, true), M.seam, { pos: [C.x, 36.5, C.z], tag: "shell" });
  H.stackTops = [];
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + (k * PI) / 2, x = C.x + Math.cos(a) * 46, z = C.z + Math.sin(a) * 46;
    B.geo(new THREE.CylinderGeometry(4.2, 5, 40, 16), M.shell, { pos: [x, 56, z], tag: "shell" });
    B.geo(new THREE.CylinderGeometry(4.35, 4.35, 1, 16, 1, true), M.seam, { pos: [x, 73, z], tag: "shell" });
    B.box(x - 0.3, 76, z - 0.3, x + 0.3, 76.6, z + 0.3, M.red, { solid: false, tag: "shell" });
    H.stackTops.push([x, 77, z]);
  }
  for (const deg of [150, 205, 125, 235]) { const a = (deg * PI) / 180; B.cyl(C.x + Math.cos(a) * (R + 2.4), -100, C.z + Math.sin(a) * (R + 2.4), 1.6, 134, M.pipe, { tag: "shell", seg: 10 }); }
  // gatehouse into the reactor
  B.box(96, -0.5, 4, 104.4, 7.5, 8.5, M.dark); B.box(96, -0.5, 11.5, 104.4, 7.5, 16, M.dark);
  B.box(96, 4.2, 8.5, 104.4, 7.5, 11.5, M.dark);
  B.box(96, -0.25, 8.5, 104.4, 0.02, 11.5, M.grate, { s: 1 });
  B.box(95.6, 4.2, 8.2, 96, 4.5, 11.8, M.hazard, { solid: false });
  K.sign(label("HALCYON · ICHOR REACTOR 1", { w: 1024, h: 128, bg: "#0b1512", fg: "#3cf0a8", font: "bold 76px 'Arial Narrow', Arial" }), 95.95, 5.9, 10, 7, 0.9, "-x", 1.1);
  K.lamp(97, 4.1, 10, 0x9fffe0, 24, 10, M.ichor);

  // ============================================================ Reactor Entrance (y = 0)
  const shaft = [130, -5, 135, 0];
  K.room(104, 0.02, -6, 136, 6, 26, { floor: M.dark, wall: M.metal, ceil: M.dark, open: { w: [[8.5, 11.5, 4.2]] }, hole: shaft });
  K.wallRun("z", 116, 116.4, -5.6, 25.6, 0.02, 6, M.metal, [[9, 12, 3.2]]);
  K.wallRun("z", 126, 126.4, -5.6, 6, 0.02, 6, M.metal, [[1, 4, 3.2]]);
  K.wallRun("x", 6, 6.4, 126.4, 135.6, 0.02, 6, M.metal);
  H.door1 = K.door(116, 0.02, 9, 116.4, 3.2, 12, M.dark, [0, 0, 1], { locked: true });
  H.door2 = K.door(126, 0.02, 1, 126.4, 3.2, 4, M.dark, [0, 0, 1], { locked: true });
  for (const [x, z] of [[115.4, 13], [125.4, 5]]) { B.box(x - 0.3, 0.02, z - 0.3, x + 0.3, 1.3, z + 0.3, M.steel); B.box(x - 0.25, 1.3, z - 0.32, x + 0.25, 1.6, z - 0.3, M.screen, { solid: false }); }
  for (let z = -4; z < 26; z += 5) { B.cyl(104.4, 5.2, z, 0.35, 31.2, M.pipe, { axis: "x" }); }
  for (const [x0, z0, x1, z1] of [[118, 16, 123, 21], [118, -4, 122, 2], [128, 12, 134, 18], [106, 18, 110, 24]]) {
    B.box(x0, 0.02, z0, x1, 2.6, z1, M.rust);
    B.box(x0 + 0.3, 2.6, z0 + 0.3, x1 - 0.3, 3.0, z1 - 0.3, M.dark);
    B.box(x0 - 0.02, 1.2, z0 + 0.6, x0, 1.8, z1 - 0.6, M.screen, { solid: false });
    B.cyl((x0 + x1) / 2, 3.0, (z0 + z1) / 2, 0.5, 3, M.pipe);
  }
  B.box(105.2, 0.02, 1.6, 106.2, 1.2, 3.4, M.steel); B.box(106.2, 1.0, 1.8, 106.22, 1.5, 3.2, M.screen, { solid: false });
  for (const [x, z] of [[109, 0], [109, 20], [121, 9], [121, 22], [131, 2.5], [131, 20]]) K.lamp(x, 5.95, z, 0xffe0b0, 24, 12);
  // elevator shaft walls (entrance down to utility)
  B.box(130, -20, -5.4, 135.4, 6, -5, M.dark); B.box(130, -20, 0, 135.4, 6, 0.4, M.dark); B.box(135, -20, -5, 135.4, 6, 0, M.dark);
  B.box(129.6, -14, -5, 130, -0.4, 0, M.dark); B.box(129.6, 3.4, -5, 130, 6, 0, M.dark); B.box(129.6, -17, -5, 130, -14, 0, M.dark);
  H.shaftGateTop = W.addCollider(129.5, 0.02, -5, 129.9, 3, 0);
  H.shaftGateBot = W.addCollider(129.5, -20, -5, 129.9, -17, 0);
  // the elevator car, as a voxel object
  const car = new THREE.Group(); W.scene.add(car); H.car = car;
  const carParts = [];
  const cb = (x0, y0, z0, x1, y1, z1, mat) => carParts.push({ box: [x0, y0, z0, x1, y1, z1], mat });
  cb(130.2, -0.2, -4.8, 134.8, 0, -0.2, M.grate);
  cb(134.6, 0, -4.8, 134.8, 3.2, -0.2, M.metal); cb(130.2, 0, -4.8, 134.8, 3.2, -4.6, M.metal); cb(130.2, 0, -0.4, 134.8, 3.2, -0.2, M.metal);
  cb(130.2, 3.2, -4.8, 134.8, 3.35, -0.2, M.dark);
  cb(130.4, 3.1, -4.4, 134.4, 3.18, -0.6, M.purple);
  for (const z of [-4.55, -0.45]) cb(131, 0.2, z - 0.02, 134, 0.3, z + 0.02, M.purple);
  car.add(W.vox.compose(carParts, { vs: 0.25 }));
  const tor = new THREE.TorusGeometry(0.4, 0.07, 6, 16).toNonIndexed();
  const valve = W.vox.compose([{ geo: tor, mat: M.rust }], { vs: 0.1 }); valve.position.set(134.5, 1.4, -2.5); valve.rotation.y = PI / 2; car.add(valve); H.valve = valve;
  H.carBlink = W.vox.compose([{ box: [134.55, 2.4, -3.4, 134.6, 2.6, -1.6], mat: M.red }], { vs: 0.1 }); car.add(H.carBlink);
  H.carFloor = W.addCollider(130.2, -0.2, -4.8, 134.8, 0.02, -0.2);
  const carLamp = new THREE.Object3D(); carLamp.position.set(132.5, 2.6, -2.5); car.add(carLamp);
  H.carLight = W.light(132.5, 2.6, -2.5, 0xb060ff, 26, 8); H.carLight.obj = carLamp;

  // ============================================================ Utility Access (floor y = -28)
  K.room(118, -28, -8, 160, -14, 30, { floor: M.concrete, wall: M.brick, ceil: M.dark, open: { e: [[12, 16, 3.4]] }, ceilHole: [129.6, -5.4, 135.4, 0.4] });
  B.box(122, -28, -7.6, 138, -20, 4, M.metal);
  for (let i = 0; i < 31; i++) {
    const x = 138 + i * 0.5;
    B.box(x, -28, 0.6, x + 0.5, -20 - (i + 1) * 0.25, 3.6, M.metal, { vs: 0.25 });
    B.box(x, -20 - (i + 1) * 0.25, 0.6, x + 0.06, -20 - (i + 1) * 0.25 + 0.02, 3.6, M.red, { solid: false });
  }
  for (let i = 0; i < 31; i += 6) W.light(138.25 + i * 0.5, -20 - i * 0.25 + 1.4, 2.1, 0xff3020, 20, 8);
  K.rail("x", -7.5, 122, 138, -20); K.rail("z", 122.1, -7.5, 4, -20); K.rail("x", 3.9, 122, 138, -20);
  K.rail("z", 137.9, -7.5, 0.6, -20);
  for (const [x, z] of [[126, -2], [126, 2]]) B.box(x - 1, -20, z - 0.6, x + 1, -19, z + 0.6, M.rust);
  B.cyl(150, -28, 22, 3, 10, M.metal, { solid: true, seg: 16 });
  B.box(149.6, -28, 18.9, 150.4, -18, 19.0, M.steel, { solid: false });
  K.rail("x", 19.1, 147.2, 152.8, -18, { h: 0.9 });
  K.lamp(150, -17.2, 22, 0xffc070, 10, 8);
  for (const z of [26, 22]) B.cyl(118.4, -23 + (26 - z) * 0.5, z, 0.9, 41.2, M.pipe, { axis: "x", seg: 12 });
  for (const x of [124, 140, 156]) B.cyl(x, -28, 28.6, 0.7, 14, M.rust, { seg: 10 });
  B.cyl(118.4, -16, -2, 1.2, 41.2, M.rust, { axis: "x", seg: 12 });
  B.box(120.6, -28, 24.4, 123.4, -26.6, 27, M.wood);
  B.box(120.55, -27.6, 24.35, 123.45, -27.2, 27.05, M.hazard, { solid: false });
  for (const [x, z] of [[128, 12], [128, 24], [144, -4], [154, 10], [140, 22], [130, 0]]) K.lamp(x, -14.1, z, 0xffb090, 46, 18);
  H.utilDoor = K.door(159.6, -28, 12, 160.4, -24.6, 16, M.hazard, [0, 1, 0], { auto: true });
  K.sign(label("ICHOR STORAGE", { w: 512, h: 96, bg: "#0b1512", fg: "#3cf0a8", font: "bold 60px 'Arial Narrow', Arial" }), 159.55, -23.6, 14, 3, 0.6, "-x", 1);

  // ============================================================ Ichor Storage (floor y = -28)
  K.room(160, -28, -2, 198, -10, 28, { floor: M.grate, wall: M.dark, ceil: M.dark, open: { w: [[12, 16, 3.4]] } });
  for (const x of [166, 178, 190]) B.cyl(x, -15, -1.6, 2.6, 29.2, M.pipe, { axis: "z", seg: 16 });
  B.cyl(160.4, -12.5, 6, 2, 37.2, M.rust, { axis: "x", seg: 14 }); B.cyl(160.4, -12.5, 22, 2, 37.2, M.rust, { axis: "x", seg: 14 });
  for (const [x, z] of [[162.6, 2], [162.6, 25], [195.4, 2]]) B.cyl(x, -28, z, 1.6, 18, M.pipe, { solid: true, seg: 14 });
  H.vents = [];
  for (const [x, z] of [[171, 5], [171, 21], [183, 5], [183, 22]]) {
    B.cyl(x, -28, z, 1.7, 0.35, M.dark, { seg: 16 });
    B.cyl(x, -27.64, z, 1.3, 0.02, M.grate, { seg: 16 });
    W.light(x, -26, z, 0x40ffb0, 18, 9);
    H.vents.push([x, -27.4, z]);
  }
  H.fans = [];
  for (const z of [7, 21]) {
    B.cyl(197.6, -19, z, 4.4, 0.4, M.dark, { axis: "x", seg: 24, open: true });
    const fan = new THREE.Group(); fan.position.set(197.3, -19, z); W.scene.add(fan);
    const blades = [];
    for (let i = 0; i < 5; i++) { const g = new THREE.BoxGeometry(0.2, 3.9, 1.1).toNonIndexed(); g.translate(0, 1.95, 0); g.rotateY(0.35); g.rotateX((i * 2 * PI) / 5); blades.push({ geo: g, mat: M.steel }); }
    fan.add(W.vox.compose(blades, { vs: 0.2 }));
    H.fans.push(fan);
  }
  B.box(188, -28, 10, 191, -27.85, 13, M.hazard, { solid: false });
  B.box(188.6, -27.84, 10.6, 190.4, -27.8, 12.4, M.black, { solid: false });
  for (const [x, z] of [[166, 8], [166, 20], [178, 14], [190, 4], [190, 24]]) K.lamp(x, -10.1, z, 0xd8ffe8, 22, 14, M.white);

  // ============================================================ The Core (floor y = -48)
  K.room(172, -48, -10, 216, -32, 34, { floor: M.grate, wall: M.dark, ceil: M.dark });
  const P = { x: 194, z: 12 }; H.pool = P;
  B.cyl(P.x, -48, P.z, 8.6, 1.0, M.steel, { seg: 32, solid: true });
  B.cyl(P.x, -32.4, P.z, 4, 0.4, M.dark, { seg: 24, tag: "roof" });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; B.cyl(P.x + Math.cos(a) * 6.5, -47, P.z + Math.sin(a) * 6.5, 0.45, 15, M.pipe, { seg: 8 }); }
  H.poolLight = W.light(P.x, -44, P.z, 0x40ffb0, 70, 30, (t) => 0.85 + 0.15 * Math.sin(t * 2.3));
  B.box(192, -48, -2.4, 196, -46.9, -1, M.steel);
  B.box(192.2, -46.9, -2.2, 195.8, -46.0, -1.9, M.dark); B.box(192.4, -46.6, -1.92, 195.6, -46.1, -1.9, M.screen, { solid: false });
  B.box(172.4, -48, 11, 172.8, -32, 11.2, M.steel, { solid: false }); B.box(172.4, -48, 12.8, 172.8, -32, 13, M.steel, { solid: false });
  for (let y = -47.6; y < -32; y += 0.5) B.box(172.5, y, 11.2, 172.7, y + 0.06, 12.8, M.steel, { solid: false });
  for (const [x, z] of [[178, -6], [210, -6], [178, 30], [210, 30]]) { K.lamp(x, -32.1, z, 0xff3a2a, 22, 14, M.red, (t) => 0.6 + 0.4 * Math.sin(t * 2 + x)); }
  K.sign(label("CORE · LEVEL C", { w: 512, h: 96, bg: "#1a0606", fg: "#ff5a4a", font: "bold 60px 'Arial Narrow', Arial" }), 194, -36, -9.58, 4, 0.75, "+z", 1);
  for (let x = 176; x < 214; x += 6) B.cyl(x, -34, 33.6, 0.5, 0.1, M.pipe, { axis: "z", seg: 8 });
  for (const z of [-6, 30]) B.cyl(172.4, -36, z, 1.0, 43.2, M.pipe, { axis: "x", seg: 12 });

  H.C = C;
  return H;
}
