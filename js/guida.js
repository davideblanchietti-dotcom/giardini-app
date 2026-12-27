import { S, salva } from './stato.js';
import { vociListino } from './db.js';
import { vistaDati, vistaCarta, vistaCondizioni, vistaGemini } from './impostazioni.js';
import { ripristina } from './backup.js';
import { listinoVuoto } from './listino.js';
import { $, esc, finestra, VERSIONE } from './util.js';

const TOUR = [
  ['Home', 'Qui vedi cosa manca per completare la configurazione e se è ora di fare un backup. Da qui apri anche l\'archivio dei preventivi, le fatture e il quaderno di campagna, e organizzi il giro dei lavori del giorno, vedi i lavori periodici da fare, stimi potature e abbattimenti, scrivi i rapportini per i clienti e controlli le fatture da sollecitare e i clienti da avvisare per il meteo.'],
  ['Cantieri', 'Un cantiere per ogni sopralluogo: cliente, foto con le misure, rischi e riepilogo dei lavori. Da qui crei render e preventivi.'],
  ['Piante', 'Il catalogo con i filtri, le piante che aggiungi tu e l\'elenco dei vivai.'],
  ['Listino', 'Manodopera, mezzi, materiali e piante. Per ogni voce scrivi quanto costa a te: il prezzo al cliente lo calcola l\'app.'],
  ['Azienda', 'I tuoi dati, il logo, la carta intestata, le condizioni di vendita, la chiave per i render, il backup e la guida, da cui puoi rivedere questo giro.'],
];

export function tour() {
  S.app.tour = true; // subito, così non riparte se si cambia schermata mentre è aperto
  salva('app');
  let i = 0;
  const d = finestra('<div id="passo"></div>');
  const mostra = () => {
    $('#passo', d).innerHTML = `<p class="aiuto">${i + 1} di ${TOUR.length}</p><h2>${TOUR[i][0]}</h2><p>${TOUR[i][1]}</p>
      <div class="azioni"><button class="secondario" data-chiudi>Salta</button><button id="oltre">${i < TOUR.length - 1 ? 'Avanti' : 'Ho capito'}</button></div>`;
    document.querySelectorAll('#menu a').forEach((a, n) => a.classList.toggle('evidenza', n === i));
    $('#oltre', d).onclick = () => { if (++i < TOUR.length) mostra(); else d.close(); };
    $('#oltre', d).focus();
  };
  d.classList.add('basso');
  d.addEventListener('close', () => {
    document.querySelectorAll('#menu a').forEach(a => a.classList.remove('evidenza'));
  });
  mostra();
}

