// Foglio A4 su carta intestata. Lo stesso foglio servirà per i preventivi.
import { S } from './stato.js';
import { esc } from './util.js';

export const pieAutomatico = () => {
  const a = S.azienda;
  return [a.ragione, [a.indirizzo, [a.cap, a.comune, a.provincia && `(${a.provincia})`].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    a.piva && `P.IVA ${a.piva}`, a.cf && a.cf !== a.piva && `C.F. ${a.cf}`, a.telefono && `Tel. ${a.telefono}`, a.email, a.pec && `PEC ${a.pec}`, a.iban && `IBAN ${a.iban}`].filter(Boolean).join(' · ');
};

// Nome e contatti in testa ai preventivi. Con l'insegna diventano una banda colorata su due righe.
export const datiTesta = () => {
  const { carta: c, azienda: a } = S, insegna = (c.insegna || '').trim(), dove = [a.indirizzo, a.comune].filter(Boolean).join(', ');
  return { insegna, nome: (insegna && (c.sotto || '').trim()) || a.ragione, righe: [dove, [a.telefono, a.email].filter(Boolean).join(' · ')].filter(Boolean), contatti: [dove, a.telefono, a.email].filter(Boolean) };
};

const mescola = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export const coloriBanda = () => { const c = S.carta.colore; return { striscia: mescola(c, '#ffffff', 0.88), scure: mescola(c, '#8fd08a', 0.28), chiare: mescola(c, '#8fd08a', 0.6) }; };

// Rametti della banda, in un riquadro di 300 × 165: escono dai bordi in alto, in basso e a destra.
export const RAMETTI = { l: 300, a: 165 };
export function rametti() {
  const { scure, chiare } = coloriBanda(), n = v => v.toFixed(1);
  const foglia = (x, y, gradi, k) => {
    const c = Math.cos(gradi) * k, s = Math.sin(gradi) * k, p = (a, b) => `${n(x + a * c - b * s)} ${n(y + a * s + b * c)}`;
    return `M${p(0, 0)}C${p(10, -14)} ${p(34, -16)} ${p(52, 0)}C${p(34, 16)} ${p(10, 14)} ${p(0, 0)}Z`;
  };
  const ramo = (x0, y0, x1, y1, x2, y2, quante, grande, colore) => {
    let foglie = '';
    for (let i = 1; i <= quante; i++) {
      const t = i / quante, u = 1 - t, x = u * u * x0 + 2 * u * t * x1 + t * t * x2, y = u * u * y0 + 2 * u * t * y1 + t * t * y2;
      const verso = Math.atan2(u * (y1 - y0) + t * (y2 - y1), u * (x1 - x0) + t * (x2 - x1)), k = grande * (1 - 0.45 * t);
      foglie += i === quante ? foglia(x, y, verso, k) : foglia(x, y, verso - 0.84, k) + foglia(x, y, verso + 0.84, k);
    }
    return { colore, foglie, gambo: `M${x0} ${y0}Q${x1} ${y1} ${x2} ${y2}` };
  };
  return [ramo(300, 175, 215, 120, 110, 40, 6, 1.15, scure), ramo(310, 120, 260, 60, 225, -5, 5, 0.95, chiare)];
}
export const ramettiSvg = (attr = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${RAMETTI.l} ${RAMETTI.a}" ${attr}>${rametti().map(r => `<path d="${r.gambo}" fill="none" stroke="${r.colore}" stroke-width="2.5"/><path d="${r.foglie}" fill="${r.colore}"/>`).join('')}</svg>`;

export function foglio(contenuto) {
  const { carta: c, immagini: i } = S, { insegna, nome, righe, contatti } = datiTesta();
  const stile = `--primo:${esc(c.colore)};--secondo:${esc(c.accento)}`;
  if (c.modo === 'modello') {
    return `<div class="foglio-cornice"><div class="foglio" style="${stile}">
      ${i.sfondo ? `<img class="f-sfondo" src="${esc(i.sfondo)}" alt="">` : ''}
      <div class="f-corpo" style="padding-top:calc(var(--mm)*${+c.margineAlto});padding-bottom:calc(var(--mm)*${+c.margineBasso})">${contenuto}</div></div></div>`;
  }
  const testa = i.intestazione ? `<img class="f-intestazione" src="${esc(i.intestazione)}" alt="">` : insegna ? `
    <div class="f-banda">${ramettiSvg('aria-hidden="true"')}${i.logo ? `<img src="${esc(i.logo)}" alt="">` : ''}<div><b>${esc(insegna)}</b><strong>${esc(nome)}</strong></div></div>
    ${contatti.length ? `<div class="f-striscia" style="background:${coloriBanda().striscia}">${contatti.map(r => `<span>${esc(r)}</span>`).join('')}</div>` : ''}` : `
    <div class="f-testa ${esc(c.posizione)}">${i.logo ? `<img src="${esc(i.logo)}" alt="">` : ''}
      <div><b>${esc(nome || 'La tua azienda')}</b>${righe.map(r => `<span>${esc(r)}</span>`).join('')}</div></div>`;
  return `<div class="foglio-cornice"><div class="foglio" style="${stile}">${testa}
    <div class="f-corpo">${contenuto}</div><div class="f-pie">${esc(c.pie || pieAutomatico())}</div></div></div>`;
}

export const contenutoDiProva = () => `
  <h4>Preventivo n. 1</h4><p>Gentile cliente, ecco la nostra proposta per il suo giardino.</p>
  <table><tr><th>Voce</th><th>Quantità</th><th>Totale</th></tr>
  <tr><td>Prato in rotoli</td><td>80 m²</td><td>550,40 €</td></tr><tr><td>Lavanda</td><td>24 pezzi</td><td>117,60 €</td></tr></table>
  <p><b>Validità dell'offerta:</b> ${esc(S.condizioni.validita)} giorni</p><p><b>Pagamento:</b> ${esc(S.condizioni.pagamento)}</p><p><i>${esc(S.condizioni.nota)}</i></p>`;

// Prima pagina di un PDF trasformata in immagine di sfondo.
export async function pdfInImmagine(file) {
  const pdfjs = await import('../vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    const pagina = await doc.getPage(1);
    const v = pagina.getViewport({ scale: 1654 / pagina.getViewport({ scale: 1 }).width });
    const c = document.createElement('canvas');
    c.width = v.width; c.height = v.height;
    await pagina.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise;
    return c.toDataURL('image/jpeg', 0.9);
  } catch (e) {
    throw new Error(e?.name === 'PasswordException' ? 'Il PDF è protetto da password: togli la password e riprova.' : 'Non riesco ad aprire questo PDF. Prova con un\'immagine JPG o PNG.');
  } finally { doc?.destroy(); }
}
