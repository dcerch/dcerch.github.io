// WORLD ON FIRE: an original Oneshot World for dom 95, an open world map with a detailed opening city.
// Inspired by a campaign I run. Names, writing, characters, models and art here are original and drawn in code.
import { World, THREE } from "../engine/engine.js";
import { humanoid, balloon, wisp, phoenix, egg } from "../engine/figures.js";
import { makeKit } from "../engine/kit.js";
import { buildTerrain, buildSky, lavaMaterial, ground, CENTERS, SMOLDER } from "./terrain.js";
import { buildPlaces } from "./places.js";
import { PREMISE, OPENING, CAST, FOES, REGIONS, RULES, SPIRIT_COINS, UNREST, THEMES, ELEMENTS } from "./story.js";

const PI = Math.PI;
const S = { weather: "normal", pk: 0, raid: false, king: false, kingDown: false, coins: [], claimed: new Set(), radiation: 0, recruited: new Set(), hero: null };

const W = new World({
  title: "World on Fire", party: CAST, cutaway: ["roof"], killY: -30, walk: 4.6, run: 9.5,
  aerialMax: 900, aerialShadow: 220, aerialOffset: [-60, 90, 80], labelRange: 170,
  fallText: "You scramble back onto solid ground.",
  dmPanel: () => dmPanel(),
  dmAction: (a) => DM[a] && DM[a](),
});
W.scene.background = new THREE.Color(0x1a0a06);
W.fogDensity = 0.0032;
W.scene.fog = new THREE.FogExp2(0x2a120a, W.fogDensity);
W.hemi.color.set(0xd8a080); W.hemi.groundColor.set(0x2a1410); W.hemi.intensity = 0.7;
W.sun.color.set(0xff9a6a); W.sun.intensity = 1.5;

const K = makeKit(W);
W.tpDist = 6;
const { M } = K;
const lava = lavaMaterial(W);
buildTerrain(W);
W.terrain = { h: (x, z) => ground(x, z), deep: -1.1, maxSlope: 1.5 };
const sky = buildSky(W);
const H = buildPlaces(K, lava);
const G = (x, z) => ground(x, z);
const v3 = (x, z, dy = 0) => new THREE.Vector3(x, G(x, z) + dy, z);
const aim = (x, z, tx, tz) => [x, G(x, z) + 0.05, z, Math.atan2(-(tx - x), -(tz - z))];

// ------------------------------------------------------------------ zones
const Rz = (id, cx, cz, rad, extra = {}) => {
  const R = REGIONS[id] || extra;
  return W.zoneAdd({ id, b: [cx - rad, -20, cz - rad, cx + rad, 260, cz + rad], name: extra.name || R.name, kicker: extra.kicker || (R.kind ? { earth: "The Stone Kingdoms", fire: "The Cinder Empire", water: "The Tide Clans", wind: "The Wind Wanderers" }[R.kind] : "World on Fire"), read: extra.read || R.read, dm: extra.dm || R.dm, spawn: extra.spawn, label: extra.label, hum: 0.3, hiddenInList: extra.hiddenInList });
};
const C = SMOLDER;
Rz("plaza", C.x, C.z, 20, { name: "Smolder · Collections Plaza", kicker: "Smolder", read: "The plaza is packed. A line of citizens shuffles toward an Ember scribe's table, each of them handing over a month's work. A bronze phoenix watches from its plinth. Cinder banners hang over everything.", dm: "Collections day. Each business hands over its profit and gets a stipend back. Today the stipends are smaller.", spawn: aim(C.x + 9, C.z + 13, C.x, C.z - 12), label: [C.x, C.y + 9, C.z], hiddenInList: true });
Rz("foundry", -116, 3, 24, { name: "Smolder · Foundry Row", kicker: "Smolder", read: "Three foundries roar on the east side of town. Collared shapers bend glowing steel into plate while Ember Troopers watch from the shade. Behind them, a heap of slag glows a sick yellow-green.", dm: "Standing near the slag heap calls for a Radiation Poisoning check.", spawn: aim(-137, 8, -120, 5), label: [-116, C.y + 14, 0], hiddenInList: true });
Rz("market", -190, 0, 24, { name: "Smolder · Market", kicker: "Smolder", read: "Stalls under faded awnings sell cabbages, copper parts, rope and rumor. Nobody looks an Ember in the eye. At the north end, the Greenleaf Cabbage Co. warehouse doors stand open.", spawn: aim(-186, 10, -190, -10), label: [-190, C.y + 5, 0], hiddenInList: true });
Rz("garrison", -160, -62, 24, { name: "Smolder · Ember Garrison", kicker: "Smolder", read: "Black walls and red banners. A steam tank idles in the yard, and a war balloon strains at its mooring line. Fresh squads keep marching in through the gate.", dm: "The Pyroguard's orders are posted by the gate: production up, by any means.", spawn: aim(-160, -40, -160, -62), label: [-160, C.y + 12, -62], hiddenInList: true });
Rz("shina", -222, -50, 26, { name: "Shina's Volcano", kicker: "Smolder", read: "Just outside the city, a volcano breathes smoke. Low on its flank, a cave mouth glows orange. Something has been digging tunnels all around it.", dm: "The burrow badgers who raised Shina still live in these tunnels.", spawn: aim(-196, -33, -208, -40), label: [-222, 30, -50] });
Rz("smolder", C.x, C.z, 88, { spawn: aim(C.x + 9, C.z + 13, C.x, C.z - 12), label: [C.x, C.y + 24, C.z] });
Rz("igni", CENTERS.igni[0], CENTERS.igni[1], 80, { spawn: aim(-270, -40, -312, -85), label: [-312, 90, -85] });
Rz("thunderbluff", CENTERS.thunderbluff[0], CENTERS.thunderbluff[1], 60, { spawn: aim(-96, -100, -50, -100), label: [-50, 50, -100] });
Rz("vitality", CENTERS.vitality[0], CENTERS.vitality[1], 90, { spawn: aim(-232, 104, -252, 116), label: [-262, 30, 122] });
Rz("pig", CENTERS.pig[0], CENTERS.pig[1], 70, { spawn: aim(178, 118, 192, 132), label: [192, 20, 132] });
Rz("vault", CENTERS.vault[0], CENTERS.vault[1], 65, { spawn: aim(204, -72, 232, -72), label: [252, 40, -72] });
Rz("palace", CENTERS.palace[0], CENTERS.palace[1], 80, { spawn: aim(302, 60, 340, 60), label: [332, 50, 60] });
Rz("frostfire", CENTERS.frostfire[0], CENTERS.frostfire[1], 80, { spawn: aim(-160, -224, -160, -258), label: [-160, 20, -258] });
Rz("springs", CENTERS.springs[0], CENTERS.springs[1], 80, { spawn: aim(108, -214, 150, -258), label: [150, 20, -258] });
Rz("air", CENTERS.air[0], CENTERS.air[1], 60, { spawn: aim(52, 262, 66, 262), label: [66, 40, 262] });
Rz("causeway", 45, 100, 50, { name: "The Ember Causeway", kicker: "Between the lands", read: "A long stone causeway from the Stone Kingdoms to the Empire's islands, with a customs post halfway. Everyone who crosses gets their papers checked.", spawn: [20, 1.05, 100.5, -PI / 2], label: [45, 10, 100], hum: 0.2 });
W.zoneAdd({ id: "wilds", b: [-460, -20, -360, 460, 300, 350], name: "The Wilds", kicker: "World on Fire", read: "Open country between the cities. Out here the Empire doesn't protect anyone, and the spirits of rage roam freely.", dm: "Good moment for a Civil Unrest or Radiation check, or a War of Spirits encounter.", spawn: [C.x, C.y, C.z + 14, 0], label: [0, 0, 0], hiddenInList: true });
W.zones.forEach((z) => { if (z.spawn) z.spawn[1] = z.spawn[1] || G(z.spawn[0], z.spawn[2]) + 0.05; });

