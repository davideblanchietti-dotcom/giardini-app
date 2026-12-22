import { S, salva } from './stato.js';
import { vociListino, salvaVoci, eliminaVoce, aggiornaListino, sostituisciListino } from './db.js';
import { CATEGORIE, UNITA, ricaricoDi, prezzoCliente, listinoIniziale } from './dati.js';
import { $, $$, esc, euro, centesimi, numero, perCampo, nuovoId, avviso, finestra, chiedi, salvaFile, scegliFile, icona } from './util.js';

let categoria = 'manodopera', cerca = '', soloDaVerificare = false, mostrate = 150;
const ordina = (a, b) => a.gruppo.localeCompare(b.gruppo, 'it') || a.nome.localeCompare(b.nome, 'it');

export async function vistaListino(el) {
  const voci = await vociListino();
  if (!voci.length) return listinoVuoto(el);
  const daVerificare = voci.filter(v => v.daVerificare).length;
  el.innerHTML = `
    <h1>Listino</h1>
    ${daVerificare ? `<p class="nota gialla">${daVerificare === 1 ? 'Una voce ha un prezzo indicativo' : `${daVerificare} voci hanno prezzi indicativi`}. Tocca una voce per mettere il tuo prezzo.</p>` : ''}
    <div class="categorie">${Object.entries(CATEGORIE).map(([k, n]) =>
      `<button data-cat="${k}" aria-pressed="${k === categoria}">${n}<small>${voci.filter(v => v.categoria === k).length}</small></button>`).join('')}</div>
    <label class="campo" for="cerca"><span>Cerca in tutto il listino</span><input id="cerca" type="search" value="${esc(cerca)}" autocomplete="off"></label>
    ${daVerificare ? `<label class="spunta"><input id="solo" type="checkbox" ${soloDaVerificare ? 'checked' : ''}> Mostra solo i prezzi da verificare</label>` : ''}
    <button class="largo" id="nuova">${icona('piu')} Nuova voce</button>
    <div id="elenco"></div>
    <button class="secondario largo" id="ritocca">Alza o abbassa i prezzi</button>
    <h2>Excel e CSV</h2>
    <p>Esporta il listino, modificalo al computer e importalo di nuovo. Puoi importare anche un tuo file.</p>
    <div class="griglia2">
      <button class="secondario" id="importa">Importa file</button>
      <button class="secondario" id="esporta">Esporta Excel</button>
      <button class="secondario" id="esportacsv">Esporta CSV</button>
    </div>`;

  const elenca = () => {
    const q = cerca.trim().toLowerCase();
    const trovate = voci.filter(v => (q ? `${v.nome} ${v.botanico} ${v.gruppo}`.toLowerCase().includes(q) : v.categoria === categoria)
      && (!soloDaVerificare || v.daVerificare)).sort(ordina);
    $$('[data-cat]', el).forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.cat === categoria));
    let gruppo = null, html = '';
    for (const v of trovate.slice(0, mostrate)) {
      if (v.gruppo !== gruppo) { html += `<h3>${esc(v.gruppo || 'Senza gruppo')}</h3>`; gruppo = v.gruppo; }
      html += `<button class="voce" data-id="${esc(v.id)}"><span><b>${esc(v.nome)}</b>
        ${v.botanico ? `<i>${esc(v.botanico)}</i>` : ''}<small>Costo ${euro(v.costo)} + ${perCampo(ricaricoDi(v))}%</small>
        ${v.daVerificare ? '<em>Da verificare</em>' : ''}</span>
        <strong>${euro(prezzoCliente(v))}<small>al cliente / ${esc(v.unita)}</small></strong></button>`;
    }
    if (trovate.length > mostrate) html += `<button class="secondario largo" id="altre">Mostra altre voci (${trovate.length - mostrate})</button>`;
    $('#elenco', el).innerHTML = html || '<p class="vuoto">Nessuna voce trovata.</p>';
  };
  elenca();

  $$('[data-cat]', el).forEach(b => b.onclick = () => { categoria = b.dataset.cat; cerca = $('#cerca', el).value = ''; mostrate = 150; elenca(); });
  $('#cerca', el).oninput = e => { cerca = e.target.value; mostrate = 150; elenca(); };
  if ($('#solo', el)) $('#solo', el).onchange = e => { soloDaVerificare = e.target.checked; elenca(); };
  else soloDaVerificare = false;
  $('#elenco', el).onclick = e => {
    if (e.target.closest('#altre')) { mostrate += 150; return elenca(); }
    const b = e.target.closest('[data-id]');
    if (b) modificaVoce(voci.find(v => v.id === b.dataset.id), voci, () => ridisegna(el));
  };
  $('#nuova', el).onclick = () => modificaVoce(null, voci, () => ridisegna(el));
  $('#ritocca', el).onclick = () => ritocca(voci, () => ridisegna(el));
  $('#importa', el).onclick = () => importa(voci, () => ridisegna(el));
  $('#esporta', el).onclick = () => esporta(voci, 'xlsx');
  $('#esportacsv', el).onclick = () => esporta(voci, 'csv');
}

