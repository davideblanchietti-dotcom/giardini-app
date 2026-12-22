import { CATALOGO, VIVAI, USI, LUCE, FOGLIA, CURA, FONTE_PIANTE, linkFonte, climaTorino } from './catalogo.js';
import { pianteSalvate, salvaPianta, eliminaPianta, vivaiSalvati, salvaVivaio, vociListino } from './db.js';
import { prezzoCliente } from './dati.js';
import { modificaVoce } from './listino.js';
import { $, $$, esc, euro, numero, perCampo, nuovoId, avviso, finestra, chiedi, scegliFile, immagineRidotta, icona, dataIt } from './util.js';

const DISPONIBILE = { si: 'Disponibile', no: 'Non disponibile', ordine: 'Su ordinazione' };
const ALTEZZE = { bassa: ['Fino a 50 cm', 0, 0.5], media: ['Da 50 cm a 2 m', 0.5, 2], alta: ['Da 2 a 5 m', 2, 5], grande: ['Oltre 5 m', 5, Infinity] };
const NUOVA = { nome: '', botanico: '', usi: [], luce: [], foglia: '', min: null, max: null, cura: '', secco: false, zone: '', fiori: '', tossica: false, fonte: '', formato: '', stima: null };

// Catalogo più ciò che è salvato sul telefono: piante tue, foto, note e disponibilità.
export async function tutteLePiante() {
  const salvate = new Map((await pianteSalvate()).map(p => [p.id, p]));
  const catalogo = CATALOGO.map(p => ({ ...p, ...salvate.get(p.id) }));
  return [...catalogo, ...[...salvate.values()].filter(p => p.tua).map(p => ({ ...NUOVA, ...p }))].sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
}
export async function tuttiIVivai() {
  const salvati = new Map((await vivaiSalvati()).map(v => [v.id, v]));
  const base = VIVAI.map(v => salvati.get(v.id) || v);
  return [...base, ...[...salvati.values()].filter(v => !VIVAI.some(b => b.id === v.id))].filter(v => !v.tolto);
}

const semplice = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/×/g, 'x').replace(/\s+/g, ' ').trim();
// Voci del listino della stessa specie, anche se il listino indica la varietà.
export const stessaSpecie = (p, v) => { const b = semplice(p.botanico), t = semplice(v.botanico); return !!b && (t === b || t.startsWith(b + ' ')); };
const vociDi = (p, voci) => voci.filter(v => v.categoria === 'piante' && stessaSpecie(p, v));
const metri = m => m < 1 ? `${Math.round(m * 100)} cm` : `${String(m).replace('.', ',')} m`;
const altezza = p => p.max ? (p.min && p.min !== p.max ? `${metri(p.min)} - ${metri(p.max)}` : metri(p.max)) : '';
const ritratto = p => p.foto || p.immagine ? `<img src="${esc(p.foto || p.immagine)}" alt="${esc(p.nome)}" loading="lazy">` : `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 35V17M20 23c-9 0-12-6-12-13 8 0 12 5 12 13zm0 4c0-8 4-12 12-12 0 8-4 12-12 12z"/></svg>`;

const filtri = { q: '', uso: '', luce: '', foglia: '', altezza: '', cura: '', secco: false, mie: false };

