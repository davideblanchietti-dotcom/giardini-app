import { cantieri, cantiere, salvaCantiere, eliminaCantiere, fotoDi, salvaFoto, renderDi, preventiviDi, trattamenti } from './db.js';
import { creaPreventivo, rigaPreventivo, ordinati } from './preventivi.js';
import { schedaTrattamento, collegaTrattamenti, ordinaTrattamenti, rigaTrattamento } from './quaderno.js';
import { scegliFotoRender, schedina } from './render.js';
import { COMUNI, comuneDaNome } from './comuni.js';
import { lavoriPeriodici, rigaPeriodico, collegaPeriodici, schedaPeriodico } from './periodici.js';
import { elencoFatture, rigaFattura, schedaFattura } from './fatture.js';
import { elencoRapportini, rigaRapportino, apriNuovo } from './rapportini.js';
import { elencoAlberature, rigaAlberatura, apriAlberatura } from './arboricoltura.js';
import { comuneDi } from './meteo.js';
import { leggiPunto, posizioneAttuale } from './giro.js';
import { ELEMENTI, LAVORI, RISCHI, SOLE, superficie, quantita, quanto, misuraBreve } from './misure.js';
import { $, $$, esc, avviso, chiedi, finestra, scegliFile, fotoRidotta, nuovoId, icona, dataIt } from './util.js';

let cerca = '';

export const rigaCantiere = c => `<a class="passo" href="#cantiere-${esc(c.id)}"><span><b>${esc(c.cliente.nome)}</b>
  <small>${esc(c.indirizzo || 'Indirizzo da inserire')}</small><small>Aggiornato il ${dataIt(c.aggiornato)}</small></span>${icona('avanti')}</a>`;

export async function vistaCantieri(el) {
  const tutti = (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato);
  el.innerHTML = `<h1>Cantieri</h1><button class="largo" id="nuovo">${icona('piu')} Nuovo sopralluogo</button>
    ${tutti.length > 4 ? `<label class="campo"><span>Cerca cliente o indirizzo</span><input id="cerca" type="search" value="${esc(cerca)}" autocomplete="off"></label>` : ''}
    <div id="elenco"></div>`;
  const elenca = () => {
    const q = tutti.length > 4 ? cerca.trim().toLowerCase() : '';
    const trovati = tutti.filter(c => `${c.cliente.nome} ${c.indirizzo}`.toLowerCase().includes(q));
    $('#elenco', el).innerHTML = trovati.map(rigaCantiere).join('') || `<p class="vuoto">${tutti.length ? 'Nessun cantiere trovato.' : 'Non hai ancora cantieri. Comincia dal primo sopralluogo.'}</p>`;
  };
  elenca();
  $('#nuovo', el).onclick = nuovoSopralluogo;
  if ($('#cerca', el)) $('#cerca', el).oninput = e => { cerca = e.target.value; elenca(); };
}

export async function nuovoSopralluogo() {
  const visti = new Map();
  for (const c of (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato)) {
    const k = c.cliente.nome.toLowerCase();
    if (!visti.has(k)) visti.set(k, c);
  }
  const noti = [...visti.values()];
  const d = finestra(`<form novalidate><h2>Nuovo sopralluogo</h2>
    ${noti.length ? `<label class="campo"><span>Cliente già inserito</span><select name="noto"><option value="">No, è nuovo</option>${noti.map((c, i) => `<option value="${i}">${esc(c.cliente.nome)}</option>`).join('')}</select></label>` : ''}
    <label class="campo"><span>Nome del cliente</span><input name="nome" autocomplete="off"></label>
    <label class="campo"><span>Indirizzo del cantiere</span><input name="indirizzo" autocomplete="off"></label>
    <p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Crea</button></div></form>`);
  const f = $('form', d);
  if (f.noto) f.noto.onchange = () => { const c = noti[f.noto.value]; f.nome.value = c?.cliente.nome || ''; f.indirizzo.value = c?.indirizzo || ''; };
  f.onsubmit = async e => {
    e.preventDefault();
    const nome = f.nome.value.trim();
    if (!nome) { $('.errore', d).textContent = 'Scrivi il nome del cliente.'; return f.nome.focus(); }
    const noto = f.noto && noti[f.noto.value]?.cliente;
    const c = {
      id: nuovoId(), cliente: { telefono: '', email: '', cf: '', ...(noto || {}), nome }, indirizzo: f.indirizzo.value.trim(), note: '',
      rischi: {}, sole: '', altriRischi: '', creato: Date.now(), aggiornato: Date.now(),
    };
    try { await salvaCantiere(c); } catch { return avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); }
    d.close();
    location.hash = 'cantiere-' + c.id;
  };
}

