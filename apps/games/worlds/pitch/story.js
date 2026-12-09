// PITCH BLACK: story, classes, foes and rules. An original gothic world inspired by one of my tabletop oneshots.
// The nine classes keep the oneshot's Enneagram archetypes; their names, abilities and writing here are original.
const st = (hp, dodge, spd) => ({ HP: hp, Dodge: dodge, Speed: spd });

export const PREMISE =
  "Ruin has come to the Thornwick estate, and you're the only ones who can save it.\n\n" +
  "Your late ancestor spent the family fortune, and a good deal more than that, chasing a way to never die. He dug beneath his clifftop manor until he opened something that should have stayed shut. When he understood what he'd done, he put a pistol to his head and left the whole estate to you, with one request: purge it.\n\n" +
  "The Hamlet below the cliff still clings on. The ruins, the warrens, the weald and the drowned cove don't. Five hundred feet below the manor, the thing he woke is waiting. Bring torches. Bring food. Try to stay sane.";

export const NARRATOR = {
  hamlet: "Here it is: the Hamlet. What's left of it. I spent their wages on my experiments, and now the roofs fall in and they pray to nothing.",
  ruins: "My forebears built this keep to last a thousand years. I made it last a little longer, in a manner of speaking.",
  warrens: "I bred them down here, in the dark, to see what hunger would make of a man. Now you know.",
  weald: "The forest was green once. Then the spores came up out of the ground, and the trees forgot how to be trees.",
  cove: "The sea gives back what it takes, eventually. Rarely in the same shape.",
  courtyard: "I held the finest parties in this garden. My guests never really left.",
  farmstead: "Something fell from the sky and landed in the barley. The farmer was the first to bow to it.",
  manor: "My house. My study. My mistake. The stair goes down, and down, and down.",
  dungeon: "You've come to the end of it. Hear it beating? I did, every night, for years.",
};