export async function vistaPiante(el) {
  const [piante, voci] = [await tutteLePiante(), await vociListino()];
  const scelta = (k, nome, mappa) => `<label class="campo"><span>${nome}</span><select data-f="${k}"><option value="">Tutte</option>${Object.entries(mappa).map(([v, n]) => `<option value="${v}" ${filtri[k] === v ? 'selected' : ''}>${Array.isArray(n) ? n[0] : n}</option>`).join('')}</select></label>`;
  el.innerHTML = `<h1>Piante</h1>
    <div class="griglia2"><button id="nuova">${icona('piu')} Tua pianta</button><a class="bottone" href="#vivai">Vivai</a></div>
    <label class="campo"><span>Cerca per nome</span><input id="q" type="search" value="${esc(filtri.q)}" autocomplete="off"></label>
    <div class="griglia2">${scelta('uso', 'Uso', USI)}${scelta('luce', 'Esposizione', LUCE)}</div>
    <details id="altri"><summary>Altri filtri</summary><div class="griglia2">${scelta('foglia', 'Foglia', FOGLIA)}${scelta('altezza', 'Altezza adulta', ALTEZZE)}</div>
      ${scelta('cura', 'Manutenzione', CURA)}
      <label class="spunta"><input type="checkbox" data-f="secco" ${filtri.secco ? 'checked' : ''}> Resiste alla siccità</label>
      <label class="spunta"><input type="checkbox" data-f="mie" ${filtri.mie ? 'checked' : ''}> Solo quelle nel mio listino</label></details>
    <p id="conta" aria-live="polite"></p><div id="elenco"></div>`;
  $('#altri', el).open = !!(filtri.foglia || filtri.altezza || filtri.cura || filtri.secco || filtri.mie);
  const elenca = () => {
    const q = semplice(filtri.q), [, da, a] = ALTEZZE[filtri.altezza] || [];
    const trovate = piante.map(p => [p, vociDi(p, voci)]).filter(([p, v]) => (!q || semplice(`${p.nome} ${p.botanico}`).includes(q))
      && (!filtri.uso || p.usi.includes(filtri.uso)) && (!filtri.luce || p.luce.includes(filtri.luce)) && (!filtri.foglia || p.foglia === filtri.foglia)
      && (!filtri.altezza || (p.max > da && p.max <= a)) && (!filtri.cura || p.cura === filtri.cura) && (!filtri.secco || p.secco) && (!filtri.mie || v.length));
    const attivi = Object.values(filtri).some(Boolean);
    $('#conta', el).innerHTML = `${trovate.length === 1 ? '1 pianta' : `${trovate.length} piante`}${attivi ? ' <button class="testo" id="azzera">Togli i filtri</button>' : ''}`;
    $('#elenco', el).innerHTML = trovate.map(([p, v]) => `<a class="pianta" href="#pianta-${esc(p.id)}">${ritratto(p)}<span><b>${esc(p.nome)}</b><i>${esc(p.botanico)}</i>
      <small>${[p.usi.map(u => USI[u]).join(', '), altezza(p)].filter(Boolean).join(' · ')}</small>${v.length ? '<em>Nel tuo listino</em>' : ''}</span>${icona('avanti')}</a>`).join('') || '<p class="vuoto">Nessuna pianta con questi filtri.</p>';
    if (attivi) $('#azzera', el).onclick = () => { for (const k in filtri) filtri[k] = typeof filtri[k] === 'boolean' ? false : ''; vistaPiante(el); };
  };
  elenca();
  $('#q', el).oninput = e => { filtri.q = e.target.value; elenca(); };
  $$('[data-f]', el).forEach(i => i.onchange = () => { filtri[i.dataset.f] = i.type === 'checkbox' ? i.checked : i.value; elenca(); });
  $('#nuova', el).onclick = () => schedaPianta(null, id => { location.hash = 'pianta-' + id; });
}

