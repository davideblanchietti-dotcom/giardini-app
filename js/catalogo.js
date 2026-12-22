// Catalogo iniziale di piante e vivai. Qui ci sono solo dati pubblici: prezzi, note e piante di chi usa l'app restano sul telefono.
//
// Zona, altezza, luce, foglia, manutenzione, siccità, fioritura e tossicità vengono dalle schede del
// North Carolina Extension Gardener Plant Toolbox (NC State University), consultate a dicembre 2026.
// Usi e prezzi sono indicazioni di chi ha preparato l'app: i prezzi sono stime da verificare.
export const FONTE_PIANTE = 'North Carolina Extension Gardener Plant Toolbox, NC State University';
export const linkFonte = p => p.fonte ? `https://plants.ces.ncsu.edu/plants/${p.fonte}/` : '';

export const USI = { siepe: 'Siepe', bordura: 'Bordura', tappezzante: 'Tappezzante', arbusto: 'Arbusto', albero: 'Albero', rampicante: 'Rampicante' };
export const LUCE = { sole: 'Sole', mezzombra: "Mezz'ombra", ombra: 'Ombra' };
export const FOGLIA = { sempreverde: 'Sempreverde', semi: 'Semi-sempreverde', caduca: 'Caduca' };
export const CURA = { bassa: 'Bassa', media: 'Media', alta: 'Alta' };

const U = { s: 'siepe', b: 'bordura', t: 'tappezzante', a: 'arbusto', A: 'albero', r: 'rampicante' };
const L = { S: 'sole', M: 'mezzombra', O: 'ombra' };
const F = { S: 'sempreverde', E: 'semi', C: 'caduca' };
const C = { b: 'bassa', m: 'media', a: 'alta', '-': '' };

