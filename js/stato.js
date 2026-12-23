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
  meteo: {
    gelo: -5, caldo: 34, pioggia: 30, neve: 3, vento: 40, // da quali valori avvisare i clienti
    // Consigli nel messaggio al cliente, modificabili nell'app.
    testo_neve: 'Attenzione al carico della neve sulle piante: potrebbe causare rotture o cedimenti.',
    testo_vento: 'Attenzione al vento forte: potrebbe causare la rottura di rami o piante.',
    testo_caldo: 'Attenzione al caldo intenso: si assicuri che le piante e il prato abbiano sufficiente irrigazione.',
    testo_pioggia: 'Attenzione alle forti piogge previste: sospenda le irrigazioni e faccia attenzione a eventuali smottamenti o ristagni.',
    testo_gelo: "Attenzione al gelo: ripari i vasi e le piante delicate e svuoti l'impianto di irrigazione, se è ancora in funzione.",
    testo_temporali: 'Attenzione ai temporali: metta al riparo vasi e arredi leggeri e non sosti sotto gli alberi.',
    testo_idraulico: 'Attenzione al rischio di piene: stia lontano da fiumi e torrenti e segua le indicazioni del Comune.',
    testo_idrogeologico: 'Attenzione a possibili frane e allagamenti: eviti le zone in pendenza e segua le indicazioni del Comune.',
  },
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
