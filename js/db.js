// Archivio sul telefono (IndexedDB).
const NOME = 'giardini-app';
const ARCHIVI = ['impostazioni', 'listino', 'cantieri', 'foto', 'piante', 'vivai'];
let promessa;

function apri() {
  return promessa ??= new Promise((ok, no) => {
    // Versione 1: impostazioni e listino. Versione 2: anche cantieri e foto.
    // Versione 3: anche piante e vivai (solo aggiunte e modifiche: il catalogo è nel programma). Gli archivi esistenti restano intatti.
    const r = indexedDB.open(NOME, 3);
    r.onupgradeneeded = () => {
      const esistenti = r.result.objectStoreNames;
      if (!esistenti.contains('impostazioni')) r.result.createObjectStore('impostazioni');
      if (!esistenti.contains('listino')) r.result.createObjectStore('listino', { keyPath: 'id' });
      if (!esistenti.contains('cantieri')) r.result.createObjectStore('cantieri', { keyPath: 'id' });
      if (!esistenti.contains('foto')) r.result.createObjectStore('foto', { keyPath: 'id' }).createIndex('cantiere', 'cantiere');
      for (const nome of ['piante', 'vivai']) if (!esistenti.contains(nome)) r.result.createObjectStore(nome, { keyPath: 'id' });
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
export const eliminaCantiere = id => transazione(['cantieri', 'foto'], 'readwrite', t => {
  t.objectStore('cantieri').delete(id);
  t.objectStore('foto').index('cantiere').openKeyCursor(id).onsuccess = e => {
    const c = e.target.result;
    if (c) { t.objectStore('foto').delete(c.primaryKey); c.continue(); }
  };
});

export const foto = id => transazione(['foto'], 'readonly', t => t.objectStore('foto').get(id));
export const fotoDi = async cantiereId => (await transazione(['foto'], 'readonly', t => t.objectStore('foto').index('cantiere').getAll(cantiereId))).sort((a, b) => a.creata - b.creata);
export const idFoto = () => transazione(['foto'], 'readonly', t => t.objectStore('foto').getAllKeys());
export const salvaFoto = f => transazione(['foto'], 'readwrite', t => { t.objectStore('foto').put(f); });
export const eliminaFoto = id => transazione(['foto'], 'readwrite', t => { t.objectStore('foto').delete(id); });

export const pianteSalvate = () => transazione(['piante'], 'readonly', t => t.objectStore('piante').getAll());
export const salvaPianta = p => transazione(['piante'], 'readwrite', t => { t.objectStore('piante').put(p); });
export const eliminaPianta = id => transazione(['piante'], 'readwrite', t => { t.objectStore('piante').delete(id); });
export const vivaiSalvati = () => transazione(['vivai'], 'readonly', t => t.objectStore('vivai').getAll());
export const salvaVivaio = v => transazione(['vivai'], 'readwrite', t => { t.objectStore('vivai').put(v); });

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
