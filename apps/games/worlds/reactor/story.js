// ICHOR REACTOR ONE: story, cast and encounters for the Oneshot Worlds scene.
// An original setting inspired by a oneshot I run: a resistance cell raids a reactor
// owned by the company that is draining the world.

const st = (hp, ac, spd, str, dex, con, int_, wis, cha) => ({ HP: hp, AC: ac, SPD: spd, STR: str, DEX: dex, CON: con, INT: int_, WIS: wis, CHA: cha });

export const PREMISE =
  "Corvane is a city built on a steel plate, lifted over its own slums. Halcyon Power & Light pumps ichor, the glowing green lifeblood of the world, out of eight reactors around the plate, and the ground underneath is dying for it.\n\n" +
  "Tonight, Rootfall, a resistance cell the old guard disowned, rides a stolen train into Ichor Reactor One to blow its core. The plan is simple: get in, plant the charges, get out before the whole ward goes dark.";

export const PARTY = [
  {
    name: "Kestrel Vane", sub: "Level 7 · True Neutral · Human",
    read: "A former Vanguard of the first rank, Halcyon's elite, Kestrel came to Corvane to start over as a sword for hire. His oldest friend, Nell, got him this job with Rootfall. He'll swing his slab blade at Halcyon's troopers, but he doesn't care much about the planet. For him, this is a job and nothing more.",
    stats: st(50, 10, 10, "15 (+2)", "13 (+1)", "10 (+0)", "10 (+0)", "10 (+0)", "8 (-1)"),
    abilities: [
      "Flare (Combat only, 1 action, 2 round cooldown): Hurl a ball of fire at one target for 1x strength damage, plus 1 more next round if the target is vulnerable to fire.",
      "Piercing Rush (Combat only, 1 action, 1 round cooldown): Lunge with a piercing strike for 1x strength damage. Automatically hits and knocks the target prone.",
      "Limit Break: Crossfall (Combat only, 1 action, long rest cooldown): Slash one target up to three times for 3x strength damage and stun it for 1 round.",
    ],
  },
  {
    name: "Otis \"Anvil\" Brannock", sub: "Level 5 · Chaotic Good · Human",
    read: "Leader of a Rootfall cell the old guard cut loose for going too far. He wages his war on Halcyon with a small crew he trusts and a rivet cannon bolted where his right forearm used to be. Back in the slums he runs the neighbourhood watch to keep people safe, and his daughter Wren safest of all.",
    stats: st(50, 10, 10, "15 (+3)", "13 (+2)", "12 (+1)", "8 (-1)", "8 (-1)", "10 (+0)"),
    abilities: [
      "Arc (Combat only, 1 action, 2 round cooldown): Throw lightning at one target for 1x strength damage and daze it if it is vulnerable to lightning.",
      "Charged Shot (Combat only, 1 action, 1 round cooldown): Fire a concentrated burst for 2x strength damage.",
      "Limit Break: Fire in the Hole (Combat only, 1 action, long rest cooldown): Lob a charged orb that explodes for 2x strength damage to every character in a 30 foot radius.",
    ],
  },
  {
    name: "Pike", sub: "Level 3 · Neutral Good · Human",
    read: "Rootfall's tinkerer, as good with his fists as with a launcher. A bit of a hothead, but mostly just wired, especially out in the field.",
    stats: st(50, 10, 10, "10 (+0)", "13 (+2)", "8 (-1)", "13 (+2)", "12 (+1)", "10 (+0)"),
    abilities: [
      "Hack (RP only, 1 action, no cooldown): Break into a terminal to find exploits and get into the security systems wired to it.",
      "Smoke Grenade (Combat/RP, 1 action, 2 round cooldown): Fill a 30 foot radius with smoke. Anyone inside is hard to see.",
    ],
  },
  {
    name: "Juno Marsh", sub: "Level 3 · Neutral Good · Human",
    read: "The cell's demolitions expert. She builds the charges, and she's the one who'll set them. When Otis is busy shouting, Juno is the one actually running the plan.",
    stats: st(50, 12, 10, "10 (+0)", "13 (+2)", "8 (-1)", "13 (+2)", "12 (+1)", "10 (+0)"),
    abilities: [
      "Hack (RP only, 1 action, no cooldown): Break into a terminal to find exploits and get into the security systems wired to it.",
      "Spinning Heel (Combat only, 1 action, 2 round cooldown): A brutal spinning kick. The target makes a CON saving throw of 13+ or is incapacitated.",
    ],
  },
  {
    name: "Tubbs", sub: "Level 3 · Neutral Good · Human",
    read: "Support gunner. Easygoing, always first to ask whether the new guy is doing okay, and never more than one pocket away from a snack. Swears nobody cooks like Nell.",
    stats: st(50, 10, 10, "12 (+1)", "8 (-1)", "12 (+1)", "10 (+0)", "10 (+0)", "10 (+0)"),
    abilities: [
      "Scattergun (Combat only, 1 action, 1 round cooldown): Barrage one target for 1x strength damage. It has disadvantage on its next attack of opportunity.",
      "Snack Break (Combat/RP, 1 action, 2 round cooldown): Eat one of the many snacks he brought to restore 1d20 health.",
    ],
  },
];

