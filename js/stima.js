// Stima di potature e abbattimenti: dai dati delle piante, dal modo di lavorare e dalla strada ricava ore, mezzi, materiale e prezzo.
// Le formule sono stime di partenza: si correggono con le regole in "Costi e regole" e con le ore scritte a mano su ogni pianta.
import { S } from './stato.js';
import { listinoIniziale, prezzoCliente } from './dati.js';
import { centesimi, perCampo, nuovoId } from './util.js';

// ore: per una pianta normale sono ore × altezza^1,5. rami: parte della chioma che si toglie.
export const INTERVENTI = {
  rimonda: { nome: 'Potatura: solo rami secchi', cliente: 'Rimonda dei rami secchi', ore: 0.028, rami: 0.12 },
  alleggerimento: { nome: 'Potatura di alleggerimento', cliente: 'Potatura di alleggerimento della chioma', ore: 0.04, rami: 0.25 },
  riduzione: { nome: 'Potatura di riduzione della chioma', cliente: 'Potatura di riduzione della chioma', ore: 0.05, rami: 0.4 },
  pezzi: { nome: 'Abbattimento a pezzi, dall\'alto', cliente: 'Abbattimento controllato', ore: 0.045, rami: 1, abbatte: true },
  intero: { nome: 'Abbattimento intero, da terra', cliente: 'Abbattimento da terra', ore: 0.02, rami: 1, abbatte: true },
};
export const CHIOME = { stretta: ['Stretta (cipresso, pioppo cipressino)', 0.7], normale: ['Normale', 1], larga: ['Larga (cedro, tiglio, quercia)', 1.3] };
export const OSTACOLI = { liberi: ['Spazio libero sotto', 1], alcuni: ['Qualche ostacolo: siepi, vialetti, recinzioni', 1.25], molti: ['Molti ostacoli: tetti, strada, cavi', 1.5] };
export const SALUTE = { sana: ['Sana', 1], secca: ['Secca o malata', 1.2], pericolosa: ['Instabile o a rischio di crollo', 1.35] };
export const MODI = { cestello: 'Cestello', climbing: 'Treeclimbing', terra: 'Da terra' };
export const RAMAGLIE = { via: ['Cippate e portate via', 'Ramaglie cippate e portate via'], cippato: ['Cippate e lasciate sul posto', 'Ramaglie cippate e lasciate sul posto'], posto: ['Lasciate sul posto, non cippate', 'Ramaglie accatastate e lasciate sul posto'] };
export const TRONCHI = { posto: ['Tagliata e lasciata al cliente', 'Legna tagliata a pezzi e lasciata sul posto'], via: ['Portata via', 'Legna portata via'] };

const VOCI = {
  climber: 'base-manodopera-treeclimber', terra: 'base-manodopera-operaio-specializzato', pratica: 'base-manodopera-pratica-in-comune-per-abbattimento',
  cestello: 'base-mezzi-cestello-con-operatore-fino-a-20-m', cestelloAlto: 'base-mezzi-cestello-con-operatore-oltre-20-m', biotrituratore: 'base-mezzi-biotrituratore',
  smaltimento: 'base-mezzi-smaltimento-verde', trasporto: 'base-mezzi-trasporto-con-autocarro', km: 'base-mezzi-trasferta-con-il-furgone',
  ceppo: 'base-mezzi-fresatura-ceppaia-fino-a-50-cm', ceppoGrande: 'base-mezzi-fresatura-ceppaia-oltre-50-cm',
};
const PRONTE = new Map(listinoIniziale().map(v => [v.id, v]));
// Le voci usate nel calcolo. Se nel listino manca una voce vale il prezzo indicativo dell'app, da verificare.
export function vociArbo(listino) {
  const mie = new Map(listino.map(v => [v.id, v]));
  return Object.fromEntries(Object.entries(VOCI).map(([k, id]) => [k, mie.get(id) || { ...PRONTE.get(id), manca: true }]));
}

export const nuovaPianta = () => ({ id: nuovoId(), specie: '', n: 1, altezza: null, circonferenza: null, chioma: 'normale', intervento: 'alleggerimento', ostacoli: 'liberi', salute: 'sana', ceppaia: false, ore: null });

// Senza circonferenza il diametro si stima dall'altezza.
export const diametro = p => p.circonferenza ? p.circonferenza / Math.PI : p.altezza * 2.2;
const abbatte = p => !!INTERVENTI[p.intervento].abbatte;
const inQuota = p => p.intervento !== 'intero' && p.altezza > 5;