export async function vistaPianta(el, id) {
  const p = (await tutteLePiante()).find(x => x.id === id);
  if (!p) { el.innerHTML = '<h1>Pianta non trovata</h1><p><a href="#piante">Torna alle piante</a></p>'; return; }
  const voci = await vociListino(), mie = vociDi(p, voci), vivai = await tuttiIVivai(), rifai = () => vistaPianta(el, id);
  const riga = (n, v) => v ? `<div><dt>${n}</dt><dd>${esc(v)}</dd></div>` : '';
  const elenco = (mappa, chiavi) => chiavi.map(k => mappa[k]).join(', ');
  const clima = climaTorino(p.zone);
  el.innerHTML = `<h1>${esc(p.nome)}</h1><p class="botanico">${esc(p.botanico)}</p>
    <div class="ritratto">${ritratto(p)}</div>
    ${p.immagine && !p.foto ? `<p class="aiuto">Foto: <a href="${esc(p.origine)}" target="_blank" rel="noopener">${esc(p.autore)}, iNaturalist</a>, ${p.by ? '<a href="https://creativecommons.org/licenses/by/4.0/deed.it" target="_blank" rel="noopener">CC BY 4.0</a>' : '<a href="https://creativecommons.org/publicdomain/zero/1.0/deed.it" target="_blank" rel="noopener">CC0</a>'}, ritagliata.</p>` : ''}
    <div class="azioni"><button class="secondario" id="foto">${p.foto ? 'Cambia foto' : 'Metti una tua foto'}</button>${p.foto ? '<button class="testo rosso" id="togliFoto">Togli foto</button>' : ''}</div>
    ${clima ? `<p class="nota ${clima.startsWith('Adatta') ? 'verde' : 'gialla'}">${clima}</p>` : ''}
    ${p.tossica ? '<p class="nota rossa">Tossica se ingerita: attenzione con bambini e animali.</p>' : ''}
    <dl>${riga('Uso', elenco(USI, p.usi))}${riga('Esposizione', elenco(LUCE, p.luce))}${riga('Foglia', FOGLIA[p.foglia])}${riga('Altezza adulta', altezza(p))}${riga('Fiori', p.fiori)}
      ${riga('Manutenzione', CURA[p.cura])}${riga('Siccità', p.secco ? 'Resistente' : p.tua ? '' : 'Resistenza non indicata dalla fonte')}${riga('Zone USDA', p.zone)}</dl>
    <h2>Prezzi</h2>
    ${mie.map((v, i) => `<button class="voce" data-v="${i}"><span><b>${esc(v.nome)}</b><small>Costo ${euro(v.costo)}</small></span><strong>${euro(prezzoCliente(v))}<small>al cliente / ${esc(v.unita)}</small></strong></button>`).join('')
      || (p.stima ? `<p>Prezzo indicativo: circa ${euro(p.stima)} (${esc(p.formato)}). È una stima da verificare con il vivaio.</p>` : '<p>Non è ancora nel tuo listino.</p>')}
    <button class="${mie.length ? 'secondario ' : ''}largo" id="listino">${icona('piu')} ${mie.length ? 'Aggiungi un\'altra misura' : 'Aggiungi al listino'}</button>
    <h2>Disponibilità</h2>
    <label class="campo"><span>Stato</span><select data-p="stato"><option value="">Da chiedere</option>${Object.entries(DISPONIBILE).map(([k, n]) => `<option value="${k}" ${k === p.stato ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="campo"><span>Vivaio</span><select data-p="vivaio"><option value="">Da scegliere</option>${vivai.map(v => `<option value="${esc(v.id)}" ${v.id === p.vivaio ? 'selected' : ''}>${esc(v.nome)}</option>`).join('')}</select></label>
    <label class="campo"><span>Note</span><textarea data-p="appunti" rows="3">${esc(p.appunti)}</textarea></label>
    <p class="aiuto" id="quando">${p.vista ? `Aggiornata il ${dataIt(p.vista)}` : ''}</p>
    ${p.tua ? '<div class="azioni"><button class="secondario" id="modifica">Modifica scheda</button><button class="testo rosso" id="elimina">Elimina pianta</button></div>'
      : `<p class="aiuto">Fonte della scheda: <a href="${esc(linkFonte(p))}" target="_blank" rel="noopener">${FONTE_PIANTE}</a>. Usi e prezzo indicativo sono stime.</p>`}`;

  // Del catalogo si salvano solo le aggiunte, delle piante tue la scheda intera.
  const registra = async cambi => {
    const prima = (await pianteSalvate()).find(x => x.id === id) || { id };
    try { await salvaPianta({ ...prima, ...cambi }); return true; } catch { avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); return false; }
  };
  $$('[data-p]', el).forEach(i => i.oninput = async () => {
    const vista = Date.now();
    if (await registra({ [i.dataset.p]: i.value.trim(), vista })) $('#quando', el).textContent = `Aggiornata il ${dataIt(vista)}`;
  });
  $('#foto', el).onclick = async () => {
    const file = await scegliFile('image/*');
    if (!file) return;
    try { if (await registra({ foto: await immagineRidotta(file, 900, 'image/jpeg') })) { avviso('Foto salvata'); rifai(); } } catch (e) { avviso(e.message, 'errore'); }
  };
  if (p.foto) $('#togliFoto', el).onclick = async () => {
    if (!await chiedi('Togliere la tua foto?', p.immagine ? 'Tornerà la foto del catalogo.' : 'La pianta resterà senza foto.', 'Togli', true)) return;
    if (await registra({ foto: undefined })) rifai();
  };
  $$('[data-v]', el).forEach(b => b.onclick = () => modificaVoce(mie[b.dataset.v], voci, rifai));
  $('#listino', el).onclick = () => modificaVoce(null, voci, rifai, {
    categoria: 'piante', nome: [p.nome, mie.length ? '' : p.formato].filter(Boolean).join(' '), botanico: p.botanico, unita: 'pezzo', costo: mie.length ? null : p.stima,
    gruppo: { siepe: 'Siepi', arbusto: 'Arbusti', albero: 'Alberi', rampicante: 'Rampicanti' }[p.usi[0]] || 'Erbacee e tappezzanti',
  });
  if (p.tua) {
    $('#modifica', el).onclick = () => schedaPianta(p, rifai);
    $('#elimina', el).onclick = async () => {
      if (!await chiedi('Eliminare la pianta?', `"${p.nome}" sparirà dal catalogo. Le voci del listino restano.`, 'Elimina', true)) return;
      await eliminaPianta(id);
      avviso('Pianta eliminata');
      location.hash = 'piante';
    };
  }
}

function schedaPianta(vecchia, fatto) {
  const p = { ...NUOVA, ...vecchia };
  const testo = (k, n, attr = '') => `<label class="campo"><span>${n}</span><input name="${k}" value="${esc(typeof p[k] === 'number' ? perCampo(p[k]) : p[k])}" autocomplete="off" ${attr}></label>`;
  const spunte = (k, n, mappa) => `<fieldset><legend>${n}</legend>${Object.entries(mappa).map(([v, t]) => `<label class="spunta"><input type="checkbox" data-${k}="${v}" ${p[k].includes(v) ? 'checked' : ''}> ${t}</label>`).join('')}</fieldset>`;
  const menu = (k, n, mappa) => `<label class="campo"><span>${n}</span><select name="${k}"><option value="">Non so</option>${Object.entries(mappa).map(([v, t]) => `<option value="${v}" ${p[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const d = finestra(`<form novalidate><h2>${vecchia ? 'Modifica pianta' : 'Nuova pianta'}</h2><p>Basta il nome. Il resto serve per i filtri.</p>
    ${testo('nome', 'Nome comune')}${testo('botanico', 'Nome botanico')}
    <div class="due">${spunte('usi', 'Uso', USI)}${spunte('luce', 'Esposizione', LUCE)}</div>
    <div class="griglia2">${menu('foglia', 'Foglia', FOGLIA)}${menu('cura', 'Manutenzione', CURA)}${testo('min', 'Altezza da (m)', 'inputmode="decimal"')}${testo('max', 'Altezza fino a (m)', 'inputmode="decimal"')}</div>
    ${testo('fiori', 'Fiori e periodo')}
    <label class="spunta"><input type="checkbox" name="secco" ${p.secco ? 'checked' : ''}> Resiste alla siccità</label>
    <label class="spunta"><input type="checkbox" name="tossica" ${p.tossica ? 'checked' : ''}> Tossica</label>
    <p class="errore" role="alert"></p><div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div></form>`, 'grande');
  const f = $('form', d);
  f.onsubmit = async e => {
    e.preventDefault();
    const min = numero(f.min.value), max = numero(f.max.value), nome = f.nome.value.trim();
    const errore = !nome ? 'Scrivi il nome della pianta.' : [min, max].some(n => n !== null && !(n > 0)) ? 'L\'altezza deve essere un numero in metri, per esempio 1,5.' : min && max && min > max ? 'La prima altezza deve essere più piccola della seconda.' : '';
    $('.errore', d).textContent = errore;
    if (errore) return;
    const { usi, luce } = Object.fromEntries(['usi', 'luce'].map(k => [k, $$(`[data-${k}]:checked`, d).map(i => i.dataset[k])]));
    const n = { ...p, id: p.id || nuovoId(), tua: true, nome, botanico: f.botanico.value.trim(), usi, luce, foglia: f.foglia.value, cura: f.cura.value, min, max: max ?? min, fiori: f.fiori.value.trim(), secco: f.secco.checked, tossica: f.tossica.checked };
    try { await salvaPianta(n); } catch { return avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); }
    d.close();
    avviso('Pianta salvata');
    fatto(n.id);
  };
}

// --- Vivai ---
const sitoSicuro = s => /^https?:\/\//i.test(s) ? s : s ? 'https://' + s : '';
let provincia = '';

export async function vistaVivai(el) {
  const vivai = await tuttiIVivai(), province = [...new Set(vivai.map(v => v.prov).filter(Boolean))];
  if (!province.includes(provincia)) provincia = '';
  el.innerHTML = `<h1>Vivai</h1><p>Contatti raccolti dal web a dicembre 2026. Telefona prima di andare: orari e recapiti possono cambiare.</p>
    <button class="largo" id="nuovo">${icona('piu')} Aggiungi un vivaio</button>
    <label class="campo"><span>Provincia</span><select id="prov"><option value="">Tutte (${vivai.length})</option>${province.map(x => `<option ${x === provincia ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    ${vivai.filter(v => !provincia || v.prov === provincia).map(v => `<article class="vivaio"><h3>${esc(v.nome)}</h3><p>${esc(v.vende)}</p>
      ${v.note ? `<p><b>Note:</b> ${esc(v.note)}</p>` : ''}
      ${v.indirizzo ? `<p><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.nome + ', ' + v.indirizzo)}" target="_blank" rel="noopener">${esc(v.indirizzo)}</a></p>` : ''}
      ${v.telefono ? `<p><a href="tel:${esc(v.telefono.replace(/[^\d+]/g, ''))}">${esc(v.telefono)}</a></p>` : ''}
      ${v.sito ? `<p><a href="${esc(sitoSicuro(v.sito))}" target="_blank" rel="noopener">Apri il sito</a></p>` : ''}
      ${v.sicuro === false ? '<em>Contatti da confermare</em>' : ''}
      <div class="riga">${v.fonte ? `<a href="${esc(sitoSicuro(v.fonte))}" target="_blank" rel="noopener"><small>Fonte</small></a>` : '<span></span>'}<button class="testo" data-m="${esc(v.id)}">Modifica</button></div></article>`).join('')}`;
  $('#prov', el).onchange = e => { provincia = e.target.value; vistaVivai(el); };
  $('#nuovo', el).onclick = () => schedaVivaio(null, () => vistaVivai(el));
  $$('[data-m]', el).forEach(b => b.onclick = () => schedaVivaio(vivai.find(v => v.id === b.dataset.m), () => vistaVivai(el)));
}

function schedaVivaio(vecchio, fatto) {
  const v = { nome: '', prov: 'TO', indirizzo: '', telefono: '', sito: '', vende: '', note: '', ...vecchio };
  const testo = (k, n, attr = '') => `<label class="campo"><span>${n}</span><input name="${k}" value="${esc(v[k])}" autocomplete="off" ${attr}></label>`;
  const d = finestra(`<form novalidate><h2>${vecchio ? 'Modifica vivaio' : 'Nuovo vivaio'}</h2>${testo('nome', 'Nome')}${testo('indirizzo', 'Indirizzo')}
    <div class="griglia2">${testo('prov', 'Provincia', 'maxlength="2" autocapitalize="characters"')}${testo('telefono', 'Telefono', 'type="tel"')}</div>${testo('sito', 'Sito', 'inputmode="url" autocapitalize="off"')}${testo('vende', 'Cosa vende')}
    <label class="campo"><span>Note, sconti, orari</span><textarea name="note" rows="3">${esc(v.note)}</textarea></label>
    <p class="errore" role="alert"></p><div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div>
    ${vecchio ? '<button type="button" class="testo rosso" id="togli">Togli dall\'elenco</button>' : ''}</form>`, 'grande');
  const f = $('form', d);
  f.onsubmit = async e => {
    e.preventDefault();
    const n = { ...v, id: v.id || nuovoId() };
    for (const k of ['nome', 'indirizzo', 'telefono', 'sito', 'vende', 'note']) n[k] = f[k].value.trim();
    n.prov = f.prov.value.trim().toUpperCase();
    if (!n.nome) { $('.errore', d).textContent = 'Scrivi il nome del vivaio.'; return f.nome.focus(); }
    if (n.telefono !== v.telefono || n.indirizzo !== v.indirizzo) n.sicuro = true; // corretto da te
    try { await salvaVivaio(n); } catch { return avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); }
    d.close();
    avviso('Vivaio salvato');
    fatto();
  };
  if (vecchio) $('#togli', d).onclick = async () => {
    if (!await chiedi('Togliere il vivaio?', `"${v.nome}" non comparirà più nell'elenco.`, 'Togli', true)) return;
    await salvaVivaio({ ...v, tolto: true });
    d.close();
    avviso('Vivaio tolto');
    fatto();
  };
}