export const FOES = {
  officer: {
    name: "Halcyon Security Officer", sub: "Level 3 · Lawful Evil · Human",
    read: "Troopers from Halcyon's Public Safety division who patrol the streets and company sites. Most are fresh recruits with little training, but they know more than one way to hurt you.",
    stats: st(50, 12, 35, "15 (+2)", "15 (+2)", "12 (+1)", "12 (+1)", "12 (+1)", "10 (+0)"),
    abilities: [
      "Grenade (Combat only, 1 action, 1 round cooldown): Everyone within 5 feet of the impact makes a DEX save of 12+. Success: half of 3x trooper damage. Fail: full 3x.",
      "Burst Fire (Combat only, 1 action, 1 round cooldown): Make three separate attacks against one target.",
    ],
  },
  drone: {
    name: "Hover Drone", sub: "Level 3 · Lawful Evil · Construct",
    read: "A floating sensor pod with a single red lens and a drill spike underneath, built in Halcyon's research labs.",
    stats: st(25, 12, 35, "10 (+0)", "12 (+1)", "10 (+0)", "10 (+0)", "8 (-1)", "8 (-1)"),
    abilities: ["Ember Shot (Combat only, 1 action, 1 round cooldown): Fire a ball of flame at one target. 1x normal damage for 2 rounds."],
  },
  hound: {
    name: "Guard Hound", sub: "Level 5 · Lawful Evil · Beast",
    read: "Armoured attack dogs kept by Halcyon Public Safety. With a handler nearby they sniff out intruders and go for the legs.",
    stats: st(75, 10, 40, "15 (+2)", "13 (+1)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)"),
    abilities: [
      "Barbed Tail (Combat only, 1 action, 1 round cooldown): Lunge up to 15 feet and lash with a barbed tail. 1x normal damage, interrupts the target's action and poisons it (CON save 12+ resists). Poisoned targets can't be healed until cured or downed.",
      "Clamp (Combat only, 1 action, 1 round cooldown): Pounce and grapple one target. STR or DEX save to break free.",
    ],
  },
  trooper: {
    name: "Shock Trooper", sub: "Level 5 · Lawful Evil · Human",
    read: "Halcyon's heavy security. Combat stimulants and reinforced suits make them hard to put down, and they fight with claw blades on both arms.",
    stats: st(100, 12, 40, "15 (+2)", "16 (+3)", "12 (+1)", "12 (+1)", "12 (+1)", "10 (+0)"),
    abilities: [
      "Backflip Kick (Combat only, 1 action, 1 round cooldown): 2x normal damage and the target is launched 20 feet up, taking falling damage when it lands. STR save resists.",
      "Diving Kick (Combat only, 1 action, 1 round cooldown): Up to 3x normal damage to the head and the target is blinded (STR -5 until cured or downed). DEX save 12+ resists.",
    ],
  },
  plow: {
    name: "Plow Unit", sub: "Level 7 · Lawful Evil · Machine",
    read: "A self-driving crowd-control tank from Halcyon's weapons division. It idles until something walks into its sensors, then it stops idling.",
    stats: st(100, 15, 20, "15 (+2)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)"),
    abilities: [
      "Bulldoze (Combat only, 2 actions, no cooldown): Charge forward. Everything in the path takes double normal attack damage and is knocked back 15 feet.",
      "Steam Jet (Combat only, 1 action, 1 round cooldown): A steerable jet of scalding steam for damage equal to its strength, leaving a 10 foot cone of fire for 1 round.",
    ],
  },
  warden: {
    name: "Stinger Warden", sub: "Level 10 · Lawful Evil · Machine",
    read: "Eight legs, two arm cannons and a tail that ends in a needle of raw ichor. Halcyon's weapons division installed it this month to guard the core.",
    stats: st(500, 15, 30, "15 (+3)", "12 (+1)", "13 (+2)", "10 (+0)", "10 (+0)", "10 (+0)"),
    abilities: [
      "Shock Stomp (Combat only, 1 action, 2 round cooldown): Stomp everything within 15 feet for 2x strength damage. DEX save 12+ dodges.",
      "Lock-On + Hornet Rockets (Combat only, 2 actions, 2 round cooldown): Spend 1 action locking onto a character, then fire rockets next round for 3x strength damage.",
      "Arm Cannons (Combat only, 1 action, 2 round cooldown): Point-blank blast for 1x strength damage and a 1 round stun.",
      "Tail Sweep (Combat only, 1 bonus action, no cooldown): Knock everyone within 15 feet behind it back 15 feet. DEX save 13+ dodges.",
      "Pin (Combat only, 1 bonus action, 1 round cooldown): Pin a character within 15 feet. STR save 15+ to escape, or until Tail Sweep is used.",
      "Pulse Field (Combat only, passive, 1 long rest): At 100 health, leap up to 100 feet and drop an EMP field (60 foot stun for 1 round, CON save resists) plus a repair drone (50 HP, AC 8, repairs 2d20 per round).",
      "Limit Break: Overkill (Combat only, passive, 1 long rest): At 50 health, use every active ability each round, aimed in 1d12 clockwise directions.",
    ],
  },
};

