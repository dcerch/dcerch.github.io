/* Gate Runner: hand-authored level data. Distances are in world units along the lane (squad runs ~13 u/s).
   Row helpers:
     G(d, left, right)  gate pair, tokens "+10" "-5" "x2" "/2" (+/- gates count up when shot)
     W(d, token)        one full-width gate you cannot dodge
     B(d, x, n)         barrel at lane x holding n soldiers (shoot it to 0 to free them)
     C(d, x, n)         weapon crate at lane x, n hits to open (rifle → minigun → flamer → rockets)
     Z(d, n, hp, v)     zombie horde of n, hp each, running at v toward the squad
     K(d, n, hp, v)     attack-dog pack (each dog that reaches you takes 2 soldiers)
   Level: { name, theme 0 lab | 1 highway | 2 bridge, start, weapon, len (arena starts), boss, par, rows } */
const G = (d, a, b) => ({ d, t: "g", a, b });
const W = (d, v) => ({ d, t: "w", v });
const B = (d, x, n) => ({ d, t: "b", x, n });
const C = (d, x, n) => ({ d, t: "c", x, n });
const Z = (d, n, hp = 1, v = 2.5) => ({ d, t: "z", n, hp, v });
const K = (d, n, hp = 3, v = 9) => ({ d, t: "k", n, hp, v });
const boss = (kind, name, hp, v = 2.6, eat = 8) => ({ kind, name, hp, v, eat });

export const WEAPONS = [
  { name: "RIFLE", icon: "🔫", dps: 1, rate: 1, hit: 1, range: 34, speed: 70, color: 0xffe066, size: 1 },
  { name: "MINIGUN", icon: "💥", dps: 1.7, rate: 1.8, hit: 1, range: 32, speed: 80, color: 0xfff3a0, size: 0.9 },
  { name: "FLAMER", icon: "🔥", dps: 2.6, rate: 1.8, hit: 2, range: 18, speed: 28, color: 0xff7a1a, size: 1.3 },
  { name: "ROCKETS", icon: "🚀", dps: 3.6, rate: 0.7, hit: 4, range: 40, speed: 42, color: 0xff3b3b, size: 2.2 }
];

