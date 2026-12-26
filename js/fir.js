// Viaggi del verde: i dati del formulario (FIR) già pronti, nell'ordine del modulo, da copiare sul sito RENTRI, e l'archivio dei viaggi.
// L'app non parla con il RENTRI: numero e modulo si ottengono sul sito, con il proprio SPID o la carta d'identità elettronica.
import { S, salva } from './stato.js';
import { cantieri, viaggi, viaggio, salvaViaggio, eliminaViaggio } from './db.js';
import { quanto } from './misure.js';
import { oggi } from './quaderno.js';
import { $, $$, esc, avviso, chiedi, finestra, numero, perCampo, nuovoId, icona } from './util.js';

export const SITO = 'https://operatori.rentri.gov.it/non-iscritto';
export const UNITA_VERDE = { kg: 'chili (kg)', l: 'litri (l)' };
export const PROVENIENZE = { urbano: 'Urbano', speciale: 'Speciale' };
export const TESTI_VIAGGIO = ['ora', 'cliente', 'luogo', 'targa', 'conducente', 'numero', 'note'];
export const TESTI_IMPIANTO = ['nome', 'cf', 'indirizzo', 'autorizzazione', 'operazione'];

const giornoIt = g => g.split('-').reverse().join('/');
const sede = () => { const a = S.azienda; return [a.indirizzo, [a.cap, a.comune, a.provincia && `(${a.provincia})`].filter(Boolean).join(' ')].filter(Boolean).join(', '); };
const ordina = l => l.sort((a, b) => b.data.localeCompare(a.data) || b.ora.localeCompare(a.ora) || b.creato - a.creato);

// I riquadri del modulo: [titolo, [[nome, valore, obbligatorio]]]. I numeri sono quelli del modello di FIR in vigore dal 2025.
export function riquadri(v) {
  const a = S.azienda, cf = a.cf || a.piva, i = v.impianto;
  return [
    ['Campo 1: produttore', [['Denominazione', a.ragione, true], ['Codice fiscale', cf, true], ['Sede', a.indirizzo && sede(), true], ['Luogo di produzione', v.luogo, true]]],
    ['Campo 3: destinatario', [['Denominazione', i.nome, true], ['Codice fiscale', i.cf, true], ['Indirizzo dell\'impianto', i.indirizzo, true], ['Operazione (R o D)', i.operazione, true], ['Autorizzazione', i.autorizzazione, true]]],
    ['Campo 4: trasportatore', [['Denominazione', a.ragione, true], ['Codice fiscale', cf, true], ['Numero di iscrizione all\'Albo', S.fir.albo, true]]],
    ['Campo 6: rifiuto', [['Provenienza', PROVENIENZE[v.provenienza] || '', true], ['Codice EER', '20 02 01'], ['Descrizione', 'Rifiuti biodegradabili'], ['Quantità', quanto(v.quantita, v.unita)], ['Peso verificato in partenza', v.verificato ? 'Sì' : 'No'],
      ['Stato fisico', 'S, solido non polverulento'], ['Aspetto esteriore', v.colli ? `${v.colli} ${v.colli === 1 ? 'collo' : 'colli'}` : 'Alla rinfusa']]],
    ['Campi 8 e 9: trasporto', [['Conducente', v.conducente, true], ['Data di inizio', giornoIt(v.data)], ['Ora di inizio', v.ora, true], ['Targa', v.targa, true]]],
  ];
}
const mancanti = v => riquadri(v).flatMap(([, righe]) => righe).filter(([, valore, serve]) => serve && !valore).length;
const fase = v => v.ritorno ? ['accettato', 'Chiuso'] : v.numero ? ['inviato', 'Manca la copia'] : mancanti(v) ? ['bozza', 'Da completare'] : ['bozza', 'FIR da fare'];

export async function statoViaggi() {
  const l = await viaggi(), n = l.filter(v => !v.ritorno).length;
  return { totale: l.length, testo: n ? `${n} ${n === 1 ? 'viaggio aperto' : 'viaggi aperti'}` : l.length ? `${l.length} in archivio` : 'Dati del formulario pronti da copiare' };
}

export const rigaViaggio = v => `<a class="passo" href="#viaggio-${esc(v.id)}"><span><b>${esc(v.cliente || v.luogo)}</b><small>${giornoIt(v.data)}, ${esc(quanto(v.quantita, v.unita))}</small>
  <small>${esc(v.impianto.nome || 'Impianto da indicare')}</small></span><em class="stato ${fase(v)[0]}">${fase(v)[1]}</em>${icona('avanti')}</a>`;
