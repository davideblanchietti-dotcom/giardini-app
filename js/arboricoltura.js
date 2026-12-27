// Potature e abbattimenti di alberi ad alto fusto: piante, modo di lavorare, stima e preventivo.
import { S, salva } from './stato.js';
import { cantieri, cantiere, salvaCantiere, alberature, alberatura, salvaAlberatura, eliminaAlberatura, preventivo, vociListino } from './db.js';
import { INTERVENTI, CHIOME, OSTACOLI, SALUTE, MODI, RAMAGLIE, TRONCHI, CLASSI, vociArbo, nuovaPianta, oreTaglio, stima, calcola, modiPossibili, mercato, controlli, descrivi } from './stima.js';
import { salvaNuovo, daVoce, numeroDi, unitaBreve } from './preventivi.js';
import { prezzoCliente, ricaricoDi } from './dati.js';
import { modificaVoce } from './listino.js';
import { campo, lega, tra, salvataggio } from './impostazioni.js';
import { partenza, postoCantiere, tratto, minutiPer, durata } from './giro.js';
import { comuneDi } from './meteo.js';
import { $, $$, esc, avviso, chiedi, finestra, numero, perCampo, euro, nuovoId, icona } from './util.js';

const GRUPPO = 'Potature e abbattimenti';
const intero = n => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 }).format(n), uno = n => perCampo(Math.round(n * 10) / 10);
const opzioni = (mappa, scelto, testo = x => x[0]) => Object.entries(mappa).map(([k, v]) => `<option value="${k}" ${k === scelto ? 'selected' : ''}>${esc(testo(v))}</option>`).join('');
const quante = l => { const n = l.piante.reduce((t, p) => t + p.n, 0); return n === 1 ? '1 pianta' : `${n} piante`; };

export async function elencoAlberature() {
  const siti = new Map((await cantieri()).map(c => [c.id, c]));
  return (await alberature()).filter(a => siti.has(a.cantiere)).map(a => ({ ...a, sito: siti.get(a.cantiere) })).sort((a, b) => b.aggiornato - a.aggiornato);
}
export async function statoArboricoltura() {
  const n = (await elencoAlberature()).length;
  return n ? `${n} ${n === 1 ? 'stima' : 'stime'}` : 'Stima il prezzo con cestello o treeclimbing';
}
export const rigaAlberatura = a => `<a class="passo" href="#alberatura-${esc(a.id)}"><span><b>${esc(a.sito.cliente.nome)}</b><small>${esc(a.sito.indirizzo)}</small>
  <small>${a.piante.length ? `${quante(a)}: ${esc([...new Set(a.piante.map(p => p.specie || 'albero'))].join(', '))}` : 'Piante da inserire'}</small></span>${icona('avanti')}</a>`;

export async function vistaArboricoltura(el) {
  const tutte = await elencoAlberature();
  el.innerHTML = `<h1>${GRUPPO}</h1><p>Inserisci le piante e il modo di lavorare: l'app stima ore, mezzi e strada e prepara il preventivo.</p>
    <button class="largo" id="nuova">${icona('piu')} Nuova stima</button>
    ${tutte.map(rigaAlberatura).join('') || '<p class="vuoto">Non hai ancora stime.</p>'}
    <a class="scelta" href="#costiarbo"><b>Costi e regole</b><span>Treeclimber, cestello, tempi e prezzi per altezza</span>${icona('avanti')}</a>`;
  $('#nuova', el).onclick = schedaNuova;
}

export async function apriAlberatura(cantiereId) {
  const a = { id: nuovoId(), cantiere: cantiereId, modo: '', accesso: true, climber: 1, persone: 1, km: null, ramaglie: 'via', tronchi: 'posto', pratica: false, voci: 'pianta', preventivo: '', piante: [], creato: Date.now(), aggiornato: Date.now() };
  try { await salvaAlberatura(a); } catch { return avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); }
  location.hash = 'alberatura-' + a.id;
}

