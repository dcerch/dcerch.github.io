// =====================================================================
//  desktop.js — a small Windows 95-style shell: icons, windows, taskbar,
//  Start menu, dialogs. Programs are iframes or little built-in views.
// =====================================================================
import { ICONS } from "./icons.js";
import { paint, WALLPAPERS, PATTERNS, ERAS, isDark } from "./wallpapers.js";
import { PROFILE, APPS, TRINKETS, CERTIFICATIONS, VOLUNTEERING, ARCHIVE } from "../data.js";
import { sfx, isMuted, setMuted } from "../audio.js";
import { SCHEMES, curScheme, applyScheme, SAVERS, curSaver, curWait, runSaver } from "./screensaver.js";

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const h = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const small = () => window.innerWidth <= 700;
const TB = 30;

// ---------------------------------------------------------------- programs
// word-wrap a paragraph at 64 columns, like a note typed in Notepad with hard returns
const wrap = (s, n = 64) => s.split(" ").reduce((lines, w) => { const l = lines[lines.length - 1]; if ((l + " " + w).trim().length > n) lines.push(w); else lines[lines.length - 1] = (l + " " + w).trim(); return lines; }, [""]).join("\n");
const ABOUT = `ABOUT.TXT
=========

${PROFILE.note.map(p => wrap(p)).join("\n\n")}


WHERE I'VE BEEN
---------------
${PROFILE.career.map(c => "  * " + c.org + " - " + c.role + " (" + c.when + ")").join("\n")}

CERTIFICATIONS
--------------
${CERTIFICATIONS.map(c => "  * " + c.name + (c.code && !c.name.includes(c.code) ? " (" + c.code + ")" : "")).join("\n")}

GIVING BACK
-----------
${VOLUNTEERING.map(v => "  * " + v.name).join("\n")}

WHAT'S ON THIS COMPUTER
-----------------------
  Navigator 3.5 .... the house that holds everything I've built
  Navigator 3.9 .... the same house, a couple of years later
                     (both an homage to Packard Bell Navigator)
  LinkedIn ......... my professional side
  My Apps .......... Ranked Choice Voting, Secret Santa, Kojima
                     Name Generator, Lost at Sea, Squeeze Play
                     (cold-press juice recipes) and more
  Toolbox .......... ${TRINKETS.length} tiny web tools (the junk drawer)
  Games ............ Solitaire, Minesweeper, Space Pinball,
                     16-Bit Gridiron, DOOM,
                     Commander Keen 4, Arkanoid, Elder Scrolls
                     Arena + Daggerfall, King's Quest, Settlers II,
                     Day of the Tentacle, Yoda Stories, Fable,
                     Lemmings, The Lost Vikings, I Have No Mouth
                     and I Must Scream, Robot Rage, On the Run,
                     Victor Vector & Yondo
  Paint ............ go on, draw something
  Recycle Bin ...... my old green-screen homepage and the apps
                     I've retired. I couldn't bring myself to
                     empty it.

TIPS
----
  * Double-click icons. On a phone, a single tap works.
  * Drag icons around, or drag on the desktop to select a few.
  * Right-click the desktop for Properties: there are wallpapers
    from 3.1 all the way to XP.
  * Start > Run... understands a few commands. Try "help".
  * Something about the Navigator house is... curious.
`;
const archiveNote = a => `${a.file}
${"=".repeat(a.file.length)}

${a.title}
Category: ${a.cat}
Status:   RETIRED

${wrap(a.desc)}

Built with:
${a.stack.map(s => "  * " + s).join("\n")}

The source has been removed. This note is all that's left, kept
here so I remember I made it.
`;

const P = {
  mycomputer: { title: "My Computer", icon: "computer", folder: ["navigator", "navigator39", "apps", "games", "accessories", "toolbox", "floppy", "controlpanel", "recycle"], w: 460, h: 300 },
  navigator: { title: "Navigator 3.5", icon: "navigator", url: "navigator.html?v=3.5", w: 646, h: 482, label: "Navigator 3.5", desc: "Packard Bell Navigator 3.5-style house (1995)" },
  navigator39: { title: "Navigator 3.9", icon: "navigator39", url: "navigator.html?v=3.9", w: 806, h: 602, label: "Navigator 3.9", desc: "Packard Bell Navigator 3.9-style house (1997)" },
  linkedin: { title: "Dominic Cerchio — LinkedIn", icon: "linkedin", view: "linkedin", w: 480, h: 560, label: "LinkedIn" },
  about: { title: "ABOUT.TXT - Notepad", icon: "textfile", view: "notepad", text: ABOUT, w: 580, h: 440, label: "ABOUT.TXT" },
  notepad: { title: "Untitled - Notepad", icon: "notepad", view: "notepad", text: "", w: 480, h: 340, label: "Notepad" },
  solitaire: { title: "Solitaire", icon: "solitaire", url: "apps/win95/solitaire.html?embed=1", w: 720, h: 540 },
  minesweeper: { title: "Minesweeper", icon: "minesweeper", url: "apps/win95/minesweeper.html?embed=1", w: 260, h: 360 },
  pinball: { title: "Space Pinball", icon: "pinball", url: "apps/win95/pinball.html?embed=1", w: 820, h: 640, label: "3D Pinball" },
  paint: { title: "untitled - Paint", icon: "paint", url: "apps/win95/paint.html?embed=1", w: 820, h: 600, label: "Paint" },
  doom: { title: "DOOM", icon: "doom", url: "apps/doom/index.html", w: 660, h: 470 },
  keen4: { title: "Commander Keen 4", icon: "keen", url: "apps/keen4/index.html", w: 660, h: 500, label: "Commander Keen 4", desc: "Secret of the Oracle (1991), the freely-distributable shareware episode in DOSBox" },
  ontherun: { title: "On the Run", icon: "ontherun", url: "apps/games/arcade.html?g=ontherun", w: 820, h: 600, desc: "The Miniclip getaway driver, plus a tribute you can still play" },
  robotrage: { title: "Robot Rage", icon: "robotrage", url: "apps/games/arcade.html?g=robotrage", w: 820, h: 620, desc: "Robot arena combat, remade online by KonsomeJona (itch.io)" },
  victorvector: { title: "Victor Vector & Yondo", icon: "victorvector", url: "apps/games/arcade.html?g=victorvector", w: 700, h: 480, desc: "The Cyberplasm Formula (Sanctuary Woods, 1993), streamed by yag.im" },
  arkanoid: { title: "Arkanoid", icon: "arkanoid", url: "apps/games/arcade.html?g=arkanoid", w: 760, h: 560, desc: "Taito's brick breaker (DOS, 1988) via the Internet Archive" },
  arena: { title: "The Elder Scrolls: Arena", icon: "arena", url: "apps/games/arcade.html?g=arena", w: 820, h: 600, label: "TES Arena", desc: "Bethesda, 1994, via the Internet Archive" },
  daggerfall: { title: "The Elder Scrolls II: Daggerfall", icon: "daggerfall", url: "apps/games/arcade.html?g=daggerfall", w: 820, h: 600, label: "TES Daggerfall", desc: "Bethesda, 1996, via the Internet Archive" },
  kq1: { title: "King's Quest", icon: "kq1", url: "apps/games/arcade.html?g=kq1", w: 820, h: 600, label: "King's Quest", desc: "Quest for the Crown (Sierra, 1984) via the Internet Archive, or your own copy in DOSBox" },
  settlers2: { title: "The Settlers II: Gold Edition", icon: "settlers2", url: "apps/games/arcade.html?g=settlers2", w: 860, h: 640, label: "Settlers II", desc: "Blue Byte, 1996, via the Internet Archive, or your own copy in DOSBox" },
  dott: { title: "Day of the Tentacle", icon: "dott", url: "apps/games/arcade.html?g=dott", w: 820, h: 600, label: "Day of the Tentacle", desc: "LucasArts, 1993, via the Internet Archive, or your own copy in DOSBox" },
  yoda: { title: "Star Wars: Yoda Stories", icon: "yoda", url: "apps/games/arcade.html?g=yoda", w: 720, h: 600, label: "Yoda Stories", desc: "LucasArts (Game Boy Color, 1999) via RetroGames.cc" },
  fable: { title: "Fable (1996)", icon: "fable", url: "apps/games/arcade.html?g=fable", w: 820, h: 600, label: "Fable", desc: "Simbiosis, 1996, via the Internet Archive, or your own copy in DOSBox" },
  lemmings: { title: "Lemmings", icon: "lemmings", url: "apps/games/arcade.html?g=lemmings", w: 820, h: 600, desc: "DMA Design / Psygnosis, 1991, via the Internet Archive, or your own copy in DOSBox" },
  vikings: { title: "The Lost Vikings", icon: "vikings", url: "apps/games/arcade.html?g=vikings", w: 820, h: 600, label: "Lost Vikings", desc: "Blizzard / Interplay, 1993, via the Internet Archive, or your own copy in DOSBox" },
  ihnm: { title: "I Have No Mouth, and I Must Scream", icon: "ihnm", url: "apps/games/arcade.html?g=ihnm", w: 820, h: 600, label: "I Have No Mouth", desc: "Cyberdreams, 1995, via the Internet Archive, or your own copy in DOSBox" },
  iexplore: { title: "dom 95 Start Page - Internet Explorer", icon: "iexplore", url: "apps/win95/iexplore.html?embed=1", w: 820, h: 600, label: "Internet Explorer", desc: "Browse the 1990s web through the Internet Archive's Wayback Machine" },
  domonline: { title: "America Online", icon: "domonline", url: "apps/win95/domonline.html?embed=1", w: 780, h: 560, label: "America Online", desc: "Dial in to America Online, 1996-style. Speakers up." },
  inbox: { title: "Inbox - Outlook Express", icon: "inbox", url: "apps/win95/inbox.html?embed=1", w: 760, h: 540, label: "Inbox", desc: "Letters from Dom. Write back through LinkedIn." },
  freecell: { title: "FreeCell", icon: "freecell", url: "apps/win95/freecell.html?embed=1", w: 640, h: 480 },
  hearts: { title: "Hearts", icon: "hearts", url: "apps/win95/hearts.html?embed=1", w: 640, h: 520 },
  ski: { title: "SkiFree", icon: "ski", url: "apps/win95/ski.html?embed=1", w: 640, h: 480, desc: "Ski downhill. Don't stop. Something is out there." },
  gridiron: { title: "16-Bit Gridiron", icon: "gridiron", url: "apps/games/gridiron/index.html?embed=1", w: 860, h: 600, label: "16-Bit Gridiron", desc: "Retro arcade football: player names, a Career mode and a Brutal mode" },
  calc: { title: "Calculator", icon: "calc", url: "apps/win95/calc.html?embed=1", w: 262, h: 236 },
  wordpad: { title: "Document - WordPad", icon: "wordpad", url: "apps/win95/wordpad.html?embed=1", w: 646, h: 462, label: "WordPad" },
  apps: { title: "My Apps", icon: "apps", folder: [], w: 480, h: 300 },
  games: { title: "Games", icon: "folder", w: 420, h: 240, folder: ["gamesbuilt", "gamesemu"] },
  gamesbuilt: { title: "Built for dom 95", icon: "folder", w: 560, h: 340, folder: ["adgames", "worlds", "gridiron", "ontherun", "doom", "app-kojima", "app-lostatsea", "app-everybodyisjohn"], desc: "Games written for this site, in this repo's code" },
  adgames: { title: "As Seen in Ads", icon: "adsfolder", w: 460, h: 260, folder: ["pins", "tower", "runner", "frost"], desc: "The mobile-game ads that look nothing like the game. Here, the ad IS the game." },
  pins: { title: "Pull the Pin!", icon: "pins", url: "apps/games/ads/pins/index.html?embed=1", w: 420, h: 740, label: "Pull the Pin!", desc: "Pull the pins in the right order. Water beats lava. Only a few percent can solve it (apparently)." },
  tower: { title: "Power Tower", icon: "tower", url: "apps/games/ads/tower/index.html?embed=1", w: 420, h: 740, label: "Power Tower", desc: "Drag the knight into rooms with smaller numbers and absorb their power." },
  runner: { title: "Gate Runner", icon: "runner", url: "apps/games/ads/runner/index.html?embed=1", w: 420, h: 740, label: "Gate Runner", desc: "Pick the right math gates, grow the squad, and take down the boss." },
  worlds: { title: "Oneshot Worlds", icon: "worldsfolder", w: 560, h: 260, folder: ["reactor", "worldonfire", "lanternrow", "pitchblack", "sanctuary", "playground"], desc: "My tabletop oneshots as walkable 3D worlds, with first-person, third-person and aerial views" },
  reactor: { title: "Ichor Reactor One", icon: "reactor", url: "apps/games/worlds/reactor/index.html?embed=1", w: 960, h: 620, max: true, label: "Ichor Reactor One", desc: "Ride a stolen train into a reactor, plant the charges and get out before it blows" },
  worldonfire: { title: "World on Fire", icon: "worldonfire", url: "apps/games/worlds/fire/index.html?embed=1", w: 960, h: 620, max: true, label: "World on Fire", desc: "An open world under a burning empire: gather your party in Smolder and take the map back" },
  lanternrow: { title: "Trouble on Lantern Row", icon: "lanternrow", url: "apps/games/worlds/wallmarket/index.html?embed=1", w: 960, h: 620, max: true, label: "Lantern Row", desc: "A walled neon market under the plate: play the Don or his scouts and hold the Row when the siege comes" },
  pitchblack: { title: "Pitch Black", icon: "pitchblack", url: "apps/games/worlds/pitch/index.html?embed=1", w: 960, h: 620, max: true, label: "Pitch Black", desc: "A gothic estate gone to rot: hire a party in the Hamlet and push into the dark while torch, nerve and food run out" },
  sanctuary: { title: "Oblivion's Sanctuary", icon: "sanctuary", url: "apps/games/worlds/sanctuary/index.html?embed=1", w: 960, h: 620, max: true, label: "Oblivion's Sanctuary", desc: "A fishing town of ghosts who don't know they're dead, and the castle that keeps them" },
  playground: { title: "Playground Rules", icon: "playground", url: "apps/games/worlds/games/index.html?embed=1", w: 960, h: 620, max: true, label: "Playground Rules", desc: "Six deadly children's games on a hidden island; Stop & Go and the glass bridge are playable" },
  frost: { title: "Frost Camp", icon: "frost", url: "apps/games/ads/frost/index.html?embed=1", w: 420, h: 740, label: "Frost Camp", desc: "Keep the furnace burning or everyone freezes." },
  gamesemu: { title: "Emulated & Classic", icon: "folder", w: 620, h: 420, folder: ["keen4", "arkanoid", "arena", "daggerfall", "kq1", "settlers2", "dott", "yoda", "fable", "lemmings", "vikings", "ihnm", "robotrage", "victorvector"], desc: "The originals, running in DOSBox or played from the sites that preserve them" },
  accgames: { title: "Games", icon: "folder", w: 460, h: 260, folder: ["solitaire", "freecell", "hearts", "minesweeper", "pinball", "ski"], desc: "The games that came with Windows" },
  accessories: { title: "Accessories", icon: "folder", folder: ["accgames", "calc", "notepad", "paint", "wordpad", "iexplore", "inbox", "domonline"], w: 460, h: 260 },
  toolbox: { title: "Toolbox", icon: "toolbox", folder: [], w: 560, h: 380 },
  recycle: { title: "Recycle Bin", icon: "recycle", folder: ["archivedfolder", "oldsite"], w: 400, h: 250 },
  archivedfolder: { title: "Archived", icon: "folder", folder: [], w: 420, h: 250, desc: "Apps I've retired. Each one left a note." },
  oldsite: { title: "dominiccerchio — the old homepage", icon: "terminal", url: "terminal.html", w: 760, h: 560, label: "old_homepage.htm" },
  terminal: { title: "MS-DOS Prompt", icon: "terminal", url: "terminal.html", w: 760, h: 560, label: "MS-DOS Prompt" },
  floppy: { title: "3½ Floppy (A:)", icon: "floppy", folder: ["oldsite"], w: 380, h: 240 },
  controlpanel: { title: "Display Properties", icon: "settings", view: "display", w: 400, h: 410, label: "Display", dialog: true },
  help: { title: "Help", icon: "help", view: "help", w: 460, h: 380 },
  run: { title: "Run", icon: "run", view: "run", w: 360, h: 170, dialog: true },
  find: { title: "Find: All Files", icon: "find", view: "find", w: 420, h: 360 },
  welcome: { title: "Welcome", icon: "computer", view: "welcome", w: 540, h: 320, dialog: true }
};
Object.entries(APPS).forEach(([id, a]) => {
  const icon = { juicer: "juice" }[id] || "apps";
  P["app-" + id] = { title: a.title, icon, url: a.url, w: 900, h: 640, desc: a.desc };
  P.apps.folder.push("app-" + id);
});
ARCHIVE.forEach((a, i) => {
  P["arc-" + i] = { title: a.file + " - Notepad", icon: "textfile", view: "notepad", text: archiveNote(a), w: 540, h: 400, label: a.file, desc: a.title + " (retired)" };
  P.archivedfolder.folder.push("arc-" + i);
});
TRINKETS.forEach(t => {
  P["tk-" + t.id] = { title: t.name + " — " + t.id, icon: "readme", url: "toolbox.html?embed=1#" + t.id, w: 760, h: 560, label: t.id, desc: t.desc };
  P.toolbox.folder.push("tk-" + t.id);
});
P.apps.folder.push("toolbox", "navigator", "navigator39");

