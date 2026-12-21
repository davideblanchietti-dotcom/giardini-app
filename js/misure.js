// Elementi disegnati sulle foto: tipi, misure e quantità.
import { centesimi } from './util.js';

// colore sulla foto e lavoro proposto
export const ELEMENTI = {
  prato: ['Prato', '#7be36b', 'tappeto'], aiuola: ['Aiuola', '#ff8fc0', 'aiuola'], patio: ['Patio', '#ffb347', 'pavimentazione'],
  vialetto: ['Vialetto', '#ffe66b', 'pavimentazione'], siepe: ['Siepe', '#4fe0c0', 'siepe'], altro: ['Altro', '#8fc7ff', ''],
};
export const LAVORI = { tappeto: 'Tappeto erboso', aiuola: 'Aiuola', pavimentazione: 'Pavimentazione', siepe: 'Siepe', irrigazione: 'Irrigazione', luci: 'Luci' };
// Gruppi del listino proposti per primi quando si sceglie il materiale.
export const GRUPPI = { tappeto: /prato|terra/i, aiuola: /terra|erbacee|arbust|bordur/i, pavimentazione: /paviment|ghiaia|pietra|bordur/i, siepe: /siep|terra/i, irrigazione: /irrig/i, luci: /illumin|luc/i };
export const FORME = { rettangolo: 'Rettangolo', triangolo: 'Triangolo', ellisse: 'Cerchio o ovale', altra: 'Altra forma' };
export const RISCHI = { linee: 'Alberi vicino a linee elettriche', pendenze: 'Pendenze', ristagni: "Ristagni d'acqua", radici: 'Radici vicino ai muri' };
export const SOLE = { sole: 'Pieno sole', mezzombra: "Mezz'ombra", ombra: 'Ombra', misto: 'Diversa da zona a zona' };

const fNumero = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 });
export const quanto = (n, unita) => `${fNumero.format(n)} ${unita}`;

export function superficie(f) {
  const { lunghezza: l, larghezza: w } = f;
  if (f.tipo === 'linea') return l && w ? centesimi(l * w) : null;
  if (f.forma === 'altra') return f.superficie || null;
  if (!l || !w) return null;
  return centesimi(l * w * { rettangolo: 1, triangolo: 0.5, ellisse: Math.PI / 4 }[f.forma]);
}

export function perimetro({ forma, lunghezza: l, larghezza: w }) {
  if (!l || !w) return null;
  if (forma === 'rettangolo') return centesimi(2 * (l + w));
  if (forma === 'ellisse') { const a = l / 2, b = w / 2; return centesimi(Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))); }
  return null;
}

// Quantità ricavata dalle misure. null quando va scritta a mano.
export function quantitaAuto(f, unita) {
  if (unita === 'm²') return superficie(f);
  if (unita === 'm³') { const s = superficie(f); return s && f.spessore ? centesimi(s * f.spessore / 100) : null; }
  if (unita === 'ml') return f.tipo === 'linea' ? f.lunghezza || null : perimetro(f);
  return null;
}
export const quantita = (f, m) => m.quantita ?? quantitaAuto(f, m.unita);

export const misuraBreve = f => {
  if (f.tipo === 'linea') return f.lunghezza ? quanto(f.lunghezza, 'm') : '';
  const s = superficie(f);
  return s ? quanto(s, 'm²') : '';
};