async function schedaNuova() {
  const siti = (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato);
  const d = finestra(`<form novalidate><h2>Nuova stima</h2>
    ${siti.length ? `<label class="campo"><span>Cliente</span><select name="cantiere">${siti.map(c => `<option value="${esc(c.id)}">${esc([c.cliente.nome, c.indirizzo].filter(Boolean).join(', '))}</option>`).join('')}<option value="">Cliente nuovo</option></select></label>` : ''}
    <div id="altro"><label class="campo"><span>Nome del cliente</span><input name="nome" autocomplete="off"></label><label class="campo"><span>Indirizzo, con il comune</span><input name="indirizzo" autocomplete="off"><small>Serve per calcolare la strada</small></label></div>
    <p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Crea</button></div></form>`), f = $('form', d);
  const mostra = () => { $('#altro', d).hidden = !!f.cantiere?.value; };
  mostra();
  if (f.cantiere) f.cantiere.onchange = mostra;
  f.onsubmit = async e => {
    e.preventDefault();
    let id = f.cantiere?.value;
    if (!id) {
      const nome = f.nome.value.trim();
      if (!nome) { $('.errore', d).textContent = 'Scrivi il nome del cliente.'; return f.nome.focus(); }
      id = nuovoId();
      try { await salvaCantiere({ id, cliente: { nome, telefono: '', email: '', cf: '' }, indirizzo: f.indirizzo.value.trim(), note: '', rischi: {}, sole: '', altriRischi: '', creato: Date.now(), aggiornato: Date.now() }); } catch { return avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); }
    }
    await apriAlberatura(id);
  };
}

// La strada di sola andata: quella scritta a mano, oppure stimata dalla posizione del cantiere.
function stradaPer(l, sito) {
  if (l.km !== null) return { km: l.km, min: l.km ? minutiPer(l.km) : 0 };
  const da = partenza(), a = postoCantiere(sito);
  return { ...tratto(da, a), circa: !(a.posto?.esatto && da.posto?.esatto) };
}

