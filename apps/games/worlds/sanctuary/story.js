// OBLIVION'S SANCTUARY: story and events. An original haunted-town world inspired by one of my tabletop oneshots.
// The oneshot is played ad-hoc around the players' own characters, so this world is built around its events.
export const PREMISE =
  "People keep disappearing from Hollowmere.\n\n" +
  "It's a fishing town on a grey coast, under a castle on the crag that everyone calls the Sanctuary. The townsfolk still sweep their steps and mend their nets and ring the bell for supper. They just don't notice they're dead.\n\n" +
  "Something up in the castle is holding them here. Find out what it is, and what it wants from you, before the light finds you first.";

export const AREAS = {
  square: { name: "Hollowmere Square", read: "A cobbled square around a dry fountain. The bell in the chapel tower rings on the hour, every hour, even when nobody's pulling the rope. A ragged bard sits on the fountain's edge.", dm: "The Poet's Heart is here. Ghost citizens go about their day all around the square." },
  harbor: { name: "The Harbor", read: "A stone quay, a few boats rotting at their moorings and a lighthouse that shows a cold blue light in the middle of the day. A woman stands at the end of the pier, staring out to sea.", dm: "The grieving mother (soul piece: denial)." },
  lanes: { name: "The Lanes", read: "Narrow streets of leaning houses. Doors open on their own. A man hurries past, checking over his shoulder every few steps.", dm: "The frightened man (soul piece: fear of being murdered)." },
  infirmary: { name: "The Infirmary", read: "A long room of narrow beds. A girl in the last bed coughs and smiles at you, and asks if you've come to visit.", dm: "The sick girl (soul piece: sadness at a disease she can't beat). The inn next door is where the party sleeps: The Kill." },
  road: { name: "The Castle Road", read: "A switchback road up the crag, lined with dead hedges and statues with their faces worn smooth.", dm: "The Calling Lights are strongest on this road." },
  bailey: { name: "The Sanctuary", read: "The castle on the crag: a broken outer wall, a bailey full of weeds and a great keep with tall windows. It's warmer up here than it should be.", dm: "The keep holds the dining hall (Drunken Angel), the rafters (Death's Door) and the Lord's hall." },
  hall: { name: "The Dining Hall", read: "A long table set for a feast nobody's eaten. Golden chalices stand at every place, and every one of them is full.", dm: "The Drunken Angel." },
  rafters: { name: "The Rafters", read: "The roof beams of the keep, a long way above the floor. A chest sits on a plank in the dark, its lock already open.", dm: "Death's Door." },
  throne: { name: "The Lord's Hall", read: "A cold hall full of pale light. On the throne sits a figure made of the same light, with his head in his hands.", dm: "The Lord of Clarity." },
  dream: { name: "The Nightmare", read: "Mud, smoke, and two armies under two banners charging across a field at each other. You're in one of them. You don't know which.", dm: "The Kill. Only happens on the first sleep." },
};

export const EVENTS = {
  lights: { title: "Calling Lights", body: [
    "Sunlight pulls together and concentrates in certain places. After <b>5 minutes</b> the contrast is stark, and the beams start to heat the lit ground fast.",
    "The dark places whisper, offering each character whatever comforts them most. Each player makes a <b>CHA save of 18</b>, or calls out for that comfort.",
    "<b>Fail:</b> move 15 feet toward the darkness. <b>Succeed:</b> an apparition of that comfort steps out of the dark, visible only to that player, and it's immediately hostile.",
  ] },
  lord: { title: "Lord of Clarity", body: [
    "The ghosts of Hollowmere haunt the town but stay neutral, going about the tasks they did when they were alive.",
    "Each one is missing a piece of their soul, kept by their ghost lord, who feels guilty about the burden he's carrying for them.",
    "Kill the Lord and the pieces go back so they can rest. Or make each citizen aware of what they've lost, and restore their piece with a ritual.",
  ] },
  poet: { title: "The Poet's Heart", body: [
    "A ragged bard sings a song about someone he lost, then asks who his heart is singing about.",
    "<b>Guess wrong:</b> he turns absurdly hostile. <b>Guess right:</b> he gives you his lute. Once per fight, playing it turns hostile enemies neutral for a turn.",
  ] },
  door: { title: "Death's Door", body: [
    "A rigged chest in the rafters releases a toxic fume: <b>DEX save of 19</b> to avoid it.",
    "Anyone affected sees a world of fire and brimstone, and the demons there turn hostile. Each hit needs a <b>CHA save of 10</b>. After <b>3 hits</b>, they walk to the castle's edge and jump.",
  ] },
  angel: { title: "Drunken Angel", body: [
    "In the dining hall the doors lock, and golden chalices of endless wine float up and pour toward the characters' mouths.",
    "If the wine reaches them: drunk and high. <b>CHA +5, INT -5</b>, immune to mind effects, a golden glow, and wings that allow poor flight. Demons gain advantage against them.",
  ] },
  kill: { title: "The Kill", body: [
    "On the first sleep, dreams turn to nightmares. The characters are split between two nations mid-battle and attack each other without knowing it, using their real stats.",
    "When one takes fatal damage, everyone sees who they've been fighting. The victor gains <b>STR +5, DEX +5</b> and disadvantage on mental checks; the defeated wakes with only <b>1 death save</b> left.",
  ] },
};