export const CLASSES = [
  { id: "reformer", name: "The Reformer", cls: "Oathknight", sub: "Level 1 · Lawful Good · Human · Enneagram 1", read: "Principled, purposeful, self-controlled and perfectionistic. A holy knight in heavy plate who holds the front line and smites the wicked, and who keeps finding the strength to fight long after he should have broken.", stats: st(33, 5, 1),
    abilities: ["Righteous Blow: a heavy overhead strike, extra damage to the unholy.", "Indictment: a ringing accusation that hits the first two foes.", "Shield Bash: stun the target for a round.", "Iron Faith: +armor and stress resistance until your next turn.", "Field Prayer: heal an ally a little.", "Lance Charge: leap forward from the back rank and strike.", "Rallying Shout: heal stress across the party."],
    psyche: ["Rigid", "Nothing anyone does is good enough. Refuses help and corrects allies mid-fight; -1 to party stress relief."] },
  { id: "helper", name: "The Helper", cls: "Lamp Sister", sub: "Level 1 · Lawful Good · Human · Enneagram 2", read: "Demonstrative, generous, people-pleasing and possessive. A warrior nun who turns her faith into healing and blinding light, and isn't shy about cracking a skull with her mace.", stats: st(24, 0, 4),
    abilities: ["Mace Swing: a plain, honest blow.", "Verdict: holy light that hurts and heals a little.", "Glare: blind a foe and push the darkness back (+10 light).", "Mercy: heal one ally a lot.", "Comfort: heal the whole party a little.", "Unveil: strip a foe's dodge and stealth.", "Palm of Light: a burst that dazes the front rank."],
    psyche: ["Martyr", "Throws herself in front of every blow and resents anyone who doesn't thank her for it."] },
  { id: "achiever", name: "The Achiever", cls: "Miasma Doctor", sub: "Level 1 · Chaotic Neutral · Human · Enneagram 3", read: "Adaptive, excelling, driven and image-conscious. A beak-masked physician and alchemist who hangs back and melts foes with poison clouds, then patches the party with tonics.", stats: st(22, 0, 7),
    abilities: ["Venom Dart: poison that keeps eating each round.", "Rot Flask: poison the back two ranks.", "Choking Fog: blind two foes.", "Lancet: quick cut that bleeds.", "Triage: cure bleed and poison, heal a little.", "Stimulants: +speed and stress relief for an ally.", "Scatter Bomb: shuffle and confuse the foes."],
    psyche: ["Vain", "Can't stand being upstaged. Hogs the loot and takes the risky shot to look good."] },
  { id: "individualist", name: "The Individualist", cls: "Hollow Penitent", sub: "Level 1 · Lawful Neutral · Human · Enneagram 4", read: "Expressive, dramatic, self-absorbed and temperamental. A sick, veiled swordsman who turns everything inward: great strength and endurance, no comfort to offer anyone. When his huge blade lands, it ends things; sometimes it misses.", stats: st(35, 0, 2),
    abilities: ["Cleave: one huge, inaccurate swing.", "Sweep: hit the first two foes.", "Cast Out: knock a foe back and clear its buffs.", "Payback: gain damage after being hit.", "Endure: heal yourself and steel your nerve.", "Inward Silence: heal stress, but only your own.", "Stare Down: mark a foe and taunt it."],
    psyche: ["Withdrawn", "Ignores orders and refuses healing; acts only on his own turn and his own terms."] },
  { id: "investigator", name: "The Investigator", cls: "Relic Scholar", sub: "Level 1 · Chaotic Neutral · Human · Enneagram 5", read: "Perceptive, innovative, secretive and isolated. A scholar with no business in a fight and a real talent for surviving one: hiding, demanding protection, and swinging a censer that heals friends and sickens enemies.", stats: st(17, 10, 5),
    abilities: ["Jittery Stab: weak, but it bleeds.", "Censer Swing: poison the foe in front.", "Duck!: move back and gain dodge.", "Flare Powder: blind and push back the dark (+10 light).", "Steadying Smoke: +armor to an ally.", "Reviving Smoke: heal over time.", "Guard Me!: an ally takes your hits for two rounds."],
    psyche: ["Hoarder", "Pockets every curio and refuses to share supplies, even food."] },
  { id: "loyalist", name: "The Loyalist", cls: "Dogwarden", sub: "Level 1 · Lawful Neutral · Human · Enneagram 6", read: "Engaging, responsible, anxious and suspicious. A tough, kind ex-lawman who fights alongside his loyal wolfhound: bleeding foes, biting, and cracking heads, while keeping the party patched up.", stats: st(21, 10, 5),
    abilities: ["Sic 'Em: the hound lunges at any rank.", "Worry: the hound bleeds two foes.", "Point Out: mark a foe for the party.", "Howl: the hound howls; stress relief and +damage.", "Stand Guard: the hound protects an ally.", "Tend Wounds: the hound licks your wounds; heal.", "Cosh: stun a foe."],
    psyche: ["Paranoid", "Sees a traitor in every shadow. Won't let anyone else hold the torch."] },
  { id: "enthusiast", name: "The Enthusiast", cls: "Motley Fool", sub: "Level 1 · Chaotic Neutral · Human · Enneagram 7", read: "Spontaneous, versatile, distractible and scattered. A grinning minstrel with a sickle and a lute who bleeds the back rank, plays songs that steady the party, and turns a miserable camp into a party.", stats: st(19, 15, 7),
    abilities: ["Quick Jab: a fast stab.", "Reap: bleed every foe in reach.", "Encore: dash to the front for a huge finishing strike.", "Showstopper: mark yourself and dazzle the foes.", "Low Blow: bleed and push back.", "Marching Song: +speed and accuracy to the party.", "Campfire Tune: heal stress across the party."],
    psyche: ["Manic", "Can't sit still. Wanders off, pokes every curio, laughs at the wrong moment (+stress to others)."] },
  { id: "challenger", name: "The Challenger", cls: "Reaver", sub: "Level 1 · Chaotic Neutral · Human · Enneagram 8", read: "Self-confident, decisive, willful and confrontational. A wild fighter who loves the sight of blood. Her long glaive reaches and wounds, but her best tricks leave her spent for a turn.", stats: st(26, 10, 4),
    abilities: ["Rending Chop: a brutal glaive swing.", "Swan Dive: strike the back rank from the front.", "War Cry: shrug off bleed and stun, stress relief.", "Blood Calls: huge damage to a bleeding foe.", "Through!: hit the first two foes and bleed them.", "Second Wind: heal and cleanse yourself.", "Gut It: a big bleed that leaves you winded."],
    psyche: ["Domineering", "Takes the lead whether you like it or not, and picks fights with allies who disagree."] },
  { id: "peacemaker", name: "The Peacemaker", cls: "Old Shield", sub: "Level 1 · True Neutral · Human · Enneagram 9", read: "Receptive, reassuring, agreeable and complacent. A scarred veteran who reads the enemy, draws their fire and hits back. His shout can command or terrify; at camp he teaches and steadies the young ones.", stats: st(31, 5, 3),
    abilities: ["Hammer Down: stun with a crushing blow.", "Shield Wall: block and push.", "Roar: lower the foes' speed and accuracy.", "Cover: take hits meant for an ally.", "Counter Stance: retaliate when hit.", "Orders: +accuracy and crit to the party.", "Steady Now: +armor and stress resistance to the party."],
    psyche: ["Apathetic", "Stops caring. Passes turns and won't follow anyone down another corridor."] },
];

