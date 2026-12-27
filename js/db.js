// Archivio sul telefono (IndexedDB).
const NOME = 'giardini-app';
const ARCHIVI = ['impostazioni', 'listino', 'cantieri', 'foto', 'piante', 'vivai', 'render', 'preventivi', 'trattamenti', 'periodici', 'fatture', 'giri', 'rapportini', 'alberature'];
let promessa;

function apri() {
  return promessa ??= new Promise((ok, no) => {
    // Versione 1: impostazioni e listino. Versione 2: anche cantieri e foto.
    // Versione 3: anche piante e vivai (solo aggiunte e modifiche: il catalogo è nel programma).
    // Versione 4: anche render. Versione 5: anche preventivi.
    // Versione 6: anche trattamenti (quaderno di campagna). Gli archivi esistenti restano intatti.
    // Versione 7: anche periodici (lavori da ripetere). Versione 8: anche fatture, ognuna con il suo PDF.
    // Versione 9: anche giri (i lavori di un giorno, in ordine). Versione 10: anche rapportini, ognuno con le sue foto.
    // Versione 11: anche alberature (potature e abbattimenti da stimare).
    const r = indexedDB.open(NOME, 11);
    r.onupgradeneeded = () => {
      const esistenti = r.result.objectStoreNames;
      if (!esistenti.contains('impostazioni')) r.result.createObjectStore('impostazioni');
      if (!esistenti.contains('listino')) r.result.createObjectStore('listino', { keyPath: 'id' });
      if (!esistenti.contains('cantieri')) r.result.createObjectStore('cantieri', { keyPath: 'id' });
      if (!esistenti.contains('foto')) r.result.createObjectStore('foto', { keyPath: 'id' }).createIndex('cantiere', 'cantiere');
      for (const nome of ['piante', 'vivai']) if (!esistenti.contains(nome)) r.result.createObjectStore(nome, { keyPath: 'id' });
      if (!esistenti.contains('render')) {
        const s = r.result.createObjectStore('render', { keyPath: 'id' });
        s.createIndex('cantiere', 'cantiere');
        s.createIndex('foto', 'foto');
      }
      if (!esistenti.contains('preventivi')) r.result.createObjectStore('preventivi', { keyPath: 'id' }).createIndex('cantiere', 'cantiere');
      if (!esistenti.contains('trattamenti')) r.result.createObjectStore('trattamenti', { keyPath: 'id' });
      if (!esistenti.contains('periodici')) r.result.createObjectStore('periodici', { keyPath: 'id' }).createIndex('cantiere', 'cantiere');
      if (!esistenti.contains('fatture')) r.result.createObjectStore('fatture', { keyPath: 'id' });
      if (!esistenti.contains('giri')) r.result.createObjectStore('giri', { keyPath: 'giorno' });
      if (!esistenti.contains('rapportini')) r.result.createObjectStore('rapportini', { keyPath: 'id' });
      if (!esistenti.contains('alberature')) r.result.createObjectStore('alberature', { keyPath: 'id' }).createIndex('cantiere', 'cantiere');
    };
    r.onsuccess = () => {
      r.result.onversionchange = () => { r.result.close(); promessa = undefined; };
      ok(r.result);
    };
    r.onerror = () => { promessa = undefined; no(r.error); };
  });
}

async function transazione(archivi, modo, lavoro) {
  const db = await apri();
  return new Promise((ok, no) => {
    const t = db.transaction(archivi, modo);
    let richiesta;
    t.oncomplete = () => ok(richiesta?.result);
    t.onerror = () => no(t.error);
    t.onabort = () => no(t.error || new Error('Salvataggio annullato'));
    richiesta = lavoro(t);
  });
}

export const leggi = chiave => transazione(['impostazioni'], 'readonly', t => t.objectStore('impostazioni').get(chiave));
export const scrivi = (chiave, valore) => transazione(['impostazioni'], 'readwrite', t => t.objectStore('impostazioni').put(valore, chiave));

