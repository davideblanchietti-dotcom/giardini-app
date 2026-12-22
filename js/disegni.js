// Piante e superfici disegnate dal telefono, per il fotomontaggio senza rete.

// Numeri casuali ripetibili: la stessa pianta viene sempre uguale.
const caso = seme => () => { seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const semeDi = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);

const COLORI = [[/bianc|crema|argent/i, [50, 40, 93]], [/magenta|porpora/i, [320, 62, 52]], [/ros(s)[oi]/i, [355, 72, 48]], [/rosa/i, [338, 72, 74]], [/viola|lavanda/i, [272, 48, 60]], [/blu/i, [232, 58, 62]], [/giall/i, [49, 92, 56]], [/aranc/i, [28, 90, 56]]];
export const TIPI = { albero: 0.62, siepe: 0.3, cespuglio: 0.26, rampicante: 0.42, erba: 0.22, fiori: 0.15, tappeto: 0.07 }; // altezza iniziale, rispetto alla foto

export function aspetto(p) {
  const b = p.botanico || '', uso = p.usi?.[0];
  const tipo = /pennisetum|miscanthus|stipa|festuca|carex|cenchrus|cortaderia/i.test(b) ? 'erba' : { albero: 'albero', siepe: 'siepe', arbusto: 'cespuglio', rampicante: 'rampicante', tappezzante: 'tappeto', bordura: 'fiori' }[uso] || 'cespuglio';
  const foglia = /acer palmatum/i.test(b) ? [8, 55, 36] : /lavandula|nepeta/i.test(b) ? [105, 16, 46] : p.foglia === 'sempreverde' ? [118, 38, 27] : [98, 42, 37];
  const vistosi = p.fiori && !/^acer /i.test(b) && !/poco vistosi|amenti|verd/i.test(p.fiori);
  const fiore = /photinia/i.test(b) ? [6, 68, 46] : vistosi ? COLORI.map(([r, c]) => [p.fiori.search(r), c]).filter(x => x[0] >= 0).sort((a, z) => a[0] - z[0])[0]?.[1] : null;
  return { tipo, foglia, fiore };
}

const fatti = new Map();
export function disegnaPianta(p) {
  if (fatti.has(p.id)) return fatti.get(p.id);
  const { tipo, foglia, fiore } = aspetto(p), r = caso(semeDi(p.id));
  const [L, A] = { albero: [620, 760], siepe: [900, 520], cespuglio: [620, 520], rampicante: [520, 760], erba: [640, 560], fiori: [520, 420], tappeto: [900, 240] }[tipo];
  const c = document.createElement('canvas');
  c.width = L; c.height = A;
  const x = c.getContext('2d'), hsl = ([h, s, l], d = 0) => `hsl(${h + (r() - 0.5) * 14} ${s}% ${Math.max(6, Math.min(97, l + d))}%)`;

  // ombra a terra
  const ombra = x.createRadialGradient(0, 0, 0, 0, 0, 1);
  ombra.addColorStop(0, '#0009'); ombra.addColorStop(1, '#0000');
  x.save(); x.translate(L / 2, A - 26); x.scale(L * (tipo === 'albero' ? 0.3 : 0.48), 24); x.fillStyle = ombra; x.fillRect(-1, -1, 2, 2); x.restore();

  // Foglie dentro una forma, scure in basso a destra e chiare in alto a sinistra.
  const chioma = (forma, quante, grande, fiori = 0) => {
    const f = [];
    for (let i = 0; i < quante; i++) { const [px, py, luce] = forma(); f.push([px, py, luce + (r() - 0.5) * 0.5, r() < 0.5]); }
    f.sort((a, b) => a[2] - b[2]);
    for (const [px, py, luce] of f) {
      x.fillStyle = hsl(foglia, -14 + luce * 26);
      x.beginPath(); x.ellipse(px, py, grande * (0.7 + r() * 0.7), grande * (0.32 + r() * 0.25), r() * Math.PI, 0, 7); x.fill();
    }
    if (fiore) for (let i = 0; i < fiori; i++) {
      const [px, py, luce] = forma(), g = grande * (0.45 + r() * 0.35);
      for (let k = 0; k < 5; k++) { x.fillStyle = hsl(fiore, -8 + luce * 12); x.beginPath(); x.arc(px + Math.cos(k * 1.26) * g * 0.6, py + Math.sin(k * 1.26) * g * 0.6, g * 0.55, 0, 7); x.fill(); }
    }
  };
  const palla = (cx, cy, rx, ry) => () => { const a = r() * Math.PI * 2, d = Math.sqrt(r()), u = Math.cos(a) * d, v = Math.sin(a) * d; return [cx + u * rx, cy + v * ry, 0.5 - u * 0.3 - v * 0.55]; };
  const tra = gruppi => () => gruppi[Math.floor(r() * gruppi.length)]();
  const terra = A - 26;

  if (tipo === 'albero') {
    const tronco = /betula/i.test(p.botanico) ? '#d8d4ca' : '#5b4636';
    x.strokeStyle = tronco; x.lineCap = 'round';
    const ramo = (px, py, a, l, w) => { if (w < 2) return; const qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); ramo(qx, qy, a - 0.35 - r() * 0.2, l * 0.62, w * 0.6); ramo(qx, qy, a + 0.35 + r() * 0.2, l * 0.62, w * 0.6); };
    ramo(L / 2, terra, -Math.PI / 2, 215, 30);
    const centro = palla(L / 2, 270, 200, 190), g = [centro, centro, centro, centro, centro];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.push(palla(L / 2 + Math.cos(a) * 165, 265 + Math.sin(a) * 140, 95 + r() * 30, 80 + r() * 25)); }
    chioma(tra(g), 5200, 11, 340);
  } else if (tipo === 'siepe') {
    chioma(() => { const u = r(), v = r(), bordo = Math.sin(u * 40) * 5; return [22 + u * (L - 44), 22 + bordo + v * (terra - 22 - bordo), 0.95 - v * 0.75 - u * 0.1]; }, 7600, 11, 150);
  } else if (tipo === 'cespuglio') {
    const centro = palla(L / 2, 320, 220, 170), g = [centro, centro, centro, centro];
    for (let i = 0; i < 8; i++) { const a = Math.PI + i / 7 * Math.PI; g.push(palla(L / 2 + Math.cos(a) * 180, 310 + Math.sin(a) * 160, 95, 90)); }
    g.push(palla(L / 2 - 120, 410, 140, 80), palla(L / 2 + 120, 410, 140, 80));
    chioma(tra(g), 4600, 12, 170);
  } else if (tipo === 'rampicante') {
    const g = [];
    for (let i = 0; i < 15; i++) { const v = i / 14; g.push(palla(L / 2 + (r() - 0.5) * 260 * (1.1 - v * 0.6), 70 + v * 620, 125 - v * 45, 75)); }
    chioma(tra(g), 5200, 12, 260);
  } else if (tipo === 'tappeto') {
    chioma(() => { const [px, py] = palla(L / 2, 150, L / 2 - 26, 66)(); return [px, py, 0.9 - (py - 84) / 150]; }, 4200, 11, 150);
  } else { // erba e fiori: steli che partono dal centro
    const steli = tipo === 'erba' ? 520 : 260, alto = terra - 30, punte = [];
    for (let i = 0; i < steli; i++) {
      const u = (r() + r() + r()) / 1.5 - 1, h = alto * (0.5 + r() * 0.5), bx = L / 2 + u * L * 0.1, tx = L / 2 + u * L * 0.44, ty = terra - h * (1 - Math.abs(u) * 0.4);
      x.strokeStyle = hsl(foglia, -8 + r() * 26); x.lineWidth = tipo === 'erba' ? 2.6 : 4;
      x.beginPath(); x.moveTo(bx, terra); x.quadraticCurveTo(bx + (tx - bx) * 0.25, ty + h * 0.15, tx, ty); x.stroke();
      if (i % (tipo === 'erba' ? 9 : 4) === 0) punte.push([tx, ty, u]);
    }
    const colore = fiore || (tipo === 'erba' ? [36, 32, 70] : foglia);
    for (const [px, py, u] of punte) for (let k = 0; k < 16; k++) {
      x.fillStyle = hsl(colore, -8 + r() * 16);
      const s = tipo === 'erba' ? 74 : 40;
      x.beginPath(); x.ellipse(px + u * k * 1.4 + (r() - 0.5) * 11, py - 12 + k / 16 * s, 5.5, 4, r() * 3, 0, 7); x.fill();
    }
  }
  fatti.set(p.id, c);
  return c;
}

