import { S } from './stato.js';
import { centesimi } from './util.js';

export const CATEGORIE = {
  manodopera: 'Manodopera',
  mezzi: 'Mezzi e noleggi',
  materiali: 'Materiali',
  piante: 'Piante',
};
export const UNITA = { ora: 'ora', giorno: 'giorno', 'm²': 'm² (superficie)', 'm³': 'm³ (volume)', ml: 'ml (metro lineare)', pezzo: 'pezzo', kg: 'kg', t: 't (tonnellata)', viaggio: 'viaggio', km: 'km (chilometro)', 'a corpo': 'a corpo' };

export const ricaricoDi = v => v.ricarico ?? (v.categoria === 'piante' ? S.condizioni.ricaricoPiante : S.condizioni.ricarico);
export const prezzoCliente = v => centesimi((v.costo || 0) * (1 + ricaricoDi(v) / 100));

// --- Controlli formali ---
export function pivaValida(s) {
  s = s.replace(/^IT/i, '').replace(/\s/g, '');
  if (!/^\d{11}$/.test(s)) return false;
  let tot = 0;
  for (let i = 0; i < 11; i++) {
    let n = +s[i];
    if (i % 2) { n *= 2; if (n > 9) n -= 9; }
    tot += n;
  }
  return tot % 10 === 0;
}
export const cfValido = s => /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/i.test(s.replace(/\s/g, '')) || pivaValida(s);
export function ibanValido(s) {
  s = s.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s) || (s.startsWith('IT') && s.length !== 27)) return false;
  let resto = 0;
  for (const c of s.slice(4) + s.slice(0, 4)) for (const d of parseInt(c, 36).toString()) resto = (resto * 10 + +d) % 97;
  return resto === 1;
}

// --- Listino di partenza ---
// Costi per l'azienda, IVA esclusa. Sono stime indicative: ogni voce nasce "da verificare".
const BASE = {
  manodopera: { Squadra: [
    ['Operaio comune', 'ora', 24], ['Operaio qualificato', 'ora', 28], ['Operaio specializzato', 'ora', 31],
    ['Potatore in quota (tree climbing)', 'ora', 45], ['Progettazione e sopralluogo tecnico', 'ora', 40],
  ], Arboricoltura: [['Treeclimber', 'giorno', 350], ['Pratica in Comune per abbattimento', 'a corpo', 150]] },
  mezzi: {
    'Scavo e terreno': [['Miniescavatore 15-18 q', 'giorno', 140], ['Miniescavatore con operatore', 'ora', 55], ['Motozappa / fresa', 'giorno', 65], ['Rullo per prato', 'giorno', 25], ['Piastra vibrante', 'giorno', 45]],
    'Taglio e potatura': [['Biotrituratore', 'giorno', 130], ['Piattaforma aerea 16 m', 'giorno', 190]],
    'Trasporto e smaltimento': [['Trasporto con autocarro', 'viaggio', 70], ['Smaltimento verde', 'm³', 22], ['Smaltimento terra e inerti', 'm³', 30]],
    Arboricoltura: [['Cestello con operatore fino a 20 m', 'ora', 84], ['Cestello con operatore oltre 20 m', 'ora', 120], ['Fresatura ceppaia fino a 50 cm', 'pezzo', 80], ['Fresatura ceppaia oltre 50 cm', 'pezzo', 145], ['Trasferta con il furgone', 'km', 0.7]],
  },
  materiali: {
    'Terra e prato': [['Terriccio universale sfuso', 'm³', 42], ['Terra di coltivo', 'm³', 28], ['Compost', 'm³', 30], ['Corteccia di pino', 'm³', 65], ['Sementi per prato', 'kg', 8], ['Prato in rotoli', 'm²', 5.5], ['Concime starter per prato', 'kg', 2.2]],
    'Ghiaia e pietra': [['Ghiaia lavata', 'm³', 45], ['Ghiaietto decorativo', 'm³', 110], ['Ciottoli decorativi', 't', 150], ['Stabilizzato per sottofondo', 'm³', 32], ['Sabbia', 'm³', 38], ['Pietra di Luserna, lastre a spacco', 'm²', 48], ['Massi da giardino', 't', 130]],
    Pavimentazioni: [['Autobloccanti in calcestruzzo', 'm²', 16], ['Gres da esterno 20 mm', 'm²', 32], ['Cubetti di porfido', 'm²', 38], ['Legno composito (decking)', 'm²', 55]],
    'Bordure e telo': [['Bordura in acciaio corten', 'ml', 22], ['Bordura in plastica', 'ml', 3.5], ['Cordolo in calcestruzzo', 'ml', 6], ['Telo pacciamante', 'm²', 0.9], ['Geotessuto', 'm²', 1.2]],
    Irrigazione: [['Ala gocciolante', 'ml', 0.9], ['Tubo in polietilene 25 mm', 'ml', 1.1], ['Irrigatore dinamico', 'pezzo', 18], ['Irrigatore statico', 'pezzo', 7], ['Elettrovalvola', 'pezzo', 22], ['Pozzetto', 'pezzo', 15], ['Centralina 4-6 zone', 'pezzo', 95]],
    Illuminazione: [['Faretto LED da terra', 'pezzo', 35], ['Lampioncino LED', 'pezzo', 60], ['Trasformatore 12 V', 'pezzo', 70], ['Cavo da esterno', 'ml', 2.2]],
  },
  piante: {
    Siepi: [['Lauroceraso 100-125 cm', 'pezzo', 14, 'Prunus laurocerasus'], ['Fotinia 100-125 cm', 'pezzo', 14, "Photinia × fraseri 'Red Robin'"], ['Carpino bianco 125-150 cm', 'pezzo', 12, 'Carpinus betulus'], ['Bosso 30-40 cm', 'pezzo', 9, 'Buxus sempervirens']],
    Arbusti: [['Ortensia vaso 24', 'pezzo', 15, 'Hydrangea macrophylla'], ['Rosa paesaggistica', 'pezzo', 9, 'Rosa'], ['Viburno tino 60-80 cm', 'pezzo', 13, 'Viburnum tinus']],
    'Erbacee e tappezzanti': [['Lavanda vaso 14', 'pezzo', 3.5, 'Lavandula angustifolia'], ['Pennisetum vaso 18', 'pezzo', 7, 'Pennisetum alopecuroides'], ['Pervinca vaso 9', 'pezzo', 2, 'Vinca minor']],
    Alberi: [['Acero giapponese 100-125 cm', 'pezzo', 65, 'Acer palmatum'], ['Lagerstroemia, circonferenza 12-14', 'pezzo', 130, 'Lagerstroemia indica'], ['Betulla, circonferenza 12-14', 'pezzo', 95, 'Betula pendula']],
    Rampicanti: [['Falso gelsomino 150-175 cm', 'pezzo', 16, 'Trachelospermum jasminoides'], ['Glicine 150-175 cm', 'pezzo', 22, 'Wisteria sinensis']],
  },
};

export function listinoIniziale() {
  const voci = [];
  for (const [categoria, gruppi] of Object.entries(BASE)) {
    for (const [gruppo, righe] of Object.entries(gruppi)) {
      for (const [nome, unita, costo, botanico = ''] of righe) {
        // Codice fisso: ricaricando gli esempi la stessa voce non si duplica.
        const id = 'base-' + (categoria + '-' + nome).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-');
        voci.push({ id, categoria, gruppo, nome, botanico, unita, costo, ricarico: null, iva: null, note: '', daVerificare: true });
      }
    }
  }
  return voci;
}
