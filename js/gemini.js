// Render con Gemini: prepara le immagini e le istruzioni, chiama Google e tiene il conto della spesa.
import { S, salva } from './stato.js';
import { MODELLI } from './impostazioni.js';
import { ELEMENTI, LAVORI, superficie, quantita, quanto, misuraBreve } from './misure.js';
import { vociListino } from './db.js';
import { tutteLePiante, stessaSpecie } from './piante.js';

// Prezzi in dollari letti a dicembre 2026 su https://aistudio.google.com/docs/pricing
// immagine: per ogni render. entra ed esce: per milione di token.
export const QUALITA = {
  bozza: { nome: 'Bozza veloce', modello: MODELLI.bozza, misura: '1K', immagine: 0.0336, entra: 0.25, esce: 1.5 },
  finale: { nome: 'Finale', modello: MODELLI.finale, misura: '2K', immagine: 0.134, entra: 2, esce: 12 },
  massima: { nome: 'Finale, per la stampa', modello: MODELLI.finale, misura: '4K', immagine: 0.24, entra: 2, esce: 12 },
};
export const STAGIONI = { primavera: 'Primavera', estate: 'Estate', autunno: 'Autunno', inverno: 'Inverno' };
export const MOMENTI = { giorno: 'Giorno', sera: 'Sera, con le luci' };
export const ETA = { subito: 'Appena piantato', anni3: 'Dopo 3 anni' };

const fDollari = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' });
export const dollari = n => fDollari.format(n);
const mese = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const spesa = () => {
  const tutti = Object.values(S.spese.mesi), somma = { n: 0, usd: 0 };
  for (const m of tutti) { somma.n += m.n; somma.usd += m.usd; }
  return { mese: S.spese.mesi[mese()] || { n: 0, usd: 0 }, totale: somma };
};
async function segnaSpesa(q, uso, immagini) {
  const testo = (uso.thoughtsTokenCount || 0) + (uso.candidatesTokensDetails || []).filter(d => d.modality === 'TEXT').reduce((t, d) => t + (d.tokenCount || 0), 0);
  const usd = q.immagine * immagini + ((uso.promptTokenCount || 0) * q.entra + testo * q.esce) / 1e6;
  const m = S.spese.mesi[mese()] ??= { n: 0, usd: 0 };
  m.n += immagini;
  m.usd += usd;
  await salva('spese');
  return usd;
}

// --- Istruzioni ---
const FORMATI = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];
export const formato = r => FORMATI.map(f => { const [a, b] = f.split(':'); return [Math.abs(Math.log(a / b / r)), f]; }).sort((a, b) => a[0] - b[0])[0][1];

async function piante(foto) {
  const voci = new Map((await vociListino()).map(v => [v.id, v])), catalogo = await tutteLePiante(), trovate = new Map();
  for (const m of foto.forme.flatMap(f => f.materiali)) {
    const v = voci.get(m.voce);
    if (v?.categoria === 'piante') trovate.set(m.voce, { voce: v, scheda: catalogo.find(p => stessaSpecie(p, v)) });
  }
  return trovate;
}