// ------------------------------------------------------------------ the cast: pick a hero, recruit the rest
const LOOKS = {
  shina: { skin: 0xc89a72, hair: 0x1a1410, style: "long", top: 0x5a4a2a, robe: 0x4a3a22, pants: 0x3a2a1a, accent: 0xd06a1a, prop: "hands", handGlow: 0xff6a1a, pauldrons: 0x3a3634 },
  michigan: { skin: 0xe0b48a, hair: 0x8a5a2a, style: "crop", goggles: true, top: 0xd8902a, robe: 0xc8701a, pants: 0x6a4a2a, accent: 0x6a4a2a, prop: "glider" },
  athari: { skin: 0xd8a47c, hair: 0x111111, style: "topknot", top: 0x6a1414, pauldrons: 0x2a2a2a, mark: 0xffb020, pants: 0x1a1a1a, accent: 0xd8a020, prop: "hands", handGlow: 0xff8a2a },
  gon: { skin: 0xa8784e, hair: 0x111111, style: "wolf", top: 0x2a4a7a, robe: 0x1e3a6a, pants: 0x223050, collar: 0x40c0ff, prop: "water", accent: 0x1a2a4a },
  boomey: { skin: 0xe0b090, hair: 0x3a2a1a, style: "cap", hat: 0x2f5a2a, top: 0x3a6a32, pants: 0x3a3a2a, build: "big", accent: 0x8a6a2a, prop: "pack" },
};
const POSTS = { shina: H.npcs.shina, michigan: H.npcs.michigan, athari: H.npcs.athari, gon: H.npcs.gon, boomey: H.npcs.boomey };
const FACE = { shina: PI / 2, michigan: PI, athari: 0, gon: 0, boomey: 0 };
const npcFig = {};
function castCard(c, extra = {}) { W.card({ kicker: extra.kicker || "Player character", title: c.name, sub: c.sub, read: c.read, stats: c.stats, abilities: c.abilities, actions: extra.actions }); }
function setupCast(heroId) {
  S.hero = heroId; S.recruited.add(heroId);
  W.setPlayer(humanoid(LOOKS[heroId]));
  for (const c of CAST) {
    if (c.id === heroId) continue;
    const p = POSTS[c.id], f = humanoid(LOOKS[c.id]);
    W.actor(f, p.x, G(p.x, p.z), p.z, FACE[c.id]); npcFig[c.id] = f;
    const it = W.interact({
      kind: "npc", zone: { shina: "shina", michigan: "market", athari: "garrison", gon: "smolder", boomey: "market" }[c.id], label: c.name, pos: f.root.position,
      prompt: () => (S.recruited.has(c.id) ? null : `Talk to ${c.name}`),
      use: () => castCard(c, { kicker: "Not yet in your party", actions: [{ label: `Ask ${c.name.split(" ")[0]} to join`, primary: true, fn: () => recruit(c.id, it) }] }),
    });
  }
}
function recruit(id, it) {
  if (S.recruited.has(id)) return;
  S.recruited.add(id); it.hidden = true;
  const f = npcFig[id]; W.actors.splice(W.actors.indexOf(f), 1);
  W.follower(f, id); W.crumbs.push(W.P.pos.clone());
  W.toast(`${CAST.find((c) => c.id === id).name} joins the party (${S.recruited.size}/5).`);
  W.sound.blip(990, 0.2);
}

