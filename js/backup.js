// Backup su file. Una riga per ogni parte, così anche molte foto non riempiono la memoria:
// riga 1: dati, listino e cantieri. Righe seguenti: una foto, un render, una fattura o un rapportino ciascuna.
import { S, salva, PREDEFINITI, caricaStato } from './stato.js';
import { vociListino, cantieri, idFoto, foto as leggiFoto, pianteSalvate, vivaiSalvati, idRender, render as leggiRender, preventivi, trattamenti, periodici, fatture, giri, idRapportini, rapportino, alberature, ripristinaTutto } from './db.js';
import { CATEGORIE } from './dati.js';
import { USI, LUCE, FOGLIA, CURA } from './catalogo.js';
import { QUALITA, STAGIONI, MOMENTI, ETA } from './gemini.js';
import { STATI } from './preventivi.js';
import { UNITA_PRODOTTO, TESTI } from './quaderno.js';
import { TIPI, MODI } from './rapportini.js';
import { INTERVENTI, CHIOME, OSTACOLI, SALUTE, MODI as MODI_ALBERI, RAMAGLIE, TRONCHI } from './stima.js';
import { leggiPunto } from './giro.js';
import { ELEMENTI, LAVORI, FORME, RISCHI, SOLE } from './misure.js';
import { $, avviso, chiedi, salvaFile, scegliFile, dataIt } from './util.js';

const CHIAVI = ['azienda', 'immagini', 'carta', 'condizioni', 'meteo', 'solleciti', 'giro', 'arbo'];

export function vistaBackup(el) {
  el.innerHTML = `<h1>Backup e ripristino</h1>
    <p>I dati stanno solo su questo telefono. Se lo perdi, o se cancelli i dati del browser, spariscono: salva spesso un backup e tienine una copia altrove, per esempio su Google Drive.</p>
    <p class="nota ${S.app.ultimoBackup ? 'verde' : 'gialla'}">${S.app.ultimoBackup ? `Ultimo backup: ${dataIt(S.app.ultimoBackup)}` : 'Non hai ancora fatto un backup.'}</p>
    <button class="largo" id="crea">Crea il file di backup</button>
    <button class="secondario largo" id="ripristina">Ripristina da un file</button>
    <p class="aiuto">Il file contiene dati azienda, IBAN, listino, clienti, cantieri, foto, render, preventivi, fatture, rapportini, lavori periodici, giri, potature e abbattimenti e quaderno di campagna: conservalo con cura. La chiave Gemini non è inclusa.</p>`;
  $('#crea', el).onclick = async () => {
    const b = $('#crea', el);
    b.disabled = true;
    try {
      const chiavi = await idFoto(), render = await idRender(), conti = await fatture(), rapporti = await idRapportini();
      const testa = { app: 'giardini', versione: 11, creato: new Date().toISOString(), foto: chiavi.length, render: render.length, fatture: conti.length, rapportini: rapporti.length, impostazioni: Object.fromEntries(CHIAVI.map(k => [k, S[k]])), listino: await vociListino(), cantieri: await cantieri(), piante: await pianteSalvate(), vivai: await vivaiSalvati(), preventivi: await preventivi(), trattamenti: await trattamenti(), periodici: await periodici(), giri: await giri(), alberature: await alberature() };
      const parti = [new Blob([JSON.stringify(testa)])];
      for (const [i, id] of chiavi.entries()) {
        b.textContent = `Preparo la foto ${i + 1} di ${chiavi.length}…`;
        const { blob, ...dati } = await leggiFoto(id);
        parti.push(new Blob(['\n', JSON.stringify({ ...dati, jpeg: await inBase64(blob) })]));
      }
      for (const [i, id] of render.entries()) {
        b.textContent = `Preparo il render ${i + 1} di ${render.length}…`;
        const { blob, ...dati } = await leggiRender(id);
        parti.push(new Blob(['\n', JSON.stringify({ ...dati, eRender: true, jpeg: await inBase64(blob) })]));
      }
      for (const { pdf, ...dati } of conti) parti.push(new Blob(['\n', JSON.stringify({ ...dati, eFattura: true, pdf: pdf ? await inBase64(pdf) : '' })]));
      for (const id of rapporti) {
        const { foto, ...dati } = await rapportino(id), conJpeg = [];
        for (const { blob, ...f } of foto) conJpeg.push({ ...f, jpeg: await inBase64(blob) });
        parti.push(new Blob(['\n', JSON.stringify({ ...dati, eRapportino: true, foto: conJpeg })]));
      }
      const oggi = new Date(), due = n => String(n).padStart(2, '0');
      const nome = `giardini-backup-${oggi.getFullYear()}-${due(oggi.getMonth() + 1)}-${due(oggi.getDate())}.json`;
      if (await salvaFile(nome, new Blob(parti, { type: 'application/json' }))) {
        S.app.ultimoBackup = Date.now();
        await salva('app');
        avviso('Backup creato: controlla nei Download');
      }
    } catch (e) { avviso(e.message || 'Backup non riuscito.', 'errore'); }
    vistaBackup(el);
  };
  $('#ripristina', el).onclick = async () => { if (await ripristina()) vistaBackup(el); };
}

