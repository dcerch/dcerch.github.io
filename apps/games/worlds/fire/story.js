// WORLD ON FIRE: story, cast, regions and special rules for the Oneshot Worlds open map.
// An original setting inspired by a campaign I run: what if the empire of fire had won the war,
// and five hundred years later the world still lives under its boot?

const st = (hp, ac, spd, str, dex, con, int_, wis, cha) => ({ HP: hp, AC: ac, SPD: spd, STR: str, DEX: dex, CON: con, INT: int_, WIS: wis, CHA: cha });

export const PREMISE =
  "Five hundred years ago, at the Convergence, the Cinder Lord struck down the last Keeper, the one shaper who could command every element. The world has burned ever since.\n\n" +
  "The sky stays smeared with reddish-black cloud. The Cinder Empire rewrote the history books or burned them, and it's a crime to talk about the old days at all. Shaping any element is forbidden unless you serve the Empire, or the Empire owns you.\n\n" +
  "We open in Smolder, once a proud city of the Stone Kingdoms, now the Empire's biggest steelworks. It's a late spring morning on collections day, and more Ember squads than usual are marching in. The rumor is that the Phoenix King wants production up, by any means.";

export const OPENING =
  "After it conquered the world, the Cinder Empire locked away the strongest earth and tide shapers and killed the rest. The Keeper and the wind temples were destroyed, and windshaping died with them. Now only imperial soldiers, or enslaved shapers wearing shock collars, may shape anything: earth to build cities, water to heal soldiers.\n\n" +
  "Technology has moved into an age of steam and steel, and the law is kept by ruthless squads called Embers, sometimes backed by tanks and cannon. Every business hands over all its profit each month and gets back a stipend, just enough to stay afloat. Living outside the Empire's cities means dealing with the spirits of rage that roam the land.";

export const THEMES = [
  ["Imperialism", "Whose land is this, and who decided?"],
  ["Corrupt government", "Laws that protect the people who write them."],
  ["Class struggle", "The palace eats while Smolder works."],
  ["Genocide", "The wind temples, and what's left of them."],
  ["The environment", "Smoke, slag and the angry spirits it wakes."],
  ["Propaganda", "Posters, banners and a history no one is allowed to remember."],
];

export const ELEMENTS = "Water: calm, healing, traditional, the moon. Earth: lawful, disciplined, fragmented, natural wonders. Fire: militarized, aggressive, ruthless, the sun. Wind: peaceful, pacifist, nomadic, open.";

