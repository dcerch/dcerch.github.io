// ICHOR REACTOR ONE: an original Oneshot World for dom 95.
// Inspired by one of my tabletop oneshots. The names, writing, characters, models and art here are original;
// everything you see is drawn in code (three.js + canvas) and every sound is synthesised.
import { World, THREE } from "../engine/engine.js";
import { humanoid, hound, drone, plow, warden } from "../engine/figures.js";
import { makeKit } from "../engine/kit.js";
import { buildPlaces } from "./places.js";
import { PREMISE, PARTY, FOES, ZONES, ENCOUNTERS } from "./story.js";

const PI = Math.PI, EAST = -PI / 2, WEST = PI / 2, NORTH = 0, SOUTH = PI;
const ESCAPE_SECONDS = 180;

const W = new World({
  title: "Ichor Reactor One", party: PARTY, cutaway: ["roof", "shell"], killY: -60,
  fallText: "Kestrel catches the railing just in time. (DM: that's a DEX save.)",
  dmPanel: () => `<p class="ow-muted">Run the night your way. These skip the story ahead or reset it.</p>
    <div class="ow-col">
      <button data-dm="platform">Start on the platform (skip the train)</button>
      <button data-dm="wake">Wake the Stinger Warden</button>
      <button data-dm="timer">Start the escape timer</button>
      <button data-dm="boom">Detonate the reactor now</button>
      <button data-dm="markers">${markersOn ? "Hide" : "Show"} the floating markers</button>
      <button data-dm="reset">Reset the world</button>
    </div>`,
  dmAction: (a) => DM[a] && DM[a](),
});
let markersOn = true;
W.scene.background = new THREE.Color(0x0a1311);
W.fogDensity = 0.0085;
W.scene.fog = new THREE.FogExp2(0x0b1513, W.fogDensity);

const K = makeKit(W);
const { M } = K;
const H = buildPlaces(K);
const S = { elev: "top", elevMoving: false, carY: 0.02, timer: null, blown: false, wardenAwake: false, wardenDown: false, planted: false, door1: false, door2: false };

// ------------------------------------------------------------------ zones
const Z = (id, b, spawn, labelAt, extra = {}) => W.zoneAdd({ id, b, spawn, label: labelAt, ...ZONES[id], ...extra });
Z("elevator", [129.9, -21, -5, 135, 1, 0], [132.5, 0.02, -2.5, WEST], [132.5, 2, -2.5], { hum: 0.7, indoor: true });
Z("platform", [-56, -1, -3.5, -8, 6, 10], [-26, 1.1, 4.5, EAST], [-30, 6, 5], { hum: 0.3 });
Z("station", [-8, -1, 2, 18, 8, 24], [-4, 0.02, 6, EAST], [5, 7, 13], { hum: 0.3, indoor: true });
Z("grounds", [18, -1, -12.4, 52.4, 22, 34.4], [22, 0.02, 13.5, EAST], [35, 20, 10], { hum: 0.4 });
Z("walkway", [52.4, -3, -60, 104, 9, 76], [56, 0.02, 10, EAST], [75, 5, 10], { hum: 0.45 });
Z("entrance", [104, -1, -6, 136, 7, 26], [107, 0.02, 10, EAST], [120, 7, 10], { hum: 0.65, indoor: true });
Z("utility", [118, -29, -8, 160, -13, 30], [131, -20, 2, EAST], [140, -13, 11], { hum: 0.8, indoor: true });
Z("storage", [160, -29, -2, 198, -9, 28], [164, -28, 14, EAST], [179, -9, 13], { hum: 0.95, indoor: true });
Z("core", [172, -49, -10, 216, -31, 34], [175, -48, 12, EAST], [194, -31, 12], { hum: 1.25, indoor: true, onEnter: (first) => first && !S.planted && setTimeout(flashback, 600) });

// ------------------------------------------------------------------ the party
const kestrel = humanoid({ skin: 0xe2b48c, hair: 0x22232a, style: "swept", top: 0x2b3a44, coat: 0x22282d, pants: 0x23262b, boots: 0x15171a, accent: 0x6ef0d0, scarf: 0x1f8f7a, prop: "slab" });
W.scene.add(kestrel.root); W.player = kestrel;
W.follower(humanoid({ skin: 0x6b4428, style: "bald", beard: 0x1a1410, top: 0x4a5a32, pants: 0x3a3326, boots: 0x22180f, build: "big", prop: "rivet", accent: 0x8a5a2a }), "Otis");
W.follower(humanoid({ skin: 0xe8b892, hair: 0x8a3a1e, style: "pony", top: 0xc89a2a, pants: 0x2a2f3a, goggles: true, prop: "satchel", accent: 0x5a3a24 }), "Juno");
W.follower(humanoid({ skin: 0xc68c5e, style: "beanie", hat: 0x2a2a2a, hatBand: 0x3a3a3a, top: 0x2f5f9a, pants: 0x2a2a2a, prop: "tools", accent: 0x6a4a2a }), "Pike");
W.follower(humanoid({ skin: 0xe0a880, style: "cap", hat: 0xd06a20, top: 0x6a4a2e, pants: 0x3a3a3a, build: "round", prop: "pack", accent: 0x8a3a2a }), "Tubbs");

