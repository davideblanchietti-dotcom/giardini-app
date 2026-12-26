// Preventivo in PDF e in Word, sulla carta intestata scelta in Azienda.
import { S } from './stato.js';
import { pieAutomatico, datiTesta, coloreStriscia } from './carta.js';
import { BANDA, pianteBanda, bandaSvg } from './botanica.js';
import { conti, gruppi, completa, totaleRiga, numeroDi, unitaBreve as unita } from './preventivi.js';
import { caricaScript, euro, perCampo, dataIt } from './util.js';

const MM = 72 / 25.4, L = 595.28, A = 841.89, M = 15 * MM; // A4 in punti, margine di 15 mm
const byteDi = async sorgente => typeof sorgente === 'string' ? Uint8Array.from(atob(sorgente.slice(sorgente.indexOf(',') + 1)), c => c.charCodeAt(0)) : new Uint8Array(await sorgente.arrayBuffer());
const righeCliente = p => [p.cliente.nome, p.indirizzo, p.cliente.cf && `C.F. / P.IVA ${p.cliente.cf}`].filter(Boolean);
const righeConti = p => {
  const c = conti(p);
  return [...(p.sconto ? [['Totale voci', euro(c.lordo)], [`Sconto ${perCampo(p.sconto)}%`, '-' + euro(c.sconto)]] : []), ['Imponibile', euro(c.imponibile)],
    ...c.iva.map(i => [`IVA ${perCampo(i.aliquota)}%${c.iva.length > 1 ? ` su ${euro(i.imponibile)}` : ''}`, euro(i.imposta)]), ['TOTALE', euro(c.totale)]];
};
const condizioni = p => [['Note', p.note], ['Pagamento', p.pagamento], ["Validità dell'offerta", `${p.validita} giorni dalla data del preventivo`]].filter(x => x[1]);

// Foto più leggere, altrimenti il file sarebbe troppo grande da inviare.
async function ridotta(blob, lato = 1500) {
  const b = await createImageBitmap(blob), k = Math.min(1, lato / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  b.close();
  return { byte: await byteDi(await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.82))), l: c.width, a: c.height };
}
const dentro = (l, a, maxL, maxA) => { const k = Math.min(maxL / l, maxA / a); return [l * k, a * k]; };

// Per scrivere nei PDF: caratteri ammessi e a capo.
export function strumentiTesto(normale) {
  const noti = new Set(normale.getCharacterSet());
  // I caratteri che il PDF non conosce diventano la lettera più vicina.
  const pulito = s => [...String(s ?? '').replace(/[\t\u00a0\u202f]/g, ' ').replace(/\r/g, '')].map(c => c === '\n' || noti.has(c.codePointAt(0)) ? c : [...c.normalize('NFD')].filter(x => noti.has(x.codePointAt(0))).join('') || '?').join('');

  function aCapo(testo, font, corpo, largo) {
    const righe = [];
    for (const par of pulito(testo).split('\n')) {
      let r = '';
      for (let parola of par.split(' ')) {
        while (font.widthOfTextAtSize(parola, corpo) > largo) { // parole più lunghe della riga
          let n = parola.length;
          while (n > 1 && font.widthOfTextAtSize(parola.slice(0, n), corpo) > largo) n--;
          if (r) { righe.push(r); r = ''; }
          righe.push(parola.slice(0, n)); parola = parola.slice(n);
        }
        const prova = r ? r + ' ' + parola : parola;
        if (font.widthOfTextAtSize(prova, corpo) > largo) { righe.push(r); r = parola; } else r = prova;
      }
      righe.push(r);
    }
    return righe;
  }
  return { pulito, aCapo };
}

