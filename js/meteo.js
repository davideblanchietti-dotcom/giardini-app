// Allerte meteo per i cantieri: bollettino ufficiale della Protezione Civile e previsioni di MET Norway.
// L'app non invia nulla da sola: prepara il messaggio e apre WhatsApp, SMS o posta.
// Verso fuori vanno solo le coordinate del comune, mai nomi, indirizzi o numeri dei clienti.
import { S, salva } from './stato.js';
import { cantieri } from './db.js';
import { ZONE, comuneDaNome, comuneDaIndirizzo } from './comuni.js';
import { $, $$, esc, avviso, finestra, perCampo, icona } from './util.js';

const BOLLETTINI = 'https://raw.githubusercontent.com/pcm-dpc/DPC-Bollettini-Criticita-Idrogeologica-Idraulica/master/files/';
export const PAGINA_UFFICIALE = 'https://mappe.protezionecivile.gov.it/it/mappe-rischi/bollettino-di-criticita/';
const PREVISIONI = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';
const ORA = 36e5;
const COLORI = { gialla: 1, arancione: 2, rossa: 3 };

// --- Giorni, sempre in ora italiana ---
const fGiorno = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });
const giornoDi = ms => fGiorno.format(ms);
const piu = (giorno, n) => new Date(Date.parse(giorno + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
const aParole = (giorno, opzioni) => new Date(giorno + 'T12:00Z').toLocaleDateString('it-IT', { timeZone: 'UTC', ...opzioni });
export const quando = giorno => {
  const i = [0, 1, 2].find(n => piu(giornoDi(Date.now()), n) === giorno);
  return `${i === undefined ? '' : ['oggi', 'domani', 'dopodomani'][i] + ', '}${aParole(giorno, { weekday: 'long', day: 'numeric', month: 'long' })}`;
};
const oraIt = ms => new Date(ms).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

// --- Bollettino ufficiale ---
// Il file più recente ha sempre lo stesso nome, ma pesa 4 MB: basta l'inizio, dove c'è il codice del bollettino.
async function codiceUltimo() {
  const stop = new AbortController(), sveglia = setTimeout(() => stop.abort(), 20000);
  try {
    const r = await fetch(BOLLETTINI + 'all/latest_all.zip', { signal: stop.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('bollettino');
    const lettore = r.body.getReader();
    let testo = '';
    while (testo.length < 65536) {
      const { done, value } = await lettore.read();
      if (done) break;
      testo += new TextDecoder('latin1').decode(value.subarray(0, 65536));
      const codice = /(20\d{6}_\d{4})_/.exec(testo)?.[1];
      if (codice) return codice;
    }
    throw new Error('codice del bollettino');
  } finally { clearTimeout(sveglia); stop.abort(); }
}

// Dal testo del bollettino prende solo il Piemonte. Se qualcosa non torna si ferma: mai dire "nessuna allerta" per errore.
// La data si prende dal testo: un aggiornamento pubblicato dopo mezzanotte ha nel nome del file il giorno dopo.
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export function leggiGiornata(html) {
  const data = /(\d{1,2})°?\s+([a-z]+)\s+(20\d\d)/i.exec(typeof html === 'string' ? html : ''), mese = data ? MESI.indexOf(data[2].toLowerCase()) : -1;
  if (mese < 0) throw new Error('data del bollettino');
  const giorno = `${data[3]}-${String(mese + 1).padStart(2, '0')}-${data[1].padStart(2, '0')}`;
  const allerte = [];
  let titolo, incerto = false;
  for (const [, grassetto, resto] of html.matchAll(/<b>([^<]*)<\/b>([^<]*)/g)) {
    if (/ALLERTA|CRITICIT|TRASMESS|VALUTAZION/i.test(grassetto)) { titolo = grassetto.toUpperCase(); continue; }
    if (!titolo) throw new Error('testo del bollettino');
    if (!/^\s*piemonte\s*$/i.test(grassetto)) continue;
    const colore = /ALLERTA (GIALLA|ARANCIONE|ROSSA)/.exec(titolo)?.[1].toLowerCase(), rischio = /RISCHIO (IDRAULICO|TEMPORALI|IDROGEOLOGICO)/.exec(titolo)?.[1].toLowerCase();
    if (!colore || !rischio) { incerto = true; continue; }
    let elenco = resto.replace(/^\s*:/, '');
    const zone = [];
    // I nomi delle zone contengono virgole: si cercano interi, dal più lungo.
    for (const nome of [...ZONE].sort((a, b) => b.length - a.length)) if (elenco.includes(nome)) { zone.push(ZONE.indexOf(nome)); elenco = elenco.replace(nome, ''); }
    if (/[a-z]/i.test(elenco)) incerto = true;
    allerte.push({ rischio, colore, zone });
  }
  if (!titolo) throw new Error('testo del bollettino');
  return { giorno, allerte, incerto };
}

async function leggiBollettino() {
  const codice = await codiceUltimo();
  if (S.meteoStato.bollettino?.codice === codice) return S.meteoStato.bollettino;
  const r = await fetch(`${BOLLETTINI}${codice}.json`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('bollettino');
  const d = await r.json(), giornate = [d.today, d.tomorrow].map(g => leggiGiornata(g?.html_descrition));
  return { codice, emesso: `${aParole(`${codice.slice(0, 4)}-${codice.slice(4, 6)}-${codice.slice(6, 8)}`, { day: 'numeric', month: 'long' })}, ore ${codice.slice(9, 11)}:${codice.slice(11)}`,
    giorni: Object.fromEntries(giornate.map(g => [g.giorno, g])) };
}

// --- Previsioni ---
const luogo = c => `${c.lat},${c.lon}`;
export function riassumi(serie) {
  const giorni = {};
  for (const { time, data } of serie) {
    const a = data.instant.details, g = giorni[giornoDi(Date.parse(time))] ??= { min: Infinity, max: -Infinity, vento: 0, pioggia: 0, neve: 0 };
    g.min = Math.min(g.min, a.air_temperature);
    g.max = Math.max(g.max, a.air_temperature);
    g.vento = Math.max(g.vento, a.wind_speed * 3.6);
    const p = data.next_1_hours || data.next_6_hours, mm = p?.details?.precipitation_amount || 0;
    if (/snow/.test(p?.summary?.symbol_code)) g.neve += mm; else g.pioggia += mm; // un millimetro d'acqua fa circa un centimetro di neve
  }
  return giorni;
}
async function leggiPrevisione(c) {
  const r = await fetch(`${PREVISIONI}?lat=${c.lat}&lon=${c.lon}`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('previsioni');
  const serie = (await r.json()).properties.timeseries;
  if (!serie?.length) throw new Error('previsioni');
  return { letto: Date.now(), giorni: riassumi(serie) };
}

// --- Chi avvisare ---
export const comuneDi = c => c.comune ? comuneDaNome(c.comune) : comuneDaIndirizzo(c.indirizzo);

// Più cantieri dello stesso cliente nello stesso comune fanno un solo avviso.
async function destinatari() {
  const gruppi = new Map();
  for (const c of (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato)) {
    const comune = comuneDi(c), k = `${c.cliente.nome.toLowerCase()}|${comune?.chiave ?? c.id}`, g = gruppi.get(k);
    if (g) { g.telefono ||= c.cliente.telefono; g.email ||= c.cliente.email; } else gruppi.set(k, { id: c.id, nome: c.cliente.nome, telefono: c.cliente.telefono, email: c.cliente.email, indirizzo: c.indirizzo, comune, attivo: c.avvisi !== false });
  }
  return [...gruppi.values()].filter(g => g.attivo);
}

const PREVISTI = {
  gelo: [(g, s) => g.min <= s.gelo, g => `gelo, minima intorno a ${perCampo(Math.round(g.min))} °C`],
  caldo: [(g, s) => g.max >= s.caldo, g => `caldo intenso, massima intorno a ${perCampo(Math.round(g.max))} °C`],
  pioggia: [(g, s) => g.pioggia >= s.pioggia, g => `pioggia abbondante, circa ${Math.round(g.pioggia)} mm`],
  neve: [(g, s) => g.neve >= s.neve, g => `neve, circa ${Math.round(g.neve)} cm`],
  vento: [(g, s) => g.vento >= s.vento, g => `vento forte, in media circa ${Math.round(g.vento)} km/h`],
};
const RISCHIO = { temporali: 'temporali', idraulico: 'rischio idraulico (piene dei fiumi)', idrogeologico: 'rischio idrogeologico (frane e allagamenti)' };
const CONSIGLI = {
  temporali: 'Durante i temporali resti lontano dagli alberi e metta al riparo vasi e arredi leggeri.',
  idraulico: 'Segua le indicazioni del suo Comune.', idrogeologico: 'Segua le indicazioni del suo Comune.',
  gelo: 'Ripari i vasi e le piante delicate e svuoti l\'impianto di irrigazione, se è ancora aperto.',
  caldo: 'Annaffi la mattina presto o la sera, non nelle ore calde.',
  pioggia: 'Spenga l\'irrigazione automatica e controlli che gli scarichi siano liberi.',
  neve: 'Se la neve si accumula, la faccia cadere dai rami di siepi e arbusti con delicatezza.',
  vento: 'Metta al riparo vasi e arredi leggeri e non sosti sotto gli alberi.',
};

export function avvisiPer(comune) {
  const oggi = giornoDi(Date.now()), lista = [];
  for (let n = 0; n < 3; n++) {
    const giorno = piu(oggi, n), perRischio = {};
    for (const a of S.meteoStato.bollettino?.giorni[giorno]?.allerte || []) {
      if (a.zone.some(z => comune.zone.includes(z)) && !(COLORI[perRischio[a.rischio]] >= COLORI[a.colore])) perRischio[a.rischio] = a.colore;
    }
    for (const [tipo, colore] of Object.entries(perRischio)) lista.push({ giorno, tipo, colore, testo: `allerta ${colore} per ${RISCHIO[tipo]}` });
    const g = previsione(comune)?.giorni[giorno];
    if (g) for (const [tipo, [scatta, testo]] of Object.entries(PREVISTI)) if (scatta(g, S.meteo)) lista.push({ giorno, tipo, testo: testo(g) });
  }
  return lista;
}
// Una previsione vecchia di oltre 12 ore non si usa per avvisare i clienti.
const previsione = comune => { const p = S.meteoStato.previsioni[luogo(comune)]; return p && Date.now() - p.letto < 12 * ORA ? p : null; };

// Le previsioni di un comune, giorno per giorno, anche quando non c'è nulla da segnalare.
function treGiorni(comune) {
  const p = previsione(comune), oggi = giornoDi(Date.now());
  if (!p) return '';
  return `<span class="tregiorni">${['Oggi, da ora', 'Domani', 'Dopodomani'].map((nome, n) => {
    const g = p.giorni[piu(oggi, n)];
    if (!g) return '';
    const dati = [`${Math.round(g.min) || 0} / ${Math.round(g.max) || 0} °C`, Math.round(g.pioggia) > 0 && `pioggia ${Math.round(g.pioggia)} mm`, Math.round(g.neve) > 0 && `neve ${Math.round(g.neve)} cm`, `vento ${Math.round(g.vento)} km/h`];
    return `<span><b>${nome}</b> ${dati.filter(Boolean).join(', ')}</span>`;
  }).join('')}</span>`;
}

const chiave = a => [a.giorno, a.tipo, a.colore].filter(Boolean).join('|');
const daAvvisare = (d, lista) => lista.some(a => !S.meteoStato.avvisati[d.id]?.chiavi.includes(chiave(a)));

export function messaggio(d, lista) {
  const ufficiali = lista.filter(a => a.colore), previste = lista.filter(a => !a.colore), riga = a => `- ${quando(a.giorno)}: ${a.testo}`;
  const a = S.azienda;
  return [`Gentile ${d.nome},`, `le scrivo per il suo giardino a ${d.comune.nome}.`,
    ufficiali.length && `\nAllerta ufficiale della Protezione Civile:\n${ufficiali.map(riga).join('\n')}\nBollettino: ${PAGINA_UFFICIALE}`,
    previste.length && `\nPrevisioni del tempo (non sono un'allerta ufficiale e possono cambiare):\n${previste.map(riga).join('\n')}`,
    `\n${[...new Set(lista.map(x => CONSIGLI[x.tipo]))].join('\n')}`,
    `\nUn saluto${a.ragione ? `,\n${a.ragione}` : ''}${a.telefono ? `\n${a.telefono}` : ''}`].filter(Boolean).join('\n');
}

// Numero con prefisso internazionale, senza + e spazi. Senza prefisso è italiano.
export function numeroWhatsApp(telefono) {
  const t = String(telefono || '').trim(), cifre = t.replace(/\D/g, '');
  if (t.startsWith('+')) return cifre;
  if (cifre.startsWith('00')) return cifre.slice(2);
  if (/^39[03]\d{8,}$/.test(cifre) && cifre.length > 10) return cifre;
  return cifre.length >= 6 ? '39' + cifre : '';
}

// --- Controllo ---
let inCorso;
export const controlla = (forza = false) => inCorso ??= esegui(forza).finally(() => { inCorso = undefined; });
async function esegui(forza) {
  const st = S.meteoStato, lista = await destinatari();
  const comuni = [...new Map(lista.filter(d => d.comune).map(d => [luogo(d.comune), d.comune])).values()];
  if (!comuni.length) return;
  const lavori = [];
  if (forza || st.bollettinoErrore || !(Date.now() - st.bollettinoLetto < ORA)) lavori.push(async () => {
    try { st.bollettino = await leggiBollettino(); st.bollettinoLetto = Date.now(); st.bollettinoErrore = false; } catch (e) { console.error(e); st.bollettinoErrore = true; }
  });
  for (const c of comuni) if (forza || !(Date.now() - st.previsioni[luogo(c)]?.letto < ORA)) lavori.push(async () => {
    try { st.previsioni[luogo(c)] = await leggiPrevisione(c); } catch (e) { console.error(e); } // resta quella di prima, con la sua ora
  });
  if (!lavori.length) return;
  await Promise.all([0, 1, 2].map(async () => { while (lavori.length) await lavori.shift()(); }));
  const oggi = giornoDi(Date.now()), usati = new Set(comuni.map(luogo));
  for (const k of Object.keys(st.previsioni)) if (!usati.has(k)) delete st.previsioni[k];
  for (const [id, a] of Object.entries(st.avvisati)) { a.chiavi = a.chiavi.filter(k => k.slice(0, 10) >= oggi); if (!a.chiavi.length) delete st.avvisati[id]; }
  await salva('meteoStato');
}

// Che cosa non si è potuto controllare: va detto sempre, accanto ai risultati.
function mancanze(lista) {
  const st = S.meteoStato, oggi = giornoDi(Date.now()), giornata = st.bollettino?.giorni[oggi], m = [];
  if (!giornata) m.push('Le allerte ufficiali di oggi non sono disponibili nell\'app.');
  else if (st.bollettinoErrore) m.push('Non riesco a scaricare l\'ultimo bollettino: vedi quello precedente, che può essere superato.');
  if (Object.entries(st.bollettino?.giorni || {}).some(([g, x]) => g >= oggi && x.incerto)) m.push('Una parte del bollettino per il Piemonte non è leggibile dall\'app.');
  const senza = [...new Set(lista.filter(d => d.comune && !previsione(d.comune)).map(d => d.comune.nome))];
  if (senza.length) m.push(`Mancano le previsioni per ${senza.join(', ')}.`);
  return m;
}

// Per la Home: una frase, e se c'è qualcuno da avvisare.
export async function statoMeteo() {
  const lista = await destinatari(), conComune = lista.filter(d => d.comune);
  if (!lista.length) return { testo: 'Avvisi per i clienti con un cantiere', quanti: 0 };
  if (!conComune.length) return { testo: 'Manca il comune dei cantieri', quanti: 0 };
  const quanti = conComune.filter(d => { const a = avvisiPer(d.comune); return a.length && daAvvisare(d, a); }).length;
  return { quanti, testo: quanti ? `${quanti} ${quanti === 1 ? 'cliente' : 'clienti'} da avvisare` : mancanze(conComune).length ? 'Controllo incompleto: apri per i dettagli' : 'Nessun cliente da avvisare' };
}

const segna = (d, lista) => { S.meteoStato.avvisati[d.id] = { ora: Date.now(), chiavi: lista.map(chiave) }; return salva('meteoStato'); };

function apri(modo, d, testo) {
  const t = encodeURIComponent(testo), n = numeroWhatsApp(d.telefono);
  if (modo === 'whatsapp') window.open(`https://wa.me/${n}?text=${t}`, '_blank', 'noopener');
  else location.href = modo === 'sms' ? `sms:+${n}?body=${t}` : `mailto:${encodeURIComponent(d.email.trim())}?subject=${encodeURIComponent('Avviso meteo per il suo giardino')}&body=${t}`;
}

function schedaMessaggio(d, lista, dopo) {
  const n = numeroWhatsApp(d.telefono), f = finestra(`<h2>Messaggio per ${esc(d.nome)}</h2>
    <label class="campo"><span>Puoi modificarlo</span><textarea id="testo" rows="14">${esc(messaggio(d, lista))}</textarea></label>
    ${n || d.email ? '' : `<p class="nota gialla">Mancano telefono ed email. <a href="#cantiere-${esc(d.id)}">Aggiungili nel cantiere</a></p>`}
    <div class="azioni">${n ? '<button data-modo="whatsapp">WhatsApp</button><button class="secondario" data-modo="sms">SMS</button>' : ''}${d.email ? '<button class="secondario" data-modo="email">Email</button>' : ''}</div>
    <div class="azioni"><button class="secondario" data-chiudi>Chiudi</button></div>`, 'grande');
  $$('[data-modo]', f).forEach(b => b.onclick = async () => { apri(b.dataset.modo, d, $('#testo', f).value); await segna(d, lista); f.close(); dopo(); });
}

export async function vistaMeteo(el) {
  const lista = await destinatari(), st = S.meteoStato;
  const righe = lista.filter(d => d.comune).map(d => ({ d, avvisi: avvisiPer(d.comune) }));
  const con = righe.filter(r => r.avvisi.length).sort((a, b) => daAvvisare(b.d, b.avvisi) - daAvvisare(a.d, a.avvisi));
  const senza = righe.filter(r => !r.avvisi.length), ignoti = lista.filter(d => !d.comune), m = mancanze(righe.map(r => r.d));
  const letto = Math.max(0, ...righe.map(r => st.previsioni[luogo(r.d.comune)]?.letto || 0));
  el.innerHTML = `<h1>Allerte meteo</h1><p>Previsioni e allerte di oggi e dei prossimi due giorni, nei comuni dei tuoi clienti.</p>
    ${righe.length ? '<button class="secondario largo" id="aggiorna">Controlla adesso</button>' : ''}
    ${righe.length && letto ? `<p class="aiuto">${st.bollettino ? `Bollettino ufficiale del ${esc(st.bollettino.emesso)}. ` : ''}Previsioni lette il ${oraIt(letto)}.</p>` : ''}
    ${righe.length && m.length && (letto || st.bollettinoErrore) ? `<p class="nota rossa">${m.map(esc).join(' ')} <a href="${PAGINA_UFFICIALE}" target="_blank" rel="noopener">Apri il bollettino ufficiale</a></p>` : ''}
    ${con.map(({ d, avvisi }, i) => {
      const fatto = !daAvvisare(d, avvisi), n = numeroWhatsApp(d.telefono);
      return `<section class="allerta"><h2><a href="#cantiere-${esc(d.id)}">${esc(d.nome)}</a></h2><p class="aiuto">${esc(d.comune.nome)}</p>${treGiorni(d.comune)}
        <ul>${avvisi.map(a => `<li><em class="${a.colore || 'previsione'}">${a.colore ? `Allerta ${a.colore}` : 'Previsione'}</em> <b>${esc(quando(a.giorno))}</b><br>${esc(a.colore ? RISCHIO[a.tipo][0].toUpperCase() + RISCHIO[a.tipo].slice(1) : a.testo[0].toUpperCase() + a.testo.slice(1))}</li>`).join('')}</ul>
        ${fatto ? `<p class="nota verde">Messaggio aperto il ${oraIt(st.avvisati[d.id].ora)}. <button class="testo" data-annulla="${i}">Non l'ho inviato</button></p>` : ''}
        <div class="azioni">${n ? `<button ${fatto ? 'class="secondario"' : ''} data-invia="${i}">WhatsApp</button>` : ''}<button class="secondario" data-messaggio="${i}">${n ? 'Vedi il messaggio' : 'Prepara il messaggio'}</button></div></section>`;
    }).join('')}
    ${senza.length ? `<h2>${m.length ? 'Nessun avviso nei dati disponibili' : 'Nessun avviso'}</h2>${senza.map(({ d }) => `<a class="passo" href="#cantiere-${esc(d.id)}"><span><b>${esc(d.nome)}</b><small>${esc(d.comune.nome)}</small>${treGiorni(d.comune)}</span>${icona('avanti')}</a>`).join('')}` : ''}
    ${ignoti.length ? `<h2>Comune da indicare</h2><p>Non riconosco il comune dall'indirizzo. Apri il cantiere e scrivilo in "Cliente e note". Sono compresi i comuni del Piemonte.</p>${ignoti.map(d => `<a class="passo" href="#cantiere-${esc(d.id)}"><span><b>${esc(d.nome)}</b><small>${esc(d.indirizzo || 'Indirizzo da inserire')}</small></span>${icona('avanti')}</a>`).join('')}` : ''}
    ${lista.length ? '' : '<p class="vuoto">Qui compaiono i clienti dei tuoi cantieri. Comincia da un sopralluogo.</p>'}
    <a class="scelta" href="#soglie"><b>Quando avvisare</b><span>Gelo, caldo, pioggia, neve e vento</span>${icona('avanti')}</a>
    <p class="aiuto">Le temperature sono minima e massima. Il vento è quello medio più forte del giorno: le raffiche possono superarlo di molto. Il controllo parte quando apri l'app: a app chiusa non arrivano avvisi. Le allerte ufficiali riguardano temporali, piene e frane, di norma escono entro le 16 e valgono per oggi e domani.</p>
    <p class="aiuto">Fonti: <a href="${PAGINA_UFFICIALE}" target="_blank" rel="noopener">Dipartimento della Protezione Civile</a> per le allerte e <a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a> per le previsioni, elaborate dall'app. Comuni: ISTAT, openpolis e GeoNames. Dati con licenza <a href="https://creativecommons.org/licenses/by/4.0/deed.it" target="_blank" rel="noopener">CC BY 4.0</a>.</p>`;
  const rivedi = () => { if (el.isConnected) vistaMeteo(el); };
  $$('[data-invia]', el).forEach(b => b.onclick = async () => { const { d, avvisi } = con[b.dataset.invia]; apri('whatsapp', d, messaggio(d, avvisi)); await segna(d, avvisi); rivedi(); });
  $$('[data-messaggio]', el).forEach(b => b.onclick = () => { const { d, avvisi } = con[b.dataset.messaggio]; schedaMessaggio(d, avvisi, rivedi); });
  $$('[data-annulla]', el).forEach(b => b.onclick = async () => { delete st.avvisati[con[b.dataset.annulla].d.id]; await salva('meteoStato'); rivedi(); });
  if (!righe.length) return;
  const b = $('#aggiorna', el), aggiorna = async forza => {
    b.disabled = true; b.textContent = 'Controllo…';
    const prima = JSON.stringify(st);
    await controlla(forza);
    if (forza || prima !== JSON.stringify(st)) return rivedi();
    b.disabled = false; b.textContent = 'Controlla adesso';
  };
  b.onclick = async () => { await aggiorna(true); if (!mancanze(righe.map(r => r.d)).length) avviso('Meteo aggiornato'); };
  if (!vistaMeteo.ferma) { vistaMeteo.ferma = true; setTimeout(() => aggiorna(false).finally(() => { vistaMeteo.ferma = false; })); } // dopo che la pagina è comparsa
}