// ------------------------------------------------------------------ foes
const mod = (s) => +(/\(([-+]\d+)\)/.exec(s) || [0, 0])[1];
function foe(kind, fig, x, y, z, yaw, zone, extra = {}) {
  W.actor(fig, x, y, z, yaw);
  const F = FOES[kind];
  const it = W.interact({
    kind: extra.boss ? "boss" : "enemy", zone, label: F.name, pos: fig.root.position, r: extra.r || 3, my: (fig.height || 2) + 0.5, noLabel: extra.noLabel,
    prompt: () => extra.prompt ? extra.prompt() : (it.done ? `${F.name} (down)` : `Size up the ${F.name}`),
    use: () => extra.use ? extra.use() : foeCard(F, fig, it),
  });
  fig.it = it;
  return fig;
}
function foeCard(F, fig, it, more = {}) {
  const revive = it.done && !more.onDown;
  W.card({
    kicker: it.done ? "Defeated" : "Enemy", title: F.name, sub: F.sub, read: F.read, stats: F.stats, abilities: F.abilities, dm: more.dm,
    actions: [
      { label: "Roll initiative", roll: { mod: mod(F.stats.DEX), dc: null } },
      ...(revive ? [{ label: "Back on its feet", fn: () => down(fig, it, false) }] : it.done ? [] : [{ label: more.downLabel || "Mark defeated", primary: true, fn: () => (more.onDown ? more.onDown() : down(fig, it, true)) }]),
    ],
  });
}
function down(fig, it, isDown) {
  it.done = isDown; fig.dead = isDown;
  if (fig.core || fig.machine) {
    if (isDown && W.vox) W.vox.shatterObject(fig.root, { power: 4, up: 5, clumps: fig.machine ? 6 : 2, clumpCell: 0.8, life: 10 });
    else fig.root.visible = !isDown;
  } else { fig.root.rotation.x = isDown ? -PI / 2 : 0; fig.root.position.y += isDown ? 0.25 : -0.25; }
  if (isDown) { W.sound.zap(); W.toast(`${it.label} is down.`); }
}

foe("officer", humanoid({ skin: 0xd9a47c, top: 0x1f2c4a, pants: 0x1a2238, boots: 0x111111, helmet: 0x2a3550, visor: 0xff3030, prop: "rifle", accent: 0x888888 }), -14, 1.1, 5, EAST + PI, "platform");
foe("officer", humanoid({ skin: 0x9a6a48, top: 0x1f2c4a, pants: 0x1a2238, boots: 0x111111, helmet: 0x2a3550, visor: 0xff3030, prop: "rifle", accent: 0x888888 }), -15, 1.1, 7.2, EAST + PI, "platform");
foe("officer", humanoid({ skin: 0xe2b48c, top: 0x1f2c4a, pants: 0x1a2238, boots: 0x111111, helmet: 0x2a3550, visor: 0xff3030, prop: "rifle", accent: 0x888888 }), 27, 0.02, -2.5, WEST, "grounds");
foe("officer", humanoid({ skin: 0xc68c5e, top: 0x1f2c4a, pants: 0x1a2238, boots: 0x111111, helmet: 0x2a3550, visor: 0xff3030, prop: "rifle", accent: 0x888888 }), 28.5, 0.02, -0.8, WEST, "grounds");
foe("hound", hound(), 36, 0.02, 21, WEST + 0.4, "grounds");
foe("drone", drone(), 33, 0.02, 16, WEST, "grounds");
foe("drone", drone(), 42, 0.02, 1, WEST, "grounds");
foe("officer", humanoid({ skin: 0xd9a47c, top: 0x1f2c4a, pants: 0x1a2238, boots: 0x111111, helmet: 0x2a3550, visor: 0xff3030, prop: "rifle", accent: 0x888888 }), 112, 0.02, 21, WEST + 0.6, "entrance");
foe("trooper", humanoid({ skin: 0xd9a47c, top: 0x3a1f1f, coat: 0x2a2a2a, pants: 0x1a1a1a, boots: 0x111111, helmet: 0x3a1f1f, visor: 0xffa020, prop: "claws", build: "big", accent: 0x555555 }), 141, -28, 14, WEST, "utility");
foe("trooper", humanoid({ skin: 0x9a6a48, top: 0x3a1f1f, coat: 0x2a2a2a, pants: 0x1a1a1a, boots: 0x111111, helmet: 0x3a1f1f, visor: 0xffa020, prop: "claws", build: "big", accent: 0x555555 }), 147, -28, 8, WEST + 0.3, "utility");
foe("drone", drone(), 170, -28, 13, WEST, "storage");
foe("drone", drone(), 180, -28, 17, WEST, "storage");