const DESKTOP = ["mycomputer", "navigator", "navigator39", "linkedin", "about", "iexplore", "inbox", "domonline", "solitaire", "minesweeper", "pinball", "gridiron", "paint", "doom", "app-juicer", "apps", "toolbox", "recycle"];

// ---------------------------------------------------------------- wallpaper
const wp = $("#wallpaper");
const curWallpaper = () => { const v = localStorage.getItem("w95.wallpaper") || "hills"; return v === "teal" ? "none" : WALLPAPERS.some(w => w.id === v) ? v : "hills"; };
const curPattern = () => { const v = localStorage.getItem("w95.pattern") || "(None)"; return v in PATTERNS ? v : "(None)"; };
function applyWallpaper() {
  const id = curWallpaper(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  document.body.classList.toggle("wp-teal", !isDark(id));
  paint(wp, id, curPattern(), Math.round(window.innerWidth * dpr), Math.round(window.innerHeight * dpr), dpr);
}
let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(applyWallpaper, 150); });
applyWallpaper();

// ---------------------------------------------------------------- desktop icons
function iconEl(id, inFolder) {
  const p = P[id];
  const b = h(`<button class="dicon" data-id="${id}" title="${esc(p.desc || p.title)}"><span class="ico">${ICONS[p.icon]}</span><span class="lbl">${esc(p.label || p.title)}</span></button>`);
  b.addEventListener("click", e => {
    if (b._dragged) { b._dragged = false; return; }
    if (!(e.ctrlKey || e.metaKey) || inFolder) { b.parentElement.querySelectorAll(".dicon.sel").forEach(x => x !== b && x.classList.remove("sel")); b.classList.add("sel"); }
    if (e.pointerType === "touch" || matchMedia("(pointer: coarse)").matches) open(id);
  });
  b.addEventListener("dblclick", () => open(id));
  b.addEventListener("keydown", e => { if (e.key === "Enter") open(id); });
  return b;
}
const iconsHost = $("#icons"), desk = $("#desktop");
const CELL = { w: 78, h: 76, pad: 4 };
const POS_KEY = "w95.iconpos.v2";
let iconPos = {};
try { iconPos = JSON.parse(localStorage.getItem(POS_KEY) || "{}"); } catch (e) {}
const savePos = () => localStorage.setItem(POS_KEY, JSON.stringify(iconPos));
const rowsFit = () => Math.max(1, Math.floor((desk.clientHeight - CELL.pad * 2) / CELL.h));
const colsFit = () => Math.max(1, Math.floor((desk.clientWidth - CELL.pad * 2) / CELL.w));
const cellXY = (c, r) => [CELL.pad + c * CELL.w, CELL.pad + r * CELL.h];
DESKTOP.forEach(id => iconsHost.appendChild(iconEl(id)));
const deskIcons = () => [...iconsHost.querySelectorAll(":scope > .dicon")];

// place every icon on a grid cell: saved spots first, then fill the gaps top-to-bottom, left-to-right
function layoutIcons() {
  const rows = rowsFit(), cols = colsFit(), taken = new Set(), place = {};
  const free = () => { for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) if (!taken.has(c + "," + r)) return [c, r]; return [0, 0]; };
  DESKTOP.forEach(id => {
    const s = iconPos[id]; if (!s) return;
    const c = Math.min(cols - 1, s[0]), r = Math.min(rows - 1, s[1]);
    if (!taken.has(c + "," + r)) { taken.add(c + "," + r); place[id] = [c, r]; }
  });
  DESKTOP.forEach(id => { if (!place[id]) { const f = free(); taken.add(f + ""); place[id] = f; } });
  deskIcons().forEach(b => { const [x, y] = cellXY(...place[b.dataset.id]); b.style.left = x + "px"; b.style.top = y + "px"; b._cell = place[b.dataset.id]; });
}
layoutIcons();

