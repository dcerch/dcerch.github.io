// 16-Bit Gridiron: teams, rosters, plays, rating helpers and saves. All names are original.
"use strict";
const DATA = (() => {
  const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const TEAMS = [
    { id: "DRG", city: "DIAL-UP", name: "DRAGONS", c1: "#c8202a", c2: "#ffd800", r: 62 },
    { id: "FLP", city: "FLOPPY", name: "FALCONS", c1: "#1e50c8", c2: "#e8e8e8", r: 66 },
    { id: "CTH", city: "CATHODE", name: "COBRAS", c1: "#1a8a3a", c2: "#f0f0f0", r: 70 },
    { id: "MDM", city: "MODEM", name: "MAVERICKS", c1: "#e07818", c2: "#1c1c58", r: 64 },
    { id: "PXL", city: "PIXEL", name: "PIRATES", c1: "#262626", c2: "#d8d8d8", r: 74 },
    { id: "TRB", city: "TURBO", name: "TITANS", c1: "#6a2ab0", c2: "#ffd800", r: 78 },
    { id: "JOY", city: "JOYSTICK", name: "JAGUARS", c1: "#108a90", c2: "#101010", r: 68 },
    { id: "CAS", city: "CASSETTE", name: "COMETS", c1: "#b0b0b0", c2: "#c01818", r: 60 },
    { id: "ARC", city: "ARCADE", name: "ACES", c1: "#ffd800", c2: "#1a1a1a", r: 80 },
    { id: "VHS", city: "VHS", name: "VIPERS", c1: "#7a1020", c2: "#f0c890", r: 72 },
    { id: "BMP", city: "BITMAP", name: "BEARS", c1: "#5a3a1a", c2: "#f08a20", r: 58 },
    { id: "BBS", city: "BBS", name: "BANDITS", c1: "#e83a90", c2: "#18d8f0", r: 76 }
  ];
  const COLLEGES = [
    { id: "CST", city: "CARTRIDGE", name: "STATE", c1: "#a01818", c2: "#f0f0f0", r: 64 },
    { id: "FTU", city: "FLOPPY", name: "TECH", c1: "#18306a", c2: "#f0c020", r: 60 },
    { id: "DUU", city: "DIAL-UP", name: "U", c1: "#10804a", c2: "#f8f8f8", r: 58 },
    { id: "MAM", city: "MAINFRAME", name: "A&M", c1: "#5a1a6a", c2: "#d8d8d8", r: 66 },
    { id: "SIL", city: "SILICON", name: "STATE", c1: "#d86818", c2: "#202020", r: 62 },
    { id: "BIO", city: "BIOS", name: "COLLEGE", c1: "#20a0d8", c2: "#102040", r: 56 },
    { id: "RAM", city: "RAM", name: "UNIVERSITY", c1: "#c8a020", c2: "#2a2a2a", r: 68 },
    { id: "IRQ", city: "IRQ", name: "INSTITUTE", c1: "#606060", c2: "#e02020", r: 54 }
  ];
  const FIRST = "A B C D E F G H J K L M N P R S T V W".split(" ");
  const LAST = ["ADAMS", "BAKER", "BRYANT", "CARTER", "COLE", "DAVIS", "DIXON", "ELLIS", "FOSTER", "GRANT", "GREEN", "HAYES", "HILL", "HOLT",
    "JAMES", "JONES", "KANE", "KING", "LANE", "LEWIS", "LONG", "MASON", "MILLER", "MOORE", "NASH", "OWENS", "PARKER", "PRICE", "REED", "RILEY",
    "ROSS", "SCOTT", "SHAW", "STONE", "TATE", "TODD", "TUCKER", "VANCE", "WADE", "WARD", "WEST", "WOOD", "YOUNG", "BOOTH", "CROSS", "DRAKE",
    "FLYNN", "GRAY", "HOOPER", "KNOX", "LYNCH", "MARSH", "NOLAN", "PIKE", "QUINN", "RHODES", "SLOAN", "STEELE", "VOSS", "WEBB", "ZANE",
    "BYTE", "SPRITE", "PIXLEY", "CMOS", "KILOBY", "MEGAHERTZ", "TURBO", "GIGABYTE"];
  const randName = () => pick(FIRST) + ". " + pick(LAST);

  const OFF = ["QB", "RB", "WR1", "WR2", "TE", "OL1", "OL2"], DEF = ["DL1", "DL2", "LB1", "LB2", "CB1", "CB2", "S"];
  const POS_LABEL = { QB: "QB", RB: "RB", WR1: "WR", WR2: "WR", TE: "TE", OL1: "OL", OL2: "OL", DL1: "DL", DL2: "DL", LB1: "LB", LB2: "LB", CB1: "CB", CB2: "CB", S: "S" };
  const NUMS = { QB: [1, 19], RB: [20, 49], WR1: [80, 89], WR2: [10, 19], TE: [80, 89], OL1: [60, 79], OL2: [60, 79], DL1: [90, 99], DL2: [90, 99], LB1: [50, 59], LB2: [40, 59], CB1: [20, 39], CB2: [20, 39], S: [20, 49] };
  let uid = 1;
  function player(pos, base, name) {
    const v = () => clamp(Math.round(base + rnd(-8, 8)), 40, 99);
    return { id: "p" + (uid++) + Math.random().toString(36).slice(2, 6), pos, name: name || randName(), num: ri(NUMS[pos][0], NUMS[pos][1]),
      spd: v(), hnd: v(), str: v(), arm: v(), acc: v(), blk: v(), tkl: v() };
  }
  function roster(base, named = {}) { return [...OFF, ...DEF].map(p => player(p, base, named[p])); }
  // the default home team has a few familiar faces from the README badge
  const HOME_NAMES = { QB: "D. CERCHIO", RB: "MUGSY", WR1: "SIMBA", WR2: "TIGER" };

  // a team record with a full roster
  function makeTeam(t, base, named) { return { ...t, roster: roster(base ?? t.r, named) }; }
  const ovr = (team, side) => {
    const ps = team.roster.filter(p => (side === "O" ? OFF : DEF).includes(p.pos));
    const k = side === "O" ? ["spd", "hnd", "arm", "acc", "blk"] : ["spd", "tkl", "str"];
    return Math.round(ps.reduce((s, p) => s + k.reduce((a, q) => a + p[q], 0) / k.length, 0) / ps.length);
  };
  const stars = r => clamp(Math.round((r - 40) / 12), 0, 5);

  // routes are lists of waypoints [out, down] relative to the player's start; "out" points to that player's sideline.
  // "block" means the player looks for someone to hit; "hand" means the RB takes a handoff.
  const PLAYS = {
    SLANTS: { label: "SLANTS", kind: "pass", routes: { WR1: [[0, 3], [-9, 12]], WR2: [[0, 3], [-9, 12]], TE: [[0, 6], [7, 9]], RB: [[4, 1], [8, 2], [8, 12]] } },
    DEEP: { label: "DEEP", kind: "pass", routes: { WR1: [[0, 50]], WR2: [[0, 50]], TE: [[0, 8], [-6, 26]], RB: [[0, 0.5], [-3, 5]] } },
    OUTS: { label: "OUTS", kind: "pass", routes: { WR1: [[0, 10], [9, 10]], WR2: [[0, 14], [-10, 15]], TE: [[0, 5], [6, 5], [6, 25]], RB: [[5, 0], [8, 3], [9, 22]] } },
    SCREEN: { label: "SCREEN", kind: "pass", screen: true, routes: { WR1: "block", WR2: "block", TE: "block", RB: [[6, -2], [8, -1.5]] } },
    RUN: { label: "HB RUN", kind: "run", routes: { WR1: "block", WR2: "block", TE: "block", RB: "hand" } }
  };
  const PLAY_ORDER = ["SLANTS", "DEEP", "OUTS", "SCREEN", "RUN"];

  // ---------------------------------------------------------------- saves
  const KEY = "gridiron.";
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(KEY + k)); return v ?? d; } catch (_) { return d; } };
  const save = (k, v) => { try { v == null ? localStorage.removeItem(KEY + k) : localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (_) { } };
  const SETTINGS_DEFAULT = { brutal: false, qlen: 240, names: "key", aim: "pull", tapThrow: true };
  const settings = Object.assign({}, SETTINGS_DEFAULT, load("settings", {}));

  return { TEAMS, COLLEGES, OFF, DEF, POS_LABEL, PLAYS, PLAY_ORDER, HOME_NAMES, player, roster, makeTeam, randName, ovr, stars,
    load, save, settings, saveSettings: () => save("settings", settings), rnd, ri, pick, clamp };
})();