export const vociListino = () => transazione(['listino'], 'readonly', t => t.objectStore('listino').getAll());
export const salvaVoci = voci => transazione(['listino'], 'readwrite', t => { voci.forEach(v => t.objectStore('listino').put(v)); });
export const eliminaVoce = id => transazione(['listino'], 'readwrite', t => { t.objectStore('listino').delete(id); });
export const aggiornaListino = (voci, eliminate) => transazione(['listino'], 'readwrite', t => {
  const s = t.objectStore('listino');
  eliminate.forEach(id => s.delete(id));
  voci.forEach(v => s.put(v));
});
export const sostituisciListino = voci => transazione(['listino'], 'readwrite', t => {
  const s = t.objectStore('listino');
  s.clear();
  voci.forEach(v => s.put(v));
});

export const cantieri = () => transazione(['cantieri'], 'readonly', t => t.objectStore('cantieri').getAll());
export const cantiere = id => transazione(['cantieri'], 'readonly', t => t.objectStore('cantieri').get(id));
export const salvaCantiere = c => transazione(['cantieri'], 'readwrite', t => { t.objectStore('cantieri').put(c); });
// Elimina da un archivio tutto ciò che è legato a un cantiere o a una foto.
const eliminaLegati = (archivio, indice, id) => {
  archivio.index(indice).openKeyCursor(id).onsuccess = e => {
    const c = e.target.result;
    if (c) { archivio.delete(c.primaryKey); c.continue(); }
  };
};
export const eliminaCantiere = id => transazione(['cantieri', 'foto', 'render', 'periodici', 'alberature'], 'readwrite', t => {
  t.objectStore('cantieri').delete(id);
  eliminaLegati(t.objectStore('foto'), 'cantiere', id);
  eliminaLegati(t.objectStore('render'), 'cantiere', id);
  eliminaLegati(t.objectStore('periodici'), 'cantiere', id);
  eliminaLegati(t.objectStore('alberature'), 'cantiere', id);
});

export const foto = id => transazione(['foto'], 'readonly', t => t.objectStore('foto').get(id));
export const fotoDi = async cantiereId => (await transazione(['foto'], 'readonly', t => t.objectStore('foto').index('cantiere').getAll(cantiereId))).sort((a, b) => a.creata - b.creata);
export const idFoto = () => transazione(['foto'], 'readonly', t => t.objectStore('foto').getAllKeys());
export const salvaFoto = f => transazione(['foto'], 'readwrite', t => { t.objectStore('foto').put(f); });
export const eliminaFoto = id => transazione(['foto', 'render'], 'readwrite', t => { t.objectStore('foto').delete(id); eliminaLegati(t.objectStore('render'), 'foto', id); });

export const render = id => transazione(['render'], 'readonly', t => t.objectStore('render').get(id));
export const renderDi = async cantiereId => (await transazione(['render'], 'readonly', t => t.objectStore('render').index('cantiere').getAll(cantiereId))).sort((a, b) => b.creato - a.creato);
export const idRender = () => transazione(['render'], 'readonly', t => t.objectStore('render').getAllKeys());
export const salvaRender = r => transazione(['render'], 'readwrite', t => { t.objectStore('render').put(r); });
export const eliminaRender = id => transazione(['render'], 'readwrite', t => { t.objectStore('render').delete(id); });

export const pianteSalvate = () => transazione(['piante'], 'readonly', t => t.objectStore('piante').getAll());
export const salvaPianta = p => transazione(['piante'], 'readwrite', t => { t.objectStore('piante').put(p); });
export const eliminaPianta = id => transazione(['piante'], 'readwrite', t => { t.objectStore('piante').delete(id); });
export const vivaiSalvati = () => transazione(['vivai'], 'readonly', t => t.objectStore('vivai').getAll());
export const salvaVivaio = v => transazione(['vivai'], 'readwrite', t => { t.objectStore('vivai').put(v); });

