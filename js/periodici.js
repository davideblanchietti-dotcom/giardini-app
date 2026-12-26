// Lavori periodici: che cosa rifare, dove e ogni quanto, con la prossima data.
// L'app chiusa non può avvisare: per questo passa le date al calendario del telefono.
import { cantieri, periodici, salvaPeriodico, eliminaPeriodico } from './db.js';
import { oggi } from './quaderno.js';
import { rapportinoDi } from './rapportini.js';
import { $, $$, esc, avviso, chiedi, finestra, numero, perCampo, nuovoId, icona } from './util.js';

export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const SETTIMANE = [1, 2, 3, 4, 6, 8, 12];
// Cadenze proposte quando si sceglie il lavoro: settimane e stagione, oppure i mesi. Si possono cambiare.
const PROPOSTE = {
  'Taglio erba': { settimane: 2, da: 3, a: 11 }, 'Taglio siepi': { mesi: [6, 9] }, 'Concimazione prato': { mesi: [3, 6, 9] }, 'Potatura': { mesi: [2] },
  'Raccolta foglie': { settimane: 2, da: 10, a: 12 }, 'Diserbo aiuole': { settimane: 4, da: 4, a: 10 }, "Apertura dell'irrigazione": { mesi: [4] }, "Chiusura dell'irrigazione": { mesi: [10] },
};

// Minuti di lavoro, finché Davide non scrive i suoi.
const DURATE = { 'taglio erba': 90, 'taglio siepi': 180, 'concimazione prato': 45, 'potatura': 180, 'raccolta foglie': 90, 'diserbo aiuole': 90 };
export const durataDi = p => p.minuti || DURATE[p.lavoro.toLowerCase()] || 60;