// fonte | nome | botanico | usi | luce | foglia | altezza min-max (m) | manutenzione | siccità | zone | fiori | tossica | formato e prezzo stimato
const PIANTE = `
prunus-laurocerasus|Lauroceraso|Prunus laurocerasus|s|SMO|S|3-6|-|1|6a-8b|bianchi, primavera|1|100-125 cm;14
photinia-x-fraseri|Fotinia|Photinia × fraseri|sa|SM|S|3-6|m|1|7a-9b|bianchi, primavera||100-125 cm;14
carpinus-betulus|Carpino bianco|Carpinus betulus|sA|SM|C|12-18|b|1|4a-8b|amenti giallo-verdi, primavera||125-150 cm;12
buxus-sempervirens|Bosso|Buxus sempervirens|sb|SM|S|1.5-6|m|1|5a-8b|giallo crema, primavera|1|30-40 cm;9
taxus-baccata|Tasso|Taxus baccata|sA|SM|S|9-18|b||6a-7b||1|60-80 cm;25
viburnum-tinus|Viburno tino|Viburnum tinus|sa|SM|S|1.8-3.7|b|1|8a-10b|bianchi da boccioli rosa, fine inverno||60-80 cm;13
pyracantha-coccinea|Agazzino|Pyracantha coccinea|sa|SM|S|1.8-5.5|b|1|6a-9b|bianchi, primavera||80-100 cm;10
nandina-domestica|Bambù sacro|Nandina domestica|ab|SM|S|0.9-2.4|a|1|6a-9b|bianchi, tarda primavera|1|vaso 18;12
ilex-aquifolium|Agrifoglio|Ilex aquifolium|sA|SM|S|9-15|m||7a-8b|bianchi, primavera|1|60-80 cm;20
euonymus-japonicus|Evonimo giapponese|Euonymus japonicus|sb|SM|S|3-4.6|b|1|6a-9b|poco vistosi, primavera-estate|1|40-60 cm;8
hydrangea-macrophylla|Ortensia|Hydrangea macrophylla|a|MO|C|0.9-1.8|b||6a-11b|bianchi, rosa, blu o viola, estate|1|vaso 24;15
hydrangea-paniculata|Ortensia paniculata|Hydrangea paniculata|a|SM|C|2.4-7.6|m||3a-8b|bianco crema, estate-autunno|1|vaso 24;18
hydrangea-quercifolia|Ortensia a foglia di quercia|Hydrangea quercifolia|a|SM|C|1.2-2.4|b|1|5a-9b|bianco crema, tarda primavera-estate|1|vaso 24;20
camellia-japonica|Camelia|Camellia japonica|a|M|S|3-4|a||7a-9b|bianchi, rosa o rossi, fine inverno||60-80 cm;25
spiraea-japonica|Spirea giapponese|Spiraea japonica|ab|SM|C|1.2-1.8|a|1|3a-8b|rosa, giugno-luglio||vaso 18;8
forsythia-x-intermedia|Forsizia|Forsythia × intermedia|as|SM|C|2.4-3|b|1|5a-8b|gialli, primavera||80-100 cm;10
hibiscus-syriacus|Ibisco|Hibiscus syriacus|as|SM|C|2.4-3.7|a|1|5a-9b|rosa, viola o bianchi, estate||80-100 cm;14
abelia-x-grandiflora|Abelia|Abelia × grandiflora|sab|SM|E|0.8-2.4|b|1|6a-9b|bianco-rosa, tarda primavera-autunno||40-60 cm;9
cornus-alba|Corniolo bianco|Cornus alba|a|SM|C|2.4-3|b||3a-7b|bianco crema, maggio-giugno||80-100 cm;12
weigela-florida|Weigelia|Weigela florida|a|SM|C|1.8-3|b||4a-8b|rosa, rossi o bianchi, primavera-estate||60-80 cm;11
rosa-rugosa|Rosa rugosa|Rosa rugosa|ab|S|C|1.2-1.8|a|1|2a-7b|rosa o bianchi, maggio-luglio||vaso 18;9
lavandula-angustifolia|Lavanda|Lavandula angustifolia|b|SM|S|0.3-0.6|b|1|5a-9b|viola, rosa o bianchi, estate|1|vaso 14;3.5
salvia-nemorosa|Salvia nemorosa|Salvia nemorosa|b|SM|C|0.5-0.9|b|1|4a-8b|blu-viola, giugno-settembre||vaso 14;4
hosta|Hosta|Hosta|bt|MO|C|0.1-0.8|b||3a-9b|bianchi o lavanda, estate|1|vaso 16;7
hemerocallis|Emerocallide|Hemerocallis|b|SM|C|0.3-0.9|b|1|3a-9b|gialli, arancio, rosa o rossi, primavera-estate|1|vaso 16;6
pennisetum-alopecuroides|Pennisetum|Pennisetum alopecuroides|b|SM|C|0.6-1.8|a|1|6a-9b|spighe crema o rosate, estate-autunno||vaso 18;7
miscanthus-sinensis|Miscanto|Miscanthus sinensis|b|SM|C|1.2-3.7|a|1|5a-9b|pannocchie argentate, estate-autunno||vaso 18;9
echinacea-purpurea|Echinacea|Echinacea purpurea|b|SM|C|0.9-1.2|b|1|3a-8b|rosa porpora, giugno-agosto||vaso 14;4.5
nepeta-x-faassenii|Nepeta|Nepeta × faassenii|bt|SM|C|0.4-0.6|b|1|5a-9b|blu-lavanda, primavera-estate||vaso 14;4
heuchera|Heuchera|Heuchera|b|SM|E|0.15-0.5|m||3a-9b|bianchi, rosa o rossi, estate||vaso 14;6
hylotelephium-spectabile|Sedum spettabile|Hylotelephium spectabile|b|SM|C|0.3-0.6|b|1|4a-9b|rosa, estate-autunno|1|vaso 14;4
vinca-minor|Pervinca|Vinca minor|t|SM|S|0.08-0.15|a|1|4a-9b|blu-lavanda, primavera-estate||vaso 9;2
pachysandra-terminalis|Pachisandra|Pachysandra terminalis|t|MO|S|0.15-0.3|b|1|4a-9b|bianchi, primavera||vaso 9;2.5
ajuga-reptans|Ajuga|Ajuga reptans|t|SMO|E|0.15-0.3|m||3a-10b|blu-viola, primavera-estate||vaso 9;2.5
hedera-helix|Edera|Hedera helix|rt|SMO|S|6-24|a|1|4a-13b|giallo-verdi, estate-autunno|1|vaso 14;5
cotoneaster-dammeri|Cotognastro tappezzante|Cotoneaster dammeri|t|SM|E|0.3-0.3|m|1|5a-8b|bianchi, tarda primavera||vaso 14;4
hypericum-calycinum|Iperico|Hypericum calycinum|t|SM|E|0.3-0.45|b|1|5a-10b|gialli, estate|1|vaso 14;4
thymus-serpyllum|Timo serpillo|Thymus serpyllum|t|S|E|0.05-0.08|b|1|4a-9b|rosa-viola, giugno-settembre||vaso 9;2.5
juniperus-horizontalis|Ginepro strisciante|Juniperus horizontalis|t|S|S|0.15-0.45|b|1|3a-9b|||30-40 cm;8
acer-palmatum|Acero giapponese|Acer palmatum|A|M|C|4.6-7.6|a||5a-8b|rosso-porpora, primavera||100-125 cm;65
lagerstroemia-indica|Lagerstroemia|Lagerstroemia indica|Aa|S|C|1.8-9|m|1|6a-9b|rosa, viola, rossi o bianchi, luglio-settembre||circonferenza 12-14;130
betula-pendula|Betulla|Betula pendula|A|SM|C|9-15|a|1|2-7|amenti, inizio primavera||circonferenza 12-14;95
acer-campestre|Acero campestre|Acer campestre|As|SM|C|7.6-10.7|b|1|5a-8b|verdi, primavera||circonferenza 12-14;90
magnolia-grandiflora|Magnolia sempreverde|Magnolia grandiflora|A|SM|S|18-24|a||6a-10b|bianco crema, maggio-giugno||175-200 cm;120
magnolia-x-soulangeana|Magnolia da fiore|Magnolia × soulangeana|A|SM|C|4.6-10|-||4a-9b|bianchi e rosa-porpora, primavera||125-150 cm;60
cercis-siliquastrum|Albero di Giuda|Cercis siliquastrum|A|SM|C|4.6-7.6|b|1|6a-9b|rosa-magenta, marzo-aprile||150-175 cm;50
liquidambar-styraciflua|Liquidambar|Liquidambar styraciflua|A|SM|C|18-30|b|1|5a-9b|poco vistosi, aprile-maggio||circonferenza 12-14;120
tilia-cordata|Tiglio selvatico|Tilia cordata|A|SM|C|15-18|b||3b-7b|crema, giugno-luglio||circonferenza 12-14;110
prunus-serrulata|Ciliegio da fiore|Prunus serrulata|A|SM|C|4.6-7.6|b||5a-8b|bianchi o rosa, marzo-aprile|1|circonferenza 12-14;110
ginkgo-biloba|Ginkgo|Ginkgo biloba|A|S|C|15-24|m|1|3a-9b|poco vistosi, primavera|1|circonferenza 12-14;150
trachelospermum-jasminoides|Falso gelsomino|Trachelospermum jasminoides|rt|SM|S|0.9-6|m|1|8a-10b|bianco crema, primavera||150-175 cm;16
wisteria-sinensis|Glicine|Wisteria sinensis|r|SM|C|3-7.6|a|1|5a-8b|blu-viola o bianchi, primavera|1|150-175 cm;22
clematis|Clematide|Clematis|r|SM|C|0.3-5.5|m||3a-9b|molti colori, primavera-autunno|1|60-80 cm;14
parthenocissus-tricuspidata|Vite americana|Parthenocissus tricuspidata|r|SM|C|9-18|b|1|4a-8b|verdastri, primavera-estate||100-125 cm;12
jasminum-nudiflorum|Gelsomino d'inverno|Jasminum nudiflorum|ra|SM|C|1.2-4.6|b|1|6a-10b|gialli, gennaio-febbraio||80-100 cm;10
hydrangea-petiolaris|Ortensia rampicante|Hydrangea petiolaris|r|MO|C|9-18|b|1|4a-8b|bianchi, inizio-metà estate|1|60-80 cm;20
`;

