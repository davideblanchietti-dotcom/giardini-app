import { S, salva, PREDEFINITI } from './stato.js';
import { pivaValida, cfValido, ibanValido } from './dati.js';
import { foglio, contenutoDiProva, pieAutomatico, pdfInImmagine } from './carta.js';
import { $, $$, esc, numero, perCampo, avviso, scegliFile, immagineRidotta, icona, dataIt } from './util.js';

export const MODELLI = { bozza: 'gemini-3.1-flash-lite-image', finale: 'gemini-3-pro-image' };

export const campo = (sez, k, etichetta, attr = '', aiuto = '') => `<label class="campo"><span>${etichetta}</span>
  <input id="${sez}-${k}" data-k="${k}" value="${esc(typeof S[sez][k] === 'number' ? perCampo(S[sez][k]) : S[sez][k])}" autocomplete="off" ${attr}>
  ${aiuto ? `<small>${aiuto}</small>` : ''}<small class="errore" data-err="${k}"></small></label>`;
const area = (sez, k, etichetta, righe = 3) => `<label class="campo"><span>${etichetta}</span><textarea id="${sez}-${k}" data-k="${k}" rows="${righe}">${esc(S[sez][k])}</textarea></label>`;
export const salvataggio = '<p class="aiuto">Le modifiche si salvano da sole sul telefono.</p>';

// Salva ogni campo mentre si scrive. I numeri non validi non vengono salvati e l'errore resta visibile.
export function lega(el, sez, controlli = {}, dopo) {
  const controlla = i => {
    const k = i.dataset.k, e = $(`[data-err="${k}"]`, el);
    if (e) e.textContent = controlli[k]?.(i.value.trim()) || '';
  };
  $$('[data-k]', el).forEach(i => {
    i.addEventListener('input', () => {
      const k = i.dataset.k;
      if (typeof PREDEFINITI[sez][k] === 'number') {
        const n = numero(i.value);
        if (n === null || Number.isNaN(n) || controlli[k]?.(i.value.trim())) return controlla(i);
        S[sez][k] = n;
        controlla(i);
      } else S[sez][k] = i.value.trim();
      salva(sez);
      dopo?.();
    });
    i.addEventListener('change', () => controlla(i));
    if (i.value) controlla(i);
  });
}
export const tra = (min, max) => v => { const n = numero(v); return n === null || !(n >= min && n <= max) ? `Scrivi un numero tra ${min} e ${max}. Finché non è corretto resta il valore di prima.` : ''; };

export function vistaImpostazioni(el) {
  const righe = [['dati', 'Dati azienda', 'Ragione sociale, P.IVA, contatti, IBAN, logo'], ['carta', 'Carta intestata', 'Colori, piè di pagina o il tuo modello'],
    ['condizioni', 'Prezzi e condizioni', 'Ricarico, IVA, sconto, pagamento, validità'], ['gemini', 'Render con Gemini', 'Chiave API e prova connessione'], ['backup', 'Backup e ripristino', 'Salva i dati in un file'], ['guida', 'Guida', 'Il manuale breve e il giro dell\'app']];
  el.innerHTML = `<h1>Azienda</h1>${righe.map(([r, t, s]) => `<a class="scelta" href="#${r}"><b>${t}</b><span>${s}</span>${icona('avanti')}</a>`).join('')}`;
}