export const CAST = [
  {
    id: "shina", name: "Shina", sub: "Level 5 · True Neutral · Human lavashaper",
    read: "A living legacy of Keeper Kyra, the last Keeper born to the Stone Kingdoms, and an outcast teaching herself the rare and dangerous art of lavashaping. Her family threw her out for being a rebel, and she was raised by burrow badgers in a cave. When spirits of rage drove her to the edge of a volcano, a vision of Kyra and a surge of molten rock saved her, and she swore to take these lands back. She lives in that same volcano, just outside Smolder.",
    stats: st(20, 13, 10, "15 (+2)", "8 (-1)", "15 (+2)", "8 (-1)", "15 (+2)", "8 (-1)"),
    abilities: [
      "Molten Rock Armor (Combat/RP, 1 action, no cooldown): +2 AC to a friendly target, including herself.",
      "Seismic Sense (Combat/RP, 1 action, short rest cooldown): Touch the ground to sense everything within a 1 mile radius. Advantage on perception rolls for tracking.",
      "Lava Wave (Combat, 1 action, long rest cooldown): Hurl a wall of lava at a target. DEX save of 15+ to resist; on a hit, 5d20 damage.",
    ],
  },
  {
    id: "michigan", name: "Michigan Galactus", sub: "Level 5 · Neutral Good · Human windshaper",
    read: "A former Ember scribe who defected after the forbidden section of the Torchlight Vault confirmed his doubts. There he found The Mystic Arts of Ether, a book of windshaping, and slipped away unnoticed. Now he's a nomad and a tinkerer who builds windshaping into his gadgets. He's in Smolder hunting for the latest tech.",
    stats: st(5, 10, 10, "8 (-1)", "15 (+2)", "8 (-1)", "15 (+2)", "8 (-1)", "15 (+2)"),
    abilities: [
      "Gust (Combat/RP, 1 action, 1 round cooldown): Push targets 1d10 feet away (DEX/STR save of 12+). Each round it's held adds another 1d10 feet and +1 to the save.",
      "Air Scooter (Combat/RP, 1 bonus action, 1 round cooldown): Ride a ball of air. You don't touch the ground and your speed doubles. If you're hit, it pops (DEX save of 13+ to land on your feet).",
      "Steady Breathing (Combat/RP, 1 action, short rest cooldown): Meditate to double the power of your next windshape within the hour. Out of combat only.",
    ],
  },
  {
    id: "athari", name: "Athari", sub: "Level 5 · Human fireshaper",
    read: "An elite Ember Weaver, trained in extortion and torture. Unlike most Embers he looks for middle ground between civilians and the military, probably because of how he grew up: a father from the Empire and a mother from the Tide Clans. He's stationed in Smolder, waiting on his next order from the Pyroguard Council.",
    stats: st(20, 14, 10, "8 (-1)", "15 (+2)", "8 (-1)", "15 (+2)", "15 (+2)", "8 (-1)"),
    abilities: [
      "Scorched Earth (Combat/RP, 1 action, 1 round cooldown): Burn the ground around a target for 1d10 per round. DEX save of 13+ for half.",
      "Dragon Stance (Combat/RP, 1 bonus action, 2 round cooldown): Toggle the stance. In it you make up to 3 physical attacks a round but can't fireshape.",
      "Immolation (Combat/RP, 1 action, short rest cooldown): Erupt into flame for 1d20 to everyone within 10 feet; you take 1d10. Not in rain or wind.",
    ],
  },
  {
    id: "gon", name: "Gon", sub: "Level 5 · Human tideshaper",
    read: "One of many tideshapers from the Heated Springs \"commissioned\" to heal the Empire's soldiers. He secretly saved a blood-stained booklet on bloodshaping from a captured old woman, and he's kept it hidden even from his family. Now he's an enslaved tideshaper in Smolder, patching up Ember squads.",
    stats: st(10, 8, 10, "8 (-1)", "8 (-1)", "15 (+2)", "15 (+2)", "15 (+2)", "8 (-1)"),
    abilities: [
      "Healing Touch (Combat/RP, 1 action, no cooldown): Flow water into a wound to heal a target 1d10.",
      "Drown (Combat/RP, 1 action, 1 round cooldown): Wrap water around a target's head. STR/DEX save of 13+ to resist; each round deals 1d10 × rounds drowning.",
      "Forbidden Bloodshaping (Combat/RP, 2 actions, long rest cooldown): Bend a target's body to your will. Strictly forbidden: nearby NPCs turn hostile or cower.",
    ],
  },
  {
    id: "boomey", name: "Boomey", sub: "Level 5 · Neutral Good · Human earthshaper",
    read: "CEO of Greenleaf Cabbage Co., out of Smolder. He took over his father's cabbage business at thirteen, days after an Ember Trooper killed his father on a collections day, and the family fell apart soon after. Standing up to the Empire has landed him in plenty of fights. He's the old Stone Kingdoms spirit in one stubborn man: a beaten dog that still has teeth.",
    stats: st(20, 10, 10, "15 (+2)", "8 (-1)", "15 (+2)", "15 (+2)", "8 (-1)", "8 (-1)"),
    abilities: [
      "Inner Focus (Combat/RP, 1 action, short rest cooldown): Lock onto one target; roll at advantage against it.",
      "Repressed Anger (Combat/RP, passive, no cooldown): Against Embers and the Empire, shaping damage doubles (2d10) but rolls to hit are at disadvantage.",
      "Mental Fortitude (Combat/RP, passive, short rest cooldown): Reroll your next INT/WIS save and keep the higher die.",
    ],
  },
];

