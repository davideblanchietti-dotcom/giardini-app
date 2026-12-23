// Fatture: si fanno con Aruba. Qui si tiene la copia PDF per il cliente, si invia e si segue il pagamento.
// L'app non invia nulla da sola: prepara il messaggio e apre WhatsApp, SMS o posta.
import { S } from './stato.js';
import { cantieri, fatture, fattura, salvaFattura, eliminaFattura } from './db.js';
import { anteprima } from './preventivi.js';
import { oggi } from './quaderno.js';
import { piu, distanza, collegamento } from './periodici.js';
import { numeroWhatsApp } from './meteo.js';
import { $, $$, esc, avviso, chiedi, finestra, scegliFile, numero, perCampo, centesimi, euro, nuovoId, icona } from './util.js';

const giornoIt = g => g.split('-').reverse().join('/');

// Si conta dalla data della fattura. Se la scadenza arriva dopo il giorno del primo sollecito si conta da lì,
// così nessuno riceve un sollecito prima del dovuto.
const inizio = f => f.scadenza >= piu(f.data, S.solleciti.giorni1) ? f.scadenza : f.data;
// Tra un sollecito e l'altro passano sempre i giorni previsti, anche se il primo è partito tardi.
export function prossimoSollecito(f) {
  const { giorni1, giorni2, giorni3 } = S.solleciti, k = f.solleciti.length;
  const date = [piu(inizio(f), [giorni1, giorni2, giorni3][Math.min(k, 2)]), f.attendi];
  if (k) date.push(piu(f.solleciti.at(-1), k === 1 ? giorni2 - giorni1 : giorni3 - giorni2));
  return date.sort().at(-1);
}
// Il tono: deciso solo quando è passato il terzo termine, altrimenti amichevole.
export const tono = f => piu(inizio(f), S.solleciti.giorni3) <= oggi() ? 3 : f.solleciti.length ? 2 : 1;
const daSollecitare = f => !f.pagata && prossimoSollecito(f) <= oggi();
const stato = f => f.pagata ? ['accettato', 'Pagata'] : daSollecitare(f) ? ['rifiutato', 'Da sollecitare'] : f.inviata ? ['inviato', 'In attesa'] : ['bozza', 'Da inviare'];

// Nome e contatti si leggono dal cantiere, così restano aggiornati. Senza cantiere valgono quelli scritti nella fattura.
const conCliente = (f, sito) => sito ? { ...f, cliente: { nome: sito.cliente.nome, telefono: sito.cliente.telefono, email: sito.cliente.email } } : f;
export async function elencoFatture() {
  const siti = new Map((await cantieri()).map(c => [c.id, c]));
  return (await fatture()).map(f => conCliente(f, siti.get(f.cantiere))).sort((a, b) => b.data.localeCompare(a.data) || b.creato - a.creato);
}

export async function statoFatture() {
  const l = await elencoFatture(), quante = l.filter(daSollecitare).length, aperte = l.filter(f => !f.pagata);
  return { quante, totale: l.length, testo: quante ? `${quante} ${quante === 1 ? 'fattura' : 'fatture'} da sollecitare` : aperte.length ? `Da incassare: ${euro(somma(aperte))}` : l.length ? 'Tutte pagate' : 'Invia le fatture e segui i pagamenti' };
}
const somma = l => centesimi(l.reduce((t, f) => t + f.importo, 0));

export const rigaFattura = f => {
  const [classe, nome] = stato(f);
  return `<a class="passo" href="#fattura-${esc(f.id)}"><span><b>${esc(f.cliente.nome)}</b><small>N. ${esc(f.numero)} del ${giornoIt(f.data)}, ${euro(f.importo)}</small>
    ${f.pagata ? '' : `<small>${f.scadenza ? `Scadenza ${giornoIt(f.scadenza)}` : 'Senza scadenza'}</small>`}</span><em class="stato ${classe}">${nome}</em>${icona('avanti')}</a>`;
};

