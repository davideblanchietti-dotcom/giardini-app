// Lettura e scrittura del listino in Excel e CSV.
import { CATEGORIE, UNITA } from './dati.js';
import { numero, perCampo, nuovoId, caricaScript } from './util.js';

export const CAMPI = {
  nome: { nome: 'Voce', serve: true, alias: ['voce', 'nome', 'descrizione', 'articolo', 'prodotto', 'materiale', 'lavorazione'] },
  costo: { nome: 'Costo', serve: true, alias: ['costo', 'costo €', 'prezzo', 'prezzo unitario', 'prezzo acquisto', "prezzo d'acquisto", 'importo', 'prezzo €', 'costo unitario'] },
  unita: { nome: 'Unità di misura', alias: ['unità', 'unita', 'um', 'u.m.', 'unità di misura', 'unita di misura', 'misura'] },
  categoria: { nome: 'Categoria', alias: ['categoria', 'tipo'] },
  gruppo: { nome: 'Gruppo', alias: ['gruppo', 'sottocategoria', 'famiglia'] },
  botanico: { nome: 'Nome botanico', alias: ['nome botanico', 'botanico', 'nome scientifico', 'specie'] },
  ricarico: { nome: 'Ricarico %', alias: ['ricarico %', 'ricarico', 'margine', 'ricarico%'] },
  iva: { nome: 'IVA %', alias: ['iva %', 'iva', 'aliquota', 'iva%'] },
  note: { nome: 'Note', alias: ['note', 'nota', 'osservazioni'] },
  daVerificare: { nome: 'Da verificare', alias: ['da verificare'] },
  elimina: { nome: 'Da eliminare', alias: ['da eliminare', 'elimina'] },
  id: { nome: 'Codice', alias: ['codice', 'id', 'cod.', 'cod'] },
};
const COLONNE = [['categoria', 16], ['gruppo', 24], ['nome', 38], ['botanico', 30], ['unita', 12], ['costo', 12], ['ricarico', 12], ['iva', 10], ['note', 30], ['daVerificare', 15], ['id', 34]];
const norm = v => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

const riga = v => ({ ...v, categoria: CATEGORIE[v.categoria], daVerificare: v.daVerificare ? 'sì' : 'no' });