const SUPERFICI = { prato: [[96, 42, 33], 'filo'], aiuola: [[24, 32, 21], 'scaglia'], vialetto: [[38, 14, 66], 'sasso'], patio: [[32, 10, 62], 'lastra'] };
const texture = {};
function superficie(elemento) {
  if (texture[elemento] || !SUPERFICI[elemento]) return texture[elemento];
  const [[h, s, l], modo] = SUPERFICI[elemento], r = caso(semeDi(elemento)), T = 384;
  const c = document.createElement('canvas');
  c.width = c.height = T;
  const x = c.getContext('2d'), col = d => `hsl(${h + (r() - 0.5) * 12} ${s}% ${l + d}%)`;
  x.fillStyle = col(0); x.fillRect(0, 0, T, T);
  if (modo === 'lastra') for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = col((r() - 0.5) * 9); x.fillRect(i * 96 + 2, j * 96 + 2, 92, 92); }
  for (let i = 0; i < (modo === 'lastra' ? 2500 : 9000); i++) {
    const px = r() * T, py = r() * T;
    x.fillStyle = x.strokeStyle = col((r() - 0.5) * (modo === 'lastra' ? 10 : 30));
    if (modo === 'filo') { x.lineWidth = 1.3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 5, py - 4 - r() * 6); x.stroke(); }
    else { x.beginPath(); x.ellipse(px, py, modo === 'scaglia' ? 5 : modo === 'sasso' ? 3.4 : 1, modo === 'scaglia' ? 2 : modo === 'sasso' ? 2.6 : 1, r() * 3, 0, 7); x.fill(); }
  }
  return texture[elemento] = c;
}

// Riempie le zone disegnate con prato, terra, ghiaia o lastre. La foto sopra, in trasparenza, conserva le ombre.
export function riempi(x, img, L, A, forme) {
  for (const f of forme) {
    const t = f.tipo === 'area' && superficie(f.elemento);
    if (!t) continue;
    x.save();
    x.beginPath();
    f.punti.forEach(([a, b], i) => i ? x.lineTo(a * L, b * A) : x.moveTo(a * L, b * A));
    x.closePath(); x.clip();
    const motivo = x.createPattern(t, 'repeat'), k = Math.max(L, A) / 1600;
    motivo.setTransform(new DOMMatrix().scale(k, k * 0.6)); // schiacciato, perché il terreno si vede di taglio
    x.fillStyle = motivo; x.fillRect(0, 0, L, A);
    x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.45; x.drawImage(img, 0, 0, L, A);
    x.restore();
  }
}