export function istruzioni(foto, trovate, { stagione, momento, eta, indicazioni }, riferimenti) {
  const sera = momento === 'sera';
  const zone = foto.forme.map((f, i) => {
    const xs = f.punti.map(p => p[0] * 100), ys = f.punti.map(p => p[1] * 100), t = n => Math.round(n);
    const righe = [`Zona ${i + 1}: ${f.nome || ELEMENTI[f.elemento][0]} (${ELEMENTI[f.elemento][0].toLowerCase()}${f.lavoro ? `, lavoro: ${LAVORI[f.lavoro].toLowerCase()}` : ''}).`,
      `Posizione: da ${t(Math.min(...xs))}% a ${t(Math.max(...xs))}% della larghezza partendo da sinistra, da ${t(Math.min(...ys))}% a ${t(Math.max(...ys))}% dell'altezza partendo dall'alto${f.tipo === 'linea' ? ', lungo la linea disegnata' : ', dentro il contorno disegnato'}.`];
    const misure = [f.lunghezza && `lunghezza reale ${quanto(f.lunghezza, 'm')}`, f.larghezza && `larghezza reale ${quanto(f.larghezza, 'm')}`, f.tipo === 'area' && superficie(f) && `superficie ${misuraBreve(f)}`].filter(Boolean);
    if (misure.length) righe.push(`Misure: ${misure.join(', ')}.`);
    for (const m of f.materiali) {
      const p = trovate.get(m.voce), s = p?.scheda, q = quantita(f, m), nome = `${m.nome}${p?.voce.botanico ? ` (${p.voce.botanico})` : ''}`;
      righe.push(`- ${nome}${q ? `, ${quanto(q, m.unita === 'pezzo' ? 'pezzi' : m.unita)}` : ''}${s ? `; ${{ sempreverde: 'sempreverde', semi: 'semi-sempreverde', caduca: 'foglia caduca' }[s.foglia] || ''}${s.fiori ? `; fiori: ${s.fiori}` : ''}${s.max ? `; altezza da adulta fino a ${quanto(s.max, 'm')}` : ''}` : ''}`);
    }
    return righe.join('\n');
  });
  return `Modificare questa foto mantenendo invariati casa, recinzioni, prospettiva${sera ? '' : ' e luce'}; inserire solo gli elementi e le piante elencati, nelle posizioni indicate, con dimensioni realistiche.

La prima immagine è la foto da modificare.${zone.length ? ' La seconda è la stessa foto con le zone di lavoro colorate e numerate: serve solo a capire le posizioni. Colori, contorni e numeri non devono comparire nel risultato.' : ''}${riferimenti.length ? ` Le altre immagini mostrano solo l'aspetto delle piante, nell'ordine: ${riferimenti.join(', ')}. Non copiarne lo sfondo.` : ''}

${zone.join('\n\n')}

Condizioni:
- Stagione: ${STAGIONI[stagione].toLowerCase()}. Foglie e fiori devono essere quelli di questa stagione per ogni pianta.
- ${eta === 'subito' ? 'Il giardino è appena piantato: piante giovani, della misura venduta in vivaio, con la terra o la pacciamatura visibile tra una e l\'altra.' : 'Il giardino ha tre anni: piante cresciute e più folte, ma non ancora adulte.'}
- ${sera ? 'È sera, dopo il tramonto: il giardino è illuminato solo dalle luci elencate o, se non ce ne sono, da poche luci calde e discrete.' : 'È giorno, con la stessa luce della foto.'}
${indicazioni ? `- Indicazioni in più: ${indicazioni}\n` : ''}
Usa le misure reali per le proporzioni. Lascia com'è tutto ciò che è fuori dalle zone. Il risultato deve sembrare una fotografia vera, con la stessa inquadratura. Non aggiungere persone, scritte o loghi.`;
}

