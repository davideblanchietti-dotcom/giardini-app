// Preventivi: nascono dalle zone misurate, poi si modificano liberamente.
import { S } from './stato.js';
import { cantiere, fotoDi, renderDi, vociListino, preventivi, preventivo, salvaPreventivo, eliminaPreventivo } from './db.js';
import { ricaricoDi, prezzoCliente, UNITA } from './dati.js';
import { LAVORI, RISCHI, superficie, quantita } from './misure.js';
import { scegliVoce } from './foto.js';
import { creaPdf, creaWord } from './documenti.js';
import { $, $$, esc, avviso, chiedi, finestra, salvaFile, numero, perCampo, centesimi, euro, nuovoId, icona, dataIt } from './util.js';

export const STATI = { bozza: 'Bozza', inviato: 'Inviato', accettato: 'Accettato', rifiutato: 'Rifiutato' };
// Ore per m², oppure per metro lineare se la zona è una linea. Si cambiano in "Prezzi e condizioni".
const RESE = { tappeto: 'oreTappeto', aiuola: 'oreAiuola', pavimentazione: 'orePavimentazione', siepe: 'oreSiepe', irrigazione: 'oreIrrigazione', luci: 'oreLuci' };

const BREVI = { pezzo: 'pz', giorno: 'gg', ora: 'h', viaggio: 'viaggi' };
export const unitaBreve = u => BREVI[u] || u;
export const numeroDi = p => `${p.numero}/${p.anno}`;
export const completa = r => r.quantita !== null && r.prezzo !== null;
export const totaleRiga = r => completa(r) ? centesimi(r.quantita * r.prezzo) : 0;
export function conti(p) {
  const lordo = centesimi(p.righe.reduce((t, r) => t + totaleRiga(r), 0)), perIva = {};
  for (const r of p.righe) if (completa(r)) perIva[r.iva] = (perIva[r.iva] || 0) + totaleRiga(r);
  const iva = Object.entries(perIva).map(([a, v]) => { const imponibile = centesimi(v * (1 - p.sconto / 100)); return { aliquota: +a, imponibile, imposta: centesimi(imponibile * a / 100) }; }).sort((a, b) => b.aliquota - a.aliquota);
  const imponibile = centesimi(iva.reduce((t, i) => t + i.imponibile, 0)), imposta = centesimi(iva.reduce((t, i) => t + i.imposta, 0));
  const costo = centesimi(p.righe.reduce((t, r) => t + (completa(r) ? r.quantita * (r.costo || 0) : 0), 0));
  return { lordo, sconto: centesimi(lordo - imponibile), imponibile, iva, imposta, totale: centesimi(imponibile + imposta), costo, margine: centesimi(imponibile - costo) };
}
export const gruppi = p => { const g = new Map(); for (const r of p.righe) g.set(r.gruppo, [...(g.get(r.gruppo) || []), r]); return g; };

export const daVoce = (v, gruppo, quantita) => ({ id: nuovoId(), gruppo, descrizione: `${v.nome}${v.botanico ? ` (${v.botanico})` : ''}`, unita: v.unita, quantita, costo: v.costo, prezzo: prezzoCliente(v), iva: v.iva ?? S.condizioni.iva });