// the Plow Unit patrols the crossing walkway
const plowU = foe("plow", plow(), 76, 0.02, -20, NORTH, "walkway", { r: 4 }); plowU.machine = true;
const plowCol = W.addCollider(0, 0, 0, 0, 0, 0);
let plowDir = 1;
W.every((dt) => {
  const p = plowU.root.position;
  if (!plowU.dead && !W.paused) {
    p.z += plowDir * dt * 2.4;
    if (p.z > 56) plowDir = -1; if (p.z < -40) plowDir = 1;
    plowU.root.rotation.y = plowDir > 0 ? SOUTH : NORTH;
  }
  Object.assign(plowCol, { x0: p.x - 1.4, x1: p.x + 1.4, z0: p.z - 1.8, z1: p.z + 1.8, y0: 0.02, y1: 2.4 });
});

// ------------------------------------------------------------------ special encounters
const E = ENCOUNTERS;
const rackDrone = drone(0xff3030); W.actor(rackDrone, 45, 0.6, 33.1, SOUTH);
const sparks = K.emitter({ at: [45, 2.2, 32.9], box: [0.3, 0.3, 0.3], count: 24, life: 0.5, vel: [0, 1.5, -0.5], spread: 3, gravity: 9, size: 0.35, color: 0xffd080, opacity: 1, additive: true, grow: 0 });
W.interact({
  kind: "item", zone: "grounds", label: "Malfunctioning drone", pos: new THREE.Vector3(45, 0.02, 31.6),
  prompt: () => (W.flags.drone ? null : "Reprogram the twitching drone"),
  use: () => W.card({ ...E.hackDrone, actions: [{ label: "INT check", roll: { mod: E.hackDrone.mod, dc: E.hackDrone.dc }, onResult: (ok) => ok && setTimeout(() => { W.closeCard(); recruitDrone(); }, 900) }, { label: "DM: it works", fn: recruitDrone }] }),
});
function recruitDrone() {
  if (W.flags.drone) return; W.flags.drone = true; sparks.on = false;
  rackDrone.lens.material = new THREE.MeshStandardMaterial({ color: 0x001020, emissive: 0x40b0ff, emissiveIntensity: 3 });
  W.actors.splice(W.actors.indexOf(rackDrone), 1);
  W.follower(rackDrone, "Drone"); W.resetCrumbs();
  W.toast("The drone's lens turns blue. It falls in behind the party.");
  W.sound.blip(990, 0.2);
}

W.interact({
  kind: "item", zone: "station", label: "Staff lockers", pos: new THREE.Vector3(16.4, 0.02, 5.5), my: 2.6,
  prompt: () => (W.flags.uniform ? "Search the lockers (empty)" : "Search the staff lockers"),
  use: () => W.card({ ...E.uniform, actions: W.flags.uniform ? [] : [{ label: "Take the uniform", primary: true, fn: () => { W.flags.uniform = true; W.toast("Pristine Uniform added to the party's gear."); } }] }),
});

const ilse = W.actor(humanoid({ skin: 0xf0c8a8, hair: 0xb8b0a0, style: "pony", top: 0xe8ecea, coat: 0xf2f4f2, pants: 0x3a4048, glasses: true, prop: "clipboard", accent: 0x9aa0a4 }), 108.5, 0.02, 4, EAST - 0.6);
W.interact({
  kind: "npc", zone: "entrance", label: "Dr. Ilse Moraine", pos: ilse.root.position,
  prompt: () => (W.flags.ilse ? "Talk to Dr. Moraine" : "Talk to the scientist"),
  use: () => W.card({ ...E.scientist, actions: W.flags.ilse ? [] : [{ label: "Take the supplies", primary: true, fn: () => { W.flags.ilse = true; W.toast("+4 Tonics, +1 Rally Feather"); } }] }),
});
W.interact({ kind: "lore", zone: "entrance", label: "Duty officer's terminal", pos: new THREE.Vector3(105.7, 0.02, 2.5), prompt: () => "Read the terminal", use: () => W.card(E.emails) });

const lockCard = (door, key, title) => () => {
  if (S[key]) return W.toast("Already open.");
  W.card({
    kicker: "Sealed door", title, read: "The door won't budge. A terminal beside it blinks, waiting for a code.",
    body: ["Crack it with an <b>INT check, DC 12</b>. Pike or Juno can Hack: give them advantage."],
    actions: [
      { label: "INT check", roll: { mod: 2, dc: 12 }, onResult: (ok) => { if (ok) setTimeout(() => { W.closeCard(); openDoor(door, key); }, 900); else W.toast("The code bounces. An alarm somewhere ticks up a notch."); } },
      { label: "DM: open it", fn: () => openDoor(door, key) },
    ],
  });
};
function openDoor(door, key) { S[key] = true; door.locked = false; door.target = 1; W.toast("The terminal chirps. The door grinds open."); }
W.interact({ kind: "door", zone: "entrance", label: "Lobby door terminal", pos: new THREE.Vector3(115.4, 0.02, 13), prompt: () => (S.door1 ? null : "Crack the door code"), use: lockCard(H.door1, "door1", "Machine Room Door") });
W.interact({ kind: "door", zone: "entrance", label: "Elevator room terminal", pos: new THREE.Vector3(125.4, 0.02, 5), prompt: () => (S.door2 ? null : "Crack the door code"), use: lockCard(H.door2, "door2", "Elevator Room Door") });

