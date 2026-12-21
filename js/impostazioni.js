import { S, salva, PREDEFINITI, caricaStato } from './stato.js';
import { vociListino, ripristinaTutto } from './db.js';
import { CATEGORIE, pivaValida, cfValido, ibanValido } from './dati.js';
import { foglio, contenutoDiProva, pieAutomatico, pdfInImmagine } from './carta.js';
import { $, $$, esc, numero, perCampo, avviso, chiedi, salvaFile, scegliFile, immagineRidotta, icona, dataIt } from './util.js';

export const MODELLI = { bozza: 'gemini-3.1-flash-lite-image', finale: 'gemini-3-pro-image' };

const campo = (sez, k, etichetta, attr = '', aiuto = '') => `<label class="campo"><span>${etichetta}</span>
  <input id="${sez}-${k}" data-k="${k}" value="${esc(typeof S[sez][k] === 'number' ? perCampo(S[sez][k]) : S[sez][k])}" autocomplete="off" ${attr}>
  ${aiuto ? `<small>${aiuto}</small>` : ''}<small class="errore" data-err="${k}"></small></label>`;
const area = (sez, k, etichetta, righe = 3) => `<label class="campo"><span>${etichetta}</span><textarea id="${sez}-${k}" data-k="${k}" rows="${righe}">${esc(S[sez][k])}</textarea></label>`;
const salvataggio = '<p class="aiuto">Le modifiche si salvano da sole sul telefono.</p>';