const MANUALE = [
  ['Installare l\'app', 'Apri l\'app con Chrome, tocca il menu con i tre puntini e scegli "Aggiungi a schermata Home", poi "Installa". Dopo la prima apertura funziona anche senza rete.'],
  ['Fare un sopralluogo', 'In Cantieri tocca "Nuovo sopralluogo" e scrivi il nome del cliente. Poi scatta le foto: ognuna si salva da sola nel cantiere.'],
  ['Disegnare sulla foto', 'Apri una foto e tocca "Area" per prato, aiuola o patio, oppure "Linea" per siepe, bordura o vialetto. Tocca gli angoli uno per volta e premi "Fatto". I punti si possono trascinare. Con due dita ingrandisci.'],
  ['Inserire le misure', 'Le misure le prendi tu con il metro: la foto non basta per calcolarle. Scrivi lunghezza e larghezza e l\'app calcola la superficie. Se la forma è irregolare scegli "Altra forma" e scrivi i metri quadri.'],
  ['Stessa zona in due foto', 'Se disegni due volte lo stesso prato, nella seconda foto spunta "Già misurata in un\'altra foto": così non viene contato due volte.'],
  ['Creare un render', 'Apri il cantiere e tocca "Crea un render". Prima disegna le zone e scegli piante e materiali: il render usa quelli. Prova con la bozza veloce, che costa pochi centesimi, e fai la versione finale quando il risultato ti piace.'],
  ['Correggere un render', 'Apri il render, scrivi che cosa cambiare con parole semplici, per esempio "togli la siepe a sinistra", e tocca "Applica la correzione". Ogni correzione è un nuovo render e ha un costo. Quello di prima resta.'],
  ['Fare un fotomontaggio a mano', 'Funziona anche senza rete e senza chiave. Dalla pagina del render tocca "Fotomontaggio a mano", aggiungi le piante e trascinale. Le piante sono disegni, quindi il risultato è meno realistico di un render.'],
  ['Fare un preventivo', 'Apri il cantiere e tocca "Crea il preventivo". L\'app usa le zone misurate, i materiali e le piante scelti e i prezzi del listino, e stima la manodopera. Tocca una voce per cambiarla. Le voci "Da completare" non hanno ancora quantità o prezzo.'],
  ['Inviare il preventivo', 'Tocca "Prepara il PDF", controlla le pagine e poi "Invia": scegli WhatsApp o la posta. Il preventivo passa da solo a "Inviato". Con "Scarica in Word" ottieni un file da modificare al computer.'],
  ['Numeri dei preventivi', 'Il numero cresce da solo e riparte da 1 ogni anno. Se hai già fatto preventivi altrove, cambia il numero del primo in "Numero, data e cliente": i successivi continuano da lì.'],
  ['Correggere la stima della manodopera', 'In Azienda, "Prezzi e condizioni", apri "Ore di lavoro per i preventivi" e scrivi quante ore ti servono per un metro quadro o un metro. Vale per i nuovi preventivi.'],
  ['Stimare potature e abbattimenti', 'Dalla Home apri "Potature e abbattimenti" e tocca "Nuova stima", oppure fallo dal cantiere. Aggiungi le piante con altezza, circonferenza del tronco a 1,30 m da terra e lavoro da fare. L\'app calcola ore, mezzi, ramaglie e strada, confronta cestello e treeclimbing e ti dice quale costa meno. Controlla le ore, poi tocca "Crea il preventivo".'],
  ['Rendere affidabile la stima sugli alberi', 'I tempi di partenza sono indicativi. Se per una pianta sai già quanto ci vuole, scrivi le ore nella sua scheda: valgono al posto del calcolo. Se vedi che ci metti sempre di più o di meno, apri "Costi e regole" e cambia "Tempi": 120 vuol dire il 20% in più. Lì trovi anche i costi di treeclimber e cestello, e la tabella con i prezzi per altezza accanto a quelli di mercato.'],
  ['Misurare l\'altezza di un albero', 'Misura la tua ombra e quella dell\'albero nello stesso momento. L\'altezza dell\'albero è l\'ombra dell\'albero divisa per la tua ombra, per la tua altezza. Se il terreno è in pendenza il risultato è meno preciso.'],
  ['Inviare una fattura', 'Fai la fattura con Aruba e scarica il PDF sul telefono. Poi dalla Home apri "Fatture e solleciti", tocca "Aggiungi una fattura", scegli il PDF e scrivi cliente, numero, importo e scadenza. Tocca "Invia la fattura", controlla le pagine e poi "Invia": scegli WhatsApp o la posta. Al fisco la fattura la trasmette Aruba: da qui parte solo la copia per il cliente.'],
  ['Sollecitare chi non ha pagato', 'Quando un cliente paga, apri la fattura e tocca "Segna come pagata". Se non paga, la fattura compare in Home dopo 10, 20 e 30 giorni dalla sua data: i primi due solleciti sono amichevoli, il terzo è più deciso. Se la scadenza arriva dopo i primi 10 giorni, si conta dalla scadenza. Controlla il conto, tocca "Prepara il sollecito" e poi "WhatsApp". Il testo è suggerito in base ai giorni passati, ma scegli tu quale usare e puoi correggerlo, per esempio per dare del tu. Niente parte da solo. Se il cliente ti chiede tempo, tocca "Aspetta altri 7 giorni". In fondo alle fatture, "Solleciti" ti fa cambiare i giorni e i testi.'],
  ['Scrivere un rapportino', 'Dalla Home apri "Rapportini", scegli "Cantieri" o "Manutenzioni" e tocca "Nuovo rapportino", oppure fallo dal cantiere. Scrivi il lavoro eseguito, un lavoro per riga: nelle manutenzioni quelli già segnati "Fatto" quel giorno ci sono già. Nei cantieri sposta la barra per indicare a che percentuale sei, nelle manutenzioni scegli se il lavoro è finito o da completare. Puoi aggiungere le foto. Anche quando segni "Fatto" un lavoro periodico puoi toccare "Prepara il rapportino per il cliente".'],
  ['Mandare il rapportino al cliente', 'Con "Prepara il PDF" ottieni il rapportino sulla tua carta intestata, con le foto: tocca "Invia" e scegli WhatsApp o la posta, poi il contatto. Con "Scrivi un messaggio" mandi solo il testo, che puoi correggere, e la chat o l\'email si aprono già sul cliente. Puoi usare tutti e due. Se poi non l\'hai mandato davvero, tocca "Non l\'ho inviato".'],
  ['Ricordarsi i lavori periodici', 'Dalla Home apri "Lavori periodici" e tocca "Aggiungi un lavoro", oppure fallo dal cantiere. Scegli ogni quante settimane, con i mesi di inizio e fine stagione, oppure in quali mesi dell\'anno. Quando hai finito il lavoro tocca "Fatto": la prossima data si calcola dal giorno in cui l\'hai fatto. Se piove, apri il lavoro e tocca "Rimanda di 7 giorni".'],
  ['Organizzare il giro della giornata', 'Dalla Home apri "Giro dei lavori", scegli il giorno e tocca "Proponi il giro". L\'app prende i lavori periodici in ritardo o in scadenza nei 7 giorni dopo quel giorno, aggiunge quelli vicini finché bastano le ore e li mette nell\'ordine con meno strada. Con "Aggiungi un lavoro" metti anche un lavoro singolo, per esempio da un preventivo accettato. Se preferisci un altro ordine usa "Prima" e "Dopo". Se piove, tocca "Sposta a un altro giorno i lavori non fatti".'],
  ['Avere distanze e tempi giusti', 'Se di un cantiere l\'app conosce solo il comune, la distanza è approssimata. Quando sei dal cliente apri il cantiere, vai in "Cliente e note" e tocca "Sono qui: salva la posizione". Basta una volta. Scrivi anche quanto dura ogni lavoro: finché non lo fai l\'app usa una durata di partenza. Partenza, inizio e ore al giorno si cambiano in fondo al giro. Per il percorso vero, con il traffico, tocca "Apri il percorso in Google Maps" o "Naviga".'],
  ['Farsi avvisare dal telefono', 'L\'app chiusa non può avvisarti, il calendario sì. In "Lavori periodici" tocca "Avvisami ogni lunedì mattina" e salva l\'evento in Google Calendar, controllando che si ripeta ogni settimana. Puoi mettere nel calendario anche la data di un singolo lavoro. Se poi la data cambia nell\'app, nel calendario va corretta a mano.'],
  ['Tenere il quaderno di campagna', 'Dalla Home apri "Quaderno di campagna" e tocca "Segna un trattamento", oppure fallo dal cantiere. Bastano luogo, prodotto e quantità. Poi completa numero di registrazione, piante, superficie e avversità, che il registro richiede. Segna ogni trattamento entro 30 giorni e conserva il registro per almeno tre anni.'],
  ['Scaricare il quaderno di campagna', 'In fondo al quaderno scegli PDF, da stampare e firmare, oppure Excel. Con i filtri scarichi un solo anno o un solo cliente. Trovi il file nei Download.'],
  ['Avvisare i clienti per il meteo', 'Dalla Home apri "Allerte meteo". L\'app controlla i comuni dei tuoi cantieri e ti mostra chi avvisare: le allerte ufficiali della Protezione Civile e, separate, le previsioni. Per ogni cliente vedi temperature, pioggia, neve e vento di tre giorni. Tocca "WhatsApp": il messaggio è già scritto e basta inviarlo. L\'app controlla solo quando la apri, quindi nei giorni a rischio aprila dopo le 16, quando di norma esce il bollettino.'],
  ['Scegliere chi avvisare', 'Nel cantiere, in "Cliente e note", controlla telefono e comune. Se un cliente non vuole avvisi, togli la spunta "Avvisa questo cliente per il meteo". In fondo ad "Allerte meteo" tocca "Soglie e testi" per cambiare i valori di gelo, caldo, pioggia, neve e vento e i consigli scritti nei messaggi.'],
  ['Scegliere le piante', 'In Piante filtra per uso, esposizione, altezza e altro. Apri una scheda e tocca "Aggiungi al listino" per metterla tra i materiali che scegli nelle zone delle foto. Il prezzo indicativo è una stima: correggilo con quello del vivaio.'],
  ['Aggiungere una tua pianta', 'In Piante tocca "Tua pianta". Basta il nome, il resto serve per i filtri. Puoi aggiungere anche la foto, la disponibilità e il vivaio dove la trovi.'],
  ['Tenere aggiornati i vivai', 'In Piante tocca "Vivai". Puoi correggere i contatti, scrivere note come sconti e orari, aggiungere vivai o toglierli.'],
  ['Mettere i prezzi giusti', 'Nel listino tocca una voce, scrivi il costo che paghi tu senza IVA e salva. L\'etichetta "Da verificare" sparisce. Il prezzo al cliente è il costo più il ricarico.'],
  ['Come funziona il ricarico', 'Il ricarico generale e quello per le piante si impostano in Azienda, "Prezzi e condizioni". Se una voce ha un ricarico suo, vale quello. Il cliente non vede mai la percentuale.'],
  ['Alzare o abbassare tutti i prezzi', 'In fondo al listino tocca "Alza o abbassa i prezzi", scegli la categoria e la percentuale. Vedi il risultato prima di confermare e puoi tornare indietro subito dopo.'],
  ['Usare Excel', 'Esporta il listino, modifica i prezzi al computer senza toccare la colonna "Codice", poi importa il file. Prima di confermare vedi quante voci sono pronte e quali righe sono state scartate.'],
  ['Importare un tuo listino', 'Va bene un file .xlsx o .csv con almeno il nome della voce e il costo. L\'app prova a riconoscere le colonne e tu puoi correggerle.'],
  ['La banda in alto sui preventivi', 'In Azienda, "Carta intestata", scrivi la riga grande (insegna o motto) e la riga sotto. Appare in alto sulla prima pagina, in PDF e in Word, con il logo a sinistra e il colore principale che scegli.'],
  ['Usare la propria carta intestata', 'In Azienda, "Carta intestata", scegli "Usa il mio modello" e carica un PDF o un\'immagine. Regola lo spazio in alto e in basso finché il testo non copre la tua grafica.'],
  ['Fare il backup', 'In Azienda, "Backup e ripristino", crea il file e copialo su Google Drive o sul computer. Per passare a un altro telefono, installa l\'app lì e ripristina il file. Il file contiene anche cantieri, foto, fatture, rapportini, lavori periodici, giri, potature e abbattimenti e quaderno di campagna, quindi può essere grande. La chiave Gemini va reinserita.'],
];

