// Proves every Power Tower level is winnable and that the ad's "charge the biggest number" play fails.
// Run: node apps/games/ads/tower/test/solve.js   (exit code 1 if any level is unsolvable)
"use strict";
const T = require("../levels.js");

// a casual player: grab any bonus in reach, otherwise beat the smallest monster you can; never touch traps unless forced
function casual(n) {
  const L = T.build(n);
  if (L.type === "dungeon") {
    let s = T.dInit(L);
    for (;;) {
      const o = T.dOptions(L, s); if (!o.length) return false;
      const score = i => { const c = L.cells[i]; if (c.k === "boss") return s.power > c.v ? 1e9 : -1e9;
        if (c.k === "mul") return 1e6; if (c.k === "add") return 1e5 + c.v; if (c.k === "enemy") return s.power > c.v ? 1e4 - c.v : -1e8;
        if (c.k === "floor") return 0; return -1e3 - c.v; };
      o.sort((a, b) => score(b) - score(a));
      const r = T.dEnter(L, s, o[0]); if (r.dead) return false; if (r.win) return true; s = r.s;
    }
  }
  let s = T.initState(L);
  for (;;) {
    const o = T.options(L, s); if (!o.length) return false;
    const score = i => { const r = L.rooms[i];
      if (r.goal) return 1e9;
      if (r.e) return s.power > r.e ? 1e4 - r.e : -1e8 - r.e;
      if (r.add || r.mul > 1 || r.key || r.shield) return 1e6 + r.add + r.mul;
      return -1e3 - r.sub - r.div; };
    o.sort((a, b) => score(b) - score(a));
    const r = T.enter(L, s, o[0]); if (r.dead) return false; if (r.win) return true; s = r.s;
  }
}

let bad = 0, naiveFails = 0, casualFails = 0;
const t0 = Date.now();
T.LEVELS.forEach((src, n) => {
  const L = T.build(n), t = Date.now(), r = T.solve(n), nv = T.naive(n), cs = casual(n);
  if (!r.ok) bad++;
  if (!nv.ok) naiveFails++;
  if (!cs) casualFails++;
  const desc = L.type === "dungeon" ? `dungeon ${L.cols}x${L.rows}` : `${L.towers.length} towers ${L.rooms.length - 1} rooms`;
  const path = r.path ? (L.type === "dungeon" ? r.path.map(i => `${L.cells[i].k[0]}${L.cells[i].v || ""}`) : r.path.map(i => L.rooms[i].tok)).join(" > ") : "";
  console.log(`${String(n + 1).padStart(2)} ${desc.padEnd(18)} hero ${String(src.hero).padStart(3)} ${r.ok ? "OK " : "BAD"} best ${String(r.best).padStart(6)}`
    + ` naive:${nv.ok ? "wins" : "FAILS(" + nv.why + ")"} casual:${cs ? "wins" : "fails"} ${Date.now() - t}ms  ${process.argv.includes("-v") ? path : ""}`);
});
console.log(`\n${T.LEVELS.length} levels, ${T.LEVELS.length - bad} solvable, naive biggest-first fails ${naiveFails}/${T.LEVELS.length}, casual greedy fails ${casualFails}/${T.LEVELS.length}  (${Date.now() - t0}ms)`);
process.exit(bad ? 1 : 0);