export const LEVELS = [
  // ---------------------------------------------------------------- chapter 1: the lab
  { name: "Basic Training", theme: 0, start: 5, weapon: 0, len: 430, boss: boss("mutant", "LAB MUTANT", 900, 2.4, 60), par: 350, rows: [
    G(45, "+6", "-2"), B(85, -2.5, 6), G(125, "x2", "+2"), Z(170, 6, 1, 2), G(215, "+10", "/2"), B(255, 2.5, 10),
    G(300, "x3", "-5"), Z(350, 20, 1, 2.5), G(390, "+15", "-8")] },
  { name: "Double Up", theme: 0, start: 10, weapon: 0, len: 470, boss: boss("mutant", "LAB MUTANT", 1100, 2.5, 55), par: 340, rows: [
    G(45, "x2", "+4"), G(90, "+12", "x2"), B(130, 2.5, 12), Z(170, 15, 1, 2.5), G(215, "x3", "+20"), G(260, "-10", "/2"),
    Z(305, 30, 1, 3), B(345, -2.5, 20), G(390, "x2", "+30"), Z(435, 40, 1, 3)] },
  { name: "Barrel Run", theme: 0, start: 6, weapon: 0, len: 480, boss: boss("mutant", "LAB MUTANT", 1300, 2.5, 65), par: 340, rows: [
    B(45, -2.5, 8), B(80, 2.5, 10), G(120, "+10", "x2"), B(160, 0, 15), Z(200, 20, 1, 2.5), G(240, "-6", "x2"),
    B(280, -3, 20), B(310, 3, 20), G(350, "x3", "+25"), Z(400, 50, 1, 3), G(440, "+20", "-15")] },
  { name: "First Horde", theme: 0, start: 12, weapon: 0, len: 500, boss: boss("mutant", "LAB MUTANT", 1900, 2.6, 100), par: 460, rows: [
    G(45, "+15", "-5"), Z(90, 20, 1, 2.5), G(130, "x2", "/2"), Z(175, 30, 1, 3), B(215, 2.5, 15), G(255, "x2", "+20"),
    Z(300, 50, 1, 3), G(345, "+30", "-20"), Z(390, 80, 1, 3.5), G(440, "x2", "+40")] },
  { name: "Heavy Metal", theme: 0, start: 10, weapon: 0, len: 520, boss: boss("mutant", "LAB MUTANT", 2300, 2.6, 100), par: 510, rows: [
    G(45, "+10", "x2"), C(90, -2.5, 15), G(130, "x2", "-10"), Z(175, 40, 1, 3), B(215, 2.5, 20), G(255, "+30", "x2"),
    Z(300, 60, 1.2, 3), G(345, "/2", "x3"), Z(395, 90, 1.2, 3.5), G(440, "+50", "-30"), Z(480, 60, 1.2, 3.5)] },
  { name: "Division Lesson", theme: 0, start: 20, weapon: 0, len: 520, boss: boss("mutant", "LAB MUTANT", 2900, 2.7, 130), par: 650, rows: [
    G(45, "/2", "-5"), G(90, "x2", "/3"), Z(135, 30, 1, 3), G(175, "-20", "+10"), C(215, 2.5, 20), G(255, "/2", "x3"),
    Z(300, 80, 1.2, 3), G(345, "x2", "-40"), B(385, -2.5, 25), Z(425, 100, 1.2, 3.5), G(470, "+40", "/2")] },
  { name: "Dog Days", theme: 0, start: 15, weapon: 1, len: 540, boss: boss("mutant", "LAB MUTANT", 5500, 2.7, 250), par: 1270, rows: [
    G(45, "+15", "x2"), K(90, 6, 3, 9), G(135, "x2", "+20"), B(175, -2.5, 20), K(215, 10, 3, 10), G(255, "+30", "/2"),
    Z(300, 80, 1.2, 3), G(345, "x3", "-25"), K(390, 16, 3, 10), G(430, "-30", "x2"), Z(480, 120, 1.3, 3.5)] },
  { name: "Lab Breakout", theme: 0, start: 20, weapon: 1, len: 580, boss: boss("mutant", "ALPHA MUTANT", 6500, 2.8, 190), par: 830, rows: [
    G(45, "x2", "+10"), Z(90, 40, 1, 3), C(130, 0, 30), G(170, "+40", "x2"), K(215, 12, 3, 10), B(255, -2.5, 25),
    B(285, 2.5, 25), G(325, "x3", "/2"), Z(370, 150, 1.3, 3.5), G(415, "-50", "+30"), K(455, 20, 3, 10), G(500, "x2", "+60"),
    Z(540, 120, 1.4, 3.5)] },
  // ---------------------------------------------------------------- chapter 2: city highway
  { name: "Highway Hold-up", theme: 1, start: 15, weapon: 1, len: 560, boss: boss("tank", "ARMORED TANK", 7500, 2.6, 220), par: 1090, rows: [
    G(45, "+20", "x2"), B(85, 2.5, 20), Z(125, 40, 1.2, 3), G(165, "x2", "-10"), C(205, -2.5, 30), G(245, "+40", "x2"),
    Z(290, 120, 1.3, 3.5), G(335, "/2", "+30"), K(375, 14, 3, 10), G(420, "x3", "-40"), Z(470, 150, 1.4, 3.5), G(515, "+50", "/3")] },
  { name: "Rush Hour", theme: 1, start: 30, weapon: 1, len: 580, boss: boss("tank", "ARMORED TANK", 7800, 2.8, 190), par: 940, rows: [
    G(45, "x2", "+15"), Z(85, 50, 1.2, 3.5), Z(115, 40, 1.2, 4), G(155, "+30", "-10"), B(195, -2.5, 30), G(235, "x2", "x3"),
    Z(280, 150, 1.4, 3.5), K(320, 14, 3, 11), G(360, "-30", "+40"), Z(405, 200, 1.4, 4), G(455, "x2", "/2"), Z(505, 120, 1.5, 4)] },
  { name: "Pile-up", theme: 1, start: 10, weapon: 1, len: 600, boss: boss("tank", "ARMORED TANK", 9000, 2.8, 230), par: 1180, rows: [
    W(45, "-5"), B(80, -3, 20), B(80, 3, 20), G(125, "x2", "+25"), Z(170, 60, 1.2, 3), W(210, "-20"), G(250, "x3", "+40"),
    Z(295, 160, 1.4, 3.5), B(340, 0, 40), G(380, "+60", "x2"), K(420, 20, 3, 10), W(460, "-40"), Z(500, 180, 1.5, 4),
    G(545, "x2", "+80")] },
  { name: "Fire Sale", theme: 1, start: 25, weapon: 1, len: 600, boss: boss("tank", "ARMORED TANK", 11500, 2.8, 330), par: 1650, rows: [
    G(45, "+25", "x2"), C(90, 2.5, 40), Z(130, 80, 1.3, 3), G(170, "x2", "-20"), B(210, -2.5, 30), G(250, "/2", "+50"),
    Z(295, 200, 1.5, 3.5), G(340, "x3", "/3"), K(380, 24, 4, 11), G(420, "+80", "x2"), Z(465, 250, 1.6, 4), G(515, "-60", "+40"),
    Z(555, 150, 1.6, 4)] },
  { name: "Off-Ramp", theme: 1, start: 60, weapon: 2, len: 620, boss: boss("tank", "ARMORED TANK", 12000, 3, 290), par: 1330, rows: [
    G(45, "x2", "+30"), Z(90, 80, 1.3, 3.5), G(130, "-20", "+20"), K(170, 20, 4, 11), B(210, 2.5, 40), G(250, "x3", "/2"),
    Z(295, 250, 1.6, 4), G(340, "+50", "-50"), Z(380, 150, 1.6, 4), G(425, "x2", "+100"), K(465, 30, 4, 11), Z(510, 250, 1.7, 4),
    G(560, "/2", "+60")] },
  { name: "Convoy", theme: 1, start: 25, weapon: 2, len: 640, boss: boss("tank", "ARMORED TANK", 15500, 3, 370), par: 1820, rows: [
    G(45, "+30", "x2"), B(85, -3, 30), B(85, 3, 30), G(130, "x2", "+40"), Z(175, 150, 1.5, 3.5), W(215, "-30"), G(255, "x3", "+80"),
    Z(300, 300, 1.7, 4), K(345, 30, 4, 12), G(385, "/2", "+100"), Z(430, 250, 1.8, 4), G(475, "x2", "-80"), Z(520, 300, 1.8, 4),
    G(570, "+100", "/2")] },
  { name: "Red Light", theme: 1, start: 40, weapon: 2, len: 640, boss: boss("tank", "ARMORED TANK", 20000, 3.2, 480), par: 2220, rows: [
    G(45, "/2", "+10"), G(85, "x2", "/2"), Z(130, 120, 1.5, 4), G(170, "-40", "+30"), C(210, 0, 60), G(250, "/3", "x2"),
    Z(295, 300, 1.8, 4), K(340, 30, 4, 12), G(380, "x2", "-100"), Z(425, 300, 1.9, 4.5), G(470, "+100", "/2"), Z(515, 250, 2, 4.5),
    G(565, "x2", "+150")] },
  { name: "Tank Buster", theme: 1, start: 70, weapon: 2, len: 680, boss: boss("tank", "SIEGE TANK", 25000, 3.2, 680), par: 3100, rows: [
    G(45, "x2", "+30"), Z(90, 100, 1.5, 4), C(130, -2.5, 60), G(170, "+60", "x2"), K(210, 30, 4, 12), G(250, "x3", "/2"),
    Z(295, 350, 2, 4), B(340, 2.5, 60), G(380, "-80", "+60"), Z(425, 350, 2, 4.5), G(470, "x2", "+150"), K(510, 40, 5, 12),
    Z(555, 350, 2.2, 4.5), G(605, "/2", "x2")] },
  // ---------------------------------------------------------------- chapter 3: bridge at sunset
  { name: "Golden Hour", theme: 2, start: 30, weapon: 2, len: 640, boss: boss("brute", "BRIDGE BRUTE", 12500, 3, 300), par: 1400, rows: [
    G(45, "+30", "x2"), B(85, -2.5, 40), G(125, "x2", "-20"), Z(170, 150, 1.6, 4), G(210, "x3", "+80"), K(250, 30, 4, 12),
    Z(295, 300, 1.9, 4), G(340, "+100", "/2"), B(380, 2.5, 60), Z(425, 350, 2, 4.5), G(470, "x2", "-150"), Z(520, 300, 2.1, 4.5),
    G(570, "+120", "/3")] },
  { name: "Suspension", theme: 2, start: 40, weapon: 2, len: 660, boss: boss("brute", "BRIDGE BRUTE", 13500, 3.2, 330), par: 1570, rows: [
    G(45, "x2", "/2"), Z(90, 120, 1.6, 4), G(130, "+50", "-50"), K(170, 30, 5, 12), G(210, "/2", "x3"), Z(255, 350, 2, 4),
    C(300, 2.5, 70), G(340, "+100", "x2"), Z(385, 400, 2.2, 4.5), G(430, "-100", "/2"), K(470, 40, 5, 12), Z(515, 350, 2.2, 4.5),
    G(565, "x2", "+150")] },
  { name: "Rivets", theme: 2, start: 40, weapon: 2, len: 680, boss: boss("brute", "BRIDGE BRUTE", 15000, 3.2, 390), par: 1860, rows: [
    W(45, "-10"), B(85, -3, 40), B(85, 3, 40), G(130, "x3", "+40"), Z(175, 200, 1.8, 4), W(215, "-50"), G(255, "x2", "+100"),
    Z(300, 250, 2, 4.5), B(345, 0, 80), K(385, 40, 5, 12), G(425, "x2", "/2"), Z(470, 300, 2.2, 4.5), W(515, "-100"),
    Z(555, 250, 2.2, 5), G(600, "+200", "x2")] },
  { name: "Toll Booth", theme: 2, start: 35, weapon: 3, len: 680, boss: boss("brute", "BRIDGE BRUTE", 24000, 3.4, 600), par: 3220, rows: [
    G(45, "+50", "/2"), G(85, "x2", "-30"), Z(130, 120, 2, 4), G(170, "/3", "+60"), K(210, 40, 5, 12), G(250, "x3", "x2"),
    Z(295, 300, 2.4, 4.5), G(340, "-150", "+50"), Z(385, 300, 2.5, 5), G(430, "x2", "/2"), K(470, 50, 6, 13), Z(515, 350, 2.6, 5),
    G(565, "+200", "-100")] },
  { name: "Riptide", theme: 2, start: 40, weapon: 3, len: 700, boss: boss("brute", "BRIDGE BRUTE", 24500, 3.4, 280), par: 1370, rows: [
    G(45, "x2", "+30"), Z(90, 60, 2, 4), Z(125, 90, 2, 4.5), G(160, "+80", "x2"), K(200, 40, 6, 13), G(240, "x2", "-80"),
    Z(285, 450, 2.5, 5), Z(320, 300, 2.5, 5), G(365, "+150", "/2"), K(405, 50, 6, 13), G(445, "x2", "+100"), Z(490, 500, 2.8, 5),
    Z(530, 400, 2.8, 5.5), G(580, "-100", "+120")] },
  { name: "Rocket Science", theme: 2, start: 90, weapon: 2, len: 700, boss: boss("brute", "MEGA BRUTE", 32000, 3.4, 840), par: 4260, rows: [
    G(45, "+40", "x2"), C(90, -2.5, 80), G(130, "x3", "/2"), Z(175, 250, 2.2, 4.5), G(215, "+100", "-50"), K(255, 40, 6, 13),
    Z(300, 450, 2.6, 5), G(345, "x3", "+150"), Z(390, 500, 2.8, 5), B(435, 2.5, 100), G(475, "/2", "x2"), Z(520, 550, 3, 5),
    G(570, "+200", "-150")] },
  { name: "Last Stand", theme: 2, start: 60, weapon: 3, len: 720, boss: boss("brute", "MEGA BRUTE", 38000, 3.6, 560), par: 2770, rows: [
    G(45, "x2", "-20"), Z(90, 250, 2.5, 4.5), G(130, "/2", "+80"), K(170, 50, 6, 13), G(210, "x3", "/3"), Z(255, 500, 2.8, 5),
    Z(290, 300, 2.8, 5.5), G(335, "+150", "x2"), K(375, 60, 7, 14), W(415, "-120"), G(455, "x2", "+200"), Z(500, 600, 3, 5),
    Z(540, 500, 3.2, 5.5), G(590, "-200", "+150"), Z(635, 400, 3.2, 5.5)] },
  { name: "1000 vs the Titan", theme: 2, start: 50, weapon: 1, len: 760, boss: boss("titan", "THE TITAN", 42000, 2.2, 690), par: 3290, rows: [
    G(45, "x2", "+40"), C(90, 2.5, 40), G(130, "+100", "x2"), Z(175, 200, 2, 4.5), G(215, "x2", "/2"), C(255, -2.5, 120),
    Z(300, 500, 2.8, 5), G(340, "+200", "x2"), K(380, 60, 7, 14), G(420, "/2", "x2"), Z(465, 600, 3, 5), B(505, -3, 150),
    B(505, 3, 150), G(550, "x2", "+300"), Z(595, 700, 3.4, 5.5), G(640, "+250", "/2"), Z(685, 400, 3.5, 6)] }
];

/* the fake ad: a short lane played twice by an autopilot (bad picks first, then good ones) */
export const DEMO = { name: "Ad", theme: 0, start: 12, weapon: 0, len: 96, speed: 20, boss: boss("mutant", "LAB MUTANT", 700, 4, 30), par: 100, rows: [
  G(22, "+10", "/3"), G(44, "x5", "/2"), Z(64, 25, 1, 4), G(80, "x3", "/2")] };