async function ridisegna(el) {
  const y = scrollY;
  await vistaListino(el);
  scrollTo(0, y);
}

export function listinoVuoto(el, dopo = () => vistaListino(el)) {
  el.innerHTML = `<h1>Listino</h1>
    <p>Il listino è vuoto. Come vuoi cominciare?</p>
    <button class="scelta" id="esempi"><b>Parti da un listino pronto</b><span>Voci già divise per categoria, con prezzi indicativi da correggere.</span></button>
    <button class="scelta" id="daFile"><b>Importa il tuo file Excel o CSV</b><span>Scegli tu a cosa corrisponde ogni colonna.</span></button>
    <button class="scelta" id="aMano"><b>Aggiungi le voci a mano</b><span>Parti da zero.</span></button>`;
  $('#esempi', el).onclick = async () => { await salvaVoci(listinoIniziale()); avviso('Listino caricato: controlla i prezzi'); dopo(); };
  $('#daFile', el).onclick = () => importa([], dopo);
  $('#aMano', el).onclick = () => modificaVoce(null, [], dopo);
}

const opzioni = (coppie, scelto) => coppie.map(([k, n]) => `<option value="${esc(k)}" ${String(k) === String(scelto ?? '') ? 'selected' : ''}>${esc(n)}</option>`).join('');

export function modificaVoce(voce, voci, dopo, modello = {}) {
  const v = voce || { categoria, gruppo: '', nome: '', botanico: '', unita: categoria === 'manodopera' ? 'ora' : categoria === 'mezzi' ? 'giorno' : 'pezzo', costo: null, ricarico: null, iva: null, note: '', ...modello };
  const unita = { ...UNITA, ...(UNITA[v.unita] ? {} : { [v.unita]: v.unita }) };
  const aliquote = [['', `Predefinita (${perCampo(S.condizioni.iva)}%)`], [22, '22%'], [10, '10%']];
  if (v.iva != null && ![10, 22].includes(v.iva)) aliquote.push([v.iva, `${perCampo(v.iva)}%`]);
  const d = finestra(`<form method="dialog" novalidate>
    <h2>${voce ? 'Modifica voce' : 'Nuova voce'}</h2>
    <label class="campo"><span>Nome</span><input name="nome" value="${esc(v.nome)}" autocomplete="off"></label>
    <label class="campo"><span>Categoria</span><select name="categoria">${opzioni(Object.entries(CATEGORIE), v.categoria)}</select></label>
    <label class="campo" data-pianta><span>Nome botanico</span><input name="botanico" value="${esc(v.botanico)}" autocomplete="off"></label>
    <label class="campo"><span>Gruppo</span><input name="gruppo" value="${esc(v.gruppo)}" list="gruppi" autocomplete="off"></label>
    <datalist id="gruppi">${[...new Set(voci.map(x => x.gruppo).filter(Boolean))].map(g => `<option value="${esc(g)}">`).join('')}</datalist>
    <div class="griglia2">
      <label class="campo"><span>Costo per te, senza IVA (€)</span><input name="costo" inputmode="decimal" value="${perCampo(v.costo)}"></label>
      <label class="campo"><span>Unità di misura</span><select name="unita">${opzioni(Object.entries(unita), v.unita)}</select></label>
      <label class="campo"><span>Ricarico %</span><input name="ricarico" inputmode="decimal" value="${perCampo(v.ricarico)}"></label>
      <label class="campo"><span>IVA</span><select name="iva">${opzioni(aliquote, v.iva)}</select></label>
    </div>
    <p class="aiuto" id="spiega"></p>
    <label class="campo"><span>Note</span><textarea name="note" rows="2">${esc(v.note)}</textarea></label>
    <p class="risultato" id="prezzo" aria-live="polite"></p>
    <p class="errore" id="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div>
    ${voce ? '<button type="button" class="testo rosso" id="elimina">Elimina questa voce</button>' : ''}
  </form>`, 'grande');
  const f = $('form', d);
  const leggiVoce = () => ({
    ...v, id: v.id || nuovoId(), nome: f.nome.value.trim(), categoria: f.categoria.value, gruppo: f.gruppo.value.trim(),
    botanico: f.categoria.value === 'piante' ? f.botanico.value.trim() : '', unita: f.unita.value,
    costo: numero(f.costo.value), ricarico: numero(f.ricarico.value), iva: f.iva.value === '' ? null : Number(f.iva.value),
    note: f.note.value.trim(), daVerificare: modello.costo != null && numero(f.costo.value) === modello.costo, // stima lasciata com'era
  });
  const aggiorna = () => {
    const n = leggiVoce();
    $('[data-pianta]', d).hidden = n.categoria !== 'piante';
    $('#spiega', d).textContent = `Se lasci vuoto il ricarico, vale quello predefinito: ${perCampo(ricaricoDi({ categoria: n.categoria }))}%.`;
    const ok = n.costo >= 0 && n.costo !== null && !Number.isNaN(n.ricarico);
    $('#prezzo', d).textContent = ok ? `Prezzo al cliente: ${euro(prezzoCliente(n))} + IVA` : 'Scrivi il costo per vedere il prezzo al cliente';
  };
  f.oninput = aggiorna;
  aggiorna();
  f.onsubmit = async e => {
    e.preventDefault();
    const n = leggiVoce();
    const errore = !n.nome ? ['nome', 'Scrivi il nome della voce.']
      : n.costo === null || !(n.costo >= 0) ? ['costo', 'Scrivi il costo come numero, per esempio 12,50.']
      : n.ricarico !== null && !(n.ricarico >= 0) ? ['ricarico', 'Il ricarico deve essere un numero, per esempio 25.'] : null;
    if (errore) { $('#errore', d).textContent = errore[1]; f[errore[0]].focus(); return; }
    await salvaVoci([n]);
    categoria = n.categoria;
    d.close();
    avviso('Voce salvata');
    dopo();
  };
  if (voce) $('#elimina', d).onclick = async () => {
    if (!await chiedi('Eliminare la voce?', `"${v.nome}" sparirà dal listino.`, 'Elimina', true)) return;
    await eliminaVoce(v.id);
    d.close();
    avviso('Voce eliminata');
    dopo();
  };
}