// --- Date, come testo AAAA-MM-GG ---
export const piu = (g, n) => new Date(Date.parse(g + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
export const distanza = (da, a) => Math.round((Date.parse(a + 'T12:00Z') - Date.parse(da + 'T12:00Z')) / 864e5);
const primoDi = (anno, mese) => `${anno}-${String(mese).padStart(2, '0')}-01`;
const meseDi = g => +g.slice(5, 7);
const annoDi = g => +g.slice(0, 4);
const inStagione = (m, { da, a }) => da <= a ? m >= da && m <= a : m >= da || m <= a;
// Il primo dei mesi scelti che comincia dopo il mese di g.
const meseDopo = (g, mesi) => {
  const m = [...mesi].sort((x, y) => x - y), dopo = m.find(x => x > meseDi(g));
  return dopo ? primoDi(annoDi(g), dopo) : primoDi(annoDi(g) + 1, m[0]);
};
// Fuori stagione si passa al primo giorno della prossima stagione.
const aStagione = (g, p) => inStagione(meseDi(g), p) ? g : primoDi(annoDi(g) + (meseDi(g) > p.da ? 1 : 0), p.da);

export function primaData(p, giorno = oggi()) {
  if (!p.mesi.length) return aStagione(giorno, p);
  return p.mesi.includes(meseDi(giorno)) ? primoDi(annoDi(giorno), meseDi(giorno)) : meseDopo(giorno, p.mesi);
}
export function dopoFatto(p, giorno) {
  if (!p.mesi.length) return aStagione(piu(giorno, p.settimane * 7), p);
  // Fatto con un po' di anticipo: vale per la volta in programma, non si ripropone il mese dopo.
  const anticipo = distanza(giorno, p.prossima);
  return meseDopo(anticipo > 0 && anticipo <= 45 ? p.prossima : giorno, p.mesi);
}

// Nei lavori a mesi il primo del mese vuol dire "in quel mese": il ritardo comincia quando il mese finisce.
const tuttoIlMese = p => p.mesi.length > 0 && p.prossima.endsWith('-01');
export const scadenza = p => tuttoIlMese(p) ? piu(primoDi(annoDi(p.prossima) + (meseDi(p.prossima) === 12 ? 1 : 0), meseDi(p.prossima) % 12 + 1), -1) : p.prossima;
const inRitardo = p => scadenza(p) < oggi();
const daFare = p => p.prossima <= piu(oggi(), 7);
const aParole = g => new Date(g + 'T12:00Z').toLocaleDateString('it-IT', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', ...(g.slice(0, 4) === oggi().slice(0, 4) ? {} : { year: 'numeric' }) });
export const quando = p => {
  const n = distanza(oggi(), p.prossima);
  if (tuttoIlMese(p)) return `${inRitardo(p) ? 'Era previsto a' : 'A'} ${MESI[meseDi(p.prossima) - 1]} ${annoDi(p.prossima)}`;
  return n < 0 ? `Era previsto ${aParole(p.prossima)}` : n < 2 ? `${['Oggi', 'Domani'][n]}, ${aParole(p.prossima)}` : aParole(p.prossima)[0].toUpperCase() + aParole(p.prossima).slice(1);
};
const elenca = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`;
const cadenza = p => p.mesi.length ? `${p.mesi.length === 1 ? 'Una volta' : `${p.mesi.length} volte`} l'anno: ${elenca(p.mesi.map(m => MESI[m - 1]))}`
  : `Ogni ${p.settimane === 1 ? 'settimana' : `${p.settimane} settimane`}${p.da === 1 && p.a === 12 ? '' : `, da ${MESI[p.da - 1]} a ${MESI[p.a - 1]}`}`;

// Nome e indirizzo si leggono dal cantiere, così restano aggiornati. Senza cantiere valgono quelli scritti nel lavoro.
export async function lavoriPeriodici() {
  const siti = new Map((await cantieri()).map(c => [c.id, c]));
  return (await periodici()).map(p => { const c = siti.get(p.cantiere); return c ? { ...p, cliente: c.cliente.nome, luogo: c.indirizzo } : p; })
    .sort((a, b) => scadenza(a).localeCompare(scadenza(b)) || a.cliente.localeCompare(b.cliente, 'it') || a.creato - b.creato);
}

export async function statoPeriodici() {
  const l = await lavoriPeriodici(), quanti = l.filter(daFare).length, tardi = l.filter(inRitardo).length;
  return { quanti, testo: !l.length ? 'Taglio erba, siepi e altri lavori da ripetere' : !quanti ? 'Niente da fare nei prossimi 7 giorni'
    : `${quanti} ${quanti === 1 ? 'lavoro' : 'lavori'} da fare entro 7 giorni${tardi ? `, ${tardi} in ritardo` : ''}` };
}

// --- Calendario del telefono ---
// Il collegamento apre un evento già compilato: Davide lo controlla e tocca Salva.
export function collegamento(titolo, giorno, dettagli, luogo = '', regola = '') {
  const g = giorno.replaceAll('-', '');
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: titolo, dates: `${g}T070000/${g}T073000`, ctz: 'Europe/Rome', details: dettagli, ...(luogo && { location: luogo }), ...(regola && { recur: regola }) }).toString().replaceAll('+', '%20');
}
const nelCalendario = p => collegamento([p.lavoro, p.cliente].filter(Boolean).join(', '), p.prossima < oggi() ? oggi() : p.prossima, [cadenza(p), p.note, "Quando l'hai fatto, segnalo nell'app Giardini."].filter(Boolean).join('\n'), p.luogo);
const ogniLunedi = () => {
  const g = piu(oggi(), (8 - new Date(oggi() + 'T12:00Z').getUTCDay()) % 7 || 7);
  return collegamento("Apri l'app Giardini: lavori della settimana", g, `Guarda i lavori periodici da fare.\n${location.origin}${location.pathname}#periodici`, '', 'RRULE:FREQ=WEEKLY;BYDAY=MO');
};

// --- Elenco ---
export const rigaPeriodico = p => `<div class="periodico"><button class="voce" data-p="${esc(p.id)}"><span><b>${esc(p.lavoro)}</b>${p.cliente || p.luogo ? `<small>${esc([p.cliente, p.luogo].filter(Boolean).join(', '))}</small>` : ''}<small>${esc(quando(p))}</small>${inRitardo(p) ? '<em>In ritardo</em>' : ''}</span></button>
  <button class="secondario" data-fatto="${esc(p.id)}" aria-label="Fatto: ${esc([p.lavoro, p.cliente].filter(Boolean).join(', '))}">Fatto</button></div>`;

export function collegaPeriodici(el, lista, dopo) {
  const trova = id => lista.find(p => p.id === id);
  $$('[data-p]', el).forEach(b => { b.onclick = () => schedaPeriodico(trova(b.dataset.p), dopo); });
  $$('[data-fatto]', el).forEach(b => { b.onclick = () => { b.disabled = true; segnaFatto(trova(b.dataset.fatto), oggi(), dopo); }; });
}

async function salva(p) {
  try { await salvaPeriodico({ ...p, aggiornato: Date.now() }); return true; } catch { avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); return false; }
}

