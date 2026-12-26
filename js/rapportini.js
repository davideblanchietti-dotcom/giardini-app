// Rapportini: che cosa è stato fatto in un giorno, a che punto è il lavoro e che cosa resta, da mandare al cliente.
// L'app non invia nulla da sola: prepara il messaggio o il PDF e apre WhatsApp o la posta.
import { S } from './stato.js';
import { cantieri, giri, periodici, preventiviDi, rapportini, rapportino, salvaRapportino, eliminaRapportino } from './db.js';
import { creaDocumento } from './documenti.js';
import { anteprima, gruppi } from './preventivi.js';
import { oggi } from './quaderno.js';
import { numeroWhatsApp } from './meteo.js';
import { $, $$, esc, avviso, chiedi, finestra, scegliFile, fotoRidotta, nuovoId, icona } from './util.js';

export const TIPI = { cantiere: 'Cantiere', manutenzione: 'Manutenzione' };
const TITOLI = { cantiere: 'Rapportino di cantiere', manutenzione: 'Rapportino di manutenzione' };
export const MODI = { whatsapp: 'WhatsApp', email: 'email', pdf: 'PDF' };

const giornoIt = g => g.split('-').reverse().join('/');
const aParole = g => new Date(g + 'T12:00Z').toLocaleDateString('it-IT', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const righeDi = testo => testo.split('\n').map(r => r.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
const conRiga = (testo, riga) => [testo.trimEnd(), riga].filter(Boolean).join('\n');
const progresso = r => r.tipo === 'cantiere' ? `${r.avanzamento}%` : r.finito ? 'Lavoro finito' : 'Lavoro da completare';
const inviato = r => Object.keys(r.invii).length > 0;

// Nome e contatti si leggono dal cantiere, così restano aggiornati. Senza cantiere valgono quelli scritti nel rapportino.
const conCliente = (r, sito) => sito ? { ...r, cliente: { nome: sito.cliente.nome, telefono: sito.cliente.telefono, email: sito.cliente.email }, luogo: sito.indirizzo } : r;
export async function elencoRapportini() {
  const siti = new Map((await cantieri()).map(c => [c.id, c]));
  return (await rapportini()).map(r => conCliente(r, siti.get(r.cantiere))).sort((a, b) => b.data.localeCompare(a.data) || b.creato - a.creato);
}

export async function statoRapportini() {
  const l = await rapportini(), n = l.filter(r => !inviato(r)).length;
  return { totale: l.length, testo: n ? `${n} da inviare` : l.length ? 'Tutti inviati' : 'Lavoro eseguito e avanzamento, da mandare al cliente' };
}

export const rigaRapportino = r => `<a class="passo" href="#rapportino-${esc(r.id)}"><span><b>${esc(r.cliente.nome)}</b><small>${TIPI[r.tipo]}, ${giornoIt(r.data)}</small>
  <small>${progresso(r)}</small></span><em class="stato ${inviato(r) ? 'accettato' : 'bozza'}">${inviato(r) ? 'Inviato' : 'Da inviare'}</em>${icona('avanti')}</a>`;

let tipo = 'cantiere';
export async function vistaRapportini(el) {
  const tutti = await elencoRapportini();
  el.innerHTML = `<h1>Rapportini</h1><p>Scrivi il lavoro eseguito e a che punto sei, poi manda il rapportino al cliente.</p>
    <div class="scambio">${[['cantiere', 'Cantieri'], ['manutenzione', 'Manutenzioni']].map(([k, n]) => `<button data-tipo="${k}">${n} (${tutti.filter(r => r.tipo === k).length})</button>`).join('')}</div>
    <button class="largo" id="nuovo"></button><div id="elenco"></div>`;
  const mostra = () => {
    $$('[data-tipo]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === tipo));
    $('#nuovo', el).innerHTML = `${icona('piu')} Nuovo rapportino di ${tipo}`;
    $('#elenco', el).innerHTML = tutti.filter(r => r.tipo === tipo).map(rigaRapportino).join('') || `<p class="vuoto">Non hai ancora rapportini di ${tipo}.</p>`;
  };
  mostra();
  $$('[data-tipo]', el).forEach(b => { b.onclick = () => { tipo = b.dataset.tipo; mostra(); }; });
  $('#nuovo', el).onclick = () => schedaNuovo(tipo);
}

async function schedaNuovo(tipo) {
  const siti = (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato);
  const d = finestra(`<form novalidate><h2>${TITOLI[tipo]}</h2>
    ${siti.length ? `<label class="campo"><span>Cliente</span><select name="cantiere">${siti.map(c => `<option value="${esc(c.id)}">${esc([c.cliente.nome, c.indirizzo].filter(Boolean).join(', '))}</option>`).join('')}<option value="">Altro cliente</option></select></label>` : ''}
    <div id="altro"><label class="campo"><span>Nome del cliente</span><input name="nome" autocomplete="off"></label><label class="campo"><span>Luogo</span><input name="luogo" autocomplete="off"></label></div>
    <label class="campo"><span>Giorno del lavoro</span><input type="date" name="data" value="${oggi()}" max="${oggi()}"></label>
    <p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Crea</button></div></form>`), f = $('form', d);
  const mostra = () => { $('#altro', d).hidden = !!f.cantiere?.value; };
  mostra();
  if (f.cantiere) f.cantiere.onchange = mostra;
  f.onsubmit = async e => {
    e.preventDefault();
    const cantiere = f.cantiere?.value || '', nome = f.nome.value.trim(), data = f.data.value;
    const errore = !cantiere && !nome ? 'Scrivi il nome del cliente.' : !data ? 'Scegli il giorno.' : data > oggi() ? 'Il giorno non può essere nel futuro.' : '';
    $('.errore', d).textContent = errore;
    if (!errore) await apriNuovo(tipo, { cantiere, cliente: { nome, telefono: '', email: '' }, luogo: f.luogo.value.trim(), data });
  };
}

const registra = async r => {
  try { await salvaRapportino({ ...r, aggiornato: Date.now() }); return true; } catch { avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); return false; }
};

const stessoPosto = (r, x) => r.cantiere ? x.cantiere === r.cantiere : !x.cantiere && x.cliente === r.cliente.nome && x.luogo === r.luogo;
// I lavori già segnati "Fatto" quel giorno, nel giro e, per le manutenzioni, tra i lavori periodici.
async function lavoriFatti(r) {
  const giro = (await giri()).find(g => g.giorno === r.data);
  return [...new Set([...(r.tipo === 'manutenzione' ? await periodici() : []).filter(p => stessoPosto(r, p) && p.fatti.includes(r.data)), ...(giro?.tappe || []).filter(t => !t.periodico && t.fatto && stessoPosto(r, t))].map(x => x.lavoro))];
}
// Lavori da aggiungere con un tocco: quelli del giorno, poi i periodici del cliente o le parti dell'ultimo preventivo.
async function proposte(r) {
  const fatti = await lavoriFatti(r);
  if (r.tipo === 'manutenzione') return [...new Set([...fatti, ...(await periodici()).filter(p => stessoPosto(r, p)).map(p => p.lavoro)])];
  const p = r.cantiere ? (await preventiviDi(r.cantiere)).sort((a, b) => (b.stato === 'accettato') - (a.stato === 'accettato') || b.data - a.data)[0] : null;
  return [...new Set([...fatti, ...(p ? gruppi(p).keys() : [])])];
}
// L'avanzamento dell'ultimo rapportino dello stesso cantiere, prima di questo.
const precedente = (r, tutti) => tutti.filter(x => x.id !== r.id && x.tipo === 'cantiere' && stessoPosto(r, { cantiere: x.cantiere, cliente: x.cliente.nome, luogo: x.luogo }) && (x.data < r.data || x.data === r.data && x.creato < r.creato))
  .sort((a, b) => b.data.localeCompare(a.data) || b.creato - a.creato)[0];

export async function apriNuovo(tipo, partenza) {
  const sito = (await cantieri()).find(c => c.id === partenza.cantiere);
  const r = conCliente({ id: nuovoId(), tipo, cantiere: '', cliente: { nome: '', telefono: '', email: '' }, luogo: '', data: oggi(), lavori: '', avanzamento: 0, finito: true, resta: '', note: '', foto: [], invii: {}, creato: Date.now(), ...partenza }, sito);
  r.lavori = (await lavoriFatti(r)).join('\n');
  const prima = precedente(r, await rapportini());
  if (prima) { r.avanzamento = prima.avanzamento; r.resta = prima.resta; }
  if (await registra(r)) location.hash = 'rapportino-' + r.id;
}

// Da un lavoro periodico appena segnato: due lavori dello stesso giorno stanno nello stesso rapportino.
export async function rapportinoDi(p, giorno) {
  const base = { cantiere: p.cantiere, cliente: { nome: p.cliente, telefono: '', email: '' }, luogo: p.luogo };
  const r = (await rapportini()).find(x => x.tipo === 'manutenzione' && x.data === giorno && !inviato(x) && stessoPosto(base, { cantiere: x.cantiere, cliente: x.cliente.nome, luogo: x.luogo }));
  if (!r) return apriNuovo('manutenzione', { ...base, data: giorno });
  if (!righeDi(r.lavori).includes(p.lavoro) && !await registra({ ...r, lavori: conRiga(r.lavori, p.lavoro) })) return;
  location.hash = 'rapportino-' + r.id;
}

// --- Testi per il cliente ---
const nomeResta = r => r.tipo === 'cantiere' ? 'Prossimi lavori' : 'Da fare';
const saluto = r => `Buongiorno ${r.cliente.nome}, ecco il rapportino dei lavori ${r.tipo === 'cantiere' ? 'in cantiere' : 'di manutenzione'} del ${aParole(r.data)}.`;
const firma = () => [S.azienda.ragione, S.azienda.telefono].filter(Boolean).join('\n');
const elenco = testo => righeDi(testo).map(x => `- ${x}`).join('\n');
export const messaggio = r => [saluto(r), `Lavoro eseguito:\n${elenco(r.lavori)}`, `${r.tipo === 'cantiere' ? 'Avanzamento dei lavori: ' : ''}${progresso(r)}`,
  r.resta && `${nomeResta(r)}:\n${elenco(r.resta)}`, r.note, firma()].filter(Boolean).join('\n\n');
const oggetto = r => `${TITOLI[r.tipo]} del ${giornoIt(r.data)}`;
const nomePdf = r => `${TITOLI[r.tipo]} ${r.data} ${r.cliente.nome}`.replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim() + '.pdf';

// --- Un rapportino ---
export async function vistaRapportino(el, id) {
  const salvato = id && await rapportino(id);
  if (!salvato) { el.innerHTML = '<h1>Rapportino non trovato</h1><p><a href="#rapportini">Torna ai rapportini</a></p>'; return; }
  const sito = (await cantieri()).find(c => c.id === salvato.cantiere), r = conCliente(salvato, sito), aCantiere = r.tipo === 'cantiere';
  const prima = aCantiere && precedente(r, await rapportini());
  const testo = (k, n, v, attr = '') => `<label class="campo"><span>${n}</span><input data-r="${k}" value="${esc(v)}" autocomplete="off" ${attr}></label>`;
  const area = (k, n, righe, aiuto) => `<label class="campo"><span>${n}</span><textarea data-r="${k}" rows="${righe}">${esc(r[k])}</textarea>${aiuto ? `<small>${aiuto}</small>` : ''}</label>`;
  el.innerHTML = `<h1>${TITOLI[r.tipo]}</h1><p><b id="nome">${esc(r.cliente.nome)}</b>${r.luogo ? `<br>${esc(r.luogo)}` : ''}${sito ? `<br><a href="#cantiere-${esc(sito.id)}">Apri il cantiere</a>` : ''}</p>
    <p id="invii"></p>
    ${testo('data', 'Giorno del lavoro', r.data, `type="date" max="${oggi()}"`)}
    ${area('lavori', 'Lavoro eseguito', 5, 'Un lavoro per riga')}<div class="proposte" id="proposte"></div>
    ${aCantiere ? `<label class="campo"><span>Avanzamento dei lavori: <output id="percento">${r.avanzamento}%</output></span><input type="range" id="avanzamento" min="0" max="100" step="5" value="${r.avanzamento}">${prima ? `<small>Nel rapportino del ${giornoIt(prima.data)} era al ${prima.avanzamento}%.</small>` : ''}</label>`
      : `<label class="campo"><span>Avanzamento del lavoro</span><select id="finito"><option value="1">Lavoro finito</option><option value="" ${r.finito ? '' : 'selected'}>Lavoro da completare</option></select></label>`}
    ${area('resta', `${nomeResta(r)} (facoltativo)`, 3, 'Un lavoro per riga')}
    ${area('note', 'Note per il cliente (facoltative)', 3)}
    <h2>Foto</h2><div class="griglia2"><button class="secondario" id="scatta">${icona('foto')} Scatta</button><button class="secondario" id="galleria">Dalla galleria</button></div>
    <div id="lavoro" aria-live="polite"></div><div class="foto" id="foto"></div>
    ${sito ? '' : `<details><summary>Cliente</summary>${testo('cliente.nome', 'Nome', r.cliente.nome)}${testo('luogo', 'Luogo', r.luogo)}${testo('cliente.telefono', 'Telefono', r.cliente.telefono, 'type="tel"')}${testo('cliente.email', 'Email', r.cliente.email, 'type="email"')}</details>`}
    <h2>Invia al cliente</h2>
    <button class="largo" id="pdf">Prepara il PDF</button><p class="aiuto">Sulla tua carta intestata, con le foto. Si allega a WhatsApp o all'email.</p>
    <button class="secondario largo" id="messaggio">Scrivi un messaggio</button><p class="aiuto">Solo testo: si apre già sul cliente, in WhatsApp o nella posta.</p>
    <div class="azioni"><button class="testo rosso" id="elimina">Elimina rapportino</button></div>
    <p class="aiuto">Le modifiche si salvano da sole sul telefono.</p>`;

  const salva = () => registra(r);
  const mostraInvii = () => {
    const l = Object.entries(r.invii);
    $('#invii', el).innerHTML = l.length ? `<em class="stato accettato">Inviato</em> ${l.map(([k, g]) => `${MODI[k]} il ${giornoIt(g)}`).join(', ')} <button class="testo" id="non-inviato">Non l'ho inviato</button>` : '<em class="stato bozza">Da inviare</em>';
    if (l.length) $('#non-inviato', el).onclick = async () => { r.invii = {}; if (await salva()) mostraInvii(); };
  };
  const spedito = async modo => { r.invii = { ...r.invii, [modo]: oggi() }; await salva(); mostraInvii(); };
  const mostraProposte = async () => {
    const gia = righeDi(r.lavori).map(x => x.toLowerCase()), l = (await proposte(r)).filter(x => !gia.includes(x.toLowerCase()));
    $('#proposte', el).innerHTML = l.map(x => `<button class="secondario" data-proposta="${esc(x)}">${icona('piu')} ${esc(x)}</button>`).join('');
    $$('[data-proposta]', el).forEach(b => { b.onclick = async () => { r.lavori = $('[data-r=lavori]', el).value = conRiga(r.lavori, b.dataset.proposta); await salva(); mostraProposte(); }; });
  };
  const mostraFoto = () => {
    $('#foto', el).innerHTML = r.foto.map((f, i) => `<div><img src="${esc(f.miniatura)}" alt="Foto ${i + 1}"><button class="testo rosso" data-via="${esc(f.id)}" aria-label="Togli la foto ${i + 1}">Togli</button></div>`).join('');
    $$('[data-via]', el).forEach(b => { b.onclick = async () => {
      if (!await chiedi('Togliere la foto?', 'La foto sparisce da questo rapportino.', 'Togli', true)) return;
      r.foto = r.foto.filter(f => f.id !== b.dataset.via);
      await salva(); mostraFoto();
    }; });
  };
  mostraInvii();
  mostraFoto();
  await mostraProposte();

  $$('[data-r]', el).forEach(i => i.addEventListener(i.type === 'date' ? 'change' : 'input', async () => {
    const k = i.dataset.r, v = i.value;
    if (k === 'data') { if (!v || v > oggi()) { i.value = r.data; return avviso('Scegli un giorno fino a oggi.', 'errore'); } r.data = v; }
    else if (k.startsWith('cliente.')) { if (k === 'cliente.nome' && !v.trim()) return; r.cliente[k.slice(8)] = v.trim(); $('#nome', el).textContent = r.cliente.nome; }
    else r[k] = v;
    await salva();
    if (k === 'data' || k === 'lavori') mostraProposte();
  }));
  if (aCantiere) $('#avanzamento', el).oninput = e => { r.avanzamento = +e.target.value; $('#percento', el).textContent = `${r.avanzamento}%`; salva(); };
  else $('#finito', el).onchange = e => { r.finito = !!e.target.value; salva(); };

  const aggiungi = async opzioni => {
    const scelti = await scegliFile('image/*', opzioni), file = Array.isArray(scelti) ? scelti : [scelti].filter(Boolean);
    for (const [i, f] of file.entries()) {
      $('#lavoro', el).innerHTML = `<p class="nota verde">Salvo la foto ${i + 1} di ${file.length}…</p>`;
      let pronta;
      try { pronta = await fotoRidotta(f, 1600, 0.85); } catch (e) { avviso(e.message, 'errore'); continue; }
      const primaDi = r.foto;
      r.foto = [...r.foto, { id: nuovoId(), ...pronta }];
      if (!await salva()) { r.foto = primaDi; break; }
    }
    $('#lavoro', el).innerHTML = '';
    mostraFoto();
  };
  $('#scatta', el).onclick = () => aggiungi({ fotocamera: true });
  $('#galleria', el).onclick = () => aggiungi({ multiplo: true });

  const pronto = () => {
    if (righeDi(r.lavori).length) return true;
    avviso('Scrivi prima il lavoro eseguito.', 'errore');
    $('[data-r=lavori]', el).focus();
    return false;
  };
  $('#pdf', el).onclick = async e => {
    if (!pronto()) return;
    const b = e.currentTarget;
    b.disabled = true; b.textContent = 'Preparo il PDF…';
    try { await anteprima({ blob: await creaRapportinoPdf(r), nome: nomePdf(r), oggetto: oggetto(r), messaggio: [saluto(r), firma()].filter(Boolean).join('\n\n'), telefono: r.cliente.telefono, email: r.cliente.email }, () => spedito('pdf')); } catch (x) { console.error(x); avviso('Non riesco a creare il PDF. Riprova, oppure togli qualche foto.', 'errore'); }
    b.disabled = false; b.textContent = 'Prepara il PDF';
  };
  $('#messaggio', el).onclick = () => { if (pronto()) schedaMessaggio(r, spedito); };
  $('#elimina', el).onclick = async () => {
    if (!await chiedi('Eliminare il rapportino?', `Il rapportino del ${giornoIt(r.data)} per ${r.cliente.nome} sparirà con le sue foto. Non si può annullare.`, 'Elimina', true)) return;
    try { await eliminaRapportino(r.id); } catch { return avviso('Non riesco a eliminare. Riprova.', 'errore'); }
    avviso('Rapportino eliminato');
    location.hash = 'rapportini';
  };
}

function schedaMessaggio(r, spedito) {
  const { telefono, email } = r.cliente, n = numeroWhatsApp(telefono), mancano = [!n && 'il cellulare', !email && "l'email"].filter(Boolean);
  const d = finestra(`<h2>Messaggio per ${esc(r.cliente.nome)}</h2>
    <label class="campo"><span>Puoi modificarlo</span><textarea id="testo" rows="14">${esc(messaggio(r))}</textarea></label>
    ${r.foto.length ? '<p class="aiuto">Le foto non partono con il messaggio: per mandarle usa "Prepara il PDF".</p>' : ''}
    ${mancano.length ? `<p class="nota gialla">Per questo cliente ${mancano.length > 1 ? 'mancano' : 'manca'} ${mancano.join(' e ')}. ${r.cantiere ? `<a href="#cantiere-${esc(r.cantiere)}">Apri il cantiere</a> e scrivi i contatti in "Cliente e note".` : 'Scrivi i contatti nel rapportino, in "Cliente".'}</p>` : ''}
    <div class="azioni">${n ? '<button data-modo="whatsapp">WhatsApp</button>' : ''}${email ? `<button ${n ? 'class="secondario" ' : ''}data-modo="email">Email</button>` : ''}</div>
    <div class="azioni"><button class="secondario" data-chiudi>Chiudi</button></div>`, 'grande');
  $$('[data-modo]', d).forEach(b => { b.onclick = async () => {
    const t = encodeURIComponent($('#testo', d).value), modo = b.dataset.modo;
    if (modo === 'whatsapp') window.open(`https://wa.me/${n}?text=${t}`, '_blank', 'noopener');
    else location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(oggetto(r))}&body=${t}`;
    d.close();
    await spedito(modo);
  }; });
}

// --- PDF sulla carta intestata ---
export const creaRapportinoPdf = r => creaDocumento(oggetto(r), async f => {
  const { M, L, normale, forte, primo, grigio, aCapo, scrivi, paragrafo, serve } = f, largo = L - 2 * M;
  const titolo = t => { serve(44); paragrafo(t, { font: forte, corpo: 12, colore: primo, dopo: 3 }); };
  const punti = testo => {
    for (const riga of righeDi(testo)) {
      aCapo(riga, normale, 10.5, largo - 14).forEach((t, i) => { serve(16); f.y -= 11; if (!i) scrivi('•', M + 2, f.y, { corpo: 10.5, colore: primo }); scrivi(t, M + 14, f.y, { corpo: 10.5 }); f.y -= 4; });
      f.y -= 2;
    }
    f.y -= 12;
  };
  f.y -= 14;
  scrivi(TITOLI[r.tipo], M, f.y, { font: forte, corpo: 17, colore: primo });
  scrivi(aParole(r.data), L - M, f.y, { destra: true });
  f.y -= 24;
  scrivi('Cliente', M, f.y, { corpo: 8.5, colore: grigio });
  f.y -= 4;
  paragrafo(r.cliente.nome, { font: forte, corpo: 11, dopo: 0 });
  if (r.luogo) paragrafo(r.luogo, { dopo: 0 });
  f.y -= 18;
  titolo('Lavoro eseguito');
  punti(r.lavori);
  if (r.tipo === 'cantiere') {
    titolo('Avanzamento dei lavori');
    f.y -= 14;
    const barra = largo - 50;
    f.pagina.drawRectangle({ x: M, y: f.y, width: barra, height: 11, borderColor: primo, borderWidth: 1 });
    if (r.avanzamento) f.pagina.drawRectangle({ x: M, y: f.y, width: barra * r.avanzamento / 100, height: 11, color: primo });
    scrivi(progresso(r), L - M, f.y + 1, { font: forte, corpo: 13, colore: primo, destra: true });
    f.y -= 20;
  } else { titolo('Avanzamento del lavoro'); paragrafo(progresso(r), { corpo: 10.5, dopo: 14 }); }
  if (righeDi(r.resta).length) { titolo(nomeResta(r)); punti(r.resta); }
  if (r.note.trim()) { titolo('Note'); paragrafo(r.note.trim(), { corpo: 10.5, dopo: 14 }); }
  if (!r.foto.length) return;
  // Due foto per riga, tutte nello stesso riquadro.
  const cella = (largo - 12) / 2, alta = cella * 3 / 4;
  serve(alta + 40);
  titolo('Foto');
  for (let i = 0; i < r.foto.length; i += 2) {
    serve(alta + 12);
    f.y -= alta;
    for (const [k, x] of r.foto.slice(i, i + 2).entries()) {
      const { img, l, a } = await f.immagine(x.blob, 1100), z = Math.min(cella / l, alta / a);
      f.pagina.drawImage(img, { x: M + k * (cella + 12) + (cella - l * z) / 2, y: f.y + (alta - a * z) / 2, width: l * z, height: a * z });
    }
    f.y -= 12;
  }
});