export async function vistaFatture(el) {
  const tutte = await elencoFatture(), aperte = tutte.filter(f => !f.pagata), pagate = tutte.filter(f => f.pagata);
  const tardi = aperte.filter(daSollecitare).sort((a, b) => prossimoSollecito(a).localeCompare(prossimoSollecito(b))), altre = aperte.filter(f => !daSollecitare(f));
  el.innerHTML = `<h1>Fatture</h1><p>Le fatture si fanno sempre con Aruba. Qui aggiungi il PDF, lo mandi al cliente e segui il pagamento.</p>
    <button class="largo" id="nuova">${icona('piu')} Aggiungi una fattura</button>
    ${aperte.length ? `<p class="risultato">Da incassare: ${euro(somma(aperte))}</p>` : ''}
    ${tardi.length ? `<h2>Da sollecitare</h2>${tardi.map(rigaFattura).join('')}` : ''}
    ${altre.length ? `<h2>Da incassare</h2>${altre.map(rigaFattura).join('')}` : ''}
    ${pagate.length ? `<details ${aperte.length ? '' : 'open'}><summary>Pagate (${pagate.length})</summary>${pagate.map(rigaFattura).join('')}</details>` : ''}
    ${tutte.length ? '' : '<p class="vuoto">Non hai ancora aggiunto fatture.</p>'}
    <a class="scelta" href="#solleciti"><b>Solleciti</b><span>Dopo ${S.solleciti.giorni1}, ${S.solleciti.giorni2} e ${S.solleciti.giorni3} giorni: cambia giorni e testi</span>${icona('avanti')}</a>
    <p class="aiuto">Nessun sollecito parte da solo: scegli tu se, quando e con quale testo. L'app ti mostra chi sollecitare quando la apri. A app chiusa non arrivano avvisi: se ti serve, da ogni fattura puoi mettere un promemoria nel calendario.</p>`;
  $('#nuova', el).onclick = () => schedaFattura(null);
}

// --- Messaggi ---
// In fondo a ogni messaggio: IBAN e firma, se ci sono nei dati dell'azienda.
const coda = () => { const a = S.azienda, firma = [a.ragione, a.telefono].filter(Boolean).join('\n'); return [a.iban && `IBAN per il bonifico: ${a.iban}`, firma].filter(Boolean).map(x => `\n\n${x}`).join(''); };
const messaggioInvio = f => `Buongiorno ${f.cliente.nome}, le invio la copia della fattura n. ${f.numero} del ${giornoIt(f.data)}, di ${euro(f.importo)}${f.scadenza ? `, con scadenza ${giornoIt(f.scadenza)}` : ''}.${coda()}`;
export function messaggioSollecito(f, n = tono(f)) {
  const dati = { nome: f.cliente.nome, numero: f.numero, data: giornoIt(f.data), importo: euro(f.importo) }, testo = S.solleciti['testo' + n];
  // Senza [numero] il cliente non saprebbe quale fattura pagare: si aggiunge in fondo.
  return (testo.includes('[numero]') ? testo : `${testo}\nFattura n. [numero] del [data], [importo].`.trim()).replace(/\[(nome|numero|data|importo)\]/g, (_, k) => dati[k]) + coda();
}

const nomePdf = f => `Fattura ${f.numero} ${f.cliente.nome}`.replace(/[^\p{L}\p{N} ]/gu, '-').replace(/\s+/g, ' ').trim() + '.pdf';
const registra = async f => {
  try { await salvaFattura({ ...f, aggiornato: Date.now() }); return true; } catch { avviso('Non riesco a salvare. Controlla lo spazio libero.', 'errore'); return false; }
};

