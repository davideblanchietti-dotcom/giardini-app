// Quaderno di campagna: registro dei trattamenti fitosanitari, con PDF ed Excel.
import { S } from './stato.js';
import { cantieri, trattamenti, salvaTrattamento, eliminaTrattamento } from './db.js';
import { quanto } from './misure.js';
import { strumentiTesto } from './documenti.js';
import { $, $$, esc, avviso, chiedi, finestra, salvaFile, caricaScript, numero, perCampo, nuovoId, icona } from './util.js';

// nome, unità per ettaro, quante ne servono per farne una
export const UNITA_PRODOTTO = { ml: ['millilitri (ml)', 'l', 1000], l: ['litri (l)', 'l', 1], g: ['grammi (g)', 'kg', 1000], kg: ['chili (kg)', 'kg', 1] };
export const TESTI = ['ora', 'cantiere', 'cliente', 'luogo', 'coltura', 'prodotto', 'registrazione', 'avversita', 'fase', 'operatore', 'patentino', 'note'];
const OBBLIGHI = { coltura: 'piante trattate', superficie: 'superficie', registrazione: 'numero di registrazione', avversita: 'avversità' };

export const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const giornoIt = g => g.split('-').reverse().join('/');
const mancanti = t => Object.keys(OBBLIGHI).filter(k => !t[k]).map(k => OBBLIGHI[k]);
export const ordinaTrattamenti = l => l.sort((a, b) => b.data.localeCompare(a.data) || b.ora.localeCompare(a.ora) || b.creato - a.creato);
const dose = t => t.superficie ? +(t.quantita / UNITA_PRODOTTO[t.unita][2] / (t.superficie / 10000)).toFixed(3) : null;

export const rigaTrattamento = t => `<button class="voce" data-t="${esc(t.id)}"><span><b>${esc(t.prodotto)}</b><small>${giornoIt(t.data)}${t.cliente ? `, ${esc(t.cliente)}` : ''}</small><small>${esc(t.luogo)}</small>${mancanti(t).length ? '<em>Da completare</em>' : ''}</span><strong>${esc(quanto(t.quantita, t.unita))}</strong></button>`;

