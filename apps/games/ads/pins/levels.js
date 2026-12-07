/* Pull the Pin! — level data. World is 320×500; tower interior x 34..286, y 42..466 (outer walls added by the engine).
   walls: [x,y,w,h]   ramps: [ax,ay,bx,by,thickness]   br: breakable walls [x,y,w,h]
   pins: [tipX,tipY,handleX,handleY] (pulled toward the handle)   fl: [type,x,y,w,h] with type w=water l=lava g=gold
   ents: [type,x,feetY,(w for spikes)]   sol: intended solution, pin indices (or [pin, msWaitBefore])   */
"use strict";
(() => {
  const L = [];
  const P = (o) => L.push(o);
  const RESCUE = i => L.push({ rescue: i });

  // ---------------------------------------------------------------- MANOR
  // 1 · one pin, gold rains on Barnaby
  P({ ch: 0, goal: "gold", walls: [], pins: [[36, 200, 298, 200]], fl: [["g", 100, 150, 120, 44]], ents: [["hero", 160, 466]], sol: [0] });
  // 2 · decoy: lava on the left, gold on the right
  P({ ch: 0, goal: "gold", walls: [[154, 42, 12, 196]], pins: [[162, 236, 22, 236], [158, 236, 298, 236]],
    fl: [["l", 40, 160, 110, 70], ["g", 172, 180, 108, 50]], ents: [["hero", 150, 466]], sol: [1] });
  // 3 · water first, then gold, then let it all down (the ad level)
  P({ ch: 0, goal: "gold", walls: [[154, 42, 12, 122], [154, 226, 12, 80]], ramps: [[36, 180, 164, 222, 10], [290, 424, 170, 470, 10]],
    pins: [[160, 166, 22, 166], [160, 166, 298, 166], [160, 306, 298, 286]],
    fl: [["w", 40, 110, 110, 48], ["g", 186, 110, 90, 48], ["l", 170, 246, 112, 44]], ents: [["hero", 70, 466]], sol: [0, [1, 1800], [2, 1600]] });

  // 4 · heads up: drop the crate on the burglar, then open the door
  P({ ch: 0, goal: "chest", walls: [[144, 42, 12, 258]], pins: [[150, 240, 298, 240], [150, 466, 150, 326]],
    ents: [["hero", 70, 466], ["burglar", 214, 466], ["chest", 262, 466], ["crate", 216, 236]], sol: [0, [1, 1500]] });
  // 5 · cool the lava moat, then walk to the chest
  P({ ch: 0, goal: "chest", walls: [[34, 450, 80, 16], [200, 450, 86, 16], [154, 42, 12, 150]], ramps: [[34, 226, 138, 268, 10], [286, 226, 176, 268, 10]],
    pins: [[160, 190, 22, 190], [160, 190, 298, 190]],
    fl: [["w", 40, 140, 108, 44], ["l", 170, 140, 110, 44], ["l", 116, 448, 82, 18]], ents: [["hero", 66, 450], ["chest", 248, 450]], sol: [0] });
  RESCUE(0);
  // 7 · bombs! lava on the fuse blows the floor out from under the gold - the water on top would only spoil it
  P({ ch: 0, goal: "gold", walls: [[154, 42, 12, 424], [166, 210, 46, 10]], br: [[34, 170, 120, 12]],
    pins: [[160, 110, 298, 110], [160, 166, 298, 166]],
    fl: [["g", 40, 120, 108, 48], ["w", 170, 64, 110, 42], ["l", 170, 128, 110, 34]],
    ents: [["hero", 90, 466], ["bomb", 190, 210], ["burglar", 240, 466]], sol: [1, [0, 1500]] });  // 8 · toast the burglar, cool the floor, open the door
  P({ ch: 0, goal: "chest", walls: [[144, 42, 12, 258]], pins: [[150, 270, 298, 270], [150, 170, 298, 170], [150, 466, 150, 326]],
    fl: [["l", 160, 238, 120, 28], ["w", 160, 120, 120, 42]],
    ents: [["hero", 64, 466], ["burglar", 210, 466], ["chest", 262, 466]], sol: [0, [1, 1600], [2, 2400]] });
  // 9 · spikes below: pave them with stone before Barnaby drops
  P({ ch: 0, goal: "lady", walls: [[154, 42, 12, 214], [34, 450, 50, 16], [166, 450, 120, 16]], ramps: [[286, 300, 132, 356, 10]],
    pins: [[160, 250, 298, 250], [160, 150, 298, 150], [160, 180, 22, 180]],
    fl: [["l", 170, 224, 110, 24], ["w", 170, 104, 110, 40]],
    ents: [["hero", 110, 176], ["lady", 250, 450], ["spikes", 125, 466, 80]], sol: [0, [1, 1800], [2, 2600]] });  // 10 · she's freezing: feed the fireplace (and keep the water away from it)
  P({ ch: 0, goal: "fire", walls: [[154, 42, 12, 350], [154, 446, 12, 20]],
    pins: [[160, 110, 22, 110], [160, 210, 22, 210], [160, 200, 298, 200]],
    fl: [["w", 40, 62, 108, 44], ["l", 40, 172, 108, 32], ["w", 172, 150, 108, 44]],
    ents: [["fire", 90, 466], ["lady", 204, 466], ["hero", 246, 466]], sol: [1] });  // 11 · the full heist: toast, cool, shower of gold, door
  P({ ch: 0, goal: "gold", walls: [[144, 42, 12, 258]], pins: [[150, 110, 298, 110], [150, 190, 298, 190], [150, 270, 298, 270], [150, 466, 150, 326]],
    fl: [["g", 160, 64, 120, 42], ["w", 160, 142, 120, 44], ["l", 160, 230, 120, 36]],
    ents: [["hero", 60, 466], ["burglar", 214, 466]], need: 0.4, sol: [2, [1, 1600], [0, 1800], [3, 1800]] });
  RESCUE(1);

  // ---------------------------------------------------------------- helpers for remixes
  const MX = x => 320 - x;
  const mirror = d => Object.assign({}, d, {
    walls: (d.walls || []).map(w => [MX(w[0] + w[2]), w[1], w[2], w[3]]), br: (d.br || []).map(w => [MX(w[0] + w[2]), w[1], w[2], w[3]]),
    ramps: (d.ramps || []).map(r => [MX(r[0]), r[1], MX(r[2]), r[3], r[4]]), pins: (d.pins || []).map(p => [MX(p[0]), p[1], MX(p[2]), p[3]]),
    fl: (d.fl || []).map(f => [f[0], MX(f[1] + f[3]), f[2], f[3], f[4]]), ents: (d.ents || []).map(e => [e[0], MX(e[1]), e[2], e[3]])
  });
  const remix = (i, o = {}, flip = true, swap = {}) => {
    const d = flip ? mirror(L[i]) : Object.assign({}, L[i]);
    d.ents = d.ents.map(e => [swap[e[0]] || e[0], e[1], e[2], e[3]]);
    return Object.assign(d, o);
  };

  // ---------------------------------------------------------------- GARDEN (wolves, cats, crates)
  // 13 · the wolf gets a crate, Barnaby gets the gold
  P(remix(3, { ch: 1, goal: "gold", fl: [["g", 36, 200, 56, 36]] }, true, { burglar: "wolf", chest: "-" }));
  L[L.length - 1].ents = L[L.length - 1].ents.filter(e => e[0] !== "-");
  // 14 · kitty across the lava moat
  P(remix(4, { ch: 1, goal: "cat" }, true, { chest: "cat" }));
  // 15 · the shed bomb: lava on the fuse (the water only spoils it)
  P({ ch: 1, goal: "chest", walls: [[206, 42, 12, 338], [218, 150, 12, 152], [240, 400, 46, 8]], br: [[206, 380, 12, 86]],
    pins: [[224, 220, 298, 220], [224, 300, 298, 300]],
    fl: [["w", 232, 172, 52, 44], ["l", 232, 268, 52, 30]],
    ents: [["hero", 70, 466], ["chest", 236, 466], ["wolf", 266, 466], ["bomb", 262, 400]], sol: [1, [0, 1600]] });
  // 16 · spike pit in the garden: pave it, then drop down to the chest
  P(remix(8, { ch: 1, goal: "chest" }, true, { lady: "chest" }));
  // 17 · two wolves, two doors: only one door is worth opening
  P({ ch: 1, goal: "chest", walls: [[100, 42, 12, 270], [208, 42, 12, 270], [34, 236, 66, 10]],
    pins: [[214, 240, 298, 240], [106, 466, 106, 336], [214, 466, 214, 336]],
    fl: [["g", 40, 200, 56, 34], ["g", 222, 206, 22, 30]],
    ents: [["hero", 160, 466], ["wolf", 66, 466], ["wolf", 244, 466], ["chest", 272, 466], ["crate", 262, 236]], sol: [0, [2, 1500]] });
  RESCUE(2);
  // 18 · cold night in the garden: feed the stove, keep the water away
  P(remix(9, { ch: 1 }, true));
  // 19 · the classic, mirrored: water, gold, then the floor
  P(remix(2, { ch: 1 }, true));
  // 21 · kitty locked in the shed: blow the wall with the bomb on the roof, then cool the drips
  P({ ch: 1, goal: "cat", walls: [[154, 42, 12, 200], [190, 368, 96, 12], [190, 348, 8, 20]], br: [[190, 380, 12, 86]], ramps: [[36, 262, 214, 326, 10]],
    pins: [[160, 236, 298, 236], [160, 236, 22, 236]],
    fl: [["w", 170, 190, 112, 42], ["l", 40, 196, 110, 36]],
    ents: [["hero", 60, 466], ["bomb", 222, 368], ["cat", 256, 466]], sol: [1, [0, 2000]] });
  // 22 · the wolf's den: toast, cool, open
  P(remix(7, { ch: 1 }, true, { burglar: "wolf" }));
  // 23 · garden heist
  P(remix(10, { ch: 1 }, true, { burglar: "wolf" }));
  RESCUE(3);

  // ---------------------------------------------------------------- LIGHTHOUSE (pirates, sea water)
  // 25 · the pirate can't swim
  P({ ch: 2, goal: "chest", walls: [[154, 42, 12, 258]], pins: [[160, 200, 298, 200], [160, 466, 160, 326]],
    fl: [["w", 168, 98, 116, 98]], ents: [["hero", 64, 466], ["pirate", 214, 466], ["chest", 264, 466]], sol: [0, [1, 2600]] });
  // 26 · the right pin out of three
  P({ ch: 2, goal: "gold", walls: [[112, 42, 12, 200], [196, 42, 12, 200]], pins: [[118, 236, 22, 236], [118, 236, 202, 236], [202, 236, 298, 236]],
    fl: [["l", 36, 170, 74, 60], ["g", 126, 160, 68, 70], ["l", 210, 170, 74, 60]], ents: [["hero", 160, 466]], need: 0.4, sol: [1] });
  // 27 · crates overboard: bonk the pirate, open the hatch
  P(remix(3, { ch: 2, goal: "lady" }, false, { burglar: "pirate", chest: "lady" }));
  // 28 · the captain's chest: toast the pirate, cool the deck, open the door
  P(remix(7, { ch: 2 }, false, { burglar: "pirate" }));
  // 29 · powder keg on the ledge
  P(remix(14, { ch: 2 }, true, { wolf: "pirate" }));
  L[L.length - 1].ents = L[L.length - 1].ents.filter(e => e[0] !== "-");
  RESCUE(4);
  // 31 · freezing keeper: light the stove
  P(remix(9, { ch: 2 }, false));
  // 32 · spikes on the rocks: pave, drop, hug
  P(remix(8, { ch: 2 }, false));
  // 33 · the cat in the lamp room
  P(remix(20, { ch: 2 }, true));
  // 34 · drown the pirate, then let the gold rain (the lava stays put!)
  P({ ch: 2, goal: "gold", walls: [[144, 42, 12, 258]], pins: [[150, 110, 298, 110], [150, 190, 298, 190], [150, 280, 298, 280], [150, 466, 150, 326]],
    fl: [["l", 160, 64, 120, 42], ["g", 160, 146, 120, 40], ["w", 160, 220, 120, 56]],
    ents: [["hero", 60, 466], ["pirate", 214, 466]], sol: [2, [1, 2400], [3, 1600]] });
  // 35 · the keeper's last heist
  P(remix(10, { ch: 2 }, false, { burglar: "pirate" }));
  RESCUE(5);

  window.PINS_DEMO = 2;
  window.PINS_LEVELS = L;
  window.PINS_RESCUE = RESCUE;
})();