W.interact({
  kind: "door", zone: "grounds", label: "Walkway gate switch", pos: new THREE.Vector3(51.3, 0.02, 11.4), my: 2.2,
  prompt: () => (W.flags.gate ? null : "Pull the switch"),
  use: () => { W.flags.gate = true; H.gate.locked = false; H.gate.target = 1; W.sound.clank(); W.toast("Somewhere a motor groans. The gate to the walkway rises."); },
});
W.interact({ kind: "lore", zone: "grounds", label: "Ward 8 door", pos: new THREE.Vector3(31.5, 0.02, 33.2), prompt: () => "Try the Ward 8 door", use: () => W.card({ kicker: "Sealed", title: "Door to Ward 8", read: "Heavy, bolted and welded at the seams. Whatever's on the other side, it isn't tonight's problem." }) });

W.interact({
  kind: "item", zone: "utility", label: "Experimental crate", pos: new THREE.Vector3(122, -28, 23.6),
  prompt: () => (W.flags.rail ? "Look in the crate (empty)" : "Open the EXPERIMENTAL crate"),
  use: () => W.card({ ...E.railgun, actions: W.flags.rail ? [] : [{ label: "Take the Rail Cannon", primary: true, fn: () => { W.flags.rail = true; W.toast("Rail Cannon added to the party's gear. It's heavy."); } }] }),
});
W.interact({
  kind: "lore", zone: "utility", label: "Round tower", pos: new THREE.Vector3(150, -28, 18.4), noLabel: true,
  prompt: () => "Climb the round tower",
  use: () => W.fade(() => { W.place(150, -18, 22, NORTH); W.toast("Nothing up here but a good view of the pipes."); }),
});

// ------------------------------------------------------------------ elevator
const carAt = (lvl) => (lvl === "top" ? 0.02 : -20);
function setCar(y) {
  S.carY = y; H.car.position.y = y - 0.02;
  Object.assign(H.carFloor, { y0: y - 0.22, y1: y });
}
setCar(0.02);
function moveCar(to, ride) {
  if (S.elevMoving) return;
  S.elevMoving = true; H.shaftGateTop.on = H.shaftGateBot.on = true;
  const from = S.carY, target = carAt(to), dur = 6;
  let t = 0;
  if (ride) {
    W.P.frozen = true;
    W.place(132.5, from, -2.5, WEST);
    W.followers.forEach((f, i) => { f.root.position.set(131.4 + (i % 2) * 2.2, from, -3.9 + Math.floor(i / 2) * 1.3 + (i > 3 ? 1.4 : 0)); f.root.rotation.y = WEST; });
    W.P.rideY = from;
  }
  W.sound.clank(); W.sound.whoosh();
  const tick = (dt) => {
    t = Math.min(1, t + dt / dur);
    const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const y = from + (target - from) * k;
    setCar(y); H.valve.rotation.z += dt * 3;
    if (ride) { W.P.rideY = y; W.P.pos.y = y; W.followers.forEach((f) => (f.root.position.y = y)); }
    if (t >= 1) {
      S.elev = to; S.elevMoving = false;
      H.shaftGateTop.on = to !== "top"; H.shaftGateBot.on = to !== "bottom";
      if (ride) { W.P.rideY = null; W.P.frozen = false; W.P.safe.copy(W.P.pos); W.crumbs = [W.P.pos.clone()]; }
      W.sound.clank();
      W.updaters.splice(W.updaters.indexOf(tick), 1);
    }
  };
  W.every(tick);
}
H.shaftGateTop.on = false; H.shaftGateBot.on = true;
for (const lvl of ["top", "bottom"]) {
  W.interact({
    kind: "door", zone: lvl === "top" ? "entrance" : "utility", label: lvl === "top" ? "Elevator (down)" : "Elevator (up)", r: 3.8,
    getPos: () => new THREE.Vector3(131.2, carAt(lvl), -2.5), pos: new THREE.Vector3(131.2, carAt(lvl), -2.5), my: 3.6,
    prompt: () => (S.elevMoving ? null : S.elev === lvl ? (lvl === "top" ? "Ride the elevator down" : "Ride the elevator up") : "Call the elevator"),
    use: () => (S.elev === lvl ? moveCar(lvl === "top" ? "bottom" : "top", true) : moveCar(lvl, false)),
  });
}
W.every((dt, t) => { H.carBlink.visible = Math.sin(t * 6) > 0; });

