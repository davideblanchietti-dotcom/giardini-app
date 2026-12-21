// Archivio sul telefono (IndexedDB).
const NOME = 'giardini-app';
const ARCHIVI = ['impostazioni', 'listino'];
let promessa;

function apri() {
  return promessa ??= new Promise((ok, no) => {
    const r = indexedDB.open(NOME, 1);
    r.onupgradeneeded = () => {
      const esistenti = r.result.objectStoreNames;
      if (!esistenti.contains('impostazioni')) r.result.createObjectStore('impostazioni');
      if (!esistenti.contains('listino')) r.result.createObjectStore('listino', { keyPath: 'id' });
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
export const sostituisciListino = voci => transazione(['listino'], 'readwrite', t => {
  const s = t.objectStore('listino');
  s.clear();
  voci.forEach(v => s.put(v));
});

// Ripristino in un colpo solo: o entra tutto, o resta tutto com'era.
export const ripristinaTutto = (impostazioni, voci) => transazione(ARCHIVI, 'readwrite', t => {
  for (const [k, v] of Object.entries(impostazioni)) t.objectStore('impostazioni').put(v, k);
  const s = t.objectStore('listino');
  s.clear();
  voci.forEach(v => s.put(v));
});