// --- Una fattura ---
export async function vistaFattura(el, id) {
  const salvata = id && await fattura(id);
  if (!salvata) { el.innerHTML = '<h1>Fattura non trovata</h1><p><a href="#fatture">Torna alle fatture</a></p>'; return; }
  const sito = (await cantieri()).find(c => c.id === salvata.cantiere), f = conCliente(salvata, sito);
  const [classe, nome] = stato(f), sollecita = daSollecitare(f), prossimo = prossimoSollecito(f), r = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
  const invia = `<button class="${f.inviata || sollecita ? 'secondario ' : ''}largo" id="invia">${f.inviata ? 'Invia di nuovo la fattura' : 'Invia la fattura'}</button>`;
  el.innerHTML = `<h1>Fattura ${esc(f.numero)}</h1><p>${esc(f.cliente.nome)}${sito ? `<br><a href="#cantiere-${esc(sito.id)}">Apri il cantiere</a>` : ''}</p>
    <p><em class="stato ${classe}">${nome}</em></p>
    <dl>${r('Importo', euro(f.importo))}${r('Data', giornoIt(f.data))}${r('Scadenza', f.scadenza ? giornoIt(f.scadenza) : 'Non indicata')}${r('Inviata', f.inviata ? `Il ${giornoIt(f.inviata)}` : 'Non ancora')}
      ${f.solleciti.length ? r('Solleciti', f.solleciti.map(giornoIt).join('<br>')) : ''}${f.pagata ? r('Pagata', `Il ${giornoIt(f.pagata)}`) : r('Prossimo sollecito', sollecita ? 'Adesso' : `Dal ${giornoIt(prossimo)}`)}${f.note ? r('Note', esc(f.note)) : ''}</dl>
    ${f.pagata ? '' : `${sollecita ? '<button class="largo" id="sollecito">Prepara il sollecito</button>' : ''}
      <button class="${sollecita || !f.inviata ? 'secondario ' : ''}largo" id="pagata">Segna come pagata</button>`}
    ${f.pdf ? invia : `<p class="nota gialla">Manca il PDF. Scaricalo da Aruba sul telefono e aggiungilo.</p><button class="secondario largo" id="aggiungi">Aggiungi il PDF</button>`}
    ${f.pagata ? '<button class="secondario largo" id="non-pagata">Non è pagata</button>' : `
      ${f.inviata ? '' : '<button class="secondario largo" id="gia-inviata">L\'ho già inviata</button>'}
      ${sollecita ? '<button class="secondario largo" id="attendi">Aspetta altri 7 giorni</button>' : `<button class="secondario largo" id="sollecito">Sollecita prima</button>
      <a class="bottone largo" href="${esc(collegamento(`Controlla la fattura ${f.numero}, ${f.cliente.nome}`, prossimo, "Se non è pagata, apri l'app Giardini e manda il sollecito."))}" target="_blank" rel="noopener">Ricordamelo nel calendario</a>`}
      ${f.solleciti.at(-1) === oggi() ? '<button class="testo largo" id="annulla">Non ho inviato il sollecito di oggi</button>' : ''}`}
    <div class="azioni"><button class="secondario" id="modifica">Modifica</button><button class="testo rosso" id="elimina">Elimina</button></div>
    <p class="aiuto">La fattura ufficiale la trasmette Aruba: da qui mandi al cliente solo la copia in PDF.</p>`;
  const rivedi = () => { if (el.isConnected) vistaFattura(el, id); };
  // Si scrive sempre sull'ultima versione salvata.
  const cambia = async modifica => { if (await registra({ ...await fattura(id), ...modifica })) rivedi(); };
  const lega = (sel, fai) => { const b = $(sel, el); if (b) b.onclick = fai; };
  const spedita = () => cambia({ inviata: oggi() });

  lega('#invia', async e => {
    const b = e.currentTarget;
    b.disabled = true;
    try { await anteprima({ blob: f.pdf, nome: nomePdf(f), oggetto: `Fattura n. ${f.numero}`, messaggio: messaggioInvio(f), telefono: f.cliente.telefono, email: f.cliente.email }, spedita); } catch (x) { console.error(x); avviso('Non riesco ad aprire il PDF. Prova ad aggiungerlo di nuovo da "Modifica".', 'errore'); }
    b.disabled = false;
  });
  lega('#aggiungi', async () => { const pdf = await scegliPdf(); if (pdf) cambia({ pdf }); });
  lega('#gia-inviata', spedita);
  lega('#pagata', () => segnaPagata(f, cambia));
  lega('#non-pagata', () => cambia({ pagata: '' }));
  lega('#attendi', () => cambia({ attendi: piu(oggi(), 7) }));
  lega('#annulla', () => cambia({ solleciti: f.solleciti.slice(0, -1) }));
  lega('#sollecito', () => schedaSollecito(f, () => cambia({ solleciti: [...new Set([...f.solleciti, oggi()])], attendi: '' })));
  lega('#modifica', () => schedaFattura(f, {}, rivedi));
  lega('#elimina', async () => {
    if (!await chiedi('Eliminare la fattura?', 'Sparisce solo dall\'app, con il suo PDF e le date dei solleciti. In Aruba resta tutto.', 'Elimina', true)) return;
    try { await eliminaFattura(id); } catch { return avviso('Non riesco a eliminare. Riprova.', 'errore'); }
    avviso('Fattura eliminata');
    location.hash = 'fatture';
  });
}

function segnaPagata(f, cambia) {
  const d = finestra(`<form novalidate><h2>Quando ha pagato?</h2><label class="campo"><span>Data del pagamento</span><input type="date" name="data" value="${oggi()}"></label><p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Pagata</button></div></form>`);
  $('form', d).onsubmit = async e => {
    e.preventDefault();
    const g = e.target.data.value;
    if (!g) { $('.errore', d).textContent = 'Scegli la data.'; return; }
    d.close();
    await cambia({ pagata: g });
    avviso(`Fattura ${f.numero} pagata`);
  };
}

