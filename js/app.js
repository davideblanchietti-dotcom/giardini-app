import { S, caricaStato } from './stato.js';
import { vociListino } from './db.js';
import { vistaListino } from './listino.js';
import { vistaImpostazioni, vistaDati, vistaCarta, vistaCondizioni, vistaGemini, vistaBackup } from './impostazioni.js';
import { vistaGuida, primoAvvio, tour } from './guida.js';
import { $, icona } from './util.js';

const VISTE = {
  home: [vistaHome], listino: [vistaListino], azienda: [vistaImpostazioni], guida: [vistaGuida],
  dati: [vistaDati, 'azienda'], carta: [vistaCarta, 'azienda'], condizioni: [vistaCondizioni, 'azienda'],
  gemini: [vistaGemini, 'azienda'], backup: [vistaBackup, 'azienda'],
};
const MENU = [['home', 'Home', 'casa'], ['listino', 'Listino', 'listino'], ['azienda', 'Azienda', 'azienda'], ['guida', 'Guida', 'guida']];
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
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; if (S.app.avviata && vistaAttuale() === 'home') disegna(); });
addEventListener('appinstalled', () => { invito = null; });
const installata = () => matchMedia('(display-mode: standalone)').matches;
const vistaAttuale = () => VISTE[location.hash.slice(1)] ? location.hash.slice(1) : 'home';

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
  const fatti = passi.filter(p => p[2]).length;
  const vecchio = Date.now() - S.app.ultimoBackup > 14 * 864e5;
  el.innerHTML = `<section class="copertina">${DISEGNO}<h1>${fatti === passi.length ? 'Tutto pronto' : 'Completa la configurazione'}</h1><p>${fatti} di ${passi.length} parti pronte</p></section>
    ${passi.map(([r, t, ok, manca]) => `<a class="passo ${ok ? 'ok' : ''}" href="#${r}"><i>${ok ? icona('fatto') : ''}</i><span><b>${t}</b><small>${ok ? 'Pronto' : manca}</small></span>${icona('avanti')}</a>`).join('')}
    ${vecchio && voci.length ? `<a class="nota gialla" href="#backup">${S.app.ultimoBackup ? 'Il tuo backup ha più di due settimane.' : 'Non hai ancora fatto un backup.'} <b>Fallo ora</b></a>` : ''}
    ${invito ? '<button class="largo" id="installa">Installa sulla schermata Home</button>' : !installata() && !window.ANTEPRIMA ? '<p class="aiuto">Per installare l\'app: menu di Chrome, poi "Aggiungi a schermata Home".</p>' : ''}
    <h2>In arrivo</h2><p>Sopralluoghi con foto e misure, catalogo delle piante, render e preventivi.</p>`;
  if (invito) $('#installa', el).onclick = async () => { const i = invito; invito = null; await i.prompt(); disegna(); };
}

let turno = 0;
async function disegna() {
  const io = ++turno, avviata = S.app.avviata;
  const nome = vistaAttuale(), [vista, madre] = VISTE[nome];
  document.querySelectorAll('dialog').forEach(d => d.close());
  $('#menu').hidden = !avviata;
  $('#testata').innerHTML = `${window.ANTEPRIMA ? '<p class="fascia">Anteprima: usa dati di prova, non passeranno all\'app definitiva</p>' : ''}
    ${avviata && madre ? `<a class="torna" href="#${madre}">${icona('indietro')} Azienda</a>` : ''}`;
  $('#menu').innerHTML = MENU.map(([r, t, i]) => `<a href="#${r}" ${r === (madre || nome) ? 'aria-current="page"' : ''}>${icona(i)}<span>${t}</span></a>`).join('');
  // Contenitore nuovo a ogni cambio: una schermata lenta non può scrivere sopra la successiva.
  const el = document.createElement('div');
  if (avviata) await vista(el);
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
