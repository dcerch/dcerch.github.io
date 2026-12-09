// Original 32×32 icons drawn as SVG in a chunky Win95-ish style (no Microsoft artwork).
const svg = (body, vb = 32) =>
  `<svg viewBox="0 0 ${vb} ${vb}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  computer: svg(`
    <rect x="4" y="3" width="24" height="18" fill="#c0c0c0" stroke="#000"/>
    <rect x="7" y="6" width="18" height="12" fill="#008080" stroke="#404040"/>
    <rect x="8" y="7" width="8" height="2" fill="#5fd" opacity=".5"/>
    <rect x="12" y="21" width="8" height="3" fill="#808080" stroke="#000"/>
    <rect x="3" y="24" width="26" height="5" fill="#c0c0c0" stroke="#000"/>
    <rect x="22" y="26" width="4" height="1" fill="#0a0"/>`),
  navigator: svg(`
    <path d="M3 15 L16 4 L29 15 Z" fill="#a33" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="6" y="15" width="20" height="13" fill="#f2e2b8" stroke="#000"/>
    <rect x="9" y="18" width="5" height="5" fill="#8fd0ff" stroke="#000"/>
    <rect x="18" y="19" width="5" height="9" fill="#7a2a14" stroke="#000"/>
    <circle cx="25" cy="7" r="5" fill="#fff" stroke="#c9a54a" stroke-width="1.5" shape-rendering="geometricPrecision"/>
    <path d="M25 3 L26.2 7 L25 11 L23.8 7 Z" fill="#b5121b" shape-rendering="geometricPrecision"/>`),
  navigator39: svg(`
    <path d="M3 15 L16 4 L29 15 Z" fill="#2d5a8a" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="6" y="15" width="20" height="13" fill="#e6dcc8" stroke="#000"/>
    <rect x="9" y="18" width="5" height="5" fill="#ffe680" stroke="#000"/>
    <rect x="18" y="19" width="5" height="9" fill="#3a5a2a" stroke="#000"/>
    <rect x="18" y="1" width="13" height="10" fill="#000080" stroke="#000"/>
    <text x="24.5" y="9" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="7.5" fill="#ff0" shape-rendering="geometricPrecision">3.9</text>`),
  textfile: svg(`
    <path d="M7 2 H21 L26 7 V30 H7 Z" fill="#fff" stroke="#000"/>
    <path d="M21 2 V7 H26" fill="#c0c0c0" stroke="#000"/>
    <rect x="10" y="10" width="13" height="1" fill="#000080"/><rect x="10" y="13" width="11" height="1" fill="#000080"/>
    <rect x="10" y="16" width="13" height="1" fill="#000080"/><rect x="10" y="19" width="9" height="1" fill="#000080"/>
    <rect x="10" y="22" width="12" height="1" fill="#000080"/>`),
  linkedin: svg(`
    <path d="M12 9 V6 H20 V9" fill="none" stroke="#000" stroke-width="2" shape-rendering="geometricPrecision"/>
    <rect x="3" y="9" width="26" height="18" rx="2" fill="#8a5a36" stroke="#000"/>
    <rect x="3" y="14" width="26" height="1" fill="#4a2c18"/>
    <rect x="8" y="13" width="3" height="3" fill="#d8b030" stroke="#000"/><rect x="21" y="13" width="3" height="3" fill="#d8b030" stroke="#000"/>
    <rect x="12" y="17" width="8" height="8" rx="1" fill="#0a66c2" stroke="#000"/>
    <text x="16" y="23.5" font-family="Arial" font-weight="bold" font-size="6.5" fill="#fff" text-anchor="middle">in</text>`),
  juice: svg(`
    <path d="M9 8 H23 L21 29 H11 Z" fill="#e8f6ff" stroke="#000"/>
    <path d="M10 14 H22 L21 28 H11 Z" fill="#ff9a1a"/>
    <path d="M10 14 H22 L21.6 18 H10.4 Z" fill="#ffc04a"/>
    <path d="M17 3 L15 20" stroke="#e23b5a" stroke-width="2" shape-rendering="geometricPrecision"/>
    <circle cx="23" cy="9" r="4.5" fill="#7ac943" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M23 5 V13 M19 9 H27" stroke="#d8f0a0" stroke-width="1"/>`),
  solitaire: svg(`
    <rect x="4" y="5" width="15" height="21" fill="#fff" stroke="#000" transform="rotate(-10 11 15)"/>
    <rect x="12" y="6" width="15" height="21" fill="#fff" stroke="#000"/>
    <text x="14" y="13" font-family="Arial" font-weight="bold" font-size="7" fill="#c00">A</text>
    <path d="M19.5 15 C17 12 14.5 15 19.5 21 C24.5 15 22 12 19.5 15 Z" fill="#c00" shape-rendering="geometricPrecision"/>
    <rect x="5" y="9" width="5" height="9" fill="#3a5fbf" transform="rotate(-10 11 15)"/>`),
  minesweeper: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#c0c0c0"/>
    <path d="M2 2h28v2H4v26H2z" fill="#fff"/><path d="M30 30H2v-2h26V2h2z" fill="#808080"/>
    <g stroke="#000" stroke-width="2"><line x1="16" y1="6" x2="16" y2="26"/><line x1="6" y1="16" x2="26" y2="16"/><line x1="9" y1="9" x2="23" y2="23"/><line x1="23" y1="9" x2="9" y2="23"/></g>
    <circle cx="16" cy="16" r="7" fill="#000" shape-rendering="geometricPrecision"/>
    <rect x="12" y="12" width="3" height="3" fill="#fff"/>`),
  pinball: svg(`
    <rect x="3" y="3" width="26" height="26" fill="#120a3a" stroke="#000"/>
    <circle cx="23" cy="9" r="4" fill="#3a7bd5" shape-rendering="geometricPrecision"/><path d="M18 10 Q23 7 29 9" stroke="#e8c" fill="none"/>
    <path d="M10 24 L15 27" stroke="#ff8a00" stroke-width="3" stroke-linecap="round" shape-rendering="geometricPrecision"/>
    <path d="M22 24 L17 27" stroke="#ff8a00" stroke-width="3" stroke-linecap="round" shape-rendering="geometricPrecision"/>
    <circle cx="13" cy="15" r="3.5" fill="#ddd" stroke="#555" shape-rendering="geometricPrecision"/><rect x="11.5" y="13" width="1.5" height="1.5" fill="#fff"/>
    <rect x="6" y="6" width="2" height="2" fill="#ff0"/><rect x="9" y="5" width="2" height="2" fill="#0ff"/>`),
  paint: svg(`
    <path d="M4 20 C2 10 12 3 20 5 C30 8 30 18 24 20 C20 21 22 26 17 28 C10 30 5 26 4 20 Z" fill="#e8d3a0" stroke="#000" shape-rendering="geometricPrecision"/>
    <circle cx="10" cy="15" r="2.5" fill="#d22" shape-rendering="geometricPrecision"/><circle cx="14" cy="9" r="2.5" fill="#2a5fd2" shape-rendering="geometricPrecision"/>
    <circle cx="21" cy="9" r="2.5" fill="#1a1" shape-rendering="geometricPrecision"/><circle cx="24" cy="15" r="2.5" fill="#fc0" shape-rendering="geometricPrecision"/>
    <circle cx="11" cy="22" r="2.5" fill="#fff" stroke="#888" shape-rendering="geometricPrecision"/>
    <path d="M17 23 L29 3" stroke="#7a4a1a" stroke-width="2.5" shape-rendering="geometricPrecision"/><path d="M16 26 L18 22 L20 23 Z" fill="#000"/>`),
  doom: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#2a0a00" stroke="#000"/>
    <path d="M7 10 L4 3 L11 8 Z M25 10 L28 3 L21 8 Z" fill="#d8c8a8" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M8 9 Q16 4 24 9 L24 19 Q16 27 8 19 Z" fill="#b5651d" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="10" y="12" width="4" height="3" fill="#f00"/><rect x="18" y="12" width="4" height="3" fill="#f00"/>
    <path d="M11 20 L13 18 L15 20 L17 18 L19 20 L21 18" stroke="#fff" fill="none" shape-rendering="geometricPrecision"/>
    <rect x="2" y="26" width="28" height="4" fill="#600"/>`),
  notepad: svg(`
    <rect x="6" y="4" width="20" height="25" fill="#fff" stroke="#000"/>
    <rect x="6" y="4" width="20" height="4" fill="#00a"/>
    <g fill="#666"><rect x="9" y="11" width="14" height="1"/><rect x="9" y="14" width="12" height="1"/><rect x="9" y="17" width="14" height="1"/><rect x="9" y="20" width="10" height="1"/><rect x="9" y="23" width="13" height="1"/></g>
    <g fill="#888"><rect x="9" y="2" width="2" height="4"/><rect x="15" y="2" width="2" height="4"/><rect x="21" y="2" width="2" height="4"/></g>`),
  folder: svg(`
    <path d="M2 8 L11 8 L13 10 L29 10 L29 27 L2 27 Z" fill="#ffd94a" stroke="#000"/>
    <path d="M2 12 L29 12" stroke="#c9a400"/><rect x="3" y="13" width="25" height="1" fill="#fff6c0"/>`),
  apps: svg(`
    <path d="M2 8 L11 8 L13 10 L29 10 L29 27 L2 27 Z" fill="#ffd94a" stroke="#000"/>
    <rect x="9" y="14" width="14" height="10" fill="#c0c0c0" stroke="#000"/><rect x="9" y="14" width="14" height="2" fill="#000080"/>`),
  toolbox: svg(`
    <rect x="3" y="12" width="26" height="15" fill="#c8241c" stroke="#000"/>
    <rect x="3" y="12" width="26" height="4" fill="#e04030" stroke="#000"/>
    <path d="M11 12 L11 7 L21 7 L21 12" fill="none" stroke="#000" stroke-width="2"/>
    <rect x="14" y="15" width="4" height="3" fill="#c0c0c0" stroke="#000"/>
    <path d="M24 9 L28 4" stroke="#888" stroke-width="2" shape-rendering="geometricPrecision"/>`),
  recycle: svg(`
    <path d="M7 9 L25 9 L23 29 L9 29 Z" fill="#d8e8e8" stroke="#000"/>
    <rect x="5" y="6" width="22" height="3" fill="#b0c8c8" stroke="#000"/>
    <g stroke="#7a9a9a"><line x1="12" y1="12" x2="12" y2="26"/><line x1="16" y1="12" x2="16" y2="26"/><line x1="20" y1="12" x2="20" y2="26"/></g>
    <path d="M13 3 L19 3 L19 6 L13 6 Z" fill="#fff" stroke="#000"/>`),
  terminal: svg(`
    <rect x="2" y="4" width="28" height="23" fill="#c0c0c0" stroke="#000"/>
    <rect x="2" y="4" width="28" height="4" fill="#000080"/>
    <rect x="4" y="10" width="24" height="15" fill="#000"/>
    <text x="5" y="17" font-family="Courier New, monospace" font-weight="bold" font-size="6" fill="#3dff7a">C:\\&gt;_</text>`),
  readme: svg(`
    <path d="M7 3 L21 3 L26 8 L26 29 L7 29 Z" fill="#fff" stroke="#000"/><path d="M21 3 L21 8 L26 8" fill="#ddd" stroke="#000"/>
    <g fill="#000080"><rect x="10" y="11" width="12" height="1"/><rect x="10" y="14" width="13" height="1"/><rect x="10" y="17" width="10" height="1"/><rect x="10" y="20" width="13" height="1"/><rect x="10" y="23" width="8" height="1"/></g>`),
  help: svg(`
    <rect x="6" y="3" width="20" height="26" fill="#2a5fd2" stroke="#000"/><rect x="8" y="3" width="2" height="26" fill="#1a3f9a"/>
    <text x="17" y="22" font-family="Georgia, serif" font-weight="bold" font-size="17" fill="#ff0" text-anchor="middle">?</text>`),
  run: svg(`
    <rect x="3" y="8" width="26" height="18" fill="#c0c0c0" stroke="#000"/><rect x="3" y="8" width="26" height="4" fill="#000080"/>
    <rect x="6" y="16" width="20" height="5" fill="#fff" stroke="#808080"/><rect x="8" y="17" width="1" height="3" fill="#000"/>`),
  shutdown: svg(`
    <rect x="5" y="4" width="22" height="16" fill="#c0c0c0" stroke="#000"/><rect x="8" y="7" width="16" height="10" fill="#000"/>
    <rect x="3" y="22" width="26" height="6" fill="#c0c0c0" stroke="#000"/>
    <circle cx="16" cy="12" r="3" fill="none" stroke="#ff4040" stroke-width="1.5" shape-rendering="geometricPrecision"/><rect x="15.3" y="7.5" width="1.4" height="4" fill="#ff4040"/>`),
  settings: svg(`
    <rect x="4" y="6" width="24" height="20" fill="#c0c0c0" stroke="#000"/>
    <rect x="8" y="10" width="2" height="12" fill="#404040"/><rect x="6" y="12" width="6" height="3" fill="#ff8040" stroke="#000"/>
    <rect x="15" y="10" width="2" height="12" fill="#404040"/><rect x="13" y="16" width="6" height="3" fill="#40c040" stroke="#000"/>
    <rect x="22" y="10" width="2" height="12" fill="#404040"/><rect x="20" y="11" width="6" height="3" fill="#4080ff" stroke="#000"/>`),
  find: svg(`
    <circle cx="13" cy="13" r="8" fill="#bfe3ff" stroke="#000" stroke-width="2" shape-rendering="geometricPrecision"/>
    <path d="M19 19 L28 28" stroke="#7a4a1a" stroke-width="4" shape-rendering="geometricPrecision"/>`),
  documents: svg(`
    <path d="M2 8 L11 8 L13 10 L29 10 L29 27 L2 27 Z" fill="#ffd94a" stroke="#000"/>
    <rect x="10" y="12" width="12" height="13" fill="#fff" stroke="#000"/>`),
  floppy: svg(`
    <rect x="4" y="4" width="24" height="24" fill="#303040" stroke="#000"/>
    <rect x="9" y="4" width="14" height="9" fill="#c0c0c0" stroke="#000"/><rect x="18" y="5" width="3" height="7" fill="#303040"/>
    <rect x="8" y="17" width="16" height="10" fill="#fff" stroke="#000"/>`),
  globe: svg(`
    <circle cx="16" cy="16" r="12" fill="#2a7fd4" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M9 10 C13 8 15 12 12 15 C10 17 13 20 10 23 C7 20 6 14 9 10 Z M18 6 C22 8 25 12 22 14 C19 15 21 19 25 20 C24 24 20 27 17 27 C19 22 15 20 16 16 C17 12 15 9 18 6 Z" fill="#3aa43a" shape-rendering="geometricPrecision"/>`),
  kidspace: svg(`
    <rect x="3" y="6" width="26" height="22" fill="#2a1a5a" stroke="#000"/>
    <circle cx="22" cy="12" r="4" fill="#ffd94a" shape-rendering="geometricPrecision"/>
    <path d="M3 28 C10 20 16 24 22 18 C25 16 28 18 29 19 L29 28 Z" fill="#3aa43a" shape-rendering="geometricPrecision"/>
    <path d="M8 10 l1 2 2 0 -1.6 1.4 .6 2 -2-1.2 -2 1.2 .6-2 L4 12 l2 0 Z" fill="#fff" shape-rendering="geometricPrecision"/>`),
  start: svg(`
    <path d="M2 15 L16 3 L30 15 Z" fill="#e8402a" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="5" y="15" width="22" height="14" fill="#2a6ad8" stroke="#000"/>
    <rect x="8" y="18" width="6" height="5" fill="#f2c400" stroke="#000"/>
    <rect x="18" y="19" width="6" height="10" fill="#3aa43a" stroke="#000"/>`),
  speaker: svg(`<path d="M3 11 L9 11 L16 5 L16 27 L9 21 L3 21 Z" fill="#c0c0c0" stroke="#000"/><path d="M20 11 Q24 16 20 21 M23 8 Q29 16 23 24" stroke="#000" fill="none" stroke-width="2" shape-rendering="geometricPrecision"/>`),
  // an original "browser" icon: a globe with a page behind it (no IE logo)
  iexplore: svg(`
    <rect x="3" y="3" width="20" height="24" fill="#fff" stroke="#000"/><path d="M6 8h14M6 11h10" stroke="#808080"/>
    <circle cx="20" cy="19" r="9" fill="#1e6fd8" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M11.5 16h17M11.5 22h17M20 10c-4 5-4 13 0 18M20 10c4 5 4 13 0 18" stroke="#9fd2ff" fill="none" shape-rendering="geometricPrecision"/>
    <path d="M10 22 Q20 12 31 15" stroke="#ffd84a" stroke-width="2" fill="none" shape-rendering="geometricPrecision"/>`),
  domonline: svg(`
    <circle cx="16" cy="16" r="13" fill="#ffd84a" stroke="#0a3d7a" stroke-width="2" shape-rendering="geometricPrecision"/>
    <path d="M7 17 L16 8 L25 17 Z" fill="#0a3d7a"/><rect x="10" y="17" width="12" height="8" fill="#e8402a"/><rect x="14" y="20" width="4" height="5" fill="#ffd84a"/>
    <ellipse cx="16" cy="16" rx="15" ry="5" fill="none" stroke="#2a8ad8" stroke-width="1.6" stroke-dasharray="4 2" transform="rotate(-18 16 16)" shape-rendering="geometricPrecision"/>`),
  inbox: svg(`
    <path d="M3 16 L7 6 H25 L29 16 V27 H3 Z" fill="#ffd84a" stroke="#806000"/>
    <path d="M3 16 H10 L12 19 H20 L22 16 H29" fill="none" stroke="#806000"/>
    <rect x="9" y="8" width="14" height="9" fill="#fff" stroke="#000"/><path d="M9 8 l7 5 7-5" fill="none" stroke="#000"/>`),
  dialup: svg(`
    <rect x="2" y="14" width="13" height="10" fill="#c0c0c0" stroke="#000"/><rect x="4" y="16" width="9" height="6" fill="#008080"/>
    <rect x="17" y="6" width="13" height="10" fill="#c0c0c0" stroke="#000"/><rect x="19" y="8" width="9" height="6" fill="#008080"/>
    <path d="M9 24 Q12 30 23 16" stroke="#000" fill="none" shape-rendering="geometricPrecision"/>`),
  freecell: svg(`
    <rect x="4" y="5" width="14" height="20" fill="#fff" stroke="#000"/><text x="7" y="13" font-size="7" font-family="Arial" font-weight="bold" fill="#d00">A</text>
    <rect x="13" y="8" width="14" height="20" fill="#fff" stroke="#000"/><text x="16" y="16" font-size="7" font-family="Arial" font-weight="bold">K</text>
    <path d="M20 19 l3 5 h-6 z" fill="#000" shape-rendering="geometricPrecision"/>`),
  hearts: svg(`
    <rect x="5" y="4" width="16" height="22" fill="#fff" stroke="#000" transform="rotate(-10 13 15)"/>
    <rect x="11" y="6" width="16" height="22" fill="#fff" stroke="#000"/>
    <path d="M19 24 C12 18 13 13 16 13 C18 13 19 15 19 16 C19 15 20 13 22 13 C25 13 26 18 19 24 Z" fill="#d00" shape-rendering="geometricPrecision"/>`),
  ski: svg(`
    <rect x="0" y="0" width="32" height="32" fill="#fff"/>
    <path d="M4 26 L9 14 L14 26 Z M22 12 L26 4 L30 12 Z" fill="#1a7a2a" stroke="#0a400a"/>
    <circle cx="17" cy="11" r="2.5" fill="#e8b080" stroke="#000" shape-rendering="geometricPrecision"/><rect x="15" y="13" width="4" height="7" fill="#d82020" stroke="#000"/>
    <path d="M12 23 L22 19 M13 25 L23 21" stroke="#000" stroke-width="1.5"/>`),
  adsfolder: svg(`
    <path d="M2 8 L11 8 L13 10 L29 10 L29 27 L2 27 Z" fill="#ffd94a" stroke="#000"/>
    <path d="M2 12 L29 12" stroke="#c9a400"/>
    <rect x="12" y="15" width="15" height="9" rx="1" fill="#ffcc00" stroke="#000"/>
    <path d="M14 22 L16 17 L18 22 M14.8 20.5 H17.2 M20 17 V22 H22 Q24.5 22 24.5 19.5 Q24.5 17 22 17 Z" fill="none" stroke="#000" stroke-width="1.2" shape-rendering="geometricPrecision"/>`),
  worldsfolder: svg(`
    <path d="M2 8 L11 8 L13 10 L29 10 L29 27 L2 27 Z" fill="#ffd94a" stroke="#000"/>
    <path d="M2 12 L29 12" stroke="#c9a400"/>
    <path d="M20 13 L26 16.5 L26 23.5 L20 27 L14 23.5 L14 16.5 Z" fill="#2fd39a" stroke="#000"/>
    <path d="M20 13 L23 20 L17 20 Z M14 16.5 L17 20 M26 16.5 L23 20 M17 20 L20 27 L23 20" fill="#7affd0" stroke="#0a3a2a" stroke-width="0.8" shape-rendering="geometricPrecision"/>`),
  reactor: svg(`
    <rect x="0" y="0" width="32" height="32" fill="#0a1512"/>
    <rect x="5" y="4" width="3" height="10" fill="#4a5458" stroke="#000"/><rect x="24" y="4" width="3" height="10" fill="#4a5458" stroke="#000"/>
    <rect x="5" y="5" width="3" height="1" fill="#3cf0a8"/><rect x="24" y="5" width="3" height="1" fill="#3cf0a8"/>
    <path d="M3 30 V14 Q16 9 29 14 V30 Z" fill="#3a4246" stroke="#000"/>
    <path d="M8 15 V30 M13 13 V30 M19 13 V30 M24 15 V30" stroke="#3cf0a8" stroke-width="0.8"/>
    <rect x="13" y="23" width="6" height="7" fill="#04140d" stroke="#000"/><rect x="14" y="24" width="4" height="1" fill="#3cf0a8"/>
    <rect x="0" y="27" width="32" height="2" fill="#6a757b"/>`),
  worldonfire: svg(`
    <rect x="0" y="0" width="32" height="32" fill="#2a0e08"/>
    <rect x="0" y="0" width="32" height="12" fill="#5a1a0c"/>
    <circle cx="23" cy="8" r="3" fill="#ffb04a"/>
    <path d="M0 24 L7 15 L11 19 L16 11 L22 20 L26 17 L32 23 V32 H0 Z" fill="#4a2a1c" stroke="#000"/>
    <path d="M14 13 L16 11 L18 13 Z" fill="#ff6a1a"/>
    <path d="M0 28 Q8 25 16 28 T32 28 V32 H0 Z" fill="#1a2224"/>
    <path d="M9 9 Q7 6 9 4 Q9 6 11 6 Q11 3 13 2 Q12 5 14 6 Q15 9 12 10 Z" fill="#ff7a12" stroke="#7a2a00" stroke-width="0.6" shape-rendering="geometricPrecision"/>`),
  lanternrow: svg(`
    <rect x="0" y="0" width="32" height="32" fill="#120814"/>
    <rect x="0" y="10" width="9" height="22" fill="#3a2a30" stroke="#000"/><rect x="23" y="8" width="9" height="24" fill="#2a2a3a" stroke="#000"/>
    <rect x="1" y="13" width="7" height="2" fill="#ff3aa8"/><rect x="24" y="12" width="7" height="2" fill="#3af0ff"/><rect x="24" y="18" width="7" height="1" fill="#ffb03a"/>
    <path d="M0 5 Q16 11 32 5" fill="none" stroke="#000"/>
    <rect x="6" y="6" width="3" height="4" fill="#ff3a3a" stroke="#000"/><rect x="14" y="8" width="3" height="4" fill="#ffb03a" stroke="#000"/><rect x="22" y="6" width="3" height="4" fill="#ff3aa8" stroke="#000"/>
    <rect x="9" y="26" width="14" height="6" fill="#2a2228"/><rect x="13" y="18" width="6" height="8" fill="#ff5ab8" stroke="#000"/><path d="M13 18 L16 14 L19 18 Z" fill="#ff9ad8" stroke="#000"/>`),
  pitchblack: svg(`
    <rect x="0" y="0" width="32" height="32" fill="#07080c"/>
    <circle cx="25" cy="6" r="3" fill="#d8e0f0"/>
    <path d="M0 18 L10 18 L10 6 L22 6 L22 18 L32 18 V32 H0 Z" fill="#2a2c34" stroke="#000"/>
    <path d="M9 7 L16 1 L23 7 Z" fill="#3a3c44" stroke="#000"/>
    <rect x="17" y="10" width="3" height="3" fill="#ff4a2a"/><rect x="12" y="10" width="3" height="3" fill="#111"/>
    <rect x="13" y="24" width="2" height="7" fill="#5a3a1a" stroke="#000"/><path d="M12 24 Q14 18 16 24 Z" fill="#ffb050" stroke="#7a3a00" stroke-width="0.6" shape-rendering="geometricPrecision"/>`),
  sanctuary: svg(`
    <rect x="0" y="0" width="32" height="32" fill="#8e969e"/>
    <path d="M0 16 L8 8 L14 8 L14 4 L18 4 L18 8 L24 8 L32 16 V22 H0 Z" fill="#6a6a72" stroke="#000"/>
    <rect x="10" y="11" width="2" height="3" fill="#bfe8ff"/><rect x="20" y="11" width="2" height="3" fill="#bfe8ff"/>
    <path d="M0 22 H32 V32 H0 Z" fill="#3a4a52"/><path d="M0 25 Q8 23 16 25 T32 25" fill="none" stroke="#8a9aa0"/>
    <path d="M14 30 V20 Q14 15 18 15 Q22 15 22 20 V30 L20 28 L18 30 L16 28 Z" fill="#9ad8ff" fill-opacity="0.75" stroke="#2a5a7a" stroke-width="0.6" shape-rendering="geometricPrecision"/>
    <rect x="16" y="19" width="1" height="2" fill="#2a5a7a"/><rect x="19" y="19" width="1" height="2" fill="#2a5a7a"/>`),
  playground: svg(`
    <rect x="0" y="0" width="32" height="32" fill="#8ac8f0"/>
    <rect x="0" y="24" width="32" height="8" fill="#e8d0a0"/><rect x="0" y="25" width="32" height="1" fill="#d83a3a"/>
    <ellipse cx="16" cy="15" rx="8" ry="9" fill="#fff" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="13" y="2" width="6" height="4" fill="#d83a3a" stroke="#000"/>
    <rect x="12" y="9" width="2" height="2" fill="#000"/><rect x="18" y="9" width="2" height="2" fill="#000"/>
    <path d="M14 12 L16 15 L18 12 Z" fill="#f0c83a" stroke="#000"/>
    <rect x="15" y="23" width="2" height="3" fill="#f0c83a" stroke="#000"/>
    <rect x="3" y="20" width="3" height="5" fill="#f08a3a" stroke="#000"/><rect x="26" y="20" width="3" height="5" fill="#f08a3a" stroke="#000"/>`),
  pins: svg(`
    <rect x="3" y="2" width="26" height="28" fill="#e8d2a8" stroke="#000"/>
    <rect x="6" y="5" width="20" height="9" fill="#3a9cf0"/><rect x="7" y="6" width="6" height="2" fill="#bfe4ff"/>
    <rect x="4" y="14" width="22" height="3" fill="#c8ccd4" stroke="#000"/><circle cx="27.5" cy="15.5" r="3" fill="none" stroke="#000" stroke-width="2.5" shape-rendering="geometricPrecision"/><circle cx="27.5" cy="15.5" r="3" fill="none" stroke="#c8ccd4" stroke-width="1.2" shape-rendering="geometricPrecision"/>
    <rect x="6" y="20" width="20" height="8" fill="#ff7a12"/><path d="M6 21 h20" stroke="#ffd24a"/><circle cx="11" cy="24" r="1.2" fill="#ffd24a"/><circle cx="20" cy="25" r="1.2" fill="#ffd24a"/>`),
  tower: svg(`
    <rect x="9" y="6" width="14" height="24" fill="#9aa0ac" stroke="#000"/>
    <path d="M9 6 V2 H12 V4 H14.5 V2 H17.5 V4 H20 V2 H23 V6" fill="#9aa0ac" stroke="#000"/>
    <path d="M9 14 H23 M9 22 H23 M14 6 V14 M18 14 V22 M14 22 V30" stroke="#6a707c"/>
    <rect x="1" y="10" width="13" height="8" rx="2" fill="#2fbf4a" stroke="#000"/><path d="M4 12 V16 M6 12 H8 V14 H6 V16 H8 M10 12 H12 V16 H10 Z" fill="none" stroke="#fff" stroke-width="1.2"/>
    <path d="M24 28 L30 18 M26.5 22.5 L29.5 24.5" stroke="#000" stroke-width="3" shape-rendering="geometricPrecision"/><path d="M24 28 L30 18" stroke="#e0e6f0" stroke-width="1.4" shape-rendering="geometricPrecision"/><path d="M26.5 22.5 L29.5 24.5" stroke="#d8a020" stroke-width="1.4" shape-rendering="geometricPrecision"/>`),
  runner: svg(`
    <rect x="0" y="0" width="32" height="32" fill="#1a2440"/>
    <path d="M11 4 H21 L31 32 H1 Z" fill="#5a6274"/><path d="M16 5 V31" stroke="#ffd24a" stroke-dasharray="3 3"/>
    <rect x="3" y="10" width="12" height="8" fill="#2a8cff" stroke="#000" opacity=".9"/><rect x="17" y="10" width="12" height="8" fill="#ff3a3a" stroke="#000" opacity=".9"/>
    <path d="M7 14 H11 M9 12 V16 M21 12 L25 16 M25 12 L21 16" stroke="#fff" stroke-width="1.5"/>
    <g fill="#2a8cff" stroke="#000"><circle cx="12" cy="25" r="2"/><circle cx="16" cy="24" r="2"/><circle cx="20" cy="25" r="2"/><circle cx="14" cy="28" r="2"/><circle cx="18" cy="28" r="2"/></g>`),
  frost: svg(`
    <rect x="0" y="0" width="32" height="32" fill="#1c3354"/>
    <path d="M0 22 Q16 16 32 22 V32 H0 Z" fill="#e8f2ff"/>
    <rect x="11" y="13" width="10" height="13" fill="#3a3a42" stroke="#000"/><rect x="10" y="11" width="12" height="3" fill="#55555f" stroke="#000"/>
    <path d="M16 23 Q12 20 14 16 Q15 18 16 17 Q16 14 18 13 Q17 17 19 18 Q20 21 16 23 Z" fill="#ff7a12" stroke="#7a2a00" shape-rendering="geometricPrecision"/><path d="M16 22 Q14.5 20 16 18.5 Q17.5 20 16 22 Z" fill="#ffd24a"/>
    <g fill="#fff"><rect x="4" y="4" width="1" height="1"/><rect x="26" y="7" width="1" height="1"/><rect x="7" y="12" width="1" height="1"/><rect x="24" y="2" width="1" height="1"/><rect x="28" y="14" width="1" height="1"/></g>`),
  gridiron: svg(`
    <rect x="1" y="1" width="30" height="30" fill="#2f8f3a" stroke="#000"/>
    <path d="M1 9h30M1 17h30M1 25h30" stroke="#e8e8e8"/>
    <ellipse cx="16" cy="17" rx="10" ry="6" fill="#7a3a12" stroke="#000" transform="rotate(-25 16 17)" shape-rendering="geometricPrecision"/>
    <path d="M11 19 L21 15" stroke="#fff" stroke-width="1.5"/><path d="M13 16 l1 2 M15 15 l1 2 M17 14 l1 2 M19 13 l1 2" stroke="#fff"/>
    <rect x="2" y="2" width="13" height="7" fill="#0a0c28"/>
    <path d="M4 3v5 M7 3h3v1h-3v4h3v-2h-3" stroke="#ffd800" fill="none"/>`),
  calc: svg(`
    <rect x="6" y="2" width="20" height="28" fill="#c0c0c0" stroke="#000"/><rect x="9" y="5" width="14" height="6" fill="#d8f0d0" stroke="#000"/>
    <g fill="#fff" stroke="#000"><rect x="9" y="14" width="4" height="3"/><rect x="14" y="14" width="4" height="3"/><rect x="9" y="19" width="4" height="3"/><rect x="14" y="19" width="4" height="3"/><rect x="9" y="24" width="4" height="3"/><rect x="14" y="24" width="4" height="3"/></g>
    <g fill="#e0a0a0" stroke="#000"><rect x="19" y="14" width="4" height="3"/><rect x="19" y="19" width="4" height="8"/></g>`),
  wordpad: svg(`
    <rect x="5" y="3" width="20" height="26" fill="#fff" stroke="#000"/>
    <path d="M8 8h14M8 11h14M8 14h10M8 17h14M8 20h8" stroke="#000080"/>
    <path d="M17 27 L28 12 L30 14 L19 29 Z" fill="#ffd84a" stroke="#000"/><path d="M17 27 L19 29 L16 30 Z" fill="#000"/>`),
  screensaver: svg(`
    <rect x="3" y="4" width="26" height="19" fill="#c0c0c0" stroke="#000"/><rect x="6" y="7" width="20" height="13" fill="#000"/>
    <g fill="#fff"><rect x="9" y="9" width="1" height="1"/><rect x="20" y="10" width="2" height="2"/><rect x="14" y="15" width="1" height="1"/><rect x="11" y="17" width="2" height="2"/></g>
    <rect x="12" y="23" width="8" height="3" fill="#808080" stroke="#000"/><rect x="8" y="26" width="16" height="3" fill="#c0c0c0" stroke="#000"/>`),
  // ---- arcade games (original pixel icons, no game artwork)
  keen: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#5555ff" stroke="#000"/>
    <path d="M9 13 Q9 5 16 5 Q23 5 23 13 Z" fill="#ffff55" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="15" y="2" width="2" height="4" fill="#ff5555"/>
    <rect x="10" y="13" width="12" height="9" fill="#ffccaa" stroke="#000"/>
    <rect x="12" y="15" width="2" height="2" fill="#000"/><rect x="18" y="15" width="2" height="2" fill="#000"/>
    <rect x="14" y="19" width="4" height="1" fill="#a00"/>
    <rect x="11" y="22" width="10" height="5" fill="#55ff55" stroke="#000"/>
    <rect x="3" y="27" width="26" height="2" fill="#00aa00"/>`),
  ontherun: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#1a1a2a" stroke="#000"/>
    <path d="M2 30 L13 12 H19 L30 30 Z" fill="#555"/>
    <path d="M15.5 14 V17 M15.5 20 V24 M15.5 27 V30" stroke="#ff0"/>
    <rect x="10" y="20" width="12" height="6" fill="#d22" stroke="#000"/><rect x="12" y="17" width="8" height="4" fill="#8cf" stroke="#000"/>
    <rect x="9" y="25" width="3" height="3" fill="#000"/><rect x="20" y="25" width="3" height="3" fill="#000"/>
    <rect x="4" y="4" width="4" height="3" fill="#f00"/><rect x="8" y="4" width="4" height="3" fill="#00f"/>`),
  robotrage: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#2a2a2a" stroke="#000"/>
    <rect x="8" y="7" width="16" height="11" fill="#9ab" stroke="#000"/>
    <rect x="10" y="10" width="4" height="3" fill="#f22"/><rect x="18" y="10" width="4" height="3" fill="#f22"/>
    <path d="M10 15 L12 16 L14 15 L16 16 L18 15 L20 16 L22 15" stroke="#000" fill="none"/>
    <rect x="15" y="3" width="2" height="4" fill="#666"/><rect x="14" y="2" width="4" height="2" fill="#fc0"/>
    <rect x="5" y="19" width="22" height="6" fill="#678" stroke="#000"/>
    <circle cx="9" cy="27" r="2.5" fill="#111" stroke="#888" shape-rendering="geometricPrecision"/><circle cx="23" cy="27" r="2.5" fill="#111" stroke="#888" shape-rendering="geometricPrecision"/>`),
  victorvector: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#0b2a10" stroke="#000"/>
    <circle cx="16" cy="16" r="11" fill="none" stroke="#9cff3a" stroke-width="2" shape-rendering="geometricPrecision"/>
    <path d="M9 10 L16 24 L23 10" fill="none" stroke="#fff" stroke-width="3" shape-rendering="geometricPrecision"/>
    <path d="M9 10 L16 24 L23 10" fill="none" stroke="#3ad0ff" stroke-width="1.5" shape-rendering="geometricPrecision"/>
    <rect x="22" y="22" width="6" height="4" fill="#c8a060" stroke="#000"/><rect x="26" y="20" width="2" height="2" fill="#c8a060"/>`),
  arkanoid: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#000" stroke="#000"/>
    <rect x="2" y="2" width="28" height="2" fill="#aaa"/><rect x="2" y="2" width="2" height="28" fill="#aaa"/><rect x="28" y="2" width="2" height="28" fill="#aaa"/>
    <g stroke="#000"><rect x="5" y="6" width="5" height="3" fill="#ccc"/><rect x="10" y="6" width="6" height="3" fill="#ccc"/><rect x="16" y="6" width="6" height="3" fill="#ccc"/><rect x="22" y="6" width="5" height="3" fill="#ccc"/>
    <rect x="5" y="9" width="5" height="3" fill="#e33"/><rect x="10" y="9" width="6" height="3" fill="#e33"/><rect x="16" y="9" width="6" height="3" fill="#fd3"/><rect x="22" y="9" width="5" height="3" fill="#fd3"/>
    <rect x="5" y="12" width="5" height="3" fill="#36f"/><rect x="16" y="12" width="6" height="3" fill="#f3c"/><rect x="22" y="12" width="5" height="3" fill="#3d3"/></g>
    <rect x="15" y="19" width="2" height="2" fill="#fff"/>
    <rect x="10" y="25" width="12" height="3" fill="#ccc" stroke="#000"/><rect x="10" y="25" width="2" height="3" fill="#e33"/><rect x="20" y="25" width="2" height="3" fill="#e33"/>`),
  arena: svg(`
    <path d="M6 4 H26 V15 Q26 25 16 29 Q6 25 6 15 Z" fill="#7a1a10" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M9 7 H23 V15 Q23 22 16 25 Q9 22 9 15 Z" fill="#d8b030" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M11 9 L21 21 M21 9 L11 21" stroke="#e8e8e8" stroke-width="2.5" shape-rendering="geometricPrecision"/>
    <path d="M11 9 L21 21 M21 9 L11 21" stroke="#555" stroke-width="1" shape-rendering="geometricPrecision"/>`),
  daggerfall: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#1a1630" stroke="#000"/>
    <circle cx="23" cy="8" r="3.5" fill="#eee" shape-rendering="geometricPrecision"/>
    <path d="M15 3 L18 3 L17.5 19 L15.5 19 Z" fill="#ddd" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="11" y="19" width="11" height="2" fill="#c9a54a" stroke="#000"/>
    <rect x="15" y="21" width="3" height="6" fill="#6a3a1a" stroke="#000"/><rect x="14.5" y="27" width="4" height="2" fill="#c9a54a" stroke="#000"/>`),
  kq1: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#2a3ab0" stroke="#000"/>
    <path d="M5 23 V10 L10 16 L16 6 L22 16 L27 10 V23 Z" fill="#ffd84a" stroke="#000"/>
    <rect x="5" y="23" width="22" height="4" fill="#e0a820" stroke="#000"/>
    <rect x="15" y="12" width="2" height="3" fill="#e33"/><rect x="9" y="19" width="2" height="2" fill="#3c3"/><rect x="21" y="19" width="2" height="2" fill="#39f"/>
    <rect x="15" y="24" width="2" height="2" fill="#e33"/>`),
  settlers2: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#5aa83a" stroke="#000"/>
    <path d="M2 24 Q16 20 30 24 V30 H2 Z" fill="#8a6a3a"/>
    <path d="M6 14 L13 8 L20 14 Z" fill="#c33" stroke="#000"/><rect x="7" y="14" width="12" height="9" fill="#e8d8a8" stroke="#000"/><rect x="11" y="17" width="3" height="6" fill="#5a3a1a"/>
    <circle cx="25" cy="13" r="2.5" fill="#ffccaa" stroke="#000" shape-rendering="geometricPrecision"/><path d="M22 10 H28 L25 7 Z" fill="#33c" stroke="#000"/>
    <rect x="23" y="15" width="4" height="7" fill="#33c" stroke="#000"/><rect x="23" y="22" width="1.5" height="3" fill="#000"/><rect x="25.5" y="22" width="1.5" height="3" fill="#000"/>`),
  dott: svg(`
    <path d="M10 29 Q8 18 11 9 Q13 3 17 3 Q22 3 23 9 Q25 18 23 29 Z" fill="#a03ad8" stroke="#000" shape-rendering="geometricPrecision"/>
    <circle cx="13.5" cy="10" r="2.5" fill="#fff" stroke="#000" shape-rendering="geometricPrecision"/><circle cx="20" cy="10" r="2.5" fill="#fff" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="13" y="9.5" width="1.5" height="1.5" fill="#000"/><rect x="19.5" y="9.5" width="1.5" height="1.5" fill="#000"/>
    <path d="M10 17 Q16.5 21 23.5 17 L23.5 20 Q16.5 24 10 20 Z" fill="#702090" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M8 29 Q16 26 25 29" stroke="#3a1050" fill="none"/>`),
  yoda: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#0a200a" stroke="#000"/>
    <path d="M2 12 L10 13 L12 17 L10 15 L4 15 Z" fill="#7ab84a" stroke="#000"/><path d="M30 12 L22 13 L20 17 L22 15 L28 15 Z" fill="#7ab84a" stroke="#000"/>
    <path d="M10 12 Q16 6 22 12 L22 20 Q16 25 10 20 Z" fill="#8ac85a" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="12" y="14" width="2" height="2" fill="#000"/><rect x="18" y="14" width="2" height="2" fill="#000"/><path d="M13 20 H19" stroke="#3a6a2a"/>
    <rect x="6" y="24" width="20" height="3" fill="#5f5" stroke="#000"/><rect x="2" y="24" width="5" height="3" fill="#999" stroke="#000"/>`),
  fable: svg(`
    <path d="M3 7 Q9 5 16 8 Q23 5 29 7 V27 Q23 25 16 28 Q9 25 3 27 Z" fill="#f0e0b0" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M16 8 V28" stroke="#8a6a3a"/>
    <path d="M6 11 H13 M6 14 H13 M6 17 H12 M6 20 H13" stroke="#8a6a3a"/>
    <circle cx="23" cy="15" r="4" fill="#3a1a5a" stroke="#000" shape-rendering="geometricPrecision"/><path d="M23 11 V19 M19 15 H27" stroke="#ffb04a"/>
    <path d="M19 22 H27" stroke="#8a6a3a"/>`),
  lemmings: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#000" stroke="#000"/>
    <rect x="2" y="25" width="28" height="5" fill="#8a5a2a"/>
    <path d="M11 6 Q16 2 21 6 L20 9 H12 Z" fill="#3c3" stroke="#000"/>
    <rect x="12" y="9" width="8" height="5" fill="#ffccaa" stroke="#000"/><rect x="17" y="10" width="2" height="2" fill="#000"/>
    <rect x="11" y="14" width="10" height="7" fill="#33f" stroke="#000"/><rect x="21" y="14" width="4" height="2" fill="#ffccaa" stroke="#000"/>
    <rect x="11" y="21" width="3" height="4" fill="#33f" stroke="#000"/><rect x="18" y="21" width="3" height="4" fill="#33f" stroke="#000"/>`),
  vikings: svg(`
    <path d="M3 4 Q4 12 10 14 L10 11 Q6 9 6 4 Z" fill="#f0f0e0" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M29 4 Q28 12 22 14 L22 11 Q26 9 26 4 Z" fill="#f0f0e0" stroke="#000" shape-rendering="geometricPrecision"/>
    <path d="M8 16 Q8 7 16 7 Q24 7 24 16 Z" fill="#aab" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="7" y="15" width="18" height="3" fill="#c9a54a" stroke="#000"/>
    <rect x="10" y="18" width="12" height="5" fill="#ffccaa" stroke="#000"/><rect x="12" y="19" width="2" height="2" fill="#000"/><rect x="18" y="19" width="2" height="2" fill="#000"/>
    <path d="M9 22 H23 L21 29 L16 27 L11 29 Z" fill="#e8a020" stroke="#000"/>`),
  ihnm: svg(`
    <rect x="2" y="2" width="28" height="28" fill="#1a0000" stroke="#000"/>
    <path d="M9 13 Q9 4 16 4 Q23 4 23 13 Q23 23 16 26 Q9 23 9 13 Z" fill="#c8b0a0" stroke="#000" shape-rendering="geometricPrecision"/>
    <rect x="11" y="11" width="4" height="2" fill="#000"/><rect x="17" y="11" width="4" height="2" fill="#000"/>
    <path d="M14 15 L16 17 L18 15" fill="none" stroke="#8a6a5a"/>
    <path d="M12 21 Q16 22 20 21" stroke="#a89080" fill="none" shape-rendering="geometricPrecision"/>
    <path d="M4 28 L8 22 M28 28 L24 22 M16 30 V27" stroke="#f33" stroke-width="1.5"/>`)
};

// Generic per-app icon for tools that live in the toolbox folder.
export function iconFor(id) { return ICONS[id] || ICONS.readme; }