export async function segnaFatto(p, giorno, dopo) {
  const n = { ...p, prossima: dopoFatto(p, giorno), fatti: [...new Set([...p.fatti, giorno])].sort() };
  if (!await salva(n)) return dopo();
  const d = finestra(`<h2>Fatto</h2><p>${esc([p.lavoro, p.cliente].filter(Boolean).join(', '))}</p><p class="risultato">Prossima volta: ${esc(quando(n).toLowerCase())}</p>
    <a class="bottone largo" href="${esc(nelCalendario(n))}" target="_blank" rel="noopener">Metti la data nel calendario</a>
    ${p.cliente ? '<button class="secondario largo" id="rapportino">Prepara il rapportino per il cliente</button>' : ''}
    <div class="azioni"><button class="secondario" id="annulla">Annulla: non è fatto</button><button data-chiudi>Va bene</button></div>`);
  $('#annulla', d).onclick = async () => { if (await salva(p)) d.close(); };
  if (p.cliente) $('#rapportino', d).onclick = async () => { d.close(); await rapportinoDi(p, giorno); };
  d.addEventListener('close', dopo);
}

export async function vistaPeriodici(el) {
  const tutti = await lavoriPeriodici(), tra = n => piu(oggi(), n);
  const gruppi = [['In ritardo', inRitardo], ['Da fare entro 7 giorni', daFare], ['Nei prossimi 30 giorni', p => p.prossima <= tra(30)], ['Più avanti', () => true]];
  const resto = [...tutti];
  el.innerHTML = `<h1>Lavori periodici</h1><p>I lavori da ripetere per ogni cliente, con la prossima data.</p>
    <button class="largo" id="nuovo">${icona('piu')} Aggiungi un lavoro</button>
    ${tutti.length ? '<a class="bottone largo" href="#giro">Organizza il giro del giorno</a>' : ''}
    ${gruppi.map(([nome, vale]) => {
      const l = resto.filter(vale);
      l.forEach(p => resto.splice(resto.indexOf(p), 1));
      return l.length ? `<h2>${nome}</h2>${l.map(rigaPeriodico).join('')}` : '';
    }).join('') || '<p class="vuoto">Non hai ancora lavori periodici.</p>'}
    <h2>Farti avvisare dal telefono</h2>
    <p>Quando l'app è chiusa non può avvisarti. Lo fa il calendario del telefono, con un promemoria da creare una volta sola.</p>
    <a class="bottone largo" href="${esc(ogniLunedi())}" target="_blank" rel="noopener">Avvisami ogni lunedì mattina</a>
    <p class="aiuto">Si apre Google Calendar con il promemoria già scritto. Se leggi "Non si ripete", toccalo e scegli "Ogni settimana". Poi tocca "Salva". Per un singolo lavoro, toccalo nell'elenco e scegli "Metti la data nel calendario".</p>`;
  const rivedi = () => { if (el.isConnected) vistaPeriodici(el); };
  $('#nuovo', el).onclick = () => schedaPeriodico(null, rivedi);
  collegaPeriodici(el, tutti, rivedi);
}

