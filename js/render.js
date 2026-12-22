// Render di una foto: richiesta a Gemini, confronto prima e dopo, fotomontaggio a mano.
import { S } from './stato.js';
import { foto as leggiFoto, fotoDi, renderDi, render as leggiRender, salvaRender, eliminaRender, vociListino } from './db.js';
import { QUALITA, STAGIONI, MOMENTI, ETA, creaRender, correggiRender, spesa, dollari } from './gemini.js';
import { tutteLePiante, stessaSpecie } from './piante.js';
import { TIPI, aspetto, disegnaPianta, riempi } from './disegni.js';
import { $, $$, esc, avviso, chiedi, finestra, fotoRidotta, salvaFile, nuovoId, icona, dataIt } from './util.js';

const scelte = { qualita: 'bozza', stagione: 'primavera', momento: 'giorno', eta: 'anni3' };
const indicazioni = new Map(); // testo già scritto per ogni foto
let lavoro = null; // un render alla volta, anche se si cambia schermata

export const titolo = r => r.tipo === 'mano' ? 'Fotomontaggio' : `${QUALITA[r.qualita]?.nome || 'Render'}${r.correzione ? ', corretto' : ''}`;
export const schedina = r => `<a href="#confronto-${esc(r.id)}"><img src="${esc(r.miniatura)}" alt="${esc(titolo(r))}"><span>${esc(titolo(r))}${r.scelto ? '<em>Nel preventivo</em>' : ''}</span></a>`;
const spesaBreve = () => { const s = spesa(); return `Spesa con Google questo mese: circa ${dollari(s.mese.usd)} per ${s.mese.n} render.`; };
const menuQualita = v => `<label class="campo"><span>Qualità</span><select data-o="qualita">${Object.entries(QUALITA).map(([k, q]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${q.nome}, circa ${dollari(q.immagine)}</option>`).join('')}</select></label>`;
const perduta = el => { el.innerHTML = '<h1>Foto non trovata</h1><p><a href="#cantieri">Torna ai cantieri</a></p>'; };

export async function scegliFotoRender(cantiere) {
  const foto = await fotoDi(cantiere);
  if (!foto.length) return avviso('Scatta prima una foto del giardino.');
  if (foto.length === 1) { location.hash = 'render-' + foto[0].id; return; }
  finestra(`<h2>Da quale foto?</h2><div class="foto">${foto.map((f, i) => `<a href="#render-${esc(f.id)}"><img src="${esc(f.miniatura)}" alt="Foto ${i + 1}"><span>Foto ${i + 1}, ${f.forme.length} ${f.forme.length === 1 ? 'zona' : 'zone'}</span></a>`).join('')}</div><div class="azioni"><button class="secondario" data-chiudi>Annulla</button></div>`, 'grande');
}

// Esegue il lavoro anche se si passa a un'altra schermata, e tiene acceso lo schermo.
async function esegui(foto, fai, dati) {
  lavoro = { foto: foto.id, da: Date.now() };
  let sveglia;
  try {
    sveglia = await navigator.wakeLock?.request('screen').catch(() => null);
    const { blob, costo } = await fai();
    const pronto = await fotoRidotta(blob, 4096, 0.92);
    const r = { id: nuovoId(), cantiere: foto.cantiere, foto: foto.id, creato: Date.now(), tipo: 'gemini', stagione: '', momento: '', eta: '', indicazioni: '', correzione: '', costo, scelto: false, ...dati, ...pronto };
    if (r.qualita !== 'bozza') r.scelto = true;
    try { await salvaRender(r); } catch { throw new Error('Il render è arrivato ma non riesco a salvarlo: libera spazio sul telefono.'); }
    avviso('Render pronto');
    return r;
  } catch (e) { avviso(e.message, 'errore'); return { errore: e.message }; }
  finally { lavoro = null; sveglia?.release().catch(() => {}); }
}
function attesa(el) {
  const b = $('#stato', el), scrivi = () => {
    if (!lavoro) return;
    const s = Math.round((Date.now() - lavoro.da) / 1000);
    b.innerHTML = `<div class="nota gialla"><b>Creo il render… ${s} s</b><br>Può servire qualche minuto. Lascia aperta l'app.</div>`;
  };
  scrivi();
  const t = setInterval(() => { if (!lavoro || !el.isConnected) clearInterval(t); else scrivi(); }, 1000);
}
const mostraErrore = (el, testo) => { $('#stato', el).innerHTML = `<p class="nota rossa">${esc(testo)}</p>`; };