// ------------------------------------------------------------------ foes and NPCs
const modOf = (s) => +(/\(([-+]\d+)\)/.exec(s) || [0, 0])[1];
function foeAt(kind, fig, zone, extra = {}) {
  const F = FOES[kind];
  const it = W.interact({ kind: "enemy", zone, label: extra.label || F.name, pos: fig.root.position, r: extra.r || 3, my: 2.6, noLabel: extra.noLabel,
    prompt: () => (it.done ? `${F.name} (down)` : extra.prompt || `Size up the ${F.name}`),
    use: () => W.card({ kicker: it.done ? "Defeated" : "Empire", title: F.name, sub: F.sub, read: F.read, stats: F.stats, dm: extra.dm, actions: [
      { label: "Roll initiative", roll: { mod: modOf(F.stats.DEX), dc: null } },
      it.done ? { label: "Back on their feet", fn: () => { it.done = false; fig.root.rotation.x = 0; fig.root.position.y -= 0.25; } }
        : { label: extra.downLabel || "Mark defeated", primary: true, fn: () => { it.done = true; fig.root.rotation.x = -PI / 2; fig.root.position.y += 0.25; W.sound.zap(); extra.onDown && extra.onDown(); } },
    ] }),
  });
  fig.it = it; return it;
}
foeAt("scribe", H.npcs.scribe, "plaza", { prompt: "Approach the tax table", dm: "Collections day: the scribe takes everything and hands back a stipend. Boomey's stipend is cut in half today, \"for attitude.\"" });
foeAt("trooper", H.npcs.t1, "plaza"); foeAt("trooper", H.npcs.t2, "plaza");
for (let i = 0; i < 3; i++) { foeAt("trooper", H.npcs["over" + i], "foundry"); W.interact({ kind: "npc", zone: "foundry", label: "Enslaved shaper", pos: H.npcs["slave" + i].root.position, prompt: () => "Talk to the collared shaper", use: () => W.card({ kicker: "Foundry Row", ...FOES.enslaved, title: FOES.enslaved.name, dm: "Free them and the overseers notice within a minute. Their collars can be shorted out by a Weaver, or by lightning from Thunderbluff." }) }); }
W.interact({ kind: "lore", zone: "garrison", label: "Pyroguard orders", pos: v3(-152, -44), prompt: () => "Read the Pyroguard's orders", use: () => W.card({ kicker: "Ember Garrison", title: "Orders of the Pyroguard Council", read: "BY ORDER OF THE PYROGUARD COUNCIL: Smolder's quota is raised by one third, effective today. Squads 4 through 9 are reassigned to the foundries. Shapers who fail to meet quota will be reassigned. Collections will be enforced in full.", body: [`<b>${FOES.council.name}.</b> ${FOES.council.read}`], dm: "\"Reassigned\" means shipped to Thunderbluff. Athari has seen the list." }) });
W.interact({ kind: "lore", zone: "garrison", label: "Steam tank", pos: H.tank.root.position, r: 4.5, prompt: () => "Look over the steam tank", use: () => W.card({ kicker: "Ember Garrison", title: "Steam tank", read: "Riveted steel, a cannon as long as a cart, and a stack belching coal smoke. Two Troopers crew it. The engine is still warm.", dm: "Sabotaging it before the squads move out is a solid side goal: DEX or INT 14." }) });
W.interact({ kind: "lore", zone: "foundry", label: "Slag heap", pos: H.slag, r: 5, prompt: () => "Get close to the glowing slag", use: () => radiationCard() });
W.interact({ kind: "lore", zone: "plaza", label: "The phoenix statue", pos: v3(C.x, C.z + 3), prompt: () => "Read the plinth", use: () => W.card({ kicker: "Collections Plaza", title: "The Phoenix", read: "\"HE RISES. WE RISE.\" The bronze is polished every morning by someone who isn't allowed to look at it.", body: ["Nobody alive has seen the Phoenix King. Smolder's oldest residents remember when the statue had a face. Now it's just the bird."] }) });
W.interact({ kind: "npc", zone: "plaza", label: "The crowd", pos: v3(C.x + 1.5, C.z - 4), prompt: () => "Listen to the crowd (Civil Unrest)", use: () => unrestCard() });
W.interact({ kind: "lore", zone: "shina", label: "Shina's cave", pos: v3(-203, -40), prompt: () => "Look into the cave", use: () => W.card({ kicker: "Shina's Volcano", title: "The cave", read: "Warm air rolls out of the tunnel. Somewhere inside, rock is moving like water. Burrow badger tracks are everywhere, as wide as dinner plates.", dm: "If Shina isn't in the party, she's here, testing how much lava she can lift." }) });
W.interact({ kind: "npc", zone: "pig", label: "The butcher", pos: H.npcs.butcher.root.position, prompt: () => "Talk to the butcher", use: () => W.card({ kicker: "Searing Pig", title: "The butcher", read: "\"Fresh from the pens. You're not from round here.\" His smile doesn't reach his eyes. A Cinder pin glints on his apron.", dm: "Loyalist. He'll sell the party out to the next patrol unless they make it worth his while (CHA 15)." }) });
W.interact({ kind: "lore", zone: "causeway", label: "Customs post", pos: H.customs, prompt: () => "Hand over your papers", use: () => W.card({ kicker: "The Ember Causeway", title: "Customs post", read: "\"Papers. Purpose of travel. Anything to declare.\" The officer doesn't look up.", body: ["A <b>Deception check of 13+</b> gets the party through without papers. Athari's Weaver insignia gets them through with no roll."], actions: [{ label: "Deception", roll: { mod: 0, dc: 13 } }] }) });
const dyn = humanoid({ skin: 0xe8c8a8, hair: 0xd8d0c0, style: "topknot", top: 0xc8962a, robe: 0x5a0e0a, pants: 0x2a0605, accent: 0xe0a828, prop: "scroll", mark: 0xe0a828 });
W.actor(dyn, H.dynasty.x, H.dynasty.y, H.dynasty.z, -PI / 2);
foeAt("dynasty", dyn, "palace", { prompt: "Approach the Dynasty's envoy" });