// ladder between storage and the core
W.interact({ kind: "door", zone: "storage", label: "Hatch to the core", pos: new THREE.Vector3(189.5, -28, 11.5), prompt: () => "Climb down to the core", use: () => W.fade(() => W.place(175, -48, 12, EAST)) });
W.interact({ kind: "door", zone: "core", label: "Ladder up", pos: new THREE.Vector3(173.4, -48, 12), prompt: () => "Climb up to storage", use: () => W.fade(() => W.place(187, -28, 11.5, WEST)) });

// ------------------------------------------------------------------ the core: pool, column, Warden
const poolMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uPower: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float uTime; uniform float uPower; varying vec2 vUv;
    void main(){ vec2 p = vUv - 0.5; float r = length(p); float a = atan(p.y, p.x);
      float s = sin(a * 5.0 + uTime * 1.3 - r * 22.0) * 0.5 + 0.5; float s2 = sin(a * 3.0 - uTime * 0.9 + r * 14.0) * 0.5 + 0.5;
      vec3 c = mix(vec3(0.05, 0.9, 0.55), vec3(0.75, 1.0, 0.9), pow(s * s2, 3.0));
      gl_FragColor = vec4(c * (1.9 - r * 2.2) * uPower, 1.0); }`,
});
const pool = new THREE.Mesh(new THREE.CircleGeometry(8, 48), poolMat);
pool.rotation.x = -PI / 2; pool.position.set(H.pool.x, -47.15, H.pool.z); W.scene.add(pool);
const colMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uPower: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float uTime; uniform float uPower; varying vec2 vUv;
    void main(){ float b = pow(sin((vUv.y * 9.0 - uTime * 1.6) * 3.14159) * 0.5 + 0.5, 6.0); float edge = sin(vUv.x * 6.28318 * 3.0 + uTime) * 0.15 + 0.85;
      gl_FragColor = vec4(vec3(0.25, 1.0, 0.7) * (0.18 + b * 0.9) * edge * uPower, 0.4 * uPower); }`,
});
const column = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 15, 24, 1, true), colMat);
column.position.set(H.pool.x, -39.6, H.pool.z); W.scene.add(column);
const coreRod = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 15, 12), M.seam); coreRod.position.copy(column.position); W.scene.add(coreRod);
const rings = [0, 1, 2].map((i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(4 + i * 0.6, 0.12, 6, 40), M.ichor); t.position.set(H.pool.x, -44 + i * 3.4, H.pool.z); W.scene.add(t); return t; });
const motes = K.emitter({ at: [H.pool.x, -46.5, H.pool.z], box: [12, 0.5, 12], count: 90, life: 5, vel: [0, 2.2, 0], spread: 0.6, size: 0.25, color: 0x7affc8, opacity: 0.9, additive: true, grow: 0.3 });
W.every((dt, t) => {
  poolMat.uniforms.uTime.value = t; colMat.uniforms.uTime.value = t;
  rings.forEach((r, i) => { r.rotation.x = PI / 2 + Math.sin(t * 0.7 + i) * 0.25; r.rotation.y = t * (0.3 + i * 0.15); });
});

const wd = warden();
foe("warden", wd, H.pool.x, -48, 27, PI / 2, "core", {
  boss: true, r: 7.5, noLabel: false,
  prompt: () => (S.wardenDown ? "Inspect the wreck" : S.wardenAwake ? "Fight the Stinger Warden" : "Something folded in the shadows"),
  use: () => (S.wardenAwake || S.wardenDown ? foeCard(FOES.warden, wd, wd.it, { downLabel: "The Warden is destroyed", onDown: wardenDown, dm: "Ran out of time at the table? Hit the button and move the story on." }) : W.card({ kicker: "The Core", title: "Something in the shadows", read: "A heap of plated metal the size of a delivery truck, folded in on itself. A dim red line runs across what might be a face. It doesn't move.", dm: "It wakes when Juno starts planting the charges." })),
});
wd.it.done = false;
function wakeWarden() {
  if (S.wardenAwake) return;
  S.wardenAwake = true; wd.target = 1; W.shake = 1.6; W.sound.boom(0.4); W.sound.klaxon(true); W.alarmTarget = 0.6;
  W.titleCard("Boss", "Stinger Warden");
  setTimeout(() => !W.cardOpen && foeCard(FOES.warden, wd, wd.it, { downLabel: "The Warden is destroyed", onDown: wardenDown }), 2600);
}
function wardenDown() {
  if (S.wardenDown) return;
  S.wardenDown = true; wd.dead = true; wd.target = 0.12; wd.it.done = true;
  if (W.vox) setTimeout(() => W.vox.shatterObject(wd.root, { power: 5, up: 7, clumps: 14, clumpCell: 1.1, life: 14 }), 900);
  W.sound.zap(); W.sound.boom(0.5); W.shake = 1.2; W.alarmTarget = 0.3; W.sound.klaxon(false);
  const burst = K.emitter({ at: [H.pool.x, -46, 27], box: [3, 1.5, 3], count: 60, life: 0.9, vel: [0, 3, 0], spread: 6, gravity: 9, size: 0.3, color: 0xffd080, opacity: 1, additive: true, grow: 0 });
  setTimeout(() => (burst.on = false), 2500);
  setTimeout(() => W.card({
    kicker: "Charges armed", title: "Three minutes. Move!",
    read: "The Warden crashes onto its side, sparking. Juno slaps the last charge into place and the console starts counting down.\n\n\"Three minutes!\" Otis roars. \"Everybody out!\"",
    dm: "Run them back the way they came: ladder, stairs, elevator, walkway. If the clock hits zero first, they're caught in the blast.",
    actions: [{ label: "Run!", primary: true, fn: startTimer }],
  }), 1600);
}