const inBase64 = blob => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => no(new Error('Non riesco a leggere una foto o un PDF.'));
  r.readAsDataURL(blob);
});

async function* righe(file) {
  const lettore = file.stream().pipeThrough(new TextDecoderStream()).getReader();
  let resto = '';
  for (;;) {
    const { done, value } = await lettore.read();
    if (done) break;
    const pezzi = value.split('\n');
    pezzi[0] = resto + pezzi[0];
    resto = pezzi.pop();
    yield* pezzi;
  }
  if (resto.trim()) yield resto;
}

export async function ripristina() {
  const file = await scegliFile('.json,application/json');
  if (!file) return false;
  let b;
  try {
    for await (const r of righe(file)) {
      if (!b) b = controllaTesta(JSON.parse(r));
      else if (r.trim()) {
        const v = JSON.parse(r);
        if (v.eRapportino) b.archivi.rapportini.push(controllaRapportino(v)); else if (v.eFattura) b.archivi.fatture.push(controllaFattura(v)); else if (v.eRender) b.archivi.render.push(controllaRender(v)); else b.archivi.foto.push(controllaFoto(v));
      }
    }
    if (b.archivi.foto && (b.archivi.foto.length !== b.attese || b.archivi.render.length !== b.render)) throw new Error('foto mancanti');
    if (b.archivi.fatture && b.archivi.fatture.length !== b.fatture) throw new Error('fatture mancanti');
    if (b.archivi.rapportini && b.archivi.rapportini.length !== b.rapportini) throw new Error('rapportini mancanti');
  } catch { avviso('Questo file non è un backup valido dell\'app, oppure è incompleto. I tuoi dati non sono cambiati.', 'errore'); return false; }
  const { listino, cantieri: cc, foto } = b.archivi;
  if (!await chiedi('Ripristinare il backup?', `Backup del ${b.quando}: ${listino.length} voci di listino${cc ? `, ${cc.length} cantieri e ${foto.length} foto. Tutti i dati attuali dell'app saranno sostituiti.` : '. È un backup senza cantieri: quelli che hai ora restano, gli altri dati saranno sostituiti.'}`, 'Ripristina', true)) return false;
  try {
    await ripristinaTutto(b.impostazioni, b.archivi);
    await caricaStato();
    S.app.avviata = S.app.condizioniViste = true;
    await salva('app');
    avviso('Backup ripristinato');
    return true;
  } catch { avviso('Ripristino non riuscito. I tuoi dati non sono cambiati.', 'errore'); return false; }
}

// --- Controlli: dal file entra solo ciò che l'app conosce ---
const n = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const num = v => n(v) ? v : null;
const txt = v => typeof v === 'string' ? v : '';
const intero = v => Number.isInteger(v) && v >= 1 ? v : 1;
const codice = v => { if (typeof v !== 'string' || !/^[\w-]+$/.test(v)) throw new Error('codice'); return v; };
const uno = (mappa, v, altrimenti = '') => Object.hasOwn(mappa, v) ? v : altrimenti;

function controllaTesta(d) {
  if (d?.app !== 'giardini' || ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].includes(d.versione) || !Array.isArray(d.listino)) throw new Error('formato');
  const impostazioni = {};
  for (const k of CHIAVI) {
    impostazioni[k] = structuredClone(PREDEFINITI[k]);
    for (const [c, base] of Object.entries(PREDEFINITI[k])) {
      const v = d.impostazioni?.[k]?.[c];
      if (typeof v !== typeof base || (typeof v === 'number' && !Number.isFinite(v))) continue;
      if (k === 'immagini' && v && !/^data:image\/(png|jpeg);base64,/.test(v)) continue;
      if (/^#/.test(base) && !/^#[0-9a-f]{6}$/i.test(v)) continue;
      impostazioni[k][c] = v;
    }
  }
  const archivi = { listino: d.listino.map(v => {
    if (!v || typeof v.id !== 'string' || typeof v.nome !== 'string' || !Object.hasOwn(CATEGORIE, v.categoria) || !n(v.costo)) throw new Error('voce');
    return { id: v.id, categoria: v.categoria, gruppo: txt(v.gruppo), nome: v.nome, botanico: txt(v.botanico), unita: txt(v.unita) || 'pezzo', costo: v.costo,
      ricarico: num(v.ricarico), iva: num(v.iva), note: txt(v.note), daVerificare: !!v.daVerificare };
  }) };
  if (d.versione >= 2) {
    archivi.cantieri = d.cantieri.map(c => ({
      id: codice(c.id), cliente: { nome: txt(c.cliente?.nome) || 'Senza nome', telefono: txt(c.cliente?.telefono), email: txt(c.cliente?.email), cf: txt(c.cliente?.cf) },
      indirizzo: txt(c.indirizzo), comune: txt(c.comune), avvisi: c.avvisi !== false, punto: leggiPunto(c.punto), note: txt(c.note), sole: uno(SOLE, c.sole), altriRischi: txt(c.altriRischi),
      rischi: Object.fromEntries(Object.keys(RISCHI).filter(k => c.rischi?.[k]).map(k => [k, { nota: txt(c.rischi[k].nota) }])),
      creato: num(c.creato) ?? Date.now(), aggiornato: num(c.aggiornato) ?? Date.now(),
    }));
    archivi.foto = [];
    archivi.render = []; // i render senza la loro foto non servono
  }
  if (d.versione >= 3) {
    const scelte = (mappa, v) => (Array.isArray(v) ? v : []).filter(k => Object.hasOwn(mappa, k));
    archivi.piante = d.piante.map(p => ({
      id: codice(p.id), stato: txt(p.stato), vivaio: txt(p.vivaio), appunti: txt(p.appunti), vista: num(p.vista) ?? 0,
      ...(/^data:image\/jpeg;base64,/.test(p.foto) ? { foto: p.foto } : {}),
      ...(p.tua ? { tua: true, nome: txt(p.nome) || 'Senza nome', botanico: txt(p.botanico), usi: scelte(USI, p.usi), luce: scelte(LUCE, p.luce), foglia: uno(FOGLIA, p.foglia), cura: uno(CURA, p.cura),
        min: num(p.min), max: num(p.max), fiori: txt(p.fiori), zone: txt(p.zone), secco: !!p.secco, tossica: !!p.tossica } : {}),
    }));
    archivi.vivai = d.vivai.map(v => ({ id: codice(v.id), ...Object.fromEntries(['nome', 'prov', 'indirizzo', 'telefono', 'sito', 'vende', 'note', 'fonte', 'email'].map(k => [k, txt(v[k])])), sicuro: v.sicuro !== false, tolto: !!v.tolto }));
  }
  if (d.versione >= 5) archivi.preventivi = d.preventivi.map(p => ({
    id: codice(p.id), cantiere: codice(p.cantiere), numero: num(p.numero) ?? 1, anno: num(p.anno) ?? 2026, data: num(p.data) ?? Date.now(), stato: uno(STATI, p.stato, 'bozza'),
    cliente: { nome: txt(p.cliente?.nome) || 'Senza nome', telefono: txt(p.cliente?.telefono), email: txt(p.cliente?.email), cf: txt(p.cliente?.cf) },
    ...Object.fromEntries(['indirizzo', 'oggetto', 'premessa', 'pagamento', 'note', 'nota'].map(k => [k, txt(p[k])])), sconto: Math.min(100, num(p.sconto) ?? 0), validita: num(p.validita) ?? 30,
    righe: p.righe.map(r => ({ id: codice(r.id), gruppo: txt(r.gruppo) || 'Altri lavori', descrizione: txt(r.descrizione), unita: txt(r.unita), quantita: num(r.quantita), costo: num(r.costo) ?? 0, prezzo: num(r.prezzo), iva: num(r.iva) ?? 22 })),
    render: p.render.map(codice), foto: p.foto.map(codice), creato: num(p.creato) ?? Date.now(), aggiornato: num(p.aggiornato) ?? Date.now(),
  }));
  if (d.versione >= 6) archivi.trattamenti = d.trattamenti.map(t => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.data) || !n(t.quantita)) throw new Error('trattamento');
    return { id: codice(t.id), data: t.data, ...Object.fromEntries(TESTI.map(k => [k, txt(t[k])])), quantita: t.quantita, unita: uno(UNITA_PRODOTTO, t.unita, 'ml'), superficie: num(t.superficie), creato: num(t.creato) ?? Date.now(), aggiornato: num(t.aggiornato) ?? Date.now() };
  });
  if (d.versione >= 7) archivi.periodici = d.periodici.map(p => {
    const data = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)), mese = v => Number.isInteger(v) && v >= 1 && v <= 12;
    if (!data(p.prossima)) throw new Error('lavoro periodico');
    return { id: codice(p.id), cantiere: p.cantiere ? codice(p.cantiere) : '', cliente: txt(p.cliente), luogo: txt(p.luogo), lavoro: txt(p.lavoro) || 'Lavoro', note: txt(p.note), prossima: p.prossima,
      settimane: Number.isInteger(p.settimane) && p.settimane > 0 ? p.settimane : 2, da: mese(p.da) ? p.da : 1, a: mese(p.a) ? p.a : 12, mesi: (p.mesi || []).filter(mese), fatti: (p.fatti || []).filter(data), minuti: num(p.minuti) || null, creato: num(p.creato) ?? Date.now(), aggiornato: num(p.aggiornato) ?? Date.now() };
  });
  if (d.versione >= 8) archivi.fatture = [];
  if (d.versione >= 9) archivi.giri = d.giri.map(g => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(g.giorno)) throw new Error('giro');
    return { giorno: g.giorno, manuale: !!g.manuale, tappe: g.tappe.map(t => ({ id: codice(t.id), periodico: t.periodico ? codice(t.periodico) : '', cantiere: t.cantiere ? codice(t.cantiere) : '', cliente: txt(t.cliente), luogo: txt(t.luogo), lavoro: txt(t.lavoro) || 'Lavoro', minuti: num(t.minuti) || 60, fatto: !!t.fatto })) };
  });
  if (d.versione >= 10) archivi.rapportini = [];
  if (d.versione >= 11) archivi.alberature = d.alberature.map(a => ({
    id: codice(a.id), cantiere: codice(a.cantiere), modo: uno(MODI_ALBERI, a.modo), accesso: a.accesso !== false, climber: intero(a.climber), persone: intero(a.persone), km: num(a.km),
    ramaglie: uno(RAMAGLIE, a.ramaglie, 'via'), tronchi: uno(TRONCHI, a.tronchi, 'posto'), pratica: !!a.pratica, voci: a.voci === 'separate' ? 'separate' : 'pianta', preventivo: a.preventivo ? codice(a.preventivo) : '',
    piante: a.piante.map(p => {
      if (!(p.altezza > 0)) throw new Error('altezza');
      return { id: codice(p.id), specie: txt(p.specie), n: intero(p.n), altezza: num(p.altezza), circonferenza: num(p.circonferenza) || null, chioma: uno(CHIOME, p.chioma, 'normale'), intervento: uno(INTERVENTI, p.intervento, 'alleggerimento'),
        ostacoli: uno(OSTACOLI, p.ostacoli, 'liberi'), salute: uno(SALUTE, p.salute, 'sana'), ceppaia: !!p.ceppaia, ore: num(p.ore) || null };
    }),
    creato: num(a.creato) ?? Date.now(), aggiornato: num(a.aggiornato) ?? Date.now(),
  }));
  const a = impostazioni.arbo, limite = (k, min, max) => { if (!(a[k] >= min && a[k] <= max)) a[k] = PREDEFINITI.arbo[k]; };
  limite('imprevisti', 0, 100); limite('tempi', 20, 400); limite('minimoCestello', 0, 12); limite('carico', 0.5, 50);
  impostazioni.giro.punto = leggiPunto(impostazioni.giro.punto);
  if (!/^\d{2}:\d{2}$/.test(impostazioni.giro.inizio)) impostazioni.giro.inizio = PREDEFINITI.giro.inizio;
  if (!(impostazioni.giro.ore >= 1 && impostazioni.giro.ore <= 16)) impostazioni.giro.ore = PREDEFINITI.giro.ore;
  const t = Date.parse(d.creato);
  return { impostazioni, archivi, attese: d.foto, render: d.render || 0, fatture: d.fatture || 0, rapportini: d.rapportini || 0, quando: Number.isNaN(t) ? 'giorno sconosciuto' : dataIt(t) };
}