export const AREAS = {
  hamlet: { name: "The Hamlet", read: "A quiet, rotting settlement under the cliff. A handful of people cling to a squalid, mostly civilized existence: a tavern, an abbey, a smithy, a sanitarium, a wagon of strange goods.", dm: "Safe ground. Stress can be healed here; no light meter, no hunger." },
  ruins: { name: "The Ruins", read: "A crumbling castle keep full of cultists, bone soldiers and the things that raise them. Treasure everywhere, if you can carry it out.", dm: "Light meter on. Good loot from curios." },
  warrens: { name: "The Warrens", read: "A maze of aqueducts and cellars where swine-men butcher whatever wanders in. There's food here, if you can stomach it.", dm: "Light meter on. Curios give food more often." },
  weald: { name: "The Weald", read: "A stagnant, overgrown forest of dead trees and pale fungus. Bandits camp on the trails; the spores take everyone else.", dm: "Light meter on. Blight (poison) is common." },
  cove: { name: "The Cove", read: "Waterlogged caverns under the cliffs, home to drowned men, crabs the size of carts, and worse.", dm: "Light meter on. Curios here mostly buff, debuff or change quirks." },
  courtyard: { name: "The Courtyard", read: "The vast, swamp-drowned ruin of a once-splendid garden, buzzing with bloodsucking things. The light here never changes: it's always red.", dm: "Light meter stuck at Bloodlight: +stress and -bleed resistance." },
  farmstead: { name: "The Farmstead", read: "A barren, worn-out farm with a glowing crater where the barley used to be. The light shifts on its own, as if something is breathing.", dm: "Light cycles through five states: Miasma, Blazing, Haunting, Gleaming, Splendorous." },
  manor: { name: "Thornwick Manor", read: "Your ancestor's house on the cliff. One window is always lit. Nobody lights it.", dm: "The door to the Pitch is in the study." },
  dungeon: { name: "The Pitch", read: "The ancient, blood-soaked passages under the manor, where the corruption begins. The walls are warm.", dm: "The final expedition." },
};

const F = (name, sub, read, hp, dodge, spd, abilities) => ({ name, sub, read, stats: st(hp, dodge, spd), abilities });
export const FOES = {
  bones: F("Bone Courtier", "Ruins · Undead", "A skeleton in rotting court finery, still bowing, still holding a rapier.", 14, 10, 3, ["Riposte Pose: counters the next melee hit.", "Mocking Bow: +stress to one hero."]),
  acolyte: F("Cowled Acolyte", "Ruins · Human", "A cultist in a red hood, mouthing a prayer to something under the floor.", 12, 5, 6, ["Dark Litany: +stress to the party.", "Call the Dead: raise a Bone Courtier."]),
  hogman: F("Swine Butcher", "Warrens · Swine-man", "A huge man with a pig's face and a cleaver, wearing an apron that used to be white.", 28, 0, 1, ["Slaughter: huge single hit.", "Squeal: the swine rush the front rank."]),
  rats: F("Rat Swarm", "Warrens · Vermin", "A carpet of rats, moving as one animal.", 8, 20, 8, ["Gnaw: bleed.", "Plague: blight on hit."]),
  husk: F("Spore Husk", "Weald · Fungal", "A person, once. Now a puppet of pale mushrooms that glow faintly in the dark.", 16, 0, 2, ["Spore Burst: blight the front two.", "Grasp: stun."]),
  cutthroat: F("Trail Cutthroat", "Weald · Human", "A bandit with a knife in each hand and nothing left to lose.", 12, 15, 5, ["Gut Shot: bleed.", "Flash Pan: blind and +stress."]),
  drowned: F("Drowned Thrall", "Cove · Undead", "A swollen, water-black sailor with an anchor chain wrapped around one arm.", 22, 0, 2, ["Anchor Swing: knock back.", "Brine Breath: +stress."]),
  crab: F("Gullet Crab", "Cove · Beast", "A crab the size of a cart, shell crusted with barnacles and bones.", 30, 0, 3, ["Pincer: grab and hold.", "Shell Up: +armor."]),
  gnats: F("Blood Gnat Cloud", "Courtyard · Insect", "A red cloud that hums, then bites, then drinks.", 10, 25, 9, ["Drain: bleed and heal itself.", "Swarm: +stress."]),
  hostess: F("The Crimson Hostess", "Courtyard · Boss", "Your ancestor's hostess, still serving at the party, still pouring blood into crystal glasses.", 80, 10, 5, ["A Toast!: the party drinks; heal her and give them the Thirst.", "Feast: bleed everyone."]),
  harvester: F("Husk Harvester", "Farmstead · Thrall", "The farmer, or what wears him. A scythe, and crystals growing out of his back.", 24, 5, 4, ["Reap the Field: hit all ranks.", "Kneel: +stress to the party."]),
  star: F("The Fallen Star", "Farmstead · Boss", "A slow, enormous light in the crater, too bright to look at and too beautiful to look away from.", 120, 0, 1, ["Glimmer: +stress to all.", "Gather: pull a hero closer to the crater."]),
  heart: F("The Heart Below", "The Pitch · Final boss", "A vast, slow heartbeat in a cavern of warm red stone. The whole estate is its body.", 200, 0, 1, ["Pulse: +stress to everyone, every round.", "Absorb: heals from every hero at Death's Door.", "Dream: one hero acts for the Heart this round."]),
};