export async function vistaAlberatura(el, id) {
  const l = id && await alberatura(id), sito = l && await cantiere(l.cantiere);
  if (!sito) { el.innerHTML = '<h1>Stima non trovata</h1><p><a href="#arboricoltura">Torna a potature e abbattimenti</a></p>'; return; }
  const fatto = l.preventivo && await preventivo(l.preventivo), comune = comuneDi(sito)?.nome || '';
  let voci = vociArbo(await vociListino());
  const conta = (k, n, aiuto = '') => `<label class="campo"><span>${n}</span><select data-l="${k}">${[1, 2, 3, 4].map(x => `<option ${x === l[k] ? 'selected' : ''}>${x}</option>`).join('')}</select>${aiuto}</label>`;
  el.innerHTML = `<h1>${GRUPPO}</h1><p><b>${esc(sito.cliente.nome)}</b>${sito.indirizzo ? `<br>${esc(sito.indirizzo)}` : ''}<br><a href="#cantiere-${esc(sito.id)}">Apri il cantiere</a></p>
    <h2>Piante</h2><div id="piante"></div><button class="largo" id="aggiungi">${icona('piu')} Aggiungi una pianta</button>
    <h2>Modo di lavorare</h2>
    <label class="campo"><span>Come si sale</span><select data-l="modo"><option value="">Il più conveniente</option>${opzioni({ cestello: MODI.cestello, climbing: MODI.climbing }, l.modo, x => x)}</select></label>
    <label class="spunta"><input type="checkbox" data-l="accesso" ${l.accesso ? 'checked' : ''}> Il cestello arriva vicino alle piante</label>
    <div class="griglia2">${conta('climber', 'Treeclimber')}${conta('persone', 'Persone a terra')}</div>
    <label class="campo"><span>Ramaglie</span><select data-l="ramaglie">${opzioni(RAMAGLIE, l.ramaglie)}</select></label>
    <label class="campo"><span>Legna, se si abbatte</span><select data-l="tronchi">${opzioni(TRONCHI, l.tronchi)}</select></label>
    <label class="spunta"><input type="checkbox" data-l="pratica" ${l.pratica ? 'checked' : ''}> Aggiungi la pratica in Comune</label>
    <h2>Strada</h2><label class="campo"><span>Chilometri di sola andata</span><input id="km" value="${perCampo(l.km)}" inputmode="decimal" autocomplete="off" placeholder="Calcolati dall'app"><small id="strada"></small></label>
    <h2>Stima</h2><div id="stima" aria-live="polite"></div>
    <label class="campo"><span>Nel preventivo</span><select data-l="voci"><option value="pianta">Un prezzo per pianta, tutto compreso</option><option value="separate" ${l.voci === 'separate' ? 'selected' : ''}>Voci separate: ore, mezzi, trasporto</option></select></label>
    <button class="largo" id="crea"></button>${fatto ? `<a class="passo" href="#preventivo-${esc(fatto.id)}"><span><b>Preventivo ${numeroDi(fatto)}</b><small>Già creato da questa stima</small></span>${icona('avanti')}</a>` : ''}
    <a class="scelta" href="#costiarbo"><b>Costi e regole</b><span>Treeclimber, cestello, tempi e prezzi per altezza</span>${icona('avanti')}</a>
    <div class="azioni"><button class="testo rosso" id="elimina">Elimina stima</button></div><p class="aiuto">Le modifiche si salvano da sole sul telefono.</p>`;
  $('#crea', el).textContent = fatto ? 'Crea un altro preventivo' : 'Crea il preventivo';

  let esito, strada;
  const registra = () => { l.aggiornato = Date.now(); return salvaAlberatura(l).catch(() => avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore')); };
  function mostra() {
    strada = stradaPer(l, sito);
    $('#strada', el).className = strada.ignoto ? 'errore' : '';
    $('#strada', el).textContent = strada.ignoto ? 'Non riconosco il posto, quindi la strada non è nel prezzo. Scrivi i chilometri, oppure il comune nel cantiere.'
      : `${l.km === null ? 'Stimati' : 'Scritti da te'}: ${uno(strada.km)} km, circa ${durata(strada.min)} per andare${l.km === null && strada.circa ? '. Distanza approssimata: se la conosci, scrivila' : ''}.`;
    $('#piante', el).innerHTML = l.piante.map(p => `<button class="voce" data-pianta="${esc(p.id)}"><span><b>${p.n > 1 ? `${p.n} × ` : ''}${esc(p.specie || 'Albero')}, ${perCampo(p.altezza)} m</b><small>${esc(INTERVENTI[p.intervento].nome)}</small>${p.circonferenza ? '' : '<em>Circonferenza stimata</em>'}</span><strong><small>${uno(oreTaglio(p))} h${p.n > 1 ? ' l\'una' : ''}</small></strong></button>`).join('') || '<p class="vuoto">Aggiungi la prima pianta.</p>';
    $$('[data-pianta]', el).forEach(b => { b.onclick = () => schedaPianta(l, l.piante.find(p => p.id === b.dataset.pianta), dopo); });
    esito = stima(l, voci, strada);
    $('#crea', el).disabled = !esito?.scelta;
    $('#stima', el).innerHTML = !esito ? '<p>Comparirà quando inserisci una pianta.</p>' : !esito.scelta ? '<p class="nota rossa">Il cestello non arriva e la pianta non è sicura per salire: serve un altro mezzo, per esempio una gru. Qui non posso stimare un prezzo.</p>' : risultato(l, esito, comune);
    $$('[data-voce]', el).forEach(b => { b.onclick = () => correggiVoce(b.dataset.voce, voci, async () => { voci = vociArbo(await vociListino()); mostra(); }); });
  }
  const dopo = () => { registra(); mostra(); };
  mostra();
  $$('[data-l]', el).forEach(i => { i.onchange = () => { const k = i.dataset.l; l[k] = i.type === 'checkbox' ? i.checked : typeof l[k] === 'number' ? +i.value : i.value; dopo(); }; });
  $('#km', el).oninput = e => { const n = numero(e.target.value); if (Number.isNaN(n) || n < 0 || n > 500) { $('#strada', el).className = 'errore'; $('#strada', el).textContent = 'Scrivi i chilometri, da 0 a 500.'; return; } l.km = n; dopo(); };
  $('#aggiungi', el).onclick = () => schedaPianta(l, null, dopo);
  $('#crea', el).onclick = async e => {
    e.currentTarget.disabled = true;
    try {
      const p = await salvaNuovo(sito, perPreventivo(l, esito.scelta));
      l.preventivo = p.id;
      await registra();
      location.hash = 'preventivo-' + p.id;
    } catch { avviso('Non riesco a creare il preventivo. Controlla lo spazio libero.', 'errore'); $('#crea', el).disabled = false; }
  };
  $('#elimina', el).onclick = async () => {
    if (!await chiedi('Eliminare la stima?', 'I preventivi già creati restano in archivio. Non si può annullare.', 'Elimina', true)) return;
    await eliminaAlberatura(l.id);
    avviso('Stima eliminata');
    location.hash = 'arboricoltura';
  };
}

function risultato(l, { prove, scelta: s }, comune) {
  const riga = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
  const altro = l.modo && s.modo !== l.modo ? `<p class="nota gialla">${s.modo === 'terra' ? 'Queste piante si lavorano da terra.' : l.modo === 'cestello' ? 'Il cestello non arriva: ho calcolato il treeclimbing.' : 'Pianta instabile: ho calcolato il cestello.'}</p>` : '';
  const prezzi = l.piante.map(p => [mercato(p), p.n]), noti = prezzi.every(x => x[0]);
  const min = noti && prezzi.reduce((t, [m, n]) => t + m[0] * n, 0), max = noti && prezzi.every(([m]) => m[1]) ? prezzi.reduce((t, [m, n]) => t + m[1] * n, 0) : null;
  const piante = s.perPianta.reduce((t, x) => t + x.prezzo * x.quantita, 0);
  const confronto = max && piante > max ? ' <b>La stima è più alta: controlla le ore prima di darla.</b>' : noti && piante < min ? ' <b>La stima è più bassa: controlla di non aver dimenticato qualcosa.</b>' : '';
  const daVerificare = [...new Map(s.indicative.map(v => [v.id, v])).values()];
  return `${altro}<p class="risultato">${euro(s.totale)} + IVA<br>${MODI[s.modo]}, ${s.giorni === 0.5 ? 'mezza giornata' : s.giorni === 1 ? 'una giornata' : `${perCampo(s.giorni)} giornate`}</p>
    ${prove.length > 1 ? `<dl class="conti">${prove.map((x, i) => riga(`${MODI[x.modo]}${i ? '' : ', costa meno'}`, euro(x.totale))).join('')}</dl>` : ''}
    ${daVerificare.length ? `<div class="nota gialla">Prezzi indicativi da correggere, tocca per mettere i tuoi:${daVerificare.map(v => `<br><button class="testo" data-voce="${esc(v.id)}">${esc(v.nome)}: ${euro(v.costo)} / ${esc(v.unita)}</button>`).join('')}</div>` : ''}
    ${noti ? `<p>Prezzi trovati sul mercato per piante così: ${max ? `da ${intero(min)} a ${intero(max)} €` : `da ${intero(min)} € in su`}. I più bassi sono di appalti pubblici, spesso senza smaltimento.${confronto}</p>` : ''}
    ${controlli(l, comune).map(t => `<p class="nota gialla">${esc(t)}</p>`).join('')}
    ${s.modo === 'climbing' ? `<p class="nota gialla">Con le funi serve sempre qualcuno a terra, e nella squadra una persona formata per il recupero in quota.</p>` : ''}
    <details class="solo"><summary>Solo per te: da dove viene il prezzo</summary><dl>
      ${riga('Ore di lavoro', durata(s.ore * 60))}${riga('Viaggi', `${s.viaggi} andata e ritorno`)}${riga(s.poche ? 'Ramaglie, poche: caricate intere' : 'Ramaglie cippate', `circa ${uno(s.cippato * (s.poche ? 3 : 1))} m³`)}${s.legno ? riga('Legna', `circa ${uno(s.legno)} m³`) : ''}
      ${[...s.comuni, ...s.proprie].map(({ voce: v, q }) => riga(`${esc(v.nome)}<br><small>${perCampo(q)} ${esc(unitaBreve(v.unita))} × ${euro(v.costo)}</small>`, euro(v.costo * q))).join('')}
      ${riga('<b>I tuoi costi</b>', `<b>${euro(s.costo)}</b>`)}${riga('<b>Margine</b>', `<b>${euro(s.totale - s.costo)}</b>`)}</dl>
      <p class="aiuto">Le ore comprendono il ${perCampo(S.arbo.imprevisti)}% di imprevisti. Tempi e volumi sono stime: controllali prima di dare il prezzo.</p></details>`;
}

function perPreventivo(l, s) {
  const iva = S.condizioni.iva, riga = x => ({ id: nuovoId(), gruppo: GRUPPO, iva, ...x });
  const abbatte = l.piante.some(p => INTERVENTI[p.intervento].abbatte), pota = l.piante.some(p => !INTERVENTI[p.intervento].abbatte);
  const proprie = s.proprie.map(({ voce, q }) => daVoce(voce, GRUPPO, q));
  return {
    oggetto: abbatte && pota ? 'Potatura e abbattimento di alberi' : abbatte ? 'Abbattimento di alberi' : 'Potatura di alberi',
    righe: l.voci === 'separate' ? [...s.comuni.map(({ voce, q }) => daVoce(voce, GRUPPO, q)), ...proprie] : [...s.perPianta.map(riga), ...proprie],
    note: [l.voci === 'separate' && `Lavori: ${l.piante.map(p => `${p.n > 1 ? `${p.n} × ` : ''}${descrivi(p, s.modo)}`).join('; ')}.`,
      `${s.poche ? 'Ramaglie portate via' : RAMAGLIE[l.ramaglie][1]}.${abbatte ? ` ${TRONCHI[l.tronchi][1]}.` : ''}`,
      abbatte && !l.pratica && 'Autorizzazioni del Comune e piante sostitutive escluse.', 'Occupazione di suolo pubblico esclusa.'].filter(Boolean).join(' '),
  };
}

function schedaPianta(l, p, dopo) {
  const v = p || nuovaPianta(), testo = (k, n, aiuto = '', attr = 'inputmode="decimal"') => `<label class="campo"><span>${n}</span><input name="${k}" value="${esc(typeof v[k] === 'string' ? v[k] : perCampo(v[k]))}" autocomplete="off" ${attr}>${aiuto ? `<small>${aiuto}</small>` : ''}</label>`;
  const scelta = (k, n, mappa, t) => `<label class="campo"><span>${n}</span><select name="${k}">${opzioni(mappa, v[k], t)}</select></label>`;
  const d = finestra(`<form novalidate><h2>${p ? 'Modifica pianta' : 'Nuova pianta'}</h2>
    ${testo('specie', 'Specie', 'Per esempio cedro, tiglio, abete', '')}
    <div class="griglia2">${testo('altezza', 'Altezza (m)')}${testo('n', 'Quante uguali', '', 'inputmode="numeric"')}</div>
    ${testo('circonferenza', 'Circonferenza del tronco (cm)', 'Con il metro da sarta, a 1,30 m da terra. Se la lasci vuota la stimo dall\'altezza.')}
    ${scelta('intervento', 'Lavoro', INTERVENTI, x => x.nome)}${scelta('chioma', 'Chioma', CHIOME)}${scelta('ostacoli', 'Che cosa c\'è sotto', OSTACOLI)}${scelta('salute', 'Stato della pianta', SALUTE)}
    <label class="spunta" id="ceppo"><input type="checkbox" name="ceppaia" ${v.ceppaia ? 'checked' : ''}> Fresa anche la ceppaia</label>
    ${testo('ore', 'Ore di taglio, se le sai già (facoltativo)', ' ')}<p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div>
    ${p ? '<button type="button" class="testo rosso" id="togli">Togli questa pianta</button>' : ''}</form>`, 'grande'), f = $('form', d);
  const leggi = () => ({ id: v.id, specie: f.specie.value.trim(), n: numero(f.n.value) ?? 1, altezza: numero(f.altezza.value), circonferenza: numero(f.circonferenza.value) || null, chioma: f.chioma.value, intervento: f.intervento.value,
    ostacoli: f.ostacoli.value, salute: f.salute.value, ceppaia: f.ceppaia.checked && !!INTERVENTI[f.intervento.value].abbatte, ore: numero(f.ore.value) || null });
  const aggiorna = () => {
    const x = leggi();
    $('#ceppo', d).hidden = !INTERVENTI[x.intervento].abbatte;
    $('[name=ore] ~ small', d).textContent = x.altezza > 0 && x.altezza <= 60 ? `Per una pianta sola. La mia stima è ${uno(oreTaglio({ ...x, circonferenza: x.circonferenza > 0 ? x.circonferenza : null, ore: null }))} ore.` : 'Per una pianta sola. Valgono al posto della mia stima.';
  };
  f.oninput = aggiorna;
  aggiorna();
  f.onsubmit = e => {
    e.preventDefault();
    const x = leggi(), tra = (n, a, b) => n >= a && n <= b;
    const errore = x.altezza === null || !tra(x.altezza, 1, 60) ? ['altezza', 'Scrivi l\'altezza in metri, da 1 a 60.'] : !Number.isInteger(x.n) || !tra(x.n, 1, 200) ? ['n', 'Scrivi quante piante, da 1 a 200.']
      : Number.isNaN(numero(f.circonferenza.value)) || x.circonferenza !== null && !tra(x.circonferenza, 5, 1000) ? ['circonferenza', 'Scrivi la circonferenza in centimetri, da 5 a 1000, oppure lasciala vuota.']
      : Number.isNaN(numero(f.ore.value)) || x.ore !== null && !tra(x.ore, 0.1, 100) ? ['ore', 'Scrivi le ore, da 0,1 a 100, oppure lascia vuoto.'] : null;
    if (errore) { $('.errore', d).textContent = errore[1]; return f[errore[0]].focus(); }
    if (p) l.piante[l.piante.indexOf(p)] = x; else l.piante.push(x);
    d.close();
    dopo();
  };
  if (p) $('#togli', d).onclick = () => { l.piante.splice(l.piante.indexOf(p), 1); d.close(); dopo(); };
}

// Apre la voce del listino. Se manca, la prepara con il codice giusto: salvandola il calcolo la trova.
async function correggiVoce(id, voci, dopo) {
  const v = Object.values(voci).find(x => x.id === id), tutte = await vociListino();
  if (v.manca) { const { manca, ...modello } = v; modificaVoce(null, tutte, dopo, modello); } else modificaVoce(v, tutte, dopo);
}

let intervento = 'pezzi';
export async function vistaCostiArbo(el) {
  const voci = vociArbo(await vociListino());
  el.innerHTML = `<h1>Costi e regole</h1><h2>I tuoi costi</h2><p>Sono voci del listino, senza IVA. Il ricarico si aggiunge dopo. Tocca una voce per correggerla.</p>
    ${Object.values(voci).map(v => `<button class="voce" data-voce="${esc(v.id)}"><span><b>${esc(v.nome)}</b><small>Costo ${euro(v.costo)} + ${perCampo(ricaricoDi(v))}%</small>${v.daVerificare ? '<em>Da verificare</em>' : ''}</span><strong>${euro(prezzoCliente(v))}<small>al cliente / ${esc(v.unita)}</small></strong></button>`).join('')}
    <h2>Regole del calcolo</h2>
    ${campo('arbo', 'tempi', 'Tempi, % rispetto alla stima dell\'app', 'inputmode="numeric"', '100 = come li stima l\'app, 120 = il 20% in più')}
    ${campo('arbo', 'imprevisti', 'Imprevisti, % di ore in più', 'inputmode="numeric"')}
    ${campo('arbo', 'minimoCestello', 'Cestello: ore minime che paghi', 'inputmode="decimal"')}
    <label class="spunta"><input type="checkbox" id="viaggio" ${S.arbo.viaggioCestello ? 'checked' : ''}> Il cestello si paga anche durante il viaggio</label>
    ${campo('arbo', 'carico', 'Materiale per viaggio (m³)', 'inputmode="decimal"')}${salvataggio}
    <h2>Prezzi per altezza</h2><p>Una pianta sola, chioma normale, spazio libero, a 15 km, ramaglie portate via e legna lasciata. Senza IVA, calcolati con i tuoi costi.</p>
    <label class="campo"><span>Lavoro</span><select id="intervento">${opzioni(INTERVENTI, intervento, x => x.nome)}</select></label><div id="tabella"></div>
    <p class="aiuto">Il mercato è preso il 27 dicembre 2026 da un elenco prezzi comunale del Piemonte e da guide e listini online: serve per orientarsi. Più piante nello stesso giorno costano meno l'una.</p>`;
  const tabella = () => {
    $('#tabella', el).innerHTML = CLASSI.map(([, nome, altezza]) => {
      const p = { ...nuovaPianta(), altezza, intervento }, l = { piante: [p], accesso: true, climber: 1, persone: 1, ramaglie: 'via', tronchi: 'posto', voci: 'pianta' }, m = mercato(p);
      return `<h3>${nome} <small>(calcolo su ${altezza} m)</small></h3><dl class="conti">${modiPossibili(l).map(x => `<div><dt>${MODI[x]}</dt><dd>${euro(calcola(l, x, voci, { km: 15, min: minutiPer(15) }).totale)}</dd></div>`).join('')}<div><dt>Mercato</dt><dd>${m[1] ? `${intero(m[0])}-${intero(m[1])} €` : `da ${intero(m[0])} €`}</dd></div></dl>`;
    }).join('');
  };
  tabella();
  lega(el, 'arbo', { tempi: tra(20, 400), imprevisti: tra(0, 100), minimoCestello: tra(0, 12), carico: tra(0.5, 50) }, tabella);
  $('#viaggio', el).onchange = e => { S.arbo.viaggioCestello = e.target.checked; salva('arbo'); tabella(); };
  $('#intervento', el).onchange = e => { intervento = e.target.value; tabella(); };
  $$('[data-voce]', el).forEach(b => { b.onclick = () => correggiVoce(b.dataset.voce, voci, () => vistaCostiArbo(el)); });
}