// ------------------------------------------------------------------ regions: lore stones and banners
for (const [id, pos] of Object.entries(H.stones)) {
  const R = REGIONS[id];
  W.interact({
    kind: "lore", zone: id, label: R.name, pos, noLabel: true,
    prompt: () => `Read the waystone · ${R.name}`,
    use: () => W.card({ kicker: { earth: "The Stone Kingdoms", fire: "The Cinder Empire", water: "The Tide Clans", wind: "The Wind Wanderers" }[R.kind], title: R.name, read: R.read, dm: R.dm, body: [S.claimed.has(id) ? "Your banner flies here." : "The Empire's banner flies here."],
      actions: [S.claimed.has(id) ? { label: "Lower your banner", fn: () => claim(id, false) } : { label: "Raise your banner here", primary: true, fn: () => claim(id, true) }, { label: "Global Strategy", fn: () => ruleCard("strategy") }] }),
  });
}
function claim(id, yes) {
  const m = H.banners[id];
  if (yes) S.claimed.add(id); else S.claimed.delete(id);
  m.material.map = m.material.emissiveMap = yes ? H.sig.rebel : H.sig.cinder; m.material.needsUpdate = true;
  W.toast(yes ? `${REGIONS[id].name} stands with you (${S.claimed.size}/10 regions).` : `${REGIONS[id].name} is back under the Empire.`);
  if (yes) W.sound.blip(880, 0.25);
}

// ------------------------------------------------------------------ rule cards
function ruleCard(k, extra = {}) { const R = RULES[k]; W.card({ kicker: "Special rule", title: R.title, body: R.body, ...extra }); }
function radiationCard() {
  ruleCard("radiation", { kicker: "Radiation Poisoning", actions: [
    { label: "CON check", roll: { mod: 2, dc: 12 }, onResult: (ok) => { if (!ok) { S.radiation = Math.min(6, S.radiation + 1); W.toast(`Radiation step ${S.radiation}: ${["", "hot", "dizzy", "nauseous", "weak", "max health down 1d10", "unconscious"][S.radiation]}.`, 4000); } } },
    { label: "Gon heals one step", fn: () => { S.radiation = Math.max(0, S.radiation - 1); W.toast(`Radiation step ${S.radiation}.`); } },
  ], dm: `Current step: <b>${S.radiation}</b> of 6.` });
}
function unrestCard() {
  ruleCard("unrest", { kicker: "Civil Unrest", actions: [{ label: "PERCEPTION", roll: { mod: 0, dc: 12 }, onResult: (ok) => { if (ok) setTimeout(() => { const n = 1 + Math.floor(Math.random() * 4); W.card({ kicker: `Civil Unrest · rolled ${n} on 1d4`, title: "You notice something", read: UNREST[n - 1] }); }, 900); } }] });
}

// ------------------------------------------------------------------ weather
const rain = K.emitter({ at: [0, 0, 0], box: [60, 2, 60], count: 700, life: 0.9, vel: [0, -24, 0], spread: 0.6, size: 0.35, color: 0xb8c0c8, opacity: 0.55, grow: 0, off: true });
const ash = K.emitter({ at: [0, 0, 0], box: [70, 30, 70], count: 260, life: 9, vel: [0.4, -0.5, 0.2], spread: 0.6, size: 0.22, color: 0xd8b8a0, opacity: 0.7, grow: 0 });
W.every(() => { const p = W.camera.position; rain.o.at = [p.x, p.y + 18, p.z]; ash.o.at = [p.x, p.y + 6, p.z]; });
let flare = 0, rainK = 0;
function setWeather(w) {
  S.weather = w; rain.on = w === "rain";
  ash.o.vel = w === "wind" ? [14, -0.4, 4] : [0.4, -0.5, 0.2]; ash.o.life = w === "wind" ? 3 : 9;
  W.toast({ normal: "A normal day. Ash drifts down like it always does.", rain: "Rain. Fire burns low today; Immolation won't light.", flare: "Solar flare. The sky burns orange and fireshapers feel it in their bones.", wind: "High wind. Windshapers are stronger today, and fires spread fast." }[w], 4500);
  if (W.$journal.classList.contains("open")) W.renderJournal();
}
function weatherCard() {
  ruleCard("weather", { actions: [{ label: "Roll 1d10", roll: { mod: 0, dc: null }, onResult: (ok, total) => { const n = Math.max(1, Math.min(10, total)); setTimeout(() => { W.closeCard(); setWeather(n % 2 === 0 ? "normal" : n === 7 ? "flare" : n === 9 ? "wind" : "rain"); }, 900); } }] });
}
W.every((dt) => {
  flare += ((S.weather === "flare" ? 1 : 0) - flare) * Math.min(1, dt); rainK += ((S.weather === "rain" ? 1 : 0) - rainK) * Math.min(1, dt);
  sky.uniforms.uFlare.value = flare; sky.uniforms.uRain.value = rainK;
  W.bloom.strength = 0.6 + flare * 0.5 + (S.king ? 0.3 : 0);
  W.sun.intensity = (1.5 + flare * 1.2) * (1 - rainK * 0.6);
  W.renderer.toneMappingExposure = 1.05 + flare * 0.25 - rainK * 0.15;
});

// ------------------------------------------------------------------ the sky: arriving war balloons over Smolder
const arriving = [balloon(), balloon(0x4a0e0a)];
arriving.forEach((b, i) => { W.scene.add(b.root); b.root.scale.setScalar(1.1); });
W.every((dt, t) => {
  arriving.forEach((b, i) => {
    const a = t * 0.05 + i * PI;
    b.root.position.set(C.x + Math.cos(a) * (60 + i * 25), C.y + 45 + i * 10 + Math.sin(t * 0.3 + i) * 2, C.z + Math.sin(a) * (60 + i * 25));
    b.root.rotation.y = -a; b.burner.material.emissiveIntensity = 2 + Math.sin(t * 9 + i) * 1;
  });
});
H.stacks.forEach(([x, y, z]) => K.emitter({ at: [x, y, z], box: [1.5, 0.5, 1.5], count: 26, life: 7, vel: [1.4, 4, 0.4], spread: 0.8, size: 7, color: 0x241c18, opacity: 0.45, grow: 2.4 }));

