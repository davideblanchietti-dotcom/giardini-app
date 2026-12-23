// Disegni botanici a linee sottili per la banda della carta intestata, su un riquadro di 794 × 155.
// Ogni disegno è un elenco di tracciati { d, pieno, tratto, spessore }, usato uguale nell'app, nel PDF e nel Word.
import { S } from './stato.js';

export const BANDA = { l: 794, a: 155 };
export const mescola = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

const RAD = Math.PI / 180, n = v => v.toFixed(1);
const verso = (x, y, gradi, r) => [x + Math.cos(gradi * RAD) * r, y + Math.sin(gradi * RAD) * r];
function foglia(x, y, gradi, l, w) {
  const c = Math.cos(gradi * RAD), s = Math.sin(gradi * RAD), p = (a, b) => `${n(x + a * c - b * s)} ${n(y + a * s + b * c)}`;
  return `M${p(0, 0)}C${p(l * 0.25, -w * 0.7)} ${p(l * 0.65, -w * 0.62)} ${p(l, 0)}C${p(l * 0.65, w * 0.62)} ${p(l * 0.25, w * 0.7)} ${p(0, 0)}Z`;
}
const riga = (x, y, gradi, da, a) => `M${verso(x, y, gradi, da).map(n).join(' ')}L${verso(x, y, gradi, a).map(n).join(' ')}`;
const tondo = (x, y, r) => [0, 90, 180, 270].reduce((d, g) => { // quattro curve, che tutti i formati capiscono
  const [a, b] = verso(x, y, g, r), [c, e] = verso(x, y, g + 90, r), k = r * 0.5523, [ax, ay] = verso(a, b, g + 90, k), [cx, cy] = verso(c, e, g, k);
  return `${d || `M${n(a)} ${n(b)}`}C${n(ax)} ${n(ay)} ${n(cx)} ${n(cy)} ${n(c)} ${n(e)}`;
}, '') + 'Z';
// Gambo curvo: tracciato e punto (con direzione) a una certa altezza, da 0 a 1.
const gambo = ([x0, y0, x1, y1, x2, y2]) => ({
  d: `M${x0} ${y0}Q${x1} ${y1} ${x2} ${y2}`,
  a: t => { const u = 1 - t; return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2, Math.atan2(u * (y1 - y0) + t * (y2 - y1), u * (x1 - x0) + t * (x2 - x1)) / RAD]; },
});

