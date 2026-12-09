// TROUBLE ON LANTERN ROW: story, cast and rules. Set in Corvane's undercity, the same city as Ichor Reactor One.
// An original take on a oneshot I run: a walled pleasure market, its crime boss and his three scouts,
// and the night Halcyon's Public Safety chief decides to burn it all down.
import { FOES as REACTOR_FOES } from "../reactor/story.js";

const st = (hp, ac, spd, str, dex, con, int_, wis, cha) => ({ HP: hp, AC: ac, SPD: spd, STR: str, DEX: dex, CON: con, INT: int_, WIS: wis, CHA: cha });

export const PREMISE =
  "Walled in on every side, under the steel plate of Ward 6, Lantern Row is the biggest and most infamous entertainment quarter in Corvane. It belongs, almost entirely, to one man: Don Ruffo Bellacqua. Halcyon's reach stops at the gate, and the Row offers some very interesting ways to spend a lonely night.\n\n" +
  "Tonight a mercenary and a flower seller ask to be seen at the Don's bride auditions. Word reaches Marshal Graves, Halcyon's head of Public Safety, that Rootfall is hiding in Lantern Row. He locks the Ward 6 gate, floods the sewers and lays siege to the market, and the newsreels call it a war for the safety of Halcyon's upstanding citizens.\n\n" +
  "It's up to the Don and his \"trusty\" trio to defend their home, or be left in the rubble.";

export const CAST = [
  {
    id: "don", name: "Don Ruffo Bellacqua", sub: "Level 3 · Neutral Evil · Human",
    read: "The true ruler of Lantern Row. A lecherous creep who holds nightly auditions for \"the next Mrs. Bellacqua.\" Foul of mouth and of face, but he has an uncanny way with people. Even the dregs of the undercity are under his thumb.",
    stats: st(80, 12, 30, "8 (-1)", "8 (-1)", "16 (+3)", "12 (+1)", "10 (+0)", "15 (+2)"),
    abilities: [
      "Call a Goon (Combat/RP, 1 action, 1 round cooldown): Summon one of Bellacqua's Goons (max 3 at a time).",
      "Escape Artist (Combat/RP, 2 actions, short rest cooldown): INT check of 12+ to appear instantly in the manor office.",
      "Limit Break: House Party (Combat only, 1 action, long rest cooldown): Summon the Home Wrecker until combat ends or it's destroyed.",
    ],
  },
  {
    id: "rafael", name: "Rafael Lux", sub: "Level 3 · True Neutral · Human",
    read: "Owner and lead dancer of the Velvet Hive, and one of the Lantern Row Trio: the Don's \"scouts\" for his bride auditions, with real pull in a district that barely has laws. He trains body and spirit in pursuit of perfect beauty.",
    stats: st(80, 10, 40, "10 (+0)", "15 (+2)", "10 (+0)", "10 (+0)", "10 (+0)", "16 (+3)"),
    abilities: [
      "Dance! (Combat only, 1 action, no cooldown): Dodge all incoming damage for one round.",
      "Velvet Temptation (Combat/RP, 1 action, no cooldown): Charm a human within 5 feet. CHA save of 12 + Rafael's CHA modifier to resist. Lasts until dispelled or the save succeeds.",
      "Limit Break: Curtain Call (Combat/RP, 1 action, long rest cooldown): Summon 4 elite Velvet Hive dancers to attack or charm up to 4 targets. Costs 100 marks a round until disbanded or broke.",
    ],
  },
  {
    id: "hank", name: "Big Hank Hooper", sub: "Level 3 · Lawful Neutral · Human",
    read: "Owns the strider-bird stables and Hooper's Hauling, the only delivery outfit that runs on time down here. A gambler and thrill-seeker, and one of the Don's three scouts.",
    stats: st(160, 13, 35, "15 (+2)", "10 (+0)", "16 (+3)", "10 (+0)", "10 (+0)", "8 (-1)"),
    abilities: [
      "Call It! (Combat only, 1 action, no cooldown): Flip a coin and call it. Get it right and your next successful attack deals 6x normal damage.",
      "Call the Cavalry (Combat/RP, 2 actions, short rest): A strider-bird pickup moves Hank and 3 friendly targets anywhere in Lantern Row, right now.",
      "Limit Break: Heavy Machinery (Combat/RP, 1 action, long rest cooldown): Bring out Hank's personal Halcyon-surplus machines, Scrubby and Snippy, for rounds equal to his CON modifier.",
    ],
  },
  {
    id: "orchid", name: "Madame Orchid", sub: "Level 3 · Chaotic Neutral · Human",
    read: "A proud woman who runs the Orchid Room, the Row's most exclusive massage parlor. Like Rafael and Hank, she decides who gets to see the Don.",
    stats: st(80, 12, 40, "8 (-1)", "12 (+1)", "8 (-1)", "16 (+3)", "15 (+2)", "15 (+2)"),
    abilities: [
      "Professional Touch (Combat/RP, 1 action, no cooldown): Give a friendly target +2 to any attribute modifier (doesn't stack) until a short rest.",
      "Retaliation (Combat only, 1 action, 1 round cooldown): In a fury, strike a target for damage equal to her missing health.",
      "Limit Break: Breaking Point (Combat/RP, 1 action, long rest cooldown): Everyone within 30 feet makes a WIS save of 13 + her CHA modifier or is terrified: stunned, modifiers, armor and attack reduced to 0, and unable to approach for 2 rounds.",
    ],
  },
];