function controllaFattura(f) {
  const data = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)), forse = v => data(v) ? v : '';
  if (!data(f.data) || !n(f.importo)) throw new Error('fattura');
  return {
    id: codice(f.id), cantiere: f.cantiere ? codice(f.cantiere) : '', cliente: { nome: txt(f.cliente?.nome) || 'Senza nome', telefono: txt(f.cliente?.telefono), email: txt(f.cliente?.email) },
    numero: txt(f.numero), data: f.data, scadenza: forse(f.scadenza), importo: f.importo, inviata: forse(f.inviata), pagata: forse(f.pagata), solleciti: (f.solleciti || []).filter(data), attendi: forse(f.attendi), note: txt(f.note),
    pdf: f.pdf ? new Blob([Uint8Array.from(atob(f.pdf), c => c.charCodeAt(0))], { type: 'application/pdf' }) : null, creato: num(f.creato) ?? Date.now(), aggiornato: num(f.aggiornato) ?? Date.now(),
  };
}

function controllaRapportino(r) {
  const data = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
  if (!data(r.data)) throw new Error('rapportino');
  return {
    id: codice(r.id), tipo: uno(TIPI, r.tipo, 'cantiere'), cantiere: r.cantiere ? codice(r.cantiere) : '', cliente: { nome: txt(r.cliente?.nome) || 'Senza nome', telefono: txt(r.cliente?.telefono), email: txt(r.cliente?.email) },
    luogo: txt(r.luogo), data: r.data, lavori: txt(r.lavori), avanzamento: Math.min(100, num(r.avanzamento) ?? 0), finito: !!r.finito, resta: txt(r.resta), note: txt(r.note),
    invii: Object.fromEntries(Object.keys(MODI).filter(k => data(r.invii?.[k])).map(k => [k, r.invii[k]])),
    foto: r.foto.map(f => {
      if (!/^data:image\/jpeg;base64,/.test(f.miniatura)) throw new Error('foto del rapportino');
      return { id: codice(f.id), larghezza: num(f.larghezza), altezza: num(f.altezza), miniatura: f.miniatura, blob: new Blob([Uint8Array.from(atob(f.jpeg), c => c.charCodeAt(0))], { type: 'image/jpeg' }) };
    }),
    creato: num(r.creato) ?? Date.now(), aggiornato: num(r.aggiornato) ?? Date.now(),
  };
}