// drag icons (all selected ones move together) and snap them to the grid when dropped
iconsHost.addEventListener("pointerdown", e => {
  const b = e.target.closest(".dicon"); if (!b || e.button !== 0 || small()) return;
  if (!b.classList.contains("sel")) {
    if (!(e.ctrlKey || e.metaKey)) deskIcons().forEach(x => x.classList.remove("sel"));
    b.classList.add("sel");
  }
  const sx = e.clientX, sy = e.clientY, group = deskIcons().filter(x => x.classList.contains("sel"));
  const start = group.map(x => [x.offsetLeft, x.offsetTop]);
  let dragging = false;
  const mv = ev => {
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (!dragging && Math.hypot(dx, dy) < 5) return;
    if (!dragging) { dragging = true; b.setPointerCapture(e.pointerId); group.forEach(x => x.classList.add("moving")); document.body.classList.add("dragging"); }
    group.forEach((x, i) => { x.style.left = start[i][0] + dx + "px"; x.style.top = start[i][1] + dy + "px"; });
  };
  const up = () => {
    window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
    if (!dragging) return;
    b._dragged = true; setTimeout(() => (b._dragged = false), 0);
    document.body.classList.remove("dragging");
    const rows = rowsFit(), cols = colsFit();
    const others = new Set(deskIcons().filter(x => !group.includes(x)).map(x => x._cell + ""));
    deskIcons().filter(x => !group.includes(x)).forEach(x => (iconPos[x.dataset.id] = x._cell));
    group.forEach(x => {
      x.classList.remove("moving");
      let c = Math.max(0, Math.min(cols - 1, Math.round((x.offsetLeft - CELL.pad) / CELL.w)));
      let r = Math.max(0, Math.min(rows - 1, Math.round((x.offsetTop - CELL.pad) / CELL.h)));
      // spot taken? walk outward to the nearest free cell
      if (others.has(c + "," + r)) {
        let best = null, bd = 1e9;
        for (let cc = 0; cc < cols; cc++) for (let rr = 0; rr < rows; rr++) {
          if (others.has(cc + "," + rr)) continue; const d = (cc - c) ** 2 + (rr - r) ** 2; if (d < bd) { bd = d; best = [cc, rr]; }
        }
        if (best) [c, r] = best;
      }
      others.add(c + "," + r); iconPos[x.dataset.id] = [c, r];
    });
    savePos(); layoutIcons();
  };
  window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
});

// rubber-band selection on the empty desktop
const isBg = t => t === desk || t === iconsHost;
desk.addEventListener("pointerdown", e => {
  if (!isBg(e.target)) return;
  closeMenus();
  const add = e.ctrlKey || e.metaKey;
  if (!add) deskIcons().forEach(x => x.classList.remove("sel"));
  if (e.button !== 0) return;
  const before = new Set(deskIcons().filter(x => x.classList.contains("sel")));
  const sx = e.clientX, sy = e.clientY, box = h(`<div id="marquee"></div>`);
  let shown = false;
  const mv = ev => {
    const x = Math.min(sx, ev.clientX), y = Math.min(sy, ev.clientY), w = Math.abs(ev.clientX - sx), hh = Math.abs(ev.clientY - sy);
    if (!shown) { if (w + hh < 4) return; shown = true; desk.appendChild(box); document.body.classList.add("dragging"); }
    Object.assign(box.style, { left: x + "px", top: y + "px", width: w + "px", height: hh + "px" });
    deskIcons().forEach(ic => {
      const r = ic.getBoundingClientRect();
      const hit = r.left < x + w && r.right > x && r.top < y + hh && r.bottom > y;
      ic.classList.toggle("sel", add ? before.has(ic) !== hit : hit);
    });
  };
  const up = () => { box.remove(); document.body.classList.remove("dragging"); window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
});
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && (document.activeElement === document.body || document.activeElement?.closest?.("#icons"))) { e.preventDefault(); deskIcons().forEach(x => x.classList.add("sel")); }
});

// right-click menu on the desktop
desk.addEventListener("contextmenu", e => {
  if (!isBg(e.target) && !e.target.closest("#icons > .dicon")) return;
  e.preventDefault(); closeMenus();
  const ic = e.target.closest("#icons > .dicon");
  const items = ic
    ? [["Open", () => open(ic.dataset.id)], "-", ["Properties", () => msgbox(P[ic.dataset.id].label || P[ic.dataset.id].title, esc(P[ic.dataset.id].desc || P[ic.dataset.id].title))]]
    : [["Arrange Icons", () => { iconPos = {}; savePos(); layoutIcons(); }], ["Line up Icons", () => layoutIcons()], "-", ["Refresh", () => { applyWallpaper(); layoutIcons(); }], "-", ["Properties", () => open("controlpanel")]];
  const m = h(`<div class="menu raised" data-menu="1"></div>`);
  items.forEach(it => { if (it === "-") return m.appendChild(document.createElement("hr")); const mi = h(`<button>${esc(it[0])}</button>`); if (it === items[0]) mi.style.fontWeight = "bold"; mi.addEventListener("click", () => { closeMenus(); it[1](); }); m.appendChild(mi); });
  m.style.zIndex = 99999; document.body.appendChild(m);
  m.style.left = Math.min(e.clientX, window.innerWidth - m.offsetWidth - 2) + "px"; m.style.top = Math.min(e.clientY, window.innerHeight - m.offsetHeight - 2) + "px";
});
let lz; window.addEventListener("resize", () => { clearTimeout(lz); lz = setTimeout(layoutIcons, 120); });

// ---------------------------------------------------------------- window manager
const wins = new Map();   // id -> win
let zTop = 10, cascade = 0, active = null;

const TB_BTN = {
  min: `<svg viewBox="0 0 8 7"><rect x="1" y="5" width="6" height="2"/></svg>`,
  max: `<svg viewBox="0 0 8 7"><path d="M0 0h8v7H0z M1 2v4h6V2z" fill-rule="evenodd"/></svg>`,
  restore: `<svg viewBox="0 0 8 7"><path d="M2 0h6v5H6V2H2z M0 2h6v5H0z M1 4v2h4V4z" fill-rule="evenodd"/></svg>`,
  close: `<svg viewBox="0 0 8 7"><path d="M0 0h2l2 2 2-2h2v1L6 3.5 8 6v1H6L4 5 2 7H0V6l2-2.5L0 1z"/></svg>`
};

const has = id => typeof id === "string" && Object.prototype.hasOwnProperty.call(P, id);
function open(id, opts = {}) {
  if (!has(id)) return null;
  const p = P[id];
  sfx.unlock();
  if (wins.has(id)) { const w = wins.get(id); if (w.minimized) restore(w); focus(w); return w; }
  closeStart();
  const vw = window.innerWidth, vh = window.innerHeight - TB;
  const w = Math.min(p.w, vw - 8), hgt = Math.min(p.h + 24, vh - 8);
  const x = Math.max(4, Math.min(vw - w - 4, 40 + (cascade % 8) * 26)), y = Math.max(4, Math.min(vh - hgt - 4, 24 + (cascade % 8) * 26));
  cascade++;
  const el = h(`<section class="window raised" role="dialog" aria-label="${esc(p.title)}" style="left:${x}px;top:${y}px;width:${w}px;height:${hgt}px">
    <div class="titlebar"><span class="ticon">${ICONS[p.icon]}</span><span class="ttext">${esc(p.title)}</span>
      ${p.dialog ? "" : `<button class="tbtn" data-a="min" aria-label="Minimize">${TB_BTN.min}</button><button class="tbtn" data-a="max" aria-label="Maximize">${TB_BTN.max}</button>`}
      <button class="tbtn close" data-a="close" aria-label="Close">${TB_BTN.close}</button></div>
    <div class="wbody"></div>${p.dialog ? "" : `<div class="grip"></div>`}</section>`);
  $("#desktop").appendChild(el);
  const win = { id, p, el, body: $(".wbody", el), minimized: false, maximized: false, rect: null };
  wins.set(id, win);
  // contents
  if (p.url) {
    const f = document.createElement("iframe");
    f.src = p.url; f.title = p.title; f.allow = "autoplay; fullscreen; clipboard-write"; f.loading = "eager";
    win.body.appendChild(f); win.frame = f; f.addEventListener("load", () => watchFrame(f));
  } else if (p.folder) folderView(win);
  else VIEWS[p.view](win, opts);
  // taskbar button
  if (!p.dialog) {
    win.task = h(`<button class="task btn" title="${esc(p.title)}">${ICONS[p.icon]}<span>${esc(p.title)}</span></button>`);
    win.task.addEventListener("click", () => { if (active === win && !win.minimized) minimize(win); else { restore(win); focus(win); } });
    $("#tasks").appendChild(win.task);
  }
  wireWindow(win);
  if ((p.max || small()) && !p.dialog) maximize(win);
  focus(win);
  return win;
}
function focus(win) {
  if (!win) return;
  win.el.style.zIndex = ++zTop;
  wins.forEach(w => { w.el.classList.toggle("active", w === win); w.task && w.task.classList.toggle("active", w === win && !w.minimized); });
  active = win;
  if (win.frame) { try { win.frame.contentWindow.focus(); } catch (e) {} }
}
function close(win) {
  win.el.remove(); win.task && win.task.remove(); wins.delete(win.id);
  if (active === win) { active = null; const top = [...wins.values()].filter(w => !w.minimized).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0]; if (top) focus(top); }
}
function minimize(win) { win.minimized = true; win.el.hidden = true; win.task && win.task.classList.remove("active"); if (active === win) active = null; }
function restore(win) { win.minimized = false; win.el.hidden = false; }
function maximize(win) {
  const btn = $('[data-a="max"]', win.el);
  if (!win.maximized) {
    win.rect = { left: win.el.style.left, top: win.el.style.top, width: win.el.style.width, height: win.el.style.height };
    Object.assign(win.el.style, { left: "0px", top: "0px", width: "100vw", height: `calc(100vh - ${TB}px)` });
    win.maximized = true; win.el.classList.add("maximized"); if (btn) btn.innerHTML = TB_BTN.restore;
  } else {
    Object.assign(win.el.style, win.rect); win.maximized = false; win.el.classList.remove("maximized"); if (btn) btn.innerHTML = TB_BTN.max;
  }
}
function wireWindow(win) {
  const el = win.el, tb = $(".titlebar", el);
  el.addEventListener("pointerdown", () => { if (active !== win) focus(win); }, true);
  tb.addEventListener("click", e => {
    const a = e.target.closest("[data-a]"); if (!a) return;
    if (a.dataset.a === "close") close(win); else if (a.dataset.a === "min") minimize(win); else maximize(win);
  });
  tb.addEventListener("dblclick", e => { if (!e.target.closest("[data-a]") && !win.p.dialog) maximize(win); });
  // drag
  tb.addEventListener("pointerdown", e => {
    if (e.target.closest("[data-a]") || win.maximized || small()) return;
    const sx = e.clientX, sy = e.clientY, ox = el.offsetLeft, oy = el.offsetTop;
    document.body.classList.add("dragging"); tb.setPointerCapture(e.pointerId);
    const mv = ev => {
      el.style.left = Math.min(window.innerWidth - 40, Math.max(-el.offsetWidth + 60, ox + ev.clientX - sx)) + "px";
      el.style.top = Math.min(window.innerHeight - TB - 20, Math.max(0, oy + ev.clientY - sy)) + "px";
    };
    const up = () => { document.body.classList.remove("dragging"); tb.removeEventListener("pointermove", mv); tb.removeEventListener("pointerup", up); tb.removeEventListener("pointercancel", up); };
    tb.addEventListener("pointermove", mv); tb.addEventListener("pointerup", up); tb.addEventListener("pointercancel", up);
  });
  // resize
  const grip = $(".grip", el);
  if (grip) grip.addEventListener("pointerdown", e => {
    e.preventDefault(); const sx = e.clientX, sy = e.clientY, ow = el.offsetWidth, oh = el.offsetHeight; win.userSized = true;
    document.body.classList.add("dragging"); grip.setPointerCapture(e.pointerId);
    const mv = ev => { el.style.width = Math.max(200, ow + ev.clientX - sx) + "px"; el.style.height = Math.max(120, oh + ev.clientY - sy) + "px"; };
    const up = () => { document.body.classList.remove("dragging"); grip.removeEventListener("pointermove", mv); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); };
    grip.addEventListener("pointermove", mv); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
  });
}
// clicking into an iframe doesn't bubble to us; notice when focus moves into one
window.addEventListener("blur", () => setTimeout(() => {
  const a = document.activeElement;
  if (a && a.tagName === "IFRAME") { const w = [...wins.values()].find(w => w.frame === a); if (w && active !== w) focus(w); }
}, 0));
// child pages can ask to close their own window or retitle it
window.addEventListener("message", e => {
  if (e.origin !== location.origin || !e.data) return;
  const w = [...wins.values()].find(w => w.frame && w.frame.contentWindow === e.source);
  if (!w) return;
  if (e.data.type === "nav-close" || e.data.type === "win-close" || e.data.type === "win95:close") close(w);
  if (e.data.type === "win-shutdown") { close(w); shutdownDialog(); }
  if (e.data.type === "win95:app-size" && !w.maximized && !w.userSized && Number.isFinite(e.data.width) && Number.isFinite(e.data.height)) {
    // content asked for a size (e.g. Minesweeper changing levels): fit the window around it
    const cw = Math.min(window.innerWidth - 8, e.data.width + 6), ch = Math.min(window.innerHeight - TB - 8, e.data.height + 26);
    w.el.style.width = cw + "px"; w.el.style.height = ch + "px";
    w.el.style.left = Math.min(parseFloat(w.el.style.left), window.innerWidth - cw - 4) + "px";
  }
  if (e.data.type === "win-title" && typeof e.data.title === "string") { const t = e.data.title.slice(0, 80); $(".ttext", w.el).textContent = t; if (w.task) { $("span", w.task).textContent = t; w.task.title = t; } }
  if (e.data.type === "win-open" && has(e.data.id)) open(e.data.id);
});