export const preventivi = () => transazione(['preventivi'], 'readonly', t => t.objectStore('preventivi').getAll());
export const preventiviDi = cantiereId => transazione(['preventivi'], 'readonly', t => t.objectStore('preventivi').index('cantiere').getAll(cantiereId));
export const preventivo = id => transazione(['preventivi'], 'readonly', t => t.objectStore('preventivi').get(id));
export const salvaPreventivo = p => transazione(['preventivi'], 'readwrite', t => { t.objectStore('preventivi').put(p); });
export const eliminaPreventivo = id => transazione(['preventivi'], 'readwrite', t => { t.objectStore('preventivi').delete(id); });

// Restano anche se si elimina il cantiere: il registro va conservato.
export const trattamenti = () => transazione(['trattamenti'], 'readonly', t => t.objectStore('trattamenti').getAll());
export const salvaTrattamento = x => transazione(['trattamenti'], 'readwrite', t => { t.objectStore('trattamenti').put(x); });
export const eliminaTrattamento = id => transazione(['trattamenti'], 'readwrite', t => { t.objectStore('trattamenti').delete(id); });

export const periodici = () => transazione(['periodici'], 'readonly', t => t.objectStore('periodici').getAll());
export const salvaPeriodico = p => transazione(['periodici'], 'readwrite', t => { t.objectStore('periodici').put(p); });
export const eliminaPeriodico = id => transazione(['periodici'], 'readwrite', t => { t.objectStore('periodici').delete(id); });

// Anche le fatture restano se si elimina il cantiere: hanno una copia del nome e dei contatti.
export const fatture = () => transazione(['fatture'], 'readonly', t => t.objectStore('fatture').getAll());
export const fattura = id => transazione(['fatture'], 'readonly', t => t.objectStore('fatture').get(id));
export const salvaFattura = f => transazione(['fatture'], 'readwrite', t => { t.objectStore('fatture').put(f); });
export const eliminaFattura = id => transazione(['fatture'], 'readwrite', t => { t.objectStore('fatture').delete(id); });

// Un giro per giorno. Senza lavori il giorno torna vuoto.
export const giri = () => transazione(['giri'], 'readonly', t => t.objectStore('giri').getAll());
export const salvaGiri = lista => transazione(['giri'], 'readwrite', t => { lista.forEach(g => g.tappe.length ? t.objectStore('giri').put(g) : t.objectStore('giri').delete(g.giorno)); });

// Restano anche se si elimina il cantiere, come le fatture.
export const rapportini = () => transazione(['rapportini'], 'readonly', t => t.objectStore('rapportini').getAll());
export const rapportino = id => transazione(['rapportini'], 'readonly', t => t.objectStore('rapportini').get(id));
export const idRapportini = () => transazione(['rapportini'], 'readonly', t => t.objectStore('rapportini').getAllKeys());
export const salvaRapportino = r => transazione(['rapportini'], 'readwrite', t => { t.objectStore('rapportini').put(r); });
export const eliminaRapportino = id => transazione(['rapportini'], 'readwrite', t => { t.objectStore('rapportini').delete(id); });

export const alberature = () => transazione(['alberature'], 'readonly', t => t.objectStore('alberature').getAll());
export const alberatura = id => transazione(['alberature'], 'readonly', t => t.objectStore('alberature').get(id));
export const salvaAlberatura = a => transazione(['alberature'], 'readwrite', t => { t.objectStore('alberature').put(a); });
export const eliminaAlberatura = id => transazione(['alberature'], 'readwrite', t => { t.objectStore('alberature').delete(id); });

// Ripristino in un colpo solo: o entra tutto, o resta tutto com'era.
// Gli archivi che il backup non contiene non vengono toccati.
export const ripristinaTutto = (impostazioni, archivi) => transazione(ARCHIVI, 'readwrite', t => {
  for (const [k, v] of Object.entries(impostazioni)) t.objectStore('impostazioni').put(v, k);
  for (const [nome, righe] of Object.entries(archivi)) {
    const s = t.objectStore(nome);
    s.clear();
    righe.forEach(v => s.put(v));
  }
});