export async function creaPreventivo(cantiereId) {
  const c = await cantiere(cantiereId), foto = await fotoDi(cantiereId), render = await renderDi(cantiereId), voci = await vociListino();
  const perId = new Map(voci.map(v => [v.id, v])), forme = foto.flatMap(f => f.forme).filter(f => !f.doppia);
  const ore = voci.filter(v => v.categoria === 'manodopera' && v.unita === 'ora' && !/progett|sopralluog|potator/i.test(v.nome));
  const operaio = ore.find(v => /specializzat/i.test(v.nome)) || ore[0];
  const righe = [];
  for (const lavoro of [...Object.keys(LAVORI), '']) {
    const zone = forme.filter(f => (f.lavoro || '') === lavoro), gruppo = LAVORI[lavoro] || 'Altri lavori', somme = new Map();
    // Lo stesso materiale in più zone diventa una riga sola.
    for (const f of zone) for (const m of f.materiali) {
      const k = m.voce || m.nome, q = quantita(f, m), s = somme.get(k);
      if (!s) somme.set(k, { m, q }); else s.q = s.q === null || q === null ? null : centesimi(s.q + q);
    }
    for (const { m, q } of somme.values()) {
      const v = perId.get(m.voce);
      righe.push(v ? daVoce(v, gruppo, q) : { id: nuovoId(), gruppo, descrizione: m.nome, unita: m.unita, quantita: q, costo: 0, prezzo: null, iva: S.condizioni.iva });
    }
    if (operaio && zone.length && RESE[lavoro]) {
      const quanto = zone.map(f => f.tipo === 'linea' ? f.lunghezza : superficie(f));
      const n = quanto.some(q => !q) ? null : quanto.reduce((t, q) => t + q, 0) * S.condizioni[RESE[lavoro]];
      if (n !== 0) righe.push({ ...daVoce(operaio, gruppo, n === null ? null : Math.ceil(n * 2) / 2), descrizione: `Manodopera: ${gruppo.toLowerCase()}` });
    }
  }
  const scelti = render.filter(r => r.scelto);
  const conRender = new Set(scelti.map(r => r.foto));
  return salvaNuovo(c, { righe, render: scelti.map(r => r.id), foto: foto.filter(f => f.forme.length && !conRender.has(f.id)).map(f => f.id) });
}

// Un preventivo nuovo con numero, cliente e condizioni già a posto. "campi" porta le righe e ciò che cambia.
export async function salvaNuovo(c, campi) {
  const adesso = Date.now(), anno = new Date().getFullYear();
  const p = {
    id: nuovoId(), cantiere: c.id, numero: Math.max(0, ...(await preventivi()).filter(x => x.anno === anno).map(x => x.numero)) + 1, anno, data: adesso, stato: 'bozza',
    cliente: { ...c.cliente }, indirizzo: c.indirizzo, oggetto: 'Sistemazione del giardino', premessa: '', righe: [], sconto: S.condizioni.sconto, validita: S.condizioni.validita,
    pagamento: S.condizioni.pagamento, note: '', nota: S.condizioni.nota, render: [], foto: [], creato: adesso, aggiornato: adesso, ...campi,
  };
  await salvaPreventivo(p);
  return p;
}

export const rigaPreventivo = p => `<a class="passo" href="#preventivo-${esc(p.id)}"><span><b>N. ${numeroDi(p)}, ${esc(p.cliente.nome)}</b>
  <small>${dataIt(p.data)}, ${euro(conti(p).totale)} IVA inclusa</small></span><em class="stato ${p.stato}">${STATI[p.stato]}</em>${icona('avanti')}</a>`;
export const ordinati = lista => lista.sort((a, b) => b.anno - a.anno || b.numero - a.numero);

