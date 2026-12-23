// Impostazioni tenute in memoria e salvate sul telefono a ogni modifica.
import { leggi, scrivi } from './db.js';
import { avviso } from './util.js';

export const PREDEFINITI = {
  azienda: { ragione: '', piva: '', cf: '', indirizzo: '', cap: '', comune: 'Torino', provincia: 'TO', telefono: '', email: '', pec: '', iban: '' },
  immagini: { logo: '', intestazione: '', sfondo: '' },
  carta: { modo: 'componi', posizione: 'sinistra', colore: '#14452f', accento: '#d9a514', pie: '', margineAlto: 50, margineBasso: 30 },
  condizioni: {
    ricarico: 25, ricaricoPiante: 40, iva: 22, sconto: 0, validita: 30,
    // Ore di lavoro stimate per m², o per metro se la zona è una linea.
    oreTappeto: 0.2, oreAiuola: 0.5, orePavimentazione: 1.2, oreSiepe: 0.5, oreIrrigazione: 0.15, oreLuci: 0.3,
    pagamento: "30% all'accettazione, 40% a metà lavori, saldo a fine lavori. Bonifico bancario.",
    nota: "Il render è un'anteprima indicativa e non costituisce progetto esecutivo.",
  },
  gemini: { chiave: '', provata: 0 },
  spese: { mesi: {} }, // render: numero e dollari per mese
  meteo: { gelo: -5, caldo: 34, pioggia: 30, neve: 3, vento: 40 }, // da quali valori avvisare i clienti
  meteoStato: { bollettino: null, bollettinoLetto: 0, bollettinoErrore: false, previsioni: {}, avvisati: {} }, // ultimi dati scaricati: fuori dal backup
  app: { avviata: false, passo: 0, tour: false, condizioniViste: false, ultimoBackup: 0 },
};

export const S = structuredClone(PREDEFINITI);

export async function caricaStato() {
  for (const k of Object.keys(PREDEFINITI)) {
    S[k] = { ...structuredClone(PREDEFINITI[k]), ...(await leggi(k)) };
  }
}

export async function salva(chiave) {
  try {
    await scrivi(chiave, structuredClone(S[chiave]));
    return true;
  } catch {
    avviso('Non riesco a salvare sul telefono. Controlla lo spazio libero.', 'errore');
    return false;
  }
}