export const ZONES = {
  platform: {
    name: "Platform W1-04",
    read: "A stone platform runs beside the rails. Metal gates line the left side, and someone has stencilled W1-04 on the wall in tall white letters. At the far end, an exit opens onto Northgate Station.",
    dm: "Two Halcyon officers are posted at the east end. The party arrives on the stolen train, so the element of surprise is theirs if they move fast.",
  },
  station: {
    name: "Northgate Station",
    read: "Inside, departure boards flicker over vending machines and Halcyon posters. Ticket barriers cut the hall in two. Past them, a route map of the Ringline covers the wall. At the back, stairs climb to an upper level that's still a building site: scaffolding, tarps and not much light.",
    dm: "The breakroom in the corner has staff lockers. One holds the Pristine Uniform.",
  },
  grounds: {
    name: "Reactor Grounds",
    read: "A walled yard of small metal sheds on a stone floor, all pipes, framing and weak lamps. A big screen bolted to the framing flashes INTRUDER, then WARNING. In the middle stands a low bunker under a tall clock tower. On the far side, a tall corridor leads to a switch that opens onto the reactor walkway. Another door leads off to Ward 8.",
    dm: "The malfunctioning Hover Drone is in its rack by the south wall. The Ward 8 door stays sealed tonight.",
  },
  walkway: {
    name: "Reactor Walkway",
    read: "A metal walkway hung over nothing. It links Ward 1 to Ward 8, and halfway along, a spur runs straight into the reactor. Far below, the lights of the undercity glow through the smog. It's the only way in, and the only way out.",
    dm: "A Plow Unit patrols the crossing walkway. A fall here is a long one: if someone goes over, call for a DEX save to catch the railing.",
  },
  entrance: {
    name: "Reactor Entrance",
    read: "Brown metal, big pipes, rusting doors and humming machinery. The rooms join one into the next, and every door is sealed by a terminal until someone cracks its code. In the far corner, an elevator waits to take you down: a cramped purple-lit box with a valve wheel and blinking lights.",
    dm: "Dr. Ilse Moraine, a Halcyon scientist secretly on Rootfall's side, waits near the entrance. The terminal beside her holds the email thread about the Warden.",
  },
  elevator: { name: "Service Elevator", read: "A cramped, purple-lit box with a valve wheel and blinking lights. It shudders as it drops.", hiddenInList: true },
  utility: {
    name: "Utility Access",
    read: "A huge room under red stairwell lights, with dark brick walls and pipes everywhere. The elevator opens on top of a tall block of machinery, and a long staircase runs down to the door to ichor storage. A small round tower can be climbed, though there's nothing up there.",
    dm: "The experimental Rail Cannon is in a crate near the back wall. Two Shock Troopers hold the floor.",
  },
  storage: {
    name: "Ichor Storage",
    read: "Pipes from big to enormous fill the walls, and giant fans churn to keep the heat down. Round vents in the floor breathe green-tinged steam straight up. Outside, that steam is the plume you can see over the reactor from anywhere in the city. A ladder drops through a hatch to the core.",
    dm: "Two Hover Drones drift between the vents.",
  },
  core: {
    name: "The Core",
    read: "The pipes open onto a round chamber around a pool of raw ichor, bright enough to hurt. Its light climbs a column into the ceiling. Something huge and many-legged is folded up in the shadows on the far side.",
    dm: "When the party reaches the console, Juno starts planting the charges and the Stinger Warden wakes. Once it's down, the timer starts.",
  },
  aftermath: {
    name: "Ward 1 · After the Blast",
    read: "The whole ward flashes blue-green, then goes dark as the power dies. People pour into the streets, confused, while a looped announcement drowns out the shouting. Close to the reactor it's worse: buildings burning and falling, people screaming, people trapped under rubble. Ordinary citizens and Halcyon officers alike are pulling out the worst hurt.\n\nRootfall scatters to regroup at the train for the Ward 7 slums.",
    dm: "The aftermath is a good moment for the party to see what their victory cost. Ask each player what their character does as they cross the walkway.",
  },
};

