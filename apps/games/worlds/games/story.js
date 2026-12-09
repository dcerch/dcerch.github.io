// PLAYGROUND RULES: story, staff and games. An original deadly-games world inspired by one of my tabletop oneshots.
// The rules and the six-game structure come from the oneshot; the names, designs and writing here are original.
const st = (hp, ac, spd, str, dex, con, int_, wis, cha) => ({ HP: hp, AC: ac, SPD: spd, STR: str, DEX: dex, CON: con, INT: int_, WIS: wis, CHA: cha });

export const PREMISE =
  "Four hundred broke, desperate people wake up in orange jumpsuits on an island nobody can find on a map.\n\n" +
  "A voice over the speakers explains the deal. Six games over six days, every one of them a children's game you already know. Win all six and you walk away with forty million dollars.\n\n" +
  "It doesn't mention what happens to the people who lose. It doesn't need to. You'll see it in the first five minutes.";

export const START = 400;
export const RULES = [
  ["The announcement", "You're all participants in a series of games that test mind and body. Six games, six days. Win all six and you win up to $40 million in cash."],
  ["The vote", "After every game, the staff offer a vote: a majority can end the games and send everyone home, with nothing."],
  ["Meals", "After every game, the staff hand out small meals, exactly one per surviving player. Nothing in the rules says you can't take someone else's."],
  ["The back room", "A doctor among the players works with two soldiers and two workers to sell organs on the black market. In exchange, a player can get an edge on the next game."],
  ["One lucky day", "If one player is left, they win and get a bank card with the prize money on it."],
];

export const GAMES = [
  { id: "hen", n: 1, name: "Stop & Go", left: 395, read: "A huge field under a painted sky. At the far end stands a three-story wind-up hen with a key in its back. While it sings with its back turned, you run. When it turns around, you freeze. It can see you move.", rule: "Reach the finish line in 60 seconds. Move while the Hen is watching and you're out. Trip (3 or less on a STR or DEX save) and you go down, unless the person behind catches you.", play: "This one's playable: walk while it sings, stop dead when it turns." },
  { id: "brittle", n: 2, name: "Brittle", left: 220, read: "A giant playground with a slide like a mountain. Every player gets a tin with a disc of honey brittle stamped with a shape, and a needle. Carve the shape out whole. Crack the outline and you're out.", rule: "DEX save by shape: Circle 5+, Triangle 10+, Crescent 15+. You pick your tin before you know what's in it." },
  { id: "tug", n: 3, name: "Tug of War", left: 88, read: "Two platforms high above a concrete floor, a thick rope between them, and a blade waiting for the losing side.", rule: "Teams of 10. Each pull is 1d10 + STR modifiers per person. Win three pulls in a row to drag the other team off." },
  { id: "marbles", n: 4, name: "Marbles", left: 44, read: "A fake neighborhood lit up like a summer evening: alleys, doorsteps, laundry lines. Each pair gets twenty marbles, ten each. You'll play your partner. Choose carefully.", rule: "Win all ten of the other player's marbles in 30 minutes. Players can pair with each other or with an NPC. Odd or even works fine." },
  { id: "bridge", n: 5, name: "The Skylight Bridge", left: 18, read: "A bridge of glass panels hanging over a long drop, in pairs, all the way across. In every pair one panel is tempered and one isn't. They look the same.", rule: "18 pairs. Step forward one pair at a time. Guess wrong and you fall. This one's playable too." },
  { id: "kite", n: 6, name: "The Kite Game", left: 2, read: "A sand court painted with the outline of a kite, under rain and floodlights. One attacker, one defender.", rule: "The attacker has to touch the kite's head three times without being pushed out of the lines. The defender only has to push." },
];

export const STAFF = {
  worker: { name: "Worker (one stripe)", sub: "Level 3 · Neutral Evil · Human", read: "The staff's \"civilians.\" They can't speak without a Manager's permission, leave their post or carry guns. They carry the bodies, run the furnace, keep the place clean and hand out the food.", stats: st(100, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)"), abilities: [] },
  soldier: { name: "Soldier (two stripes)", sub: "Level 5 · Neutral Evil · Human", read: "Act on Managers' orders and handle the eliminations. They shoot players who lose, shoot players who break rules, keep everyone in line between games and guard the staff.", stats: st(300, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)"), abilities: ["SMG (1 action, no cooldown): 5d20 damage. DEX save of 15+ for half.", "Revolver (1 action, no cooldown): 2d20 damage. DEX save of 15+ for half.", "Reload (1/2 action, no cooldown): refill the current weapon."] },
  manager: { name: "Manager (three stripes)", sub: "Level 7 · Lawful Evil · Human", read: "Run the games: give the Soldiers orders, discipline the staff and make calls on the spot. They talk more freely than anyone else, and act as the games' ambassadors.", stats: st(200, 10, 10, "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)", "10 (+0)"), abilities: ["Radio (1 action, 1 turn cooldown): two soldiers arrive next turn.", "Revolver (1 action, no cooldown): 2d20 damage. DEX save of 15+ for half.", "Reload (1/2 action, no cooldown): refill the current weapon."] },
  ringmaster: { name: "The Ringmaster", sub: "Level 10 · Lawful Evil · Human", read: "Watches everything from a wall of screens and steps in when something goes wrong, like a staff member caught stealing. He answers to the Host, carries out their orders and keeps the guests entertained.", stats: st(400, 15, 20, "12 (+1)", "14 (+2)", "10 (+0)", "14 (+2)", "14 (+2)", "10 (+0)"), abilities: [] },
  guests: { name: "The Guests", sub: "Level 10 · Chaotic Evil · Human", read: "Very rich men in golden animal masks (lion, bull, panther, elk, falcon, bear) who come to watch, drink, and bet on which players live.", stats: st(100, 10, 5, "8 (-1)", "8 (-1)", "8 (-1)", "8 (-1)", "8 (-1)", "16 (+3)"), abilities: [] },
};

export const AREAS = {
  dorm: { name: "The Dormitory", read: "A huge gymnasium of a room. Bunk beds five stories high line the walls, a giant screen shows the number of players left, and two big doors lead out to the rest of the facility.", dm: "Votes, meals and the back-room deal happen here between games." },
  stairs: { name: "The Stairwell", read: "Candy-colored stairs that go up, down and sideways in a way that doesn't make sense. The staff march you through it in single file.", dm: "Leads to every game." },
  lounge: { name: "The Guests' Lounge", read: "Dark wood, gold, and a window onto the game below. The guests lounge on cushions and bet on who dies next.", dm: "The Ringmaster plays host here." },
};