export const FOES = {
  goon: { name: "Bellacqua's Goon", sub: "Level 3 · Neutral Evil · Human", read: "One of the Don's many hired muscle.", stats: st(40, 10, 30, "10 (+0)", "10 (+0)", "10 (+0)", "8 (-1)", "8 (-1)", "8 (-1)"), abilities: ["Heckle (Combat only, 1 action, no cooldown): Taunt an NPC into attacking the Goon instead."] },
  wrecker: { name: "The Home Wrecker", sub: "Level 10 · Chaotic Evil · House", read: "It looks like a house: pink roof, shutters, a welcome mat. Inside the shell is a three-armed machine on four legs, with thrusters that don't match.", stats: st(500, 15, 10, "50 (+10)", "1 (-10)", "16 (+3)", "1 (-10)", "1 (-10)", "1 (-10)"), abilities: [
    "Inhale (Combat only, 1 action, no cooldown): Trap one target inside the house for 2 rounds. DEX save 12+ to resist.",
    "Flaming Furniture (Combat only, 1 action, no cooldown): Hurl chairs at up to 5 targets for damage equal to the house's attack.",
    "Crash Landing (Combat only, 2 actions, no cooldown): Fly up and drop on a target for damage equal to the house's remaining health, to the target and itself (doesn't work on the trio).",
  ] },
  scrubby: { name: "Scrubby", sub: "Level 3 · Lawful Neutral · Machine", read: "A Halcyon crowd-control machine, bought as surplus. It idles until it spots an intruder, then it stops idling.", stats: st(100, 15, 20, "15 (+2)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)"), abilities: ["Bulldoze (Combat only, 2 actions, no cooldown): Charge. Everything in the path takes double normal attack damage and is knocked back 15 feet.", "Steam Jet (Combat only, 1 action, 1 round cooldown): A steerable jet of scalding steam for damage equal to its strength, leaving a 10 foot cone of fire for 1 round."] },
  snippy: { name: "Snippy", sub: "Level 3 · Lawful Neutral · Machine", read: "Scrubby's upgraded sibling, with a spinning saw blade on the end of each arm.", stats: st(100, 15, 20, "16 (+3)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)"), abilities: ["Bulldoze (Combat only, 2 actions, no cooldown): Charge. Everything in the path takes double normal attack damage and is knocked back 15 feet.", "Cleave (Combat only, passive, no cooldown): Saw swings deal full damage to 3 other targets within melee range."] },
  lamplighter: { name: "Lamplighter", sub: "Level 1 · True Neutral · Creature", read: "Small, slow, patient things that creep through the sewers carrying a knife and a little lantern. They just stare at you. The stare is the worst part.", stats: st(500, 0, 5, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)"), abilities: ["Kitchen Knife (Combat only, 1 action, 1 round cooldown): Deal damage equal to the target's remaining health, in melee range.", "Grudge (Combat only, passive, no cooldown): Deals 5 damage to an attacker for every character that attacker has killed."] },
  rotor: { name: "Rotor Trooper", sub: "Level 7 · Lawful Evil · Human", read: "Halcyon Public Safety troopers in powered suits, flying on back-mounted rotors. They scout, and chase people where other troopers can't.", stats: st(125, 12, 40, "15 (+2)", "16 (+3)", "12 (+1)", "12 (+1)", "12 (+1)", "10 (+0)"), abilities: ["Downdraft (Combat only, 1 action, 1 round cooldown): Land and reverse the rotors, blowing targets back 60 feet. DEX or STR save 15+ to resist.", "Airborne (Combat/RP, passive, no cooldown): When it isn't attacking it hovers 15 feet up, very hard to hit."] },
  graves: { name: "Marshal Graves", sub: "Level 10 · Lawful Evil · Human", read: "A senior Halcyon executive and head of Public Safety, which is what Halcyon calls its army. He laughs like a horse.", stats: st(500, 13, 40, "50 (+10)", "16 (+3)", "16 (+3)", "16 (+3)", "16 (+3)", "16 (+3)"), abilities: [
    "Horse Laugh (Combat only, 1 bonus action, no cooldown): HAW HAW HAW! Enemies within 30 feet make an INT, WIS or CHA save of 15+ or deal 10 less damage until they succeed.",
    "Silence (Combat only, 1 bonus action, no cooldown): Silence one target for 2 rounds. WIS save resists.",
    "Command (Combat only, 1 action, 1 round cooldown): Order every ally within 60 feet to attack one target.",
    "Refuse (Combat only, passive, no cooldown): Immune to personality effects like charmed and terrified.",
    "Plot Armor (Combat only, passive, long rest cooldown): Instead of dying at 0 health, he makes death saves for permadeath.",
    "Limit Break: Reinforcements (Combat only, passive, long rest cooldown): At 20% health or less he calls more troops and a gunship; one round later he's whisked back to Halcyon HQ.",
  ] },
  officer: REACTOR_FOES.officer, drone: REACTOR_FOES.drone, hound: REACTOR_FOES.hound, trooper: REACTOR_FOES.trooper,
};

export const AREAS = {
  gate: { name: "The Ward 6 Gate", read: "A rusted gate in a wall of scrap and sheet metal, the only way in or out of Lantern Row. Past it, neon spills across the road.", dm: "When the siege starts, Graves locks this gate and his troopers mass outside it." },
  south: { name: "South Lantern Row", read: "You come in from Ward 6. Down this end: the inn, the item shop, the diner, the pharmacy, the boutique and the shard shop. A huge screen hangs halfway down the left side, and the Velvet Hive glows pink and gold across from it.", dm: "Most of the disguise errands start here." },
  north: { name: "North Lantern Row", read: "A little smaller than the south end. The bar, the weapon shop with its scrap heaps, the Iron Brothers gym, Madame Orchid's parlor and the strider stables. At the far end, behind a red gate, is the Bellacqua Manor.", dm: "The weapon shop owner's scrap is piled up against the tents." },
  hive: { name: "The Velvet Hive", read: "A members-only club lit up in neon pink and gold. Music thuds through the floor. Behind the dance floor, a hallway of themed rooms, and a dressing room full of make-up.", dm: "Rafael's place. A membership card gets you in; the dressing room supplies make-up for the audition." },
  manor: { name: "The Bellacqua Manor", read: "The Don's mansion at the north end. A bouncer at the door only lets women in, which is exactly why the visitors are about to try a disguise. Inside, everything is red and gold.", dm: "The lobby stairs lead to the office, the goons' room and the torture room." },
  office: { name: "The Don's Office", read: "Where the Don picks his \"bride.\" Statues line the entrance, a long red carpet runs up to his desk, and a door at the back leads to his bedroom.", dm: "There's a trapdoor under the carpet. Pull the lever and it drops straight into the sewers." },
  sewers: { name: "The Sewers", read: "Under the Don's chambers, the sewers stink, drip and echo. Something enormous lives in the dark water, and the Lamplighters walk the ledges with their tiny lanterns.", dm: "During the siege Graves floods these tunnels; the water rises." },
};

export const SHOPS = {
  inn: { title: "The Lantern Inn", read: "Right at the entrance. A room costs 10 marks. There's a vending machine in the corner with three prices on it: 200, 100 and 50.", dm: "After the shard shop owner asks, the vending machine's most expensive item gets the best reward." },
  item: { title: "The Item Shop", read: "The shop says ITEM over the door. Inside: no clerk and nothing for sale, just a computer terminal at the back and a machine-gun turret above it, watching.", dm: "Hacking the terminal (INT 14) turns the turret off and opens the safe under the floor." },
  diner: { title: "The Blue Plate Diner", read: "A classic diner. Today's specials, 70 marks each: the Barbecue Plate, the Sushi Plate, or the Chef's Mystery.", dm: "Say something nice about the food and the chef throws in a Pharmacy Coupon." },
  pharmacy: { title: "Doc Pilsner's Pharmacy", read: "One small room of shelves. Tonics for sale, and a coupon can be traded for a Deodorant, a Disinfectant or a Digestive.", dm: "The Digestive is the best choice for the disguise." },
  boutique: { title: "Seams & Sequins", read: "A boutique that makes custom dresses, if you can drag the owner back from the bar first. Cotton, Satin or Silk.", dm: "Silk (\"feels soft\" and \"shimmers\") scores highest at the audition." },
  shards: { title: "Prism & Shard", read: "A well-decorated shop that, right now, sells no shards at all. The owner will pay you to fetch something from the inn's vending machine, and pays in tiaras: glass, ruby or diamond.", dm: "Diamond is best. After the siege, the shop stocks basic shards." },
  bar: { title: "The Drowned Rat", read: "A wide room with a kitchen, booths, a screen and a karaoke stage. A patron in the corner looks very unwell.", dm: "Help the sick patron and they hand over a cologne: Cologne, Flower Cologne or Midnight Cologne (best, given for a Digestive)." },
  guns: { title: "Big Guns", read: "A neon sign reading BIG GUNS over two rooms behind chain-link: a counter with guns and ammo on show, and an office with posters, a computer and the owner's personal tank.", dm: "The owner hates Halcyon more than he hates you." },
  gym: { title: "The Iron Brothers", read: "A boxing gym that doubles as a meeting place for the Row's cross-dressers, led by the magnificent Brother Magnifico.", dm: "A wig for the disguise is won here: squats contest, DEX or CON check." },
  orchid: { title: "The Orchid Room", read: "Low light, warm stones, a gong. Madame Orchid's parlor, where nobody gets in without an appointment.", dm: "Orchid's base. She can give a +2 bonus to anyone she likes." },
  stables: { title: "Hooper's Hauling", read: "A barn of strider birds, tall, two-legged, feathered and very bad-tempered, plus delivery carts and stacks of crates.", dm: "Hank's base. Scrubby and Snippy are parked in the back." },
};

export const RULES = {
  breaking: { title: "Breaking Point", body: ["When a character's health hits 0, they make a <b>CON save</b>. <b>14 or less</b>: they gain an <b>Affliction</b>. <b>15 or more</b>: a <b>Virtue</b>."] },
};
export const AFFLICTIONS = [["Abusive", "10% chance to attack allies."], ["Fearful", "-2 STR."], ["Paranoid", "-2 CHA."], ["Hopeless", "-2 WIS."], ["Selfish", "Always last in initiative."], ["Masochistic", "-2 CON."], ["Irrational", "-2 INT."]];
export const VIRTUES = [["Stalwart", "+2 armor."], ["Courageous", "+2 CON."], ["Focused", "+2 DEX."], ["Powerful", "+2 STR."], ["Vigorous", "+10 max health."]];

export const ITEMS = [
  ["Tonic", "50", "Restore 4d20 health."], ["Rally Feather", "300", "Clear all status effects and restore half max health."], ["Antivenom", "80", "Cure poison; immune for 2 rounds."],
  ["Echo Drops", "100", "Cure silence; immune for 2 rounds."], ["Eye Wash", "50", "Cure blindness; immune for 2 rounds."], ["Rage Pills", "100", "Fury: net damage x1.5 for 2 rounds."],
  ["Downers", "100", "Sadness: net damage taken /1.5 for 2 rounds."], ["Strong Tonic", "300", "Restore 8d20 health."], ["Bedroll", "500", "Full rest outside combat; counts as a long rest."],
];
