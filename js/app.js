import { S, caricaStato } from './stato.js';
import { vociListino, cantieri, preventivi, trattamenti } from './db.js';
import { vistaListino } from './listino.js';
import { vistaImpostazioni, vistaDati, vistaCarta, vistaCondizioni, vistaGemini, vistaSoglie, vistaSolleciti } from './impostazioni.js';
import { vistaBackup } from './backup.js';
import { vistaCantieri, vistaCantiere, nuovoSopralluogo, rigaCantiere } from './cantieri.js';
import { vistaFoto } from './foto.js';
import { vistaRender, vistaConfronto, vistaMontaggio } from './render.js';
import { vistaPreventivi, vistaPreventivo, rigaPreventivo, ordinati } from './preventivi.js';
import { vistaFatture, vistaFattura, statoFatture } from './fatture.js';
import { vistaRapportini, vistaRapportino, statoRapportini } from './rapportini.js';
import { vistaArboricoltura, vistaAlberatura, vistaCostiArbo, statoArboricoltura } from './arboricoltura.js';
import { vistaQuaderno } from './quaderno.js';
import { vistaPeriodici, statoPeriodici } from './periodici.js';
import { vistaGiro, statoGiro } from './giro.js';
import { vistaMeteo, statoMeteo, controlla } from './meteo.js';
import { vistaPiante, vistaPianta, vistaVivai } from './piante.js';
import { vistaGuida, primoAvvio, tour } from './guida.js';
import { $, icona } from './util.js';

const VISTE = {
  home: [vistaHome], listino: [vistaListino], azienda: [vistaImpostazioni], guida: [vistaGuida, 'azienda'],
  dati: [vistaDati, 'azienda'], carta: [vistaCarta, 'azienda'], condizioni: [vistaCondizioni, 'azienda'],
  gemini: [vistaGemini, 'azienda'], backup: [vistaBackup, 'azienda'],
  piante: [vistaPiante], pianta: [vistaPianta, 'piante'], vivai: [vistaVivai, 'piante'],
  cantieri: [vistaCantieri], cantiere: [vistaCantiere, 'cantieri'], foto: [vistaFoto, 'cantieri', true], // true: a tutto schermo
  preventivi: [vistaPreventivi, 'home'], preventivo: [vistaPreventivo, 'preventivi'],
  fatture: [vistaFatture, 'home'], fattura: [vistaFattura, 'fatture'], solleciti: [vistaSolleciti, 'fatture'],
  rapportini: [vistaRapportini, 'home'], rapportino: [vistaRapportino, 'rapportini'],
  arboricoltura: [vistaArboricoltura, 'home'], alberatura: [vistaAlberatura, 'arboricoltura'], costiarbo: [vistaCostiArbo, 'arboricoltura'],
  giro: [vistaGiro, 'home'], periodici: [vistaPeriodici, 'home'], quaderno: [vistaQuaderno, 'home'], meteo: [vistaMeteo, 'home'], soglie: [vistaSoglie, 'meteo'],
  render: [vistaRender, 'cantieri'], confronto: [vistaConfronto, 'cantieri'], montaggio: [vistaMontaggio, 'cantieri', true],
};
const MENU = [['home', 'Home', 'casa'], ['cantieri', 'Cantieri', 'cantieri'], ['piante', 'Piante', 'piante'], ['listino', 'Listino', 'listino'], ['azienda', 'Azienda', 'azienda']];
const FUORI_MENU = { preventivi: 'Preventivi', fatture: 'Fatture', rapportini: 'Rapportini', arboricoltura: 'Potature e abbattimenti', meteo: 'Allerte meteo' }; // sezioni che si aprono dalla Home
const DISEGNO = `<svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="360" height="150" fill="#2f7a4d"/><path d="M0 0h118v58H0z" fill="#f3efe4"/><path d="M0 0h104v44H0z" fill="#c8543a"/><path d="M0 22h104M52 0v44" stroke="#8f3524" stroke-width="2"/>
  <path d="M118 0h56v58h-56z" fill="#d9cfb8"/><path d="M118 19h56M118 39h56M137 0v58M156 0v58" stroke="#b9ac8d"/>
  <path d="M174 30c50 0 40 70 92 74s60 10 94 8" fill="none" stroke="#e6dcc3" stroke-width="16"/>
  <path d="M0 100c40-20 90-10 110 14s50 20 60 36H0z" fill="#1c5636"/>
  <g fill="#d9a514"><circle cx="24" cy="116" r="6"/><circle cx="46" cy="110" r="5"/><circle cx="40" cy="132" r="7"/><circle cx="72" cy="120" r="6"/></g><g fill="#e98fb0"><circle cx="62" cy="136" r="6"/><circle cx="92" cy="126" r="5"/><circle cx="104" cy="140" r="6"/></g>
  <g fill="#17492f"><rect x="330" y="0" width="30" height="92" rx="8"/></g>
  <g stroke="#17492f" stroke-width="1.5"><circle cx="238" cy="40" r="27" fill="#57a566"/><circle cx="292" cy="46" r="19" fill="#74bb70"/><circle cx="218" cy="126" r="17" fill="#74bb70"/><circle cx="300" cy="140" r="22" fill="#57a566"/></g>
  <g fill="#17492f"><circle cx="238" cy="40" r="3"/><circle cx="292" cy="46" r="3"/><circle cx="218" cy="126" r="3"/><circle cx="300" cy="140" r="3"/></g></svg>`;

