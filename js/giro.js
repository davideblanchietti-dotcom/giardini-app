// Giro dei lavori: che cosa fare in un giorno, in che ordine e con quanta strada.
// Le distanze si stimano nel telefono, dalle posizioni dei cantieri: l'app non manda indirizzi a nessuno.
// Il percorso vero lo calcola Google Maps, quando Davide apre il collegamento.
import { S, salva } from './stato.js';
import { cantieri, preventivi, giri, salvaGiri, salvaPeriodico } from './db.js';
import { lavoriPeriodici, segnaFatto, scadenza, durataDi, quando, piu, distanza } from './periodici.js';
import { oggi } from './quaderno.js';
import { comuneDaNome, comuneDaIndirizzo } from './comuni.js';
import { comuneDi, avvisiPer } from './meteo.js';
import { $, $$, esc, avviso, finestra, numero, perCampo, nuovoId, icona } from './util.js';

const MASSIMO = 12; // luoghi in un giorno: fino a qui l'ordine migliore si calcola in modo esatto
const GIORNO = /^\d{4}-\d{2}-\d{2}$/;

// --- Posizioni ---
// Legge le coordinate copiate da Google Maps, oppure un suo collegamento lungo. Restituisce "45.0703,7.6869" o ''.
export function leggiPunto(testo) {
  let t = String(testo || '');
  try { t = decodeURIComponent(t); } catch { /* resta com'è */ }
  const m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(t) || /(-?\d{1,2}\.\d{3,})\s*[,;\s]\s*(-?\d{1,3}\.\d{3,})/.exec(t)
    || /(\d{1,2},\d{3,})\s*[,;\s]\s*(\d{1,2},\d{3,})/.exec(t);
  if (!m) return '';
  const [lat, lon] = [m[1], m[2]].map(x => +x.replace(',', '.'));
  return lat > 35 && lat < 48 && lon > 6 && lon < 19 ? `${lat.toFixed(5)},${lon.toFixed(5)}` : ''; // Italia
}
export const posizioneAttuale = () => new Promise((ok, no) => {
  if (!navigator.geolocation) return no(new Error('Questo telefono non dà la posizione.'));
  navigator.geolocation.getCurrentPosition(p => {
    const punto = leggiPunto(`${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`);
    if (!punto) no(new Error('La posizione letta non è in Italia: riprova.'));
    else if (p.coords.accuracy > 300) no(new Error('Posizione troppo imprecisa: riprova all\'aperto.'));
    else ok(punto);
  }, e => no(new Error(e.code === 1 ? 'Serve il permesso per la posizione: consentilo nelle impostazioni di Chrome per questa app.' : 'Non riesco a leggere la posizione. Riprova all\'aperto.')),
  { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
});

const daPunto = p => { const [lat, lon] = p.split(',').map(Number); return { lat, lon, esatto: true }; };
const daComune = c => c ? { lat: c.lat, lon: c.lon, esatto: false } : null;
export function partenza() {
  const a = S.azienda, posto = S.giro.punto ? daPunto(S.giro.punto) : daComune(comuneDaNome(a.comune) || comuneDaIndirizzo(a.indirizzo));
  return { key: 'partenza', posto, indirizzo: S.giro.punto || [a.indirizzo, a.cap, a.comune, a.provincia].filter(Boolean).join(' '), nome: S.giro.punto ? 'posizione salvata' : [a.indirizzo, a.comune].filter(Boolean).join(', ') };
}

// --- Strada: stima dalla linea d'aria ---
export function tratto(a, b) {
  if (a.key === b.key) return { km: 0, min: 0 };
  if (!a.posto || !b.posto) return { km: 0, min: 0, ignoto: true };
  const r = Math.PI / 180, h = Math.sin((b.posto.lat - a.posto.lat) * r / 2) ** 2 + Math.cos(a.posto.lat * r) * Math.cos(b.posto.lat * r) * Math.sin((b.posto.lon - a.posto.lon) * r / 2) ** 2;
  // Le strade allungano la linea d'aria di circa un terzo. Dentro un comune senza posizione precisa si contano almeno 2 km.
  const km = Math.max(12742 * Math.asin(Math.sqrt(h)) * 1.35, a.posto.esatto && b.posto.esatto ? 0 : 2);
  return { km, min: minutiPer(km) };
}
export function minutiPer(km) {
  // Prima in paese (25 km/h), poi strade provinciali (45), poi veloci (70), più qualche minuto per partire e parcheggiare.
  return 3 + Math.min(km, 6) / 25 * 60 + Math.min(Math.max(km - 6, 0), 20) / 45 * 60 + Math.max(km - 26, 0) / 70 * 60;
}
export const postoCantiere = c => ({ key: c.id, posto: c.punto ? daPunto(c.punto) : daComune(comuneDi(c)) });

// L'ordine con meno minuti di guida da "da" a "fine", passando per tutti i luoghi. Esatto (Held-Karp).
export function ordineMigliore(da, luoghi, fine) {
  const n = luoghi.length;
  if (n < 2) return [...luoghi];
  const t = luoghi.map(a => luoghi.map(b => tratto(a, b).min)), tutti = (1 << n) - 1;
  const costo = Array.from({ length: 1 << n }, () => new Float64Array(n).fill(Infinity)), prima = Array.from({ length: 1 << n }, () => new Int8Array(n).fill(-1));
  luoghi.forEach((l, i) => { costo[1 << i][i] = tratto(da, l).min; });
  for (let m = 1; m <= tutti; m++) for (let i = 0; i < n; i++) {
    if (costo[m][i] === Infinity) continue;
    for (let j = 0; j < n; j++) {
      const c = costo[m][i] + t[i][j], k = m | 1 << j;
      if (!(m >> j & 1) && c < costo[k][j]) { costo[k][j] = c; prima[k][j] = i; }
    }
  }
  let ultimo = 0, minimo = Infinity;
  luoghi.forEach((l, i) => { const c = costo[tutti][i] + tratto(l, fine).min; if (c < minimo) { minimo = c; ultimo = i; } });
  const giro = [];
  for (let m = tutti, i = ultimo; i >= 0;) { giro.unshift(luoghi[i]); const p = prima[m][i]; m &= ~(1 << i); i = p; }
  return giro;
}
const strada = (da, luoghi, fine) => [...luoghi, fine].reduce((s, l) => { const x = tratto(s.da, l); return { da: l, km: s.km + x.km, min: s.min + x.min }; }, { da, km: 0, min: 0 });

// --- Dati del giorno ---
async function carica() {
  const [siti, ripetuti, tutti] = [await cantieri(), await lavoriPeriodici(), await giri()];
  return { siti: new Map(siti.map(c => [c.id, c])), periodici: new Map(ripetuti.map(p => [p.id, p])), giri: new Map(tutti.map(g => [g.giorno, g])) };
}
const giroDi = (dati, giorno) => dati.giri.get(giorno) || { giorno, tappe: [], manuale: false };

// Nome, indirizzo e "fatto" si leggono da cantieri e lavori periodici, così restano aggiornati.
function risolvi(dati, t, giorno) {
  const p = dati.periodici.get(t.periodico), c = dati.siti.get(p ? p.cantiere : t.cantiere);
  return { ...t, p, sito: c, lavoro: p ? p.lavoro : t.lavoro, cliente: c ? c.cliente.nome : p ? p.cliente : t.cliente, luogo: c ? c.indirizzo : p ? p.luogo : t.luogo, fatto: p ? p.fatti.includes(giorno) : t.fatto };
}
function postoDi(t) {
  const comune = t.sito ? comuneDi(t.sito) : comuneDaIndirizzo(t.luogo);
  return {
    key: t.sito ? t.sito.id : (t.luogo || t.cliente || t.id).toLowerCase(), cliente: t.cliente, luogo: t.luogo, sito: t.sito, comune,
    posto: t.sito?.punto ? daPunto(t.sito.punto) : daComune(comune),
    // Per Google Maps vale l'indirizzo scritto, se manca la posizione. Il comune si aggiunge se nell'indirizzo non c'è.
    indirizzo: t.sito?.punto || [t.luogo, comune && !comuneDaIndirizzo(t.luogo) && comune.nome].filter(Boolean).join(', '),
  };
}
// Più lavori nello stesso posto fanno una tappa sola.
function luoghiDi(dati, g) {
  const m = new Map();
  for (const x of g.tappe) {
    const t = risolvi(dati, x, g.giorno), l = postoDi(t);
    if (!m.has(l.key)) m.set(l.key, { ...l, tappe: [] });
    m.get(l.key).tappe.push(t);
  }
  return [...m.values()];
}
const finito = l => l.tappe.every(t => t.fatto);
const lavoroMin = luoghi => luoghi.reduce((s, l) => s + l.tappe.reduce((a, t) => a + t.minuti, 0), 0);

// I luoghi già finiti restano dove sono, gli altri si riordinano partendo dall'ultimo finito.
function riordina(dati, g) {
  const tutti = luoghiDi(dati, g), base = partenza(), fatti = tutti.filter(finito), resto = tutti.filter(l => !finito(l));
  const da = fatti.at(-1) || base, noti = resto.filter(l => l.posto);
  let giro = ordineMigliore(da, noti, base);
  // Un giro ad anello è lungo uguale nei due versi: si comincia da chi era già più avanti nell'elenco.
  const inverso = [...giro].reverse();
  if (noti.indexOf(inverso[0]) < noti.indexOf(giro[0]) && strada(da, inverso, base).min < strada(da, giro, base).min + 0.01) giro = inverso;
  const ordine = [...fatti, ...giro, ...resto.filter(l => !l.posto)];
  return { ...g, manuale: false, tappe: ordine.flatMap(l => l.tappe.map(t => g.tappe.find(x => x.id === t.id))) };
}

// Minuti di guida in più se si aggiunge un luogo nel punto più comodo del giro.
function inPiu(luoghi, nuovo) {
  if (luoghi.some(l => l.key === nuovo.key)) return 0;
  const base = partenza(), s = [base, ...luoghi.filter(l => l.posto), base];
  let minimo = Infinity;
  for (let i = 1; i < s.length; i++) minimo = Math.min(minimo, tratto(s[i - 1], nuovo).min + tratto(nuovo, s[i]).min - (s.length > 2 ? tratto(s[i - 1], s[i]).min : 0));
  return minimo;
}

const nuovaTappa = (p, extra = {}) => ({ id: nuovoId(), periodico: p?.id || '', cantiere: p?.cantiere || '', cliente: p?.cliente || '', luogo: p?.luogo || '', lavoro: p?.lavoro || '', minuti: p ? durataDi(p) : 60, fatto: false, ...extra });
// Lavori periodici non ancora messi in un giorno, da oggi in poi.
function liberi(dati, giorno) {
  const presi = new Set([...dati.giri.values()].filter(g => g.giorno >= oggi() || g.giorno === giorno).flatMap(g => g.tappe.filter(t => !risolvi(dati, t, g.giorno).fatto || g.giorno === giorno).map(t => t.periodico)));
  return [...dati.periodici.values()].filter(p => !presi.has(p.id) && !p.fatti.includes(giorno));
}

// Riempie la giornata: prima i lavori urgenti, poi quelli vicini al giro, finché bastano le ore.
export function proponi(dati, g) {
  let n = g, resto = liberi(dati, g.giorno).filter(p => p.prossima <= piu(g.giorno, 7)).map(p => ({ p, l: postoDi(risolvi(dati, nuovaTappa(p), g.giorno)) }));
  const senzaPosto = resto.filter(x => !x.l.posto).length, base = partenza(), disponibili = S.giro.ore * 60;
  resto = resto.filter(x => x.l.posto);
  const totale = l => lavoroMin(l) + strada(base, l.filter(x => x.posto), base).min;
  while (resto.length) {
    const luoghi = luoghiDi(dati, n), usati = totale(luoghi);
    const adatti = resto.map(x => ({ ...x, piu: inPiu(luoghi, x.l) }))
      .filter(x => !n.tappe.length || usati + x.piu + durataDi(x.p) <= disponibili && (luoghi.length < MASSIMO || luoghi.some(l => l.key === x.l.key)))
      // Un giorno di margine sulla scadenza vale come sei minuti di strada.
      .map(x => ({ ...x, peso: x.piu + 6 * Math.max(-10, Math.min(14, distanza(g.giorno, scadenza(x.p)))) })).sort((a, b) => a.peso - b.peso);
    if (!adatti.length) break;
    n = riordina(dati, { ...n, tappe: [...n.tappe, nuovaTappa(adatti[0].p)] });
    resto = resto.filter(x => x.p !== adatti[0].p);
  }
  return { giro: n, aggiunti: n.tappe.length - g.tappe.length, rimasti: resto.length, senzaPosto };
}

// --- Testi ---
const aParole = g => { const t = new Date(g + 'T12:00Z').toLocaleDateString('it-IT', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }), n = distanza(oggi(), g); return n === 0 ? `Oggi, ${t}` : n === 1 ? `Domani, ${t}` : t[0].toUpperCase() + t.slice(1); };
export const durata = m => { const x = Math.round(m), h = Math.floor(x / 60), r = x % 60; return [h && `${h} h`, (r || !h) && `${r} min`].filter(Boolean).join(' '); };
const cinque = m => Math.round(m / 5) * 5;
const ora = m => { const x = cinque(m); return `${Math.floor(x / 60) % 24}:${String(x % 60).padStart(2, '0')}`; };
const kmDi = n => `${n < 10 ? perCampo(Math.round(n * 10) / 10) : Math.round(n)} km`;
const quanti = (n, uno, molti) => `${n} ${n === 1 ? uno : molti}`;

export async function statoGiro() {
  const dati = await carica(), g = giroDi(dati, oggi()), luoghi = luoghiDi(dati, g), resta = luoghi.filter(l => !finito(l)).length;
  return { resta, testo: !g.tappe.length ? 'I lavori del giorno, nell\'ordine più comodo' : !resta ? 'Oggi hai finito tutte le tappe' : `Oggi ${quanti(resta, 'tappa', 'tappe')} da fare` };
}

// --- Google Maps ---
// Nei browser del telefono Maps accetta al massimo tre soste prima dell'arrivo: i giri lunghi si dividono in tratti.
export function trattiMaps(luoghi, base, daQui) {
  const fermate = [...luoghi.map(l => l.indirizzo), base.indirizzo].filter(Boolean), tratti = [];
  let da = daQui ? '' : base.indirizzo;
  for (let i = 0; i < fermate.length; i += 4) {
    const f = fermate.slice(i, i + 4), arrivo = f.pop();
    tratti.push('https://www.google.com/maps/dir/?' + new URLSearchParams({ api: 1, travelmode: 'driving', ...(da && { origin: da }), destination: arrivo, ...(f.length && { waypoints: f.join('|') }) }));
    da = arrivo;
  }
  return tratti;
}
const naviga = l => 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: 1, travelmode: 'driving', destination: l.indirizzo, dir_action: 'navigate' });