export const FOES = {
  trooper: { name: "Ember Trooper", sub: "Cinder Empire military", read: "Heavily armoured infantry trained to enforce the Empire's law without answering for it. The steel hides their faces and keeps them at a distance from everyone else.", stats: st(100, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)") },
  weaver: { name: "Ember Weaver", sub: "Cinder Empire military", read: "Lightly armoured fireshaping specialists trained in extortion and torture. Their armour carries strange markings meant to frighten and confuse.", stats: st(100, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)") },
  scribe: { name: "Ember Scribe", sub: "Cinder Empire military", read: "Lightly armoured non-shapers who know the Empire's law by heart, in fine diplomatic armour that looks lawful on purpose. Scribes lead patrols to collect taxes, dispatch squads and question locals about rumors of rebellion.", stats: st(100, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)") },
  enslaved: { name: "Enslaved Shaper", sub: "Cinder Empire captive", read: "Beaten to the brink, enslaved shapers are the only people allowed to shape anything but fire. They're descended from the old elite shapers and taught early to obey: rebels are killed, the disobedient beaten, and the compliant live almost normal lives. Most wear a shock collar charged by the Weavers.", stats: st(100, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)") },
  council: { name: "Pyroguard Council", sub: "Cinder Empire command", read: "Decides where Ember squads go and keeps them supplied: housing, heavy machinery, travel.", stats: st(100, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)") },
  dynasty: { name: "Infernal Dynasty", sub: "Cinder Empire elite", read: "The Phoenix King's most trusted advisors.", stats: st(100, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)") },
  king: { name: "The Phoenix King", sub: "Cinder Empire supreme leader", read: "Supreme ruler of the Empire and, by extension, the world. He's never seen outside the Infernal Dynasty, and people whisper that he doesn't exist at all. Tonight he does: a phoenix of living fire, big enough to melt the ice under your feet.", stats: st(100, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)") },
};

// Regions of the world map. kind: earth | fire | water | wind
export const REGIONS = {
  smolder: { kind: "earth", name: "Smolder", read: "The largest city left in the world and the Empire's main source of steel plate, cabling and piping. Everything the Empire builds starts here.", dm: "Start here. The five player characters are scattered around the city: Shina at her volcano, Michigan in the market, Athari at the garrison gate, Gon in the medic tent and Boomey at the cabbage warehouse." },
  igni: { kind: "earth", name: "Igni", read: "Mountains and volcanoes in every direction. One of the most dangerous landscapes in the world.", dm: "A good place for Radiation Poisoning checks and spirits of rage." },
  thunderbluff: { kind: "earth", name: "Thunderbluff", read: "Where lightning shaping was first discovered, which drove huge leaps in invention. Mostly in torture devices.", dm: "The plateau is reached by the ramp on its west side. The device in the cage is where the Weavers charge the shock collars." },
  vitality: { kind: "earth", name: "Burning Vitality", read: "Lush forests full of bright plants and animals. The scars of old wars are still visible, but the land is fairly healthy. Travelers keep their eyes open.", dm: "The War of Spirits is raging in the grove." },
  pig: { kind: "fire", name: "Searing Pig", read: "Known mostly for its food. Gritty, close to lawless, and full of nationalists and Empire loyalists.", dm: "The locals will turn the party in for a reward. The butcher knows everything that comes through the causeway." },
  vault: { kind: "fire", name: "Torchlight Vault", read: "Said to record and keep the world's history. Hard to find and harder to get into. Ember scribes have been seen browsing its collection.", dm: "The entrance is hidden in the cliff face. Michigan knows roughly where to look (give him advantage)." },
  palace: { kind: "fire", name: "Firestorm Palace", read: "Capital of the world. Only the rich and powerful live here, supposedly including the Phoenix King. It hands out the currency, writes the laws and trains the army.", dm: "Endgame territory. The Infernal Dynasty holds court at the top tier." },
  frostfire: { kind: "water", name: "Frostfire", read: "Named for the lands of the Heated Springs. Healing geysers erupt all over, and they gave rise to a special kind of healing tideshaping.", dm: "Gon gets advantage on healing here. A short rest at the geysers clears one Radiation Poisoning step." },
  springs: { kind: "water", name: "Heated Springs", read: "Named for the lands of Frostfire. The ice here is so vast and thick that the Empire has never managed to melt it. Elite fireshapers come here to test their limits.", dm: "The Heated Springs Raid happens here. Each Empire encounter raises the Phoenix bar by 1; at 3, the Phoenix King arrives." },
  air: { kind: "wind", name: "Ruins of the Wind Temple", read: "All that remains of a once-peaceful people.", dm: "Michigan feels it before anyone else. Let the players linger here." },
};

export const RULES = {
  weather: { title: "Weather", body: ["Roll <b>1d10</b> each morning: <b>evens</b> a normal day · <b>1, 3, 5</b> rain · <b>7</b> solar flare · <b>9</b> high wind.", "Rain puts out Immolation. Solar flares make fireshapers stronger. High wind helps windshapers and spreads fire."] },
  strategy: { title: "Global Strategy", body: ["Take a major city and the group can plan a military move, using any resources it has, to take other parts of the world.", "Claim a region by raising your banner there. Claimed regions show on the world map."] },
  spirits: { title: "War of Spirits", body: ["While campaigning you might find 10 good spirits fighting 10 spirits of rage. Every good spirit you save drops a coin with its slogan on it. Spend the coin and the spirit comes back to do exactly that."] },
  improvised: { title: "Improvised Combat", body: ["Shapers can move up to their own weight in their element, or double that (or more) in real need, at a risk to their safety.", "Damage is usually <b>1d10</b>, scaled up or down to suit the moment."] },
  radiation: { title: "Radiation Poisoning", body: ["Periodically, everyone makes a <b>CON check of 12+</b>. Gon's healing lowers the counter by one per short rest.", "Each failure moves one step down: 1) hot · 2) dizzy (DEX 10+ or trip) · 3) nauseous (CON 15+ or vomit) · 4) weak (disadvantage on physical checks) · 5) max health down 1d10 (min 1) · 6) unconscious."] },
  unrest: { title: "Civil Unrest", body: ["Periodically, a <b>PERCEPTION check of 12+</b> catches something. Roll <b>1d4</b>:", "1) An Ember squad with about ten detained civilians · 2) A couple talking to an Ember scribe and pointing at you · 3) One of Boomey's workers fighting an Ember squad · 4) Kids vandalizing shops."] },
  raid: { title: "Heated Springs Raid", body: ["The Empire has ordered the Heated Springs tribe broken up, and war balloons rain fire on the ice.", "Every Empire encounter raises the <b>Phoenix bar</b> by 1. At 3, the Phoenix King arrives."] },
  liberation: { title: "Heated Springs Liberation", body: ["If the Empire's forces are beaten, decide the fate of up to 50 surviving tribe members. You can send that many anywhere by messenger bird."] },
  king: { title: "The Phoenix King arrives", body: ["The sky turns dark red. A giant phoenix of fire melts huge stretches of ice. If somehow defeated, it is reborn from an egg a few hours later."] },
};

export const SPIRIT_COINS = ["Hold fast", "Mend what's broken", "Hide us", "Light the way", "Carry the load", "Listen", "Breathe", "Remember", "Shelter", "Rise again"];

export const UNREST = [
  "An Ember squad marches past with about ten detained civilians, roped together. One of them is a kid.",
  "Across the street, a couple is talking to an Ember scribe. One of them points straight at you.",
  "One of Boomey's workers is brawling with an Ember squad outside the warehouse. It's three on one.",
  "Some kids are smashing shop windows and painting the old Stone Kingdoms crest on the walls. The Embers aren't here yet.",
];