// Un PDF sulla carta intestata: prepara fogli e strumenti, poi "scriviCorpo" li usa. f.y è l'altezza a cui si è arrivati.
export async function creaDocumento(titolo, scriviCorpo) {
  await caricaScript('vendor/pdf-lib.min.js');
  const { PDFDocument, StandardFonts, LineCapStyle, rgb } = window.PDFLib;
  const doc = await PDFDocument.create();
  doc.setTitle(titolo); doc.setAuthor(S.azienda.ragione || ''); doc.setLanguage('it-IT');
  const normale = await doc.embedFont(StandardFonts.Helvetica), forte = await doc.embedFont(StandardFonts.HelveticaBold);
  const { pulito, aCapo } = strumentiTesto(normale);
  const esa = h => rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  const primo = esa(S.carta.colore), secondo = esa(S.carta.accento), nero = rgb(0.08, 0.13, 0.1), grigio = rgb(0.35, 0.4, 0.37), bianco = rgb(1, 1, 1);
  const immagine = async src => { const b = await byteDi(src); return src.startsWith('data:image/png') ? doc.embedPng(b) : doc.embedJpg(b); };
  const { carta, immagini } = S, modello = carta.modo === 'modello';
  const img = {};
  for (const k of modello ? ['sfondo'] : ['logo', 'intestazione']) if (immagini[k]) img[k] = await immagine(immagini[k]);

  const pie = modello ? [] : aCapo(carta.pie || pieAutomatico(), normale, 7.5, L - 2 * M);
  const fondo = modello ? carta.margineBasso * MM : 12 * MM + pie.length * 10;
  let pagina, y;
  const scrivi = (t, x, yy, { font = normale, corpo = 9.5, colore = nero, destra = false } = {}) => { const s = pulito(t); pagina.drawText(s, { x: destra ? x - font.widthOfTextAtSize(s, corpo) : x, y: yy, size: corpo, font, color: colore }); };
  function nuovaPagina(prima = false) {
    pagina = doc.addPage([L, A]);
    if (modello) {
      if (img.sfondo) pagina.drawImage(img.sfondo, { x: 0, y: 0, width: L, height: A });
      y = A - carta.margineAlto * MM;
    } else {
      pagina.drawLine({ start: { x: M, y: fondo - 3 }, end: { x: L - M, y: fondo - 3 }, thickness: 1.5, color: secondo });
      pie.forEach((r, i) => scrivi(r, (L - normale.widthOfTextAtSize(r, 7.5)) / 2, fondo - 14 - i * 10, { corpo: 7.5, colore: grigio }));
      y = A - 14 * MM;
      if (prima) intesta();
    }
  }
  function intesta() {
    if (img.intestazione) {
      const [l, a] = dentro(img.intestazione.width, img.intestazione.height, L, 70 * MM);
      pagina.drawImage(img.intestazione, { x: (L - l) / 2, y: A - a, width: l, height: a });
      y = A - a - 22;
      return;
    }
    const { insegna, nome, righe, contatti } = datiTesta(), centro = carta.posizione === 'centro', destra = carta.posizione === 'destra';
    if (insegna) return banda({ insegna, nome, contatti });
    const [ll, la] = img.logo ? dentro(img.logo.width, img.logo.height, 50 * MM, 26 * MM) : [0, 0];
    const alto = y, spazio = ll ? 16 : 0, largo = centro ? L - 2 * M : L - 2 * M - ll - spazio;
    if (ll) pagina.drawImage(img.logo, { x: centro ? (L - ll) / 2 : destra ? L - M - ll : M, y: alto - la, width: ll, height: la });
    const blocchi = [...aCapo(nome, forte, 15, largo).map(t => [t, forte, 15, primo]), ...righe.flatMap(r => aCapo(r, normale, 9, largo)).map(t => [t, normale, 9, grigio])].filter(b => b[0]);
    const h = blocchi.reduce((t, b) => t + b[2] * 1.35, 0);
    let yy = centro ? alto - la - 18 : alto - Math.max(14, (la - h) / 2 + 13);
    for (const [t, font, corpo, colore] of blocchi) {
      const w = font.widthOfTextAtSize(t, corpo);
      scrivi(t, centro ? (L - w) / 2 : destra ? L - M - ll - spazio - w : M + ll + spazio, yy, { font, corpo, colore });
      yy -= corpo * 1.35;
    }
    y = Math.min(alto - la, yy + 6) - 8;
    pagina.drawLine({ start: { x: M, y }, end: { x: L - M, y }, thickness: 3, color: primo });
    y -= 22;
  }
  // Banda a tutta larghezza: logo, insegna e nome davanti alle piante, poi una striscia con i contatti.
  function banda({ insegna, nome, contatti }) {
    const [ll, la] = img.logo ? dentro(img.logo.width, img.logo.height, 36 * MM, 24 * MM) : [0, 0], orlo = ll ? 1.5 * MM : 0, lw = ll + 2 * orlo, lh = la + 2 * orlo;
    const x = M + (ll ? lw + 6 * MM : 0), largo = L - M - x - 50 * MM;
    const stringi = (t, max, min) => { while (max > min && forte.widthOfTextAtSize(pulito(t), max) > largo) max -= 0.5; return max; }; // su una riga sola, se ci sta
    const corpo = stringi(insegna, 28, 18), sotto = stringi(nome, 15, 11);
    const blocchi = [...aCapo(insegna, forte, corpo, largo).map(t => [t, corpo, corpo * 1.15]), ...aCapo(nome, forte, sotto, largo).map(t => [t, sotto, sotto * 1.33])].filter(b => b[0]);
    const h = blocchi.reduce((t, b) => t + b[2], 0), alta = Math.max(h + 14 * MM, 41 * MM), base = A - alta, k = L / BANDA.l;
    pagina.drawRectangle({ x: 0, y: base, width: L, height: alta, color: primo });
    for (const p of pianteBanda()) {
      pagina.drawSvgPath(p.d, { x: 0, y: base + BANDA.a * k, scale: k, borderColor: esa(p.tratto), borderWidth: p.spessore, borderLineCap: LineCapStyle.Round, ...(p.pieno ? { color: esa(p.pieno) } : {}) });
    }
    const s = contatti.length ? 8.5 * MM : 0;
    // Copre i gambi che escono sotto la banda.
    pagina.drawRectangle({ x: 0, y: base - 40 * MM, width: L, height: 40 * MM, color: bianco });
    if (s) {
      pagina.drawRectangle({ x: 0, y: base - s, width: L, height: s, color: esa(coloreStriscia()) });
      let c = 9.5;
      const largoDi = t => normale.widthOfTextAtSize(pulito(t), c);
      while (c > 6 && contatti.reduce((t, r) => t + largoDi(r), 0) + 12 * (contatti.length - 1) > L - 2 * M) c -= 0.5;
      const vuoto = (L - 2 * M - contatti.reduce((t, r) => t + largoDi(r), 0)) / Math.max(1, contatti.length - 1);
      let cx = M;
      for (const r of contatti) { scrivi(r, cx, base - s / 2 - c * 0.35, { corpo: c, colore: primo }); cx += largoDi(r) + vuoto; }
    }
    if (ll) {
      const ly = base + (alta - lh) / 2;
      pagina.drawRectangle({ x: M, y: ly, width: lw, height: lh, color: bianco });
      pagina.drawImage(img.logo, { x: M + orlo, y: ly + orlo, width: ll, height: la });
    }
    let yy = base + (alta + h) / 2;
    for (const [t, c, passo] of blocchi) { yy -= passo; scrivi(t, x, yy + c * 0.27, { font: forte, corpo: c, colore: bianco }); }
    y = base - s - 18;
  }
  const serve = h => { if (y - h < fondo + 6) { nuovaPagina(); return true; } return false; };
  function paragrafo(t, { font = normale, corpo = 9.5, colore = nero, dopo = 6 } = {}) {
    for (const r of aCapo(t, font, corpo, L - 2 * M)) { serve(corpo * 1.4); y -= corpo; scrivi(r, M, y, { font, corpo, colore }); y -= corpo * 0.4; }
    y -= dopo;
  }

  const metti = async (blob, titolo, maxA) => {
    const r = await ridotta(blob), i = await doc.embedJpg(r.byte), [l, a] = dentro(r.l, r.a, L - 2 * M, maxA - 18);
    y -= 12; scrivi(titolo, M, y, { font: forte, corpo: 11, colore: primo }); y -= 6 + a;
    pagina.drawImage(i, { x: (L - l) / 2, y, width: l, height: a });
    y -= 10;
  };
  const f = {
    M, L, fondo, normale, forte, primo, secondo, grigio, bianco, aCapo, scrivi, paragrafo, serve, nuovaPagina, metti,
    immagine: async (blob, lato) => { const r = await ridotta(blob, lato); return { img: await doc.embedJpg(r.byte), l: r.l, a: r.a }; },
    get y() { return y; }, set y(v) { y = v; }, get pagina() { return pagina; },
  };
  nuovaPagina(true);
  await scriviCorpo(f);
  const pagine = doc.getPages();
  if (pagine.length > 1) pagine.forEach((pg, i) => { pagina = pg; scrivi(`${i + 1} di ${pagine.length}`, L - M, modello ? 14 : 12, { destra: true, corpo: 7.5, colore: grigio }); });
  return new Blob([await doc.save()], { type: 'application/pdf' });
}