let anno = '', cliente = '';
export async function vistaQuaderno(el) {
  const tutti = ordinaTrattamenti(await trattamenti());
  const anni = [...new Set(tutti.map(t => t.data.slice(0, 4)))], clienti = [...new Set(tutti.map(t => t.cliente).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
  if (!anni.includes(anno)) anno = '';
  if (!clienti.includes(cliente)) cliente = '';
  const scelte = (lista, scelto) => lista.map(x => `<option value="${esc(x)}" ${x === scelto ? 'selected' : ''}>${esc(x)}</option>`).join('');
  el.innerHTML = `<h1>Quaderno di campagna</h1><p>Il registro dei prodotti fitosanitari che usi: dove, quando e quanto.</p>
    <button class="largo" id="nuovo">${icona('piu')} Segna un trattamento</button>
    ${tutti.length ? `<div class="griglia2"><label class="campo"><span>Anno</span><select id="anno"><option value="">Tutti</option>${scelte(anni, anno)}</select></label>
      <label class="campo"><span>Cliente</span><select id="cliente"><option value="">Tutti</option>${scelte(clienti, cliente)}</select></label></div>` : ''}
    <div id="elenco"></div>
    ${tutti.length ? `<h2>Scarica il quaderno</h2><p id="quanti"></p><div class="griglia2"><button id="pdf">PDF</button><button class="secondario" id="excel">Excel</button></div>
      <p class="aiuto">Il PDF è pronto da stampare e firmare. Per dare al cliente la sua copia, scegli prima il suo nome qui sopra.</p>` : ''}`;
  const ridisegna = () => vistaQuaderno(el);
  const scelti = () => tutti.filter(t => (!anno || t.data.startsWith(anno)) && (!cliente || t.cliente === cliente));
  const elenca = () => {
    const l = scelti();
    $('#elenco', el).innerHTML = l.map(rigaTrattamento).join('') || `<p class="vuoto">${tutti.length ? 'Nessun trattamento con questi filtri.' : 'Non hai ancora segnato trattamenti.'}</p>`;
    if (tutti.length) $('#quanti', el).textContent = `${l.length === 1 ? 'Un trattamento' : `${l.length} trattamenti`}: ${anno ? `anno ${anno}` : 'tutti gli anni'}, ${cliente || 'tutti i clienti'}.`;
    collegaTrattamenti(el, tutti, ridisegna);
  };
  elenca();
  $('#nuovo', el).onclick = () => schedaTrattamento(null, ridisegna);
  if (!tutti.length) return;
  $('#anno', el).onchange = e => { anno = e.target.value; elenca(); };
  $('#cliente', el).onchange = e => { cliente = e.target.value; elenca(); };
  const scarica = (id, est, crea) => {
    $(id, el).onclick = async e => {
      const b = e.currentTarget, lista = scelti().reverse(); // nel registro si va dal più vecchio al più recente
      if (!lista.length) return avviso('Non ci sono trattamenti con questi filtri.', 'errore');
      const n = lista.filter(t => mancanti(t).length).length;
      if (n && !await chiedi('Ci sono dati da completare', `${n === 1 ? 'A un trattamento mancano' : `A ${n} trattamenti mancano`} dati che il registro richiede. Nel file quelle caselle restano vuote.`, 'Scarica lo stesso')) return;
      const nome = ['Quaderno di campagna', anno, cliente.replace(/[^\p{L}\p{N} ]/gu, '').trim()].filter(Boolean).join(' ').replace(/\s+/g, ' ');
      b.disabled = true;
      try { if (await salvaFile(`${nome}.${est}`, await crea(lista))) avviso('Quaderno salvato: controlla nei Download'); } catch (x) { console.error(x); avviso('Non riesco a creare il file. Riprova.', 'errore'); }
      b.disabled = false;
    };
  };
  scarica('#pdf', 'pdf', creaQuadernoPdf);
  scarica('#excel', 'xlsx', creaQuadernoExcel);
}

export const collegaTrattamenti = (el, lista, dopo) => $$('[data-t]', el).forEach(b => { b.onclick = () => schedaTrattamento(lista.find(t => t.id === b.dataset.t), dopo); });

// t: trattamento da modificare, oppure null. partenza: dati già noti di uno nuovo.
export async function schedaTrattamento(t, dopo, partenza = {}) {
  const passati = ordinaTrattamenti(await trattamenti()), siti = (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato), ultimo = passati[0];
  const v = t || { ...Object.fromEntries(TESTI.map(k => [k, ''])), data: oggi(), quantita: null, unita: 'ml', superficie: null, operatore: ultimo?.operatore || '', patentino: ultimo?.patentino || '', ...partenza };
  const prodotti = new Map();
  for (const p of passati) if (!prodotti.has(p.prodotto.toLowerCase())) prodotti.set(p.prodotto.toLowerCase(), p);
  const testo = (k, n, attr = '', aiuto = '') => `<label class="campo"><span>${n}</span><input name="${k}" value="${esc(typeof v[k] === 'string' ? v[k] : perCampo(v[k]))}" autocomplete="off" ${attr}>${aiuto ? `<small>${aiuto}</small>` : ''}</label>`;
  const elenco = (id, lista) => `<datalist id="${id}">${[...new Set(lista.filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
  const d = finestra(`<form novalidate><h2>${t ? 'Modifica trattamento' : 'Nuovo trattamento'}</h2>
    ${testo('data', 'Data', `type="date" max="${oggi()}"`)}
    ${siti.length ? `<label class="campo"><span>Cantiere</span><select name="cantiere"><option value="">Altro luogo</option>${siti.map(c => `<option value="${esc(c.id)}" ${c.id === v.cantiere ? 'selected' : ''}>${esc([c.cliente.nome, c.indirizzo].filter(Boolean).join(', '))}</option>`).join('')}</select></label>` : ''}
    ${testo('cliente', 'Cliente')}${testo('luogo', 'Luogo', '', 'Indirizzo del giardino')}
    ${testo('prodotto', 'Prodotto', 'list="q-prodotti"', 'Il nome scritto sull\'etichetta')}${elenco('q-prodotti', [...prodotti.values()].map(p => p.prodotto))}
    <div class="griglia2">${testo('quantita', 'Quantità usata', 'inputmode="decimal"')}<label class="campo"><span>Unità</span><select name="unita">${Object.entries(UNITA_PRODOTTO).map(([k, [n]]) => `<option value="${k}" ${k === v.unita ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <p class="aiuto">Conta solo il prodotto, senza l'acqua.</p>
    <h3>Dati richiesti dal registro</h3><p class="aiuto">Puoi salvare e completarli dopo.</p>
    ${testo('registrazione', 'Numero di registrazione', 'inputmode="numeric"', 'È sull\'etichetta, vicino a "Registrazione del Ministero della Salute"')}
    ${testo('coltura', 'Piante trattate', 'list="q-colture"', 'Per esempio prato, siepe di bosso, rose')}${elenco('q-colture', passati.map(p => p.coltura))}
    ${testo('superficie', 'Superficie trattata (m²)', 'inputmode="decimal"')}
    ${testo('avversita', 'Avversità', 'list="q-avversita"', 'Perché hai trattato: per esempio piralide, afidi, oidio')}${elenco('q-avversita', passati.map(p => p.avversita))}
    <details><summary>Altri dati</summary>${testo('operatore', 'Chi ha fatto il trattamento')}${testo('patentino', 'Numero del patentino')}
      ${testo('ora', 'Ora di inizio', 'type="time"')}${testo('fase', 'Fase della pianta', '', 'Per esempio germogliamento o fioritura')}
      <label class="campo"><span>Note</span><textarea name="note" rows="3">${esc(v.note)}</textarea></label></details>
    <p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div>
    ${t ? '<div class="azioni"><button type="button" class="secondario" id="ripeti">Ripeti in un\'altra data</button><button type="button" class="testo rosso" id="via">Elimina</button></div>' : ''}</form>`, 'grande');
  const f = $('form', d);
  if (f.cantiere) f.cantiere.onchange = () => {
    const c = siti.find(x => x.id === f.cantiere.value);
    f.cliente.value = c?.cliente.nome || '';
    f.luogo.value = c?.indirizzo || '';
  };
  // Un prodotto già usato porta con sé numero di registrazione e unità.
  f.prodotto.onchange = () => {
    const p = prodotti.get(f.prodotto.value.trim().toLowerCase());
    if (!p) return;
    f.prodotto.value = p.prodotto;
    f.registrazione.value ||= p.registrazione;
    if (!f.quantita.value) f.unita.value = p.unita;
  };
  f.onsubmit = async e => {
    e.preventDefault();
    const n = { ...v, id: v.id || nuovoId(), ...Object.fromEntries(TESTI.filter(k => f[k]).map(k => [k, f[k].value.trim()])), data: f.data.value, unita: f.unita.value, quantita: numero(f.quantita.value), superficie: numero(f.superficie.value), creato: v.creato || Date.now(), aggiornato: Date.now() };
    const [campo, errore] = !n.data ? ['data', 'Scegli la data.'] : n.data > oggi() ? ['data', 'La data non può essere nel futuro.'] : !n.luogo ? ['luogo', 'Scrivi il luogo del trattamento.'] : !n.prodotto ? ['prodotto', 'Scrivi il nome del prodotto.']
      : !(n.quantita > 0) ? ['quantita', 'Scrivi la quantità usata, per esempio 12,5.'] : n.superficie !== null && !(n.superficie > 0) ? ['superficie', 'La superficie deve essere un numero, per esempio 80.'] : [];
    $('.errore', d).textContent = errore || '';
    if (errore) return f[campo].focus();
    try { await salvaTrattamento(n); } catch { return avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); }
    d.close();
    avviso('Trattamento salvato');
    dopo();
  };
  if (!t) return;
  $('#ripeti', d).onclick = () => { const { id, creato, aggiornato, ...resto } = t; d.close(); schedaTrattamento(null, dopo, { ...resto, data: oggi(), ora: '' }); };
  $('#via', d).onclick = async () => {
    if (!await chiedi('Eliminare il trattamento?', 'Il registro va conservato per almeno tre anni: elimina solo ciò che hai segnato per errore. Non si può annullare.', 'Elimina', true)) return;
    try { await eliminaTrattamento(t.id); } catch { return avviso('Non riesco a eliminare. Riprova.', 'errore'); }
    d.close();
    avviso('Trattamento eliminato');
    dopo();
  };
}

const COLONNE_EXCEL = [
  ['Data', 12, t => new Date(t.data + 'T00:00Z')], ['Ora di inizio', 12, t => t.ora], ['Cliente', 26, t => t.cliente], ['Luogo', 36, t => t.luogo], ['Piante trattate', 24, t => t.coltura],
  ['Superficie (m²)', 15, t => t.superficie], ['Superficie (ha)', 15, t => t.superficie && t.superficie / 10000], ['Prodotto', 26, t => t.prodotto], ['N. registrazione', 16, t => t.registrazione],
  ['Quantità', 11, t => t.quantita], ['Unità', 8, t => t.unita], ['Dose per ettaro', 15, dose], ['Unità della dose', 16, t => t.superficie ? `${UNITA_PRODOTTO[t.unita][1]}/ha` : ''],
  ['Avversità', 24, t => t.avversita], ['Fase della pianta', 20, t => t.fase], ['Operatore', 24, t => t.operatore], ['N. patentino', 16, t => t.patentino], ['Note', 36, t => t.note],
];
export async function creaQuadernoExcel(lista) {
  await caricaScript('vendor/exceljs.min.js');
  const wb = new ExcelJS.Workbook(), f = wb.addWorksheet('Trattamenti', { views: [{ state: 'frozen', ySplit: 1 }] });
  f.columns = COLONNE_EXCEL.map(([header, width]) => ({ header, width }));
  lista.forEach(t => f.addRow(COLONNE_EXCEL.map(c => c[2](t) ?? '')));
  f.getColumn(1).numFmt = 'dd/mm/yyyy';
  const a = S.azienda, z = wb.addWorksheet('Azienda');
  z.columns = [{ width: 22 }, { width: 50 }];
  z.addRows([['Ragione sociale', a.ragione], ['Partita IVA', a.piva], ['Codice fiscale', a.cf], ['Indirizzo', sede()], ['Telefono', a.telefono], ['Email', a.email]]);
  z.getColumn(1).font = { bold: true };
  f.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  f.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF14452F' } };
  f.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLONNE_EXCEL.length } };
  return new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const sede = () => { const a = S.azienda; return [a.indirizzo, [a.cap, a.comune, a.provincia && `(${a.provincia})`].filter(Boolean).join(' ')].filter(Boolean).join(', '); };

const COLONNE_PDF = [
  ['Data', 56, t => [giornoIt(t.data), t.ora && `ore ${t.ora}`]], ['Cliente e luogo', 150, t => [t.cliente, t.luogo]],
  ['Piante e superficie', 112, t => [t.coltura, t.superficie && quanto(t.superficie, 'm²'), t.fase]], ['Prodotto', 128, t => [t.prodotto, t.registrazione && `Reg. n. ${t.registrazione}`]],
  ['Quantità', 66, t => [quanto(t.quantita, t.unita), t.superficie && `${perCampo(dose(t))} ${UNITA_PRODOTTO[t.unita][1]}/ha`]], ['Avversità', 84, t => [t.avversita]],
  ['Operatore', 92, t => [t.operatore, t.patentino && `Patentino ${t.patentino}`]], ['Note', 93.89, t => [t.note]],
];
export async function creaQuadernoPdf(lista) {
  await caricaScript('vendor/pdf-lib.min.js');
  const { PDFDocument, StandardFonts, rgb } = window.PDFLib, L = 841.89, A = 595.28, M = 30, FONDO = 34;
  const doc = await PDFDocument.create();
  doc.setTitle('Quaderno di campagna'); doc.setAuthor(S.azienda.ragione || ''); doc.setLanguage('it-IT');
  const normale = await doc.embedFont(StandardFonts.Helvetica), forte = await doc.embedFont(StandardFonts.HelveticaBold), { pulito, aCapo } = strumentiTesto(normale);
  const verde = rgb(0.08, 0.27, 0.18), nero = rgb(0.08, 0.13, 0.1), grigio = rgb(0.35, 0.4, 0.37), linea = rgb(0.68, 0.73, 0.7);
  let pagina, y;
  const scrivi = (t, x, yy, size = 8.5, font = normale, color = nero) => pagina.drawText(pulito(t), { x, y: yy, size, font, color });
  const nuovaPagina = () => { pagina = doc.addPage([L, A]); y = A - M; };
  const testata = () => {
    y -= 18;
    pagina.drawRectangle({ x: M, y, width: L - 2 * M, height: 18, color: verde });
    let x = M;
    for (const [n, l] of COLONNE_PDF) { scrivi(n, x + 4, y + 5.5, 8.5, forte, rgb(1, 1, 1)); x += l; }
  };
  nuovaPagina();
  const a = S.azienda, anni = [lista[0].data.slice(0, 4), lista.at(-1).data.slice(0, 4)], nomi = [...new Set(lista.map(t => t.cliente))];
  y -= 16; scrivi(`Quaderno di campagna ${anni[0] === anni[1] ? anni[0] : `${anni[0]}-${anni[1]}`}`, M, y, 17, forte, verde);
  y -= 15; scrivi('Registro dei trattamenti con prodotti fitosanitari', M, y, 10, normale, grigio);
  y -= 8;
  for (const r of [[a.ragione, a.piva && `P.IVA ${a.piva}`, a.cf && a.cf !== a.piva && `C.F. ${a.cf}`].filter(Boolean).join(' · '), [sede(), a.telefono, a.email].filter(Boolean).join(' · '), nomi.length === 1 && nomi[0] && `Cliente: ${nomi[0]}`].filter(Boolean))
    for (const t of aCapo(r, normale, 9.5, L - 2 * M)) { y -= 13; scrivi(t, M, y, 9.5); }
  y -= 12;
  testata();
  for (const t of lista) {
    const celle = COLONNE_PDF.map(([, l, dati]) => dati(t).filter(Boolean).flatMap((r, i) => aCapo(r, normale, 8.5, l - 8).map(s => [s, i ? grigio : nero])));
    const righe = Math.max(...celle.map(c => c.length));
    if (y - Math.min(righe * 11 + 9, 300) < FONDO) { nuovaPagina(); testata(); }
    y -= 3;
    for (let i = 0; i < righe; i++) { // riga per riga, così anche una nota lunghissima passa alla pagina dopo
      if (y - 11 < FONDO) { nuovaPagina(); testata(); y -= 3; }
      y -= 11;
      let x = M;
      for (const [k, [, l]] of COLONNE_PDF.entries()) { if (celle[k][i]) scrivi(celle[k][i][0], x + 4, y, 8.5, normale, celle[k][i][1]); x += l; }
    }
    y -= 6;
    pagina.drawLine({ start: { x: M, y }, end: { x: L - M, y }, thickness: 0.5, color: linea });
  }
  if (y - 66 < FONDO) nuovaPagina();
  y -= 28;
  for (const [t, x, l] of [['Data', M, 130], ['Firma di chi ha fatto i trattamenti', 210, 260], ['Firma del cliente o del titolare', 520, 260]]) {
    scrivi(t, x, y, 9, normale, grigio);
    pagina.drawLine({ start: { x, y: y - 30 }, end: { x: x + l, y: y - 30 }, thickness: 0.7, color: grigio });
  }
  const pagine = doc.getPages();
  pagine.forEach((p, i) => { pagina = p; scrivi(`Pagina ${i + 1} di ${pagine.length}`, M, 16, 7.5, normale, grigio); });
  return new Blob([await doc.save()], { type: 'application/pdf' });
}