// Ore di taglio per una pianta, prima di imprevisti e correzioni.
export function oreTaglio(p) {
  if (p.ore) return p.ore;
  const grosso = abbatte(p) ? Math.min(1.8, Math.max(0.7, Math.sqrt(diametro(p) / (p.altezza * 2.2)))) : 1;
  return INTERVENTI[p.intervento].ore * p.altezza ** 1.5 * CHIOME[p.chioma][1] * OSTACOLI[p.ostacoli][1] * SALUTE[p.salute][1] * grosso;
}
// Metri cubi: legno pieno del fusto e rami già cippati.
export function volumi(p) {
  const fusto = 0.45 * Math.PI / 4 * (diametro(p) / 100) ** 2 * p.altezza;
  return { legno: abbatte(p) ? fusto : 0, cippato: fusto * 0.6 * CHIOME[p.chioma][1] * INTERVENTI[p.intervento].rami * 3.5 };
}

export function modiPossibili(l) {
  const alte = l.piante.filter(inQuota);
  if (!alte.length) return ['terra'];
  return [l.accesso && 'cestello', !alte.some(p => p.salute === 'pericolosa') && 'climbing'].filter(Boolean);
}

const suMezzo = n => Math.ceil(+(n * 2).toFixed(6)) / 2;

// strada: { km, min } di sola andata.
export function calcola(l, modo, v, strada) {
  const r = S.arbo, tempo = (1 + r.imprevisti / 100) * r.tempi / 100, squadra = modo === 'climbing' ? 1 / l.climber : modo === 'cestello' ? 0.85 : 1;
  const parti = l.piante.map(p => {
    const { legno, cippato } = volumi(p), alto = inQuota(p);
    const taglio = p.n * oreTaglio(p) * tempo * (alto ? squadra : 1);
    // Cippare, sezionare il fusto e caricare. Metà si fa mentre chi è in quota lavora.
    const pulizia = p.n * tempo * 0.5 * (cippato * (l.ramaglie === 'posto' ? 0.3 : 0.5) + legno * (l.tronchi === 'via' ? 1.5 : 1)) / l.persone;
    return { p, taglio, pulizia, alto, legno: p.n * legno, cippato: p.n * cippato };
  });
  const somma = f => parti.reduce((t, x) => t + f(x), 0);
  const quota = somma(x => x.alto ? x.taglio : 0), ore = 1 + somma(x => x.taglio + x.pulizia); // un'ora per preparare e mettere in sicurezza
  const utili = Math.max(3, S.giro.ore - strada.min / 30), giorni = Math.max(0.5, suMezzo(ore / utili - 0.1)), viaggi = Math.ceil(giorni), guida = viaggi * strada.min / 30;
  const legno = somma(x => x.legno), cippato = somma(x => x.cippato), massima = Math.max(0, ...l.piante.filter(inQuota).map(p => p.altezza));
  // Poche ramaglie si caricano intere, senza noleggiare il biotrituratore: occupano circa il triplo.
  const poche = l.ramaglie === 'via' && cippato < 0.5;
  const via = (l.ramaglie === 'via' ? cippato * (poche ? 3 : 1) : 0) + (l.tronchi === 'via' ? legno * 1.5 : 0);
  const comuni = [], proprie = [], metti = (dove, voce, q) => { if (q > 0) dove.push({ voce, q: centesimi(q) }); };
  if (modo === 'climbing') metti(comuni, v.climber, Math.max(1, giorni) * l.climber); // si paga almeno una giornata
  if (modo === 'cestello') metti(comuni, massima > 20 ? v.cestelloAlto : v.cestello, Math.max(r.minimoCestello, suMezzo(quota + 1 + (r.viaggioCestello ? guida : 0))));
  metti(comuni, v.terra, suMezzo(ore + guida) * l.persone);
  if (l.ramaglie !== 'posto' && !poche) metti(comuni, v.biotrituratore, viaggi);
  if (via > 1) metti(comuni, v.trasporto, Math.ceil(via / r.carico)); // fino a 1 m³ sta nel furgone con cui si è venuti
  metti(comuni, v.smaltimento, suMezzo(via));
  metti(comuni, v.km, Math.round(strada.km * 2 * viaggi));
  for (const [voce, grande] of [[v.ceppo, false], [v.ceppoGrande, true]]) metti(proprie, voce, l.piante.filter(p => p.ceppaia && abbatte(p) && diametro(p) > 50 === grande).reduce((t, p) => t + p.n, 0));
  if (l.pratica) metti(proprie, v.pratica, 1);

  const costoDi = x => x.reduce((t, { voce, q }) => t + voce.costo * q, 0), prezzoDi = x => x.reduce((t, { voce, q }) => t + prezzoCliente(voce) * q, 0);
  const pesi = parti.map(x => x.taglio + x.pulizia), tutto = pesi.reduce((a, b) => a + b, 0);
  // Una riga per pianta, con dentro tutto. Il prezzo di ognuna si arrotonda ai 5 euro sopra.
  const perPianta = parti.map(({ p }, i) => {
    const quota1 = pesi[i] / tutto / p.n;
    return { descrizione: descrivi(p, modo), unita: 'pezzo', quantita: p.n, costo: centesimi(costoDi(comuni) * quota1), prezzo: Math.ceil(+(prezzoDi(comuni) * quota1 / 5).toFixed(6)) * 5 };
  });
  const separate = l.voci === 'separate', totale = centesimi((separate ? prezzoDi(comuni) : perPianta.reduce((t, x) => t + x.prezzo * x.quantita, 0)) + prezzoDi(proprie));
  return { modo, comuni, proprie, perPianta, totale, costo: centesimi(costoDi(comuni) + costoDi(proprie)), ore, giorni, viaggi, legno, cippato, poche, massima, indicative: [...comuni, ...proprie].filter(x => x.voce.daVerificare).map(x => x.voce) };
}