// Foto da iNaturalist Open Data, ritagliate e ridotte: pianta | numero della foto | autore | licenza (by: CC BY 4.0, vuoto: CC0)
const FOTO = Object.fromEntries(`
prunus-laurocerasus|279020392|Lauren Ware|by
photinia-x-fraseri|163145310|Jaime González|by
carpinus-betulus|123851060|Donald Davesne|by
buxus-sempervirens|302086422|Justin|
taxus-baccata|54881914|Stephen James McWilliam|
viburnum-tinus|252242411|Zoe Coombes|by
pyracantha-coccinea|97774522|Natasha Haggard|by
nandina-domestica|200686015|Dave Richardson|by
ilex-aquifolium|29558048|Harry Podschwit|by
euonymus-japonicus|114517045|Stephen James McWilliam|
hydrangea-macrophylla|192966393|safiyyah hattas|by
hydrangea-paniculata|307019999|Светлана Князева|by
hydrangea-quercifolia|76368949|Evelyn Davis|by
camellia-japonica|258046965|Ellen Bidulka|by
spiraea-japonica|160041145|Yves Bas|by
forsythia-x-intermedia|119020420|jay simpson|by
hibiscus-syriacus|316408841|Joseph Thompson|by
abelia-x-grandiflora|280247823|donwerth-chikamatsu|by
cornus-alba|117928739|Pavel Kacl|by
weigela-florida|197956010|Karim Haddad|by
rosa-rugosa|237370999|Dr. Sven Gippner|by
lavandula-angustifolia|302853334|Shirley Morrison|
salvia-nemorosa|209318462|Jonathan Hughes|
hosta|19804133|Nina Filippova|by
hemerocallis|142768645|Scott Pruitt|by
pennisetum-alopecuroides|243496228|Takaaki Hattori|by
miscanthus-sinensis|177544442|葉子|
echinacea-purpurea|147048036|hawkbander|by
nepeta-x-faassenii|280776966|aleconinaturalist|by
heuchera|272385116|Barb Hauck-Mah|
hylotelephium-spectabile|318268279|Juvia Heuchert|by
vinca-minor|266078521|Sandy Wolkenberg|by
pachysandra-terminalis|174028590|Andrew Conboy|by
ajuga-reptans|66688242|John Brown|
hedera-helix|97998696|Andrew GottWorth|by
cotoneaster-dammeri|299941271|Drew Hillier|
hypericum-calycinum|210098813|mteeter|by
thymus-serpyllum|83583996|Jens-Christian Svenning|by
juniperus-horizontalis|290040476|John Gaskin|
acer-palmatum|249644969|Samuele Papeschi|by
lagerstroemia-indica|155069261|Neli Kanonerova|by
betula-pendula|277464680|pete_gateley|
acer-campestre|191516551|Steven Cross|
magnolia-grandiflora|81489679|Luke Wildfire|by
magnolia-x-soulangeana|183118932|Codrin Bucur|by
cercis-siliquastrum|71171187|janapar|by
liquidambar-styraciflua|163997641|Navin Sasikumar|by
tilia-cordata|42062739|aberkov|by
prunus-serrulata|15066105|Murielle Desrois|
ginkgo-biloba|40565117|Kim, Hyun-tae|by
trachelospermum-jasminoides|67978316|S. Zogg|
wisteria-sinensis|72887013|David Ashcroft|by
clematis|7513617|Ana Ka'ahanui|by
parthenocissus-tricuspidata|23116661|Crap Fou|by
jasminum-nudiflorum|251012093|Oisín|by
hydrangea-petiolaris|135973715|Rush A.|by
`.trim().split('\n').map(r => r.split('|')).map(([id, numero, autore, by]) => [id, { immagine: `img/piante/${id}.webp`, autore, by: !!by, origine: `https://www.inaturalist.org/photos/${numero}` }]));