function controllaRender(r) {
  if (!n(r.larghezza) || !n(r.altezza) || !r.larghezza || !r.altezza || !/^data:image\/jpeg;base64,/.test(r.miniatura)) throw new Error('render');
  return {
    id: codice(r.id), cantiere: codice(r.cantiere), foto: codice(r.foto), creato: num(r.creato) ?? Date.now(), tipo: r.tipo === 'mano' ? 'mano' : 'gemini',
    qualita: uno(QUALITA, r.qualita), stagione: uno(STAGIONI, r.stagione), momento: uno(MOMENTI, r.momento), eta: uno(ETA, r.eta), indicazioni: txt(r.indicazioni), correzione: txt(r.correzione),
    costo: num(r.costo) ?? 0, scelto: !!r.scelto, larghezza: r.larghezza, altezza: r.altezza, miniatura: r.miniatura,
    blob: new Blob([Uint8Array.from(atob(r.jpeg), c => c.charCodeAt(0))], { type: 'image/jpeg' }),
  };
}

function controllaFoto(f) {
  if (!n(f.larghezza) || !n(f.altezza) || !f.larghezza || !f.altezza || !/^data:image\/jpeg;base64,/.test(f.miniatura)) throw new Error('foto');
  const byte = Uint8Array.from(atob(f.jpeg), c => c.charCodeAt(0));
  return {
    id: codice(f.id), cantiere: codice(f.cantiere), creata: num(f.creata) ?? Date.now(), larghezza: f.larghezza, altezza: f.altezza, miniatura: f.miniatura,
    blob: new Blob([byte], { type: 'image/jpeg' }),
    forme: f.forme.map(z => {
      if (!Array.isArray(z.punti) || z.punti.length < 2 || !z.punti.every(p => Array.isArray(p) && p.length === 2 && p.every(v => n(v) && v <= 1))) throw new Error('punti');
      return {
        id: codice(z.id), tipo: z.tipo === 'linea' ? 'linea' : 'area', punti: z.punti, elemento: uno(ELEMENTI, z.elemento, 'altro'), nome: txt(z.nome), lavoro: uno(LAVORI, z.lavoro), forma: uno(FORME, z.forma, 'altra'),
        lunghezza: num(z.lunghezza), larghezza: num(z.larghezza), superficie: num(z.superficie), spessore: num(z.spessore), note: txt(z.note), doppia: !!z.doppia,
        materiali: (z.materiali || []).map(m => ({ voce: txt(m.voce), nome: txt(m.nome), unita: txt(m.unita), quantita: num(m.quantita) })),
      };
    }),
  };
}