// ------------------------------------------------------------------ the console, timer and the blast
W.interact({
  kind: "item", zone: "core", label: "Core console", pos: new THREE.Vector3(194, -48, -0.6), my: 2.4,
  prompt: () => (S.timer !== null ? null : S.planted ? (S.wardenDown ? null : "The charges are half-set") : "Plant the charges"),
  use: () => {
    if (S.planted) return W.toast("Juno: \"Deal with that thing first!\"");
    W.card({
      kicker: "The Core", title: "Plant the charges",
      read: "Juno kneels at the console, pulls the charges out of her satchel and starts wiring them, fast. Halfway through, the floor shakes. On the far side of the pool, something enormous is unfolding.",
      actions: [{ label: "Keep going", primary: true, fn: () => { S.planted = true; wakeWarden(); } }],
    });
  },
});
function startTimer() {
  if (S.timer !== null || S.blown) return;
  S.timer = ESCAPE_SECONDS; W.alarmTarget = 1; W.sound.klaxon(true);
  W.toast("Get back to the walkway before the clock runs out.", 4000);
}
W.every((dt) => {
  if (S.timer === null || S.blown || W.paused) return;
  if (!W.cardOpen) S.timer -= dt;
  const s = Math.max(0, S.timer), m = Math.floor(s / 60), sec = Math.floor(s % 60);
  W.setTimer(`${m}:${String(sec).padStart(2, "0")}`);
  W.$timer.classList.toggle("hot", s < 30);
  if (W.zone && (W.zone.id === "walkway" || W.zone.id === "grounds" || W.zone.id === "station" || W.zone.id === "platform")) detonate(true);
  else if (s <= 0) caught();
});
function caught() {
  if (S.blown) return; S.timer = null; W.setTimer("");
  W.sound.boom(1); W.flash("#d8fff0", 1600); W.shake = 2;
  W.card({
    kicker: "Out of time", title: "Caught in the blast",
    read: "The floor heaves. Light pours up every shaft at once, and the reactor screams.",
    body: ["Every character makes a <b>DEX save, DC 15</b>. On a fail they take <b>4d10</b> damage, half on a success. They claw their way out to the walkway."],
    actions: [{ label: "DEX save", roll: { mod: 1, dc: 15 } }, { label: "Climb out", primary: true, fn: () => W.fade(() => { W.place(70, 0.02, 10, WEST); detonate(false); }) }],
  });
}
function detonate(escaped) {
  if (S.blown) return; S.blown = true; S.timer = null; W.setTimer(""); W.sound.klaxon(false); W.alarmTarget = 0;
  if (W.cardOpen) W.closeCard();
  const C = H.C, cam = W.camera, look = new THREE.Vector3(C.x - 10, 22, C.z);
  const camPos = new THREE.Vector3(40, 10, 28);
  const p0 = cam.position.clone(), q0 = cam.quaternion.clone();
  const q1 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(camPos, look, cam.up));
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xbfffe8, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
  ball.position.set(C.x, 44, C.z); ball.scale.setScalar(0.01); W.scene.add(ball);
  let fired = false, dark = false;
  if (escaped) W.titleCard("Clear of the reactor", "Hit the deck!");
  W.cinematic = {
    t: 0,
    update(dt) {
      this.t += dt; const t = this.t, k = Math.min(1, t / 1.4), e = k * k * (3 - 2 * k);
      cam.position.lerpVectors(p0, camPos, e); cam.quaternion.slerpQuaternions(q0, q1, e);
      if (t > 1.8 && !fired) {
        fired = true; W.sound.boom(1.6); W.flash("#e8fff6", 2200); W.shake = 3.2;
        poolMat.uniforms.uPower.value = 0; colMat.uniforms.uPower.value = 0; M.ichor.emissiveIntensity = 0.1; M.seam.emissiveIntensity = 0;
        H.poolLight.on = false; motes.on = false;
        smoke.forEach((s) => { s.mat.uniforms.uColor.value.set(0x15110e); s.mat.uniforms.uOpacity.value = 0.75; s.mat.uniforms.uSize.value = 18; s.o.vel = [1.5, 7, 0]; s.o.life = 9; });
        fires.forEach((f) => (f.on = true));
        if (W.vox) { for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.4, s = 18 + Math.random() * 30; W.vox.debris.add(C.x, 44, C.z, 1.2 + Math.random() * 1.6, 0xbfffe0, true, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 6, Math.sin(a) * Math.cos(e) * s, 2 + Math.random() * 2); }
          W.vox.blast(C.x, 40, C.z, 30, { clumps: 24, cell: 3, power: 24, up: 20, debris: 0.05, max: 900 }); for (const [x, y, z] of H.stackTops) W.vox.blast(x, y - 16, z, 10, { clumps: 3, cell: 3, power: 16, up: 14, debris: 0.08, max: 200 }); }
      }
      if (fired) {
        const b = Math.min(1, (t - 1.8) / 2.2);
        ball.scale.setScalar(4 + b * 95); ball.material.opacity = Math.max(0, 1 - b * 1.05);
        W.renderer.toneMappingExposure = 1.2 + Math.max(0, 1.6 - (t - 1.8) * 1.2);
      }
      if (t > 4.2 && !dark) {
        dark = true; cityDark();
      }
      if (t > 9) {
        W.cinematic = null; W.scene.remove(ball); W.renderer.toneMappingExposure = 1.1;
        W.P.yaw = EAST; W.P.pitch = 0.12;
        W.startBlend(null, null);
        W.zones.forEach((z) => { if (!z.indoor) z.kicker = "After the blast"; });
        const after = ZONES.aftermath;
        W.titleCard("Ward 1", "After the Blast");
        W.card({ kicker: "Ichor Reactor One", title: after.name, read: after.read, dm: after.dm, actions: [{ label: "Walk the walkway", primary: true }, { label: "Play it again", fn: () => location.reload() }] });
      }
    },
  };
}
function cityDark() {
  let k = 0;
  const fade = (dt) => {
    k = Math.min(1, k + dt / 2.5);
    M.tower.emissiveIntensity = 1.25 * (1 - k) + 0.02;
    W.hemi.intensity = 0.6 - 0.25 * k;
    W.scene.fog.color.lerpColors(new THREE.Color(0x0b1513), new THREE.Color(0x1c120c), k);
    W.scene.background.lerpColors(new THREE.Color(0x0a1311), new THREE.Color(0x1a100a), k);
    if (k >= 1) W.updaters.splice(W.updaters.indexOf(fade), 1);
  };
  W.every(fade);
  W.anchors.forEach((a) => { if (a.p.y > -2 && a.p.x < 100 && a !== H.beacon) a.on = false; });
  for (const [x, z] of [[40, 30], [24, -10], [88, 11], [30, 60], [-20, -30], [10, 50]]) W.light(x, 4, z, 0xff7a2a, 50, 22, (t) => 0.75 + 0.25 * Math.sin(t * 11 + x) * Math.sin(t * 7.3));
  W.sound.setHum(0.15);
}