export const CATALOGO = PIANTE.trim().split('\n').map(riga => {
  const [fonte, nome, botanico, usi, luce, foglia, alt, cura, secco, zone, fiori, tossica, stima] = riga.split('|');
  const [min, max] = alt.split('-').map(Number), [formato, prezzo] = stima.split(';');
  return { id: fonte, fonte, nome, botanico, usi: [...usi].map(x => U[x]), luce: [...luce].map(x => L[x]), foglia: F[foglia], min, max, cura: C[cura], secco: !!secco, zone, fiori, tossica: !!tossica, formato, stima: Number(prezzo), ...FOTO[fonte] };
});

// Torino e pianura: zone 7b-8a. Dice se una pianta è al limite.
export function climaTorino(zone) {
  const m = /^(\d+)([ab]?)-(\d+)([ab]?)$/.exec(zone || '');
  if (!m) return '';
  const v = (n, l, base) => +n * 2 + ((l || base) === 'b' ? 1 : 0);
  if (v(m[1], m[2], 'a') > 15) return 'Al limite del freddo: nelle zone più fredde (7b) mettila al riparo e proteggila d\'inverno.';
  if (v(m[3], m[4], 'b') < 16) return 'Al limite del caldo: nelle zone più miti (8a) può soffrire le estati afose.';
  return 'Adatta a Torino e alla pianura (zone 7b-8a).';
}