export const REGION_FOES = { ruins: ["bones", "acolyte"], warrens: ["hogman", "rats"], weald: ["husk", "cutthroat"], cove: ["drowned", "crab"], courtyard: ["gnats"], farmstead: ["harvester"], dungeon: ["acolyte", "drowned", "hogman", "husk"] };

export const CURIOS = {
  ruins: [["Dusty Bookshelf", "Read a little (+10 stress) or find a scroll (+treasure)."], ["Sarcophagus", "Gold inside, or a hand reaches out (+15 stress)."], ["Altar of Light", "Pray: heal 10 stress, or the light gutters (-20 light)."]],
  warrens: [["Pile of Scrolls", "Mostly recipes. Unsettling recipes."], ["Sack of Grain", "+2 food."], ["Meat Hook Rack", "+1 food, +5 stress."]],
  weald: [["Mushroom Ring", "Eat: heal 10, or blight."], ["Abandoned Pack", "A torch (+25 light) and some coin."], ["Bandit Cache", "Gold, if the lock gives (DEX 12)."]],
  cove: [["Giant Clam", "A pearl, or a bitten hand."], ["Barnacled Idol", "Pray: +dodge, or a bad quirk."], ["Fish Barrel", "+2 food. Probably fish."]],
  courtyard: [["Crystal Glass", "Drink: heal 15, gain the Thirst."], ["Garden Statue", "It was a guest."]],
  farmstead: [["Glowing Shard", "Valuable. Also, it hums at you (+10 stress)."], ["Grain Silo", "+3 food, if it isn't crystal."]],
  dungeon: [["Ancestor's Journal", "Read his last page (+20 stress, +a clue to the Heart)."], ["Warm Wall", "Touch it. Don't."]],
};

export const RULES = {
  stress: { title: "Stress meter", body: ["Every hero has stress as well as health. Horrors, darkness, foes' stress attacks and crits all deal stress.", "At <b>100</b> a hero's resolve is tested: they gain their class's <b>Psyche</b> flaw. At <b>200</b> they suffer a heart attack and drop to Death's Door."] },
  light: { title: "Light meter", body: ["In the Ruins, Warrens, Weald and Cove, torchlight burns down as you explore. Every 10 seconds in full darkness deals <b>10 stress</b>.", "Light a torch to push it back up. Low light makes foes deadlier and loot better."] },
  hunger: { title: "Hunger", body: ["Hunger checks come at intervals and can't be skipped.", "With food: eat and regain <b>10 health</b>. Without food: take <b>20% of max health</b> as damage and <b>10 stress</b>."] },
};

export const HAMLET = {
  coach: { title: "The Stagecoach", read: "A black coach with a tired horse. Each week it brings a few more fools willing to work for the estate.", dm: "Hire party members here (up to 4 heroes)." },
  tavern: { title: "The Last Candle", read: "A tavern of drink, dice and worse. Spend a night here and the edge comes off.", dm: "Heals 40 stress." },
  abbey: { title: "The Abbey", read: "A cold stone chapel, half its roof missing. Prayer, penance and silence.", dm: "Heals 60 stress, slowly." },
  smith: { title: "The Smithy", read: "A blacksmith who doesn't ask what happened to your last sword.", dm: "Upgrade weapons and armor." },
  sanitarium: { title: "The Sanitarium", read: "Cures for disease and flaws, administered by a man who enjoys his work too much.", dm: "Cures a Psyche flaw." },
  wagon: { title: "The Nomad Wagon", read: "A painted wagon hung with charms and teeth. The woman inside sells trinkets and won't say where she got them.", dm: "Trinkets: buffs with a catch." },
  supply: { title: "The Provisioner", read: "Torches, food, bandages, shovels, keys. Prices go up every week.", dm: "Restocks 4 torches and 4 food." },
};