export function pianteBanda() {
  const primo = S.carta.colore, tono = k => mescola(primo, '#b5dcae', k);
  const linea = (d, tratto, spessore = 1) => ({ d, tratto, spessore });
  const forma = (d, tratto, spessore = 1) => ({ d, tratto, spessore, pieno: primo }); // il pieno copre le piante dietro
  // Foglie a coppie lungo il gambo, più piccole verso la punta.
  const ramo = (curva, coppie, lunga, larga, apre, colore, nervo) => {
    const g = gambo(curva);
    let foglie = '', nervi = '';
    for (let i = 1; i <= coppie; i++) {
      const t = 0.1 + 0.9 * i / coppie, [x, y, v] = g.a(t), z = lunga * (1 - 0.47 * t);
      for (const b of i === coppie ? [0] : [-apre, apre]) { foglie += foglia(x, y, v + b, z, z * larga); nervi += riga(x, y, v + b, z * 0.06, z * 0.8); }
    }
    return [linea(g.d, colore, 1.1), forma(foglie, colore), linea(nervi, nervo || colore, 0.6)];
  };
  const felce = (curva, coppie, lunga, colore) => {
    const g = gambo(curva);
    let foglie = '';
    for (let i = 1; i <= coppie; i++) {
      const t = 0.1 + 0.9 * i / coppie, [x, y, v] = g.a(t), z = lunga * Math.max(0, Math.sin(Math.PI * Math.min(1, 0.28 + 0.72 * t))) ** 0.8 + 2;
      for (const b of [-62, 62]) foglie += foglia(x, y, v + b * (1 - 0.25 * t), z, z * 0.2 + 1.2);
    }
    return [linea(g.d, colore, 1.1), forma(foglie, colore)];
  };
  const lavanda = (curva, giri, grande, colore) => {
    const g = gambo(curva);
    let fiori = '', foglie = '';
    for (let i = 0; i < giri; i++) {
      const [x, y, v] = g.a(0.58 + 0.42 * i / (giri - 1)), z = grande * (1 - 0.45 * i / (giri - 1));
      for (const b of [-42, 42, 0]) fiori += foglia(x, y, v + b, z, z * 0.62);
    }
    for (const t of [0.12, 0.2, 0.3]) { const [x, y, v] = g.a(t); for (const b of [-28, 28]) foglie += foglia(x, y, v + b, grande * 3.4, grande * 0.42); }
    return [linea(g.d, colore, 1.1), forma(foglie, colore), forma(fiori, colore)];
  };
  const ombrella = (curva, raggio, colore) => {
    const g = gambo(curva), [x, y, v] = g.a(1);
    let raggi = '', semi = '';
    for (let i = -3; i <= 3; i++) {
      const a = v + i * 20, r = raggio * (1 - 0.03 * i * i), [cx, cy] = verso(x, y, a, r);
      raggi += riga(x, y, a, 0, r);
      for (const b of [-50, 0, 50]) { raggi += riga(cx, cy, a + b, 0, raggio * 0.24); semi += tondo(...verso(cx, cy, a + b, raggio * 0.24), 1.4); }
    }
    return [linea(g.d, colore, 1.1), linea(raggi, colore, 0.8), forma(semi, colore, 0.8)];
  };
  const margherita = (curva, raggio, colore) => {
    const g = gambo(curva), [x, y] = g.a(1);
    let petali = '';
    for (let i = 0; i < 12; i++) petali += foglia(x, y, i * 30, raggio, raggio * 0.34);
    const [fx, fy, v] = g.a(0.35);
    return [linea(g.d, colore, 1.1), forma(foglia(fx, fy, v + 35, raggio * 1.5, raggio * 0.4), colore), forma(petali, colore), forma(tondo(x, y, raggio * 0.28), colore)];
  };
  const erba = (x, alta, piega, colore) => linea(`M${x} 160Q${x} ${n(155 - alta * 0.6)} ${x + piega} ${n(155 - alta)}`, colore);

  // Dietro le scritte: appena più chiare del fondo, così il nome si legge anche stampato.
  const velo = tono(0.13), velo2 = tono(0.17);
  const dietro = [
    ...[[14, 62, 9], [34, 88, -8], [168, 70, -10], [196, 104, 12], [214, 58, 14], [262, 82, -9], [286, 116, 10], [330, 66, -12], [352, 96, 11], [398, 74, -8], [424, 118, 12], [452, 64, 10], [488, 92, -10], [512, 70, 12], [532, 104, -8]].map(([x, a, p]) => erba(x, a, p, velo)),
    felce([-8, 170, 18, 95, 52, 44], 16, 24, velo), margherita([232, 165, 236, 90, 226, 34], 17, velo2), lavanda([306, 172, 304, 92, 316, 24], 9, 8, velo),
    ombrella([374, 165, 380, 95, 370, 48], 26, velo2), ramo([470, 175, 440, 110, 462, 26], 8, 32, 0.32, 40, velo), margherita([508, 165, 506, 120, 514, 78], 13, velo2),
  ];
  const davanti = [
    ramo([560, 175, 600, 90, 560, 14], 9, 40, 0.3, 38, tono(0.27)), felce([800, 150, 735, 60, 640, 18], 20, 34, tono(0.27)),
    lavanda([640, 175, 632, 100, 612, 34], 8, 8, tono(0.55)), lavanda([665, 175, 668, 95, 660, 22], 8, 8, tono(0.55)), lavanda([690, 178, 702, 110, 712, 46], 8, 8, tono(0.55)),
    ramo([805, 175, 775, 90, 740, 20], 7, 34, 0.82, 58, tono(0.92), tono(0.55)),
  ];
  return [...dietro, ...davanti].flat();
}

export const bandaSvg = (attr = '', fondo = false) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BANDA.l} ${BANDA.a}" ${attr}>${fondo ? `<path d="M0 0H${BANDA.l}V${BANDA.a}H0Z" fill="${S.carta.colore}"/>` : ''}${pianteBanda().map(p => `<path d="${p.d}" fill="${p.pieno || 'none'}" stroke="${p.tratto}" stroke-width="${p.spessore}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;
