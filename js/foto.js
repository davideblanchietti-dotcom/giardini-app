// Foto a tutto schermo: si disegnano aree e linee toccando gli angoli.
import { foto as leggiFoto, fotoDi, salvaFoto, eliminaFoto, vociListino } from './db.js';
import { CATEGORIE } from './dati.js';
import { ELEMENTI, LAVORI, GRUPPI, FORME, superficie, quantitaAuto, quanto, misuraBreve } from './misure.js';
import { $, $$, esc, avviso, chiedi, finestra, numero, perCampo, nuovoId, icona } from './util.js';

export async function vistaFoto(el, id) {
  const foto = id && await leggiFoto(id);
  if (!foto) { el.innerHTML = '<h1>Foto non trovata</h1><p><a href="#cantieri">Torna ai cantieri</a></p>'; return; }
  const sorelle = (await fotoDi(foto.cantiere)).map(f => f.id), qui = sorelle.indexOf(id);
  const L = foto.larghezza, A = foto.altezza;
  el.className = 'editor';
  el.innerHTML = `<div class="barra"><a href="#cantiere-${esc(foto.cantiere)}" aria-label="Torna al cantiere">${icona('indietro')}</a>
      <a ${qui > 0 ? `href="#foto-${esc(sorelle[qui - 1])}"` : 'aria-disabled="true"'} class="passa">Prima</a><b>${qui + 1} di ${sorelle.length}</b>
      <a ${qui < sorelle.length - 1 ? `href="#foto-${esc(sorelle[qui + 1])}"` : 'aria-disabled="true"'} class="passa">Dopo</a></div>
    <div class="palco"><div class="tela"><img alt="Foto del giardino" draggable="false"><svg viewBox="0 0 ${L} ${A}"></svg></div></div>
    <p class="consiglio" aria-live="polite"></p><div class="attrezzi"></div>`;
  const palco = $('.palco', el), tela = $('.tela', el), svg = $('.tela svg', el), img = $('.tela img', el);
  const url = URL.createObjectURL(foto.blob);
  img.onload = img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;

  // modo: null (si guarda), 'nuova' (si disegna), 'punti' (si spostano i punti di una forma salvata)
  let modo = null, bozza = null, k = 1, x = 0, y = 0;
  const base = () => Math.min(palco.clientWidth / L, palco.clientHeight / A);
  const scala = () => base() * k; // pixel dello schermo per ogni pixel della foto

  function colloca() {
    const s = scala(), l = L * s, a = A * s, W = palco.clientWidth, H = palco.clientHeight;
    x = l <= W ? (W - l) / 2 : Math.min(0, Math.max(W - l, x));
    y = a <= H ? (H - a) / 2 : Math.min(0, Math.max(H - a, y));
    Object.assign(tela.style, { width: l + 'px', height: a + 'px', left: x + 'px', top: y + 'px' });
    disegna();
  }

  function disegna() {
    const u = 1 / scala(); // un pixel dello schermo, in misure della foto
    const forma = (f, viva) => {
      const p = f.punti.map(([a, b]) => [a * L, b * A]), colore = ELEMENTI[f.elemento]?.[1] || '#fff';
      const lista = p.map(q => q.join()).join(' '), chiusa = f.tipo === 'area' && p.length > 2;
      const cx = p.reduce((t, q) => t + q[0], 0) / p.length, cy = p.reduce((t, q) => t + q[1], 0) / p.length;
      const etichetta = viva ? '' : [f.nome || ELEMENTI[f.elemento][0], misuraBreve(f)].filter(Boolean).join(' ');
      return `<${chiusa ? 'polygon' : 'polyline'} points="${lista}" fill="${chiusa ? colore : 'none'}" fill-opacity=".3" stroke="#000" stroke-opacity=".55" stroke-width="${7 * u}" stroke-linejoin="round" stroke-linecap="round"/>
        <${chiusa ? 'polygon' : 'polyline'} points="${lista}" fill="none" stroke="${colore}" stroke-width="${3.5 * u}" stroke-linejoin="round" stroke-linecap="round"/>
        ${etichetta ? `<text x="${cx}" y="${cy}" font-size="${15 * u}" stroke-width="${4 * u}">${esc(etichetta)}</text>` : ''}
        ${viva ? p.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${11 * u}" stroke-width="${3 * u}"/>`).join('') : ''}`;
    };
    svg.innerHTML = foto.forme.filter(f => f.id !== bozza?.id).map(f => forma(f)).join('') + (bozza?.punti.length ? forma(bozza, true) : '');
  }

  function attrezzi() {
    const barra = $('.attrezzi', el), minimo = bozza?.tipo === 'area' ? 3 : 2;
    $('.consiglio', el).textContent = modo === 'nuova' ? (bozza.punti.length ? 'Tocca il punto successivo. Trascina un punto per spostarlo.' : bozza.tipo === 'area' ? 'Tocca gli angoli della zona, uno per volta.' : 'Tocca l\'inizio della linea.')
      : modo === 'punti' ? 'Trascina i punti nella posizione giusta.' : foto.forme.length ? 'Tocca una zona per modificarla.' : 'Scegli Area o Linea, poi tocca la foto.';
    barra.innerHTML = modo === 'nuova' ? `<button class="secondario" data-a="annulla">Annulla</button><button class="secondario" data-a="togli" ${bozza.punti.length ? '' : 'disabled'}>Togli punto</button><button data-a="fatto" ${bozza.punti.length >= minimo ? '' : 'disabled'}>Fatto</button>`
      : modo === 'punti' ? '<button class="secondario" data-a="annulla">Annulla</button><button data-a="fatto">Fatto</button>'
      : `<button data-a="area">Area</button><button data-a="linea">Linea</button><button data-a="render">Render</button><button class="secondario" data-a="elimina">Elimina</button>`;
  }
  const cambia = (m, b) => { modo = m; bozza = b; attrezzi(); disegna(); };

  async function registra() {
    try { await salvaFoto(foto); return true; } catch { avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); return false; }
  }
  const apriScheda = f => scheda(f, {
    salva: async nuova => {
      const prima = foto.forme, i = prima.findIndex(z => z.id === nuova.id);
      foto.forme = i < 0 ? [...prima, nuova] : prima.map(z => z.id === nuova.id ? nuova : z);
      if (!await registra()) { foto.forme = prima; return false; }
      cambia(null, null);
      return true;
    },
    elimina: async () => { foto.forme = foto.forme.filter(z => z.id !== f.id); await registra(); cambia(null, null); },
    sposta: () => cambia('punti', structuredClone(f)),
  }, foto.forme.some(z => z.id === f.id));

  $('.attrezzi', el).onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'area' || a === 'linea') cambia('nuova', { id: nuovoId(), tipo: a, punti: [], elemento: '', nome: '', lavoro: '', forma: 'rettangolo', lunghezza: null, larghezza: null, superficie: null, spessore: null, materiali: [], note: '', doppia: false });
    if (a === 'render') location.hash = 'render-' + id;
    if (a === 'annulla') cambia(null, null);
    if (a === 'togli') { bozza.punti.pop(); cambia(modo, bozza); }
    if (a === 'fatto' && modo === 'nuova') apriScheda(bozza);
    if (a === 'fatto' && modo === 'punti') { foto.forme = foto.forme.map(z => z.id === bozza.id ? bozza : z); if (await registra()) avviso('Zona aggiornata'); cambia(null, null); }
    if (a === 'elimina' && await chiedi('Eliminare la foto?', `Spariranno anche le zone disegnate (${foto.forme.length}) e i render fatti da questa foto. Non si può annullare.`, 'Elimina', true)) {
      await eliminaFoto(id);
      location.hash = 'cantiere-' + foto.cantiere;
    }
  };

  // --- Dita: tocco = punto, trascinamento = sposta, due dita = ingrandisci ---
  const dita = new Map();
  let presa = null, mosso = false, inizio = null, pizzico = null;
  const dove = e => { const r = palco.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const suFoto = ([a, b]) => [Math.min(1, Math.max(0, (a - x) / (L * scala()))), Math.min(1, Math.max(0, (b - y) / (A * scala())))];
  const schermo = ([a, b]) => [a * L * scala() + x, b * A * scala() + y];
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

  palco.onpointerdown = e => {
    palco.setPointerCapture(e.pointerId);
    const p = dove(e);
    dita.set(e.pointerId, p);
    if (dita.size === 1) {
      mosso = false; inizio = { p, x, y };
      const vicini = (bozza?.punti || []).map((q, i) => [dist(schermo(q), p), i]).filter(q => q[0] < 30).sort((a, b) => a[0] - b[0]);
      presa = vicini.length ? vicini[0][1] : null;
    } else if (dita.size === 2) {
      const [a, b] = [...dita.values()];
      mosso = true; presa = null;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      pizzico = { d: Math.max(20, dist(a, b)), k, fermo: [(m[0] - x) / scala(), (m[1] - y) / scala()] };
    }
  };
  palco.onpointermove = e => {
    if (!dita.has(e.pointerId)) return;
    const p = dove(e);
    dita.set(e.pointerId, p);
    if (dita.size === 2 && pizzico) {
      const [a, b] = [...dita.values()];
      k = Math.min(8, Math.max(1, pizzico.k * dist(a, b) / pizzico.d));
      x = (a[0] + b[0]) / 2 - pizzico.fermo[0] * scala();
      y = (a[1] + b[1]) / 2 - pizzico.fermo[1] * scala();
      return colloca();
    }
    if (dita.size !== 1 || !inizio) return;
    if (!mosso && dist(p, inizio.p) < 8) return;
    mosso = true;
    if (presa !== null) { bozza.punti[presa] = suFoto(p); disegna(); }
    else { x = inizio.x + p[0] - inizio.p[0]; y = inizio.y + p[1] - inizio.p[1]; colloca(); }
  };
  palco.onpointerup = palco.onpointercancel = e => {
    const p = dita.get(e.pointerId);
    dita.delete(e.pointerId);
    if (dita.size) { inizio = null; pizzico = null; mosso = true; return; } // tolto un dito dal pizzico: si aspetta l'altro
    pizzico = null;
    if (!p || mosso || e.type === 'pointercancel') return;
    if (modo === 'nuova') {
      if (presa === null) { bozza.punti.push(suFoto(p)); cambia(modo, bozza); }
      else if (presa === 0 && bozza.tipo === 'area' && bozza.punti.length > 2) apriScheda(bozza); // toccare il primo punto chiude l'area
    } else if (!modo) {
      const f = [...foto.forme].reverse().find(z => tocca(z.punti.map(schermo), z.tipo, p));
      if (f) apriScheda(f);
    }
  };

  attrezzi();
  // Le misure del palco esistono solo quando la schermata è visibile.
  const osserva = new ResizeObserver(() => { if (el.isConnected) colloca(); else osserva.disconnect(); });
  osserva.observe(palco);
}

function tocca(punti, tipo, [px, py]) {
  let dentro = false;
  for (let i = 0, j = punti.length - 1; i < punti.length; j = i++) {
    const [ax, ay] = punti[i], [bx, by] = punti[j];
    if (tipo === 'area' && (ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) dentro = !dentro;
    if (tipo === 'linea' && i === 0) continue; // la linea non torna al punto di partenza
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2, t = l2 ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l2)) : 0;
    if (Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay)) < 22) return true;
  }
  return dentro;
}

function scheda(originale, azioni, esiste) {
  const f = structuredClone(originale), linea = f.tipo === 'linea';
  const n = (k, etichetta) => `<label class="campo" data-riga="${k}"><span>${etichetta}</span><input name="${k}" inputmode="decimal" value="${perCampo(f[k])}" autocomplete="off"></label>`;
  const d = finestra(`<form novalidate><h2>${esiste ? 'Modifica zona' : 'Che cosa hai disegnato?'}</h2>
    <div class="categorie tre">${Object.entries(ELEMENTI).map(([k, [nome]]) => `<button type="button" data-el="${k}" aria-pressed="${k === f.elemento}">${nome}</button>`).join('')}</div>
    <label class="campo"><span>Nome (facoltativo)</span><input name="nome" value="${esc(f.nome)}" placeholder="Per esempio: aiuola ingresso" autocomplete="off"></label>
    <label class="campo"><span>Tipo di lavoro</span><select name="lavoro"><option value="">Da scegliere</option>${Object.entries(LAVORI).map(([k, v]) => `<option value="${k}" ${k === f.lavoro ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    ${linea ? '' : `<label class="campo"><span>Forma</span><select name="forma">${Object.entries(FORME).map(([k, v]) => `<option value="${k}" ${k === f.forma ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`}
    <div class="griglia2">${n('lunghezza', 'Lunghezza (m)')}${n('larghezza', linea ? 'Larghezza (m), se serve' : 'Larghezza (m)')}</div>
    ${linea ? '' : n('superficie', 'Superficie (m²)')}
    <p class="risultato" id="totale" aria-live="polite"></p>
    <h3>Materiali e piante</h3><div id="materiali"></div>
    <button type="button" class="secondario largo" id="aggiungi">${icona('piu')} Aggiungi dal listino</button>
    ${n('spessore', 'Spessore (cm), per i materiali a m³')}
    <label class="campo"><span>Note</span><textarea name="note" rows="2">${esc(f.note)}</textarea></label>
    <label class="spunta"><input type="checkbox" name="doppia" ${f.doppia ? 'checked' : ''}> Già misurata in un'altra foto: non contarla due volte</label>
    <p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva zona</button></div>
    ${esiste ? '<div class="azioni"><button type="button" class="testo" id="sposta">Sposta i punti</button><button type="button" class="testo rosso" id="via">Elimina zona</button></div>' : ''}</form>`, 'grande');
  const m = $('form', d);

  const NUMERI = linea ? ['lunghezza', 'larghezza', 'spessore'] : ['lunghezza', 'larghezza', 'superficie', 'spessore'];
  const NOMI = { lunghezza: 'La lunghezza', larghezza: 'La larghezza', superficie: 'La superficie', spessore: 'Lo spessore' };
  function leggi() { // restituisce il primo errore
    let errore = null;
    const valore = (testo, nome) => { const v = numero(testo); if (v !== null && !(v > 0)) { errore ??= `${nome} deve essere un numero maggiore di zero, per esempio 4,5.`; return null; } return v; };
    for (const k of NUMERI) f[k] = valore(m[k].value, NOMI[k]);
    $$('[data-q]', d).forEach(i => { f.materiali[i.dataset.q].quantita = valore(i.value, 'La quantità'); });
    f.nome = m.nome.value.trim(); f.lavoro = m.lavoro.value; f.note = m.note.value.trim(); f.doppia = m.doppia.checked;
    if (!linea) f.forma = m.forma.value;
    return errore;
  }
  function aggiorna() {
    leggi();
    const altra = !linea && f.forma === 'altra';
    if (!linea) { $('[data-riga=superficie]', d).hidden = !altra; $('[data-riga=lunghezza]', d).hidden = $('[data-riga=larghezza]', d).hidden = altra; }
    $('[data-riga=spessore]', d).hidden = !f.materiali.some(v => v.unita === 'm³');
    const s = superficie(f);
    $('#totale', d).textContent = linea ? (f.lunghezza ? `Lunghezza: ${quanto(f.lunghezza, 'm')}${s ? `, superficie: ${quanto(s, 'm²')}` : ''}` : 'Scrivi la lunghezza') : s ? `Superficie: ${quanto(s, 'm²')}` : 'Scrivi le misure prese con il metro';
    $$('[data-q]', d).forEach(i => { const q = quantitaAuto(f, f.materiali[i.dataset.q].unita); i.placeholder = q ? `${perCampo(q)} (calcolata)` : 'Da scrivere'; });
  }
  function materiali() {
    $('#materiali', d).innerHTML = f.materiali.map((v, i) => `<div class="materiale"><label class="campo"><span>${esc(v.nome)} (${esc(v.unita)})</span><input data-q="${i}" inputmode="decimal" value="${perCampo(v.quantita)}" autocomplete="off"></label><button type="button" class="testo rosso" data-togli="${i}">Togli</button></div>`).join('') || '<p>Nessun materiale scelto.</p>';
    aggiorna();
  }
  materiali();
  m.oninput = aggiorna;
  m.onclick = e => {
    const el = e.target.closest('[data-el]'), togli = e.target.closest('[data-togli]');
    if (el) {
      const prima = ELEMENTI[f.elemento]?.[2] || '';
      f.elemento = el.dataset.el;
      if (m.lavoro.value === prima) m.lavoro.value = ELEMENTI[f.elemento][2]; // non cambia un lavoro scelto a mano
      $$('[data-el]', d).forEach(b => b.setAttribute('aria-pressed', b === el));
      aggiorna();
    }
    if (togli) { leggi(); f.materiali.splice(togli.dataset.togli, 1); materiali(); }
  };
  $('#aggiungi', d).onclick = () => { leggi(); scegliVoce(f.lavoro, v => { f.materiali.push({ voce: v.id, nome: v.nome, unita: v.unita, quantita: null }); materiali(); }); };
  m.onsubmit = async e => {
    e.preventDefault();
    const errore = !f.elemento ? 'Scegli che cosa hai disegnato.' : leggi();
    $('.errore', d).textContent = errore || '';
    if (errore) return $('.errore', d).scrollIntoView({ block: 'center' });
    if (await azioni.salva(f)) { d.close(); avviso('Zona salvata'); }
  };
  if (esiste) {
    $('#sposta', d).onclick = () => { d.close(); azioni.sposta(); };
    $('#via', d).onclick = async () => { if (await chiedi('Eliminare la zona?', 'Spariranno il disegno e le misure.', 'Elimina', true)) { d.close(); azioni.elimina(); } };
  }
}

export async function scegliVoce(lavoro, fatto, categorie = ['materiali', 'piante']) {
  const voci = (await vociListino()).filter(v => categorie.includes(v.categoria))
    .sort((a, b) => a.categoria.localeCompare(b.categoria) || a.gruppo.localeCompare(b.gruppo, 'it') || a.nome.localeCompare(b.nome, 'it'));
  const d = finestra(`<h2>Scegli dal listino</h2><label class="campo"><span>Cerca</span><input type="search" id="q" autocomplete="off"></label><div id="voci"></div><div class="azioni"><button class="secondario" data-chiudi>Annulla</button></div>`, 'grande');
  const elenca = () => {
    const q = $('#q', d).value.trim().toLowerCase();
    const adatte = !q && GRUPPI[lavoro] ? voci.filter(v => GRUPPI[lavoro].test(v.gruppo)) : [];
    const lista = q ? voci.filter(v => `${v.nome} ${v.botanico} ${v.gruppo}`.toLowerCase().includes(q)) : adatte.length ? adatte : voci;
    let g = null;
    $('#voci', d).innerHTML = (lista.slice(0, 100).map(v => {
      const testa = v.gruppo !== g ? `<h3>${esc(v.gruppo || CATEGORIE[v.categoria])}</h3>` : '';
      g = v.gruppo;
      return `${testa}<button type="button" class="voce" data-v="${esc(v.id)}"><span><b>${esc(v.nome)}</b>${v.botanico ? `<i>${esc(v.botanico)}</i>` : ''}</span><small>${esc(v.unita)}</small></button>`;
    }).join('') || `<p class="vuoto">${voci.length ? 'Nessuna voce trovata. Una pianta nuova si aggiunge dalla sezione Piante.' : 'Il listino non ha ancora voci da scegliere.'}</p>`)
      + (adatte.length ? '<p class="aiuto">Vedi le voci adatte a questo lavoro. Per le altre usa la ricerca.</p>' : lista.length > 100 ? '<p class="aiuto">Ce ne sono altre: usa la ricerca.</p>' : '');
  };
  elenca();
  $('#q', d).oninput = elenca;
  $('#voci', d).onclick = e => { const b = e.target.closest('[data-v]'); if (b) { d.close(); fatto(voci.find(v => v.id === b.dataset.v)); } };
}