export const GHOSTS = {
  fear: { name: "Tobin the Lamplighter", task: "Lighting lamps that are already lit, looking over his shoulder.", read: "\"Did you see him? The man with the knife? He's always just behind me. Always.\" He doesn't stop walking.", piece: "His everyday fear of being murdered.", ritual: "Walk him to the chapel and show him there's nobody behind him (WIS 14)." },
  denial: { name: "Ysolde Marrow", task: "Waiting at the end of the pier for a ship.", read: "\"My boy's on the Gannet. She's late, that's all. Ships are late.\" The Gannet's mast is sticking out of the water in the harbor behind her.", piece: "A mother's denial that her son drowned in a shipwreck.", ritual: "Read her the Gannet's name from the harbor ledger, gently (CHA 15)." },
  sickness: { name: "Little Wren", task: "Sitting up in the infirmary bed, coughing, smiling.", read: "\"The doctor says I'll be better by spring. Is it spring yet?\" Her hands are very cold.", piece: "The sadness of fighting a disease she was never going to beat.", ritual: "Sit with her until the bell rings, and tell her the truth (WIS 13)." },
};

export const POET = {
  verse: [
    "She kept the lantern in the window, she kept my supper warm,",
    "she walked the cliff path every evening, even in the storm.",
    "I sailed to find her something golden, I sailed to bring her pearls,",
    "and came home to a cold window and the quiet of the world.",
  ],
  choices: [["The sea", false], ["His wife, who waited for him", true], ["His mother", false], ["The Lord of the castle", false]],
  right: "He stops playing and looks at you properly for the first time. \"Her name was Annick.\" He presses the lute into your hands. Once per fight, playing it turns hostile enemies neutral for a turn.",
  wrong: "\"WRONG!\" He leaps up onto the fountain, brandishing the lute like a war axe, and starts insulting your mother in rhyme. He's hostile now, absurdly so.",
};

export const LORD = { name: "The Lord of Clarity", sub: "Ghost lord of the Sanctuary", read: "A tall figure made of pale, cold light, wearing a crown of the same. He holds three glowing shards in his hands and can't put them down.\n\n\"They were so afraid,\" he says. \"I only meant to carry it for them for a while.\"", stats: { HP: 220, AC: 16, SPD: 30, STR: "14 (+2)", DEX: "12 (+1)", CON: "16 (+3)", INT: "18 (+4)", WIS: "20 (+5)", CHA: "18 (+4)" },
  abilities: ["Clarity (Combat, 1 action): one creature sees its own worst memory clearly. WIS save 16 or stunned for a round.", "Borrowed Grief (Combat, passive): while he holds a soul piece, he takes half damage from that piece's owner's friends.", "Calling Light (Combat, 2 actions): a beam of searing light on a 10 ft circle, 4d10 radiant damage.", "Release (RP): if all three pieces are restored by ritual, he bows, thanks you, and fades."] };

export const DEMON = { name: "Brimstone Demon", sub: "Death's Door · only the fumed can see it", read: "A thing of cinder and horns that steps out of the fire only you can see.", stats: { HP: 40, AC: 13, SPD: 30 }, abilities: ["Claw: each hit needs a CHA save of 10. Three hits and you walk to the edge."] };