function schedaSollecito(f, fatto) {
  const { telefono, email } = f.cliente, n = numeroWhatsApp(telefono), passati = Math.max(0, distanza(f.data, oggi()));
  const d = finestra(`<h2>${f.solleciti.length ? `Sollecito numero ${f.solleciti.length + 1}` : 'Sollecito'} per ${esc(f.cliente.nome)}</h2>
    <p>${passati === 1 ? 'È passato 1 giorno' : `Sono passati ${passati} giorni`} dalla data della fattura.</p>
    <p class="nota gialla">Prima controlla sul conto che il pagamento non sia già arrivato.</p>
    <label class="campo"><span>Quale testo usare</span><select id="tono">${['Molto amichevole', 'Amichevole', 'Più deciso'].map((t, i) => `<option value="${i + 1}" ${i + 1 === tono(f) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="campo"><span>Puoi modificarlo</span><textarea id="testo" rows="14">${esc(messaggioSollecito(f))}</textarea></label>
    ${n || email ? '' : `<p class="nota gialla">Mancano telefono ed email. ${f.cantiere ? `<a href="#cantiere-${esc(f.cantiere)}">Aggiungili nel cantiere</a>` : 'Aggiungili con "Modifica".'}</p>`}
    <div class="azioni">${n ? '<button data-modo="whatsapp">WhatsApp</button><button class="secondario" data-modo="sms">SMS</button>' : ''}${email ? '<button class="secondario" data-modo="email">Email</button>' : ''}</div>
    ${f.pdf ? '<button class="secondario largo" data-modo="pdf">Invia allegando la fattura</button><p class="aiuto">Con l\'allegato scegli tu l\'app e il contatto. Con gli altri pulsanti la chat del cliente si apre da sola.</p>' : ''}
    <div class="azioni"><button class="secondario" data-chiudi>Chiudi</button></div>`, 'grande');
  $('#tono', d).onchange = e => { $('#testo', d).value = messaggioSollecito(f, +e.target.value); };
  $$('[data-modo]', d).forEach(b => { b.onclick = async () => {
    const testo = $('#testo', d).value, t = encodeURIComponent(testo), modo = b.dataset.modo;
    if (modo === 'pdf') {
      const file = new File([f.pdf], nomePdf(f), { type: 'application/pdf' });
      if (!navigator.canShare?.({ files: [file] })) return avviso('Questo telefono non permette di allegare il PDF da qui. Usa gli altri pulsanti.', 'errore');
      try { await navigator.share({ files: [file], title: nomePdf(f), text: testo }); } catch (e) { if (e.name !== 'AbortError') avviso('Invio non riuscito. Riprova.', 'errore'); return; }
    } else if (modo === 'whatsapp') window.open(`https://wa.me/${n}?text=${t}`, '_blank', 'noopener');
    else location.href = modo === 'sms' ? `sms:+${n}?body=${t}` : `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(`Fattura n. ${f.numero}`)}&body=${t}`;
    d.close();
    await fatto();
  }; });
}

async function scegliPdf() {
  const file = await scegliFile('application/pdf,.pdf');
  if (!file) return null;
  try {
    // Letto subito e per intero: il file originale può essere spostato o cancellato dai Download.
    const dati = await file.arrayBuffer();
    if (new TextDecoder('latin1').decode(dati.slice(0, 1024)).includes('%PDF-')) return new Blob([dati], { type: 'application/pdf' });
    avviso('Questo file non è un PDF. In Aruba scarica la fattura in formato PDF, non XML.', 'errore');
  } catch { avviso('Non riesco a leggere il file. Riprova.', 'errore'); }
  return null;
}