// ------------------------------------------------------------------ Thunderbluff lightning
const boltMat = new THREE.LineBasicMaterial({ color: 0xcfe0ff });
const bolt = new THREE.Line(new THREE.BufferGeometry(), boltMat); bolt.visible = false; W.scene.add(bolt);
const boltLight = W.light(0, 0, 0, 0xb0c8ff, 0, 90);
let nextBolt = 2;
W.every((dt, t) => {
  if (t > nextBolt) {
    const rod = H.rods[Math.floor(Math.random() * H.rods.length)], pts = [];
    let p = rod.clone().add(new THREE.Vector3((Math.random() - 0.5) * 30, 60, (Math.random() - 0.5) * 30));
    for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector3().lerpVectors(p, rod, k).add(new THREE.Vector3((Math.random() - 0.5) * 6 * (1 - k), 0, (Math.random() - 0.5) * 6 * (1 - k)))); }
    bolt.geometry.setFromPoints(pts); bolt.visible = true; boltLight.p.copy(rod); boltLight.intensity = 400;
    if (W.zone && W.zone.id === "thunderbluff") { W.flash("rgba(200,220,255,0.35)", 300); W.sound.zap(); }
    nextBolt = t + 2 + Math.random() * 5;
  }
  if (bolt.visible && t > nextBolt - 1.8) { bolt.visible = false; boltLight.intensity = 0; }
});
W.interact({ kind: "lore", zone: "thunderbluff", label: "The collar works", pos: H.cage, prompt: () => "Look inside the cage", use: () => W.card({ kicker: "Thunderbluff", title: "The collar works", read: "A chair bolted to a copper coil, inside a cage of black iron. Rows of empty shock collars hang on hooks, each tagged with a name.", dm: "This is where Weavers charge the collars. Wreck the coil and every collar in Smolder goes dead for a day." }) });

// ------------------------------------------------------------------ Burning Vitality: the War of Spirits
const spirits = [];
for (let i = 0; i < 20; i++) { const good = i < 10, w = wisp(good ? 0xbfe8ff : 0xff3a2a); w.good = good; w.saved = false; w.ph = Math.random() * 10; W.scene.add(w.root); spirits.push(w); }
W.every((dt, t) => {
  const g = H.grove;
  spirits.forEach((w, i) => {
    if (w.saved) { w.root.position.y += dt * 3; w.halo.material.opacity *= 0.98; return; }
    const a = t * (w.good ? 0.9 : -1.1) + w.ph, rr = 4 + (i % 5) * 1.3 + Math.sin(t * 2 + i) * 1.2;
    w.root.position.set(g.x + Math.cos(a) * rr, g.y + 2.2 + Math.sin(t * 3 + i) * 1.2 + (i % 3), g.z + Math.sin(a) * rr);
    w.halo.scale.setScalar(1 + Math.sin(t * 6 + i) * 0.2);
  });
});
W.interact({
  kind: "npc", zone: "vitality", label: "War of Spirits", pos: H.grove, r: 9,
  prompt: () => (spirits.some((w) => w.good && !w.saved) ? "Step into the War of Spirits" : "The grove is quiet"),
  use: () => {
    const left = spirits.filter((w) => w.good && !w.saved);
    W.card({ kicker: "Burning Vitality", title: "War of Spirits", read: "Ten pale spirits and ten spirits of rage spiral around the grove, tearing at each other. The trees around them are scorched in rings.", body: RULES.spirits.body.concat([`<b>${left.length}</b> good spirits still fighting. Coins found: ${S.coins.length ? S.coins.map((c) => `<b>${c}</b>`).join(", ") : "none yet"}.`]),
      actions: left.length ? [{ label: "Save a spirit", roll: { mod: 2, dc: 12 }, onResult: (ok) => { if (ok) { const w = left[0]; w.saved = true; const coin = SPIRIT_COINS[S.coins.length % 10]; S.coins.push(coin); setTimeout(() => { W.closeCard(); W.toast(`A spirit breaks free and leaves a coin: "${coin}".`, 4000); }, 900); } } }] : [] });
  },
});
// spirits of rage roaming Igni and the wilds
const rage = [];
for (let i = 0; i < 8; i++) { const w = wisp(0xff2a1a); W.scene.add(w.root); w.c = i < 5 ? CENTERS.igni : [-40, 40]; w.ph = i * 1.7; rage.push(w); }
W.every((dt, t) => rage.forEach((w, i) => { const a = t * 0.15 + w.ph, x = w.c[0] + Math.cos(a) * (30 + i * 6), z = w.c[1] + Math.sin(a * 1.3) * (25 + i * 4); w.root.position.set(x, G(x, z) + 3 + Math.sin(t * 2 + i), z); }));