const testo = (k, etichetta, valore, attr = '') => `<label class="campo"><span>${etichetta}</span><input data-c="${k}" value="${esc(valore)}" autocomplete="off" ${attr}></label>`;

export async function vistaCantiere(el, id) {
  const c = id && await cantiere(id);
  if (!c) { el.innerHTML = '<h1>Cantiere non trovato</h1><p>Forse è stato eliminato. <a href="#cantieri">Torna ai cantieri</a></p>'; return; }
  const foto = await fotoDi(id), render = await renderDi(id), fatti = ordinati(await preventiviDi(id));
  const forme = foto.flatMap((f, i) => f.forme.map(x => ({ ...x, foto: i + 1 })));
  const trattati = ordinaTrattamenti((await trattamenti()).filter(t => t.cantiere === id));
  const ripetuti = (await lavoriPeriodici()).filter(p => p.cantiere === id);
  const fatturate = (await elencoFatture()).filter(f => f.cantiere === id);
  const rapporti = (await elencoRapportini()).filter(r => r.cantiere === id);
  const alberi = (await elencoAlberature()).filter(a => a.cantiere === id);
  const segnalati = Object.keys(RISCHI).filter(k => c.rischi[k]).length + (c.altriRischi ? 1 : 0);

  el.innerHTML = `<h1>${esc(c.cliente.nome)}</h1>
    <p id="contatti"></p>
    <div class="griglia2"><button id="scatta">${icona('foto')} Scatta</button><button class="secondario" id="galleria">Dalla galleria</button></div>
    <div id="lavoro" aria-live="polite"></div>
    ${foto.length ? `<div class="foto">${foto.map((f, i) => `<a href="#foto-${esc(f.id)}"><img src="${esc(f.miniatura)}" alt="Foto ${i + 1}"><span>Foto ${i + 1}${f.forme.length ? `, ${f.forme.length} ${f.forme.length === 1 ? 'zona' : 'zone'}` : ''}</span></a>`).join('')}</div>
      <p class="aiuto">Tocca una foto per disegnare le zone e mettere le misure.</p>` : '<p class="vuoto">Scatta la prima foto del giardino.</p>'}
    ${foto.length ? `<h2>Render</h2>${render.length ? `<div class="foto">${render.map(schedina).join('')}</div>` : ''}<button class="largo" id="render">Crea un render</button>` : ''}
    <details ${forme.length ? 'open' : ''}><summary>Misure e lavori (${forme.length})</summary>${riepilogo(forme)}</details>
    <h2>Preventivi</h2>${fatti.map(rigaPreventivo).join('')}<button class="${fatti.length ? 'secondario ' : ''}largo" id="preventivo">${fatti.length ? 'Crea un altro preventivo' : 'Crea il preventivo'}</button>
    <details ${alberi.length ? 'open' : ''}><summary>Potature e abbattimenti (${alberi.length})</summary>${alberi.map(rigaAlberatura).join('')}<button class="secondario largo" id="alberi">Stima una potatura o un abbattimento</button></details>
    <details ${fatturate.some(f => !f.pagata) ? 'open' : ''}><summary>Fatture (${fatturate.length})</summary>${fatturate.map(rigaFattura).join('')}<button class="secondario largo" id="fattura">Aggiungi una fattura</button></details>
    <details ${rapporti.length ? 'open' : ''}><summary>Rapportini (${rapporti.length})</summary>${rapporti.map(rigaRapportino).join('')}<button class="secondario largo" data-rapportino="cantiere">Nuovo rapportino di cantiere</button><button class="secondario largo" data-rapportino="manutenzione">Nuovo rapportino di manutenzione</button></details>
    <details ${ripetuti.length ? 'open' : ''}><summary>Lavori periodici (${ripetuti.length})</summary>${ripetuti.map(rigaPeriodico).join('')}<button class="secondario largo" id="periodico">Aggiungi un lavoro periodico</button></details>
    <details><summary>Trattamenti fitosanitari (${trattati.length})</summary>${trattati.map(rigaTrattamento).join('')}<button class="secondario largo" id="trattamento">Segna un trattamento</button></details>
    <details><summary>Rischi e vincoli${segnalati ? ` (${segnalati})` : ''}</summary>
      ${Object.entries(RISCHI).map(([k, n]) => `<label class="spunta"><input type="checkbox" data-rischio="${k}" ${c.rischi[k] ? 'checked' : ''}> ${n}</label>
        <label class="campo" data-nota="${k}" ${c.rischi[k] ? '' : 'hidden'}><span>Dettagli</span><input data-c="rischi.${k}.nota" value="${esc(c.rischi[k]?.nota)}" autocomplete="off"></label>`).join('')}
      <label class="campo"><span>Esposizione al sole</span><select data-c="sole"><option value="">Da indicare</option>${Object.entries(SOLE).map(([k, n]) => `<option value="${k}" ${k === c.sole ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="campo"><span>Altri rischi o vincoli</span><textarea data-c="altriRischi" rows="3">${esc(c.altriRischi)}</textarea></label></details>
    <details ${foto.length ? '' : 'open'}><summary>Cliente e note</summary>
      ${testo('cliente.nome', 'Nome del cliente', c.cliente.nome)}${testo('indirizzo', 'Indirizzo del cantiere', c.indirizzo)}
      <label class="campo"><span>Comune, per meteo e distanze</span><input id="comune" list="elenco-comuni" value="${esc(c.comune)}" autocomplete="off"><small id="comune-esito"></small></label>
      <datalist id="elenco-comuni">${COMUNI.map(x => `<option value="${esc(x.nome)}">`).join('')}</datalist>
      <label class="campo"><span>Posizione, per il giro dei lavori</span><input id="punto" value="${esc(c.punto)}" autocomplete="off"><small id="punto-esito"></small></label>
      <button class="secondario largo" id="sono-qui">Sono qui: salva la posizione</button>
      <label class="spunta"><input type="checkbox" id="avvisa-cliente" ${c.avvisi === false ? '' : 'checked'}> Avvisa questo cliente per il meteo</label>
      ${testo('cliente.telefono', 'Telefono', c.cliente.telefono, 'type="tel"')}${testo('cliente.email', 'Email', c.cliente.email, 'type="email"')}
      ${testo('cliente.cf', 'Codice fiscale o P.IVA', c.cliente.cf, 'autocapitalize="characters"')}
      <label class="campo"><span>Note</span><textarea data-c="note" rows="4">${esc(c.note)}</textarea></label>
      <button class="testo rosso" id="elimina">Elimina questo cantiere</button></details>
    <p class="aiuto">Le modifiche si salvano da sole sul telefono.</p>`;

  const contatti = () => {
    $('h1', el).textContent = c.cliente.nome;
    $('#contatti', el).innerHTML = [
      c.indirizzo && `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.indirizzo)}" target="_blank" rel="noopener">${esc(c.indirizzo)}</a>`,
      c.cliente.telefono && `<a href="tel:${esc(c.cliente.telefono.replace(/[^\d+]/g, ''))}">${esc(c.cliente.telefono)}</a>`].filter(Boolean).join('<br>');
  };
  contatti();
  const salva = () => { c.aggiornato = Date.now(); return salvaCantiere(c).catch(() => avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore')); };

  $$('[data-c]', el).forEach(i => i.oninput = () => {
    const strada = i.dataset.c.split('.'), ultimo = strada.pop();
    if (i.dataset.c === 'cliente.nome' && !i.value.trim()) return; // il nome non può restare vuoto
    strada.reduce((o, k) => o[k] ??= {}, c)[ultimo] = i.value.trim();
    contatti();
    salva();
  });
  const esito = () => {
    const scritto = $('#comune', el).value.trim(), trovato = scritto ? comuneDaNome(scritto) : comuneDi(c), nota = $('#comune-esito', el);
    nota.textContent = trovato ? `${scritto ? 'Uso' : "Ricavato dall'indirizzo:"} ${trovato.nome} (${trovato.prov})` : scritto ? "Non trovato: scegli un comune del Piemonte dall'elenco." : "Scrivi il comune: dall'indirizzo non lo riconosco.";
    nota.className = trovato ? '' : 'errore';
  };
  esito();
  $('[data-c="indirizzo"]', el).addEventListener('input', esito);
  $('#comune', el).oninput = e => { c.comune = comuneDaNome(e.target.value)?.nome || ''; esito(); salva(); };
  const posizione = () => {
    const scritto = $('#punto', el).value.trim(), nota = $('#punto-esito', el), ok = !scritto || leggiPunto(scritto);
    nota.className = ok ? '' : 'errore';
    nota.textContent = !ok ? 'Non riconosco la posizione. Servono due numeri, come 45.07031, 7.68686: i collegamenti brevi di Google Maps non bastano.' : scritto ? 'Posizione salvata' : 'Tocca "Sono qui" quando sei dal cliente. Da casa: in Google Maps tieni premuto sul posto, copia i due numeri e incollali qui.';
  };
  posizione();
  $('#punto', el).oninput = e => { c.punto = leggiPunto(e.target.value); posizione(); salva(); };
  $('#sono-qui', el).onclick = async e => {
    const b = e.currentTarget;
    b.disabled = true; b.textContent = 'Cerco la posizione…';
    try { c.punto = $('#punto', el).value = await posizioneAttuale(); posizione(); await salva(); avviso('Posizione salvata'); } catch (x) { avviso(x.message, 'errore'); }
    b.disabled = false; b.textContent = 'Sono qui: salva la posizione';
  };
  $('#avvisa-cliente', el).onchange = e => { c.avvisi = e.target.checked; salva(); };
  $$('[data-rischio]', el).forEach(i => i.onchange = () => {
    const k = i.dataset.rischio, nota = $(`[data-nota="${k}"]`, el);
    nota.hidden = !i.checked;
    if (i.checked) c.rischi[k] = { nota: $('input', nota).value.trim() }; else delete c.rischi[k];
    salva();
  });

  const aggiungi = async opzioni => {
    const scelti = await scegliFile('image/*', opzioni);
    const file = Array.isArray(scelti) ? scelti : [scelti].filter(Boolean);
    if (!file.length) return;
    $$('#scatta, #galleria', el).forEach(b => { b.disabled = true; });
    let riuscite = 0;
    for (const [i, f] of file.entries()) {
      $('#lavoro', el).innerHTML = `<p class="nota verde">Salvo la foto ${i + 1} di ${file.length}…</p>`;
      let pronta;
      try { pronta = await fotoRidotta(f, 2560); } catch (e) { avviso(e.message, 'errore'); continue; }
      try { await salvaFoto({ id: nuovoId(), cantiere: id, creata: Date.now() + i / 1000, forme: [], ...pronta }); riuscite++; } catch { avviso('Foto non salvata: controlla lo spazio libero sul telefono.', 'errore'); break; }
    }
    if (riuscite) { await salva(); avviso(riuscite === 1 ? 'Foto salvata' : `${riuscite} foto salvate`); }
    if (el.isConnected) await vistaCantiere(el, id);
  };
  $('#scatta', el).onclick = () => aggiungi({ fotocamera: true });
  $('#galleria', el).onclick = () => aggiungi({ multiplo: true });
  $('#preventivo', el).onclick = async e => {
    e.currentTarget.disabled = true;
    try { location.hash = 'preventivo-' + (await creaPreventivo(id)).id; } catch { avviso('Non riesco a creare il preventivo. Controlla lo spazio libero.', 'errore'); $('#preventivo', el).disabled = false; }
  };
  const rivedi = () => vistaCantiere(el, id);
  collegaTrattamenti(el, trattati, rivedi);
  collegaPeriodici(el, ripetuti, rivedi);
  $('#periodico', el).onclick = () => schedaPeriodico(null, rivedi, { cantiere: id });
  $$('[data-rapportino]', el).forEach(b => { b.onclick = async () => { b.disabled = true; await apriNuovo(b.dataset.rapportino, { cantiere: id }); b.disabled = false; }; });
  $('#alberi', el).onclick = () => apriAlberatura(id);
  $('#fattura', el).onclick = () => schedaFattura(null, { cantiere: id });
  $('#trattamento', el).onclick = () => schedaTrattamento(null, rivedi, { cantiere: id, cliente: c.cliente.nome, luogo: c.indirizzo });
  if (foto.length) $('#render', el).onclick = () => scegliFotoRender(id);
  $('#elimina', el).onclick = async () => {
    if (!await chiedi('Eliminare il cantiere?', `Spariranno i dati di "${c.cliente.nome}", ${foto.length} foto, ${forme.length} zone misurate, ${render.length} render e ${ripetuti.length} ${ripetuti.length === 1 ? 'lavoro periodico' : 'lavori periodici'}${alberi.length ? `, ${alberi.length} ${alberi.length === 1 ? 'stima' : 'stime'} di potature e abbattimenti` : ''}. I preventivi restano in archivio, ma senza foto allegate, i trattamenti restano nel quaderno di campagna, le fatture e i rapportini nelle loro sezioni. Non si può annullare.`, 'Elimina', true)) return;
    await eliminaCantiere(id);
    avviso('Cantiere eliminato');
    location.hash = 'cantieri';
  };
}

function riepilogo(forme) {
  if (!forme.length) return '<p>Qui compariranno le zone disegnate sulle foto, con i totali.</p>';
  let html = '';
  for (const [k, nome] of [...Object.entries(LAVORI), ['', 'Lavoro da scegliere']]) {
    const righe = forme.filter(f => (f.lavoro || '') === k);
    if (!righe.length) continue;
    const contate = righe.filter(f => !f.doppia);
    const mq = contate.reduce((t, f) => t + (f.tipo === 'area' ? superficie(f) || 0 : 0), 0);
    const ml = contate.reduce((t, f) => t + (f.tipo === 'linea' ? f.lunghezza || 0 : 0), 0);
    html += `<h3>${nome}${mq || ml ? `: ${[mq && quanto(mq, 'm²'), ml && quanto(ml, 'm')].filter(Boolean).join(' e ')}` : ''}</h3>
      ${righe.map(f => `<div class="zona ${f.doppia ? 'doppia' : ''}"><i style="background:${ELEMENTI[f.elemento][1]}"></i><div><b>${esc(f.nome || ELEMENTI[f.elemento][0])}</b> <small>foto ${f.foto}</small>
        <span>${f.doppia ? 'Non contata: già misurata in un\'altra foto' : misuraBreve(f) || 'Misure da inserire'}</span>
        ${f.doppia ? '' : f.materiali.map(m => { const q = quantita(f, m); return `<small>${esc(m.nome)}: ${q ? quanto(q, esc(m.unita)) : 'quantità da inserire'}</small>`; }).join('')}</div></div>`).join('')}`;
  }
  return html;
}