// f: fattura da modificare, oppure null. partenza: dati già noti di una nuova.
export async function schedaFattura(f, partenza = {}, dopo) {
  const siti = (await cantieri()).sort((a, b) => b.aggiornato - a.aggiornato);
  const v = f || { cantiere: '', cliente: { nome: '', telefono: '', email: '' }, numero: '', data: oggi(), scadenza: '', importo: null, pdf: null, inviata: '', pagata: '', solleciti: [], attendi: '', note: '', ...partenza };
  let pdf = v.pdf;
  const testo = (k, n, x, attr = '', aiuto = '') => `<label class="campo"><span>${n}</span><input name="${k}" value="${esc(x)}" autocomplete="off" ${attr}>${aiuto ? `<small>${aiuto}</small>` : ''}</label>`;
  const d = finestra(`<form novalidate><h2>${f ? `Fattura ${esc(f.numero)}` : 'Nuova fattura'}</h2>
    <button type="button" class="secondario largo" id="scegli"></button><p class="aiuto">Scarica prima il PDF da Aruba sul telefono: di solito lo trovi nei Download.</p>
    ${siti.length ? `<label class="campo"><span>Cliente</span><select name="cantiere"><option value="">Altro cliente</option>${siti.map(c => `<option value="${esc(c.id)}" ${c.id === v.cantiere ? 'selected' : ''}>${esc([c.cliente.nome, c.indirizzo].filter(Boolean).join(', '))}</option>`).join('')}</select></label>` : ''}
    <div id="altro">${testo('nome', 'Nome del cliente', v.cliente.nome)}${testo('telefono', 'Telefono', v.cliente.telefono, 'type="tel"')}${testo('email', 'Email', v.cliente.email, 'type="email"')}</div>
    <div class="griglia2">${testo('numero', 'Numero', v.numero)}${testo('data', 'Data', v.data, 'type="date"')}</div>
    ${testo('importo', 'Importo da pagare (€)', perCampo(v.importo), 'inputmode="decimal"', 'Quanto deve versare il cliente, IVA compresa')}
    ${testo('scadenza', 'Scadenza (facoltativa)', v.scadenza, 'type="date"')}<p class="aiuto" id="conto"></p>
    <label class="campo"><span>Note, solo per te</span><textarea name="note" rows="2">${esc(v.note)}</textarea></label>
    <p class="errore" role="alert"></p>
    <div class="azioni"><button type="button" class="secondario" data-chiudi>Annulla</button><button type="submit">Salva</button></div></form>`, 'grande');
  const m = $('form', d);
  const mostra = () => {
    $('#scegli', d).textContent = pdf ? 'PDF aggiunto: tocca per cambiarlo' : 'Scegli il PDF della fattura';
    $('#altro', d).hidden = !!m.cantiere?.value;
    const x = { ...v, data: m.data.value, scadenza: m.scadenza.value };
    $('#conto', d).textContent = x.data && !x.pagata ? `Se non è pagata, te la segnalo dal ${giornoIt(prossimoSollecito(x))}. ${inizio(x) === x.data ? 'I giorni si contano dalla data della fattura.' : 'I giorni si contano dalla scadenza, che arriva dopo.'}` : '';
  };
  mostra();
  $('#scegli', d).onclick = async () => { pdf = await scegliPdf() || pdf; mostra(); };
  if (m.cantiere) m.cantiere.onchange = mostra;
  m.data.onchange = m.scadenza.onchange = mostra;
  m.onsubmit = async e => {
    e.preventDefault();
    const sito = siti.find(c => c.id === m.cantiere?.value), importo = numero(m.importo.value), num = m.numero.value.trim(), data = m.data.value, scadenza = m.scadenza.value;
    const cliente = sito ? { nome: sito.cliente.nome, telefono: sito.cliente.telefono, email: sito.cliente.email } : { nome: m.nome.value.trim(), telefono: m.telefono.value.trim(), email: m.email.value.trim() };
    const [campo, errore] = !cliente.nome ? ['nome', 'Scrivi il nome del cliente.'] : !num ? ['numero', 'Scrivi il numero della fattura.'] : !data ? ['data', 'Scegli la data della fattura.']
      : !(importo > 0) ? ['importo', 'Scrivi l\'importo, per esempio 1.250,00.'] : scadenza && scadenza < data ? ['scadenza', 'La scadenza viene prima della data della fattura.'] : [];
    $('.errore', d).textContent = errore || '';
    if (errore) return m[campo].focus();
    const tutte = await fatture();
    if (tutte.some(x => x.id !== v.id && x.numero.toLowerCase() === num.toLowerCase() && x.data.slice(0, 4) === data.slice(0, 4))
      && !await chiedi('Numero già usato', `Nel ${data.slice(0, 4)} c'è già una fattura ${num}.`, 'Salva lo stesso')) return;
    const n = { ...v, id: v.id || nuovoId(), cantiere: sito?.id || '', cliente, numero: num, data, scadenza, importo: centesimi(importo), pdf, note: m.note.value.trim(), creato: v.creato || Date.now() };
    if (!await registra(n)) return;
    d.close();
    avviso('Fattura salvata');
    if (dopo) dopo(); else location.hash = 'fattura-' + n.id;
  };
}
