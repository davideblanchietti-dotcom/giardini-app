// Impostazioni tenute in memoria e salvate sul telefono a ogni modifica.
import { leggi, scrivi } from './db.js';
import { avviso } from './util.js';

export const PREDEFINITI = {
  azienda: { ragione: '', piva: '', cf: '', indirizzo: '', cap: '', comune: 'Torino', provincia: 'TO', telefono: '', email: '', pec: '', iban: '' },
  immagini: { logo: '', intestazione: '', sfondo: '' },
  carta: { modo: 'componi', posizione: 'sinistra', insegna: 'Intelligenza Naturale', sotto: '', colore: '#14452f', accento: '#d9a514', pie: '', margineAlto: 50, margineBasso: 30 },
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
    testo_idraulico: '',
    testo_idrogeologico: '',
  },
  solleciti: {
    giorni1: 10, giorni2: 20, giorni3: 30, // dalla data della fattura
    // [nome], [numero], [data] e [importo] li compila l'app.
    testo1: 'Buongiorno [nome], spero che sia soddisfatto del lavoro in giardino! Le scrivo solo per ricordarle la fattura n. [numero] del [data], di [importo]. Se ha già provveduto, non tenga conto di questo messaggio. Grazie e a presto!',
    testo2: "Buongiorno [nome], torno a scriverle per la fattura n. [numero] del [data], di [importo], che mi risulta ancora da saldare. Forse le è sfuggita: quando ha un momento, può controllare? Se le serve di nuovo la fattura o l'IBAN, glieli mando volentieri. Grazie!",
    testo3: "Buongiorno [nome], nonostante i precedenti promemoria, la fattura n. [numero] del [data], di [importo], risulta ancora non pagata. Le chiedo di saldarla entro 7 giorni da questo messaggio, oppure di contattarmi subito se c'è un problema. Se ha già pagato, mi mandi per favore la ricevuta del bonifico. Cordiali saluti.",
  },
  meteoStato: { bollettino: null, bollettinoLetto: 0, bollettinoErrore: false, previsioni: {}, avvisati: {} }, // ultimi dati scaricati: fuori dal backup
  giro: { punto: '', inizio: '08:00', ore: 8 }, // punto: "lat,lon" di partenza, vuoto per usare l'indirizzo dell'azienda
  // Potature e abbattimenti: minimoCestello in ore, carico in m³ per viaggio, tempi 100 = quelli stimati dall'app.
  arbo: { imprevisti: 10, tempi: 100, minimoCestello: 4, viaggioCestello: true, carico: 6 },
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