export const viaggiDi = async cantiere => ordina((await viaggi()).filter(v => v.cantiere === cantiere));

export async function vistaViaggi(el) {
  const tutti = ordina(await viaggi());
  el.innerHTML = `<h1>Rifiuti verdi</h1><p>Per ogni viaggio all'impianto l'app prepara i dati del formulario (FIR). Tu li copi sul sito RENTRI, che dà il numero e il modulo da stampare.</p>
    <button class="largo" id="nuovo">${icona('piu')} Nuovo viaggio</button>
    ${tutti.map(rigaViaggio).join('') || '<p class="vuoto">Non hai ancora segnato viaggi.</p>'}
    <h2>Dati fissi</h2>
    <label class="campo"><span>Numero di iscrizione all'Albo Gestori Ambientali</span><input data-f="albo" value="${esc(S.fir.albo)}" autocomplete="off"><small>È scritto nel provvedimento di iscrizione del furgone</small></label>
    <label class="campo"><span>Targa del furgone</span><input data-f="targa" value="${esc(S.fir.targa)}" autocomplete="off" autocapitalize="characters"></label>
    <label class="campo"><span>Conducente</span><input data-f="conducente" value="${esc(S.fir.conducente)}" autocomplete="off"></label>
    <p class="aiuto">Il resto arriva da Azienda, <a href="#dati">Dati azienda</a>. Le modifiche si salvano da sole sul telefono.</p>`;
  $('#nuovo', el).onclick = () => schedaViaggio(null);
  $$('[data-f]', el).forEach(i => { i.onchange = () => { S.fir[i.dataset.f] = i.dataset.f === 'targa' ? pulisciTarga(i.value) : i.value.trim(); i.value = S.fir[i.dataset.f]; salva('fir'); }; });
}
const pulisciTarga = t => t.replace(/\s/g, '').toUpperCase();