// Salva ogni campo mentre si scrive. I numeri non validi non vengono salvati e l'errore resta visibile.
function lega(el, sez, controlli = {}, dopo) {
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
const tra = (min, max) => v => { const n = numero(v); return n === null || !(n >= min && n <= max) ? `Scrivi un numero tra ${min} e ${max}. Finché non è corretto resta il valore di prima.` : ''; };

export function vistaImpostazioni(el) {
  const righe = [['dati', 'Dati azienda', 'Ragione sociale, P.IVA, contatti, IBAN, logo'], ['carta', 'Carta intestata', 'Colori, piè di pagina o il tuo modello'],
    ['condizioni', 'Prezzi e condizioni', 'Ricarico, IVA, sconto, pagamento, validità'], ['gemini', 'Render con Gemini', 'Chiave API e prova connessione'], ['backup', 'Backup e ripristino', 'Salva i dati in un file']];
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
    : `<h2>Logo</h2><div id="logo"></div>
      <label class="campo"><span>Posizione del logo</span><select id="posizione">${['sinistra', 'centro', 'destra'].map(p => `<option ${p === c.posizione ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      <h2>Intestazione pronta</h2><p>Se hai già una fascia con logo e dati, caricala: prende il posto dell'intestazione automatica.</p><div id="intestazione"></div>
      ${area('carta', 'pie', 'Piè di pagina')}<button type="button" class="secondario" id="auto">Compila con i dati azienda</button>`}
    <h2>Colori</h2><div class="griglia2">
      <label class="campo"><span>Principale</span><input type="color" id="colore" value="${esc(c.colore)}"></label>
      <label class="campo"><span>Secondario</span><input type="color" id="accento" value="${esc(c.accento)}"></label></div>
    <h2>Come verrà</h2><div id="foglio"></div>${salvataggio}`;
  const mostra = () => { $('#foglio', el).innerHTML = foglio(contenutoDiProva()); };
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

export function vistaCondizioni(el) {
  S.app.condizioniViste = true;
  salva('app');
  el.innerHTML = `<h1>Prezzi e condizioni</h1><p>Valgono per tutti i nuovi preventivi. Il cliente vede i prezzi già ricaricati, il ricarico lo vedi solo tu.</p>
    <div class="griglia2">${campo('condizioni', 'ricarico', 'Ricarico generale %', 'inputmode="decimal"')}${campo('condizioni', 'ricaricoPiante', 'Ricarico piante %', 'inputmode="decimal"')}</div>
    <label class="campo"><span>IVA predefinita</span><select id="iva"><option value="22" ${S.condizioni.iva === 22 ? 'selected' : ''}>22%</option><option value="10" ${S.condizioni.iva === 10 ? 'selected' : ''}>10%</option></select>
      <small>Puoi cambiarla su ogni voce. Chiedi al commercialista quando si applica il 10%.</small></label>
    <div class="griglia2">${campo('condizioni', 'sconto', 'Sconto abituale %', 'inputmode="decimal"')}${campo('condizioni', 'validita', "Validità dell'offerta (giorni)", 'inputmode="numeric"')}</div>
    ${area('condizioni', 'pagamento', 'Condizioni di pagamento')}
    ${area('condizioni', 'nota', 'Nota fissa sui render')}${salvataggio}`;
  lega(el, 'condizioni', { ricarico: tra(0, 500), ricaricoPiante: tra(0, 500), sconto: tra(0, 100), validita: tra(1, 365) });
  $('#iva', el).onchange = e => { S.condizioni.iva = +e.target.value; salva('condizioni'); };
}

export function vistaGemini(el) {
  const g = S.gemini;
  el.innerHTML = `<h1>Render con Gemini</h1>
    <p>Per creare i render serve una tua chiave di Google. Si può aggiungere anche più avanti.</p>
    <ol class="passi"><li>Apri <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> e accedi con il tuo account Google.</li>
      <li>Crea una chiave API e copiala.</li><li>Attiva la fatturazione: Google non offre render gratuiti con questi modelli.</li><li>Incolla la chiave qui sotto e premi il pulsante.</li></ol>
    <label class="campo"><span>Chiave API</span><input id="chiave" type="password" value="${esc(g.chiave)}" autocomplete="off" autocapitalize="off" spellcheck="false" ${window.ANTEPRIMA ? 'disabled' : ''}></label>
    <label class="spunta"><input type="checkbox" id="vedi"> Mostra la chiave</label>
    <button class="largo" id="prova" ${window.ANTEPRIMA ? 'disabled' : ''}>Prova connessione</button>
    <div id="esito" aria-live="polite">${window.ANTEPRIMA ? '<p class="nota gialla">In questa anteprima la chiave non si può inserire. Funzionerà nell\'app installata.</p>' : g.provata ? `<p class="nota verde">Ultima prova riuscita: ${dataIt(g.provata)}</p>` : ''}</div>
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

// --- Backup ---
const CHIAVI = ['azienda', 'immagini', 'carta', 'condizioni'];

export function vistaBackup(el) {
  el.innerHTML = `<h1>Backup e ripristino</h1>
    <p>I dati stanno solo su questo telefono. Se lo perdi, o se cancelli i dati del browser, spariscono: salva spesso un backup e tienine una copia altrove, per esempio su Google Drive.</p>
    <p class="nota ${S.app.ultimoBackup ? 'verde' : 'gialla'}">${S.app.ultimoBackup ? `Ultimo backup: ${dataIt(S.app.ultimoBackup)}` : 'Non hai ancora fatto un backup.'}</p>
    <button class="largo" id="crea">Crea il file di backup</button>
    <button class="secondario largo" id="ripristina">Ripristina da un file</button>
    <p class="aiuto">Il file contiene dati azienda, IBAN, carta intestata, condizioni e listino: conservalo con cura. La chiave Gemini non è inclusa.</p>`;
  $('#crea', el).onclick = async () => {
    try {
      const dati = { app: 'giardini', versione: 1, creato: new Date().toISOString(), impostazioni: Object.fromEntries(CHIAVI.map(k => [k, S[k]])), listino: await vociListino() };
      const oggi = new Date();
      const nome = `giardini-backup-${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}-${String(oggi.getDate()).padStart(2, '0')}.json`;
      if (!await salvaFile(nome, new Blob([JSON.stringify(dati)], { type: 'application/json' }))) return;
      S.app.ultimoBackup = Date.now();
      await salva('app');
      avviso('Backup creato: controlla nei Download');
      vistaBackup(el);
    } catch (e) { avviso(e.message, 'errore'); }
  };
  $('#ripristina', el).onclick = async () => { if (await ripristina()) vistaBackup(el); };
}

export async function ripristina() {
  const file = await scegliFile('.json,application/json');
  if (!file) return false;
  let b;
  try { b = controllaBackup(JSON.parse(await file.text())); } catch { avviso('Questo file non è un backup valido dell\'app. I tuoi dati non sono cambiati.', 'errore'); return false; }
  if (!await chiedi('Ripristinare il backup?', `Backup del ${b.quando}, con ${b.listino.length} voci di listino. I dati attuali dell'app saranno sostituiti.`, 'Ripristina', true)) return false;
  try {
    await ripristinaTutto(b.impostazioni, b.listino);
    await caricaStato();
    S.app.avviata = S.app.condizioniViste = true;
    await salva('app');
    avviso('Backup ripristinato');
    return true;
  } catch { avviso('Ripristino non riuscito. I tuoi dati non sono cambiati.', 'errore'); return false; }
}

function controllaBackup(d) {
  if (d?.app !== 'giardini' || d.versione !== 1 || !Array.isArray(d.listino)) throw new Error('formato');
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
  const n = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const listino = d.listino.map(v => {
    if (!v || typeof v.id !== 'string' || typeof v.nome !== 'string' || !CATEGORIE[v.categoria] || !n(v.costo)) throw new Error('voce');
    return { id: v.id, categoria: v.categoria, gruppo: String(v.gruppo ?? ''), nome: v.nome, botanico: String(v.botanico ?? ''), unita: String(v.unita ?? 'pezzo'), costo: v.costo,
      ricarico: n(v.ricarico) ? v.ricarico : null, iva: n(v.iva) ? v.iva : null, note: String(v.note ?? ''), daVerificare: !!v.daVerificare };
  });
  const t = Date.parse(d.creato);
  return { impostazioni, listino, quando: Number.isNaN(t) ? 'data sconosciuta' : dataIt(t) };
}