// Cambia i costi di una parte del listino. Prima di confermare mostra il risultato, dopo si può annullare.
function ritocca(voci, dopo) {
  const d = finestra(`<form novalidate><h2>Alza o abbassa i prezzi</h2>
    <label class="campo"><span>Quali voci</span><select name="quali"><option value="">Tutto il listino (${voci.length})</option>${Object.entries(CATEGORIE).map(([k, n]) => `<option value="${k}">${n} (${voci.filter(v => v.categoria === k).length})</option>`).join('')}</select></label>
    <div class="scambio"><button type="button" data-verso="1" aria-pressed="true">Alza</button><button type="button" data-verso="-1" aria-pressed="false">Abbassa</button></div>
    <label class="campo"><span>Di quanto (%)</span><input name="quanto" inputmode="decimal" autocomplete="off"></label>
    <div id="prova" aria-live="polite"></div>
    <p class="aiuto">Cambia il costo per te. Il ricarico resta quello impostato e si aggiunge dopo.</p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit" disabled>Applica</button></div></form>`);
  const f = $('form', d);
  let verso = 1, prima = [], nuove = [];
  const calcola = () => {
    const q = numero(f.quanto.value), ok = q > 0 && (verso > 0 ? q <= 500 : q < 100);
    prima = voci.filter(v => !f.quali.value || v.categoria === f.quali.value);
    nuove = ok ? prima.map(v => ({ ...v, costo: centesimi(v.costo * (1 + verso * q / 100)) })) : [];
    $('[type=submit]', d).disabled = !nuove.length;
    $('#prova', d).innerHTML = nuove.length ? `<p class="risultato">${nuove.length === 1 ? 'Cambia 1 voce' : `Cambiano ${nuove.length} voci`}</p>${nuove.slice(0, 3).map((v, i) => `<p class="esempio"><b>${esc(v.nome)}</b>: da ${euro(prima[i].costo)} a ${euro(v.costo)}</p>`).join('')}`
      : f.quanto.value.trim() && !ok ? `<p class="errore">Scrivi un numero ${verso > 0 ? 'tra 0 e 500' : 'tra 0 e 99'}, per esempio 5.</p>` : '';
  };
  f.oninput = calcola;
  $$('[data-verso]', d).forEach(b => b.onclick = () => { verso = +b.dataset.verso; $$('[data-verso]', d).forEach(x => x.setAttribute('aria-pressed', x === b)); calcola(); });
  f.onsubmit = async e => {
    e.preventDefault();
    if (!nuove.length) return;
    try { await salvaVoci(nuove); } catch { return avviso('Non riesco a salvare: i prezzi sono rimasti com\'erano.', 'errore'); }
    d.close();
    dopo();
    const x = finestra(`<h2>Prezzi aggiornati</h2><p>${nuove.length === 1 ? 'Una voce cambiata' : `${nuove.length} voci cambiate`}. Se non era quello che volevi, puoi tornare indietro adesso.</p>
      <div class="azioni"><button class="secondario" id="torna">Torna ai prezzi di prima</button><button data-chiudi>Va bene</button></div>`);
    $('#torna', x).onclick = async () => { await salvaVoci(prima); x.close(); avviso('Prezzi di prima ripristinati'); dopo(); };
  };
}