// v: viaggio da modificare, oppure null. partenza: dati già noti di uno nuovo.
export async function schedaViaggio(v, partenza = {}) {
  const siti = (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato), passati = ordina(await viaggi()), ultimo = passati[0];
  const x = v || { cantiere: '', ...Object.fromEntries(TESTI_VIAGGIO.map(k => [k, ''])), data: oggi(), targa: S.fir.targa, conducente: S.fir.conducente, quantita: null, unita: ultimo?.unita || 'kg', verificato: false, colli: null,
    provenienza: ultimo?.provenienza || '', impianto: ultimo ? { ...ultimo.impianto } : Object.fromEntries(TESTI_IMPIANTO.map(k => [k, ''])), ritorno: '', ...partenza };
  const impianti = new Map();
  for (const p of passati) if (p.impianto.nome && !impianti.has(p.impianto.nome.toLowerCase())) impianti.set(p.impianto.nome.toLowerCase(), p.impianto);
  const testo = (k, n, valore, attr = '', aiuto = '') => `<label class="campo"><span>${n}</span><input name="${k}" value="${esc(valore)}" autocomplete="off" ${attr}>${aiuto ? `<small>${aiuto}</small>` : ''}</label>`;
  const scelte = (mappa, scelto) => Object.entries(mappa).map(([k, n]) => `<option value="${k}" ${k === scelto ? 'selected' : ''}>${n}</option>`).join('');
  const d = finestra(`<form novalidate><h2>${v ? 'Modifica viaggio' : 'Nuovo viaggio'}</h2>
    <p class="aiuto">Serve un FIR per ogni giardino da cui porti via il verde.</p>
    ${siti.length ? `<label class="campo"><span>Cantiere</span><select name="cantiere"><option value="">Altro luogo</option>${siti.map(c => `<option value="${esc(c.id)}" ${c.id === x.cantiere ? 'selected' : ''}>${esc([c.cliente.nome, c.indirizzo].filter(Boolean).join(', '))}</option>`).join('')}</select></label>` : ''}
    ${testo('cliente', 'Cliente', x.cliente)}${testo('luogo', 'Luogo di produzione', x.luogo, '', 'Indirizzo del giardino, con il comune')}
    <div class="griglia2">${testo('data', 'Data', x.data, 'type="date"')}${testo('ora', 'Ora di partenza', x.ora, 'type="time"')}</div>
    <div class="griglia2">${testo('quantita', 'Quantità', perCampo(x.quantita), 'inputmode="decimal"')}<label class="campo"><span>Unità</span><select name="unita">${scelte(UNITA_VERDE, x.unita)}</select></label></div>
    <p class="aiuto">Può essere una stima: il peso esatto lo scrive l'impianto.</p>
    <label class="spunta"><input type="checkbox" name="verificato" ${x.verificato ? 'checked' : ''}> L'ho pesato prima di partire</label>
    ${testo('colli', 'Numero di sacchi o contenitori', perCampo(x.colli), 'inputmode="numeric"', 'Lascia vuoto se il verde è sfuso')}
    <label class="campo"><span>Provenienza del rifiuto</span><select name="provenienza"><option value="">Da indicare</option>${scelte(PROVENIENZE, x.provenienza)}</select><small>Se non sai quale scegliere, chiedi all'impianto o al consulente: per le aziende agricole può cambiare</small></label>
    <h3>Impianto</h3>${testo('i-nome', 'Nome dell\'impianto', x.impianto.nome, 'list="v-impianti"', 'Se ci sei già stato, sceglilo dall\'elenco: gli altri dati si compilano da soli')}
    <datalist id="v-impianti">${[...impianti.values()].map(i => `<option value="${esc(i.nome)}">`).join('')}</datalist>
    ${testo('i-cf', 'Codice fiscale', x.impianto.cf)}${testo('i-indirizzo', 'Indirizzo', x.impianto.indirizzo)}
    ${testo('i-autorizzazione', 'Numero di autorizzazione', x.impianto.autorizzazione)}${testo('i-operazione', 'Operazione', x.impianto.operazione, '', 'Per esempio R3 o R13: te la dice l\'impianto')}
    <h3>Furgone</h3>${testo('targa', 'Targa', x.targa, 'autocapitalize="characters"')}${testo('conducente', 'Conducente', x.conducente)}
    <label class="campo"><span>Note</span><textarea name="note" rows="3">${esc(x.note)}</textarea></label>
    <p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div></form>`, 'grande');
  const f = $('form', d);
  if (f.cantiere) f.cantiere.onchange = () => {
    const c = siti.find(s => s.id === f.cantiere.value);
    f.cliente.value = c?.cliente.nome || '';
    f.luogo.value = c?.indirizzo || '';
  };
  f['i-nome'].onchange = () => {
    const i = impianti.get(f['i-nome'].value.trim().toLowerCase());
    // Un impianto nuovo non deve tenere i dati di quello di prima.
    TESTI_IMPIANTO.slice(1).forEach(k => { const c = f['i-' + k]; if (i) c.value = i[k]; else if ([...impianti.values()].some(p => p[k] === c.value)) c.value = ''; });
  };
  f.onsubmit = async e => {
    e.preventDefault();
    const val = k => f[k].value.trim();
    const n = { ...x, id: x.id || nuovoId(), cantiere: f.cantiere ? f.cantiere.value : x.cantiere, cliente: val('cliente'), luogo: val('luogo'), data: f.data.value, ora: f.ora.value, quantita: numero(f.quantita.value), unita: f.unita.value, verificato: f.verificato.checked,
      colli: numero(f.colli.value), provenienza: f.provenienza.value, impianto: Object.fromEntries(TESTI_IMPIANTO.map(k => [k, val('i-' + k)])), targa: pulisciTarga(f.targa.value), conducente: val('conducente'), note: val('note'), creato: x.creato || Date.now(), aggiornato: Date.now() };
    const [campo, errore] = !n.luogo ? ['luogo', 'Scrivi il luogo di produzione.'] : !n.data ? ['data', 'Scegli la data.'] : !(n.quantita > 0) ? ['quantita', 'Scrivi la quantità, per esempio 250.']
      : n.colli !== null && !(Number.isInteger(n.colli) && n.colli > 0) ? ['colli', 'Il numero di sacchi deve essere un numero intero.'] : [];
    $('.errore', d).textContent = errore || '';
    if (errore) return f[campo].focus();
    if (!await registra(n)) return;
    // Targa e conducente scritti la prima volta valgono anche per i viaggi successivi.
    const nuovi = ['targa', 'conducente'].filter(k => !S.fir[k] && n[k]);
    if (nuovi.length) { nuovi.forEach(k => { S.fir[k] = n[k]; }); await salva('fir'); }
    d.close();
    avviso('Viaggio salvato');
    if (location.hash === '#viaggio-' + n.id) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = 'viaggio-' + n.id;
  };
}

const registra = async v => {
  try { await salvaViaggio({ ...v, aggiornato: Date.now() }); return true; } catch { avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); return false; }
};