// ------------------------------------------------------------------ Searing Pig boars, Frostfire geysers, wind flags
W.every((dt) => H.boars.forEach((b) => {
  const p = b.root.position, [x0, z0, x1, z1] = b.home;
  if (!b.tgt || Math.hypot(b.tgt[0] - p.x, b.tgt[1] - p.z) < 0.3) b.tgt = Math.random() < 0.01 || !b.tgt ? [x0 + 1 + Math.random() * (x1 - x0 - 2), z0 + 1 + Math.random() * (z1 - z0 - 2)] : b.tgt;
  const dx = b.tgt[0] - p.x, dz = b.tgt[1] - p.z, d = Math.hypot(dx, dz);
  b.speed = d > 0.3 ? 1.2 : 0;
  if (d > 0.3) { p.x += (dx / d) * 1.2 * dt; p.z += (dz / d) * 1.2 * dt; b.root.rotation.y = Math.atan2(-dx, -dz); }
  p.y = G(p.x, p.z);
}));
W.every((dt) => H.geysers.forEach((g) => { g.t -= dt; if (g.t < 0) { g.e.on = !g.e.on; g.t = g.e.on ? 1.4 : 5 + Math.random() * 6; if (g.e.on && W.zone && W.zone.id === "frostfire") W.sound.whoosh(); } }));
W.every((dt, t) => H.flags.forEach((f, i) => { f.rotation.x = Math.sin(t * 3 + i) * 0.3 * (S.weather === "wind" ? 2 : 1); }));
W.interact({ kind: "item", zone: "frostfire", label: "Healing geysers", pos: v3(CENTERS.frostfire[0] + 4, CENTERS.frostfire[1] + 4), r: 6, prompt: () => "Rest by the geysers", use: () => W.card({ kicker: "Frostfire", title: "The healing geysers", read: "Warm mist that smells of minerals. The ache in your bones eases.", body: ["A short rest here clears one step of <b>Radiation Poisoning</b>. Gon heals with advantage."], actions: [{ label: "Take a short rest", primary: true, fn: () => { S.radiation = Math.max(0, S.radiation - 1); W.toast(`Radiation step ${S.radiation}.`); } }] }) });
W.interact({ kind: "lore", zone: "air", label: "Wind temple", pos: v3(66, 258), prompt: () => "Stand in the ruins", use: () => W.card({ kicker: "Ruins of the Wind Temple", title: "What's left", read: "Prayer flags, faded to the color of bone, still move when there's no wind. The steps are worn into bowls by feet that stopped coming five hundred years ago.", dm: "If Michigan is here, give him a vision from The Mystic Arts of Ether: one new windshaping trick, your call." }) });
W.interact({ kind: "door", zone: "vault", label: "Cliff face", pos: H.vaultDoorPos, prompt: () => (W.flags.vault ? null : "Search the cliff face"), use: () => W.card({ kicker: "Torchlight Vault", title: "A seam in the rock", read: "Wind whistles through a crack that's too straight to be natural.", body: ["An <b>INVESTIGATION check of 15+</b> finds the hidden door. Michigan rolls with advantage."], actions: [{ label: "INVESTIGATION", roll: { mod: 2, dc: 15 }, onResult: (ok) => ok && setTimeout(() => { W.closeCard(); openVault(); }, 900) }, { label: "DM: it opens", fn: openVault }] }) });
function openVault() { W.flags.vault = true; H.vaultDoor.locked = false; H.vaultDoor.target = 1; W.sound.clank(); W.toast("Stone grinds on stone. The cliff opens."); }
W.interact({ kind: "item", zone: "vault", label: "The forbidden shelf", pos: H.tome, prompt: () => "Read the forbidden shelf", use: () => W.card({ kicker: "Torchlight Vault", title: "The forbidden section", read: "Histories the Empire says never happened: the wind temples, the Convergence, the last Keeper's name. On a gold stand, a gap where a book used to be. The label reads THE MYSTIC ARTS OF ETHER.", dm: "This is where Michigan found his book. Any player who reads these shelves learns something the Empire would kill to keep quiet." }) });