export async function creaExcel(voci) {
  await caricaScript('vendor/exceljs.min.js');
  const wb = new ExcelJS.Workbook();
  const f = wb.addWorksheet('Listino', { views: [{ state: 'frozen', ySplit: 1 }] });
  f.columns = COLONNE.map(([k, width]) => ({ key: k, header: CAMPI[k].nome, width }));
  voci.forEach(v => f.addRow(riga(v)));
  f.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  f.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF14452F' } };
  f.getColumn('costo').numFmt = '#,##0.00';
  f.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLONNE.length } };
  return new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export function creaCsv(voci) {
  const cella = v => { const s = typeof v === 'number' ? perCampo(v) : String(v ?? ''); return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const righe = [COLONNE.map(([k]) => CAMPI[k].nome), ...voci.map(v => COLONNE.map(([k]) => riga(v)[k]))];
  return new Blob(['\ufeff' + righe.map(r => r.map(cella).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
}

function righeCsv(testo) {
  testo = testo.replace(/^\ufeff/, '');
  const prima = testo.split(/\r?\n/, 1)[0];
  const sep = [';', '\t', ','].reduce((m, s) => prima.split(s).length > prima.split(m).length ? s : m, ';');
  const righe = [];
  let r = [], c = '', q = false;
  for (let i = 0; i < testo.length; i++) {
    const x = testo[i];
    if (q) {
      if (x === '"' && testo[i + 1] === '"') { c += '"'; i++; } else if (x === '"') q = false; else c += x;
    } else if (x === '"' && !c) q = true;
    else if (x === sep) { r.push(c); c = ''; }
    else if (x === '\n') { r.push(c); righe.push(r); r = []; c = ''; }
    else if (x !== '\r') c += x;
  }
  if (c || r.length) { r.push(c); righe.push(r); }
  return righe;
}

function valoreCella(c) {
  let v = c.value;
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    if ('result' in v || 'formula' in v || 'sharedFormula' in v) v = v.result;
    else if (v.richText) v = v.richText.map(t => t.text).join('');
    else if ('text' in v) v = v.text?.richText ? v.text.richText.map(t => t.text).join('') : v.text;
    if (v && typeof v === 'object') v = '';
  }
  if (typeof v === 'number' && /%/.test(c.numFmt || '')) v = Math.round(v * 1e6) / 1e4; // 25% in Excel vale 0,25
  return v ?? '';
}

export async function leggiTabella(file) {
  const dati = await file.arrayBuffer();
  const b = new Uint8Array(dati);
  let righe;
  if (b[0] === 0x50 && b[1] === 0x4b) {
    await caricaScript('vendor/exceljs.min.js');
    const wb = new ExcelJS.Workbook();
    try { await wb.xlsx.load(dati); } catch { throw new Error('Non riesco a leggere questo file Excel. Salvalo di nuovo come .xlsx e riprova.'); }
    const f = wb.worksheets.find(w => w.actualRowCount > 0);
    righe = [];
    f?.eachRow({ includeEmpty: true }, r => {
      const celle = [];
      for (let i = 1; i <= f.columnCount; i++) celle.push(valoreCella(r.getCell(i)));
      righe.push(celle);
    });
  } else if (b[0] === 0xd0 && b[1] === 0xcf) {
    throw new Error('Questo è un vecchio file .xls. Aprilo con Excel e salvalo come .xlsx, poi riprova.');
  } else {
    let testo;
    try { testo = new TextDecoder('utf-8', { fatal: true }).decode(dati); } catch { testo = new TextDecoder('windows-1252').decode(dati); }
    righe = righeCsv(testo);
  }
  const punti = r => r.filter(c => Object.values(CAMPI).some(k => k.alias.includes(norm(c)))).length;
  let testa = 0;
  righe.slice(0, 20).forEach((r, i) => { if (punti(r) > punti(righe[testa])) testa = i; });
  if (righe.length && !punti(righe[testa])) testa = Math.max(0, righe.findIndex(r => r.filter(c => c !== '').length > 1));
  const utili = righe.map((celle, i) => ({ n: i + 1, celle })).slice(testa + 1).filter(r => r.celle.some(c => String(c).trim() !== ''));
  if (!utili.length) throw new Error('Il file non contiene righe da importare.');
  const larghezza = Math.max(...righe.slice(testa).map(r => r.length));
  const intestazioni = Array.from({ length: larghezza }, (_, i) => String(righe[testa][i] ?? '').trim());
  const mappa = {}, usate = new Set();
  for (const [k, c] of Object.entries(CAMPI)) {
    for (const a of c.alias) {
      const i = intestazioni.findIndex((t, j) => norm(t) === a && !usate.has(j));
      if (i >= 0) { mappa[k] = i; usate.add(i); break; }
    }
  }
  return { intestazioni, righe: utili, mappa };
}

const ALIAS_UNITA = { h: 'ora', ore: 'ora', 'h.': 'ora', gg: 'giorno', g: 'giorno', giorni: 'giorno', mq: 'm²', m2: 'm²', 'm^2': 'm²', mc: 'm³', m3: 'm³', 'm^3': 'm³', m: 'ml', 'm.l.': 'ml', mt: 'ml', metro: 'ml', pz: 'pezzo', 'pz.': 'pezzo', pezzi: 'pezzo', cad: 'pezzo', 'cad.': 'pezzo', nr: 'pezzo', n: 'pezzo', 'n.': 'pezzo', ton: 't', viaggi: 'viaggio', corpo: 'a corpo' };
const ALIAS_CAT = [['manodopera', /manodop|opera[io]|lavoro/], ['mezzi', /mezz|nolegg|nolo|attrezz|trasport/], ['piante', /piant|alber|arbust|siep/], ['materiali', /material|fornitur/]];

export function interpreta(righe, mappa, catBase, attuali) {
  const perId = new Map(attuali.map(v => [v.id, v]));
  const chiave = v => v.categoria + '|' + norm(v.nome);
  const perNome = new Map(attuali.map(v => [chiave(v), v]));
  const pronte = new Map(), scartate = [], eliminate = new Set();
  const vero = v => /^(s[iì]|x|true|1)$/.test(norm(v));
  for (const { n, celle } of righe) {
    const c = k => mappa[k] == null ? '' : celle[mappa[k]] ?? '';
    const t = k => String(c(k)).trim();
    const nome = t('nome'), costo = numero(c('costo')), ricarico = numero(c('ricarico')), iva = numero(c('iva'));
    const no = motivo => scartate.push({ riga: n, motivo });
    if (!nome) { no('manca il nome della voce'); continue; }
    if (vero(t('elimina'))) {
      const v = perId.get(t('id')) || attuali.find(a => norm(a.nome) === norm(nome));
      if (v) eliminate.add(v.id); // se non c'è, non serve fare nulla
      continue;
    }
    if (costo === null) { no(`"${nome}" non ha un costo`); continue; }
    if (!(costo >= 0)) { no(`"${nome}": il costo "${t('costo')}" non è un numero valido`); continue; }
    if (ricarico !== null && !(ricarico >= 0)) { no(`"${nome}": il ricarico "${t('ricarico')}" non è valido`); continue; }
    if (iva !== null && !(iva >= 0 && iva <= 100)) { no(`"${nome}": l'IVA "${t('iva')}" non è valida`); continue; }
    const catTesto = norm(t('categoria'));
    const categoria = Object.keys(CATEGORIE).find(k => norm(CATEGORIE[k]) === catTesto) || (catTesto && ALIAS_CAT.find(([, r]) => r.test(catTesto))?.[0]) || catBase;
    const u = norm(t('unita'));
    const unita = Object.keys(UNITA).find(k => k === u) || ALIAS_UNITA[u] || t('unita') || 'pezzo';
    const vecchia = perId.get(t('id')) || perNome.get(chiave({ categoria, nome }));
    const tieni = (k, valore) => mappa[k] == null ? vecchia?.[k] ?? valore : valore; // colonna assente: resta il valore attuale
    const voce = {
      id: vecchia?.id || t('id') || nuovoId(), categoria, nome, costo,
      unita: tieni('unita', unita), gruppo: tieni('gruppo', t('gruppo')), botanico: tieni('botanico', t('botanico')),
      ricarico: tieni('ricarico', ricarico), iva: tieni('iva', iva), note: tieni('note', t('note')),
      daVerificare: vero(t('daVerificare')),
    };
    pronte.set(voce.id, voce);
  }
  return { voci: [...pronte.values()], scartate, eliminate: [...eliminate] };
}
