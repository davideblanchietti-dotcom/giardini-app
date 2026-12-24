export const VERSIONE = '1.10.0'; // uguale a quella in sw.js

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

const SOST = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => SOST[c]);

export const nuovoId = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);

// "1.234,56", "1234.56", "12,5", "€ 30" e "25%" diventano numeri. Restituisce null se vuoto, NaN se non valido.
export function numero(v) {
  if (typeof v === 'number') return v;
  let s = String(v ?? '').replace(/[\s€%\u00a0']/g, '');
  if (!s) return null;
  if (s.includes(',') && s.includes('.')) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  } else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, ''); // 1.5 in Italia è millecinquecento
  }
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

// toFixed toglie gli errori dei decimali: 1,5 × 12,35 fa 18,525 e va arrotondato a 18,53.
export const centesimi = n => Math.round(+(n * 100).toFixed(6)) / 100;
const fEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
export const euro = n => fEuro.format(n ?? 0);
export const perCampo = n => n == null || Number.isNaN(n) ? '' : String(n).replace('.', ',');
export const dataIt = ms => new Date(ms).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

export function avviso(testo, tipo = '') {
  $$('.avviso').forEach(a => a.remove()); // uno alla volta, per non coprire lo schermo
  const el = document.createElement('div');
  el.className = 'avviso ' + tipo;
  el.textContent = testo;
  // Con una finestra aperta l'avviso va dentro, altrimenti resterebbe nascosto dietro.
  const aperta = $$('dialog[open]').pop();
  if (aperta) el.classList.add('sopra');
  (aperta || $('#avvisi')).append(el);
  setTimeout(() => el.remove(), tipo === 'errore' ? 7000 : 3500);
}

// Finestra dentro la pagina. Il tasto Indietro di Android la chiude.
export function finestra(html, classe = '') {
  const d = document.createElement('dialog');
  d.className = classe;
  d.innerHTML = html;
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => { if (e.target.closest('[data-chiudi]')) d.close(); });
  d.showModal();
  return d;
}

export function chiedi(titolo, testo, si = 'Continua', pericolo = false) {
  return new Promise(ok => {
    const d = finestra(`<h2>${esc(titolo)}</h2><p>${esc(testo)}</p>
      <div class="azioni"><button class="secondario" data-chiudi>Annulla</button>
      <button class="${pericolo ? 'pericolo' : ''}" data-si>${esc(si)}</button></div>`);
    let risposta = false;
    $('[data-si]', d).onclick = () => { risposta = true; d.close(); };
    d.addEventListener('close', () => ok(risposta));
  });
}

export async function salvaFile(nome, blob) {
  if (window.salvaFileAnteprima) return window.salvaFileAnteprima(nome, blob);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}

// Con fotocamera: true Android apre direttamente la fotocamera. Con multiplo: true restituisce un elenco.
export function scegliFile(accept, { fotocamera = false, multiplo = false } = {}) {
  return new Promise(ok => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = accept;
    i.hidden = true;
    i.multiple = multiplo;
    if (fotocamera) i.setAttribute('capture', 'environment');
    document.body.append(i);
    i.onchange = () => { ok(multiplo ? [...i.files] : i.files[0] || null); i.remove(); };
    i.oncancel = () => { ok(multiplo ? [] : null); i.remove(); };
    i.click();
  });
}

// Riduce l'immagine alla misura utile, per non riempire la memoria del telefono.
export async function fotoRidotta(file, lato, qualita = 0.88) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode(); // rispetta da sola l'orientamento della foto
    const riduci = max => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c;
    };
    const grande = riduci(lato);
    const blob = await new Promise(ok => grande.toBlob(ok, 'image/jpeg', qualita));
    if (!blob) throw new Error();
    return { blob, larghezza: grande.width, altezza: grande.height, miniatura: riduci(480).toDataURL('image/jpeg', 0.75) };
  } catch {
    throw new Error('Non riesco ad aprire questa foto. Prova con un file JPG o PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function immagineRidotta(file, lato, tipo = 'image/png') {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const l = img.naturalWidth || lato, a = img.naturalHeight || lato;
    const k = Math.min(1, lato / Math.max(l, a));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(l * k));
    c.height = Math.max(1, Math.round(a * k));
    const x = c.getContext('2d');
    if (tipo === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL(tipo, 0.9);
  } catch {
    throw new Error('Non riesco ad aprire questa immagine. Prova con un file JPG o PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const caricaScript = (() => {
  const fatti = {};
  return src => fatti[src] ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => { delete fatti[src]; s.remove(); no(new Error('Non riesco a caricare una parte dell\'app. Riprova quando hai rete.')); };
    document.head.append(s);
  });
})();

const PERCORSI = {
  casa: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  listino: '<path d="M5 4h14v16H5zM8.5 9h7M8.5 12.5h7M8.5 16h4"/>',
  azienda: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2"/>',
  guida: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8M12 16.6v.4"/>',
  avanti: '<path d="m9 5 7 7-7 7"/>',
  indietro: '<path d="m15 5-7 7 7 7"/>',
  fatto: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  cantieri: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  piante: '<path d="M12 21v-9M12 14c-5 0-7-3.5-7-8 5 0 7 3 7 8zm0 2c0-4.5 2.5-7 7-7 0 4.5-2.5 7-7 7z"/>',
  foto: '<path d="M4 8h4l1.5-2.5h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  piu: '<path d="M12 5v14M5 12h14"/>',
};
export const icona = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${PERCORSI[n]}</svg>`;