// ------------------------------------------------------------------ Heated Springs: the raid and the Phoenix King
const raidBalloons = [0, 1, 2].map(() => { const b = balloon(); b.root.visible = false; W.scene.add(b.root); return b; });
const fireRain = raidBalloons.map(() => K.emitter({ at: [0, 0, 0], box: [3, 1, 3], count: 40, life: 2.4, vel: [0, -12, 0], spread: 1, gravity: 4, size: 2.2, color: 0xff7a2a, opacity: 0.9, additive: true, grow: 0.4, off: true }));
const [hsx, hsz] = CENTERS.springs;
const elder = humanoid({ skin: 0x9a6a48, hair: 0xe8e8e8, style: "long", top: 0x2a4a7a, robe: 0xe8eef2, pants: 0x223050, accent: 0x4aa8e8 });
W.actor(elder, H.elder.x, H.elder.y, H.elder.z, PI);
const raiders = [];
[[-10, 20], [18, -6], [-18, -14]].forEach(([dx, dz], i) => {
  const kind = ["trooper", "weaver", "trooper"][i];
  const f = humanoid(kind === "weaver" ? { skin: 0xd8a47c, hair: 0x111111, style: "topknot", top: 0x7a1a14, robe: 0x2a0a08, mark: 0xffd040, pants: 0x1a1a1a, accent: 0xd8a020, prop: "hands" } : { skin: 0xd8a47c, helmet: 0x3a3a3a, visor: 0xff5a1a, top: 0x4a4a4a, pauldrons: 0x7a1a14, pants: 0x2a2a2a, build: "big", prop: "rifle", accent: 0x7a1a14 });
  W.actor(f, hsx + dx, 1.4, hsz + dz, i * 2); f.root.visible = false;
  const it = foeAt(kind, f, "springs", { label: `Raiding ${FOES[kind].name}`, downLabel: "Encounter resolved (+1 Phoenix)", onDown: () => bumpPK() });
  it.hidden = true; raiders.push({ f, it });
});
W.interact({
  kind: "npc", zone: "springs", label: "Elder Siku", pos: elder.root.position,
  prompt: () => (S.raid ? "Talk to Elder Siku" : "Talk to the tribe's elder"),
  use: () => W.card({ kicker: "Heated Springs", title: "Elder Siku", read: S.raid ? "\"They want us scattered across the Empire like seed. We won't go quietly. Will you stand with us?\"" : "\"You've come a long way. Rest. The ice has held for five hundred years; it will hold another night.\" She glances at the southern sky anyway.", body: RULES.raid.body,
    actions: S.raid ? [{ label: "Heated Springs Liberation", fn: () => ruleCard("liberation") }] : [{ label: "Begin the raid", primary: true, fn: startRaid }] }),
});
function setPKBar() { W.setTimer(S.king ? "PHOENIX KING" : `PHOENIX ${"●".repeat(S.pk)}${"○".repeat(3 - S.pk)}`); W.$timer.classList.toggle("hot", S.pk >= 2 || S.king); }
function startRaid() {
  if (S.raid) return; S.raid = true; S.pk = 0;
  raidBalloons.forEach((b) => (b.root.visible = true)); fireRain.forEach((e) => (e.on = true));
  raiders.forEach(({ f, it }) => { f.root.visible = true; it.hidden = false; });
  W.sound.klaxon(true); setTimeout(() => W.sound.klaxon(false), 5000);
  W.titleCard("Heated Springs", "The raid begins");
  setPKBar();
}
function bumpPK() { if (S.king) return; S.pk = Math.min(3, S.pk + 1); setPKBar(); if (S.pk >= 3) setTimeout(kingArrives, 1200); else if (raiders.every((r) => r.it.done)) setTimeout(() => ruleCard("liberation"), 1500); }
W.every((dt, t) => {
  if (!S.raid) return;
  raidBalloons.forEach((b, i) => { const a = t * 0.12 + (i * 2 * PI) / 3; b.root.position.set(hsx + Math.cos(a) * 34, 34 + i * 4, hsz + Math.sin(a) * 34); b.root.rotation.y = -a; fireRain[i].o.at = [b.root.position.x, b.root.position.y + 1, b.root.position.z]; });
});
// the Phoenix King
const king = phoenix(); king.root.visible = false; king.root.scale.setScalar(2); W.scene.add(king.root);
const kingTrail = K.emitter({ at: [0, 0, 0], box: [6, 2, 6], count: 120, life: 1.6, vel: [0, 2, 0], spread: 3, size: 4, color: 0xff6a1a, opacity: 0.9, additive: true, grow: 1, off: true });
const kingLight = W.light(0, 0, 0, 0xff6a2a, 0, 120); kingLight.obj = king.root;
const theEgg = egg(); theEgg.visible = false; W.scene.add(theEgg);
let kingT = 0, redK = 0;
function kingArrives() {
  if (S.king) return; S.king = true; kingT = 0; setPKBar(); kingIt.hidden = false;
  king.root.visible = true; kingTrail.on = true; kingLight.intensity = 260;
  W.sound.boom(1.2); W.shake = 2; W.flash("rgba(255,90,30,0.6)", 1600);
  W.titleCard("The sky turns red", "The Phoenix King");
  if (W.cardOpen) W.closeCard();
  const cam = W.camera, p0 = cam.position.clone();
  W.cinematic = { t: 0, update(dt) {
    this.t += dt; const k = Math.min(1, this.t / 1.2);
    const eye = W.P.pos.clone().add(new THREE.Vector3(0, 3 + k * 2, 0));
    cam.position.lerpVectors(p0, eye, k); cam.lookAt(king.root.position);
    if (this.t > 6.5) { W.cinematic = null; W.startBlend(null, null); }
  } };
  setTimeout(() => ruleCard("king", { title: "The Phoenix King arrives", actions: [{ label: "Face him", primary: true, fn: kingCard }] }), 7000);
}
function kingCard() {
  W.card({ kicker: "The Phoenix King", title: FOES.king.name, sub: FOES.king.sub, read: FOES.king.read, stats: FOES.king.stats, dm: "If defeated, he collapses into an egg and is reborn a few hours later. Use that time.", actions: S.kingDown ? [] : [{ label: "Roll initiative", roll: { mod: 0, dc: null } }, { label: "The Phoenix falls", primary: true, fn: kingFalls }] });
}
function kingFalls() {
  S.kingDown = true; kingTrail.on = false; kingLight.intensity = 60; W.setTimer("PHOENIX · EGG");
  W.sound.boom(1); W.flash("#ffd8a0", 1500); W.shake = 1.5;
  king.root.visible = false; theEgg.visible = true; theEgg.position.set(hsx, 2.6, hsz + 6);
  W.toast("The fire collapses inward, leaving an egg that glows like a coal. It's still warm. It will hatch in a few hours.", 6000);
}
const kingIt = W.interact({ kind: "boss", zone: "springs", label: "The Phoenix King", getPos: () => (S.kingDown ? theEgg.position : new THREE.Vector3(hsx, 1.4, hsz)), pos: new THREE.Vector3(hsx, 1.4, hsz), r: 30, hidden: true,
  prompt: () => (S.king ? (S.kingDown ? "Approach the egg" : "Face the Phoenix King") : null), use: () => kingCard() });
W.every((dt, t) => {
  redK += ((S.king && !S.kingDown ? 1 : 0) - redK) * Math.min(1, dt * 0.6);
  sky.uniforms.uRed.value = redK;
  W.scene.fog.color.setRGB(0.165 + redK * 0.2, 0.07, 0.04);
  if (!S.king || S.kingDown) return;
  kingT += dt;
  const k = Math.min(1, kingT / 6), a = t * 0.35;
  const orbit = new THREE.Vector3(hsx + Math.cos(a) * 30, 40 + Math.sin(t * 0.8) * 4, hsz + Math.sin(a) * 30);
  const enter = new THREE.Vector3(hsx + 260, 90, hsz + 160);
  king.root.position.lerpVectors(enter, orbit, k * k * (3 - 2 * k));
  const ahead = new THREE.Vector3(hsx + Math.cos(a + 0.1) * 30, king.root.position.y, hsz + Math.sin(a + 0.1) * 30);
  king.root.lookAt(k < 1 ? orbit : ahead); king.root.rotateY(PI);
  king.anim(dt, 1.2);
  kingTrail.o.at = king.root.position.toArray();
  // the ice melts under him
  H.slabs.forEach((s) => {
    const d = Math.hypot(s.x0 + 4 - king.root.position.x, s.z0 + 4 - king.root.position.z);
    if (d < 16 && !s.melting && Math.random() < dt * 0.6) { s.melting = true; W.sound.clank(); }
    if (s.melting && s.col.y1 > -1.0) { s.col.y1 -= dt * 0.8; if (s.col.y1 < 0.2) s.col.on = false; }
  });
});
// sinking slabs need visible feedback: overlay meshes follow their colliders
const meltMat = new THREE.MeshStandardMaterial({ color: 0x0e2a34, transparent: true, opacity: 0.85, roughness: 0.1 });
H.slabs.forEach((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.06, 7.9), meltMat); m.position.set(s.x0 + 4, -10, s.z0 + 4); W.scene.add(m); s.m = m; });
W.every(() => {
  H.slabs.forEach((s) => { if (s.melting) s.m.position.y = s.col.on ? 1.45 : 0.02; });
  if (W.zone && W.zone.id === "springs" && W.P.pos.y < -1.2 && W.P.rideY === null) {
    const p = W.P.pos, safe = H.slabs.filter((s) => !s.melting).sort((a, b) => Math.hypot(a.x0 + 4 - p.x, a.z0 + 4 - p.z) - Math.hypot(b.x0 + 4 - p.x, b.z0 + 4 - p.z))[0];
    if (safe) { W.place(safe.x0 + 4, 1.4, safe.z0 + 4, W.P.yaw); W.toast("You haul yourself out of the freezing water. (DM: CON save, DC 13.)", 4500); }
  }
});

