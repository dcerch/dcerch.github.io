// 16-Bit Gridiron: menus, team editor, season, career mode and saves.
"use strict";
const UI = (() => {
  const $ = s => document.querySelector(s), menu = $("#menu");
  const { clamp, ri, pick, rnd } = DATA;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const S = DATA.settings;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ATTR = { spd: "SPEED", hnd: "HANDS", str: "POWER", arm: "ARM", acc: "ACCURACY", blk: "BLOCKING", tkl: "TACKLING" };
  const KEYS = { QB: ["arm", "acc", "spd"], RB: ["spd", "str", "hnd"], WR1: ["spd", "hnd", "str"], WR2: ["spd", "hnd", "str"], TE: ["hnd", "str", "blk"], OL1: ["blk", "str"], OL2: ["blk", "str"] };
  const keysFor = pos => KEYS[pos] || ["spd", "tkl", "str"];
  const povr = p => Math.round(keysFor(p.pos).reduce((s, k) => s + p[k], 0) / keysFor(p.pos).length);
  const starsTxt = r => "★".repeat(DATA.stars(r)) + "☆".repeat(5 - DATA.stars(r));
  const COLORS = ["#c8202a", "#e07818", "#ffd800", "#1a8a3a", "#108a90", "#1e50c8", "#1c1c58", "#6a2ab0", "#e83a90", "#7a1020", "#5a3a1a", "#262626", "#b0b0b0", "#e8e8e8"];

  // ---------------------------------------------------------------- screens
  function show(html, cls = "") { menu.className = "menu " + cls; menu.innerHTML = `<div class="panel">${html}</div>`; menu.hidden = false; menu.scrollTop = 0; document.body.classList.add("inmenu"); return menu.querySelector(".panel"); }
  function on(sel, fn, root = menu) { root.querySelectorAll(sel).forEach(el => el.addEventListener("click", e => { SFX.init(); SFX.select(); fn(e, el); })); }
  function hide() { menu.hidden = true; document.body.classList.remove("inmenu"); }
  function logo() {
    const c = document.createElement("canvas"), w = 150, h = 46; c.width = w; c.height = h; c.className = "logo"; const g = c.getContext("2d");
    FONT.text(g, "16-BIT", w / 2, 2, { al: "c", s: 3, c: "#ffd800", ol: "#b01818" });
    FONT.text(g, "GRIDIRON", w / 2, 27, { al: "c", s: 2, c: "#fff", ol: "#1c1c58" });
    g.fillStyle = "#7a3a12"; g.fillRect(8, 30, 9, 6); g.fillRect(9, 29, 7, 8); g.fillStyle = "#fff"; g.fillRect(11, 32, 3, 1); g.fillRect(12, 31, 1, 3);
    g.fillStyle = "#7a3a12"; g.fillRect(133, 30, 9, 6); g.fillRect(134, 29, 7, 8); g.fillStyle = "#fff"; g.fillRect(136, 32, 3, 1); g.fillRect(137, 31, 1, 3);
    return c;
  }
  let demoOn = false;
  function demo() {
    if (demoOn && FLOW.M && FLOW.M.demo) return;
    const L = league(), ids = Object.keys(L), a = L[pick(ids)], b = L[pick(ids.filter(i => i !== a.id))];
    demoOn = true; FLOW.start({ mode: "demo", home: a, away: b, brutal: Math.random() < 0.5, qlen: 600, label: " " });
  }
  function title() {
    demo();
    const p = show(`<div class="logowrap"></div>
      <div class="tag">AN ORIGINAL RETRO FOOTBALL GAME</div>
      <div class="menu-btns">
        <button class="btn big" data-go="quick">🏈 QUICK GAME</button>
        <button class="btn big" data-go="season">🏆 SEASON</button>
        <button class="btn big" data-go="career">⭐ CAREER</button>
        <button class="btn" data-go="team">✏️ MY TEAM</button>
        <button class="btn" data-go="how">❔ HOW TO PLAY</button>
        <button class="btn" data-go="options">⚙️ OPTIONS</button>
      </div>
      <button class="toggle ${S.brutal ? "on" : ""}" id="brutal"><b>💀 BRUTAL MODE</b><span>${S.brutal ? "ON: HITS LIKE EARTHQUAKES" : "OFF"}</span></button>
      <div class="fine">Inspired by <i>Retro Bowl</i> (New Star Games). Original code, art and sound.</div>`, "title");
    p.querySelector(".logowrap").appendChild(logo());
    on("[data-go]", (e, el) => ({ quick, season: seasonHub, career: careerHub, team: () => teamEditor(title), how: () => howTo(title), options })[el.dataset.go]());
    on("#brutal", () => { S.brutal = !S.brutal; DATA.saveSettings(); if (S.brutal) { SFX.boom(0.6); document.body.classList.add("quake"); setTimeout(() => document.body.classList.remove("quake"), 500); } title(); });
  }

  // ---------------------------------------------------------------- the franchise (your team + the league)
  function league() {
    let L = DATA.load("league", null);
    if (!L) { L = {}; DATA.TEAMS.forEach((t, i) => { L[t.id] = DATA.makeTeam(t, t.r, i === 0 ? DATA.HOME_NAMES : {}); }); DATA.save("league", L); }
    return L;
  }
  const saveLeague = L => DATA.save("league", L);
  function fr() { const f = DATA.load("franchise", null); if (f) return f; const n = { teamId: "DRG", credits: 3, season: null, trophies: 0, year: 1 }; DATA.save("franchise", n); return n; }
  const myTeam = () => league()[fr().teamId];

  const teamStars = t => starsTxt(t.roster ? Math.round((DATA.ovr(t, "O") + DATA.ovr(t, "D")) / 2 + (t.r - 65) * 0.5) : t.r);
  function teamChip(t, extra = "") { return `<button class="chip" data-id="${t.id}" style="--c1:${t.c1};--c2:${t.c2}"><b>${esc(t.id)}</b><span>${esc(t.city)} ${esc(t.name)}</span><i>${teamStars(t)}</i>${extra}</button>`; }
  function quick() {
    const L = league(), me = myTeam();
    show(`<h2>QUICK GAME</h2><p class="sub">${esc(me.city)} ${esc(me.name)} vs...</p><div class="chips">${Object.values(L).filter(t => t.id !== me.id).map(t => teamChip(t)).join("")}</div>
      <div class="row"><button class="btn" data-back>◀ BACK</button></div>`);
    on(".chip", (e, el) => play({ mode: "exhibition", home: me, away: L[el.dataset.id], label: "EXHIBITION" }, res => results(res, title)));
    on("[data-back]", title);
  }
  function play(cfg, done) {
    demoOn = false; hide();
    FLOW.start(Object.assign({ brutal: S.brutal, qlen: S.qlen, onQuit: () => title() }, cfg, { onEnd: done }));
  }

  // ---------------------------------------------------------------- results
  function leaders(res, team) {
    const st = res.stats, row = p => st[p.id] || {};
    const by = (k) => team.roster.slice().sort((a, b) => (row(b)[k] || 0) - (row(a)[k] || 0))[0];
    const qb = team.roster.find(p => p.pos === "QB"), q = row(qb), ru = by("ry"), re = by("rey");
    const L = [];
    if (q.pa) L.push(`<tr><td>PASS</td><td>${esc(qb.name)}</td><td>${q.pc}/${q.pa}, ${q.py} YDS, ${q.ptd} TD${q.int ? ", " + q.int + " INT" : ""}</td></tr>`);
    if (row(ru).ra) L.push(`<tr><td>RUSH</td><td>${esc(ru.name)}</td><td>${row(ru).ra} CAR, ${row(ru).ry} YDS${row(ru).rtd ? ", " + row(ru).rtd + " TD" : ""}</td></tr>`);
    if (row(re).rec) L.push(`<tr><td>REC</td><td>${esc(re.name)}</td><td>${row(re).rec} REC, ${row(re).rey} YDS${row(re).retd ? ", " + row(re).retd + " TD" : ""}</td></tr>`);
    return L.length ? `<table class="box">${L.join("")}</table>` : "";
  }
  const tds = res => Object.values(res.stats).reduce((s, x) => s + x.rtd + x.retd, 0);
  function results(res, next, extra = "") {
    const head = res.won ? "VICTORY!" : res.tie ? "TIE GAME" : "DEFEAT";
    show(`<h2 class="${res.won ? "win" : res.tie ? "" : "loss"}">${head}</h2>
      <div class="final"><span style="--c1:${res.home.c1}">${esc(res.home.id)} ${res.us}</span><span style="--c1:${res.away.c1}">${esc(res.away.id)} ${res.them}</span></div>
      ${leaders(res, res.home)}${extra}<div class="row"><button class="btn big" data-next>CONTINUE ▶</button></div>`);
    on("[data-next]", next);
  }

  // ---------------------------------------------------------------- seasons (shared by franchise and career)
  function newSeason(userId, ids, year) {
    const standings = {}; ids.forEach(id => standings[id] = { w: 0, l: 0, t: 0, pf: 0, pa: 0 });
    return { year, week: 0, sched: shuffle(ids.filter(i => i !== userId)).slice(0, 8), standings, playoff: null, done: false, champion: null, log: [] };
  }
  function simScore(ra, rb) {
    const pts = r => { let s = 0; const tdn = Math.max(0, Math.round(rnd(0.5, 3.6) + (r - 68) * 0.04)); for (let i = 0; i < tdn; i++) s += Math.random() < 0.95 ? 7 : 6; s += 3 * ri(0, 2); return s; };
    let a = pts(ra + (ra - rb) * 0.5), b = pts(rb + (rb - ra) * 0.5); if (a === b && Math.random() < 0.8) a += 3; return [a, b];
  }
  function rec(se, a, b, sa, sb) {
    const A = se.standings[a], B = se.standings[b]; A.pf += sa; A.pa += sb; B.pf += sb; B.pa += sa;
    if (sa > sb) { A.w++; B.l++; } else if (sb > sa) { B.w++; A.l++; } else { A.t++; B.t++; }
  }
  const rating = t => (DATA.ovr(t, "O") + DATA.ovr(t, "D")) / 2 + (t.r - 65) * 0.5;
  function weekSim(se, L, userId, oppId) {
    const pool = shuffle(Object.keys(se.standings).filter(id => id !== userId && id !== oppId));
    for (let i = 0; i + 1 < pool.length; i += 2) { const [a, b] = simScore(rating(L[pool[i]]), rating(L[pool[i + 1]])); rec(se, pool[i], pool[i + 1], a, b); }
  }
  const order = se => Object.entries(se.standings).sort((x, y) => (y[1].w + y[1].t / 2) - (x[1].w + x[1].t / 2) || (y[1].pf - y[1].pa) - (x[1].pf - x[1].pa)).map(e => e[0]);
  function table(se, L, userId) {
    return `<table class="stand"><tr><th></th><th>TEAM</th><th>W-L-T</th><th>PF</th><th>PA</th></tr>${order(se).map((id, i) => { const s = se.standings[id], t = L[id]; return `<tr class="${id === userId ? "me" : ""} ${i === 3 ? "cut" : ""}"><td>${i + 1}</td><td><i style="background:${t.c1}"></i>${esc(t.city)} ${esc(t.name)}</td><td>${s.w}-${s.l}-${s.t}</td><td>${s.pf}</td><td>${s.pa}</td></tr>`; }).join("")}</table><p class="fine">Top 4 make the playoffs.</p>`;
  }
  // records a user game and advances the season; returns a short note
  function advance(se, L, userId, oppId, us, them) {
    if (!se.playoff) {
      rec(se, userId, oppId, us, them); weekSim(se, L, userId, oppId); se.week++;
      se.log.push({ opp: oppId, us, them });
      if (se.week >= se.sched.length) {
        const seeds = order(se).slice(0, 4);
        if (seeds.includes(userId)) { se.playoff = { round: 1, seeds, alive: true }; return "PLAYOFFS! YOU'RE THE #" + (seeds.indexOf(userId) + 1) + " SEED."; }
        const champ = simBracket(seeds, L); se.done = true; se.champion = champ; return "MISSED THE PLAYOFFS. " + L[champ].name + " WIN THE 16-BIT BOWL.";
      }
      return "";
    }
    const po = se.playoff, won = us > them;
    se.log.push({ opp: oppId, us, them, po: po.round });
    if (!won) { po.alive = false; se.done = true; se.champion = po.round === 2 ? oppId : simWinner(po.other || oppId, oppId, L); return po.round === 2 ? "LOST THE 16-BIT BOWL." : "KNOCKED OUT IN THE SEMIFINAL."; }
    if (po.round === 1) { po.round = 2; return "ON TO THE 16-BIT BOWL!"; }
    se.done = true; se.champion = userId; return "16-BIT BOWL CHAMPIONS!";
  }
  function simWinner(a, b, L) { const [x, y] = simScore(rating(L[a]), rating(L[b])); return x >= y ? a : b; }
  function simBracket(seeds, L) { return simWinner(simWinner(seeds[0], seeds[3], L), simWinner(seeds[1], seeds[2], L), L); }
  function nextOpp(se, userId, L) {
    if (!se.playoff) return se.sched[se.week];
    const po = se.playoff, s = po.seeds, i = s.indexOf(userId);
    if (po.round === 1) { const opp = s[3 - i]; po.other = s.filter(x => x !== userId && x !== opp); return opp; }
    if (!po.final) po.final = simWinner(po.other[0], po.other[1], L);
    return po.final;
  }
  const stageLabel = se => !se.playoff ? `WEEK ${se.week + 1} OF ${se.sched.length}` : se.playoff.round === 1 ? "SEMIFINAL" : "THE 16-BIT BOWL";

  // ---------------------------------------------------------------- franchise season
  function seasonHub() {
    const F = fr(), L = league(), me = L[F.teamId];
    if (!F.season) { F.season = newSeason(me.id, Object.keys(L), F.year); DATA.save("franchise", F); }
    const se = F.season;
    if (se.done) {
      const champ = se.champion === me.id;
      show(`<h2>${champ ? "🏆 CHAMPIONS!" : "SEASON OVER"}</h2><p class="sub">YEAR ${se.year}: ${esc(L[se.champion].city)} ${esc(L[se.champion].name)} won the 16-Bit Bowl.</p>
        ${table(se, L, me.id)}<div class="row"><button class="btn big" data-new>START YEAR ${se.year + 1} ▶</button><button class="btn" data-back>◀ MENU</button></div>`);
      on("[data-new]", () => {
        F.year = se.year + 1; Object.values(L).forEach(t => { if (t.id !== me.id) t.r = clamp(t.r + ri(-4, 4), 55, 85); }); saveLeague(L);
        F.season = null; F.credits += 3; DATA.save("franchise", F); seasonHub();
      });
      on("[data-back]", title); return;
    }
    const oppId = nextOpp(se, me.id, L), opp = L[oppId]; DATA.save("franchise", F);
    show(`<h2>YEAR ${se.year} · ${stageLabel(se)}</h2>
      <div class="vs">${teamChip(me)}<b>VS</b>${teamChip(opp)}</div>
      <div class="row"><button class="btn big" data-play>▶ PLAY</button><button class="btn" data-team>✏️ TEAM (${F.credits} CR)</button><button class="btn" data-back>◀ MENU</button></div>
      ${se.log.length ? `<p class="sub">LAST: ${se.log.slice(-3).map(g => `${g.us > g.them ? "W" : g.us < g.them ? "L" : "T"} ${g.us}-${g.them} ${esc(g.opp)}`).join(" · ")}</p>` : ""}
      ${table(se, L, me.id)}
      <div class="row"><button class="btn small" data-reset>RESET SEASON</button></div>`);
    on("[data-play]", () => play({ mode: "season", home: me, away: opp, label: stageLabel(se) }, res => {
      const F2 = fr(), L2 = league(), se2 = F2.season, note = advance(se2, L2, me.id, oppId, res.us, res.them);
      const cr = (res.won ? 3 : 1) + tds(res); F2.credits += cr; if (se2.done && se2.champion === me.id) { F2.trophies++; F2.credits += 5; }
      DATA.save("franchise", F2);
      results(res, seasonHub, `<p class="note">+${cr} UPGRADE CREDITS${note ? "<br>" + esc(note) : ""}</p>`);
    }));
    on("[data-team]", () => teamEditor(seasonHub)); on("[data-back]", title);
    on("[data-reset]", () => { if (confirm("Reset this season?")) { F.season = null; DATA.save("franchise", F); seasonHub(); } });
  }

  // ---------------------------------------------------------------- team editor (names, numbers, colours, upgrades)
  function teamEditor(back) {
    const F = fr(), L = league(), t = L[F.teamId];
    const sw = (k) => `<div class="swatches" data-k="${k}">${COLORS.map(c => `<button style="background:${c}" class="${t[k] === c ? "on" : ""}" data-c="${c}"></button>`).join("")}</div>`;
    const rows = t.roster.map((p, i) => `<tr data-i="${i}"><td>${DATA.POS_LABEL[p.pos]}</td><td>#${p.num}</td><td class="nm">${esc(p.name)}</td><td>${starsTxt(povr(p))}</td></tr>`).join("");
    show(`<h2>MY TEAM</h2>
      <div class="form"><label>CITY<input id="tc" maxlength="12" value="${esc(t.city)}"></label><label>NAME<input id="tn" maxlength="12" value="${esc(t.name)}"></label><label>ABBR<input id="ta" maxlength="3" value="${esc(t.id)}"></label></div>
      <p class="sub">JERSEY</p>${sw("c1")}<p class="sub">TRIM</p>${sw("c2")}
      <p class="sub">ROSTER · TAP A PLAYER TO RENAME OR UPGRADE · ${F.credits} CREDITS</p>
      <table class="roster">${rows}</table>
      <div class="row"><button class="btn" data-rand>🎲 RANDOM NAMES</button><button class="btn big" data-back>✔ DONE</button></div>`);
    const commit = () => {
      const L2 = league(), F2 = fr(), team = L2[F2.teamId];
      team.city = ($("#tc").value || team.city).toUpperCase().slice(0, 12); team.name = ($("#tn").value || team.name).toUpperCase().slice(0, 12);
      const ab = ($("#ta").value || team.id).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
      if (ab.length >= 2 && ab !== team.id && !L2[ab]) {
        delete L2[team.id]; team.id = ab; L2[ab] = team;
        if (F2.season) { const se = F2.season; se.standings[ab] = se.standings[F2.teamId]; delete se.standings[F2.teamId]; if (se.playoff) se.playoff.seeds = se.playoff.seeds.map(x => x === F2.teamId ? ab : x); if (se.champion === F2.teamId) se.champion = ab; }
        F2.teamId = ab; DATA.save("franchise", F2);
      }
      saveLeague(L2);
    };
    menu.querySelectorAll(".swatches button").forEach(b => b.addEventListener("click", () => { commit(); const L2 = league(); L2[fr().teamId][b.parentElement.dataset.k] = b.dataset.c; saveLeague(L2); teamEditor(back); }));
    on(".roster tr", (e, el) => { commit(); playerCard(+el.dataset.i, back); });
    on("[data-rand]", () => { commit(); const L2 = league(); L2[fr().teamId].roster.forEach(p => p.name = DATA.randName()); saveLeague(L2); teamEditor(back); });
    on("[data-back]", () => { commit(); back(); });
  }
  function playerCard(i, back) {
    const F = fr(), L = league(), t = L[F.teamId], p = t.roster[i];
    show(`<h2>${DATA.POS_LABEL[p.pos]} · #${p.num}</h2>
      <div class="form"><label>NAME<input id="pn" maxlength="14" value="${esc(p.name)}"></label><label>NUMBER<input id="pnum" type="number" min="0" max="99" value="${p.num}"></label></div>
      <p class="sub">UPGRADES: 1 CREDIT = +5 · YOU HAVE ${F.credits}</p>
      <div class="attrs">${keysFor(p.pos).map(k => `<div class="attr"><span>${ATTR[k]}</span><div class="bar"><i style="width:${p[k]}%"></i></div><b>${p[k]}</b><button class="btn small" data-up="${k}" ${F.credits < 1 || p[k] >= 99 ? "disabled" : ""}>+</button></div>`).join("")}</div>
      <div class="row"><button class="btn big" data-ok>✔ SAVE</button></div>`);
    const save = () => { const L2 = league(), q = L2[fr().teamId].roster[i]; q.name = ($("#pn").value.trim() || q.name).toUpperCase().slice(0, 14); q.num = clamp(parseInt($("#pnum").value, 10) || 0, 0, 99); saveLeague(L2); };
    on("[data-up]", (e, el) => { save(); const L2 = league(), F2 = fr(), q = L2[F2.teamId].roster[i]; if (F2.credits < 1) return; q[el.dataset.up] = Math.min(99, q[el.dataset.up] + 5); F2.credits--; saveLeague(L2); DATA.save("franchise", F2); playerCard(i, back); });
    on("[data-ok]", () => { save(); teamEditor(back); });
  }

  // ---------------------------------------------------------------- options & help
  function options() {
    const opt = (k, label, vals) => `<div class="opt"><span>${label}</span><div>${vals.map(([v, l]) => `<button class="btn small ${S[k] === v ? "sel" : ""}" data-k="${k}" data-v='${JSON.stringify(v)}'>${l}</button>`).join("")}</div></div>`;
    show(`<h2>OPTIONS</h2>
      ${opt("qlen", "QUARTER LENGTH", [[150, "SHORT"], [240, "NORMAL"], [360, "LONG"]])}
      ${opt("names", "PLAYER NAMES ON FIELD", [["all", "ALL"], ["key", "KEY PLAYERS"], ["off", "OFF"]])}
      ${opt("aim", "PASSING", [["pull", "PULL BACK"], ["push", "PUSH FORWARD"]])}
      ${opt("tapThrow", "TAP A SPOT TO THROW", [[true, "ON"], [false, "OFF"]])}
      <div class="opt"><span>SOUND</span><div><button class="btn small" id="snd">${SFX.muted ? "OFF" : "ON"}</button></div></div>
      <div class="row"><button class="btn small" data-wipe>ERASE ALL SAVES</button><button class="btn big" data-back>✔ DONE</button></div>`);
    on("[data-k]", (e, el) => { S[el.dataset.k] = JSON.parse(el.dataset.v); DATA.saveSettings(); options(); });
    on("#snd", () => { SFX.toggle(); options(); });
    on("[data-wipe]", () => { if (confirm("Erase your team, season and career?")) { ["league", "franchise", "career"].forEach(k => DATA.save(k, null)); title(); } });
    on("[data-back]", title);
  }
  function howTo(back) {
    show(`<h2>HOW TO PLAY</h2>
      <div class="help">
      <h3>CALL A PLAY</h3><p>Tap one of the play cards to snap the ball.</p>
      <h3>PASS</h3><p><b>Pull back</b> anywhere and let go to throw (like a slingshot). The dotted arc shows where it lands. Or just <b>tap a spot</b> to throw there. Rings under receivers show who's open: green, yellow, red.</p>
      <h3>RUN</h3><p>Touch and drag anywhere to steer, like a joystick. Flick sideways to <b>juke</b>, flick forward to <b>dive</b>, or use the JUKE / STIFF ARM / DIVE buttons. In the pocket, tap 🏃 RUN to scramble.</p>
      <h3>KEYBOARD</h3><p>1-5 call a play · 1-4 throw to that receiver · arrows steer · J juke · K stiff arm · L or Space dive · R scramble · P pause · M sound</p>
      <h3>CAREER</h3><p>You're one player, not the coach. As a RB or WR, run your route and hit <b>I'M OPEN!</b> to call for the ball. ⏩ fast-forwards plays you're not in.</p>
      <h3>💀 BRUTAL MODE</h3><p>Hits register on the Richter scale. Catches light the turbo, three in a row sets you ON FIRE, stiff-arms launch defenders into orbit, every drive may roll a hazard (earthquakes, lightning, blizzards, low gravity, turbo turf), and the pylons don't survive touchdowns.</p>
      </div><div class="row"><button class="btn big" data-back>✔ GOT IT</button></div>`);
    on("[data-back]", back);
  }

  // ---------------------------------------------------------------- career mode
  const CAREER_POS = { QB: "QUARTERBACK", RB: "RUNNING BACK", WR1: "WIDE RECEIVER" };
  const car = () => DATA.load("career", null), saveCar = c => DATA.save("career", c);
  function careerHub() {
    const C = car();
    if (!C) return careerCreate();
    if (C.retired) return hallOfFame(C);
    const L = C.league, se = C.season, team = L[C.teamId], me = team.roster.find(p => p.id === "me");
    if (se.done) return seasonEnd(C);
    const oppId = nextOpp(se, C.teamId, L), opp = L[oppId]; saveCar(C);
    const ss = C.seasonStats || {}, o = povr(me);
    show(`<h2>${esc(me.name)} · #${me.num}</h2>
      <p class="sub">${CAREER_POS[C.pos]} · AGE ${C.age} · ${C.stage === "college" ? "COLLEGE" : "PRO YEAR " + C.proYear} · OVR ${o}</p>
      <p class="sub">${esc(team.city)} ${esc(team.name)}${C.contract ? ` · $${C.contract.salary}M/YR, ${C.contract.years} YR LEFT` : ""}</p>
      <div class="vs">${teamChip(team)}<b>VS</b>${teamChip(opp)}</div>
      <p class="sub">${stageLabel(se)}</p>
      <div class="row"><button class="btn big" data-play>▶ PLAY</button></div>
      <p class="sub">SKILL POINTS: ${C.sp} · XP ${C.xp % 100}/100 · 1 POINT = +2</p>
      <div class="attrs">${keysFor(C.pos).concat(["str", "spd"].filter(k => !keysFor(C.pos).includes(k))).map(k => `<div class="attr"><span>${ATTR[k]}</span><div class="bar"><i style="width:${me[k]}%"></i></div><b>${me[k]}</b><button class="btn small" data-up="${k}" ${C.sp < 1 || me[k] >= 99 ? "disabled" : ""}>+</button></div>`).join("")}</div>
      <p class="sub">THIS SEASON</p>${statLine(C.pos, ss)}
      <p class="sub">CAREER</p>${statLine(C.pos, C.totals)}
      ${C.awards.length ? `<p class="sub">AWARDS: ${C.awards.map(esc).join(" · ")}</p>` : ""}
      ${table(se, L, C.teamId)}
      <div class="row">${C.age >= 30 ? `<button class="btn" data-retire>RETIRE</button>` : ""}<button class="btn" data-back>◀ MENU</button><button class="btn small" data-wipe>NEW CAREER</button></div>`);
    on("[data-up]", (e, el) => { const C2 = car(), m = C2.league[C2.teamId].roster.find(p => p.id === "me"); if (C2.sp < 1) return; m[el.dataset.up] = Math.min(99, m[el.dataset.up] + 2); C2.sp--; C2.player = m; saveCar(C2); careerHub(); });
    on("[data-play]", () => play({ mode: "career", home: team, away: opp, userId: "me", userPos: C.pos, label: stageLabel(se) }, res => careerAfter(res, oppId)));
    on("[data-back]", title);
    on("[data-retire]", () => { if (confirm("Hang up the cleats?")) { const C2 = car(); C2.retired = true; saveCar(C2); careerHub(); } });
    on("[data-wipe]", () => { if (confirm("Start a brand-new career? This one will be lost.")) { saveCar(null); careerCreate(); } });
  }
  function statLine(pos, s = {}) {
    const z = k => s[k] || 0;
    if (pos === "QB") return `<p class="stat">${z("pc")}/${z("pa")} · ${z("py")} PASS YDS · ${z("ptd")} TD · ${z("int")} INT · ${z("ry")} RUSH YDS</p>`;
    if (pos === "RB") return `<p class="stat">${z("ra")} CAR · ${z("ry")} YDS · ${z("rtd")} TD · ${z("rec")} REC · ${z("rey")} REC YDS</p>`;
    return `<p class="stat">${z("rec")} REC · ${z("rey")} YDS · ${z("retd")} TD</p>`;
  }
  function careerCreate() {
    let pos = "QB";
    const draw = () => {
      show(`<h2>NEW CAREER</h2><p class="sub">You're a college senior with one season to impress the scouts.</p>
        <div class="form"><label>YOUR NAME<input id="cn" maxlength="14" placeholder="E.G. D. CERCHIO"></label><label>NUMBER<input id="cnum" type="number" min="0" max="99" value="${pos === "QB" ? 9 : pos === "RB" ? 28 : 88}"></label></div>
        <p class="sub">POSITION</p><div class="row">${Object.entries(CAREER_POS).map(([k, v]) => `<button class="btn ${pos === k ? "sel" : ""}" data-pos="${k}">${v}</button>`).join("")}</div>
        <p class="sub">COLLEGE</p><div class="chips">${DATA.COLLEGES.map(t => teamChip(t)).join("")}</div>`);
      on("[data-pos]", (e, el) => { const n = $("#cn").value; pos = el.dataset.pos; draw(); $("#cn").value = n; });
      on(".chip", (e, el) => {
        const name = ($("#cn").value.trim() || "D. CERCHIO").toUpperCase().slice(0, 14), num = clamp(parseInt($("#cnum").value, 10) || 0, 0, 99);
        const L = {}; DATA.COLLEGES.forEach(t => L[t.id] = DATA.makeTeam(t, t.r - 4));
        const team = L[el.dataset.id], slot = team.roster.findIndex(p => p.pos === pos);
        const me = DATA.player(pos, 52, name); me.id = "me"; me.num = num; keysFor(pos).forEach(k => me[k] = ri(60, 66));
        team.roster[slot] = me;
        const C = { name, pos, age: 21, stage: "college", proYear: 0, teamId: team.id, league: L, xp: 0, sp: 5, totals: {}, seasonStats: {}, awards: [], rings: 0, history: [], contract: null };
        C.season = newSeason(team.id, Object.keys(L), 1); saveCar(C); careerHub();
      });
    };
    draw();
  }
  function careerXP(pos, s, won) {
    const z = k => s[k] || 0;
    let xp = won ? 20 : 5;
    if (pos === "QB") xp += z("py") / 8 + z("ptd") * 25 - z("int") * 10 + z("ry") / 5 + z("rtd") * 25;
    else if (pos === "RB") xp += z("ry") / 4 + z("rtd") * 30 + z("rey") / 5 + z("rec") * 3 + z("retd") * 30;
    else xp += z("rey") / 4 + z("retd") * 30 + z("rec") * 5 + z("ry") / 5;
    return Math.max(5, Math.round(xp));
  }
  function addStats(a, b) { Object.keys(b).forEach(k => a[k] = (a[k] || 0) + b[k]); return a; }
  function careerAfter(res, oppId) {
    const C = car(), mine = res.stats.me || {}, xp = careerXP(C.pos, mine, res.won);
    const before = Math.floor(C.xp / 100); C.xp += xp; const gained = Math.floor(C.xp / 100) - before; C.sp += gained;
    addStats(C.seasonStats, mine); addStats(C.totals, mine);
    const note = advance(C.season, C.league, C.teamId, oppId, res.us, res.them);
    if (C.season.done && C.season.champion === C.teamId) { C.rings++; C.awards.push((C.stage === "college" ? "COLLEGE CHAMP " : "16-BIT BOWL ") + "Y" + (C.history.length + 1)); }
    saveCar(C);
    results(res, careerHub, `<p class="sub">YOUR GAME</p>${statLine(C.pos, mine)}<p class="note">+${xp} XP${gained ? ` · +${gained} SKILL POINT${gained > 1 ? "S" : ""}` : ""}${note ? "<br>" + esc(note) : ""}</p>`);
  }
  function seasonGrade(pos, s) {
    const z = k => s[k] || 0;
    if (pos === "QB") return z("py") / 220 + z("ptd") * 1.5 - z("int");
    if (pos === "RB") return (z("ry") + z("rey")) / 90 + (z("rtd") + z("retd")) * 1.8;
    return z("rey") / 90 + z("retd") * 1.8;
  }
  function seasonEnd(C) {
    const g = seasonGrade(C.pos, C.seasonStats), L = C.league, me = L[C.teamId].roster.find(p => p.id === "me");
    const yearAwards = [];
    if (C.stage === "pro") { if (g > 22) yearAwards.push("MVP Y" + (C.history.length + 1)); if (g > 12) yearAwards.push("PRO BOWL Y" + (C.history.length + 1)); }
    else if (g > 14) yearAwards.push("ALL-AMERICAN");
    C.awards.push(...yearAwards);
    C.history.push({ stage: C.stage, team: C.teamId, age: C.age, stats: C.seasonStats, grade: Math.round(g) });
    const summary = `<p class="sub">SEASON STATS</p>${statLine(C.pos, C.seasonStats)}${yearAwards.length ? `<p class="note">🏅 ${yearAwards.map(esc).join(" · ")}</p>` : ""}`;
    if (C.stage === "college") {
      const score = povr(me) + g * 1.5, round = clamp(Math.round(8 - (score - 55) / 6), 1, 7), pk = ri(1, 12);
      const pro = {}; DATA.TEAMS.forEach(t => pro[t.id] = DATA.makeTeam(t, t.r));
      const ids = Object.keys(pro), weak = ids.sort((a, b) => pro[a].r - pro[b].r), tid = round <= 2 ? weak[Math.min(11, pk - 1)] : pick(ids);
      const team = pro[tid], slot = team.roster.findIndex(p => p.pos === C.pos); team.roster[slot] = me;
      const salary = Math.max(1, Math.round((8 - round) * 1.6 + rnd(0, 1)));
      show(`<h2>DRAFT DAY</h2>${summary}<p class="big">ROUND ${round}, PICK ${pk}</p><p class="sub">THE ${esc(team.city)} ${esc(team.name)} SELECT</p><p class="big">${esc(me.name)}</p><p class="sub">ROOKIE DEAL: $${salary}M/YR FOR 3 YEARS</p>
        <div class="row"><button class="btn big" data-go>START PRO CAREER ▶</button></div>`);
      on("[data-go]", () => { Object.assign(C, { stage: "pro", proYear: 1, age: C.age + 1, teamId: tid, league: pro, contract: { salary, years: 3 }, seasonStats: {}, sp: C.sp + 3 }); C.season = newSeason(tid, ids, 1); saveCar(C); SFX.fanfare(); careerHub(); });
      SFX.fanfare(); return;
    }
    C.contract.years--;
    const aging = C.age >= 31 ? ri(1, 3) : 0; if (aging) keysFor(C.pos).forEach(k => me[k] = Math.max(40, me[k] - aging));
    const forced = C.age >= 37;
    if (forced) { C.retired = true; saveCar(C); return show(`<h2>THE END OF THE ROAD</h2>${summary}<p class="sub">At ${C.age}, your body says it's time.</p><div class="row"><button class="btn big" data-go>SEE YOUR LEGACY ▶</button></div>`), on("[data-go]", careerHub); }
    if (C.contract.years > 0) {
      show(`<h2>SEASON ${C.proYear} DONE</h2>${summary}<p class="sub">${C.contract.years} YEAR${C.contract.years > 1 ? "S" : ""} LEFT ON YOUR DEAL.</p><div class="row"><button class="btn big" data-go>NEXT SEASON ▶</button></div>`);
      on("[data-go]", () => nextProSeason(C, C.teamId)); saveCar(C); return;
    }
    // free agency
    const o = povr(me), ids = Object.keys(L), offers = shuffle(ids).slice(0, 3).map(id => ({ id, salary: Math.max(1, Math.round((o - 50) * 0.6 + g * 0.5 + rnd(-2, 3))), years: ri(2, 4) }));
    if (!offers.some(x => x.id === C.teamId)) offers[0] = { id: C.teamId, salary: Math.max(1, Math.round((o - 50) * 0.55 + g * 0.5)), years: ri(2, 4) };
    show(`<h2>FREE AGENCY</h2>${summary}<p class="sub">YOUR CONTRACT IS UP. PICK AN OFFER:</p>
      <div class="chips">${offers.map((x, i) => teamChip(L[x.id], `<em>$${x.salary}M/YR · ${x.years} YRS${x.id === C.teamId ? " · RE-SIGN" : ""}</em>`).replace(`data-id="${x.id}"`, `data-id="${x.id}" data-o="${i}"`)).join("")}</div>`);
    on("[data-o]", (e, el) => { const x = offers[+el.dataset.o]; C.contract = { salary: x.salary, years: x.years }; nextProSeason(C, x.id); });
    saveCar(C);
  }
  function nextProSeason(C, tid) {
    const L = C.league, me = L[C.teamId].roster.find(p => p.id === "me");
    if (tid !== C.teamId) { const old = L[C.teamId], i = old.roster.indexOf(me); old.roster[i] = DATA.player(C.pos, old.r); const nt = L[tid], j = nt.roster.findIndex(p => p.pos === C.pos); nt.roster[j] = me; C.teamId = tid; }
    Object.values(L).forEach(t => { t.r = clamp(t.r + ri(-4, 4), 55, 85); t.roster.forEach(p => { if (p.id !== "me") ["spd", "hnd", "str", "arm", "acc", "blk", "tkl"].forEach(k => p[k] = clamp(p[k] + ri(-3, 3), 40, 99)); }); });
    C.age++; C.proYear++; C.seasonStats = {}; C.sp += 2; C.season = newSeason(C.teamId, Object.keys(L), C.proYear); saveCar(C); careerHub();
  }
  function hallOfFame(C) {
    const t = C.totals, z = k => t[k] || 0;
    const legacy = Math.round((z("ptd") + z("rtd") + z("retd")) * 2 + (z("py") + z("ry") * 2 + z("rey") * 2) / 100 + C.rings * 20 + C.awards.filter(a => a.startsWith("MVP")).length * 15 + C.awards.filter(a => a.startsWith("PRO BOWL")).length * 5);
    const hof = legacy >= 120;
    show(`<h2>${hof ? "🏛️ HALL OF FAME" : "CAREER OVER"}</h2><p class="big">${esc(C.name)}</p><p class="sub">${CAREER_POS[C.pos]} · ${C.history.filter(h => h.stage === "pro").length} PRO SEASONS · ${C.rings} RING${C.rings === 1 ? "" : "S"}</p>
      <p class="sub">CAREER STATS</p>${statLine(C.pos, t)}<p class="sub">AWARDS</p><p class="stat">${C.awards.map(esc).join(" · ") || "NONE"}</p>
      <p class="note">LEGACY SCORE ${legacy}${hof ? " · ENSHRINED IN CANTON-ON-CRT" : " · HALL OF FAME NEEDS 120"}</p>
      <div class="row"><button class="btn big" data-new>NEW CAREER</button><button class="btn" data-back>◀ MENU</button></div>`);
    if (hof) SFX.fanfare();
    on("[data-new]", () => { saveCar(null); careerCreate(); }); on("[data-back]", title);
  }

  // ---------------------------------------------------------------- boot
  function boot() {
    R.resize(); title();
    $("#mutebtn").onclick = () => { SFX.toggle(); $("#mutebtn").textContent = SFX.muted ? "🔇" : "🔊"; };
    $("#mutebtn").textContent = SFX.muted ? "🔇" : "🔊";
    document.addEventListener("pointerdown", () => SFX.init(), { once: true });
  }
  return { boot, title };
})();
