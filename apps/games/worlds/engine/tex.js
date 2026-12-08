// Canvas-drawn textures for Oneshot Worlds. Everything is painted here at load time: no image files.
import * as THREE from "three";

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h || w;
  draw(c.getContext("2d"), c.width, c.height);
  return c;
}

export function tex(c, { repeat = true, nearest = true, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

const hex = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
function shade(base, d) { return hex(base[0] + d, base[1] + d, base[2] + d); }

function speckle(g, w, h, base, amt, r, n = 0.5) {
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (r() > n) continue;
    g.fillStyle = shade(base, (r() - 0.5) * amt);
    g.fillRect(x, y, 2, 2);
  }
}

export const PAINT = {
  concrete(g, w, h) {
    const r = rng(11), base = [88, 92, 90];
    g.fillStyle = hex(...base); g.fillRect(0, 0, w, h);
    speckle(g, w, h, base, 26, r, 0.7);
    g.fillStyle = "rgba(0,0,0,.28)";
    g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(30,26,20,${0.08 + r() * 0.1})`; g.fillRect(r() * w, r() * h, 6 + r() * 20, 4 + r() * 10); }
  },
  stone(g, w, h) {
    const r = rng(7);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      const v = 70 + r() * 22, base = [v + 4, v + 2, v - 4];
      g.fillStyle = hex(...base); g.fillRect(x * w / 2, y * h / 2, w / 2, h / 2);
      for (let i = 0; i < 260; i++) { g.fillStyle = shade(base, (r() - 0.5) * 22); g.fillRect(x * w / 2 + r() * w / 2, y * h / 2 + r() * h / 2, 2, 2); }
    }
    g.fillStyle = "#26282a";
    g.fillRect(0, 0, w, 2); g.fillRect(0, h / 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w / 2, 0, 2, h);
  },
  metal(g, w, h) {
    const r = rng(3), base = [104, 86, 68];
    g.fillStyle = hex(...base); g.fillRect(0, 0, w, h);
    speckle(g, w, h, base, 18, r, 0.6);
    for (let i = 0; i < 9; i++) { const x = r() * w; g.fillStyle = `rgba(120,52,20,${0.15 + r() * 0.25})`; g.fillRect(x, r() * h * 0.5, 2 + r() * 3, 10 + r() * 30); }
    g.fillStyle = "rgba(20,14,10,.55)"; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
    g.fillStyle = "rgba(255,230,200,.12)"; g.fillRect(3, 3, w - 3, 1);
    g.fillStyle = "#3a2c20";
    for (const [x, y] of [[8, 8], [w - 10, 8], [8, h - 10], [w - 10, h - 10]]) g.fillRect(x, y, 3, 3);
  },
  dark(g, w, h) {
    const r = rng(5), base = [50, 56, 60];
    g.fillStyle = hex(...base); g.fillRect(0, 0, w, h);
    speckle(g, w, h, base, 12, r, 0.6);
    g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, 0, w, 2); g.fillRect(0, h / 2, w, 2); g.fillRect(0, 0, 2, h);
    g.fillStyle = "rgba(255,255,255,.06)"; g.fillRect(2, 2, w, 1); g.fillRect(2, h / 2 + 2, w, 1);
  },
  grate(g, w, h) {
    g.fillStyle = "#15191b"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#4b5459";
    for (let i = 0; i < w; i += 8) { g.fillRect(i, 0, 2, h); g.fillRect(0, i, w, 2); }
    g.fillStyle = "#6a757b"; for (let i = 0; i < w; i += 32) g.fillRect(i, 0, 3, h);
  },
  brick(g, w, h) {
    const r = rng(9);
    g.fillStyle = "#1a1210"; g.fillRect(0, 0, w, h);
    for (let row = 0; row < h / 16; row++) {
      const off = row % 2 ? 16 : 0;
      for (let x = -32; x < w; x += 32) {
        const v = 52 + r() * 26; g.fillStyle = hex(v + 18, v - 8, v - 16);
        g.fillRect(x + off + 1, row * 16 + 1, 30, 14);
        g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(x + off + 1, row * 16 + 11, 30, 4);
      }
    }
  },
  hazard(g, w, h) {
    g.fillStyle = "#e0b020"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1a1a1a";
    for (let i = -w; i < w * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 16 - h, h); g.lineTo(i - h, h); g.fill(); }
  },
  wood(g, w, h) {
    const r = rng(13);
    for (let y = 0; y < h; y += 16) {
      const v = 120 + r() * 30; g.fillStyle = hex(v, v * 0.72, v * 0.45); g.fillRect(0, y, w, 16);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, y, w, 2);
      for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(60,30,10,.25)"; g.fillRect(r() * w, y + 4 + r() * 8, 20 + r() * 30, 1); }
    }
  },
  tiles(g, w, h) {
    const r = rng(17);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const v = 130 + r() * 14; g.fillStyle = hex(v, v + 2, v - 4); g.fillRect(x * w / 4, y * h / 4, w / 4, h / 4);
    }
    g.fillStyle = "#3a3c3a"; for (let i = 0; i < 4; i++) { g.fillRect(i * w / 4, 0, 2, h); g.fillRect(0, i * h / 4, w, 2); }
    speckle(g, w, h, [130, 132, 126], 16, r, 0.85);
  },
  shell(g, w, h) {
    const r = rng(21), base = [58, 64, 66];
    g.fillStyle = hex(...base); g.fillRect(0, 0, w, h);
    speckle(g, w, h, base, 14, r, 0.5);
    g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(30,80,60,${0.1 + r() * 0.15})`; g.fillRect(r() * w, r() * h, 3, 20 + r() * 40); }
    g.fillStyle = "#2a2f30"; for (let x = 12; x < w; x += 24) g.fillRect(x, 6, 3, 3);
  },
};

// Lit-window facade. Returns {map, emissive}. Different seeds give different cities.
export function windows(seed = 1, lit = 0.42) {
  const r = rng(seed), W = 128;
  const facade = canvas(W, W, (g) => {
    g.fillStyle = "#1a1f23"; g.fillRect(0, 0, W, W);
    g.fillStyle = "#14181b"; for (let x = 0; x < W; x += 32) g.fillRect(x, 0, 4, W);
  });
  const glow = canvas(W, W, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, W); });
  const fg = facade.getContext("2d"), gg = glow.getContext("2d");
  for (let y = 6; y < W; y += 16) for (let x = 8; x < W; x += 16) {
    const on = r() < lit;
    fg.fillStyle = on ? "#2b2a22" : "#0b0e10"; fg.fillRect(x, y, 8, 9);
    if (on) {
      const warm = r() < 0.75;
      gg.fillStyle = warm ? `rgb(255,${190 + r() * 40 | 0},${110 + r() * 40 | 0})` : `rgb(${140 + r() * 40 | 0},220,255)`;
      gg.globalAlpha = 0.5 + r() * 0.5; gg.fillRect(x, y, 8, 9); gg.globalAlpha = 1;
    }
  }
  return { map: tex(facade), emissive: tex(glow) };
}

export function label(text, { w = 512, h = 128, bg = "#14181b", fg = "#e9efe9", font = "bold 72px 'Arial Narrow', Arial, sans-serif", border = null, align = "center" } = {}) {
  return tex(canvas(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); }
    g.fillStyle = fg; g.font = font; g.textAlign = align; g.textBaseline = "middle";
    g.fillText(text, align === "center" ? w / 2 : 24, h / 2 + 4);
  }), { repeat: false, nearest: false });
}

export function softDot(size = 64, inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
  return tex(canvas(size, size, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }), { repeat: false, nearest: false });
}