// ---------------------------------------------------------------- menus inside windows
function menubar(win, menus) {
  const bar = h(`<div class="menubar"></div>`);
  Object.entries(menus).forEach(([name, items]) => {
    const b = h(`<button>${esc(name)}</button>`);
    b.addEventListener("click", e => {
      e.stopPropagation(); closeMenus();
      const m = h(`<div class="menu raised"></div>`);
      items.forEach(it => {
        if (it === "-") return m.appendChild(document.createElement("hr"));
        const mi = h(`<button>${esc(it[0])}</button>`); mi.addEventListener("click", () => { closeMenus(); it[1](); }); m.appendChild(mi);
      });
      const r = b.getBoundingClientRect(); m.style.left = r.left + "px"; m.style.top = r.bottom + "px"; m.style.zIndex = 99999;
      document.body.appendChild(m); b.classList.add("open"); m.dataset.menu = "1";
    });
    bar.appendChild(b);
  });
  win.body.prepend(bar);
}
function closeMenus() { document.querySelectorAll("[data-menu]").forEach(m => m.remove()); document.querySelectorAll(".menubar .open").forEach(b => b.classList.remove("open")); }
document.addEventListener("pointerdown", e => { if (!e.target.closest(".menu")) closeMenus(); });

// ---------------------------------------------------------------- message box
export function msgbox(title, text, { icon = "info", buttons = ["OK"] } = {}) {
  return new Promise(resolve => {
    const id = "msg-" + Math.random().toString(36).slice(2);
    P[id] = { title, icon: "help", view: "msg", w: 340, h: 130, dialog: true };
    const win = open(id, { text, icon, buttons, resolve });
    sfx.click();
    // center it
    const r = win.el.getBoundingClientRect();
    win.el.style.left = (window.innerWidth - r.width) / 2 + "px"; win.el.style.top = (window.innerHeight - TB - r.height) / 2.4 + "px";
  });
}
const MSG_ICON = {
  info: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#fff" stroke="#000"/><circle cx="16" cy="9" r="2.5" fill="#00f"/><rect x="13.5" y="13" width="5" height="12" fill="#00f"/></svg>`,
  warn: `<svg viewBox="0 0 32 32"><path d="M16 2 L31 29 H1 Z" fill="#ff0" stroke="#000"/><rect x="14.5" y="10" width="3" height="11" fill="#000"/><rect x="14.5" y="23" width="3" height="3" fill="#000"/></svg>`,
  q: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#fff" stroke="#000"/><text x="16" y="23" text-anchor="middle" font-family="Times New Roman" font-weight="bold" font-size="20" fill="#00f">?</text></svg>`
};