export function descrivi(p, modo) {
  const come = !inQuota(p) || modo === 'terra' ? '' : modo === 'climbing' ? ' in treeclimbing' : ' con cestello';
  return `${INTERVENTI[p.intervento].cliente}${come}: ${p.specie || 'albero'}, altezza circa ${perCampo(p.altezza)} m`;
}

// La proposta più economica, oppure il modo scelto da Davide.
export function stima(l, v, strada) {
  if (!l.piante.length) return null;
  const prove = modiPossibili(l).map(m => calcola(l, m, v, strada)).sort((a, b) => a.totale - b.totale);
  return { prove, scelta: prove.find(x => x.modo === l.modo) || prove[0] };
}

// --- Prezzi di mercato, per confronto ---
// Euro senza IVA, per una pianta, raccolti il 27 dicembre 2026: elenco prezzi del Comune di Borgo Ticino (NO, 2022), guide di Edilnet,
// Instapro, HowMuch (Torino), Rilievo e un listino di treeclimbing di Roma. I valori bassi sono di appalti pubblici, spesso senza smaltimento.
// null: nessun massimo trovato.
export const CLASSI = [[6, 'Fino a 6 m', 5], [12, '6-12 m', 10], [16, '12-16 m', 14], [23, '16-23 m', 20], [30, '23-30 m', 27]];
const MERCATO = {
  potatura: [[20, 200], [80, 800], [250, 900], [250, 1300], [490, null]],
  abbattimento: [[75, 400], [120, 1200], [220, 1200], [380, 1200], [690, null]],
};
export function mercato(p) {
  const i = CLASSI.findIndex(c => p.altezza <= c[0]);
  return i < 0 ? null : MERCATO[abbatte(p) ? 'abbattimento' : 'potatura'][i];
}

// --- Cose da controllare prima di dare il prezzo ---
// Torino, regolamento del verde n. 317, art. 40: diametro a 1,30 m da cui un privato non può abbattere senza autorizzazione.
const sogliaTorino = h => h > 16 ? 40 : h >= 10 ? 35 : 30;
export function controlli(l, comune) {
  const a = [], tagliate = l.piante.filter(abbatte);
  if (tagliate.length) {
    if (comune === 'Torino' && tagliate.some(p => diametro(p) >= sogliaTorino(p.altezza))) a.push(`A Torino ${tagliate.length === 1 ? 'questa pianta sembra superare' : 'almeno una pianta sembra superare'} la misura oltre la quale serve l'autorizzazione del Comune, e le piante tolte vanno sostituite.`);
    else a.push(`Prima di abbattere controlla in Comune${comune ? ` (${comune})` : ''} se serve l'autorizzazione: ogni comune ha le sue misure, e nelle zone vincolate valgono regole in più.`);
  }
  if (l.piante.some(p => /platan/i.test(p.specie))) a.push('Platano: per il cancro colorato, tagli e abbattimenti possono richiedere il via libera del Servizio fitosanitario regionale.');
  if (l.piante.some(p => p.salute === 'pericolosa')) a.push('Pianta instabile: non propongo il treeclimbing, perché l\'operatore si ancorerebbe alla pianta. Falla valutare prima di salire.');
  else if (l.piante.some(p => p.salute === 'secca')) a.push('Pianta secca o malata: decide il treeclimber sul posto se ci si può ancorare.');
  if (l.piante.some(p => p.ostacoli === 'molti')) a.push('Se ci sono cavi elettrici vicini, senti prima il gestore della linea. Se occupi la strada serve il permesso del Comune: non sono nel prezzo.');
  if (l.piante.some(p => p.altezza > 30)) a.push('Oltre i 30 m la stima non è affidabile: chiedi un preventivo per il mezzo.');
  return a;
}