export async function vistaViaggio(el, id) {
  const v = id && await viaggio(id);
  if (!v) { el.innerHTML = '<h1>Viaggio non trovato</h1><p><a href="#viaggi">Torna ai rifiuti verdi</a></p>'; return; }
  const [classe, nome] = fase(v), n = mancanti(v), sito = (await cantieri()).find(c => c.id === v.cantiere);
  const parti = riquadri(v);
  el.innerHTML = `<h1>Viaggio del ${giornoIt(v.data)}</h1><p><b>${esc(v.cliente || v.luogo)}</b>${v.cliente ? `<br>${esc(v.luogo)}` : ''}${sito ? `<br><a href="#cantiere-${esc(sito.id)}">Apri il cantiere</a>` : ''}</p>
    <p><em class="stato ${classe}">${nome}</em></p>
    ${n ? `<p class="nota gialla">${n === 1 ? 'Manca un dato' : `Mancano ${n} dati`} del formulario. Quelli del viaggio si aggiungono con "Modifica", quelli dell'azienda in <a href="#dati">Dati azienda</a>, l'Albo in <a href="#viaggi">Rifiuti verdi</a>.</p>` : ''}
    <button class="secondario largo" id="modifica">Modifica</button>
    <h2>1. Prendi il numero e compila</h2><p>Apri il sito RENTRI, entra con SPID o carta d'identità elettronica e copia i dati qui sotto. Tocca un dato per copiarlo.</p>
    <a class="bottone largo" href="${SITO}" target="_blank" rel="noopener">Apri il sito RENTRI</a>
    ${parti.map(([t, righe], i) => `<h3>${t}</h3>${righe.map(([k, valore], j) => `<button class="voce" ${valore ? `data-copia="${i}-${j}"` : 'disabled'}><span><small>${k}</small><b>${valore ? esc(valore) : 'Manca'}</b></span>${valore ? '<small>Copia</small>' : ''}</button>`).join('')}`).join('')}
    ${v.note ? `<h3>Tue note</h3><p>${esc(v.note)}</p>` : ''}
    <h2>2. Stampa e firma</h2><p>Stampa due copie e firmale tutte e due prima di partire. Una resta a te, l'altra viaggia con il verde.</p>
    <label class="campo"><span>Numero del FIR</span><input id="numero" value="${esc(v.numero)}" autocomplete="off" autocapitalize="characters"><small>Quello stampato sul modulo dal sito RENTRI</small></label>
    <h2>3. Conserva la copia dell'impianto</h2><p>L'impianto firma e scrive il peso accettato. Conserva la copia firmata per tre anni.</p>
    <label class="campo"><span>Copia firmata ricevuta il</span><input type="date" id="ritorno" value="${esc(v.ritorno)}" min="${esc(v.data)}" max="${oggi()}"></label>
    <div class="azioni"><button class="secondario" id="ripeti">Nuovo viaggio uguale</button><button class="testo rosso" id="elimina">Elimina viaggio</button></div>`;
  $('#modifica', el).onclick = () => schedaViaggio(v);
  $$('[data-copia]', el).forEach(b => { b.onclick = async () => {
    const [i, j] = b.dataset.copia.split('-');
    try { await navigator.clipboard.writeText(parti[i][1][j][1]); avviso(`Copiato: ${parti[i][1][j][0]}`); } catch { avviso('Non riesco a copiare. Tieni premuto sul testo per selezionarlo.', 'errore'); }
  }; });
  const aggiorna = async () => { if (await registra(v)) { const [c, t] = fase(v), e = $('.stato', el); e.className = 'stato ' + c; e.textContent = t; } };
  $('#numero', el).onchange = e => { v.numero = e.target.value.trim(); aggiorna(); };
  $('#ritorno', el).onchange = e => { v.ritorno = e.target.value; aggiorna(); };
  $('#ripeti', el).onclick = () => { const { id: _, creato, aggiornato, ...resto } = v; schedaViaggio(null, { ...resto, impianto: { ...v.impianto }, data: oggi(), ora: '', numero: '', ritorno: '', note: '' }); };
  $('#elimina', el).onclick = async () => {
    if (!await chiedi('Eliminare il viaggio?', 'I formulari vanno conservati per tre anni: elimina solo ciò che hai segnato per errore. Non si può annullare.', 'Elimina', true)) return;
    try { await eliminaViaggio(v.id); } catch { return avviso('Non riesco a eliminare. Riprova.', 'errore'); }
    avviso('Viaggio eliminato');
    location.hash = 'viaggi';
  };
}