// smoke from the stacks, steam from the vents, fires for later
const smoke = H.stackTops.map(([x, y, z]) => K.emitter({ at: [x, y, z], box: [4, 1, 4], count: 36, life: 7, vel: [1.2, 5, 0.4], spread: 1.2, size: 12, color: 0x5f7a70, opacity: 0.35, grow: 2.2 }));
H.vents.forEach(([x, y, z]) => K.emitter({ at: [x, y, z], box: [2, 0.2, 2], count: 26, life: 3.2, vel: [0, 4.5, 0], spread: 0.5, size: 2.2, color: 0x9affd8, opacity: 0.22, grow: 2 }));
const fires = [[H.C.x - 20, 40, H.C.z - 10], [H.C.x + 10, 38, H.C.z + 20], [H.C.x - 30, 34, H.C.z + 30], [24, 3, -10]].map((at) => K.emitter({ at, box: [6, 1, 6], count: 40, life: 1.6, vel: [0, 5, 0], spread: 1.5, size: 3.5, color: 0xff8a2a, opacity: 0.8, additive: true, grow: 1, off: true }));
H.fans.forEach((f) => W.every((dt) => (f.rotation.x += dt * (S.blown ? 0.2 : 2.4))));
let lastSec = -1, scr = 0;
W.every((dt, t) => {
  const s = Math.floor(Date.now() / 1000); if (s !== lastSec) { lastSec = s; H.clock.draw(); }
  const i = Math.floor(t / 0.7) % 2; if (i !== scr) { scr = i; H.screen.material.map = H.screenTex[i]; H.screen.material.emissiveMap = H.screenTex[i]; }
});