export const creaPdf = (p, allegati) => creaDocumento(`Preventivo ${numeroDi(p)}`, async f => {
  const { fondo, normale, forte, primo, secondo, grigio, bianco, aCapo, scrivi, paragrafo, serve, nuovaPagina, metti } = f;
  f.y -= 14;
  scrivi(`Preventivo n. ${numeroDi(p)}`, M, f.y, { font: forte, corpo: 17, colore: primo });
  scrivi(dataIt(p.data), L - M, f.y, { destra: true });
  f.y -= 24;
  scrivi('Spettabile cliente', M, f.y, { corpo: 8.5, colore: grigio });
  f.y -= 4;
  righeCliente(p).forEach((r, i) => paragrafo(r, { font: i ? normale : forte, corpo: i ? 9.5 : 11, dopo: 0 }));
  f.y -= 10;
  if (p.oggetto) paragrafo(`Oggetto: ${p.oggetto}`, { font: forte, corpo: 10.5 });
  if (p.premessa) paragrafo(p.premessa);

  const X = { quantita: 355, unita: 361, prezzo: 455, iva: 485, totale: L - M - 4 }; // bordi delle colonne
  const largoVoce = 305 - M;
  const testaTabella = () => {
    f.y -= 18;
    f.pagina.drawRectangle({ x: M, y: f.y, width: L - 2 * M, height: 18, color: primo });
    const s = { font: forte, corpo: 8.5, colore: bianco }, b = f.y + 5.5;
    scrivi('Descrizione', M + 4, b, s); scrivi('Quantità', X.quantita, b, { ...s, destra: true }); scrivi('Prezzo unit.', X.prezzo, b, { ...s, destra: true }); scrivi('IVA', X.iva, b, { ...s, destra: true }); scrivi('Totale', X.totale, b, { ...s, destra: true });
  };
  serve(60);
  testaTabella();
  for (const [g, righe] of gruppi(p)) {
    if (serve(46)) testaTabella();
    f.y -= 16;
    scrivi(g, M + 4, f.y, { font: forte, corpo: 10, colore: primo });
    f.y -= 5;
    for (const r of righe) {
      const testo = aCapo(r.descrizione, normale, 9.5, largoVoce);
      if (serve(Math.min(testo.length * 12.5 + 8, 400))) testaTabella();
      f.y -= 12;
      testo.forEach((t, i) => {
        if (i) { f.y -= 12.5; if (f.y < fondo + 8) { nuovaPagina(); testaTabella(); f.y -= 12; } }
        scrivi(t, M + 4, f.y);
        if (i) return;
        if (r.quantita !== null) { scrivi(perCampo(r.quantita), X.quantita - 26, f.y, { destra: true }); scrivi(unita(r.unita), X.quantita - 22, f.y, { corpo: 8.5, colore: grigio }); }
        if (r.prezzo !== null) scrivi(euro(r.prezzo), X.prezzo, f.y, { destra: true });
        scrivi(`${perCampo(r.iva)}%`, X.iva, f.y, { destra: true, corpo: 8.5, colore: grigio });
        scrivi(completa(r) ? euro(totaleRiga(r)) : 'da definire', X.totale, f.y, { destra: true });
      });
      f.y -= 5;
      f.pagina.drawLine({ start: { x: M, y: f.y }, end: { x: L - M, y: f.y }, thickness: 0.5, color: secondo });
    }
  }
  const totali = righeConti(p);
  serve(totali.length * 16 + 24);
  f.y -= 8;
  for (const [i, [a, b]] of totali.entries()) {
    const ultimo = i === totali.length - 1, s = ultimo ? { font: forte, corpo: 12, colore: primo } : {};
    f.y -= ultimo ? 20 : 15;
    if (ultimo) f.pagina.drawLine({ start: { x: 330, y: f.y + 15 }, end: { x: L - M, y: f.y + 15 }, thickness: 1.5, color: primo });
    scrivi(a, 330, f.y, s); scrivi(b, X.totale, f.y, { ...s, destra: true });
  }
  f.y -= 22;
  for (const [t, x] of condizioni(p)) { serve(34); paragrafo(t, { font: forte, dopo: 1 }); paragrafo(x, { dopo: 8 }); }
  serve(60);
  f.y -= 24;
  scrivi('Data', M, f.y, { colore: grigio }); scrivi("Firma per accettazione", 300, f.y, { colore: grigio });
  f.y -= 26;
  for (const [a, b] of [[M, 200], [300, L - M]]) f.pagina.drawLine({ start: { x: a, y: f.y }, end: { x: b, y: f.y }, thickness: 0.7, color: grigio });

  for (const r of allegati.render) {
    nuovaPagina();
    const nota = p.nota ? aCapo(p.nota, normale, 9, L - 2 * M).length * 13 + 8 : 0, h = (f.y - fondo - nota - 20) / (r.prima ? 2 : 1);
    if (r.prima) await metti(r.prima, 'Prima', h);
    await metti(r.dopo, r.mano ? 'Dopo (fotomontaggio)' : 'Dopo (render)', h);
    if (p.nota) paragrafo(p.nota, { corpo: 9, colore: grigio });
  }
  for (let i = 0; i < allegati.foto.length; i += 2) {
    nuovaPagina();
    const h = (f.y - fondo - 20) / 2;
    for (const [k, f] of allegati.foto.slice(i, i + 2).entries()) await metti(f, `Foto ${i + k + 1}`, h);
  }
});

