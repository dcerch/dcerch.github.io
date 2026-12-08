// Original in-world art for Ichor Reactor One, painted on canvas: posters, route map, clock, alarm screens.
import { canvas, tex } from "../engine/tex.js";

const F = "'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
const t = (c) => tex(c, { repeat: false, nearest: false });

function logo(g, x, y, r, col = "#3cf0a8") {
  g.strokeStyle = col; g.lineWidth = r * 0.16;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(x, y, r * 0.55, Math.PI, 0); g.stroke();
  g.fillStyle = col; g.fillRect(x - r * 0.08, y - r * 0.55, r * 0.16, r * 1.1);
}

export const POSTERS = [
  () => t(canvas(256, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0f3a30"); gr.addColorStop(1, "#04120e");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    logo(g, w / 2, 130, 70);
    g.fillStyle = "#e9fff6"; g.textAlign = "center"; g.font = `bold 44px ${F}`; g.fillText("HALCYON", w / 2, 262);
    g.font = `18px ${F}`; g.fillStyle = "#9fe8cf"; g.fillText("POWER & LIGHT", w / 2, 288);
    g.font = `italic 20px ${F}`; g.fillStyle = "#ffffff"; g.fillText("Power for a brighter tomorrow.", w / 2, 340);
  })),
  () => t(canvas(256, 384, (g, w, h) => {
    g.fillStyle = "#e8e1cf"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1a2a26"; g.fillRect(0, 0, w, 80);
    g.fillStyle = "#e8e1cf"; g.font = `bold 40px ${F}`; g.textAlign = "center"; g.fillText("ICHOR", w / 2, 55);
    g.fillStyle = "#30c890"; g.beginPath(); g.moveTo(w / 2, 110); g.bezierCurveTo(w / 2 + 70, 210, w / 2 + 50, 280, w / 2, 280); g.bezierCurveTo(w / 2 - 50, 280, w / 2 - 70, 210, w / 2, 110); g.fill();
    g.fillStyle = "#ffffff55"; g.fillRect(w / 2 - 20, 200, 12, 40);
    g.fillStyle = "#1a2a26"; g.font = `bold 24px ${F}`; g.fillText("The light that lifts us.", w / 2, 330);
    g.font = `14px ${F}`; g.fillText("A HALCYON PUBLIC MESSAGE", w / 2, 360);
  })),
  () => t(canvas(256, 384, (g, w, h) => {
    g.fillStyle = "#5a1414"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1a0606"; g.beginPath(); g.moveTo(60, 340); g.lineTo(196, 60); g.lineTo(212, 70); g.lineTo(90, 350); g.fill();
    g.fillStyle = "#f2e6d0"; g.font = `bold 34px ${F}`; g.textAlign = "center"; g.fillText("JOIN THE", w / 2, 50);
    g.font = `bold 52px ${F}`; g.fillText("VANGUARD", w / 2, 100);
    g.font = `italic 22px ${F}`; g.fillText("Be the edge.", w / 2, 370);
  })),
  () => t(canvas(256, 384, (g, w, h) => {
    g.fillStyle = "#f0c030"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#151515"; g.font = `bold 46px ${F}`; g.textAlign = "center"; g.fillText("RINGLINE", w / 2, 70);
    g.font = `bold 30px ${F}`; g.fillText("WARD 1 ⇄ WARD 5", w / 2, 170);
    g.font = `22px ${F}`; g.fillText("every 6 minutes", w / 2, 210);
    g.fillRect(30, 250, w - 60, 6);
    g.font = `16px ${F}`; g.fillText("Please stand behind the yellow line.", w / 2, 300);
  })),
];

export function routeMap() {
  return t(canvas(512, 320, (g, w, h) => {
    g.fillStyle = "#101614"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#e9efe9"; g.font = `bold 26px ${F}`; g.fillText("RINGLINE · CORVANE", 20, 36);
    const cx = w / 2, cy = h / 2 + 20, r = 105;
    g.strokeStyle = "#f0c030"; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#3cf0a8"; g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#101614"; g.font = `bold 12px ${F}`; g.textAlign = "center"; g.fillText("HALCYON", cx, cy + 4);
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      g.fillStyle = i === 0 ? "#ff4040" : "#e9efe9"; g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#e9efe9"; g.font = `bold 15px ${F}`;
      g.fillText(`WARD ${i + 1}`, x + Math.cos(a) * 36, y + Math.sin(a) * 26 + 5);
    }
    g.fillStyle = "#ff4040"; g.font = `bold 14px ${F}`; g.textAlign = "left"; g.fillText("● YOU ARE HERE: NORTHGATE", 20, h - 14);
  }));
}

export function departures() {
  return t(canvas(512, 128, (g, w, h) => {
    g.fillStyle = "#080a0a"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffb43c"; g.font = `bold 22px monospace`;
    g.fillText("DEPARTURES       PLAT  TIME", 16, 30);
    g.fillText("WARD 5 · SLUMS    04   23:12", 16, 64);
    g.fillText("WARD 7 · SLUMS    02   23:20", 16, 94);
    g.fillStyle = "#ff4a3a"; g.fillText("WARD 1 · CANCELLED", 16, 122);
  }));
}

export function alarmScreens() {
  const mk = (text, fg, bg) => t(canvas(512, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = fg; g.font = `bold 96px ${F}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4);
    g.fillStyle = "rgba(0,0,0,.25)"; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2);
  }));
  return [mk("INTRUDER", "#ff3a3a", "#1a0303"), mk("WARNING", "#ffc23a", "#1a1003")];
}

// A clock face that redraws itself with the real local time.
export function clockFace() {
  const c = canvas(256, 256, () => {});
  const g = c.getContext("2d"), T = tex(c, { repeat: false, nearest: false });
  const draw = () => {
    const now = new Date(), w = 256, cx = 128;
    g.fillStyle = "#d8d2bf"; g.fillRect(0, 0, w, w);
    g.fillStyle = "#efe9d6"; g.beginPath(); g.arc(cx, cx, 116, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#2a2a2a"; g.lineWidth = 8; g.stroke();
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.fillStyle = "#222"; g.save(); g.translate(cx, cx); g.rotate(a); g.fillRect(-4, -108, 8, i % 3 ? 14 : 24); g.restore(); }
    const hand = (a, len, wid, col) => { g.save(); g.translate(cx, cx); g.rotate(a); g.fillStyle = col; g.fillRect(-wid / 2, -len, wid, len + 12); g.restore(); };
    const h = now.getHours() % 12, m = now.getMinutes(), s = now.getSeconds();
    hand(((h + m / 60) * Math.PI) / 6, 62, 10, "#1a1a1a");
    hand(((m + s / 60) * Math.PI) / 30, 92, 6, "#1a1a1a");
    hand((s * Math.PI) / 30, 98, 2, "#b02020");
    g.fillStyle = "#1a1a1a"; g.beginPath(); g.arc(cx, cx, 8, 0, Math.PI * 2); g.fill();
    T.needsUpdate = true;
  };
  draw();
  return { tex: T, draw };
}