// ---------------------------------------------------------------- views
const VIEWS = {
  msg(win, { text, icon, buttons, resolve }) {
    win.body.innerHTML = `<div class="dlg"><div class="row"><span class="big">${MSG_ICON[icon]}</span><div>${text}</div></div><div class="btns center">${buttons.map((b, i) => `<button class="btn${i ? "" : " default"}" data-i="${i}">${esc(b)}</button>`).join("")}</div></div>`;
    win.body.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => { close(win); delete P[win.id]; resolve(+b.dataset.i); }));
    $(".tbtn.close", win.el).addEventListener("click", () => { delete P[win.id]; resolve(-1); });
    setTimeout(() => $(".btn", win.body).focus(), 0);
    // size to content
    requestAnimationFrame(() => { win.el.style.height = "auto"; win.el.style.width = Math.min(window.innerWidth - 20, Math.max(300, $(".dlg", win.body).scrollWidth + 10)) + "px"; });
  },
  notepad(win) {
    menubar(win, {
      File: [["New", () => { ta.value = ""; }], ["Save", () => download(win.p.label || "untitled.txt", ta.value)], "-", ["Exit", () => close(win)]],
      Edit: [["Select All", () => { ta.focus(); ta.select(); }], ["Time/Date", () => { ta.setRangeText(new Date().toLocaleString(), ta.selectionStart, ta.selectionEnd, "end"); }]],
      Help: [["About Notepad", () => msgbox("About Notepad", "Notepad<br>A tribute recreation for dominiccerchio.com")]]
    });
    const ta = h(`<textarea class="notepad field" spellcheck="false"></textarea>`); ta.value = win.p.text || ""; win.body.appendChild(ta);
  },
  linkedin(win) {
    win.body.innerHTML = `<div class="profile sunken"><div class="card"><div class="badge">in</div><div><h2>${esc(PROFILE.name)}</h2><div>${esc(PROFILE.title)}</div></div></div>
      <p>Relationship builder with a front-end developer's toolkit and a passion for empowering people through technology.</p>
      <b>Experience</b><ul>${PROFILE.career.map(c => `<li><b>${esc(c.org)}</b> — ${esc(c.role)} <i>(${esc(c.when)})</i></li>`).join("")}</ul>
      <b>Certifications</b><ul>${CERTIFICATIONS.map(c => `<li>${esc(c.name)} <i>(${esc(c.code)})</i></li>`).join("")}</ul>
      <b>Volunteering</b><ul>${VOLUNTEERING.map(v => `<li>${esc(v.name)}</li>`).join("")}</ul>
      <div class="btns" style="display:flex;gap:6px;flex-wrap:wrap"><a class="btn default" style="text-decoration:none;color:#000;display:inline-flex;align-items:center" href="${PROFILE.linkedin}" target="_blank" rel="noopener">Open LinkedIn profile ↗</a>
      <a class="btn" style="text-decoration:none;color:#000;display:inline-flex;align-items:center" href="${PROFILE.github}" target="_blank" rel="noopener">GitHub ↗</a>
      <button class="btn" data-open="navigator">Tour my house →</button></div></div>`;
    win.body.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => open(b.dataset.open)));
  },
  display(win, opts = {}) {
    let selWp = curWallpaper(), selPat = curPattern(), selSaver = curSaver(), selScheme = curScheme(), stopPrev = null;
    win.body.innerHTML = `<div class="dlg props">
      <div class="tabs"><button class="tab on" data-tab="bg">Background</button><button class="tab" data-tab="ss">Screen Saver</button><button class="tab" data-tab="ap">Appearance</button><button class="tab" data-tab="snd">Sound</button></div>
      <div class="tabpane" data-pane="bg">
        <div class="monitor"><div class="bezel"><canvas id="wpPrev"></canvas></div><div class="stand"></div></div>
        <div class="lists">
          <label class="col">Pattern<select size="7" class="field" id="patList">${Object.keys(PATTERNS).map(p => `<option ${p === selPat ? "selected" : ""}>${esc(p)}</option>`).join("")}</select></label>
          <label class="col">Wallpaper<select size="7" class="field" id="wpList">
            <option value="none" ${selWp === "none" ? "selected" : ""}>(None)</option>
            ${ERAS.map(era => `<optgroup label="${era}">${WALLPAPERS.filter(w => w.era === era).map(w => `<option value="${w.id}" ${w.id === selWp ? "selected" : ""}>${esc(w.name)}</option>`).join("")}</optgroup>`).join("")}
          </select></label>
        </div>
        <p class="hint" id="wpHint"></p>
      </div>
      <div class="tabpane" data-pane="ss" hidden>
        <div class="monitor"><div class="bezel"><canvas id="ssPrev" width="152" height="114"></canvas></div><div class="stand"></div></div>
        <fieldset><legend>Screen Saver</legend>
          <div class="saverbox"><select class="field" id="ssList">${SAVERS.map(s => `<option value="${s.id}" ${s.id === selSaver ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>
          <button class="btn" id="ssPreview">Preview</button></div>
          <div class="wait">Wait: <input class="field" type="number" min="1" max="60" id="ssWait" value="${curWait()}"> minutes</div>
        </fieldset>
      </div>
      <div class="tabpane" data-pane="ap" hidden>
        <div class="schemeprev" id="schPrev"></div>
        <label class="col">Scheme:<select class="field" id="schList">${Object.keys(SCHEMES).map(s => `<option ${s === selScheme ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label>
      </div>
      <div class="tabpane" data-pane="snd" hidden><fieldset><legend>Sound</legend><label><input type="checkbox" id="snd" ${isMuted() ? "" : "checked"}> Play sounds</label></fieldset></div>
      <div class="btns"><button class="btn default" data-ok>OK</button><button class="btn" data-x>Cancel</button><button class="btn" data-apply>Apply</button></div></div>`;
    const cv = $("#wpPrev", win.body), hint = $("#wpHint", win.body);
    const preview = () => {
      const w = WALLPAPERS.find(x => x.id === selWp) || WALLPAPERS[0], scale = 152 / window.innerWidth, ph = Math.round(window.innerHeight * scale);
      paint(cv, selWp, selPat, 152, ph, scale * 2.2);
      hint.textContent = selWp === "none" ? (selPat === "(None)" ? "Plain desktop colour." : "Pattern: " + selPat) : w.name + " · in the style of " + w.era;
      $("#patList", win.body).disabled = selWp !== "none";
    };
    const ssCv = $("#ssPrev", win.body);
    const ssPreview = () => {
      if (stopPrev) stopPrev();
      const g = ssCv.getContext("2d"); g.fillStyle = selSaver === "none" ? getComputedStyle(document.body).backgroundColor : "#000"; g.fillRect(0, 0, ssCv.width, ssCv.height);
      stopPrev = selSaver === "none" ? null : runSaver(ssCv, selSaver);
    };
    const schPrev = () => {
      const s = SCHEMES[selScheme], box = $("#schPrev", win.body);
      const bev = `box-shadow:inset -1px -1px #000,inset 1px 1px #fff,inset -2px -2px ${s.shadow},inset 2px 2px ${s.light};background:${s.face}`;
      box.style.background = s.desk;
      box.innerHTML = `<div class="sw" style="left:10px;top:10px;width:62%;height:70px;${bev}"><div class="st" style="background:${s.shadow}">Inactive Window</div></div>
        <div class="sw" style="left:28px;top:36px;width:66%;height:98px;${bev}"><div class="st" style="background:${s.title}">Active Window</div>
          <div class="sb">Normal <span style="color:#808080">Disabled</span> <span class="ssel" style="background:${s.sel}">Selected</span>
          <div style="margin-top:8px;display:flex;gap:6px"><span style="padding:2px 10px;${bev}">OK</span></div></div></div>`;
    };
    $("#wpList", win.body).addEventListener("change", e => { selWp = e.target.value; preview(); });
    $("#patList", win.body).addEventListener("change", e => { selPat = e.target.value; preview(); });
    $("#ssList", win.body).addEventListener("change", e => { selSaver = e.target.value; ssPreview(); });
    $("#ssPreview", win.body).addEventListener("click", () => startSaver(selSaver === "none" ? "blank" : selSaver));
    $("#schList", win.body).addEventListener("change", e => { selScheme = e.target.value; schPrev(); });
    win.body.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
      win.body.querySelectorAll(".tab").forEach(x => x.classList.toggle("on", x === t));
      win.body.querySelectorAll(".tabpane").forEach(p => (p.hidden = p.dataset.pane !== t.dataset.tab));
      if (t.dataset.tab === "ss") ssPreview(); else if (stopPrev) { stopPrev(); stopPrev = null; }
    }));
    const apply = () => {
      localStorage.setItem("w95.wallpaper", selWp); localStorage.setItem("w95.pattern", selPat); setMuted(!$("#snd", win.body).checked); syncSound(); applyWallpaper();
      localStorage.setItem("w95.saver", selSaver); localStorage.setItem("w95.saverWait", String(Math.max(1, Math.min(60, +$("#ssWait", win.body).value || 5)))); armSaver();
      localStorage.setItem("w95.scheme", selScheme); applyScheme(selScheme);
    };
    const done = () => { if (stopPrev) stopPrev(); close(win); };
    $("[data-ok]", win.body).addEventListener("click", () => { apply(); done(); });
    $("[data-apply]", win.body).addEventListener("click", apply);
    $("[data-x]", win.body).addEventListener("click", done);
    $(".tbtn.close", win.el).addEventListener("click", () => { if (stopPrev) stopPrev(); });
    preview(); schPrev();
    if (opts.tab) { const t = win.body.querySelector(`.tab[data-tab="${opts.tab}"]`); t && t.click(); }
  },
  help(win) {
    win.body.innerHTML = `<div class="profile sunken"><h2>dom 95 Help</h2>
      <p><b>Getting around.</b> Double-click a desktop icon to open it (tap on phones). Drag windows by their title bars; resize from the bottom-right corner. Use the taskbar to switch between windows.</p>
      <p><b>The Start menu</b> has everything: Programs, Documents, Settings, Run… and Shut Down.</p>
      <p><b>Navigator 3.5 and 3.9</b> are 2D homages to Packard Bell Navigator, the house-shaped shell that came on 1990s family PCs. Every room holds some of my projects. Point at things to see what they are; click to use them; the red "i" InfoGuide explains anything. KidSpace is in there too.</p>
      <p><b>Games.</b> Solitaire, FreeCell, Hearts, Minesweeper, SkiFree and Space Pinball are original recreations written for this site. DOOM is the freely-distributable shareware episode running on <a href="https://github.com/jacobenget/doom.wasm" target="_blank" rel="noopener">doom.wasm</a>, and Commander Keen 4 is Apogee's shareware episode running in <a href="https://github.com/caiiiycuk/js-dos" target="_blank" rel="noopener">js-dos</a>. The other classics (Arkanoid, Arena, Daggerfall, King's Quest, The Settlers II, Day of the Tentacle, Yoda Stories, Fable, Lemmings, The Lost Vikings, I Have No Mouth and I Must Scream, Robot Rage, Victor Vector &amp; Yondo) play from the sites that preserve them: the Internet Archive, RetroGames.cc, itch.io and yag.im. Most of the DOS ones can also boot <b>your own copy</b> in this site's DOSBox: choose a zip of the game folder and it stays in your browser, saves and all. On the Run's home is gone, so there's a tribute to it instead.</p>
      <p><b>As Seen in Ads.</b> Pull the Pin!, Power Tower, Gate Runner and Frost Camp are the games from mobile game ads, the ones that look nothing like the game you download. Here, the ad is the game. They're original parodies written for this site (Games ▸ Built for dom 95 ▸ As Seen in Ads).</p>
      <p><b>Oneshot Worlds.</b> Ichor Reactor One, World on Fire, Trouble on Lantern Row, Pitch Black, Oblivion's Sanctuary and Playground Rules: some of the tabletop games I run, rebuilt as voxel worlds you can walk through (and break) in first person, third person or from above. The journal (J) holds the read-aloud text, stat blocks and dice, so a DM can run a session from it (Games ▸ Built for dom 95 ▸ Oneshot Worlds).</p>
      <p><b>Getting online.</b> Internet Explorer visits the 1990s web through the Internet Archive's Wayback Machine: pick a year next to the address bar and type any site. America Online dials in (speakers up), and the Inbox has letters from me. Writing back goes through LinkedIn.</p>
      <p><b>Screen savers and colour schemes</b> are in Display Properties (right-click the desktop, then Properties).</p>
      <p><b>Run commands:</b> help, navigator, kidspace, notepad, wordpad, calc, paint, iexplore, mail, aol, doom, pinball, solitaire, freecell, hearts, ski, gridiron, winmine, keen, arkanoid, arena, daggerfall, kq, settlers, dott, yoda, fable, lemmings, vikings, ihnm, robotrage, ontherun, victor, pins, tower, runner, frost, reactor, fire, lanternrow, pitchblack, sanctuary, playground, linkedin, juice, dos, about.</p>
      <p style="color:#555">A fan-made homage. Windows is a trademark of Microsoft; Packard Bell Navigator was made by Ark Interface/Packard Bell. Not affiliated. All artwork here is original.</p></div>`;
  },
  run(win) {
    win.body.innerHTML = `<div class="dlg"><div class="row"><span class="big">${ICONS.run}</span><p>Type the name of a program, folder, or document, and dom 95 will open it for you.</p></div>
      <label>Open: <input class="field" style="flex:1" id="runIn" value="${esc(localStorage.getItem("w95.run") || "")}" autocomplete="off" spellcheck="false"></label>
      <div class="btns"><button class="btn default" data-ok>OK</button><button class="btn" data-x>Cancel</button></div></div>`;
    const inp = $("#runIn", win.body); setTimeout(() => { inp.focus(); inp.select(); }, 0);
    const go = () => { const v = inp.value.trim(); localStorage.setItem("w95.run", v); close(win); runCommand(v); };
    $("[data-ok]", win.body).addEventListener("click", go); inp.addEventListener("keydown", e => { if (e.key === "Enter") go(); if (e.key === "Escape") close(win); });
    $("[data-x]", win.body).addEventListener("click", () => close(win));
  },
  find(win) {
    win.body.innerHTML = `<div class="dlg" style="padding-bottom:4px"><label>Named: <input class="field" style="flex:1" id="findIn" placeholder="e.g. pinball, vote, timer" spellcheck="false"></label></div>
      <div class="folder sunken" id="findRes" style="margin:0 6px"></div><div class="statusbar"><span id="findStat"></span></div>`;
    const inp = $("#findIn", win.body), res = $("#findRes", win.body), stat = $("#findStat", win.body);
    const all = Object.keys(P).filter(k => !P[k].dialog && !/^msg-/.test(k) && k !== "find");
    const draw = () => {
      const q = inp.value.trim().toLowerCase(); res.innerHTML = "";
      const hits = all.filter(k => !q || (P[k].title + " " + (P[k].label || "") + " " + (P[k].desc || "") + " " + k).toLowerCase().includes(q));
      hits.forEach(k => res.appendChild(iconEl(k, true))); stat.textContent = hits.length + " file(s) found";
    };
    inp.addEventListener("input", draw); draw(); setTimeout(() => inp.focus(), 0);
  },
  welcome(win) {
    const tips = [
      "Navigator is a house. Every app I've built is sitting somewhere inside it. Click around a room and see what lights up.",
      "There are two Navigators on this desktop: 3.5 (1995) and 3.9 (1997). Same house, different decade of design.",
      "Navigator's Software Room has every app and all " + TRINKETS.length + " tiny web tools on its shelves. So does the Toolbox folder, if you're in a hurry.",
      "You can drag desktop icons wherever you like, or drag across the desktop to select a few at once.",
      "Right-click the desktop and choose Properties to try wallpapers from Windows 3.1 all the way to XP.",
      "Start > Run… understands a few commands. Try typing kidspace.",
      "Internet Explorer has a time machine. Pick a year next to the address bar, type any website, and see it the way it looked back then.",
      "America Online will dial in for you. Turn your speakers up for the modem.",
      "Display Properties has screen savers and colour schemes now. Hot Dog Stand is in there. I'm sorry.",
      "My old green-screen homepage and a few retired apps are in the Recycle Bin. I couldn't bring myself to empty it.",
      "Minesweeper: right-click to flag. Click a number with both buttons to chord. Good luck on Expert.",
      "Something about the Navigator house is… curious. Keep a journal."
    ];
    let i = Math.floor(Math.random() * tips.length);
    win.body.innerHTML = `<div class="welcome"><div class="main"><h1>Welcome to <b>dom</b><span>95</span></h1>
      <div class="tip sunken"><span class="bulb">💡</span><div><b>Did you know…</b><p id="tipText">${esc(tips[i])}</p></div></div>
      <label><input type="checkbox" id="showNext" ${localStorage.getItem("w95.welcome") === "off" ? "" : "checked"}> Show this Welcome Screen next time you start</label></div>
      <div class="side"><button class="btn" data-open="about"><u>A</u>bout Me</button><button class="btn" data-open="linkedin"><u>L</u>inkedIn</button><button class="btn" data-open="navigator"><u>N</u>avigator</button><button class="btn" data-next>Next <u>T</u>ip</button><hr style="width:100%"><button class="btn default" data-x>Close</button></div></div>`;
    $("[data-next]", win.body).addEventListener("click", () => { i = (i + 1) % tips.length; $("#tipText", win.body).textContent = tips[i]; });
    win.body.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => open(b.dataset.open)));
    win.body.addEventListener("keydown", e => { const k = { a: "about", l: "linkedin", n: "navigator" }[e.key.toLowerCase()]; if (k && e.altKey) { e.preventDefault(); open(k); } });
    $("[data-x]", win.body).addEventListener("click", () => close(win));
    $("#showNext", win.body).addEventListener("change", e => localStorage.setItem("w95.welcome", e.target.checked ? "on" : "off"));
    const r = () => { win.el.style.left = Math.max(0, (window.innerWidth - win.el.offsetWidth) / 2) + "px"; win.el.style.top = Math.max(0, (window.innerHeight - TB - win.el.offsetHeight) / 3) + "px"; };
    requestAnimationFrame(r);
  }
};
function folderView(win) {
  const host = h(`<div class="folder sunken"></div>`);
  win.p.folder.forEach(id => P[id] && host.appendChild(iconEl(id, true)));
  win.body.appendChild(host);
  win.body.appendChild(h(`<div class="statusbar"><span>${win.p.folder.length} object(s)</span></div>`));
}
function download(name, text) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------------------------------------------------------------- Run command
const ALIASES = { winmine: "minesweeper", mines: "minesweeper", sol: "solitaire", mspaint: "paint", pbrush: "paint", paintbrush: "paint", cmd: "terminal", command: "terminal", dos: "terminal", explorer: "mycomputer", control: "controlpanel", kidspace: "navigator#kidspace", nav: "navigator", "doom.exe": "doom", pinball: "pinball", about: "about", "about.txt": "about", readme: "about", "readme.txt": "about", nav35: "navigator", "navigator3.5": "navigator", nav39: "navigator39", "navigator3.9": "navigator39", linkedin: "linkedin", calc: "calc", juice: "app-juicer", juicer: "app-juicer", nama: "app-juicer", iexplore: "iexplore", ie: "iexplore", internet: "iexplore", msie: "iexplore", outlook: "inbox", msimn: "inbox", mail: "inbox", inbox: "inbox", email: "inbox", aol: "domonline", online: "domonline", domonline: "domonline", dialup: "domonline", rasphone: "domonline", wordpad: "wordpad", write: "wordpad", freecell: "freecell", hearts: "hearts", mshearts: "hearts", ski: "ski", skifree: "ski", skidom: "ski", gridiron: "gridiron", football: "gridiron", "16bit": "gridiron", "16-bit": "gridiron", calculator: "calc", pmpcalc: "tk-pmpcalc", desk: "controlpanel", "desk.cpl": "controlpanel", ssaver: "controlpanel#ss", screensaver: "controlpanel#ss", accessories: "accessories", games: "games", keen: "keen4", keen4e: "keen4", commanderkeen: "keen4", ontherun: "ontherun", otr: "ontherun", getaway: "ontherun", robotrage: "robotrage", robot: "robotrage", victor: "victorvector", yondo: "victorvector", vector: "victorvector", arkanoid: "arkanoid", arena: "arena", tesarena: "arena", daggerfall: "daggerfall", dagger: "daggerfall", fall: "daggerfall", "dagger.exe": "daggerfall", kq: "kq1", kq1: "kq1", kingsquest: "kq1", "sierra.com": "kq1", settlers: "settlers2", settlers2: "settlers2", s2: "settlers2", dott: "dott", tentacle: "dott", "tentacle.exe": "dott", yoda: "yoda", yodastories: "yoda", fable: "fable", lemmings: "lemmings", "vgalemmi.exe": "lemmings", vikings: "vikings", lostvikings: "vikings", ihnm: "ihnm", nomouth: "ihnm", pins: "pins", pin: "pins", pullthepin: "pins", pullpin: "pins", tower: "tower", powertower: "tower", knight: "tower", runner: "runner", gaterunner: "runner", gates: "runner", frost: "frost", frostcamp: "frost", furnace: "frost", ads: "adgames", adgames: "adgames", reactor: "reactor", ichor: "reactor", fire: "worldonfire", worldonfire: "worldonfire", smolder: "worldonfire", lanternrow: "lanternrow", lantern: "lanternrow", wallmarket: "lanternrow", pitchblack: "pitchblack", pitch: "pitchblack", hamlet: "pitchblack", sanctuary: "sanctuary", oblivion: "sanctuary", hollowmere: "sanctuary", playground: "playground", playgroundrules: "playground", hen: "playground", worlds: "worlds", oneshots: "worlds" };
function runCommand(v) {
  const c = v.toLowerCase().replace(/\.exe$/, "");
  if (!c) return;
  if (c === "help") return open("help");
  if (c === "curiosity") return msgbox("Navigator", "The house is listening.<br>Go and say that again inside Navigator.", { icon: "info" }).then(() => open("navigator"));
  if (c === "iddqd") return msgbox("DOOM", "Degreelessness mode on.<br>(You have to type it inside DOOM, though.)", { icon: "warn" });
  if (c === "shutdown") return shutdownDialog();
  const target = Object.prototype.hasOwnProperty.call(ALIASES, c) ? ALIASES[c] : c;
  if (target === "navigator#kidspace") return openNavRoom("navigator", "kidspace");
  if (target === "controlpanel#ss") return open("controlpanel", { tab: "ss" });
  if (has(target)) return open(target);
  if (/^https?:\/\//.test(v)) return window.open(v, "_blank", "noopener");
  msgbox(v, `Cannot find the file '${esc(v)}' (or one of its components). Make sure the path and filename are correct and that all required libraries are available.`, { icon: "warn" });
}

// open a Navigator straight into one room
function openNavRoom(id, room) {
  const base = P[id].url; P[id].url = base + "#" + room; const w = open(id); P[id].url = base;
  if (w && w.frame && !w.frame.src.endsWith("#" + room)) w.frame.contentWindow.location.hash = room;
  return w;
}

// ---------------------------------------------------------------- Start menu
const startBtn = $("#startBtn"), startMenu = $("#startMenu");
const START = [
  { label: "Programs", icon: "apps", sub: [
    { label: "Accessories", icon: "folder", sub: [{ label: "Games", icon: "folder", sub: ["freecell", "hearts", "minesweeper", "pinball", "ski", "solitaire"] }, "-", "calc", "notepad", "paint", "wordpad", "find"] },
    { label: "Games", icon: "folder", sub: [
      { label: "Built for dom 95", icon: "folder", sub: [{ label: "As Seen in Ads", icon: "adsfolder", sub: ["pins", "tower", "runner", "frost"] }, { label: "Oneshot Worlds", icon: "worldsfolder", sub: ["reactor", "worldonfire", "lanternrow", "pitchblack", "sanctuary", "playground"] }, "-", "gridiron", "ontherun", "doom"] },
      { label: "Emulated & Classic", icon: "folder", sub: ["keen4", "arkanoid", "arena", "daggerfall", "kq1", "settlers2", "dott", "-", "yoda", "fable", "lemmings", "vikings", "ihnm", "-", "robotrage", "victorvector"] }] },
    { label: "My Apps", icon: "folder", sub: Object.keys(APPS).map(k => "app-" + k) },
    { label: "Online Services", icon: "folder", sub: ["domonline"] },
    { label: "Packard Bell", icon: "folder", sub: ["navigator", "navigator39"] }, "iexplore", "inbox", "linkedin", "toolbox", "terminal"] },
  { label: "Documents", icon: "documents", sub: ["about", ...ARCHIVE.map((a, i) => "arc-" + i)] },
  { label: "Settings", icon: "settings", sub: ["controlpanel", { label: "Screen Saver", icon: "screensaver", fn: () => open("controlpanel", { tab: "ss" }) }, { label: "Appearance", icon: "settings", fn: () => open("controlpanel", { tab: "ap" }) }] },
  { label: "Find", icon: "find", id: "find" },
  { label: "Help", icon: "help", id: "help" },
  { label: "Run...", icon: "run", id: "run" },
  "-",
  { label: "Shut Down...", icon: "shutdown", fn: () => shutdownDialog() }
];
function menuItem(it, sub) {
  if (it === "-") return document.createElement("hr");
  const o = typeof it === "string" ? { label: P[it].label || P[it].title.replace(/ - Notepad$/, ""), icon: P[it].icon, id: it } : it;
  const b = h(`<button class="${o.sub ? "has-sub" : ""}">${ICONS[o.icon]}<span>${esc(o.label)}</span></button>`);
  if (o.sub) {
    const show = () => {
      const level = sub ? +sub.dataset.level + 1 : 1;
      document.querySelectorAll(".flyout").forEach(f => { if (+f.dataset.level >= level) f.remove(); });
      b.parentElement.querySelectorAll(".open").forEach(x => x.classList.remove("open")); b.classList.add("open");
      const fl = h(`<div class="flyout raised"><div class="smenu sub"></div></div>`); fl.dataset.level = level;
      o.sub.forEach(s => $(".smenu", fl).appendChild(menuItem(s, fl)));
      document.body.appendChild(fl);
      const r = b.getBoundingClientRect(), fr = fl.getBoundingClientRect();
      let left = r.right - 2, top = r.top - 3;
      if (left + fr.width > window.innerWidth) left = Math.max(0, r.left - fr.width + 2);
      if (top + fr.height > window.innerHeight - TB) top = Math.max(0, window.innerHeight - TB - fr.height);
      fl.style.left = left + "px"; fl.style.top = top + "px";
    };
    b.addEventListener("mouseenter", () => { clearTimeout(b._t); b._t = setTimeout(show, 120); });
    b.addEventListener("mouseleave", () => clearTimeout(b._t));
    b.addEventListener("click", e => { e.stopPropagation(); show(); });
  } else {
    b.addEventListener("mouseenter", () => {
      const level = sub ? +sub.dataset.level + 1 : 1;
      document.querySelectorAll(".flyout").forEach(f => { if (+f.dataset.level >= level) f.remove(); });
      b.parentElement.querySelectorAll(".open").forEach(x => x.classList.remove("open"));
    });
    b.addEventListener("click", () => { closeStart(); o.fn ? o.fn() : open(o.id); });
  }
  return b;
}
function buildStart() {
  const m = $(".smenu", startMenu); m.innerHTML = "";
  START.forEach(it => m.appendChild(menuItem(it)));
}
function toggleStart() { startMenu.hidden ? openStart() : closeStart(); }
function openStart() { sfx.unlock(); buildStart(); startMenu.hidden = false; startBtn.classList.add("pressed"); }
function closeStart() { startMenu.hidden = true; startBtn.classList.remove("pressed"); document.querySelectorAll(".flyout").forEach(f => f.remove()); }
startBtn.addEventListener("click", e => { e.stopPropagation(); toggleStart(); });
document.addEventListener("pointerdown", e => { if (!startMenu.hidden && !e.target.closest("#startMenu,.flyout,#startBtn")) closeStart(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeStart();
  if ((e.key === "Meta" || (e.ctrlKey && e.key === "Escape")) && !e.repeat) { e.preventDefault(); toggleStart(); }
});

// ---------------------------------------------------------------- shut down
function shutdownDialog() {
  P.shutdownDlg = { title: "Shut Down dom 95", icon: "shutdown", view: "shutdown", w: 380, h: 200, dialog: true };
  const dim = h(`<div id="dim"></div>`); dim.style.zIndex = ++zTop; $("#desktop").appendChild(dim);
  const win = open("shutdownDlg"); win.el.style.zIndex = ++zTop;
  const onKey = e => { if (e.key === "Escape") { close(win); done(); } };
  document.addEventListener("keydown", onKey);
  const r = () => { win.el.style.left = (window.innerWidth - win.el.offsetWidth) / 2 + "px"; win.el.style.top = (window.innerHeight - TB - win.el.offsetHeight) / 2.5 + "px"; };
  requestAnimationFrame(r);
  const done = () => { dim.remove(); document.removeEventListener("keydown", onKey); };
  $(".tbtn.close", win.el).addEventListener("click", done);
  win.body.querySelector("[data-x]").addEventListener("click", () => { close(win); done(); });
  win.body.querySelector("[data-ok]").addEventListener("click", () => {
    const v = $("input[name=sd]:checked", win.body).value; close(win); done();
    if (v === "restart") location.reload();
    else if (v === "dos") location.href = "terminal.html";
    else powerOff();
  });
}

// ---------------------------------------------------------------- CRT power off / on
// The tube collapses straight to a white line and a dot, and we pull back to see the monitor
// sitting on the desk beside its Dell Dimension. Either power button turns dom 95 back on.
let poweredOff = false;
const POWER_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v8" stroke="#5a5446" stroke-width="2.6" stroke-linecap="round"/><path d="M7 6.5a7.5 7.5 0 1 0 10 0" fill="none" stroke="#5a5446" stroke-width="2.6" stroke-linecap="round"/></svg>`;
function powerOff() {
  poweredOff = true; clearTimeout(saverT); closeStart(); closeMenus();
  collapse();
}
function collapse() {
  const body = document.body;
  document.documentElement.classList.add("crt"); sfx.crtOff();
  body.classList.add("crt-off");
  let done = false;
  const after = () => {
    if (done) return; done = true;
    [...wins.values()].forEach(close);
    document.querySelectorAll("#dim").forEach(e => e.remove());
    body.classList.remove("crt-off"); body.style.visibility = "hidden";
    showMonitor(false);
  };
  body.addEventListener("animationend", e => { if (e.target === body && e.animationName === "crtOff") after(); });
  setTimeout(after, 1000);
}
// the Dell wordmark with its tilted E, drawn rather than borrowed
const DELL_SVG = `<svg class="dell" viewBox="0 0 108 34" aria-label="Dell" role="img"><g font-family="'Arial Black','Arial Bold',Arial,sans-serif" font-weight="900" font-size="32" fill="currentColor">
  <text x="0" y="29">D</text><text x="0" y="0" transform="translate(41 17) rotate(-30) translate(-10.5 11.5)">E</text><text x="58" y="29" letter-spacing="-1">LL</text></g></svg>`;
// The monitor and the tower share one camera: a perspective view from above and to the left, so the
// CRT's tapered back, its swivel base, the tower's top and side and the desk all recede to the same point.
// Only planes parallel to the screen stay rectangular, which keeps the glass (and the zoom) exact.
function rigScene(W, B, st, tx, tw, th) {
  const F = 3 * W, Vx = -0.8 * W, Vy = -0.7 * B, yd = B + st;
  const P = (x, y, z) => { const s = F / (F + z); return [Vx + (x - Vx) * s, Vy + (y - Vy) * s]; };
  const pts = a => a.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ");
  const poly = (a, fill, extra = "") => `<polygon points="${pts(a)}" fill="${fill}" ${extra}/>`;
  const ell = (cx, y, zc, rx, rz, from = 0, to = Math.PI * 2, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return P(cx + rx * Math.cos(a), y, zc - rz * Math.sin(a)); });
  const D = 0.92 * W, d1 = 0.1 * W, Dt = th * 0.95;
  const bell = { f: [0.03 * W, 0.97 * W, 0.03 * B, 0.93 * B], b: [0.11 * W, 0.89 * W, 0.1 * B, 0.76 * B] };
  const bf = bell.f, bb = bell.b;
  const zF = -0.28 * W, far = 40 * W;
  const lerp = (a, b, t) => a + (b - a) * t;
  let vents = "";
  for (let i = 0; i < 9; i++) {
    const t = 0.38 + i * 0.065, z = lerp(d1, D, t), y = lerp(bf[2], bb[2], t), x0 = lerp(bf[0], bb[0], t), x1 = lerp(bf[1], bb[1], t);
    const a = P(lerp(x0, x1, 0.2), y, z), b = P(lerp(x0, x1, 0.8), y, z);
    vents += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#9d937a" stroke-width="${Math.max(1, W * 0.004).toFixed(1)}" stroke-linecap="round"/>`;
  }
  const cx = W / 2, zc = 0.3 * D, rx = 0.29 * W, rz = 0.22 * D, tb = st * 0.42;
  const svg = `<svg class="rig" aria-hidden="true" style="overflow:visible">
    <defs>
      <linearGradient id="rgDesk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2717"/><stop offset=".55" stop-color="#5a3c22"/><stop offset="1" stop-color="#6e4a2a"/></linearGradient>
      <linearGradient id="rgLip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5532"/><stop offset=".08" stop-color="#3a2614"/><stop offset="1" stop-color="#1a1008"/></linearGradient>
      <linearGradient id="rgSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a99f86"/><stop offset="1" stop-color="#c8bfa7"/></linearGradient>
      <linearGradient id="rgBell" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#958b72"/><stop offset="1" stop-color="#b8ae95"/></linearGradient>
      <linearGradient id="rgTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ddd5bf"/><stop offset="1" stop-color="#ece6d5"/></linearGradient>
      <filter id="rgBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(W * 0.025).toFixed(1)}"/></filter>
    </defs>
    ${poly([P(-far, yd, zF), P(far, yd, zF), P(far, yd, 1.25 * W), P(-far, yd, 1.25 * W)], "url(#rgDesk)")}
    ${poly([P(-far, yd, zF), P(far, yd, zF), [P(far, yd, zF)[0], 9999], [P(-far, yd, zF)[0], 9999]], "url(#rgLip)")}
    ${poly([P(-0.02 * W, yd, D * 0.1), P(1.08 * W, yd, D * 0.1), P(0.9 * W, yd, D * 0.95), P(0.15 * W, yd, D * 0.95)], "rgba(0,0,0,.5)", 'filter="url(#rgBlur)"')}
    ${poly([P(tx - tw * 0.1, yd, 0), P(tx + tw * 1.15, yd, 0), P(tx + tw * 1.1, yd, Dt), P(tx - tw * 0.05, yd, Dt)], "rgba(0,0,0,.5)", 'filter="url(#rgBlur)"')}
    ${poly([P(tx, yd - th, 0), P(tx + tw, yd - th, 0), P(tx + tw, yd - th, Dt), P(tx, yd - th, Dt)], "url(#rgTop)")}
    ${poly([P(tx, yd - th, 0), P(tx, yd - th, Dt), P(tx, yd, Dt), P(tx, yd, 0)], "url(#rgSide)")}
    ${poly([...ell(cx, yd, zc, rx, rz, 0, Math.PI), ...ell(cx, yd - tb, zc, rx, rz, Math.PI, 0)], "#b3a990")}
    ${poly(ell(cx, yd - tb, zc, rx, rz), "url(#rgTop)")}
    ${poly([P(0.41 * W, B, 0.14 * D), P(0.41 * W, B, 0.4 * D), P(0.41 * W, yd - tb, 0.4 * D), P(0.41 * W, yd - tb, 0.2 * D)], "#a99f86")}
    ${poly([P(0.41 * W, B, 0.14 * D), P(0.59 * W, B, 0.14 * D), P(0.59 * W, yd - tb, 0.2 * D), P(0.41 * W, yd - tb, 0.2 * D)], "#c2b9a0")}
    ${poly([P(bf[0], bf[2], d1), P(bf[1], bf[2], d1), P(bb[1], bb[2], D), P(bb[0], bb[2], D)], "url(#rgTop)")}
    ${poly([P(bf[0], bf[2], d1), P(bb[0], bb[2], D), P(bb[0], bb[3], D), P(bf[0], bf[3], d1)], "url(#rgBell)")}
    ${vents}
    <polyline points="${pts([P(bf[0], bf[3], d1), P(bf[0], bf[2], d1), P(bf[1], bf[2], d1)])}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>
    ${poly([P(0, 0, 0), P(W, 0, 0), P(W, 0, d1), P(0, 0, d1)], "#ebe5d4")}
    ${poly([P(0, 0, 0), P(0, 0, d1), P(0, B, d1), P(0, B, 0)], "url(#rgSide)")}
  </svg>`;
  const keys = [P(bb[0], bb[2], D), P(bb[1], bb[2], D), P(0, 0, d1), P(tx, yd - th, Dt), P(tx + tw, yd - th, Dt), P(tx + tw, yd, 0), P(0, B, d1), P(cx - rx, yd, zc)];
  const box = { x0: Math.min(...keys.map(p => p[0])), x1: Math.max(...keys.map(p => p[0])), y0: Math.min(...keys.map(p => p[1])), y1: yd, desk: P(0, yd, zF)[1] };
  return { svg, box };
}
function showMonitor(instant) {
  const old = $("#crt"); if (old) old.remove();
  const vw = window.innerWidth, vh = window.innerHeight;
  const bz = Math.round(Math.max(10, Math.min(vw, vh) * 0.035)), chin = Math.round(Math.max(30, Math.min(vh * 0.075, vw * 0.11)));
  // shrink the monitor until the whole scene (monitor, its depth, the tower) fits above the desk edge
  let k = 0.66, gw, gh, mw, mh, th, tw, gap, st, scene;
  for (; k > 0.2; k -= 0.01) {
    gw = Math.round(vw * k); gh = Math.round(vh * k);
    mw = gw + bz * 2; mh = gh + bz * 2 + chin; st = Math.round(mh * 0.09);
    th = Math.round((mh + st) * 1.02); tw = Math.round(Math.min(th * 0.44, mw * 0.55)); gap = Math.round(mw * 0.07);
    scene = rigScene(mw, mh, st, mw + gap, tw, th);
    const b = scene.box;
    if (b.x1 - b.x0 <= vw * 0.94 && b.desk - b.y0 <= vh * 0.93) break;
  }
  const s = vw / gw, b = scene.box;
  const left = Math.round((vw - (b.x1 - b.x0)) / 2 - b.x0);
  const top = Math.round(vh * 0.97 - b.desk);
  const el = h(`<div id="crt" role="dialog" aria-label="The computer is off">
    <div class="tube" style="left:${left}px;top:${top}px;--bz:${bz}px;--chin:${chin}px">
      ${scene.svg}
      <div class="shell"><div class="glass" style="width:${gw}px;height:${gh}px">${instant ? "" : `<div class="dot"></div>`}</div></div>
      <div class="chin"><span class="badge">${DELL_SVG}</span><span class="vents"></span><span class="knobs"><i></i><i></i><i></i><i></i></span><i class="led" title="Standby"></i><button class="power" aria-label="Monitor power" title="Power">${POWER_SVG}</button></div>
      <div class="tower" style="left:${mw + gap}px;top:${mh + st - th}px;width:${tw}px;height:${th}px;--tw:${tw}px">
        <div class="bay cd"><i class="tray"></i><i class="eject"></i><i class="cdled"></i></div>
        <div class="bay blank"></div>
        <div class="fdd"><i class="slot"></i><i class="fbtn"></i></div>
        <div class="plate">${DELL_SVG}<span>DIMENSION</span></div>
        <div class="ctl"><button class="power tpower" aria-label="Power" title="Power">${POWER_SVG}</button><span class="lights"><i class="pled" title="Power"></i><i class="hdd" title="Hard disk"></i></span></div>
        <i class="grille"></i>
      </div>
    </div></div>`);
  document.body.appendChild(el);
  const mon = $(".tube", el), btn = $(".tpower", el);
  // the zoom starts with the glass filling the window exactly, so it reads as one continuous shot
  const full = `translate(${vw / 2 - left - (bz + gw / 2) * s}px, ${vh / 2 - top - (bz + gh / 2) * s}px) scale(${s})`;
  const ready = () => { el.classList.add("ready"); btn.focus({ preventScroll: true }); };
  if (instant) ready();
  else {
    mon.style.transform = full;
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { mon.classList.add("zoom"); mon.style.transform = "none"; }, 380)));
    mon.addEventListener("transitionend", ready, { once: true });
    setTimeout(ready, 2600);
  }
  let pressed = false;
  el.querySelectorAll(".power").forEach(b => b.addEventListener("click", () => { if (!pressed) { pressed = true; powerOn(el, mon, full, b); } }));
}
function powerOn(el, mon, full, btn) {
  window.removeEventListener("resize", onOffResize);
  btn.classList.add("down"); setTimeout(() => btn.classList.remove("down"), 170);
  // the tower is the real switch: its lights come on first and the monitor follows
  const tower = btn.classList.contains("tpower"), lag = tower ? 380 : 0;
  $(".tower", el).classList.add("on");
  setTimeout(() => { $(".led", el).classList.add("green"); el.classList.remove("ready"); sfx.crtOn(); }, lag);
  setTimeout(() => $(".glass", el).classList.add("on"), lag + 220);
  setTimeout(() => { mon.classList.add("zoom"); mon.style.transform = full; }, lag + 420);
  setTimeout(() => { sessionStorage.setItem("w95.poweron", "1"); sessionStorage.removeItem("w95.chimed"); location.reload(); }, lag + 420 + 1550);
}
function onOffResize() { if (poweredOff && $("#crt") && $("#crt").classList.contains("ready")) showMonitor(true); }
window.addEventListener("resize", onOffResize);
VIEWS.shutdown = win => {
  win.body.innerHTML = `<div class="dlg"><div class="row"><span class="big">${ICONS.shutdown}</span><div><p>Are you sure you want to:</p>
    <label><input type="radio" name="sd" value="off" checked> Shut down the computer?</label>
    <label><input type="radio" name="sd" value="restart"> Restart the computer?</label>
    <label><input type="radio" name="sd" value="dos"> Restart the computer in MS-DOS mode?</label></div></div>
    <div class="btns center"><button class="btn default" data-ok>Yes</button><button class="btn" data-x>No</button></div></div>`;
};