async function esporta(voci, formato) {
  try {
    const { creaExcel, creaCsv } = await import('./scambio.js');
    const ordinate = [...voci].sort((a, b) => Object.keys(CATEGORIE).indexOf(a.categoria) - Object.keys(CATEGORIE).indexOf(b.categoria) || ordina(a, b));
    const blob = formato === 'xlsx' ? await creaExcel(ordinate) : creaCsv(ordinate);
    if (await salvaFile(`listino.${formato}`, blob)) avviso('File creato');
  } catch (e) { avviso(e.message, 'errore'); }
}

async function importa(voci, dopo) {
  const file = await scegliFile('.xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  if (!file) return;
  let m, tabella;
  try {
    m = await import('./scambio.js');
    tabella = await m.leggiTabella(file);
  } catch (e) { return avviso(e.message, 'errore'); }

  const colonne = tabella.intestazioni.map((t, i) => [i, t || `Colonna ${i + 1}`]);
  const d = finestra(`<h2>Importa listino</h2>
    <p>Ho trovato ${tabella.righe.length} righe. Controlla a cosa corrispondono le colonne.</p>
    ${Object.entries(m.CAMPI).map(([k, c]) => `<label class="campo"><span>${c.nome}${c.serve ? ' (serve)' : ''}</span><select data-campo="${k}">${opzioni([['', 'Non presente'], ...colonne], tabella.mappa[k] ?? '')}</select></label>`).join('')}
    <label class="campo"><span>Categoria per le righe che non la indicano</span><select id="catBase">${opzioni(Object.entries(CATEGORIE), 'materiali')}</select></label>
    <fieldset><legend>Cosa faccio con il listino attuale?</legend>
      <label class="spunta"><input type="radio" name="modo" value="aggiungi" checked> Aggiungi le voci nuove e aggiorna quelle con lo stesso nome</label>
      <label class="spunta"><input type="radio" name="modo" value="sostituisci"> Cancella tutto e usa solo questo file</label></fieldset>
    <div id="anteprima" aria-live="polite"></div>
    <div class="azioni"><button class="secondario" data-chiudi>Annulla</button><button id="vai">Importa</button></div>`, 'grande');
  let esito;
  const prova = () => {
    const mappa = Object.fromEntries($$('[data-campo]', d).map(s => [s.dataset.campo, s.value === '' ? null : +s.value]));
    esito = m.interpreta(tabella.righe, mappa, $('#catBase', d).value, voci);
    $('#vai', d).disabled = !esito.voci.length && !esito.eliminate.length;
    $('#anteprima', d).innerHTML = `<p class="risultato">${esito.voci.length} voci pronte${esito.eliminate.length ? `, ${esito.eliminate.length} da eliminare` : ''}${esito.scartate.length ? `, ${esito.scartate.length} righe scartate` : ''}</p>
      ${esito.voci.slice(0, 3).map(v => `<p class="esempio"><b>${esc(v.nome)}</b> ${euro(v.costo)} / ${esc(v.unita)}, ${CATEGORIE[v.categoria]}</p>`).join('')}
      ${esito.scartate.length ? `<details><summary>Vedi le righe scartate</summary>${esito.scartate.slice(0, 30).map(s => `<p>Riga ${s.riga}: ${esc(s.motivo)}</p>`).join('')}</details>` : ''}`;
  };
  d.onchange = prova;
  prova();
  $('#vai', d).onclick = async () => {
    const tutto = $('[name=modo]:checked', d).value === 'sostituisci';
    if (tutto && voci.length && !await chiedi('Cancellare il listino attuale?', `Le ${voci.length} voci attuali saranno sostituite dalle ${esito.voci.length} del file.`, 'Sostituisci', true)) return;
    try {
      if (tutto) await sostituisciListino(esito.voci); else await aggiornaListino(esito.voci, esito.eliminate);
      d.close();
      avviso(`${esito.voci.length} voci importate`);
      dopo();
    } catch { avviso('Importazione non riuscita: il listino è rimasto com\'era.', 'errore'); }
  };
}