// Contatti raccolti a dicembre 2026. sicuro: true se letti sul sito del vivaio o di un ente turistico, altrimenti da una guida botanica.
const V = (id, nome, prov, indirizzo, telefono, sito, vende, fonte, sicuro) => ({ id, nome, prov, indirizzo, telefono, sito, vende, fonte, sicuro, email: '', note: '' });
const GUIDA = 'https://luoghi.italianbotanicalheritage.com/en/';
export const VIVAI = [
  V('chicco', 'Vivaio Chicco Alberto', 'TO', 'Strada Carignano 142, La Loggia (TO)', '338 4129568', 'https://vivaichiccoalberto.it/', 'Alberi, arbusti, siepi, conifere, rampicanti, rose, perenni, terricci', 'https://vivaichiccoalberto.it/', true),
  V('gonella', 'Vivaio Gonella Fabrizio', 'TO', 'Strada Castello di Mirafiori 60, Torino', '011 19854270', 'https://www.vivaigonella.com/', 'Piante ornamentali, siepi, frutti in vaso, aromatiche. Ingrosso e privati', 'https://www.vivaigonella.com/', true),
  V('saracco', 'Vivai Saracco', 'TO', 'Strada Torino 41 bis, Moncalieri (TO)', '011 645563', 'https://www.vivaisaracco.com/', 'Arbusti, conifere, perenni, agrumi, terricci, vasi e attrezzi', 'https://www.vivaisaracco.com/', true),
  V('sartorelli', 'Sartorelli Vivai Valpasano', 'TO', 'Strada Valle Pasano 135, Chieri (TO)', '011 9472751', 'https://www.vivaitorino.it/', 'Alberi, arbusti, rose, aromatiche, frutti, irrigazione, terricci', 'https://www.vivaitorino.it/contatti.htm', true),
  V('gardenland', 'Gardenland Giacomasso', 'TO', 'Via Chieri 59, Pino Torinese (TO)', '011 8111554', 'https://www.gardenlandgiacomasso.com/', 'Piante, arbusti, specie mediterranee, irrigazione', 'https://www.gardenlandgiacomasso.com/', true),
  V('fantino', 'Vivaio Contemporaneo Fratelli Fantino', 'TO', 'Strada Gassino Bardassano 2/B, Gassino Torinese (TO)', '339 6251502', 'https://vivaiocontemporaneofantino.it/', 'Siepi, arbusti, frutti, vasi e terricci. Solo su appuntamento', 'https://vivaiocontemporaneofantino.it/vivaio/', true),
  V('ronco', 'Vivai Ronco', 'TO', 'Via San Maurizio 161, Ciriè (TO)', '338 3907022', 'https://www.vivai.cirie.torino.it/', 'Piante da esterno, frutti, bonsai, terricci. Lunedì-sabato', 'https://www.vivai.cirie.torino.it/', true),
  V('viridea', 'Viridea Collegno', 'TO', 'Via Spagna 2/1, Collegno (TO)', '011 4536401', 'https://www.viridea.it/garden-center/collegno/', 'Garden center', 'https://www.viridea.it/garden-center/collegno/', true),
  V('commande', 'Vivai delle Commande', 'TO', 'Via Commande 4, frazione Tuninetti, Carmagnola (TO)', '320 0206744', 'http://www.peonie.it/', 'Peonie e hosta', 'https://turismotorino.org/visit/events/vivai-delle-commande-peonie-in-fiore-2026', true),
  V('buffa', 'Vivaio G&G Buffa', 'TO', 'Cascina Madonera 32, Poirino (TO)', '011 9430623', 'http://www.vivaiobuffa.com/', 'Peonie e anemoni giapponesi', GUIDA + '?p=35154', false),
  V('lusernese', 'Floricoltura Lusernese', 'TO', 'Via I Maggio 137, Luserna San Giovanni (TO)', '348 3328291', '', 'Aceri giapponesi, cornioli, frutti', GUIDA + '?p=34573', false),
  V('roagna', 'Vivai Roagna', 'CN', 'Via Castello 22/B, Canove di Govone (CN)', '0173 58639', 'https://www.vivairoagna.it/', 'Piante ornamentali, esemplari per il verde, frutti, noccioli', 'https://www.vivairoagna.it/azienda/i-vivai/', true),
  V('paesaggi', 'Paesaggi Garden Vivaio', 'CN', 'Via Savona 91, Cuneo', '0171 403803', 'http://www.paesaggivivai.it/', 'Piante da esterno e da interno, irrigazione', 'http://www.paesaggivivai.it/contact-us/', true),
  V('miretti', 'Miretti Vivai & Giardini', 'CN', 'Via Loreto 21/A, Busca (CN)', '0171 943203', 'http://www.mirettigiardini.com/', 'Alberi, arbusti, conifere, perenni, betulle, aceri', GUIDA + '?p=34756', false),
  V('gilli', 'Vivaio Fiorella Gilli', 'AT', "Strada Buttigliera 300, Villanova d'Asti (AT)", '0141 947562', 'http://www.fiorellagilli.it/', 'Alberi, arbusti e rampicanti insoliti, ortensie, clematidi', GUIDA + 'fiorella-grilli-nursery/', false),
  V('valleversa', 'Valleversa Vivai', 'AT', 'Frazione Portacomaro Stazione 174/B, Asti', '0141 296205', '', 'Perenni, alberi, rose, ortensie, clematidi e glicini', GUIDA + '?p=35080', false),
  V('pennone', 'Vivai Pennone', 'AL', 'Strada Acqui Cabanette 36, Alessandria', '0131 347805', 'http://www.vivaipennone.it/', 'Piante ornamentali, alto fusto, siepi, rose, perenni, frutti', 'http://www.vivaipennone.it/', true),
  V('capponi', 'Capponi Giardini', 'BI', 'Via Roma 57, Massazza (BI)', '0161 1852533', 'https://www.capponigiardini.com/vivaio', 'Grandi piante, arbusti, siepi, agrumi, ulivi', 'https://www.capponigiardini.com/vivaio', true),
  V('veimaro', 'Vivai Veimaro', 'BI', 'Via Amendola 486/A, Cossato (BI)', '345 0964579', 'http://www.vivaiveimaro.com/', 'Rose, ortensie, piccoli frutti', 'http://www.vivaiveimaro.com/', true),
  V('pozzo', 'Vivai Pozzo', 'BI', 'Frazione Montemaggiore 278, Cavaglià (BI)', '0161 96409', 'http://www.vivaipozzo.it/', 'Rose, ortensie, piante per giardini rocciosi', GUIDA + '?p=35134', false),
  V('florcoop', 'Flor-Coop Lago Maggiore', 'NO', 'Via per Meina 4, Nebbiuno (NO)', '0322 589755', 'https://www.florcoop.com/', 'Camelie, azalee, rododendri, aceri, ortensie, siepi', 'https://www.florcoop.com/', true),
  V('grandivivai', 'Grandi Vivai', 'VB', 'Via Piano Grande 15, Verbania Fondotoce (VB)', '0323 552412', 'https://www.grandivivai.it/', 'Azalee, camelie, rododendri. Ingrosso e garden center', 'https://www.grandivivai.it/', true),
];