export function vistaDati(el) {
  el.innerHTML = `<h1>Dati azienda</h1><p>Compaiono sui preventivi.</p>
    ${campo('azienda', 'ragione', 'Ragione sociale')}
    ${campo('azienda', 'piva', 'Partita IVA', 'inputmode="numeric" maxlength="13"')}
    ${campo('azienda', 'cf', 'Codice fiscale', 'autocapitalize="characters" maxlength="16"')}
    ${campo('azienda', 'indirizzo', 'Indirizzo e numero civico')}
    <div class="griglia3">${campo('azienda', 'cap', 'CAP', 'inputmode="numeric" maxlength="5"')}${campo('azienda', 'comune', 'Comune')}${campo('azienda', 'provincia', 'Prov.', 'maxlength="2" autocapitalize="characters"')}</div>
    ${campo('azienda', 'telefono', 'Telefono', 'type="tel"')}
    ${campo('azienda', 'email', 'Email', 'type="email"')}
    ${campo('azienda', 'pec', 'PEC', 'type="email"')}
    ${campo('azienda', 'iban', 'IBAN', 'autocapitalize="characters"')}
    <h2>Logo</h2><div id="logo"></div>${salvataggio}`;
  const mail = v => v && !/^\S+@\S+\.\S+$/.test(v) ? 'Controlla: sembra incompleto.' : '';
  lega(el, 'azienda', {
    piva: v => v && !pivaValida(v) ? 'Controlla le 11 cifre: il numero non risulta valido.' : '',
    cf: v => v && !cfValido(v) ? 'Controlla: il codice non risulta valido.' : '',
    iban: v => v && !ibanValido(v) ? 'Controlla: l\'IBAN non risulta valido.' : '',
    cap: v => v && !/^\d{5}$/.test(v) ? 'Servono 5 cifre.' : '', email: mail, pec: mail,
  });
  caricatore($('#logo', el), 'logo', 'Carica il logo', 900);
}

function caricatore(el, chiave, etichetta, lato, dopo, pdf = false) {
  const img = S.immagini[chiave];
  el.innerHTML = `${img ? `<img class="anteprima-img" src="${esc(img)}" alt="Immagine caricata">` : ''}
    <div class="azioni"><button type="button" class="secondario" data-carica>${img ? 'Cambia' : etichetta}</button>${img ? '<button type="button" class="testo rosso" data-togli>Togli</button>' : ''}</div>`;
  const fine = async v => {
    S.immagini[chiave] = v;
    await salva('immagini');
    caricatore(el, chiave, etichetta, lato, dopo, pdf);
    dopo?.();
  };
  $('[data-carica]', el).onclick = async () => {
    const file = await scegliFile(pdf ? 'image/*,application/pdf' : 'image/*');
    if (!file) return;
    const b = $('[data-carica]', el);
    b.disabled = true; b.textContent = 'Carico…';
    try {
      await fine(file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? await pdfInImmagine(file) : await immagineRidotta(file, lato, pdf ? 'image/jpeg' : 'image/png'));
    } catch (e) { avviso(e.message, 'errore'); b.disabled = false; b.textContent = img ? 'Cambia' : etichetta; }
  };
  if (img) $('[data-togli]', el).onclick = () => fine('');
}