async function registra(...lista) {
  try { await salvaGiri(lista); return true; } catch { avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); return false; }
}

// --- Pagina ---
export async function vistaGiro(el, id) {
  const giorno = GIORNO.test(id) && !Number.isNaN(Date.parse(id)) ? id : oggi(), dati = await carica(), g = giroDi(dati, giorno);
  const luoghi = luoghiDi(dati, g), base = partenza(), passato = giorno < oggi(), futuro = giorno > oggi();
  const rivedi = () => { if (el.isConnected) vistaGiro(el, id); };
  const conPosto = luoghi.filter(l => l.posto), senza = luoghi.filter(l => !l.posto), circa = conPosto.filter(l => !l.posto.esatto);
  const viaggio = strada(base, conPosto, base), lavoro = lavoroMin(luoghi), [h, m] = S.giro.inizio.split(':').map(Number), via = h * 60 + m, totale = lavoro + viaggio.min;
  const daFare = luoghi.filter(l => !finito(l)), maps = passato ? [] : trattiMaps(daFare, base, !futuro);
  // Lavori singoli rimasti indietro. Quelli periodici tornano da soli nella proposta.
  const indietro = giorno === oggi() ? [...dati.giri.values()].filter(x => x.giorno < giorno).flatMap(x => x.tappe.filter(t => { const r = risolvi(dati, t, x.giorno); return !r.p && !r.fatto; }).map(t => ({ t, giorno: x.giorno }))) : [];
  let orologio = via, prima = base;
  const schede = luoghi.map((l, i) => {
    const x = tratto(prima, l), arrivo = orologio + x.min;
    orologio = arrivo + lavoroMin([l]);
    if (l.posto) prima = l;
    const comune = l.comune, meteo = passato || !comune ? [] : avvisiPer(comune).filter(a => a.giorno === giorno), mosso = l.tappe.find(t => t.p && !t.fatto && t.p.prossima > piu(giorno, 7));
    return `<section class="tappa ${finito(l) ? 'finita' : ''}"><p class="viaggio">${l.posto ? `${kmDi(x.km)}, ${durata(Math.max(1, x.min))} di guida` : 'Strada non calcolata'}</p>
      <div class="chi"><i>${finito(l) ? icona('fatto') : i + 1}</i><div><h2>${l.sito ? `<a href="#cantiere-${esc(l.sito.id)}">${esc(l.cliente)}</a>` : esc(l.cliente || l.luogo || 'Senza indirizzo')}</h2>
        ${l.luogo && (l.sito || l.cliente) ? `<p>${esc(l.luogo)}</p>` : ''}<p class="aiuto">Arrivo verso le ${ora(arrivo)}</p></div></div>
      ${meteo.length ? `<p class="nota gialla">Meteo: ${esc(meteo.map(a => a.testo).join(', '))}</p>` : ''}
      ${mosso ? `<p class="aiuto">${esc(mosso.lavoro)}: la prossima volta è ${esc(quando(mosso.p).toLowerCase())}.</p>` : ''}
      ${l.tappe.map(t => `<div class="periodico"><button class="voce" data-t="${esc(t.id)}"><span><b>${esc(t.lavoro)}</b><small>${durata(t.minuti)}</small></span></button>${t.fatto ? `<em class="stato accettato">Fatto</em>${t.p ? '' : `<button class="testo" data-fatto="${esc(t.id)}">Annulla</button>`}` : futuro ? '' : `<button class="secondario" data-fatto="${esc(t.id)}" aria-label="Fatto: ${esc([t.lavoro, t.cliente].filter(Boolean).join(', '))}">Fatto</button>`}</div>`).join('')}
      ${finito(l) || passato ? '' : `<div class="azioni">${l.indirizzo ? `<a class="bottone" href="${esc(naviga(l))}" target="_blank" rel="noopener">Naviga</a>` : ''}${luoghi.length > 1 ? `<button class="secondario" data-sposta="${i},-1" ${i ? '' : 'disabled'}>Prima</button><button class="secondario" data-sposta="${i},1" ${i < luoghi.length - 1 ? '' : 'disabled'}>Dopo</button>` : ''}</div>`}</section>`;
  }).join('');

  el.innerHTML = `<h1>Giro dei lavori</h1>
    <div class="giorni"><a class="bottone" href="#giro-${piu(giorno, -1)}" aria-label="Giorno prima">${icona('indietro')}</a><label class="campo"><span>${esc(aParole(giorno))}</span><input type="date" id="giorno" value="${giorno}"></label><a class="bottone" href="#giro-${piu(giorno, 1)}" aria-label="Giorno dopo">${icona('avanti')}</a></div>
    ${indietro.length ? `<div class="nota gialla">${quanti(indietro.length, 'lavoro singolo dei giorni scorsi non è segnato come fatto', 'lavori singoli dei giorni scorsi non sono segnati come fatti')}: ${esc(indietro.map(x => [x.t.lavoro, risolvi(dati, x.t, x.giorno).cliente].filter(Boolean).join(', ')).join('; '))}. <button class="testo" id="recupera">Sposta a oggi</button></div>` : ''}
    ${luoghi.length ? `<p class="risultato">${quanti(luoghi.length, 'tappa', 'tappe')}, ${durata(lavoro)} di lavoro<br>Circa ${kmDi(viaggio.km)} e ${durata(cinque(viaggio.min))} di guida<br>Dalle ${ora(via)}, rientro verso le ${ora(via + totale)}</p>
      ${totale > S.giro.ore * 60 + 5 ? `<p class="nota gialla">Superi di ${durata(totale - S.giro.ore * 60)} le ${perCampo(S.giro.ore)} ore della giornata.</p>` : ''}
      ${senza.length ? `<p class="nota rossa">Non riconosco il posto di ${esc(senza.map(l => l.cliente || l.luogo || l.tappe[0].lavoro).join(', '))}: la strada non è nel conto. Scrivi il comune nell'indirizzo o salva la posizione nel cantiere.</p>` : ''}
      ${maps.map((u, i) => `<a class="bottone largo" href="${esc(u)}" target="_blank" rel="noopener">${maps.length > 1 ? `Google Maps, tratto ${i + 1} di ${maps.length}` : 'Apri il percorso in Google Maps'}</a>`).join('')}
      ${g.manuale && daFare.length > 1 && !passato ? '<button class="largo" id="riordina">Rimetti l\'ordine più breve</button>' : ''}${schede}
      <p class="viaggio">${kmDi(tratto(prima, base).km)}, ${durata(Math.max(1, tratto(prima, base).min))} per rientrare</p>` : `<p class="vuoto">${passato ? 'Nessun lavoro in questo giorno.' : 'Nessun lavoro in programma. Fatti proporre un giro, oppure aggiungi i lavori uno per uno.'}</p>`}
    ${passato ? '' : `<button class="${luoghi.length ? 'secondario ' : ''}largo" id="proponi">${luoghi.length ? 'Riempi le ore libere' : 'Proponi il giro'}</button><button class="secondario largo" id="aggiungi">${icona('piu')} Aggiungi un lavoro</button>`}
    ${daFare.length ? '<button class="secondario largo" id="rimanda">Sposta a un altro giorno i lavori non fatti</button>' : ''}
    ${circa.length ? `<details><summary>Rendere più precise le distanze (${circa.length})</summary><p>Di questi posti conosco solo il comune, quindi la strada è approssimata e tra due clienti dello stesso comune l'ordine può non essere il migliore. Apri il cantiere e, in "Cliente e note", salva la posizione.</p>${circa.map(l => l.sito ? `<a class="passo" href="#cantiere-${esc(l.sito.id)}"><span><b>${esc(l.cliente)}</b><small>${esc(l.luogo)}</small></span>${icona('avanti')}</a>` : `<p>${esc([l.cliente, l.luogo].filter(Boolean).join(', '))}</p>`).join('')}</details>` : ''}
    <details id="opzioni"><summary>Partenza e orari</summary><p>Parti e rientri da: <b>${esc(base.nome || 'indirizzo da inserire')}</b>${base.posto ? '' : '. Non riconosco il comune: controlla i Dati azienda o salva la posizione.'}</p>
      <button class="secondario largo" id="qui">Parto da dove sono adesso</button>${S.giro.punto ? '<button class="testo largo" id="sede">Torna all\'indirizzo dell\'azienda</button>' : ''}
      <div class="griglia2"><label class="campo"><span>Inizio</span><input type="time" id="inizio" value="${esc(S.giro.inizio)}"></label><label class="campo"><span>Ore al giorno</span><input id="ore" value="${perCampo(S.giro.ore)}" inputmode="decimal" autocomplete="off"></label></div><p class="aiuto">Le ore comprendono i viaggi.</p></details>
    <p class="aiuto">Distanze e tempi sono stime senza traffico, fatte dal telefono anche senza rete. Quelli veri li vedi in Google Maps, che riceve gli indirizzi solo quando tocchi un suo pulsante.</p>`;

  $('#giorno', el).onchange = e => { if (e.target.value) location.hash = 'giro-' + e.target.value; };
  const fai = (sel, azione) => { const b = $(sel, el); if (b) b.onclick = async () => { b.disabled = true; await azione(); b.disabled = false; }; };
  const trova = i => luoghi.flatMap(l => l.tappe).find(t => t.id === i);
  // Dopo un'aggiunta l'ordine si ricalcola, a meno che Davide non l'abbia deciso a mano.
  const aggiungi = async tappe => {
    const n = { ...g, tappe: [...g.tappe, ...tappe] };
    if (luoghiDi(dati, n).length > MASSIMO) { avviso(`In un giorno entrano al massimo ${MASSIMO} posti.`, 'errore'); return false; }
    return registra(g.manuale ? n : riordina(dati, n));
  };
  fai('#proponi', async () => {
    const r = proponi(dati, g), manca = r.senzaPosto ? ` ${quanti(r.senzaPosto, 'lavoro non ha', 'lavori non hanno')} un indirizzo riconoscibile.` : '';
    if (!r.aggiunti) return avviso((r.rimasti ? 'Nessun altro lavoro entra nelle ore del giorno.' : dati.periodici.size ? 'Non ci sono altri lavori periodici da fare in questi giorni.' : 'Non hai ancora lavori periodici: aggiungi un lavoro a mano.') + manca, manca ? 'errore' : '');
    if (await registra(r.giro)) { avviso(`${quanti(r.aggiunti, 'lavoro aggiunto', 'lavori aggiunti')}.${r.rimasti ? ` ${r.rimasti} per i prossimi giorni.` : ''}${manca}`); rivedi(); }
  });
  fai('#riordina', async () => { if (await registra(riordina(dati, g))) rivedi(); });
  fai('#recupera', async () => {
    if (!await aggiungi(indietro.map(x => x.t))) return;
    const via = new Set(indietro.map(x => x.t.id));
    if (await registra(...[...new Set(indietro.map(x => x.giorno))].map(d => { const v = dati.giri.get(d); return { ...v, tappe: v.tappe.filter(t => !via.has(t.id)) }; }))) rivedi();
  });
  fai('#qui', async () => { try { S.giro.punto = await posizioneAttuale(); if (await salva('giro')) { avviso('Partenza salvata'); rivedi(); } } catch (e) { avviso(e.message, 'errore'); } });
  fai('#sede', async () => { S.giro.punto = ''; if (await salva('giro')) rivedi(); });
  $('#inizio', el).onchange = async e => { if (!e.target.value) return; S.giro.inizio = e.target.value; if (await salva('giro')) rivedi(); };
  $('#ore', el).onchange = async e => { const n = numero(e.target.value); if (!(n >= 1 && n <= 16)) return avviso('Scrivi le ore, da 1 a 16.', 'errore'); S.giro.ore = n; if (await salva('giro')) rivedi(); };
  if ($('#aggiungi', el)) $('#aggiungi', el).onclick = () => schedaAggiungi(dati, giorno, luoghi, aggiungi, rivedi);
  if ($('#rimanda', el)) $('#rimanda', el).onclick = () => {
    const domani = piu(oggi(), 1), d = finestra(`<form novalidate><h2>Sposta i lavori non fatti</h2><label class="campo"><span>A quale giorno</span><input type="date" name="giorno" min="${oggi()}" value="${piu(giorno, 1) > domani ? piu(giorno, 1) : domani}"></label>
      <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Sposta</button></div></form>`), f = $('form', d);
    f.onsubmit = async e => { e.preventDefault(); if (await sposta(dati, g, luoghi.flatMap(l => l.tappe).filter(t => !t.fatto).map(t => t.id), f.giorno.value)) { d.close(); rivedi(); } };
  };
  $$('[data-t]', el).forEach(b => { b.onclick = () => schedaTappa(dati, g, trova(b.dataset.t), rivedi); });
  $$('[data-fatto]', el).forEach(b => { b.onclick = async () => {
    const t = trova(b.dataset.fatto);
    b.disabled = true;
    if (t.p) return segnaFatto(t.p, giorno, rivedi);
    await registra({ ...g, tappe: g.tappe.map(x => x.id === t.id ? { ...x, fatto: !x.fatto } : x) });
    rivedi();
  }; });
  $$('[data-sposta]', el).forEach(b => { b.onclick = async () => {
    const [i, passo] = b.dataset.sposta.split(',').map(Number), ordine = [...luoghi];
    [ordine[i], ordine[i + passo]] = [ordine[i + passo], ordine[i]];
    if (await registra({ ...g, manuale: true, tappe: ordine.flatMap(l => l.tappe.map(t => g.tappe.find(x => x.id === t.id))) })) rivedi();
  }; });
}

async function sposta(dati, g, ids, giorno) {
  if (!GIORNO.test(giorno) || giorno < oggi()) { avviso('Scegli un giorno da oggi in poi.', 'errore'); return false; }
  if (giorno === g.giorno) return true;
  const altro = giroDi(dati, giorno), gia = new Set(altro.tappe.map(t => t.periodico).filter(Boolean));
  const n = { ...altro, tappe: [...altro.tappe, ...g.tappe.filter(t => ids.includes(t.id) && !gia.has(t.periodico))] };
  if (luoghiDi(dati, n).length > MASSIMO) { avviso(`In un giorno entrano al massimo ${MASSIMO} posti.`, 'errore'); return false; }
  if (!await registra({ ...g, tappe: g.tappe.filter(t => !ids.includes(t.id)) }, altro.manuale ? n : riordina(dati, n))) return false;
  avviso(`${quanti(ids.length, 'lavoro spostato', 'lavori spostati')}: ${aParole(giorno).toLowerCase()}`);
  return true;
}

const campoOre = min => `<label class="campo"><span>Quanto dura, in ore</span><input name="ore" value="${perCampo(+(min / 60).toFixed(2))}" inputmode="decimal" autocomplete="off"><small>Per esempio 1,5 per un'ora e mezza</small></label>`;
export const minutiDa = v => { const n = numero(v); return n > 0 && n <= 24 ? Math.max(1, Math.round(n * 60)) : null; };

function schedaTappa(dati, g, t, dopo) {
  const d = finestra(`<form novalidate><h2>${esc(t.lavoro)}</h2><p>${esc([t.cliente, t.luogo].filter(Boolean).join(', '))}</p>
    ${t.p ? '' : `<label class="campo"><span>Lavoro</span><input name="lavoro" value="${esc(t.lavoro)}" autocomplete="off"></label>`}
    ${campoOre(t.minuti)}${t.p ? '<p class="aiuto">La durata vale anche per le prossime volte.</p>' : ''}
    ${t.fatto ? '' : `<label class="campo"><span>Giorno</span><input type="date" name="giorno" value="${g.giorno}"></label>`}<p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div>
    <div class="azioni"><button type="button" class="testo rosso" id="togli">Togli dal giro</button></div></form>`), f = $('form', d);
  f.onsubmit = async e => {
    e.preventDefault();
    const minuti = minutiDa(f.ore.value), lavoro = f.lavoro ? f.lavoro.value.trim() : t.lavoro, giorno = f.giorno?.value || g.giorno;
    const errore = !lavoro ? 'Scrivi il lavoro.' : !minuti ? 'Scrivi le ore, per esempio 1,5.' : '';
    $('.errore', d).textContent = errore;
    if (errore) return;
    const n = { ...g, tappe: g.tappe.map(x => x.id === t.id ? { ...x, minuti, lavoro } : x) };
    if (giorno !== g.giorno ? !await sposta(dati, n, [t.id], giorno) : !await registra(n)) return;
    if (t.p && minuti !== t.p.minuti) await salvaPeriodico({ ...t.p, minuti, aggiornato: Date.now() }).catch(() => avviso('Non riesco a salvare la durata.', 'errore'));
    d.close();
    dopo();
  };
  $('#togli', d).onclick = async () => { if (await registra({ ...g, tappe: g.tappe.filter(x => x.id !== t.id) })) { d.close(); avviso('Tolto dal giro'); dopo(); } };
}

async function schedaAggiungi(dati, giorno, luoghi, aggiungi, dopo) {
  const siti = [...dati.siti.values()].sort((a, b) => b.aggiornato - a.aggiornato), accettati = (await preventivi()).filter(p => p.stato === 'accettato');
  const lista = liberi(dati, giorno).filter(p => p.prossima <= piu(giorno, 30)).map(p => { const l = postoDi(risolvi(dati, nuovaTappa(p), giorno)); return { p, piu: l.posto ? inPiu(luoghi, l) : null }; })
    .sort((a, b) => (a.piu ?? 1e9) - (b.piu ?? 1e9));
  const d = finestra(`<h2>Aggiungi un lavoro</h2>
    ${lista.length ? `<h3>Lavori periodici, dal più comodo</h3>${lista.map(({ p, piu: n }) => `<button class="voce" data-p="${esc(p.id)}"><span><b>${esc(p.lavoro)}</b><small>${esc([p.cliente, p.luogo].filter(Boolean).join(', '))}</small><small>${esc(quando(p))}</small></span><strong><small>${n === null ? 'posto ignoto' : n < 1 ? 'nessuna strada in più' : `${durata(n)} di strada in più`}</small></strong></button>`).join('')}<h3>Oppure un lavoro singolo</h3>` : ''}
    <form novalidate>${siti.length ? `<label class="campo"><span>Cantiere</span><select name="cantiere"><option value="">Altro luogo</option>${siti.map(c => `<option value="${esc(c.id)}">${esc([c.cliente.nome, c.indirizzo].filter(Boolean).join(', '))}</option>`).join('')}</select></label>` : ''}
    <div id="altrove"><label class="campo"><span>Cliente o motivo</span><input name="cliente" autocomplete="off"></label><label class="campo"><span>Indirizzo, con il comune</span><input name="luogo" autocomplete="off"></label></div>
    <label class="campo"><span>Lavoro</span><input name="lavoro" autocomplete="off"><small id="da-preventivo"></small></label>${campoOre(60)}
    <p class="errore" role="alert"></p><div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Aggiungi</button></div></form>`, 'grande'), f = $('form', d);
  const metti = async t => { if (await aggiungi([t])) { d.close(); avviso('Aggiunto al giro'); dopo(); return true; } return false; };
  $$('[data-p]', d).forEach(b => { b.onclick = async () => { b.disabled = true; if (!await metti(nuovaTappa(dati.periodici.get(b.dataset.p)))) b.disabled = false; }; });
  if (f.cantiere) f.cantiere.onchange = () => {
    $('#altrove', d).hidden = !!f.cantiere.value;
    const p = accettati.filter(x => x.cantiere === f.cantiere.value).sort((a, b) => b.data - a.data)[0], ore = p ? p.righe.filter(r => r.unita === 'ora').reduce((s, r) => s + (r.quantita || 0), 0) : 0;
    $('#da-preventivo', d).textContent = p ? `Dal preventivo accettato${ore ? `: ${perCampo(ore)} ore di manodopera in tutto` : ''}` : '';
    if (p) { f.lavoro.value = p.oggetto; if (ore) f.ore.value = perCampo(Math.min(ore, 7)); }
  };
  f.onsubmit = async e => {
    e.preventDefault();
    const sito = dati.siti.get(f.cantiere?.value), lavoro = f.lavoro.value.trim(), minuti = minutiDa(f.ore.value), luogo = sito ? sito.indirizzo : f.luogo.value.trim();
    const errore = !sito && !luogo ? 'Scegli un cantiere o scrivi l\'indirizzo.' : !lavoro ? 'Scrivi il lavoro.' : !minuti ? 'Scrivi le ore, per esempio 1,5.' : '';
    $('.errore', d).textContent = errore;
    if (!errore) await metti(nuovaTappa(null, { cantiere: sito?.id || '', cliente: sito ? sito.cliente.nome : f.cliente.value.trim(), luogo, lavoro, minuti }));
  };
}