// ---------------------------------------------------------------- tray
const clock = $("#clock");
function tick() { const d = new Date(); clock.textContent = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); clock.title = d.toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" }); }
tick(); setInterval(tick, 10000);
const soundBtn = $("#soundTray");
function syncSound() { soundBtn.style.opacity = isMuted() ? 0.4 : 1; soundBtn.title = isMuted() ? "Sound is off" : "Volume"; }
soundBtn.innerHTML = ICONS.speaker; syncSound();
soundBtn.addEventListener("click", () => { setMuted(!isMuted()); syncSound(); sfx.click(); });
startBtn.insertAdjacentHTML("afterbegin", ICONS.start);

// dial-up "connected" and "new mail" tray icons
const tray = $("#tray");
const netBtn = h(`<button id="netTray" aria-label="Dial-up connection" hidden>${ICONS.dialup}</button>`);
const mailBtn = h(`<button id="mailTray" aria-label="New mail" title="You have new mail" hidden>${ICONS.inbox}</button>`);
tray.insertBefore(netBtn, soundBtn); tray.insertBefore(mailBtn, netBtn);
let netSince = 0;
function setOnline(on) {
  if (on) { if (!netSince) netSince = Date.now(); sessionStorage.setItem("w95.online", "1"); } else { netSince = 0; sessionStorage.removeItem("w95.online"); }
  netBtn.hidden = !on; netBtn.title = "Connected to America Online at 28,800 bps";
}
setOnline(sessionStorage.getItem("w95.online") === "1");
netBtn.addEventListener("click", async () => {
  const s = Math.floor((Date.now() - netSince) / 1000), dur = `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const r = await msgbox("Connected to America Online", `Connected at 28,800 bps<br>Duration: ${dur}<br>Bytes received: ${(s * 2817).toLocaleString()}<br>Bytes sent: ${(s * 412).toLocaleString()}`, { buttons: ["OK", "Disconnect"] });
  if (r === 1) { setOnline(false); wins.forEach(w => { try { w.frame && w.frame.contentWindow.postMessage({ type: "net-hangup" }, location.origin); } catch (e) {} }); }
});
const mailUnread = () => { try { const st = JSON.parse(localStorage.getItem("w95.mail") || "{}"); return ["welcome", "tips", "contact"].filter(id => !(st.read || []).includes(id)).length; } catch (e) { return 0; } };
function syncMail(n = mailUnread()) { mailBtn.hidden = !n; mailBtn.title = `You have ${n} new message${n === 1 ? "" : "s"}`; }
syncMail();
mailBtn.addEventListener("click", () => open("inbox"));
window.addEventListener("message", e => {
  if (e.origin !== location.origin || !e.data) return;
  if (e.data.type === "net-online") setOnline(true);
  if (e.data.type === "net-offline") setOnline(false);
  if (e.data.type === "mail-unread") syncMail(+e.data.n || 0);
});

// ---------------------------------------------------------------- screen saver
let saverT = 0, saverEl = null, saverStop = null, lastAct = Date.now();
function startSaver(id = curSaver()) {
  if (saverEl || id === "none" || poweredOff) return;
  closeStart(); closeMenus();
  saverEl = h(`<div id="saver"><canvas></canvas></div>`); document.body.appendChild(saverEl);
  const cv = $("canvas", saverEl), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr);
  saverStop = runSaver(cv, id);
  const armedAt = Date.now();
  // ignore the tiny mouse jiggle from the click that started a preview
  const wake = ev => { if (Date.now() - armedAt < 600 && ev.type === "pointermove") return; stopSaver(); };
  ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach(t => saverEl.addEventListener(t, wake));
  saverEl._wake = wake; document.addEventListener("keydown", wake, true);
}
function stopSaver() {
  if (!saverEl) return;
  saverStop && saverStop(); document.removeEventListener("keydown", saverEl._wake, true);
  saverEl.remove(); saverEl = null; saverStop = null; armSaver();
}
function armSaver() {
  clearTimeout(saverT);
  if (curSaver() === "none") return;
  const due = curWait() * 60000 - (Date.now() - lastAct);
  saverT = setTimeout(() => { if (Date.now() - lastAct >= curWait() * 60000 - 50 && !document.hidden) startSaver(); else armSaver(); }, Math.max(1000, due));
}
const activity = () => { lastAct = Date.now(); };
["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach(t => document.addEventListener(t, activity, { capture: true, passive: true }));
// same-origin apps (games, Notepad, IE's chrome) count as activity too
function watchFrame(f) {
  try { const d = f.contentDocument; if (!d || d._w95watched) return; d._w95watched = true; ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach(t => d.addEventListener(t, activity, { capture: true, passive: true })); } catch (e) {}
}
armSaver();
applyScheme();

// startup chime on the first interaction (browsers block audio before that)
let chimed = sessionStorage.getItem("w95.chimed") === "1";
document.addEventListener("pointerdown", () => { if (!chimed) { chimed = true; sessionStorage.setItem("w95.chimed", "1"); sfx.unlock(); sfx.startup(); } }, { once: true, capture: true });

// ---------------------------------------------------------------- boot
// coming back from the CRT power button: index.html already set html.crt-boot so the tube warms up
if (sessionStorage.getItem("w95.poweron")) { sessionStorage.removeItem("w95.poweron"); setTimeout(() => document.documentElement.classList.remove("crt-boot"), 900); }
const want = decodeURIComponent((location.hash || "").slice(1));
if (has(want)) open(want);
else if (/^(nav39-)?[a-z]+$/.test(want) && ["living", "info", "software", "map", "manuals", "kidspace", "workspace", "myspace", "gameroom"].includes(want.replace("nav39-", ""))) openNavRoom(want.startsWith("nav39-") ? "navigator39" : "navigator", want.replace("nav39-", ""));
else if (localStorage.getItem("w95.welcome") !== "off") open("welcome");
window.__w95 = { open, P, wins };