export function vistaGuida(el) {
  el.innerHTML = `<h1>Guida</h1>${MANUALE.map(([t, x]) => `<details><summary>${esc(t)}</summary><p>${esc(x)}</p></details>`).join('')}
    <button class="secondario largo" id="tour">Rivedi il giro dell'app</button><p class="aiuto">Versione ${VERSIONE}</p>`;
  $('#tour', el).onclick = tour;
}

// Primo avvio: le stesse schermate delle impostazioni, una alla volta.
const PASSI = [null, vistaDati, vistaCarta, vistaCondizioni, async (el, avanti) => {
  const n = (await vociListino()).length;
  if (n) el.innerHTML = `<h1>Listino</h1><p class="nota verde">Il listino contiene ${n} voci. I prezzi li correggi quando vuoi dalla sezione Listino.</p>`;
  else listinoVuoto(el, avanti);
}, vistaGemini];

export async function primoAvvio(el, fine) {
  const p = S.app.passo;
  const vai = async n => { S.app.passo = n; await salva('app'); scrollTo(0, 0); primoAvvio(el, fine); };
  if (!p) {
    el.innerHTML = `<div class="benvenuto"><h1>Prepariamo la tua app</h1>
      <p>Cinque passaggi: dati azienda, carta intestata, condizioni, listino e chiave per i render. Puoi saltarli e completarli dopo.</p>
      <button class="largo" id="via">Comincia</button><button class="secondario largo" id="ho">Ho già un backup</button></div>`;
    $('#via', el).onclick = () => vai(1);
    $('#ho', el).onclick = async () => { if (await ripristina()) fine(); };
    return;
  }
  el.innerHTML = `<div class="avanzamento" role="progressbar" aria-label="Configurazione" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${p}"><i style="width:${p * 20}%"></i></div>
    <p class="aiuto">Passaggio ${p} di 5</p><div id="contenuto"></div>
    <div class="azioni fisse"><button class="secondario" id="dietro">Indietro</button><button id="oltre">${p < 5 ? 'Avanti' : 'Fine'}</button></div>`;
  const avanti = async () => { if (p < 5) return vai(p + 1); S.app.avviata = true; await salva('app'); fine(); };
  await PASSI[p]($('#contenuto', el), () => vai(p));
  $('#dietro', el).onclick = () => vai(p - 1);
  $('#oltre', el).onclick = avanti;
}