// --- Immagini ---
const inBase64 = blob => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => no(new Error('Non riesco a leggere la foto.'));
  r.readAsDataURL(blob);
});
async function parte(sorgente, lato, sopra) {
  const b = await createImageBitmap(sorgente), k = Math.min(1, lato / Math.max(b.width, b.height));
  const c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const x = c.getContext('2d');
  x.drawImage(b, 0, 0, c.width, c.height);
  b.close();
  sopra?.(x, c.width, c.height);
  return { inlineData: { mimeType: 'image/jpeg', data: await inBase64(await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9))) } };
}
const segnaZone = forme => (x, L, A) => {
  const u = Math.max(L, A) / 1000;
  forme.forEach((f, i) => {
    const p = f.punti.map(([a, b]) => [a * L, b * A]), colore = ELEMENTI[f.elemento][1];
    x.beginPath();
    p.forEach((q, j) => j ? x.lineTo(...q) : x.moveTo(...q));
    if (f.tipo === 'area') { x.closePath(); x.globalAlpha = 0.4; x.fillStyle = colore; x.fill(); x.globalAlpha = 1; }
    x.lineWidth = (f.tipo === 'area' ? 4 : 10) * u; x.strokeStyle = colore; x.stroke();
    const cx = p.reduce((t, q) => t + q[0], 0) / p.length, cy = p.reduce((t, q) => t + q[1], 0) / p.length;
    x.font = `700 ${36 * u}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 8 * u; x.strokeStyle = '#000'; x.strokeText(i + 1, cx, cy); x.fillStyle = '#fff'; x.fillText(i + 1, cx, cy);
  });
};

async function chiama(q, parti, aspetto) {
  if (!navigator.onLine) throw new Error('Sei senza rete. Puoi fare un fotomontaggio a mano oppure riprovare più tardi.');
  let r, d;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${q.modello}:generateContent`, {
      method: 'POST', headers: { 'x-goog-api-key': S.gemini.chiave, 'content-type': 'application/json' }, signal: AbortSignal.timeout(300000),
      body: JSON.stringify({ contents: [{ role: 'user', parts: parti }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: aspetto, imageSize: q.misura } } }),
    });
    d = await r.json();
  } catch { throw new Error('Il render non è arrivato: la rete si è interrotta o Google ha impiegato troppo tempo. Riprova.'); }
  if (!r.ok) {
    const m = String(d?.error?.message || '');
    if (r.status === 429 && /quota|billing|free/i.test(m)) throw new Error('Google non accetta la richiesta: la fatturazione non è attiva oppure hai raggiunto un limite. Controlla in Google AI Studio.');
    if (r.status === 429) throw new Error('Troppe richieste a Google. Riprova tra qualche minuto.');
    if (/billing/i.test(m)) throw new Error('Per i render va attivata la fatturazione in Google AI Studio.');
    if (/api key/i.test(m) || [401, 403].includes(r.status)) throw new Error('Google rifiuta la chiave. Controllala in Azienda, "Render con Gemini".');
    if (r.status === 404) throw new Error('Google non offre più questo modello di render: serve un aggiornamento dell\'app.');
    if (r.status >= 500) throw new Error('Google è sovraccarico in questo momento. Riprova tra poco.');
    throw new Error(`Google ha risposto con un errore (${r.status}). Riprova tra poco.`);
  }
  // Tra le parti possono esserci prove intermedie (thought): vale l'ultima immagine vera.
  const immagine = (d.candidates?.[0]?.content?.parts || []).filter(p => p.inlineData && !p.thought).pop()?.inlineData;
  const costo = await segnaSpesa(q, d.usageMetadata || {}, immagine ? 1 : 0);
  if (!immagine) throw new Error('Google non ha creato l\'immagine per questa richiesta. Cambia le indicazioni o usa un\'altra foto.');
  return { blob: new Blob([Uint8Array.from(atob(immagine.data), c => c.charCodeAt(0))], { type: immagine.mimeType }), costo };
}

export async function creaRender(foto, scelte) {
  const trovate = await piante(foto), riferimenti = [], extra = [];
  // Al massimo 5 foto delle piante, per far riconoscere l'aspetto giusto.
  for (const { voce, scheda } of trovate.values()) {
    const src = scheda && (scheda.foto || scheda.immagine);
    if (!src || extra.length >= 5 || riferimenti.includes(voce.nome)) continue;
    try { extra.push(await parte(await (await fetchImmagine(src)), 600)); riferimenti.push(voce.nome); } catch { /* il render si fa anche senza */ }
  }
  const parti = [{ text: istruzioni(foto, trovate, scelte, riferimenti) }, await parte(foto.blob, 2048)];
  if (foto.forme.length) parti.push(await parte(foto.blob, 1280, segnaZone(foto.forme)));
  return chiama(QUALITA[scelte.qualita], [...parti, ...extra], formato(foto.larghezza / foto.altezza));
}
// Le foto tue sono salvate come testo: si convertono senza passare dalla rete.
async function fetchImmagine(src) {
  if (!src.startsWith('data:')) return (await fetch(src)).blob();
  return new Blob([Uint8Array.from(atob(src.slice(src.indexOf(',') + 1)), c => c.charCodeAt(0))], { type: 'image/jpeg' });
}

export async function correggiRender(foto, render, qualita, testo) {
  return chiama(QUALITA[qualita], [
    { text: `La prima immagine è il render di un giardino da correggere. La seconda è la foto originale del posto.\nModifica il render facendo solo questa correzione: ${testo}\nMantieni invariato tutto il resto: casa, recinzioni, prospettiva, luce, piante e inquadratura. Il risultato deve sembrare una fotografia vera. Non aggiungere scritte.` },
    await parte(render.blob, 2048), await parte(foto.blob, 1536),
  ], formato(render.larghezza / render.altezza));
}