let invito = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; if (S.app.avviata && vistaAttuale().nome === 'home') disegna(); });
addEventListener('appinstalled', () => { invito = null; });
const installata = () => matchMedia('(display-mode: standalone)').matches;
// #listino oppure #cantiere-<codice>
const vistaAttuale = () => {
  const [, nome, id] = /^#([a-z]+)(?:-([\w-]+))?$/.exec(location.hash) || [];
  return Object.hasOwn(VISTE, nome ?? '') ? { nome, id } : { nome: 'home' };
};

async function vistaHome(el) {
  const voci = await vociListino();
  const dubbie = voci.filter(v => v.daVerificare).length;
  const passi = [
    ['dati', 'Dati azienda', !!(S.azienda.ragione && S.azienda.piva), 'Mancano ragione sociale o partita IVA'],
    ['carta', 'Carta intestata', S.carta.modo === 'modello' ? !!S.immagini.sfondo : !!(S.immagini.logo || S.immagini.intestazione), S.carta.modo === 'modello' ? 'Manca il tuo modello' : 'Manca il logo'],
    ['condizioni', 'Prezzi e condizioni', S.app.condizioniViste, 'Da controllare'],
    ['listino', 'Listino', voci.length > 0 && !dubbie, voci.length ? `${dubbie} prezzi da verificare` : 'È vuoto'],
    ['gemini', 'Render con Gemini', !!S.gemini.provata, 'Chiave da inserire e provare'],
  ];
  const recenti = (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato).slice(0, 3);
  const tutti = ordinati(await preventivi()), ultimi = tutti.slice(0, 2);
  const segnati = (await trattamenti()).length, ripetuti = await statoPeriodici(), incassi = await statoFatture(), giro = await statoGiro(), rapporti = await statoRapportini(), alberi = await statoArboricoltura();
  const fatti = passi.filter(p => p[2]).length;
  const vecchio = Date.now() - S.app.ultimoBackup > 14 * 864e5;
  el.innerHTML = `<section class="copertina">${DISEGNO}<h1>Sopralluoghi</h1><button class="chiaro largo" id="nuovo">${icona('piu')} Nuovo sopralluogo</button></section>
    ${giro.resta ? `<a class="nota verde" href="#giro">${giro.testo}. <b>Apri il giro</b></a>` : ''}
    ${ripetuti.quanti ? `<a class="nota gialla" href="#periodici">${ripetuti.testo}. <b>Vedi i lavori</b></a>` : ''}
    ${incassi.quante ? `<a class="nota gialla" href="#fatture">${incassi.testo}. <b>Vedi le fatture</b></a>` : ''}
    <a class="nota gialla" id="avvisi-meteo" href="#meteo" hidden></a>
    ${recenti.length ? `<h2>Ultimi cantieri</h2>${recenti.map(rigaCantiere).join('')}` : ''}
    <h2>Lavori</h2><a class="scelta" href="#giro"><b>Giro dei lavori</b><span>${giro.testo}</span>${icona('avanti')}</a><a class="scelta" href="#periodici"><b>Lavori periodici</b><span>${ripetuti.testo}</span>${icona('avanti')}</a>
    <a class="scelta" href="#rapportini"><b>Rapportini</b><span>${rapporti.testo}</span>${icona('avanti')}</a>
    <h2>Preventivi</h2>${ultimi.map(rigaPreventivo).join('')}<a class="scelta" href="#preventivi"><b>Archivio preventivi</b><span>${tutti.length ? `${tutti.length} in tutto` : 'Si creano dal cantiere'}</span>${icona('avanti')}</a>
    <a class="scelta" href="#arboricoltura"><b>Potature e abbattimenti</b><span>${alberi}</span>${icona('avanti')}</a>
    <h2>Fatture</h2><a class="scelta" href="#fatture"><b>Fatture e solleciti</b><span>${incassi.testo}</span>${icona('avanti')}</a>
    <h2>Meteo</h2><a class="scelta" href="#meteo"><b>Allerte meteo</b><span id="meteo"></span>${icona('avanti')}</a>
    <h2>Fitosanitari</h2><a class="scelta" href="#quaderno"><b>Quaderno di campagna</b><span>${segnati ? `${segnati} ${segnati === 1 ? 'trattamento' : 'trattamenti'}` : 'Segna luogo, prodotto e quantità'}</span>${icona('avanti')}</a>
    ${fatti < passi.length ? `<h2>Completa la configurazione</h2><p>${fatti} di ${passi.length} parti pronte</p>` : '<h2>Configurazione</h2>'}
    ${passi.map(([r, t, ok, manca]) => `<a class="passo ${ok ? 'ok' : ''}" href="#${r}"><i>${ok ? icona('fatto') : ''}</i><span><b>${t}</b><small>${ok ? 'Pronto' : manca}</small></span>${icona('avanti')}</a>`).join('')}
    ${vecchio && (voci.length || recenti.length || segnati || incassi.totale || rapporti.totale) ? `<a class="nota gialla" href="#backup">${S.app.ultimoBackup ? 'Il tuo backup ha più di due settimane.' : 'Non hai ancora fatto un backup.'} <b>Fallo ora</b></a>` : ''}
    ${invito ? '<button class="largo" id="installa">Installa sulla schermata Home</button>' : !installata() && !window.ANTEPRIMA ? '<p class="aiuto">Per installare l\'app: menu di Chrome, poi "Aggiungi a schermata Home".</p>' : ''}
    <h2>Aiuto</h2><a class="scelta" href="#guida"><b>Guida</b><span>Il manuale breve dell'app</span>${icona('avanti')}</a>`;
  $('#nuovo', el).onclick = nuovoSopralluogo;
  const meteo = async () => {
    const { testo, quanti } = await statoMeteo(), n = $('#avvisi-meteo', el);
    $('#meteo', el).textContent = testo;
    n.hidden = !quanti;
    n.innerHTML = `Meteo: ${testo}. <b>Vedi i messaggi</b>`;
  };
  await meteo();
  controlla().then(meteo).catch(() => {}); // senza rete resta l'ultimo controllo
  if (invito) $('#installa', el).onclick = async () => { const i = invito; invito = null; await i.prompt(); disegna(); };
}