// indoor/outdoor lighting balance
W.every((dt) => {
  const aerial = W.mode === "aerial", indoor = W.zone && W.zone.indoor;
  const sunT = aerial ? 1.0 : indoor && !W.renderer.shadowMap.enabled ? 0.12 : 0.9;
  const hemiT = (aerial ? 0.75 : indoor ? 0.55 : 0.6) * (S.blown ? 0.6 : 1);
  W.sun.intensity += (sunT - W.sun.intensity) * Math.min(1, dt * 3);
  W.hemi.intensity += (hemiT - W.hemi.intensity) * Math.min(1, dt * 3);
});

// ------------------------------------------------------------------ the flashback
function flashback() {
  const el = document.querySelector(".ow-memory");
  W.flash("#dffff2", 1400); W.shake = 0.8; W.sound.whoosh();
  el.classList.add("show");
  setTimeout(() => {
    el.classList.remove("show");
    W.card({
      kicker: "The Core", title: "A memory that isn't his",
      read: "Kestrel's head splits open. Snow. A water tower. Someone calling his name from very far away. Then it's gone, and Juno is staring at him.\n\n\"You okay? You went somewhere.\"",
      body: ["Kestrel makes a <b>WIS save, DC 12</b>. On a fail he's <b>stunned for his first round</b> of the next fight."],
      actions: [{ label: "WIS save", roll: { mod: 0, dc: 12 } }],
    });
  }, 4200);
}

// ------------------------------------------------------------------ arrival
function arrive(skip) {
  document.querySelector(".ow-intro").classList.add("gone");
  W.sound.init(); W.paused = false;
  kestrel.root.visible = W.mode !== "first";
  const begin = () => {
    W.cinematic = null; H.train.position.x = 0; H.trainLight.intensity = 0;
    W.place(-26, 1.1, 4.5, EAST);
    W.followers.forEach((f) => (f.hidden = false));
    W.startBlend(null, null);
    W.titleCard("Ichor Reactor One", ZONES.platform.name);
    setTimeout(() => W.toast(W.touch ? "Use the stick to move. Tap the view buttons for first-person, third-person or aerial." : "Click to look around. WASD to move. 1 · 2 · 3 switch the camera.", 6000), 1500);
  };
  if (skip) return begin();
  W.followers.forEach((f) => (f.hidden = true));
  H.train.position.x = -150; H.trainLight.intensity = 40;
  W.sound.train(7.6);
  const cam = W.camera;
  W.cinematic = {
    t: 0,
    update(dt) {
      this.t += dt; const t = this.t, k = Math.min(1, t / 7.5), e = 1 - Math.pow(1 - k, 3);
      H.train.position.x = -150 * (1 - e);
      const head = -12 + H.train.position.x;
      cam.position.set(-16 + Math.min(0, head + 6) * 0.05, 2.9, 7.8 - t * 0.12);
      cam.lookAt(Math.max(head - 8, -40), 2.2, 0);
      if (t > 8.6) begin();
    },
  };
}

// ------------------------------------------------------------------ DM tools
const DM = {
  platform: () => { H.train.position.x = 0; W.travel(W.zones.find((z) => z.id === "platform")); },
  wake: () => { S.planted = true; W.travel(W.zones.find((z) => z.id === "core")); setTimeout(wakeWarden, 900); },
  timer: () => { S.planted = true; if (!S.wardenDown) { S.wardenAwake = true; wd.target = 1; wardenDown(); } else startTimer(); },
  boom: () => detonate(true),
  markers: () => { markersOn = !markersOn; W.interactables.forEach((i) => i.m && (i.m.material.opacity = markersOn ? 0.9 : 0)); },
  reset: () => location.reload(),
};

// ------------------------------------------------------------------ attract mode behind the title screen
W.paused = true;
W.cinematic = {
  t: 0,
  update(dt, cam) {
    this.t += dt; const a = PI + Math.sin(this.t * 0.05) * 0.38;
    cam.position.set(H.C.x + Math.cos(a) * 150, 46 + Math.sin(this.t * 0.2) * 5, H.C.z + Math.sin(a) * 150);
    cam.lookAt(H.C.x, 18, H.C.z);
  },
};
W.place(-26, 1.1, 4.5, EAST, { cut: true });
W.start();
W.cinematic && (W.camera.fov = 50, W.camera.updateProjectionMatrix());
document.querySelector(".ow-intro .ow-premise").innerHTML = PREMISE.split("\n\n").map((p) => `<p>${p}</p>`).join("");
document.querySelector("[data-go='ride']").onclick = () => { W.camera.fov = W.mode === "first" ? 72 : 62; W.camera.updateProjectionMatrix(); arrive(false); };
document.querySelector("[data-go='skip']").onclick = () => { W.camera.fov = W.mode === "first" ? 72 : 62; W.camera.updateProjectionMatrix(); arrive(true); };
window.OW = W;