let cerca = '', filtro = '';
export async function vistaPreventivi(el) {
  const tutti = ordinati(await preventivi());
  el.innerHTML = `<h1>Preventivi</h1><p>Per farne uno nuovo apri il <a href="#cantieri">cantiere</a> e tocca "Crea il preventivo".</p>
    ${tutti.length ? `<div class="griglia2"><label class="campo"><span>Cerca</span><input id="cerca" type="search" value="${esc(cerca)}" placeholder="Cliente, n." autocomplete="off"></label>
    <label class="campo"><span>Stato</span><select id="stato"><option value="">Tutti</option>${Object.entries(STATI).map(([k, n]) => `<option value="${k}" ${k === filtro ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>` : ''}<div id="elenco"></div>`;
  const elenca = () => {
    const q = cerca.trim().toLowerCase(), l = tutti.filter(p => (!filtro || p.stato === filtro) && `${p.cliente.nome} ${p.indirizzo} ${p.oggetto} ${numeroDi(p)}`.toLowerCase().includes(q));
    $('#elenco', el).innerHTML = l.map(rigaPreventivo).join('') || `<p class="vuoto">${tutti.length ? 'Nessun preventivo trovato.' : 'Non hai ancora preventivi.'}</p>`;
  };
  elenca();
  if (!tutti.length) return;
  $('#cerca', el).oninput = e => { cerca = e.target.value; elenca(); };
  $('#stato', el).onchange = e => { filtro = e.target.value; elenca(); };
}

const giorno = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export async function vistaPreventivo(el, id) {
  const p = id && await preventivo(id);
  if (!p) { el.innerHTML = '<h1>Preventivo non trovato</h1><p><a href="#preventivi">Torna ai preventivi</a></p>'; return; }
  const sito = await cantiere(p.cantiere), foto = await fotoDi(p.cantiere), render = await renderDi(p.cantiere);
  const testo = (k, n, v, attr = '') => `<label class="campo"><span>${n}</span><input data-p="${k}" value="${esc(v)}" autocomplete="off" ${attr}></label>`;
  const area = (k, n, v, righe = 3) => `<label class="campo"><span>${n}</span><textarea data-p="${k}" rows="${righe}">${esc(v)}</textarea></label>`;
  const scelta = (tipo, x, nome) => `<label class="allegato"><img src="${esc(x.miniatura)}" alt=""><span><input type="checkbox" data-${tipo}="${esc(x.id)}" ${p[tipo].includes(x.id) ? 'checked' : ''}> ${nome}</span></label>`;
  el.innerHTML = `<h1 id="titolo"></h1><p id="chi"></p>
    <div id="righe"></div>
    <div class="griglia2"><button id="listino">${icona('piu')} Dal listino</button><button class="secondario" id="libera">${icona('piu')} Voce libera</button></div>
    <div class="griglia2">${testo('sconto', 'Sconto %', perCampo(p.sconto), 'inputmode="decimal"')}<label class="campo"><span>Stato</span><select data-p="stato">${Object.entries(STATI).map(([k, n]) => `<option value="${k}" ${k === p.stato ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <p class="errore" id="errore" role="alert"></p>
    <div id="conti"></div>
    <button class="largo" id="pdf">Prepara il PDF</button><button class="secondario largo" id="word">Scarica in Word</button>
    <details><summary>Numero, data e cliente</summary>
      <div class="griglia2">${testo('numero', 'Numero', p.numero, 'inputmode="numeric"')}<label class="campo"><span>Data</span><input type="date" data-p="data" value="${giorno(p.data)}"></label></div>
      ${testo('cliente.nome', 'Cliente', p.cliente.nome)}${testo('indirizzo', 'Indirizzo del cantiere', p.indirizzo)}${testo('cliente.cf', 'Codice fiscale o P.IVA', p.cliente.cf, 'autocapitalize="characters"')}
      ${testo('cliente.telefono', 'Telefono', p.cliente.telefono, 'type="tel"')}${testo('cliente.email', 'Email', p.cliente.email, 'type="email"')}</details>
    <details><summary>Testi e condizioni</summary>
      ${testo('oggetto', 'Oggetto', p.oggetto)}${area('premessa', 'Introduzione (facoltativa)', p.premessa)}${area('note', 'Note per il cliente (facoltative)', p.note)}
      ${sito && (Object.keys(sito.rischi).length || sito.altriRischi) ? '<button class="secondario largo" id="rischi">Aggiungi alle note i vincoli del sopralluogo</button>' : ''}
      ${area('pagamento', 'Condizioni di pagamento', p.pagamento)}${testo('validita', "Validità dell'offerta (giorni)", p.validita, 'inputmode="numeric"')}${area('nota', 'Nota sui render', p.nota)}</details>
    <details><summary>Foto e render allegati</summary>${render.length || foto.length ? `<p class="aiuto">Per ogni render si allega anche la foto di prima.</p><div class="allegati">
      ${render.map(r => scelta('render', r, r.tipo === 'mano' ? 'Fotomontaggio' : 'Render')).join('')}${foto.map((f, i) => scelta('foto', f, `Foto ${i + 1}`)).join('')}</div>` : '<p>Non ci sono foto in questo cantiere.</p>'}</details>
    <div class="azioni"><button class="secondario" id="duplica">Duplica</button><button class="testo rosso" id="elimina">Elimina preventivo</button></div>
    <p class="aiuto">Le modifiche si salvano da sole sul telefono.</p>`;

  const registra = () => { p.aggiornato = Date.now(); return salvaPreventivo(p).catch(() => avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore')); };
  const testata = () => {
    $('#titolo', el).textContent = `Preventivo ${numeroDi(p)}`;
    $('#chi', el).innerHTML = `${esc(p.cliente.nome)}${p.indirizzo ? `<br>${esc(p.indirizzo)}` : ''}${sito ? `<br><a href="#cantiere-${esc(p.cantiere)}">Apri il cantiere</a>` : ''}`;
  };
  function mostra() {
    const n = p.righe.filter(r => !completa(r)).length;
    $('#righe', el).innerHTML = [...gruppi(p)].map(([g, righe]) => `<h2>${esc(g)}</h2>${righe.map(r => `<button class="voce" data-r="${esc(r.id)}"><span><b>${esc(r.descrizione)}</b><small>${r.quantita === null ? 'Quantità da inserire' : `${perCampo(r.quantita)} ${esc(unitaBreve(r.unita))}`} × ${r.prezzo === null ? 'prezzo da inserire' : euro(r.prezzo)}</small>${completa(r) ? '' : '<em>Da completare</em>'}</span><strong>${completa(r) ? euro(totaleRiga(r)) : ''}<small>IVA ${perCampo(r.iva)}%</small></strong></button>`).join('')}`).join('')
      || '<p class="vuoto">Nessuna voce. Aggiungile dal listino oppure a mano.</p>';
    const c = conti(p), r = (a, b, grande) => `<div class="${grande ? 'grande' : ''}"><dt>${a}</dt><dd>${b}</dd></div>`;
    $('#conti', el).innerHTML = `<dl class="conti">${p.sconto ? r('Totale voci', euro(c.lordo)) + r(`Sconto ${perCampo(p.sconto)}%`, '−' + euro(c.sconto)) : ''}${r('Imponibile', euro(c.imponibile))}${c.iva.map(i => r(`IVA ${perCampo(i.aliquota)}%`, euro(i.imposta))).join('')}${r('Totale', euro(c.totale), true)}</dl>
      ${n ? `<p class="nota gialla">${n === 1 ? 'Una voce non ha' : `${n} voci non hanno`} quantità o prezzo e non ${n === 1 ? 'è' : 'sono'} nel totale.</p>` : ''}
      <details class="solo"><summary>Solo per te: costi e margine</summary><dl>${r('I tuoi costi', euro(c.costo))}${r('Margine', `${euro(c.margine)}${c.costo ? ` (${perCampo(Math.round(c.margine / c.costo * 1000) / 10)}% sui costi)` : ''}`)}</dl><p class="aiuto">Il cliente non li vede, né nel PDF né in Word.</p></details>`;
    $$('[data-r]', el).forEach(b => b.onclick = () => schedaRiga(p, p.righe.find(x => x.id === b.dataset.r), dopo));
  }
  const dopo = () => { registra(); mostra(); };
  testata();
  mostra();

  $$('[data-p]', el).forEach(i => i.addEventListener(i.type === 'date' || i.tagName === 'SELECT' ? 'change' : 'input', async () => {
    const k = i.dataset.p, v = i.value.trim(), err = t => { $('#errore', el).textContent = t; };
    err('');
    if (k === 'sconto') { const n = numero(v) ?? 0; if (!(n >= 0 && n <= 100)) return err('Lo sconto deve essere tra 0 e 100.'); p.sconto = n; }
    else if (k === 'numero' || k === 'validita') {
      const n = numero(v);
      if (!Number.isInteger(n) || n < 1) return;
      p[k] = n;
      if (k === 'numero' && (await preventivi()).some(x => x.id !== p.id && x.numero === n && x.anno === p.anno)) avviso(`Esiste già un preventivo ${numeroDi(p)}: cambia numero.`, 'errore');
    } else if (k === 'data') { if (!v) return; p.data = new Date(v + 'T12:00').getTime(); p.anno = new Date(p.data).getFullYear(); }
    else if (k.startsWith('cliente.')) { if (k === 'cliente.nome' && !v) return; p.cliente[k.slice(8)] = v; }
    else p[k] = v;
    testata();
    dopo();
  }));
  for (const tipo of ['render', 'foto']) $$(`[data-${tipo}]`, el).forEach(i => i.onchange = () => { const x = i.dataset[tipo]; p[tipo] = i.checked ? [...p[tipo], x] : p[tipo].filter(y => y !== x); registra(); });
  $('#listino', el).onclick = () => scegliVoce('', v => { const r = daVoce(v, 'Altri lavori', null); schedaRiga(p, r, dopo, true); }, ['manodopera', 'mezzi', 'materiali', 'piante']);
  $('#libera', el).onclick = () => schedaRiga(p, { id: nuovoId(), gruppo: 'Altri lavori', descrizione: '', unita: 'a corpo', quantita: 1, costo: 0, prezzo: null, iva: S.condizioni.iva }, dopo, true);
  if ($('#rischi', el)) $('#rischi', el).onclick = () => {
    const l = [...Object.entries(sito.rischi).map(([k, r]) => `${RISCHI[k]}${r.nota ? ` (${r.nota})` : ''}`), sito.altriRischi].filter(Boolean);
    const t = $('[data-p=note]', el);
    p.note = t.value = `${p.note ? p.note + '\n' : ''}Vincoli rilevati nel sopralluogo: ${l.join('; ')}.`;
    registra();
    avviso('Aggiunti: rileggi il testo, lo vedrà il cliente');
  };
  $('#duplica', el).onclick = async () => {
    const anno = new Date().getFullYear(), n = Math.max(0, ...(await preventivi()).filter(x => x.anno === anno).map(x => x.numero)) + 1;
    const nuovo = { ...structuredClone(p), id: nuovoId(), numero: n, anno, data: Date.now(), stato: 'bozza', creato: Date.now(), aggiornato: Date.now() };
    await salvaPreventivo(nuovo);
    avviso(`Creato il preventivo ${numeroDi(nuovo)}`);
    location.hash = 'preventivo-' + nuovo.id;
  };
  $('#elimina', el).onclick = async () => {
    if (!await chiedi('Eliminare il preventivo?', `Il preventivo ${numeroDi(p)} sparirà dall'archivio. Non si può annullare.`, 'Elimina', true)) return;
    await eliminaPreventivo(p.id);
    avviso('Preventivo eliminato');
    location.hash = 'preventivi';
  };

  const nomeFile = est => `Preventivo ${p.numero}-${p.anno} ${p.cliente.nome.replace(/[^\p{L}\p{N} ]/gu, '').trim()}.${est}`.replace(/\s+/g, ' ');
  const allegati = () => ({
    render: p.render.map(i => render.find(r => r.id === i)).filter(Boolean).map(r => ({ dopo: r.blob, prima: foto.find(f => f.id === r.foto)?.blob, mano: r.tipo === 'mano' })),
    foto: p.foto.map(i => foto.find(f => f.id === i)).filter(Boolean).map(f => f.blob),
  });
  const prepara = async (b, fai) => {
    if (!p.righe.some(completa)) return avviso('Aggiungi prima almeno una voce con quantità e prezzo.', 'errore');
    const n = p.righe.filter(r => !completa(r)).length;
    if (n && !await chiedi('Ci sono voci da completare', `${n === 1 ? 'Una voce non ha' : `${n} voci non hanno`} quantità o prezzo. Nel documento ${n === 1 ? 'comparirà' : 'compariranno'} senza importo.`, 'Vai avanti')) return;
    const prima = b.textContent;
    b.disabled = true; b.textContent = 'Preparo il documento…';
    try { await fai(); } catch (e) { console.error(e); avviso('Non riesco a creare il documento. Riprova, oppure togli qualche allegato.', 'errore'); }
    b.disabled = false; b.textContent = prima;
  };
  $('#word', el).onclick = e => prepara(e.currentTarget, async () => { if (await salvaFile(nomeFile('docx'), await creaWord(p, allegati()))) avviso('Word salvato: controlla nei Download'); });
  $('#pdf', el).onclick = e => prepara(e.currentTarget, async () => { const blob = await creaPdf(p, allegati()); await anteprima({ blob, nome: nomeFile('pdf'), oggetto: `Preventivo n. ${numeroDi(p)}`, messaggio: `Buongiorno, le invio il preventivo n. ${numeroDi(p)} per: ${p.oggetto}.${S.azienda.ragione ? `\n${S.azienda.ragione}` : ''}`, telefono: p.cliente.telefono, email: p.cliente.email }, () => { if (p.stato === 'bozza') { p.stato = 'inviato'; $('[data-p=stato]', el).value = 'inviato'; registra(); } }); });
}

function schedaRiga(p, r, dopo, nuova = false) {
  const unita = { ...UNITA, [r.unita]: UNITA[r.unita] || r.unita }, aliquote = [...new Set([22, 10, r.iva])];
  const testo = (k, n, attr = '') => `<label class="campo"><span>${n}</span><input name="${k}" value="${esc(typeof r[k] === 'string' ? r[k] : perCampo(r[k]))}" autocomplete="off" ${attr}></label>`;
  const d = finestra(`<form novalidate><h2>${nuova ? 'Nuova voce' : 'Modifica voce'}</h2>
    <label class="campo"><span>Descrizione</span><textarea name="descrizione" rows="2">${esc(r.descrizione)}</textarea></label>
    ${testo('gruppo', 'Gruppo', 'list="gruppi-p"')}<datalist id="gruppi-p">${[...new Set([...gruppi(p).keys(), ...Object.values(LAVORI)])].map(g => `<option value="${esc(g)}">`).join('')}</datalist>
    <div class="griglia2">${testo('quantita', 'Quantità', 'inputmode="decimal"')}<label class="campo"><span>Unità</span><select name="unita">${Object.entries(unita).map(([k, n]) => `<option value="${esc(k)}" ${k === r.unita ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      ${testo('prezzo', 'Prezzo al cliente (€)', 'inputmode="decimal"')}<label class="campo"><span>IVA</span><select name="iva">${aliquote.map(a => `<option value="${a}" ${a === r.iva ? 'selected' : ''}>${perCampo(a)}%</option>`).join('')}</select></label></div>
    ${testo('costo', 'Costo per te (€), non lo vede il cliente', 'inputmode="decimal"')}
    <p class="risultato" id="tot" aria-live="polite"></p><p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div>
    ${nuova ? '' : '<div class="azioni"><button type="button" class="secondario" data-sposta="-1">Sposta su</button><button type="button" class="secondario" data-sposta="1">Sposta giù</button><button type="button" class="testo rosso" id="via">Elimina voce</button></div>'}</form>`, 'grande');
  const f = $('form', d);
  const leggi = () => ({ ...r, descrizione: f.descrizione.value.trim(), gruppo: f.gruppo.value.trim() || 'Altri lavori', unita: f.unita.value, quantita: numero(f.quantita.value), prezzo: numero(f.prezzo.value), costo: numero(f.costo.value) ?? 0, iva: +f.iva.value });
  const aggiorna = () => { const n = leggi(); $('#tot', d).textContent = n.quantita >= 0 && n.prezzo >= 0 && completa(n) ? `Totale: ${euro(totaleRiga(n))} + IVA` : 'Scrivi quantità e prezzo'; };
  f.oninput = aggiorna;
  aggiorna();
  f.onsubmit = e => {
    e.preventDefault();
    const n = leggi(), male = v => v !== null && !(v >= 0);
    const errore = !n.descrizione ? 'Scrivi la descrizione.' : male(n.quantita) ? 'La quantità deve essere un numero, per esempio 12,5.' : male(n.prezzo) || male(n.costo) ? 'Prezzo e costo devono essere numeri, per esempio 18,50.' : '';
    $('.errore', d).textContent = errore;
    if (errore) return;
    if (nuova) p.righe.push(n); else p.righe[p.righe.findIndex(x => x.id === r.id)] = n;
    d.close();
    dopo();
  };
  if (nuova) return;
  $('#via', d).onclick = () => { p.righe = p.righe.filter(x => x.id !== r.id); d.close(); dopo(); avviso('Voce eliminata'); };
  $$('[data-sposta]', d).forEach(b => b.onclick = () => { // scambia con la voce vicina dello stesso gruppo
    const vicine = p.righe.filter(x => x.gruppo === r.gruppo), altra = vicine[vicine.findIndex(x => x.id === r.id) + +b.dataset.sposta];
    if (!altra) return avviso('È già al bordo del gruppo');
    const a = p.righe.findIndex(x => x.id === r.id), z = p.righe.indexOf(altra);
    [p.righe[a], p.righe[z]] = [p.righe[z], p.righe[a]];
    dopo();
    avviso('Voce spostata');
  });
}

// Mostra le pagine vere del PDF, poi si invia o si salva. Vale anche per le fatture.
export async function anteprima({ blob, nome, oggetto, messaggio, telefono, email }, inviato) {
  const pdfjs = await import('../vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
  const doc = await pdfjs.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
  const tel = telefono.replace(/[^\d+]/g, '').replace(/^(\+|00)/, ''), numeroWa = /^3\d{8,9}$/.test(tel) ? '39' + tel : tel;
  const d = finestra(`<h2>${esc(nome)}</h2><div class="azioni"><button id="invia">Invia</button><button class="secondario" id="scarica">Salva PDF</button></div>
    <p class="aiuto">"Invia" apre l'elenco delle app del telefono: scegli WhatsApp o la posta, il PDF è già allegato.</p>
    <div id="pagine"></div>
    <p class="aiuto">Se il PDF non si allega, salvalo e scrivi al cliente da qui: ${[numeroWa && `<a href="https://wa.me/${esc(numeroWa)}?text=${encodeURIComponent(messaggio)}" target="_blank" rel="noopener">WhatsApp</a>`, `<a href="mailto:${esc(encodeURIComponent(email).replace(/%40/g, '@'))}?subject=${encodeURIComponent(oggetto)}&body=${encodeURIComponent(messaggio)}">Email</a>`].filter(Boolean).join(' o ')}.</p>
    <div class="azioni"><button class="secondario" data-chiudi>Chiudi</button></div>`, 'grande');
  d.addEventListener('close', () => doc.destroy());
  const scarica = async () => { if (await salvaFile(nome, blob)) avviso('PDF salvato: controlla nei Download'); };
  $('#scarica', d).onclick = scarica;
  $('#invia', d).onclick = async () => {
    const file = new File([blob], nome, { type: 'application/pdf' });
    if (!navigator.canShare?.({ files: [file] })) return scarica();
    try { await navigator.share({ files: [file], title: nome, text: messaggio }); inviato(); } catch (e) { if (e.name !== 'AbortError') avviso('Invio non riuscito. Salva il PDF e allegalo tu.', 'errore'); }
  };
  for (let i = 1; i <= doc.numPages && d.isConnected; i++) {
    const pagina = await doc.getPage(i), v = pagina.getViewport({ scale: 1.5 }), c = document.createElement('canvas');
    c.width = v.width; c.height = v.height;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', `Pagina ${i}`);
    await pagina.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise;
    $('#pagine', d).append(c);
  }
}