// ------------------------------------------------------------------ DM panel
function dmPanel() {
  return `<p class="ow-muted">Rules and tables from the campaign, plus switches for the big moments.</p>
    <h4>Today</h4><p>Weather: <b>${{ normal: "normal", rain: "rain", flare: "solar flare", wind: "high wind" }[S.weather]}</b> · Radiation step <b>${S.radiation}</b>/6 · Regions held <b>${S.claimed.size}</b>/10 · Spirit coins <b>${S.coins.length}</b>${S.coins.length ? ` (${S.coins.join(", ")})` : ""}</p>
    <div class="ow-col">
      <button data-dm="weather">Roll the weather (1d10)</button>
      <button data-dm="unrest">Civil Unrest check</button>
      <button data-dm="radiation">Radiation Poisoning check</button>
      <button data-dm="improvised">Improvised Combat rules</button>
      <button data-dm="raid">${S.raid ? "Raise the Phoenix bar (+1)" : "Start the Heated Springs raid"}</button>
      <button data-dm="king">Summon the Phoenix King</button>
      <button data-dm="recruit">Bring the whole party together</button>
      <button data-dm="opening">Read the opening again</button>
      <button data-dm="themes">Themes and elements</button>
    </div>`;
}
const DM = {
  weather: weatherCard, unrest: unrestCard, radiation: radiationCard, improvised: () => ruleCard("improvised"),
  raid: () => { if (!S.raid) { W.travel(W.zones.find((z) => z.id === "springs")); setTimeout(startRaid, 800); } else bumpPK(); },
  king: () => { if (!S.raid) startRaid(); W.travel(W.zones.find((z) => z.id === "springs")); S.pk = 3; setTimeout(kingArrives, 900); },
  recruit: () => { CAST.forEach((c) => { if (!S.recruited.has(c.id)) recruit(c.id, W.interactables.find((i) => i.label === c.name)); }); W.resetCrumbs(); },
  opening: () => W.card({ kicker: "World on Fire", title: "The opening", read: PREMISE + "\n\n" + OPENING }),
  themes: () => W.card({ kicker: "For the DM", title: "Themes and elements", body: THEMES.map(([t, d]) => `<b>${t}.</b> ${d}`).concat([ELEMENTS]) }),
};

// ------------------------------------------------------------------ title screen and arrival
W.paused = true;
W.cinematic = { t: 0, update(dt, cam) { this.t += dt; const a = this.t * 0.03 + 0.6; cam.position.set(Math.cos(a) * 420, 230, Math.sin(a) * 340); cam.lookAt(-20, 0, 0); } };
W.place(...aim(C.x + 9, C.z + 13, C.x, C.z - 12), { cut: true });
W.start();
W.camera.fov = 50; W.camera.updateProjectionMatrix(); W.scene.fog.density = 0.0013;
document.querySelector(".ow-premise").innerHTML = PREMISE.split("\n\n").map((p) => `<p>${p}</p>`).join("");
const pick = document.querySelector(".ow-pick");
pick.innerHTML = CAST.map((c) => `<button data-hero="${c.id}"><i style="background:#${(LOOKS[c.id].top).toString(16).padStart(6, "0")}"></i><b>${c.name}</b><small>${c.sub.split("·").pop().trim()}</small></button>`).join("");
pick.querySelectorAll("[data-hero]").forEach((b) => (b.onclick = () => begin(b.dataset.hero)));
function begin(id) {
  document.querySelector(".ow-intro").classList.add("gone");
  W.sound.init(); setupCast(id); W.buildLabels();
  const cam = W.camera, p0 = cam.position.clone(), q0 = cam.quaternion.clone();
  const end = new THREE.Vector3(C.x + 9, C.y + 1.6, C.z + 13);
  let t = 0;
  W.cinematic = {
    update(dt) {
      t += dt; const k = Math.min(1, t / 5.5), e = k * k * (3 - 2 * k);
      const mid = new THREE.Vector3(C.x + 40, C.y + 60, C.z + 90);
      const a = new THREE.Vector3().lerpVectors(p0, mid, e), b = new THREE.Vector3().lerpVectors(mid, end, e);
      cam.position.lerpVectors(a, b, e);
      cam.lookAt(C.x, C.y + 3 - e * 1.5, C.z - 6 + e * 0);
      if (t > 5.6) {
        W.cinematic = null; W.paused = false; W.scene.fog.density = W.mode === "aerial" ? W.fogDensity * 0.45 : W.fogDensity; W.camera.fov = W.mode === "first" ? 72 : 62; W.camera.updateProjectionMatrix();
        W.place(...aim(C.x + 9, C.z + 13, C.x, C.z - 12)); W.startBlend(null, null);
        W.titleCard("Smolder", "Collections Day");
        setTimeout(() => W.toast(`You're ${CAST.find((c) => c.id === id).name}. The rest of your party is somewhere in Smolder. Press J for the journal.`, 6500), 1600);
        setTimeout(() => setWeather("normal"), 9000);
      }
    },
  };
}
// the engine builds labels at start; rebuild once the cast is placed
const _build = W.buildLabels.bind(W);
W.buildLabels = function () { this.$labels.querySelectorAll(".ow-lab").forEach((e) => e.remove()); _build(); };
window.OW = W;