export function vistaCarta(el) {
  const c = S.carta, modello = c.modo === 'modello';
  el.innerHTML = `<h1>Carta intestata</h1>
    <div class="scambio"><button data-modo="componi" aria-pressed="${!modello}">Creala qui</button><button data-modo="modello" aria-pressed="${modello}">Usa il mio modello</button></div>
    ${modello ? `<p>Carica il foglio già pronto, in PDF o immagine. Farà da sfondo ai preventivi (del PDF uso la prima pagina).</p><div id="sfondo"></div>
      <div class="griglia2">${campo('carta', 'margineAlto', 'Spazio in alto (mm)', 'inputmode="numeric"')}${campo('carta', 'margineBasso', 'Spazio in basso (mm)', 'inputmode="numeric"')}</div>`
    : `<h2>Banda in alto</h2>${campo('carta', 'insegna', 'Riga grande', 'placeholder="Insegna o motto"')}${campo('carta', 'sotto', 'Riga sotto', `placeholder="${esc(S.azienda.ragione || 'Nome della tua azienda')}"`)}
      <p class="aiuto">Con la riga grande compilata, i preventivi hanno una banda colorata con il logo a sinistra. Se la riga sotto è vuota uso la ragione sociale.</p>
      <h2>Logo</h2><div id="logo"></div>
      <label class="campo" id="dove-logo"><span>Posizione del logo</span><select id="posizione">${['sinistra', 'centro', 'destra'].map(p => `<option ${p === c.posizione ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      <h2>Intestazione pronta</h2><p>Se hai già una fascia con logo e dati, caricala: prende il posto della banda. Per tornare alla banda, toccale "Togli".</p><div id="intestazione"></div>
      ${area('carta', 'pie', 'Piè di pagina')}<button type="button" class="secondario" id="auto">Compila con i dati azienda</button>`}
    <h2>Colori</h2><div class="griglia2">
      <label class="campo"><span>Principale</span><input type="color" id="colore" value="${esc(c.colore)}"></label>
      <label class="campo"><span>Secondario</span><input type="color" id="accento" value="${esc(c.accento)}"></label></div>
    <h2>Come verrà</h2><div id="foglio"></div>${salvataggio}`;
  const mostra = () => { if (!modello) $('#dove-logo', el).hidden = !!c.insegna; $('#foglio', el).innerHTML = foglio(contenutoDiProva()); };
  mostra();
  lega(el, 'carta', { margineAlto: tra(0, 150), margineBasso: tra(0, 100) }, mostra);
  $$('[data-modo]', el).forEach(b => b.onclick = () => { c.modo = b.dataset.modo; salva('carta'); vistaCarta(el); });
  for (const k of ['colore', 'accento']) $('#' + k, el).oninput = e => { c[k] = e.target.value; salva('carta'); mostra(); };
  if (modello) caricatore($('#sfondo', el), 'sfondo', 'Carica PDF o immagine', 1754, mostra, true);
  else {
    caricatore($('#logo', el), 'logo', 'Carica il logo', 900, mostra);
    caricatore($('#intestazione', el), 'intestazione', 'Carica la fascia', 1654, mostra);
    $('#posizione', el).onchange = e => { c.posizione = e.target.value; salva('carta'); mostra(); };
    $('#auto', el).onclick = () => { c.pie = $('#carta-pie', el).value = pieAutomatico(); salva('carta'); mostra(); avviso(c.pie ? 'Piè di pagina compilato' : 'Prima inserisci i dati azienda'); };
  }
}

const ORE = [['oreTappeto', 'Tappeto erboso'], ['oreAiuola', 'Aiuola'], ['orePavimentazione', 'Pavimentazione'], ['oreSiepe', 'Siepe'], ['oreIrrigazione', 'Irrigazione'], ['oreLuci', 'Luci']];
export function vistaCondizioni(el) {
  S.app.condizioniViste = true;
  salva('app');
  el.innerHTML = `<h1>Prezzi e condizioni</h1><p>Valgono per tutti i nuovi preventivi. Il cliente vede i prezzi già ricaricati, il ricarico lo vedi solo tu.</p>
    <div class="griglia2">${campo('condizioni', 'ricarico', 'Ricarico generale %', 'inputmode="decimal"')}${campo('condizioni', 'ricaricoPiante', 'Ricarico piante %', 'inputmode="decimal"')}</div>
    <label class="campo"><span>IVA predefinita</span><select id="iva"><option value="22" ${S.condizioni.iva === 22 ? 'selected' : ''}>22%</option><option value="10" ${S.condizioni.iva === 10 ? 'selected' : ''}>10%</option></select>
      <small>Puoi cambiarla su ogni voce. Chiedi al commercialista quando si applica il 10%.</small></label>
    <div class="griglia2">${campo('condizioni', 'sconto', 'Sconto abituale %', 'inputmode="decimal"')}${campo('condizioni', 'validita', "Validità dell'offerta (giorni)", 'inputmode="numeric"')}</div>
    <details><summary>Ore di lavoro per i preventivi</summary><p>L'app stima la manodopera moltiplicando queste ore per i m² della zona, o per i metri se è una linea. I valori iniziali sono indicativi: correggili con la tua esperienza. Con 0 la manodopera non viene aggiunta.</p>
      <div class="griglia2">${ORE.map(([k, n]) => campo('condizioni', k, n, 'inputmode="decimal"')).join('')}</div></details>
    ${area('condizioni', 'pagamento', 'Condizioni di pagamento')}
    ${area('condizioni', 'nota', 'Nota fissa sui render')}${salvataggio}`;
  lega(el, 'condizioni', { ricarico: tra(0, 500), ricaricoPiante: tra(0, 500), sconto: tra(0, 100), validita: tra(1, 365), ...Object.fromEntries(ORE.map(([k]) => [k, tra(0, 100)])) });
  $('#iva', el).onchange = e => { S.condizioni.iva = +e.target.value; salva('condizioni'); };
}

export function vistaSolleciti(el) {
  const SOLLECITI = [['1', 'Molto amichevole'], ['2', 'Amichevole'], ['3', 'Più deciso']];
  el.innerHTML = `<h1>Solleciti</h1><h2>Dopo quanti giorni</h2>
    <p>Si contano dalla data della fattura. Se la scadenza arriva dopo il giorno del primo sollecito, si contano dalla scadenza: così nessuno riceve un sollecito prima del dovuto.</p>
    ${SOLLECITI.map(([n, nome]) => campo('solleciti', 'giorni' + n, nome, 'inputmode="numeric"')).join('')}
    <h2>Che cosa scrivere</h2><p>L'app compila da sola <b>[nome]</b>, <b>[numero]</b>, <b>[data]</b> e <b>[importo]</b>, e in fondo aggiunge IBAN e firma. Prima di ogni invio scegli tu quale testo usare e puoi correggerlo.</p>
    ${SOLLECITI.map(([n, nome]) => area('solleciti', 'testo' + n, nome, 9)).join('')}${salvataggio}`;
  // Ogni sollecito viene dopo quello prima.
  const dopo = (prima, poi) => v => {
    const g = numero(v), min = prima ? S.solleciti[prima] + 1 : 1, max = poi ? S.solleciti[poi] - 1 : 180;
    return Number.isInteger(g) && g >= min && g <= max ? '' : `Scrivi un numero intero tra ${min} e ${max}. Finché non è corretto resta il valore di prima.`;
  };
  lega(el, 'solleciti', { giorni1: dopo('', 'giorni2'), giorni2: dopo('giorni1', 'giorni3'), giorni3: dopo('giorni2', '') });
}

const TESTI_METEO = [['neve', 'Neve'], ['vento', 'Vento forte'], ['caldo', 'Caldo intenso'], ['pioggia', 'Pioggia abbondante'], ['gelo', 'Gelo'],
  ['temporali', 'Allerta ufficiale per temporali'], ['idraulico', 'Allerta ufficiale per piene dei fiumi'], ['idrogeologico', 'Allerta ufficiale per frane e allagamenti']];
export function vistaSoglie(el) {
  el.innerHTML = `<h1>Soglie e testi</h1><h2>Quando avvisare</h2><p>Un cliente compare tra quelli da avvisare quando la previsione per il suo comune raggiunge uno di questi valori.</p>
    ${campo('meteo', 'gelo', 'Gelo: minima di °C o meno', 'autocapitalize="off"', 'Per esempio -5')}${campo('meteo', 'caldo', 'Caldo: massima di °C o più', 'inputmode="decimal"')}
    ${campo('meteo', 'pioggia', 'Pioggia: millimetri in un giorno', 'inputmode="decimal"')}${campo('meteo', 'neve', 'Neve: centimetri in un giorno', 'inputmode="decimal"')}
    ${campo('meteo', 'vento', 'Vento medio: km/h', 'inputmode="decimal"', 'Le raffiche possono essere più forti')}
    <p class="aiuto">Le allerte ufficiali della Protezione Civile compaiono sempre, qualunque valore scegli.</p>
    <h2>Che cosa scrivere</h2><p>Il consiglio che il cliente legge nel messaggio, dopo l'allerta o la previsione. Se lasci vuoto un testo, il messaggio parte senza consiglio.</p>
    ${TESTI_METEO.map(([k, n]) => area('meteo', 'testo_' + k, n)).join('')}${salvataggio}`;
  lega(el, 'meteo', { gelo: tra(-30, 10), caldo: tra(20, 50), pioggia: tra(1, 500), neve: tra(1, 200), vento: tra(10, 150) });
}

export function vistaGemini(el) {
  const mesi = Object.entries(S.spese.mesi).sort().reverse();
  const g = S.gemini;
  el.innerHTML = `<h1>Render con Gemini</h1>
    <p>Per creare i render serve una tua chiave di Google. Si può aggiungere anche più avanti.</p>
    <ol class="passi"><li>Apri <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> e accedi con il tuo account Google.</li>
      <li>Crea una chiave API e copiala.</li><li>Attiva la fatturazione: Google non offre render gratuiti con questi modelli.</li><li>Incolla la chiave qui sotto e premi il pulsante.</li></ol>
    <label class="campo"><span>Chiave API</span><input id="chiave" type="password" value="${esc(g.chiave)}" autocomplete="off" autocapitalize="off" spellcheck="false" ${window.ANTEPRIMA ? 'disabled' : ''}></label>
    <label class="spunta"><input type="checkbox" id="vedi"> Mostra la chiave</label>
    <button class="largo" id="prova" ${window.ANTEPRIMA ? 'disabled' : ''}>Prova connessione</button>
    <div id="esito" aria-live="polite">${window.ANTEPRIMA ? '<p class="nota gialla">In questa anteprima la chiave non si può inserire. Funzionerà nell\'app installata.</p>' : g.provata ? `<p class="nota verde">Ultima prova riuscita: ${dataIt(g.provata)}</p>` : ''}</div>
    ${mesi.length ? `<h2>Spesa per i render</h2><dl>${mesi.map(([m, v]) => `<div><dt>${new Date(m + '-15').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</dt><dd>${v.n} render, circa ${new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' }).format(v.usd)}</dd></div>`).join('')}</dl><p class="aiuto">Calcolata con i prezzi di Google di dicembre 2026, senza tasse. Il conto esatto è in Google AI Studio.</p>` : ''}
    <p class="aiuto">La chiave resta solo su questo telefono. Viene inviata soltanto a Google e non entra nel file di backup.</p>`;
  $('#vedi', el).onchange = e => { $('#chiave', el).type = e.target.checked ? 'text' : 'password'; };
  $('#chiave', el).oninput = e => { g.chiave = e.target.value.replace(/\s/g, ''); g.provata = 0; salva('gemini'); $('#esito', el).innerHTML = ''; };
  $('#prova', el).onclick = async () => {
    const b = $('#prova', el);
    b.disabled = true; b.textContent = 'Provo…';
    const r = await provaGemini(g.chiave);
    if (r.ok) { g.provata = Date.now(); salva('gemini'); }
    $('#esito', el).innerHTML = `<p class="nota ${r.ok ? 'verde' : 'rossa'}">${esc(r.testo)}</p>`;
    b.disabled = false; b.textContent = 'Prova connessione';
  };
}

// Legge solo l'elenco dei modelli, quindi non genera immagini e non ha costi.
export async function provaGemini(chiave) {
  if (!chiave) return { ok: false, testo: 'Incolla prima la chiave.' };
  if (!/^[\x21-\x7e]+$/.test(chiave)) return { ok: false, testo: 'La chiave contiene caratteri non validi. Copiala di nuovo da Google AI Studio.' };
  let r, dati;
  try {
    r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': chiave }, signal: AbortSignal.timeout(20000) });
    dati = await r.json();
  } catch { return { ok: false, testo: 'Non riesco a raggiungere Google. Controlla la rete e riprova.' }; }
  if (r.ok) {
    const nomi = (dati.models || []).map(m => m.name.replace('models/', ''));
    const mancanti = Object.values(MODELLI).filter(m => !nomi.includes(m));
    return mancanti.length ? { ok: false, testo: `La chiave funziona, ma non vedo questi modelli per i render: ${mancanti.join(', ')}.` }
      : { ok: true, testo: 'Connessione riuscita: la chiave è valida e i modelli per i render ci sono. La fatturazione si verificherà con il primo render.' };
  }
  if (r.status === 429) return { ok: false, testo: 'Troppe richieste o limite raggiunto. Riprova tra qualche minuto.' };
  if (r.status === 400 || r.status === 401) return { ok: false, testo: 'Chiave non valida. Copiala di nuovo da Google AI Studio.' };
  if (r.status === 403) return { ok: false, testo: 'Google rifiuta questa chiave. Controlla in AI Studio che sia attiva e senza restrizioni che blocchino l\'app.' };
  return { ok: false, testo: `Google ha risposto con un errore (${r.status}). Riprova tra poco.` };
}