export async function creaWord(p, allegati) {
  await caricaScript('vendor/docx.min.js');
  const D = window.docx, { carta, immagini } = S, modello = carta.modo === 'modello';
  const primo = carta.colore.slice(1), secondo = carta.accento.slice(1), grigio = '5A665F';
  const PX = 96 / 25.4, largo = 180 * PX; // immagini misurate in pixel a 96 dpi
  const t = (text, o = {}) => new D.TextRun({ text, size: 20, ...o });
  const testo = (s, o = {}, par = {}) => String(s).split('\n').map((r, i, l) => new D.Paragraph({ children: [t(r, o)], spacing: { after: i === l.length - 1 ? 120 : 0 }, ...par }));
  const misure = async src => { const b = await createImageBitmap(new Blob([await byteDi(src)])), m = [b.width, b.height]; b.close(); return m; };
  const immagine = async (src, maxL, maxA, altro = {}) => { const [l, a] = dentro(...await misure(src), maxL, maxA); return new D.ImageRun({ type: src.startsWith('data:image/png') ? 'png' : 'jpg', data: await byteDi(src), transformation: { width: Math.round(l), height: Math.round(a) }, ...altro }); };

  // La banda sta nella testata della prima pagina, così arriva fino ai bordi del foglio.
  async function bandaWord({ insegna, nome, contatti }) {
    const LARGO = 11906, niente = { style: D.BorderStyle.NONE, size: 0, color: 'auto' }, bordi = { top: niente, left: niente, right: niente, bottom: niente };
    const par = (s, o) => new D.Paragraph({ children: [t(s, { bold: true, color: 'FFFFFF', ...o })] });
    const cella = (children, larga, fill, margini, altro) => new D.TableCell({ children, borders: bordi, width: { size: larga, type: D.WidthType.DXA }, verticalAlign: D.VerticalAlign.CENTER, ...(fill ? { shading: { type: D.ShadingType.CLEAR, fill, color: 'auto' } } : {}), margins: { top: 0, bottom: 0, left: 850, right: 850, ...margini }, ...altro });
    const logo = immagini.logo && await suBianco(immagini.logo), a = logo ? 850 + Math.ceil(logo.l * 15) : 0;
    const altaPx = 41 * PX, alta = Math.round(41 * 56.7), b = LARGO - a, riserva = 2835; // a destra il posto delle piante
    const penna = document.createElement('canvas').getContext('2d'), spazio = (b - (logo ? 340 : 850) - 850 - riserva) / 20 - 4;
    // Ogni scritta su una riga: corpo più piccolo se accanto al logo c'è poco spazio.
    const corpo = (s, max, min) => { penna.font = `bold ${max}px Arial`; return Math.max(min, Math.min(max, Math.floor(max * spazio / penna.measureText(s).width))); };
    const scritte = [par(insegna, { size: corpo(insegna, 28, 18) * 2 }), ...(nome ? [par(nome, { size: corpo(nome, 15, 11) * 2 })] : [])];
    const riga = (children, value) => new D.TableRow({ height: { value, rule: D.HeightRule.EXACT }, children });
    // Le celle sono trasparenti: colore e piante stanno in un'immagine dietro, larga quanto il foglio.
    const fondo = new D.ImageRun({ type: 'png', data: await byteDi(await bandaPng()), transformation: { width: Math.round(210 * PX), height: Math.round(altaPx) },
      floating: { behindDocument: true, horizontalPosition: { relative: D.HorizontalPositionRelativeFrom.PAGE, offset: 0 }, verticalPosition: { relative: D.VerticalPositionRelativeFrom.PAGE, offset: 0 } } });
    const celle = [...(logo ? [cella([new D.Paragraph({ children: [await immagine(logo.src, logo.l, 1e4)] })], a, null, { right: 0 })] : []), cella(scritte, b, null, { left: logo ? 340 : 850, right: 850 + riserva })];
    const posti = [{ type: D.TabStopType.CENTER, position: 5103 }, { type: D.TabStopType.RIGHT, position: 10206 }].slice(contatti.length > 2 ? 0 : 1);
    const contattiRiga = riga([cella([new D.Paragraph({ tabStops: posti, children: [t(contatti.join('\t'), { size: 19, color: primo })] })], LARGO, coloreStriscia().slice(1), {}, { columnSpan: celle.length })], 482);
    return new D.Header({ children: [new D.Table({ columnWidths: logo ? [a, b] : [b], width: { size: LARGO, type: D.WidthType.DXA }, indent: { size: -850, type: D.WidthType.DXA }, layout: D.TableLayoutType.FIXED,
      borders: { ...bordi, insideHorizontal: niente, insideVertical: niente }, rows: [riga(celle, alta), ...(contatti.length ? [contattiRiga] : [])] }), new D.Paragraph({ children: [fondo, t('', { size: 12 })] })] });
  }
  async function bandaPng() {
    const i = new Image(), c = document.createElement('canvas');
    c.width = BANDA.l * 3; c.height = BANDA.a * 3;
    i.src = 'data:image/svg+xml,' + encodeURIComponent(bandaSvg(`width="${c.width}" height="${c.height}"`, true));
    await i.decode();
    c.getContext('2d').drawImage(i, 0, 0);
    return c.toDataURL('image/png');
  }
  // Il logo su un riquadro bianco, per leggerlo sopra il colore. l: larghezza in pixel nel documento.
  async function suBianco(src) {
    const b = await createImageBitmap(new Blob([await byteDi(src)])), k = Math.min(36 * PX / b.width, 24 * PX / b.height), orlo = 1.5 * PX / k, c = document.createElement('canvas');
    c.width = Math.round(b.width + 2 * orlo); c.height = Math.round(b.height + 2 * orlo);
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, orlo, orlo);
    b.close();
    return { src: c.toDataURL('image/png'), l: c.width * k };
  }

  let testata, piede, fascia, inizio = [];
  if (modello) {
    if (immagini.sfondo) testata = new D.Header({ children: [new D.Paragraph({ children: [new D.ImageRun({
      type: immagini.sfondo.startsWith('data:image/png') ? 'png' : 'jpg', data: await byteDi(immagini.sfondo), transformation: { width: Math.round(210 * PX), height: Math.round(297 * PX) },
      floating: { behindDocument: true, horizontalPosition: { relative: D.HorizontalPositionRelativeFrom.PAGE, offset: 0 }, verticalPosition: { relative: D.VerticalPositionRelativeFrom.PAGE, offset: 0 } },
    })] })] });
  } else {
    const verso = { sinistra: D.AlignmentType.LEFT, centro: D.AlignmentType.CENTER, destra: D.AlignmentType.RIGHT }[carta.posizione];
    const { insegna, nome, righe, contatti } = datiTesta();
    if (immagini.intestazione) inizio.push(new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [await immagine(immagini.intestazione, largo, 70 * PX)] }));
    else if (insegna) fascia = await bandaWord({ insegna, nome, contatti });
    else {
      if (immagini.logo) inizio.push(new D.Paragraph({ alignment: verso, children: [await immagine(immagini.logo, 50 * PX, 26 * PX)] }));
      if (nome) inizio.push(new D.Paragraph({ alignment: verso, children: [t(nome, { bold: true, size: 30, color: primo })] }));
      righe.forEach(r => inizio.push(new D.Paragraph({ alignment: verso, children: [t(r, { size: 18, color: grigio })] })));
    }
    if (!fascia) inizio.push(new D.Paragraph({ children: [], spacing: { after: 200 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 24, color: primo, space: 4 } } }));
    piede = new D.Footer({ children: (carta.pie || pieAutomatico()).split('\n').map((r, i) => new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [t(r, { size: 15, color: grigio })], ...(i ? {} : { border: { top: { style: D.BorderStyle.SINGLE, size: 12, color: secondo, space: 6 } } }) })) });
  }

  const larghezze = [4700, 1500, 1500, 800, 1700], bordo = { style: D.BorderStyle.SINGLE, size: 4, color: secondo }, nullo = { style: D.BorderStyle.NONE, size: 0, color: 'auto' };
  const bordi = { top: nullo, left: nullo, right: nullo, bottom: bordo };
  const cella = (s, i, o = {}, c = {}) => new D.TableCell({ width: { size: larghezze[i], type: D.WidthType.DXA }, borders: bordi, margins: { top: 60, bottom: 60, left: 80, right: 80 }, children: [new D.Paragraph({ alignment: i ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT, children: [t(s, { size: 19, ...o })] })], ...c });
  const righe = [new D.TableRow({ tableHeader: true, children: ['Descrizione', 'Quantità', 'Prezzo unit.', 'IVA', 'Totale'].map((s, i) => cella(s, i, { bold: true, color: 'FFFFFF' }, { shading: { type: D.ShadingType.CLEAR, fill: primo, color: 'auto' } })) })];
  for (const [g, voci] of gruppi(p)) {
    righe.push(new D.TableRow({ cantSplit: true, children: [cella(g, 0, { bold: true, color: primo }, { columnSpan: 5, width: { size: 10200, type: D.WidthType.DXA } })] }));
    for (const r of voci) righe.push(new D.TableRow({ cantSplit: true, children: [r.descrizione, r.quantita === null ? '' : `${perCampo(r.quantita)} ${unita(r.unita)}`, r.prezzo === null ? '' : euro(r.prezzo), `${perCampo(r.iva)}%`, completa(r) ? euro(totaleRiga(r)) : 'da definire'].map((s, i) => cella(s, i)) }));
  }
  const totali = righeConti(p).map(([a, b], i, l) => new D.Paragraph({ alignment: D.AlignmentType.RIGHT, spacing: { before: i ? 0 : 160, after: i === l.length - 1 ? 240 : 20 }, children: [t(`${a}:  `, i === l.length - 1 ? { bold: true, size: 24, color: primo } : {}), t(b, i === l.length - 1 ? { bold: true, size: 24, color: primo } : {})] }));

  const foto = [], metti = async (blob, titolo, maxA, nuova) => {
    const r = await ridotta(blob), [l, a] = dentro(r.l, r.a, largo, maxA);
    foto.push(new D.Paragraph({ pageBreakBefore: nuova, keepNext: true, spacing: { before: 120, after: 80 }, children: [t(titolo, { bold: true, size: 22, color: primo })] }),
      new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.ImageRun({ type: 'jpg', data: r.byte, transformation: { width: Math.round(l), height: Math.round(a) } })] }));
  };
  const utile = (297 - (modello ? carta.margineAlto + carta.margineBasso : 45) - 40) / 2 * PX;
  for (const r of allegati.render) {
    if (r.prima) await metti(r.prima, 'Prima', utile, true);
    await metti(r.dopo, r.mano ? 'Dopo (fotomontaggio)' : 'Dopo (render)', utile, !r.prima);
    if (p.nota) foto.push(...testo(p.nota, { italics: true, size: 18, color: grigio }, { spacing: { before: 100 } }));
  }
  for (const [i, f] of allegati.foto.entries()) await metti(f, `Foto ${i + 1}`, utile, i % 2 === 0);

  const doc = new D.Document({
    title: `Preventivo ${numeroDi(p)}`, creator: S.azienda.ragione || 'Giardini', styles: { default: { document: { run: { font: 'Arial' } } } },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { left: 850, right: 850, top: modello ? Math.round(carta.margineAlto * 56.7) : 800, bottom: modello ? Math.round(carta.margineBasso * 56.7) : 1100, header: fascia ? 0 : 300, footer: 400 } }, ...(fascia ? { titlePage: true } : {}) },
      ...(testata ? { headers: { default: testata } } : fascia ? { headers: { first: fascia } } : {}), ...(piede ? { footers: { default: piede, first: piede } } : {}),
      children: [...inizio,
        new D.Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: 10200 }], spacing: { after: 160 }, children: [t(`Preventivo n. ${numeroDi(p)}`, { bold: true, size: 34, color: primo }), t(`\t${dataIt(p.data)}`)] }),
        ...righeCliente(p).map((r, i) => new D.Paragraph({ children: [t(r, i ? {} : { bold: true, size: 22 })] })),
        ...(p.oggetto ? testo(`Oggetto: ${p.oggetto}`, { bold: true, size: 21 }, { spacing: { before: 200, after: 120 } }) : []), ...(p.premessa ? testo(p.premessa) : []),
        new D.Table({ columnWidths: larghezze, width: { size: 10200, type: D.WidthType.DXA }, layout: D.TableLayoutType.FIXED, rows: righe }), ...totali,
        ...condizioni(p).flatMap(([a, b]) => [new D.Paragraph({ keepNext: true, children: [t(a, { bold: true })] }), ...testo(b)]),
        new D.Paragraph({ tabStops: [{ type: D.TabStopType.LEFT, position: 5000 }], spacing: { before: 500 }, children: [t('Data ____________________\tFirma per accettazione ____________________')] }), ...foto],
    }],
  });
  return D.Packer.toBlob(doc);
}