export async function vistaRender(el, id) {
  const foto = id && await leggiFoto(id);
  if (!foto) return perduta(el);
  const fatti = (await renderDi(foto.cantiere)).filter(r => r.foto === id);
  const menu = (k, nome, mappa) => `<label class="campo"><span>${nome}</span><select data-o="${k}">${Object.entries(mappa).map(([v, n]) => `<option value="${v}" ${scelte[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const senza = foto.forme.filter(f => !f.materiali.length).length;
  el.innerHTML = `<a class="torna qui" href="#cantiere-${esc(foto.cantiere)}">${icona('indietro')} Cantiere</a><h1>Render</h1>
    <div class="ritratto"><img src="${esc(foto.miniatura)}" alt="Foto del giardino"></div>
    ${foto.forme.length ? `<p class="aiuto">${foto.forme.length === 1 ? '1 zona disegnata' : `${foto.forme.length} zone disegnate`}. <a href="#foto-${esc(id)}">Modifica le zone</a></p>` : `<p class="nota gialla">Non hai ancora disegnato zone su questa foto. <a href="#foto-${esc(id)}">Disegnale</a>, così il render mette le piante al posto giusto.</p>`}
    ${senza ? `<p class="nota gialla">${senza === 1 ? 'Una zona non ha' : `${senza} zone non hanno`} materiali o piante: scegli quelli giusti per un render più fedele.</p>` : ''}
    <div class="griglia2">${menu('stagione', 'Stagione', STAGIONI)}${menu('momento', 'Momento', MOMENTI)}</div>
    ${menu('eta', 'Crescita', ETA)}${menuQualita(scelte.qualita)}
    <label class="campo"><span>Altre indicazioni (facoltative)</span><textarea id="indicazioni" rows="2" placeholder="Per esempio: lascia l'albero a destra">${esc(indicazioni.get(id))}</textarea></label>
    <div id="stato" aria-live="polite"></div>
    ${S.gemini.chiave ? '<button class="largo" id="crea">Crea il render</button>' : '<a class="nota gialla" href="#gemini">Per i render serve la chiave Gemini. <b>Inseriscila</b></a>'}
    <a class="bottone largo" href="#montaggio-${esc(id)}">Fotomontaggio a mano, senza rete</a>
    <p class="aiuto">${spesaBreve()} Il conto esatto è in Google AI Studio. Foto, zone, piante e indicazioni vengono inviate a Google. Nome e indirizzo del cliente no.</p>
    ${fatti.length ? `<h2>Già fatti</h2><div class="foto">${fatti.map(schedina).join('')}</div>` : ''}`;
  $$('[data-o]', el).forEach(i => i.onchange = () => { scelte[i.dataset.o] = i.value; });
  $('#indicazioni', el).oninput = e => indicazioni.set(id, e.target.value);
  const crea = $('#crea', el);
  if (lavoro) { if (crea) crea.disabled = true; attesa(el); }
  if (crea) crea.onclick = async () => {
    const testo = $('#indicazioni', el).value.trim();
    if (!foto.forme.length && !testo) return mostraErrore(el, 'Disegna almeno una zona sulla foto, oppure scrivi nelle indicazioni che cosa vuoi vedere.');
    if (lavoro) return;
    crea.disabled = true;
    const s = { ...scelte, indicazioni: testo }, fine = esegui(foto, () => creaRender(foto, s), s);
    attesa(el);
    const r = await fine;
    if (!el.isConnected) return;
    if (r.errore) { crea.disabled = false; mostraErrore(el, r.errore); } else location.hash = 'confronto-' + r.id;
  };
}

export async function vistaConfronto(el, id) {
  const r = id && await leggiRender(id), foto = r && await leggiFoto(r.foto);
  if (!r || !foto) { el.innerHTML = '<h1>Render non trovato</h1><p><a href="#cantieri">Torna ai cantieri</a></p>'; return; }
  const dettagli = [STAGIONI[r.stagione], MOMENTI[r.momento], ETA[r.eta]].filter(Boolean).join(', ');
  el.innerHTML = `<a class="torna qui" href="#render-${esc(foto.id)}">${icona('indietro')} Render di questa foto</a><h1>Prima e dopo</h1>
    <div class="confronto" style="aspect-ratio:${r.larghezza}/${r.altezza}"><img class="dopo" alt="Il giardino dopo"><img class="prima" alt="Il giardino adesso"><i></i><b>Prima</b><b>Dopo</b>
      <input type="range" min="0" max="100" value="50" aria-label="Sposta il confine tra prima e dopo"></div>
    <p class="aiuto">${esc(titolo(r))}, ${dataIt(r.creato)}${dettagli ? `. ${dettagli}` : ''}${r.correzione ? `. Correzione: ${esc(r.correzione)}` : ''}${r.costo ? `. Costo circa ${dollari(r.costo)}` : ''}</p>
    <label class="spunta"><input type="checkbox" id="scelto" ${r.scelto ? 'checked' : ''}> Metti nel preventivo</label>
    <div class="azioni"><button id="condividi">Condividi</button><button class="secondario" id="scarica">Salva immagine</button></div>
    <h2>Correggi</h2>
    ${S.gemini.chiave ? `<label class="campo"><span>Che cosa cambio?</span><textarea id="correzione" rows="2" placeholder="Per esempio: più ghiaia, togli la siepe a sinistra"></textarea></label>
      ${menuQualita(r.qualita || 'bozza')}<div id="stato" aria-live="polite"></div><button class="largo" id="correggi">Applica la correzione</button>
      <p class="aiuto">Crea un nuovo render: questo resta salvato. ${spesaBreve()}</p>` : '<a class="nota gialla" href="#gemini">Per correggere a parole serve la chiave Gemini. <b>Inseriscila</b></a>'}
    <p class="aiuto">${esc(S.condizioni.nota)}</p>
    <button class="testo rosso" id="elimina">Elimina questo render</button>`;
  for (const [c, blob] of [['.dopo', r.blob], ['.prima', foto.blob]]) {
    const i = $(c, el), url = URL.createObjectURL(blob);
    i.onload = i.onerror = () => URL.revokeObjectURL(url);
    i.src = url;
  }
  const quadro = $('.confronto', el);
  $('input', quadro).oninput = e => quadro.style.setProperty('--x', e.target.value + '%');
  $('#scelto', el).onchange = async e => {
    r.scelto = e.target.checked;
    try { await salvaRender(r); } catch { avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); }
  };
  const nome = `render-${new Date(r.creato).toISOString().slice(0, 10)}-${r.id.slice(0, 4)}.jpg`;
  $('#scarica', el).onclick = async () => { if (await salvaFile(nome, r.blob)) avviso('Immagine salvata: controlla nei Download'); };
  $('#condividi', el).onclick = async () => {
    const file = new File([r.blob], nome, { type: 'image/jpeg' });
    if (!navigator.canShare?.({ files: [file] })) { avviso('Questo browser non può condividere: salva l\'immagine e inviala tu.'); return; }
    try { await navigator.share({ files: [file], text: S.condizioni.nota }); } catch (e) { if (e.name !== 'AbortError') avviso('Condivisione non riuscita. Salva l\'immagine e inviala tu.', 'errore'); }
  };
  $('#elimina', el).onclick = async () => {
    if (!await chiedi('Eliminare il render?', 'La foto originale resta. Per riaverlo dovrai rifarlo.', 'Elimina', true)) return;
    await eliminaRender(id);
    location.hash = 'render-' + foto.id;
  };
  const b = $('#correggi', el);
  if (!b) return;
  if (lavoro) { b.disabled = true; attesa(el); }
  b.onclick = async () => {
    const testo = $('#correzione', el).value.trim(), qualita = $('[data-o=qualita]', el).value;
    if (!testo) return mostraErrore(el, 'Scrivi che cosa vuoi cambiare.');
    if (lavoro) return;
    b.disabled = true;
    const fine = esegui(foto, () => correggiRender(foto, r, qualita, testo), { qualita, stagione: r.stagione, momento: r.momento, eta: r.eta, correzione: testo });
    attesa(el);
    const n = await fine;
    if (!el.isConnected) return;
    if (n.errore) { b.disabled = false; mostraErrore(el, n.errore); } else location.hash = 'confronto-' + n.id;
  };
}

// --- Fotomontaggio ---
const bozze = new Map(); // pezzi già messi, se si esce senza salvare

export async function vistaMontaggio(el, id) {
  const foto = id && await leggiFoto(id);
  if (!foto) return perduta(el);
  const piante = await tutteLePiante(), voci = new Map((await vociListino()).map(v => [v.id, v]));
  const usate = [...new Set(foto.forme.flatMap(f => f.materiali).map(m => voci.get(m.voce)).filter(v => v?.categoria === 'piante').map(v => piante.find(p => stessaSpecie(p, v))).filter(Boolean))];
  const L = foto.larghezza, A = foto.altezza, img = await createImageBitmap(foto.blob);
  const stato = bozze.get(id) || { pezzi: [], fondo: foto.forme.length > 0 };
  bozze.set(id, stato);
  let scelto = null;

  el.className = 'editor';
  el.innerHTML = `<div class="barra"><a href="#render-${esc(id)}" aria-label="Torna ai render">${icona('indietro')}</a><b>Fotomontaggio</b><button class="testo" id="salva">Salva</button></div>
    <div class="palco"><canvas class="tavola" role="img" aria-label="Foto con le piante aggiunte"></canvas></div>
    <p class="consiglio" aria-live="polite"></p><div class="attrezzi"></div>`;
  const palco = $('.palco', el), tavola = $('.tavola', el);
  let k = 1; // punti dello schermo per ogni punto della foto

  const misure = p => { const d = disegnaPianta(p.pianta), h = p.h * A; return [d, h * d.width / d.height, h]; };
  function dipingi(x, s, finale) {
    x.setTransform(s, 0, 0, s, 0, 0);
    x.drawImage(img, 0, 0, L, A);
    if (stato.fondo) riempi(x, img, L, A, foto.forme);
    for (const p of [...stato.pezzi].sort((a, b) => a.y - b.y)) { // chi ha il piede più in basso sta davanti
      const [d, l, h] = misure(p);
      x.save(); x.translate(p.x * L, p.y * A); x.scale(p.specchio ? -1 : 1, 1); x.drawImage(d, -l / 2, -h * 0.95, l, h); x.restore();
      if (p === scelto && !finale) { x.strokeStyle = '#ffd95a'; x.lineWidth = 3 / k; x.setLineDash([10 / k, 7 / k]); x.strokeRect(p.x * L - l / 2, p.y * A - h * 0.95, l, h); x.setLineDash([]); }
    }
  }
  let prenotato = 0;
  const disegna = () => { prenotato ||= requestAnimationFrame(() => { prenotato = 0; dipingi(tavola.getContext('2d'), k * devicePixelRatio); }); };
  const colloca = () => {
    k = Math.min(palco.clientWidth / L, palco.clientHeight / A);
    tavola.width = L * k * devicePixelRatio; tavola.height = A * k * devicePixelRatio;
    Object.assign(tavola.style, { width: L * k + 'px', height: A * k + 'px' });
    disegna();
  };
  function attrezzi() {
    $('.consiglio', el).textContent = scelto ? `${scelto.pianta.nome}: trascina per spostarla, due dita per la misura.` : stato.pezzi.length ? 'Tocca una pianta per spostarla o cambiarla.' : 'Aggiungi una pianta, poi trascinala al suo posto.';
    $('.attrezzi', el).innerHTML = scelto ? `<button class="secondario" data-a="meno" aria-label="Più piccola">−</button><button class="secondario" data-a="piu" aria-label="Più grande">+</button><button class="secondario" data-a="copia">Copia</button><button class="secondario" data-a="gira">Gira</button><button class="secondario" data-a="togli">Togli</button>`
      : `<button data-a="aggiungi">Aggiungi pianta</button>${foto.forme.some(f => f.tipo === 'area') ? `<button class="secondario" data-a="fondo" aria-pressed="${stato.fondo}">${stato.fondo ? 'Zone vuote' : 'Riempi zone'}</button>` : ''}`;
  }
  const seleziona = p => { scelto = p; attrezzi(); disegna(); };
  const grande = v => { scelto.h = Math.min(2, Math.max(0.02, v)); disegna(); };

  $('.attrezzi', el).onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'aggiungi') scegliPianta(piante, usate, p => { const n = { pianta: p, x: 0.5, y: 0.75, h: TIPI[aspetto(p).tipo], specchio: false }; stato.pezzi.push(n); seleziona(n); });
    if (a === 'fondo') { stato.fondo = !stato.fondo; attrezzi(); disegna(); }
    if (a === 'piu') grande(scelto.h * 1.12);
    if (a === 'meno') grande(scelto.h / 1.12);
    if (a === 'gira') { scelto.specchio = !scelto.specchio; disegna(); }
    if (a === 'copia') { const n = { ...scelto, x: Math.min(0.97, scelto.x + 0.08), specchio: !scelto.specchio }; stato.pezzi.push(n); seleziona(n); }
    if (a === 'togli') { stato.pezzi.splice(stato.pezzi.indexOf(scelto), 1); seleziona(null); }
  };

  const dita = new Map();
  let presa = null, pizzico = null;
  const dove = e => { const q = tavola.getBoundingClientRect(); return [(e.clientX - q.left) / k, (e.clientY - q.top) / k]; };
  const dist = () => { const [a, b] = [...dita.values()]; return Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])); };
  palco.onpointerdown = e => {
    palco.setPointerCapture(e.pointerId);
    const q = dove(e);
    dita.set(e.pointerId, q);
    if (dita.size === 2) { presa = null; if (scelto) pizzico = { d: dist(), h: scelto.h }; return; }
    if (dita.size > 2) return;
    const sotto = [...stato.pezzi].sort((a, b) => b.y - a.y).find(p => { const [, l, h] = misure(p); return Math.abs(q[0] - p.x * L) < Math.max(l / 2, 22 / k) && q[1] > p.y * A - h - 12 / k && q[1] < p.y * A + 22 / k; });
    seleziona(sotto || null);
    if (sotto) presa = [sotto.x - q[0] / L, sotto.y - q[1] / A];
  };
  palco.onpointermove = e => {
    if (!dita.has(e.pointerId)) return;
    const q = dove(e);
    dita.set(e.pointerId, q);
    if (pizzico && dita.size === 2) return grande(pizzico.h * dist() / pizzico.d);
    if (!presa || !scelto) return;
    scelto.x = Math.min(1, Math.max(0, q[0] / L + presa[0]));
    scelto.y = Math.min(1.1, Math.max(0.02, q[1] / A + presa[1]));
    disegna();
  };
  palco.onpointerup = palco.onpointercancel = e => { dita.delete(e.pointerId); pizzico = null; presa = null; };

  $('#salva', el).onclick = async () => {
    if (!stato.pezzi.length && !stato.fondo) return avviso('Aggiungi prima almeno una pianta.');
    const b = $('#salva', el);
    b.disabled = true;
    try {
      const c = document.createElement('canvas');
      c.width = L; c.height = A;
      dipingi(c.getContext('2d'), 1, true);
      const pronto = await fotoRidotta(await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.95)), 2560, 0.92);
      const r = { id: nuovoId(), cantiere: foto.cantiere, foto: id, creato: Date.now(), tipo: 'mano', qualita: '', stagione: '', momento: '', eta: '', indicazioni: '', correzione: '', costo: 0, scelto: true, ...pronto };
      await salvaRender(r);
      avviso('Fotomontaggio salvato');
      location.hash = 'confronto-' + r.id;
    } catch { avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); b.disabled = false; }
  };
  attrezzi();
  const osserva = new ResizeObserver(() => { if (el.isConnected) colloca(); else { osserva.disconnect(); img.close(); } });
  osserva.observe(palco);
}

function scegliPianta(piante, usate, fatto) {
  const d = finestra(`<h2>Quale pianta?</h2><label class="campo"><span>Cerca</span><input type="search" id="q" autocomplete="off"></label><div id="voci"></div><div class="azioni"><button class="secondario" data-chiudi>Annulla</button></div>`, 'grande');
  const riga = p => `<button type="button" class="voce" data-p="${esc(p.id)}"><span><b>${esc(p.nome)}</b><i>${esc(p.botanico)}</i></span></button>`;
  const elenca = () => {
    const q = $('#q', d).value.trim().toLowerCase(), lista = piante.filter(p => `${p.nome} ${p.botanico}`.toLowerCase().includes(q));
    $('#voci', d).innerHTML = (!q && usate.length ? `<h3>Scelte per questa foto</h3>${usate.map(riga).join('')}<h3>Tutte</h3>` : '') + (lista.map(riga).join('') || '<p class="vuoto">Nessuna pianta trovata.</p>');
  };
  elenca();
  $('#q', d).oninput = elenca;
  $('#voci', d).onclick = e => { const b = e.target.closest('[data-p]'); if (b) { d.close(); fatto(piante.find(p => p.id === b.dataset.p)); } };
}