// p: lavoro da modificare, oppure null. partenza: dati già noti di uno nuovo.
export async function schedaPeriodico(p, dopo, partenza = {}) {
  const siti = (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato);
  const v = p || { cantiere: '', cliente: '', luogo: '', lavoro: '', settimane: 2, da: 1, a: 12, mesi: [], prossima: '', note: '', minuti: null, fatti: [], ...partenza };
  const lavori = [...new Set([...Object.keys(PROPOSTE), ...(await periodici()).map(x => x.lavoro)])];
  const mesi = scelto => MESI.map((m, i) => `<option value="${i + 1}" ${i + 1 === scelto ? 'selected' : ''}>${m}</option>`).join('');
  const d = finestra(`<form novalidate><h2>${p ? esc(p.lavoro) : 'Nuovo lavoro periodico'}</h2>
    ${p ? `<p><b>${esc(quando(p))}</b><br>${esc(cadenza(p))}</p><div class="azioni"><button type="button" id="fatto">Fatto oggi</button><button type="button" class="secondario" id="rimanda">Rimanda di 7 giorni</button></div>
      <a class="bottone largo" href="${esc(nelCalendario(p))}" target="_blank" rel="noopener">Metti la data nel calendario</a>
      ${p.fatti.length ? `<details><summary>Volte già fatte (${p.fatti.length})</summary><p>${[...p.fatti].reverse().map(g => esc(g.split('-').reverse().join('/'))).join('<br>')}</p></details>` : ''}<h3>Modifica</h3>` : ''}
    <label class="campo"><span>Lavoro</span><input name="lavoro" value="${esc(v.lavoro)}" list="p-lavori" autocomplete="off"><small>Scegli dall'elenco o scrivi il tuo</small></label><datalist id="p-lavori">${lavori.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    ${siti.length ? `<label class="campo"><span>Cantiere</span><select name="cantiere"><option value="">Altro luogo</option>${siti.map(c => `<option value="${esc(c.id)}" ${c.id === v.cantiere ? 'selected' : ''}>${esc([c.cliente.nome, c.indirizzo].filter(Boolean).join(', '))}</option>`).join('')}</select></label>` : ''}
    <div id="altrove"><label class="campo"><span>Cliente</span><input name="cliente" value="${esc(v.cliente)}" autocomplete="off"></label><label class="campo"><span>Luogo</span><input name="luogo" value="${esc(v.luogo)}" autocomplete="off"></label></div>
    <label class="campo"><span>Ogni quanto</span><select name="ogni">${[...new Set([...SETTIMANE, v.settimane])].sort((a, b) => a - b).map(n => `<option value="${n}" ${!v.mesi.length && n === v.settimane ? 'selected' : ''}>${n === 1 ? 'Ogni settimana' : `Ogni ${n} settimane`}</option>`).join('')}<option value="mesi" ${v.mesi.length ? 'selected' : ''}>Una o più volte l'anno</option></select></label>
    <div class="griglia2" id="stagione"><label class="campo"><span>Dal mese di</span><select name="da">${mesi(v.da)}</select></label><label class="campo"><span>Al mese di</span><select name="a">${mesi(v.a)}</select></label></div>
    <fieldset id="mesi"><legend>In quali mesi</legend><div class="mesi">${MESI.map((m, i) => `<label class="spunta"><input type="checkbox" name="mese" value="${i + 1}" ${v.mesi.includes(i + 1) ? 'checked' : ''}> ${m}</label>`).join('')}</div></fieldset>
    <label class="campo"><span>Prossima volta</span><input name="prossima" type="date" value="${esc(v.prossima)}"><small id="nota-data"></small></label>
    <label class="campo"><span>Quanto dura, in ore</span><input name="ore" value="${v.minuti ? perCampo(+(v.minuti / 60).toFixed(2)) : ''}" inputmode="decimal" autocomplete="off"><small>Serve per organizzare il giro dei lavori. Per esempio 1,5</small></label>
    <label class="campo"><span>Note</span><textarea name="note" rows="2">${esc(v.note)}</textarea></label>
    <p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div>
    ${p ? '<div class="azioni"><button type="button" class="testo rosso" id="via">Elimina questo lavoro</button></div>' : ''}</form>`, 'grande');
  const f = $('form', d);
  let dataScelta = !!p; // finché la data non è toccata a mano, segue la cadenza
  const letta = () => {
    const aMesi = f.ogni.value === 'mesi';
    return { settimane: aMesi ? v.settimane : +f.ogni.value, da: +f.da.value, a: +f.a.value, mesi: aMesi ? [...f.mese].filter(x => x.checked).map(x => +x.value) : [] };
  };
  const mostra = () => {
    const c = letta(), aMesi = f.ogni.value === 'mesi';
    $('#altrove', d).hidden = !!f.cantiere?.value;
    $('#stagione', d).hidden = aMesi;
    $('#mesi', d).hidden = !aMesi;
    if (!dataScelta) f.prossima.value = aMesi && !c.mesi.length ? '' : primaData(c);
    $('#nota-data', d).textContent = c.mesi.length && f.prossima.value.endsWith('-01') ? 'Il primo del mese vale per tutto il mese.' : '';
  };
  f.lavoro.onchange = () => {
    const s = !p && Object.entries(PROPOSTE).find(([k]) => k.toLowerCase() === f.lavoro.value.trim().toLowerCase())?.[1];
    if (!s) return;
    f.ogni.value = s.mesi ? 'mesi' : s.settimane;
    if (s.mesi) f.mese.forEach(x => { x.checked = s.mesi.includes(+x.value); }); else { f.da.value = s.da; f.a.value = s.a; }
    mostra();
  };
  if (f.cantiere) f.cantiere.onchange = mostra;
  // Cambiare la cadenza ricalcola la data: quella vecchia non varrebbe più.
  for (const x of [f.ogni, f.da, f.a, ...f.mese]) x.onchange = () => { dataScelta = false; mostra(); };
  f.prossima.onchange = () => { dataScelta = true; mostra(); };
  mostra();
  f.onsubmit = async e => {
    e.preventDefault();
    const c = letta(), sito = siti.find(x => x.id === f.cantiere?.value), lavoro = f.lavoro.value.trim(), g = f.prossima.value, ore = numero(f.ore.value);
    const [campo, errore] = !lavoro ? ['lavoro', 'Scrivi il lavoro, per esempio Taglio erba.'] : f.ogni.value === 'mesi' && !c.mesi.length ? ['ogni', 'Scegli almeno un mese.'] : !g ? ['prossima', 'Scegli la prossima data.'] : ore !== null && !(ore > 0 && ore <= 24) ? ['ore', 'Scrivi le ore, per esempio 1,5.'] : [];
    $('.errore', d).textContent = errore || '';
    if (errore) return f[campo].focus();
    const n = { ...v, ...c, id: v.id || nuovoId(), lavoro, cantiere: sito?.id || '', cliente: sito ? sito.cliente.nome : f.cliente.value.trim(), luogo: sito ? sito.indirizzo : f.luogo.value.trim(), prossima: g, minuti: ore ? Math.max(1, Math.round(ore * 60)) : null, note: f.note.value.trim(), creato: v.creato || Date.now() };
    if (!await salva(n)) return;
    d.close();
    avviso('Lavoro salvato');
    dopo();
  };
  if (!p) return;
  $('#fatto', d).onclick = () => { d.close(); segnaFatto(p, oggi(), dopo); };
  $('#rimanda', d).onclick = async () => {
    const n = { ...p, prossima: piu(p.prossima > oggi() ? p.prossima : oggi(), 7) };
    if (!await salva(n)) return;
    d.close();
    avviso(`Rimandato: ${aParole(n.prossima)}`);
    dopo();
  };
  $('#via', d).onclick = async () => {
    if (!await chiedi('Eliminare il lavoro periodico?', 'Spariscono anche le date in cui l\'hai fatto. Se l\'hai messo nel calendario, lì va tolto a mano.', 'Elimina', true)) return;
    try { await eliminaPeriodico(p.id); } catch { return avviso('Non riesco a eliminare. Riprova.', 'errore'); }
    d.close();
    avviso('Lavoro eliminato');
    dopo();
  };
}