export const ENCOUNTERS = {
  hackDrone: {
    kicker: "Special encounter", title: "Malfunctioning Hover Drone",
    read: "In a deployment rack against the wall, one Hover Drone twitches in its cradle, its lens flickering between red and blue.",
    body: ["An <b>INT check of 12+</b> reprograms it into an ally. While it's with you, the party has <b>advantage against Halcyon scientists</b>."],
    dm: "Pike and Juno can Hack: give them advantage on this roll.", dc: 12, mod: 2,
  },
  railgun: {
    kicker: "Special encounter", title: "The Rail Cannon",
    read: "A crate stencilled EXPERIMENTAL · DO NOT OPEN. Inside, packed in foam, is a long-barrelled cannon with coils that hum when you touch them.",
    body: ["<b>Heavy.</b> Firing takes your action and your bonus action, and your speed is halved while you carry it.", "Deals <b>2x strength damage</b>. On a 4 on 1d4, the target is also <b>blinded for 1 round</b>."],
  },
  scientist: {
    kicker: "Special encounter", title: "Dr. Ilse Moraine",
    read: "\"Keep your voices down. Yes, I'm Halcyon. No, I'm not stopping you. Take these and go before I change my mind.\"",
    body: ["A Halcyon scientist secretly on Rootfall's side. She gives the party <b>4 Tonics</b> (restore 4d20 health) and <b>1 Rally Feather</b> (clear all status effects and restore half max health)."],
  },
  emails: {
    kicker: "Special encounter", title: "Terminal: inbox of the duty officer",
    body: [
      "<div class='ow-mail'><b>From:</b> R. Vosk, Weapons Division<br><b>Subject:</b> Warden unit install, Core level<br>Unit WS-8 goes live tonight. Reminder: it locks on <i>before</i> it fires the hornets. If you hear the targeting tone, you have one round to get behind something.</div>",
      "<div class='ow-mail'><b>From:</b> Duty Officer Garr<br><b>Re:</b> Warden unit install<br>Why does it need a tail?</div>",
      "<div class='ow-mail'><b>From:</b> R. Vosk<br><b>Re:</b> Re: Warden unit install<br>The tail sweeps anything standing behind it, and it can pin a person flat. Also: when its integrity drops to 20% it jumps and pops an EM field. Don't stand near it. Don't stand near it in general.</div>",
      "<div class='ow-mail'><b>From:</b> Duty Officer Garr<br><b>Re:</b> Re: Re: Warden unit install<br>Noted. Requesting hazard pay.</div>",
    ],
    dm: "Reading this gives the party a basic idea of the Warden's abilities: lock-on before rockets, tail sweep, pin, and the EM field at 100 HP.",
  },
  uniform: {
    kicker: "Special encounter", title: "The Pristine Uniform",
    read: "Between a row of scuffed, sweat-stained security uniforms hangs one that's spotless: pressed, badged and still in its dry-cleaning bag. An elite officer's dress uniform.",
    dm: "Whoever wears it can try to bluff past Halcyon security. Your call on the DC.",
  },
};