let turno = 0;
async function disegna() {
  const io = ++turno, avviata = S.app.avviata;
  const { nome, id } = vistaAttuale(), [vista, madre, intera] = VISTE[nome];
  document.querySelectorAll('dialog').forEach(d => d.close());
  $('#menu').hidden = !avviata || !!intera;
  document.body.classList.toggle('intera', avviata && !!intera);
  $('#testata').innerHTML = `${window.ANTEPRIMA ? '<p class="fascia">Anteprima: usa dati di prova, non passeranno all\'app definitiva</p>' : ''}
    ${avviata && madre && !intera && nome !== 'render' && nome !== 'confronto' ? `<a class="torna" href="#${madre}">${icona('indietro')} ${FUORI_MENU[madre] || MENU.find(m => m[0] === madre)[1]}</a>` : ''}`;
  $('#menu').innerHTML = MENU.map(([r, t, i]) => `<a href="#${r}" ${r === (FUORI_MENU[madre] ? 'home' : madre || nome) ? 'aria-current="page"' : ''}>${icona(i)}<span>${t}</span></a>`).join('');
  // Contenitore nuovo a ogni cambio: una schermata lenta non può scrivere sopra la successiva.
  const el = document.createElement('div');
  if (avviata) await vista(el, id);
  else await primoAvvio(el, () => { if (location.hash && location.hash !== '#home') location.hash = 'home'; else disegna(); });
  if (io !== turno) return;
  $('#vista').replaceChildren(el);
  scrollTo(0, 0);
  if (avviata && !S.app.tour) tour();
}

function aggiornamenti() {
  if (window.ANTEPRIMA || !('serviceWorker' in navigator)) return;
  let ricarico = false;
  navigator.serviceWorker.register('sw.js').then(r => {
    const proponi = () => {
      if (!r.waiting || !navigator.serviceWorker.controller || $('#nuova-versione')) return;
      const b = document.createElement('button');
      b.id = 'nuova-versione';
      b.textContent = 'Nuova versione pronta: tocca per aggiornare';
      b.onclick = () => { ricarico = true; r.waiting.postMessage('aggiorna'); };
      document.body.append(b);
    };
    proponi();
    // Un'app installata resta aperta per giorni: si controlla anche ogni volta che torna in primo piano.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
    r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', proponi));
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (ricarico) location.reload(); });
}

try {
  await caricaStato();
  navigator.storage?.persist?.().catch(() => {}); // chiede ad Android di non cancellare i dati
  addEventListener('hashchange', disegna);
  await disegna();
  aggiornamenti();
} catch {
  $('#vista').innerHTML = '<h1>Non riesco ad aprire i dati</h1><p>Il browser non permette all\'app di salvare sul telefono. Se stai usando la navigazione in incognito, apri l\'app in una finestra normale.</p>';
}
