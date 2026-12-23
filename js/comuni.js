// Comuni del Piemonte: nome, provincia, coordinate del centro abitato, zone di allerta (posizione in ZONE).
// Nomi e confini: ISTAT via openpolis/geojson-italy (CC BY 4.0). Coordinate: GeoNames (CC BY 4.0).
// Zone: bollettino di criticità del Dipartimento della Protezione Civile (CC BY 4.0), dicembre 2026.
export const ZONE = ['Toce', 'Val Sesia, Cervo e Chiusella', 'Valli Orco, Lanzo e Sangone', 'Valli Susa, Chisone, Pellice e Po', 'Valli Varaita, Maira e Stura', 'Valle Tanaro', 'Belbo e Bormida', 'Scrivia', 'Pianura settentrionale', 'Pianura Torinese e Colline', 'Pianura Cuneese'];

const normale = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const COMUNI = `
Acceglio|CN|44.47|6.99|4
Acqui Terme|AL|44.68|8.47|6
Agliano Terme|AT|44.79|8.25|6
Agliè|TO|45.37|7.77|9
Agrate Conturbia|NO|45.68|8.56|8
Ailoche|BI|45.7|8.22|1
Airasca|TO|44.92|7.48|9
Aisone|CN|44.31|7.22|4
Ala di Stura|TO|45.31|7.3|2
Alagna Valsesia|VC|45.85|7.94|1
Alba|CN|44.7|8.03|5
Albano Vercellese|VC|45.43|8.38|8
Albaretto della Torre|CN|44.6|8.06|5
Albera Ligure|AL|44.7|9.07|7
Albiano d'Ivrea|TO|45.43|7.95|8
Albugnano|AT|45.08|7.97|9
Alessandria|AL|44.91|8.61|6
Alfiano Natta|AL|45.05|8.21|9
Alice Bel Colle|AL|44.73|8.45|6
Alice Castello|VC|45.37|8.07|8
Alluvioni Piovera|AL|44.96|8.74|6,8
Almese|TO|45.12|7.4|2,9
Alpette|TO|45.41|7.58|2
Alpignano|TO|45.09|7.52|9
Altavilla Monferrato|AL|44.99|8.38|6
Alto|CN|44.11|8.0|5
Alto Sermenza|VC|45.86|8.06|1
Alzano Scrivia|AL|45.02|8.88|7
Ameno|NO|45.79|8.44|0
Andezeno|TO|45.03|7.87|9
Andorno Micca|BI|45.61|8.06|1
Andrate|TO|45.53|7.88|1
Angrogna|TO|44.84|7.22|3
Antignano|AT|44.85|8.13|6
Antrona Schieranco|VB|46.06|8.11|0
Anzola d'Ossola|VB|45.99|8.35|0
Aramengo|AT|45.1|8.0|9
Arborio|VC|45.5|8.39|8
Argentera|CN|44.38|6.97|4
Arguello|CN|44.58|8.11|6
Arignano|TO|45.04|7.9|9
Arizzano|VB|45.96|8.58|0
Armeno|NO|45.82|8.45|0
Arola|VB|45.81|8.36|0
Arona|NO|45.76|8.56|8
Arquata Scrivia|AL|44.69|8.89|7
Asigliano Vercellese|VC|45.26|8.41|8
Asti|AT|44.9|8.21|6,9
Aurano|VB|46.0|8.59|0
Avigliana|TO|45.08|7.4|2,9
Avolasca|AL|44.8|8.97|7
Azeglio|TO|45.42|7.99|8
Azzano d'Asti|AT|44.87|8.27|6
Baceno|VB|46.26|8.32|0
Bagnasco|CN|44.3|8.05|5
Bagnolo Piemonte|CN|44.76|7.31|3,10
Bairo|TO|45.39|7.76|9
Balangero|TO|45.27|7.52|2,9
Baldichieri d'Asti|AT|44.91|8.09|9
Baldissero Canavese|TO|45.41|7.74|8
Baldissero d'Alba|CN|44.76|7.91|10
Baldissero Torinese|TO|45.07|7.81|9
Balme|TO|45.3|7.22|2
Balmuccia|VC|45.82|8.14|1
Balocco|VC|45.46|8.28|8
Balzola|AL|45.18|8.4|8
Banchette|TO|45.45|7.86|8
Bannio Anzino|VB|45.98|8.15|0
Barbania|TO|45.29|7.63|9
Barbaresco|CN|44.72|8.08|6
Bardonecchia|TO|45.07|6.7|3
Barengo|NO|45.58|8.51|8
Barge|CN|44.73|7.32|3,10
Barolo|CN|44.61|7.94|5
Barone Canavese|TO|45.33|7.87|9
Basaluzzo|AL|44.77|8.7|6
Bassignana|AL|45.0|8.73|8
Bastia Mondovì|CN|44.44|7.89|5
Battifollo|CN|44.32|8.01|5
Baveno|VB|45.91|8.5|0
Bee|VB|45.96|8.58|0
Beinasco|TO|45.02|7.59|9
Beinette|CN|44.36|7.64|5
Belforte Monferrato|AL|44.63|8.66|6
Belgirate|VB|45.84|8.57|0
Bellino|CN|44.58|7.02|4
Bellinzago Novarese|NO|45.57|8.64|8
Belvedere Langhe|CN|44.49|7.97|5
Belveglio|AT|44.83|8.33|6
Bene Vagienna|CN|44.54|7.83|5
Benevello|CN|44.63|8.11|6
Benna|BI|45.52|8.12|8
Bergamasco|AL|44.83|8.45|6
Bergolo|CN|44.55|8.18|6
Bernezzo|CN|44.39|7.44|4,10
Berzano di San Pietro|AT|45.09|7.95|9
Berzano di Tortona|AL|44.88|8.95|7
Beura-Cardezza|VB|46.08|8.3|0
Biandrate|NO|45.45|8.46|8
Bianzè|VC|45.31|8.12|8
Bibiana|TO|44.8|7.29|3,10
Biella|BI|45.56|8.06|1
Bioglio|BI|45.62|8.14|1
Bistagno|AL|44.66|8.37|6
Bobbio Pellice|TO|44.81|7.12|3
Boca|NO|45.68|8.41|8
Boccioleto|VC|45.83|8.11|1
Bognanco|VB|46.13|8.2|0
Bogogno|NO|45.66|8.53|8
Bollengo|TO|45.47|7.94|8
Bolzano Novarese|NO|45.76|8.44|8
Bonvicino|CN|44.5|8.02|5
Borgaro Torinese|TO|45.15|7.66|9
Borghetto di Borbera|AL|44.73|8.94|7
Borgiallo|TO|45.42|7.67|2
Borgo d'Ale|VC|45.35|8.05|8
Borgo San Dalmazzo|CN|44.34|7.49|4,10
Borgo San Martino|AL|45.09|8.52|8
Borgo Ticino|NO|45.69|8.6|8
Borgo Vercelli|VC|45.36|8.46|8
Borgofranco d'Ivrea|TO|45.52|7.86|1
Borgolavezzaro|NO|45.32|8.7|8
Borgomale|CN|44.62|8.13|6
Borgomanero|NO|45.7|8.46|8
Borgomasino|TO|45.36|7.99|8
Borgomezzavalle|VB|46.06|8.22|0
Borgone Susa|TO|45.12|7.24|2
Borgoratto Alessandrino|AL|44.84|8.54|6
Borgosesia|VC|45.72|8.27|1
Borriana|BI|45.51|8.04|8
Bosco Marengo|AL|44.82|8.68|6
Bosconero|TO|45.27|7.77|9
Bosia|CN|44.6|8.15|6
Bosio|AL|44.65|8.79|6
Bossolasco|CN|44.53|8.05|5,6
Boves|CN|44.33|7.55|5
Bozzole|AL|45.07|8.61|8
Bra|CN|44.7|7.85|10
Brandizzo|TO|45.18|7.84|9
Briaglia|CN|44.4|7.88|5
Bricherasio|TO|44.82|7.3|3,10
Briga Alta|CN|44.08|7.75|5
Briga Novarese|NO|45.73|8.46|8
Brignano-Frascata|AL|44.81|9.04|7
Briona|NO|45.54|8.48|8
Brondello|CN|44.6|7.41|3
Brossasco|CN|44.57|7.36|4
Brosso|TO|45.49|7.8|1
Brovello-Carpugnino|VB|45.84|8.53|0
Brozolo|TO|45.12|8.07|8
Bruino|TO|45.02|7.48|9
Bruno|AT|44.79|8.44|6
Brusasco|TO|45.15|8.06|8
Brusnengo|BI|45.59|8.25|8
Bruzolo|TO|45.14|7.19|2
Bubbio|AT|44.66|8.3|6
Buriasco|TO|44.87|7.41|9
Burolo|TO|45.48|7.93|8
Buronzo|VC|45.48|8.27|8
Busano|TO|45.33|7.66|9
Busca|CN|44.52|7.48|4,10
Bussoleno|TO|45.14|7.14|2
Buttigliera Alta|TO|45.07|7.43|9
Buttigliera d'Asti|AT|45.02|7.95|9
Cabella Ligure|AL|44.67|9.1|7
Cafasse|TO|45.25|7.52|2,9
Calamandrana|AT|44.74|8.34|6
Calasca-Castiglione|VB|46.02|8.21|0
Callabiana|BI|45.63|8.1|1
Calliano Monferrato|AT|45.01|8.26|9
Calosso|AT|44.74|8.23|6
Caltignaga|NO|45.52|8.59|8
Caluso|TO|45.3|7.89|9
Camagna Monferrato|AL|45.02|8.43|8
Camandona|BI|45.64|8.1|1
Cambiano|TO|44.97|7.77|9
Cambiasca|VB|45.96|8.54|0
Camburzano|BI|45.54|8.0|1
Camerana|CN|44.42|8.14|6
Camerano Casasco|AT|44.99|8.09|9
Cameri|NO|45.5|8.66|8
Camino|AL|45.16|8.29|8
Campertogno|VC|45.8|8.03|1
Campiglia Cervo|BI|45.66|8.0|1
Campiglione Fenile|TO|44.8|7.32|10
Canale|CN|44.8|7.99|9
Candelo|BI|45.54|8.11|8
Candia Canavese|TO|45.33|7.88|8
Candiolo|TO|44.96|7.6|9
Canelli|AT|44.72|8.29|6
Canischio|TO|45.37|7.6|2
Cannero Riviera|VB|46.02|8.68|0
Cannobio|VB|46.06|8.7|0
Canosio|CN|44.46|7.08|4
Cantalupa|TO|44.95|7.33|2
Cantalupo Ligure|AL|44.72|9.05|7
Cantarana|AT|44.9|8.03|9
Cantoira|TO|45.34|7.38|2
Caprauna|CN|44.12|7.95|5
Caprezzo|VB|45.98|8.56|0
Capriata d'Orba|AL|44.73|8.69|6
Caprie|TO|45.12|7.33|2
Capriglio|AT|45.0|8.01|9
Caprile|BI|45.69|8.21|1
Caraglio|CN|44.42|7.43|4,10
Caramagna Piemonte|CN|44.78|7.74|10
Caravino|TO|45.4|7.96|8
Carbonara Scrivia|AL|44.85|8.87|7
Carcoforo|VC|45.91|8.05|1
Cardè|CN|44.74|7.48|10
Carema|TO|45.58|7.81|1
Carentino|AL|44.83|8.47|6
Caresana|VC|45.22|8.5|8
Caresanablot|VC|45.36|8.39|8
Carezzano|AL|44.81|8.9|7
Carignano|TO|44.91|7.67|9
Carisio|VC|45.41|8.2|8
Carmagnola|TO|44.85|7.72|9
Carpeneto|AL|44.68|8.61|6
Carpignano Sesia|NO|45.53|8.42|8
Carrega Ligure|AL|44.62|9.18|7
Carrosio|AL|44.66|8.83|6
Carrù|CN|44.48|7.87|5
Cartignano|CN|44.48|7.29|4
Cartosio|AL|44.59|8.42|6
Casal Cermelli|AL|44.83|8.62|6
Casalbeltrame|NO|45.44|8.47|8
Casalborgone|TO|45.13|7.94|9
Casale Corte Cerro|VB|45.92|8.41|0
Casale Monferrato|AL|45.13|8.45|8
Casaleggio Boiro|AL|44.63|8.73|6
Casaleggio Novara|NO|45.49|8.49|8
Casalgrasso|CN|44.82|7.62|10
Casalino|NO|45.36|8.52|8
Casalnoceto|AL|44.91|8.98|7
Casalvolone|NO|45.4|8.46|8
Casanova Elvo|VC|45.4|8.29|8
Casapinta|BI|45.62|8.2|8
Casasco|AL|44.83|9.01|7
Cascinette d'Ivrea|TO|45.48|7.91|8
Caselette|TO|45.11|7.49|2,9
Caselle Torinese|TO|45.17|7.64|9
Casorzo Monferrato|AT|45.02|8.34|8
Cassano Spinola|AL|44.77|8.86|7
Cassinasco|AT|44.69|8.3|6
Cassine|AL|44.75|8.53|6
Cassinelle|AL|44.6|8.56|6
Castagneto Po|TO|45.16|7.89|9
Castagnito|CN|44.75|8.03|6
Castagnole delle Lanze|AT|44.75|8.15|6
Castagnole Monferrato|AT|44.96|8.31|6
Castagnole Piemonte|TO|44.9|7.57|9
Castel Boglione|AT|44.72|8.38|6
Castel Rocchero|AT|44.72|8.42|6
Casteldelfino|CN|44.59|7.07|4
Castell'Alfero|AT|44.99|8.22|9
Castellamonte|TO|45.38|7.71|1,2,8,9
Castellania Coppi|AL|44.8|8.93|7
Castellar Guidobono|AL|44.9|8.95|7
Castellazzo Bormida|AL|44.84|8.58|6
Castellazzo Novarese|NO|45.51|8.49|8
Castellero|AT|44.93|8.07|9
Castelletto Cervo|BI|45.52|8.23|8
Castelletto d'Erro|AL|44.63|8.39|6
Castelletto d'Orba|AL|44.68|8.7|6
Castelletto Merli|AL|45.07|8.24|8
Castelletto Molina|AT|44.75|8.43|6
Castelletto Monferrato|AL|44.98|8.56|6
Castelletto sopra Ticino|NO|45.72|8.63|8
Castelletto Stura|CN|44.44|7.64|10
Castelletto Uzzone|CN|44.5|8.19|6
Castellinaldo d'Alba|CN|44.77|8.03|9
Castellino Tanaro|CN|44.43|7.98|5
Castello di Annone|AT|44.88|8.32|6
Castelmagno|CN|44.41|7.21|4
Castelnuovo Belbo|AT|44.8|8.41|6
Castelnuovo Bormida|AL|44.74|8.55|6
Castelnuovo Calcea|AT|44.79|8.28|6
Castelnuovo di Ceva|CN|44.35|8.13|6
Castelnuovo Don Bosco|AT|45.04|7.96|9
Castelnuovo Nigra|TO|45.44|7.69|1,2
Castelnuovo Scrivia|AL|44.98|8.88|7
Castelspina|AL|44.81|8.58|6
Castiglione Falletto|CN|44.62|7.98|5
Castiglione Tinella|CN|44.73|8.19|6
Castiglione Torinese|TO|45.12|7.81|9
Castino|CN|44.62|8.18|6
Cavaglià|BI|45.41|8.09|8
Cavaglietto|NO|45.6|8.5|8
Cavaglio d'Agogna|NO|45.61|8.49|8
Cavagnolo|TO|45.15|8.05|8
Cavallerleone|CN|44.74|7.66|10
Cavallermaggiore|CN|44.71|7.69|10
Cavallirio|NO|45.66|8.4|8
Cavatore|AL|44.63|8.45|6
Cavour|TO|44.79|7.37|10
Cella Monte|AL|45.07|8.39|8
Cellarengo|AT|44.86|7.95|9
Celle di Macra|CN|44.48|7.18|4
Celle Enomondo|AT|44.86|8.12|6
Cellio con Breia|VC|45.76|8.31|1
Centallo|CN|44.5|7.59|10
Ceppo Morelli|VB|45.97|8.07|0
Cerano|NO|45.41|8.78|8
Cercenasco|TO|44.86|7.5|9
Ceres|TO|45.31|7.39|2
Cereseto|AL|45.09|8.32|8
Ceresole Alba|CN|44.8|7.82|9
Ceresole Reale|TO|45.43|7.24|2
Cerreto d'Asti|AT|45.05|8.04|9
Cerreto Grue|AL|44.84|8.93|7
Cerretto Langhe|CN|44.57|8.1|5,6
Cerrina Monferrato|AL|45.11|8.21|8
Cerrione|BI|45.47|8.07|8
Cerro Tanaro|AT|44.87|8.36|6
Cervasca|CN|44.38|7.47|4,10
Cervatto|VC|45.88|8.16|1
Cervere|CN|44.63|7.79|10
Cesana Torinese|TO|44.95|6.79|3
Cesara|VB|45.83|8.37|0
Cessole|AT|44.65|8.24|6
Ceva|CN|44.39|8.03|5
Cherasco|CN|44.64|7.86|5,10
Chialamberto|TO|45.36|7.34|2
Chianocco|TO|45.15|7.17|2
Chiaverano|TO|45.5|7.9|1,8
Chieri|TO|45.01|7.82|9
Chiesanuova|TO|45.42|7.66|2
Chiomonte|TO|45.12|6.98|3
Chiusa di Pesio|CN|44.33|7.67|5
Chiusa di San Michele|TO|45.1|7.33|2
Chiusano d'Asti|AT|44.99|8.12|9
Chivasso|TO|45.19|7.89|9
Ciconio|TO|45.33|7.76|9
Cigliano|VC|45.31|8.02|8
Cigliè|CN|44.44|7.93|5
Cinaglio|AT|44.98|8.1|9
Cintano|TO|45.43|7.69|2
Cinzano|TO|45.1|7.92|9
Ciriè|TO|45.23|7.6|9
Cissone|CN|44.56|8.03|5
Cisterna d'Asti|AT|44.83|8.0|9
Civiasco|VC|45.81|8.29|1
Clavesana|CN|44.48|7.91|5
Claviere|TO|44.94|6.75|3
Coassolo Torinese|TO|45.3|7.46|2
Coazze|TO|45.05|7.3|2
Coazzolo|AT|44.73|8.15|6
Cocconato|AT|45.09|8.04|9
Coggiola|BI|45.69|8.18|1
Colazza|NO|45.79|8.5|0
Collegno|TO|45.08|7.57|9
Colleretto Castelnuovo|TO|45.42|7.68|2
Colleretto Giacosa|TO|45.43|7.8|8
Collobiano|VC|45.4|8.35|8
Comignago|NO|45.71|8.56|8
Condove|TO|45.12|7.31|2
Coniolo|AL|45.15|8.37|8
Conzano|AL|45.02|8.46|8
Corio|TO|45.31|7.53|2
Corneliano d'Alba|CN|44.74|7.96|5
Corsione|AT|45.0|8.15|9
Cortandone|AT|44.96|8.06|9
Cortanze|AT|45.01|8.09|9
Cortazzone|AT|44.98|8.06|9
Cortemilia|CN|44.58|8.19|6
Cortiglione|AT|44.82|8.36|6
Cossano Belbo|CN|44.67|8.2|6
Cossano Canavese|TO|45.39|7.99|8
Cossato|BI|45.57|8.18|8
Cossogno|VB|45.96|8.51|0
Cossombrato|AT|44.99|8.14|9
Costa Vescovato|AL|44.82|8.93|7
Costanzana|VC|45.24|8.37|8
Costigliole d'Asti|AT|44.79|8.18|6
Costigliole Saluzzo|CN|44.56|7.49|4,10
Cravagliana|VC|45.85|8.2|1
Cravanzana|CN|44.57|8.13|6
Craveggia|VB|46.14|8.49|0
Cremolino|AL|44.64|8.59|6
Crescentino|VC|45.2|8.09|8
Cressa|NO|45.65|8.51|8
Crevacuore|BI|45.69|8.24|1
Crevoladossola|VB|46.15|8.3|0
Crissolo|CN|44.7|7.16|3
Crodo|VB|46.22|8.32|0
Crova|VC|45.33|8.21|8
Cuceglio|TO|45.36|7.82|9
Cumiana|TO|44.98|7.38|2,9
Cuneo|CN|44.39|7.55|10
Cunico|AT|45.04|8.1|9
Cuorgnè|TO|45.39|7.65|2
Cureggio|NO|45.67|8.46|8
Curino|BI|45.63|8.24|1,8
Demonte|CN|44.32|7.3|4
Denice|AL|44.6|8.33|6
Dernice|AL|44.77|9.05|7
Desana|VC|45.27|8.36|8
Diano d'Alba|CN|44.65|8.03|5
Divignano|NO|45.66|8.6|8
Dogliani|CN|44.53|7.95|5
Domodossola|VB|46.12|8.29|0
Donato|BI|45.53|7.91|1
Dormelletto|NO|45.74|8.57|8
Dorzano|BI|45.43|8.1|8
Dronero|CN|44.46|7.36|4
Druento|TO|45.13|7.58|9
Druogno|VB|46.13|8.43|0
Dusino San Michele|AT|44.93|7.97|9
Elva|CN|44.54|7.09|4
Entracque|CN|44.24|7.4|4
Envie|CN|44.68|7.37|3,10
Exilles|TO|45.1|6.93|3
Fabbrica Curone|AL|44.75|9.15|7
Fara Novarese|NO|45.55|8.46|8
Farigliano|CN|44.51|7.91|5
Faule|CN|44.81|7.59|10
Favria|TO|45.33|7.69|9
Feisoglio|CN|44.54|8.1|6
Feletto|TO|45.3|7.74|9
Felizzano|AL|44.9|8.44|6
Fenestrelle|TO|45.04|7.05|3
Ferrere|AT|44.88|7.99|9
Fiano|TO|45.22|7.53|2,9
Fiorano Canavese|TO|45.47|7.83|8
Fobello|VC|45.89|8.16|1
Foglizzo|TO|45.27|7.82|9
Fontaneto d'Agogna|NO|45.64|8.48|8
Fontanetto Po|VC|45.19|8.19|8
Fontanile|AT|44.75|8.42|6
Formazza|VB|46.38|8.43|0
Formigliana|VC|45.43|8.29|8
Forno Canavese|TO|45.34|7.59|2
Fossano|CN|44.55|7.72|10
Frabosa Soprana|CN|44.29|7.8|5
Frabosa Sottana|CN|44.3|7.8|5
Fraconalto|AL|44.59|8.88|6,7
Francavilla Bisio|AL|44.73|8.73|6
Frascaro|AL|44.83|8.53|6
Frassinello Monferrato|AL|45.03|8.39|8
Frassineto Po|AL|45.13|8.54|8
Frassinetto|TO|45.44|7.61|2
Frassino|CN|44.57|7.28|4
Fresonara|AL|44.78|8.69|6
Frinco|AT|45.0|8.17|9
Front|TO|45.28|7.66|9
Frossasco|TO|44.92|7.37|2,9
Frugarolo|AL|44.84|8.68|6
Fubine Monferrato|AL|44.96|8.43|6
Gabiano|AL|45.16|8.19|8
Gaglianico|BI|45.54|8.08|8
Gaiola|CN|44.34|7.41|4
Galliate|NO|45.48|8.7|8
Gamalero|AL|44.81|8.54|6
Gambasca|CN|44.63|7.35|3
Garbagna|AL|44.78|9.0|7
Garbagna Novarese|NO|45.39|8.66|8
Garessio|CN|44.21|8.02|5
Gargallo|NO|45.73|8.43|8
Garzigliana|TO|44.84|7.37|10
Gassino Torinese|TO|45.13|7.83|9
Gattico-Veruno|NO|45.71|8.52|8
Gattinara|VC|45.61|8.36|8
Gavi|AL|44.69|8.81|6
Genola|CN|44.59|7.66|10
Germagnano|TO|45.26|7.47|2
Germagno|VB|45.89|8.39|0
Ghemme|NO|45.6|8.42|8
Ghiffa|VB|45.95|8.6|0
Ghislarengo|VC|45.53|8.39|8
Giaglione|TO|45.14|7.02|3
Giarole|AL|45.06|8.57|8
Giaveno|TO|45.04|7.35|2,9
Gifflenga|BI|45.49|8.23|8
Gignese|VB|45.86|8.51|0
Givoletto|TO|45.16|7.5|2,9
Gorzegno|CN|44.51|8.13|6
Gottasecca|CN|44.46|8.17|6
Govone|CN|44.8|8.09|6
Gozzano|NO|45.74|8.44|8
Graglia|BI|45.56|7.98|1
Grana Monferrato|AT|45.0|8.3|9
Granozzo con Monticello|NO|45.36|8.57|8
Gravellona Toce|VB|45.93|8.43|0
Gravere|TO|45.13|7.02|3
Grazzano Badoglio|AT|45.04|8.31|8
Greggio|VC|45.45|8.38|8
Gremiasco|AL|44.8|9.11|7
Grignasco|NO|45.68|8.34|1,8
Grinzane Cavour|CN|44.65|8.0|5
Grognardo|AL|44.63|8.49|6
Grondona|AL|44.7|8.97|7
Groscavallo|TO|45.37|7.26|2
Grosso|TO|45.26|7.56|9
Grugliasco|TO|45.07|7.58|9
Guardabosone|VC|45.7|8.25|1
Guarene|CN|44.74|8.04|5
Guazzora|AL|45.01|8.85|7
Gurro|VB|46.08|8.57|0
Igliano|CN|44.44|8.01|5
Incisa Scapaccino|AT|44.81|8.38|6
Ingria|TO|45.47|7.57|2
Intragna|VB|45.99|8.57|0
Inverso Pinasca|TO|44.95|7.22|3
Invorio|NO|45.76|8.49|8
Isasca|CN|44.59|7.38|4
Isola d'Asti|AT|44.83|8.18|6
Isola Sant'Antonio|AL|45.03|8.85|7,8
Isolabella|TO|44.91|7.91|9
Issiglio|TO|45.45|7.75|1
Ivrea|TO|45.47|7.88|8
La Cassa|TO|45.18|7.52|2,9
La Loggia|TO|44.95|7.67|9
La Morra|CN|44.64|7.93|5
Lagnasco|CN|44.63|7.55|10
Lamporo|VC|45.23|8.1|8
Landiona|NO|45.5|8.42|8
Lanzo Torinese|TO|45.28|7.48|2
Lauriano|TO|45.16|7.99|8
Leini|TO|45.18|7.71|9
Lemie|TO|45.23|7.29|2
Lenta|VC|45.56|8.38|8
Lequio Berria|CN|44.61|8.1|6
Lequio Tanaro|CN|44.56|7.88|5
Lerma|AL|44.64|8.71|6
Lesa|NO|45.82|8.56|0
Lesegno|CN|44.4|7.97|5
Lessolo|TO|45.48|7.82|8
Lessona|BI|45.59|8.19|8
Levice|CN|44.54|8.16|6
Levone|TO|45.32|7.61|2,9
Lignana|VC|45.29|8.34|8
Limone Piemonte|CN|44.2|7.58|4
Lisio|CN|44.31|7.98|5
Livorno Ferraris|VC|45.28|8.08|8
Loazzolo|AT|44.67|8.26|6
Locana|TO|45.41|7.46|2
Lombardore|TO|45.24|7.74|9
Lombriasco|TO|44.84|7.64|10
Loranzè|TO|45.44|7.81|8
Loreglia|VB|45.91|8.37|0
Lozzolo|VC|45.62|8.32|8
Lu e Cuccaro Monferrato|AL|45.0|8.49|8
Luserna San Giovanni|TO|44.81|7.25|3
Lusernetta|TO|44.8|7.25|3
Lusigliè|TO|45.32|7.76|9
Macello|TO|44.85|7.4|9
Macra|CN|44.5|7.18|4
Macugnaga|VB|45.97|7.97|0
Madonna del Sasso|VB|45.79|8.37|0
Maggiora|NO|45.69|8.42|8
Magliano Alfieri|CN|44.77|8.07|6
Magliano Alpi|CN|44.46|7.82|5
Maglione|TO|45.35|8.01|8
Magnano|BI|45.46|8.0|8
Malesco|VB|46.13|8.5|0
Malvicino|AL|44.56|8.41|6
Mandello Vitta|NO|45.5|8.46|8
Mango|CN|44.69|8.15|6
Manta|CN|44.62|7.49|10
Mappano|TO|45.15|7.71|9
Marano Ticino|NO|45.63|8.63|8
Maranzana|AT|44.76|8.48|6
Marene|CN|44.66|7.73|10
Marentino|TO|45.05|7.88|9
Maretto|AT|44.94|8.03|9
Margarita|CN|44.4|7.68|5
Marmora|CN|44.46|7.09|4
Marsaglia|CN|44.45|7.98|5
Martiniana Po|CN|44.63|7.36|3
Masera|VB|46.14|8.33|0
Masio|AL|44.87|8.41|6
Massazza|BI|45.49|8.16|8
Massello|TO|44.96|7.06|3
Masserano|BI|45.6|8.22|8
Massino Visconti|NO|45.82|8.54|0
Massiola|VB|45.91|8.32|0
Mathi|TO|45.26|7.54|2,9
Mattie|TO|45.12|7.12|2
Mazzè|TO|45.3|7.93|8
Meana di Susa|TO|45.12|7.06|2
Meina|NO|45.79|8.54|8
Melazzo|AL|44.64|8.42|6
Melle|CN|44.56|7.32|4
Merana|AL|44.52|8.3|6
Mercenasco|TO|45.36|7.88|8
Mergozzo|VB|45.96|8.45|0
Mezzana Mortigliengo|BI|45.63|8.19|1,8
Mezzenile|TO|45.29|7.4|2
Mezzomerico|NO|45.62|8.61|8
Miagliano|BI|45.61|8.04|1
Miasino|NO|45.8|8.43|0
Miazzina|VB|45.98|8.52|0
Mirabello Monferrato|AL|45.03|8.52|8
Moasca|AT|44.76|8.28|6
Moiola|CN|44.32|7.39|4
Molare|AL|44.62|8.6|6
Molino dei Torti|AL|45.02|8.89|7
Mollia|VC|45.82|8.03|1
Mombaldone|AT|44.57|8.33|6
Mombarcaro|CN|44.47|8.09|6
Mombaruzzo|AT|44.77|8.45|6
Mombasiglio|CN|44.37|7.97|5
Mombello di Torino|TO|45.05|7.92|9
Mombello Monferrato|AL|45.13|8.25|8
Mombercelli|AT|44.82|8.29|6
Momo|NO|45.57|8.55|8
Mompantero|TO|45.15|7.04|2
Momperone|AL|44.84|9.03|7
Monale|AT|44.94|8.07|9
Monastero Bormida|AT|44.65|8.33|6
Monastero di Lanzo|TO|45.3|7.44|2
Monastero di Vasco|CN|44.34|7.82|5
Monasterolo Casotto|CN|44.33|7.94|5
Monasterolo di Savigliano|CN|44.69|7.62|10
Moncalieri|TO|45.0|7.68|9
Moncalvo|AT|45.05|8.26|8
Moncenisio|TO|45.2|6.98|2
Moncestino|AL|45.15|8.16|8
Monchiero|CN|44.57|7.92|5
Moncrivello|VC|45.33|8.0|8
Moncucco Torinese|AT|45.07|7.93|9
Mondovì|CN|44.4|7.82|5
Monesiglio|CN|44.47|8.12|6
Monforte d'Alba|CN|44.58|7.97|5
Mongardino|AT|44.85|8.22|6
Mongiardino Ligure|AL|44.63|9.06|7
Mongrando|BI|45.53|8.01|8
Monleale|AL|44.88|8.97|7
Montà|CN|44.81|7.95|9
Montabone|AT|44.7|8.39|6
Montacuto|AL|44.77|9.1|7
Montafia|AT|44.99|8.02|9
Montaldeo|AL|44.67|8.73|6
Montaldo Bormida|AL|44.68|8.59|6
Montaldo di Mondovì|CN|44.32|7.87|5
Montaldo Roero|CN|44.77|7.92|10
Montaldo Scarampi|AT|44.83|8.26|6
Montaldo Torinese|TO|45.07|7.85|9
Montalenghe|TO|45.34|7.84|9
Montalto Dora|TO|45.49|7.86|8
Montanaro|TO|45.23|7.85|9
Montanera|CN|44.46|7.67|10
Montecastello|AL|44.95|8.69|6
Montechiaro d'Acqui|AL|44.59|8.38|6
Montechiaro d'Asti|AT|45.01|8.11|9
Montecrestese|VB|46.16|8.33|0
Montegioco|AL|44.84|8.96|7
Montegrosso d'Asti|AT|44.82|8.24|6
Montelupo Albese|CN|44.62|8.05|5
Montemagno Monferrato|AT|44.98|8.33|6
Montemale di Cuneo|CN|44.44|7.38|4
Montemarzino|AL|44.85|8.99|7
Monterosso Grana|CN|44.41|7.32|4
Montescheno|VB|46.07|8.23|0
Monteu da Po|TO|45.15|8.01|8
Monteu Roero|CN|44.78|7.93|9
Montezemolo|CN|44.38|8.14|5,6
Monticello d'Alba|CN|44.72|7.94|5
Montiglio Monferrato|AT|45.06|8.1|9
Morano sul Po|AL|45.17|8.37|8
Moransengo-Tonengo|AT|45.11|8.03|8
Morbello|AL|44.61|8.51|6
Moretta|CN|44.76|7.54|10
Moriondo Torinese|TO|45.04|7.94|9
Mornese|AL|44.64|8.76|6
Morozzo|CN|44.42|7.71|5
Morsasco|AL|44.67|8.55|6
Motta de' Conti|VC|45.19|8.52|8
Mottalciata|BI|45.5|8.21|8
Murazzano|CN|44.47|8.02|5,6
Murello|CN|44.75|7.6|10
Murisengo Monferrato|AL|45.08|8.14|9
Muzzano|BI|45.56|7.99|1
Narzole|CN|44.59|7.87|5
Nebbiuno|NO|45.81|8.53|0
Neive|CN|44.71|8.13|6
Netro|BI|45.54|7.95|1
Neviglie|CN|44.69|8.12|6
Nibbiola|NO|45.37|8.66|8
Nichelino|TO|45.0|7.65|9
Niella Belbo|CN|44.51|8.08|6
Niella Tanaro|CN|44.41|7.93|5
Nizza Monferrato|AT|44.77|8.36|6
Noasca|TO|45.45|7.31|2
Nole|TO|45.24|7.57|9
Nomaglio|TO|45.54|7.86|1
None|TO|44.94|7.54|9
Nonio|VB|45.85|8.38|0
Novalesa|TO|45.19|7.01|2
Novara|NO|45.45|8.62|8
Novello|CN|44.59|7.93|5
Novi Ligure|AL|44.76|8.79|6,7
Nucetto|CN|44.34|8.06|5
Occhieppo Inferiore|BI|45.55|8.02|1
Occhieppo Superiore|BI|45.56|8.01|1
Occimiano|AL|45.06|8.51|8
Odalengo Grande|AL|45.11|8.17|8
Odalengo Piccolo|AL|45.07|8.21|9
Oggebbio|VB|45.99|8.65|0
Oglianico|TO|45.34|7.69|9
Olcenengo|VC|45.36|8.31|8
Oldenico|VC|45.4|8.38|8
Oleggio|NO|45.6|8.64|8
Oleggio Castello|NO|45.75|8.53|8
Olivola|AL|45.04|8.37|8
Olmo Gentile|AT|44.59|8.25|6
Omegna|VB|45.88|8.41|0
Oncino|CN|44.68|7.19|3
Orbassano|TO|45.01|7.54|9
Orio Canavese|TO|45.33|7.86|9
Ormea|CN|44.15|7.91|5
Ornavasso|VB|45.97|8.42|0
Orsara Bormida|AL|44.69|8.56|6
Orta San Giulio|NO|45.8|8.41|0
Osasco|TO|44.85|7.34|10
Osasio|TO|44.87|7.61|9
Ostana|CN|44.69|7.19|3
Ottiglio|AL|45.05|8.34|8
Oulx|TO|45.04|6.83|3
Ovada|AL|44.64|8.64|6
Oviglio|AL|44.86|8.49|6
Ozegna|TO|45.35|7.75|9
Ozzano Monferrato|AL|45.11|8.37|8
Paderna|AL|44.82|8.89|7
Paesana|CN|44.68|7.28|3
Pagno|CN|44.61|7.43|3
Palazzo Canavese|TO|45.46|7.98|8
Palazzolo Vercellese|VC|45.19|8.23|8
Pallanzeno|VB|46.04|8.26|0
Pamparato|CN|44.28|7.91|5
Pancalieri|TO|44.83|7.59|9
Parella|TO|45.43|7.79|8
Pareto|AL|44.52|8.38|6
Parodi Ligure|AL|44.67|8.76|6
Paroldo|CN|44.43|8.07|5
Paruzzaro|NO|45.75|8.51|8
Passerano Marmorito|AT|45.06|8.02|9
Pasturana|AL|44.75|8.75|6
Pavarolo|TO|45.07|7.84|9
Pavone Canavese|TO|45.44|7.85|8
Pecetto di Valenza|AL|44.99|8.67|8
Pecetto Torinese|TO|45.02|7.75|9
Pella|NO|45.8|8.38|0
Penango|AT|45.03|8.25|9
Perletto|CN|44.6|8.21|6
Perlo|CN|44.33|8.09|5
Perosa Argentina|TO|44.96|7.19|3
Perosa Canavese|TO|45.4|7.83|8
Perrero|TO|44.94|7.11|3
Pertengo|VC|45.24|8.42|8
Pertusio|TO|45.36|7.64|2,9
Pessinetto|TO|45.29|7.42|2
Pettenasco|NO|45.82|8.41|0
Pettinengo|BI|45.61|8.1|1
Peveragno|CN|44.32|7.62|5
Pezzana|VC|45.26|8.48|8
Pezzolo Valle Uzzone|CN|44.54|8.19|6
Pianezza|TO|45.1|7.55|9
Pianfei|CN|44.37|7.71|5
Piasco|CN|44.56|7.44|4
Piatto|BI|45.59|8.14|1,8
Piea|AT|45.03|8.07|9
Piedicavallo|BI|45.69|7.95|1
Piedimulera|VB|46.02|8.26|0
Pietra Marazzi|AL|44.94|8.67|6
Pietraporzio|CN|44.34|7.03|4
Pieve Vergonte|VB|46.01|8.26|0
Pila|VC|45.77|8.08|1
Pinasca|TO|44.94|7.23|3
Pinerolo|TO|44.89|7.33|2,9
Pino d'Asti|AT|45.06|7.99|9
Pino Torinese|TO|45.04|7.78|9
Piobesi d'Alba|CN|44.73|7.98|5
Piobesi Torinese|TO|44.93|7.61|9
Piode|VC|45.77|8.05|1
Piossasco|TO|44.99|7.46|9
Piovà Massaia|AT|45.06|8.05|9
Piozzo|CN|44.51|7.89|5
Pisano|NO|45.8|8.51|0
Piscina|TO|44.92|7.43|9
Piverone|TO|45.45|8.01|8
Pocapaglia|CN|44.72|7.88|10
Pogno|NO|45.76|8.39|0
Poirino|TO|44.92|7.84|9
Pollone|BI|45.58|8.01|1
Polonghera|CN|44.8|7.6|10
Pomaretto|TO|44.96|7.18|3
Pomaro Monferrato|AL|45.06|8.6|8
Pombia|NO|45.66|8.63|8
Ponderano|BI|45.54|8.06|8
Pont Canavese|TO|45.42|7.6|2
Pontechianale|CN|44.62|7.03|4
Pontecurone|AL|44.96|8.93|7
Pontestura|AL|45.14|8.33|8
Ponti|AL|44.63|8.36|6
Ponzano Monferrato|AL|45.08|8.27|8
Ponzone|AL|44.59|8.46|6
Portacomaro|AT|44.96|8.26|6
Porte|TO|44.89|7.27|3
Portula|BI|45.68|8.17|1
Postua|VC|45.71|8.23|1
Pozzol Groppo|AL|44.88|9.03|7
Pozzolo Formigaro|AL|44.8|8.78|6,7
Pradleves|CN|44.42|7.28|4
Pragelato|TO|45.01|6.94|3
Prali|TO|44.89|7.05|3
Pralormo|TO|44.86|7.9|9
Pralungo|BI|45.59|8.04|1
Pramollo|TO|44.91|7.19|3
Prarolo|VC|45.28|8.48|8
Prarostino|TO|44.87|7.27|3
Prasco|AL|44.64|8.55|6
Prascorsano|TO|45.37|7.62|2
Pratiglione|TO|45.35|7.6|2
Prato Sesia|NO|45.65|8.37|8
Pray|BI|45.68|8.21|1
Prazzo|CN|44.48|7.05|4
Predosa|AL|44.75|8.66|6
Premeno|VB|45.98|8.6|0
Premia|VB|46.27|8.34|0
Premosello-Chiovenda|VB|46.0|8.33|0
Priero|CN|44.38|8.09|5
Priocca|CN|44.79|8.06|9
Priola|CN|44.24|8.02|5
Prunetto|CN|44.49|8.14|6
Quagliuzzo|TO|45.43|7.78|8
Quaranti|AT|44.75|8.45|6
Quaregna Cerreto|BI|45.58|8.16|8
Quargnento|AL|44.95|8.49|6
Quarna Sopra|VB|45.87|8.37|0
Quarna Sotto|VB|45.87|8.36|0
Quarona|VC|45.76|8.27|1
Quassolo|TO|45.52|7.83|1
Quattordio|AL|44.9|8.4|6
Quincinetto|TO|45.56|7.81|1
Quinto Vercellese|VC|45.38|8.36|8
Racconigi|CN|44.77|7.68|10
Rassa|VC|45.77|8.01|1
Re|VB|46.13|8.55|0
Reano|TO|45.05|7.43|9
Recetto|NO|45.46|8.44|8
Refrancore|AT|44.94|8.34|6
Revello|CN|44.65|7.39|3,10
Revigliasco d'Asti|AT|44.86|8.16|6
Ribordone|TO|45.43|7.5|2
Ricaldone|AL|44.73|8.47|6
Rifreddo|CN|44.65|7.35|3
Rimella|VC|45.91|8.18|1
Rittana|CN|44.35|7.4|4
Riva presso Chieri|TO|44.98|7.87|9
Rivalba|TO|45.12|7.89|9
Rivalta Bormida|AL|44.71|8.55|6
Rivalta di Torino|TO|45.03|7.52|9
Rivara|TO|45.33|7.65|2,9
Rivarolo Canavese|TO|45.33|7.72|9
Rivarone|AL|44.98|8.72|6
Rivarossa|TO|45.25|7.72|9
Rive|VC|45.21|8.42|8
Rivoli|TO|45.07|7.51|9
Roaschia|CN|44.27|7.46|4
Roascio|CN|44.42|8.02|5
Roasio|VC|45.6|8.28|8
Roatto|AT|44.95|8.03|9
Robassomero|TO|45.2|7.57|9
Robella|AT|45.1|8.1|8
Robilante|CN|44.29|7.51|4
Roburent|CN|44.31|7.89|5
Rocca Canavese|TO|45.31|7.58|2,9
Rocca Cigliè|CN|44.45|7.95|5
Rocca d'Arazzo|AT|44.87|8.28|6
Rocca de' Baldi|CN|44.42|7.76|5
Rocca Grimalda|AL|44.67|8.65|6
Roccabruna|CN|44.47|7.34|4
Roccaforte Ligure|AL|44.68|9.03|7
Roccaforte Mondovì|CN|44.32|7.74|5
Roccasparvera|CN|44.34|7.44|4
Roccaverano|AT|44.59|8.27|6
Roccavione|CN|44.31|7.48|4
Rocchetta Belbo|CN|44.64|8.18|6
Rocchetta Ligure|AL|44.71|9.05|7
Rocchetta Palafea|AT|44.71|8.35|6
Rocchetta Tanaro|AT|44.86|8.35|6
Roddi|CN|44.68|7.98|5
Roddino|CN|44.57|8.02|5
Rodello|CN|44.63|8.06|5
Roletto|TO|44.92|7.33|2,9
Romagnano Sesia|NO|45.63|8.39|8
Romano Canavese|TO|45.4|7.87|8
Romentino|NO|45.46|8.72|8
Ronco Biellese|BI|45.58|8.09|1
Ronco Canavese|TO|45.5|7.55|2
Rondissone|TO|45.25|7.96|8
Ronsecco|VC|45.25|8.28|8
Roppolo|BI|45.42|8.07|8
Rorà|TO|44.79|7.2|3
Rosazza|BI|45.68|7.98|1
Rosignano Monferrato|AL|45.08|8.4|8
Rossa|VC|45.83|8.12|1
Rossana|CN|44.54|7.43|4
Rosta|TO|45.07|7.47|9
Roure|TO|45.0|7.13|3
Rovasenda|VC|45.54|8.32|8
Rubiana|TO|45.14|7.38|2
Rueglio|TO|45.47|7.75|1
Ruffia|CN|44.71|7.6|10
Sagliano Micca|BI|45.63|8.04|1
Sala Biellese|BI|45.51|7.96|8
Sala Monferrato|AL|45.08|8.36|8
Salasco|VC|45.33|8.26|8
Salassa|TO|45.36|7.68|9
Salbertrand|TO|45.07|6.89|3
Sale|AL|44.98|8.81|7
Sale delle Langhe|CN|44.4|8.08|5
Sale San Giovanni|CN|44.4|8.08|5
Salerano Canavese|TO|45.46|7.85|8
Sali Vercellese|VC|45.31|8.33|8
Saliceto|CN|44.41|8.17|6
Salmour|CN|44.58|7.79|10
Saluggia|VC|45.24|8.01|8
Salussola|BI|45.45|8.11|8
Saluzzo|CN|44.65|7.49|10
Salza di Pinerolo|TO|44.94|7.05|3
Sambuco|CN|44.34|7.08|4
Samone|TO|45.45|7.84|8
Sampeyre|CN|44.58|7.19|4
San Benedetto Belbo|CN|44.49|8.06|6
San Benigno Canavese|TO|45.23|7.78|9
San Bernardino Verbano|VB|45.96|8.52|0
San Carlo Canavese|TO|45.24|7.61|9
San Colombano Belmonte|TO|45.38|7.62|2
San Cristoforo|AL|44.69|8.75|6
San Damiano d'Asti|AT|44.83|8.06|9
San Damiano Macra|CN|44.49|7.26|4
San Didero|TO|45.14|7.21|2
San Francesco al Campo|TO|45.23|7.65|9
San Germano Chisone|TO|44.9|7.24|3
San Germano Vercellese|VC|45.35|8.25|8
San Giacomo Vercellese|VC|45.5|8.33|8
San Gillio|TO|45.14|7.53|9
San Giorgio Canavese|TO|45.34|7.8|9
San Giorgio Monferrato|AL|45.11|8.42|8
San Giorgio Scarampi|AT|44.61|8.24|6
San Giorio di Susa|TO|45.13|7.18|2
San Giusto Canavese|TO|45.32|7.81|9
San Martino Alfieri|AT|44.82|8.11|6
San Martino Canavese|TO|45.39|7.82|8
San Marzano Oliveto|AT|44.75|8.3|6
San Maurizio Canavese|TO|45.22|7.63|9
San Maurizio d'Opaglio|NO|45.77|8.4|0
San Mauro Torinese|TO|45.1|7.77|9
San Michele Mondovì|CN|44.38|7.91|5
San Nazzaro Sesia|NO|45.44|8.42|8
San Paolo Solbrito|AT|44.95|7.97|9
San Pietro Mosezzo|NO|45.45|8.54|8
San Pietro Val Lemina|TO|44.91|7.31|2
San Ponso|TO|45.35|7.67|9
San Raffaele Cimena|TO|45.15|7.85|9
San Salvatore Monferrato|AL|44.99|8.57|8
San Sebastiano Curone|AL|44.79|9.06|7
San Sebastiano da Po|TO|45.17|7.96|9
San Secondo di Pinerolo|TO|44.87|7.3|3,10
Sandigliano|BI|45.52|8.08|8
Sanfrè|CN|44.75|7.8|10
Sanfront|CN|44.65|7.32|3
Sangano|TO|45.03|7.45|9
Sant'Agata Fossili|AL|44.78|8.92|7
Sant'Albano Stura|CN|44.51|7.72|10
Sant'Ambrogio di Torino|TO|45.1|7.37|2
Sant'Antonino di Susa|TO|45.11|7.27|2
Santa Maria Maggiore|VB|46.14|8.46|0
Santa Vittoria d'Alba|CN|44.7|7.94|5
Santena|TO|44.95|7.77|9
Santhià|VC|45.37|8.17|8
Santo Stefano Belbo|CN|44.71|8.23|6
Santo Stefano Roero|CN|44.79|7.94|9
Sardigliano|AL|44.75|8.9|7
Sarezzano|AL|44.87|8.91|7
Sauze d'Oulx|TO|45.03|6.86|3
Sauze di Cesana|TO|44.94|6.86|3
Savigliano|CN|44.65|7.66|10
Scagnello|CN|44.33|7.99|5
Scalenghe|TO|44.89|7.49|9
Scarmagno|TO|45.38|7.84|8
Scarnafigi|CN|44.68|7.57|10
Sciolze|TO|45.09|7.88|9
Scopa|VC|45.79|8.11|1
Scopello|VC|45.77|8.09|1
Scurzolengo|AT|44.96|8.28|6
Serole|AT|44.55|8.26|6
Serralunga d'Alba|CN|44.61|8.0|5
Serralunga di Crea|AL|45.1|8.28|8
Serravalle Langhe|CN|44.56|8.06|5,6
Serravalle Scrivia|AL|44.72|8.86|7
Serravalle Sesia|VC|45.68|8.31|1,8
Sessame|AT|44.67|8.34|6
Sestriere|TO|44.96|6.88|3
Settime|AT|44.96|8.11|9
Settimo Rottaro|TO|45.41|7.99|8
Settimo Torinese|TO|45.14|7.77|9
Settimo Vittone|TO|45.55|7.83|1
Sezzadio|AL|44.78|8.57|6
Sillavengo|NO|45.52|8.44|8
Silvano d'Orba|AL|44.69|8.67|6
Sinio|CN|44.6|8.02|5
Sizzano|NO|45.58|8.44|8
Soglio|AT|45.0|8.08|9
Solero|AL|44.92|8.51|6
Solonghello|AL|45.13|8.28|8
Somano|CN|44.54|8.01|5
Sommariva del Bosco|CN|44.77|7.78|10
Sommariva Perno|CN|44.75|7.9|10
Sordevolo|BI|45.57|7.97|1
Soriso|NO|45.74|8.41|8
Sostegno|BI|45.65|8.27|1,8
Sozzago|NO|45.4|8.72|8
Sparone|TO|45.41|7.55|2
Spigno Monferrato|AL|44.54|8.33|6
Spineto Scrivia|AL|44.84|8.87|7
Stazzano|AL|44.73|8.87|7
Strambinello|TO|45.42|7.77|8
Strambino|TO|45.38|7.89|8
Stresa|VB|45.88|8.54|0
Strevi|AL|44.7|8.52|6
Strona|BI|45.62|8.17|1,8
Stroppiana|VC|45.23|8.45|8
Stroppo|CN|44.51|7.13|4
Suno|NO|45.63|8.54|8
Susa|TO|45.14|7.06|2
Tagliolo Monferrato|AL|44.64|8.67|6
Tarantasca|CN|44.49|7.54|10
Tassarolo|AL|44.73|8.77|6
Tavagnasco|TO|45.54|7.82|1
Tavigliano|BI|45.62|8.05|1
Terdobbiate|NO|45.38|8.69|8
Ternengo|BI|45.59|8.11|1,8
Terruggia|AL|45.08|8.44|8
Terzo|AL|44.67|8.42|6
Ticineto|AL|45.1|8.55|8
Tigliole|AT|44.89|8.08|9
Toceno|VB|46.14|8.47|0
Tollegno|BI|45.59|8.05|1
Tonco|AT|45.02|8.19|9
Torino|TO|45.07|7.69|9
Tornaco|NO|45.36|8.72|8
Torrazza Piemonte|TO|45.22|7.98|8
Torrazzo|BI|45.5|7.95|8
Torre Bormida|CN|44.56|8.15|6
Torre Canavese|TO|45.39|7.76|8
Torre Mondovì|CN|44.33|7.91|5
Torre Pellice|TO|44.82|7.22|3
Torre San Giorgio|CN|44.74|7.53|10
Torresina|CN|44.43|8.04|5
Tortona|AL|44.9|8.86|7
Trana|TO|45.04|7.42|9
Trarego Viggiona|VB|46.03|8.67|0
Trasquera|VB|46.21|8.21|0
Traversella|TO|45.51|7.75|1
Traves|TO|45.27|7.43|2
Trecate|NO|45.43|8.74|8
Treiso|CN|44.69|8.09|6
Treville|AL|45.1|8.36|8
Trezzo Tinella|CN|44.68|8.11|6
Tricerro|VC|45.24|8.33|8
Trinità|CN|44.51|7.76|5,10
Trino|VC|45.2|8.3|8
Trisobbio|AL|44.66|8.59|6
Trofarello|TO|44.98|7.75|9
Trontano|VB|46.12|8.33|0
Tronzano Vercellese|VC|45.34|8.17|8
Usseaux|TO|45.05|7.03|3
Usseglio|TO|45.23|7.22|2
Vaglio Serra|AT|44.8|8.34|6
Vaie|TO|45.1|7.29|2
Val della Torre|TO|45.16|7.45|2,9
Val di Chy|TO|45.46|7.78|1
Valchiusa|TO|45.49|7.78|1
Valdengo|BI|45.57|8.14|8
Valdieri|CN|44.28|7.4|4
Valdilana|BI|45.66|8.17|1
Valduggia|VC|45.73|8.33|1
Valenza|AL|45.01|8.64|8
Valfenera|AT|44.9|7.96|9
Valgioie|TO|45.06|7.35|2
Valgrana|CN|44.41|7.38|4
Vallanzengo|BI|45.6|8.15|1,8
Valle Cannobina|VB|46.07|8.63|0
Valle San Nicolao|BI|45.61|8.14|1,8
Vallo Torinese|TO|45.22|7.5|2,9
Valloriate|CN|44.34|7.37|4
Valmacca|AL|45.1|8.58|8
Valperga|TO|45.37|7.66|2,9
Valprato Soana|TO|45.52|7.55|2
Valstrona|VB|45.91|8.34|0
Vanzone con San Carlo|VB|45.98|8.11|0
Vaprio d'Agogna|NO|45.6|8.55|8
Varallo|VC|45.81|8.26|1
Varallo Pombia|NO|45.67|8.63|8
Varisella|TO|45.21|7.48|2,9
Varzo|VB|46.21|8.25|0
Vauda Canavese|TO|45.28|7.62|9
Veglio|BI|45.64|8.11|1
Venaria Reale|TO|45.13|7.63|9
Venasca|CN|44.56|7.4|4
Venaus|TO|45.16|7.01|2
Verbania|VB|45.92|8.55|0
Vercelli|VC|45.32|8.42|8
Verduno|CN|44.67|7.93|5
Vernante|CN|44.24|7.53|4
Verolengo|TO|45.19|7.97|8
Verrone|BI|45.51|8.12|8
Verrua Savoia|TO|45.16|8.09|8
Verzuolo|CN|44.59|7.48|3,10
Vesime|AT|44.64|8.23|6
Vespolate|NO|45.35|8.67|8
Vestignè|TO|45.39|7.95|8
Vezza d'Alba|CN|44.76|8.01|9
Viale|AT|45.0|8.05|9
Vialfrè|TO|45.38|7.82|8
Viarigi|AT|44.98|8.36|6
Vicoforte|CN|44.36|7.86|5
Vicolungo|NO|45.48|8.46|8
Vidracco|TO|45.43|7.76|1
Vigliano Biellese|BI|45.56|8.11|8
Vigliano d'Asti|AT|44.83|8.23|6
Vignale Monferrato|AL|45.01|8.4|8
Vignole Borbera|AL|44.71|8.89|7
Vignolo|CN|44.36|7.47|4,10
Vignone|VB|45.96|8.56|0
Vigone|TO|44.84|7.5|9
Viguzzolo|AL|44.91|8.92|7
Villa del Bosco|BI|45.62|8.28|8
Villa San Secondo|AT|45.01|8.13|9
Villadeati|AL|45.07|8.17|9
Villadossola|VB|46.07|8.27|0
Villafalletto|CN|44.55|7.54|10
Villafranca d'Asti|AT|44.92|8.03|9
Villafranca Piemonte|TO|44.79|7.51|10
Villalvernia|AL|44.81|8.86|7
Villamiroglio|AL|45.13|8.17|8
Villanova Biellese|BI|45.48|8.19|8
Villanova Canavese|TO|45.24|7.55|9
Villanova d'Asti|AT|44.94|7.94|9
Villanova Mondovì|CN|44.35|7.77|5
Villanova Monferrato|AL|45.18|8.48|8
Villanova Solaro|CN|44.73|7.57|10
Villar Dora|TO|45.11|7.38|2
Villar Focchiardo|TO|45.11|7.24|2
Villar Pellice|TO|44.81|7.16|3
Villar Perosa|TO|44.92|7.25|3
Villar San Costanzo|CN|44.48|7.38|4
Villarbasse|TO|45.05|7.47|9
Villarboit|VC|45.44|8.34|8
Villareggia|TO|45.31|7.98|8
Villaromagnano|AL|44.85|8.89|7
Villastellone|TO|44.92|7.74|9
Villata|VC|45.39|8.43|8
Villette|VB|46.13|8.53|0
Vinadio|CN|44.31|7.18|4
Vinchio|AT|44.81|8.32|6
Vinovo|TO|44.95|7.63|9
Vinzaglio|NO|45.32|8.52|8
Viola|CN|44.29|7.96|5
Virle Piemonte|TO|44.86|7.57|9
Vische|TO|45.34|7.94|8
Visone|AL|44.66|8.5|6
Vistrorio|TO|45.44|7.77|1
Viù|TO|45.24|7.37|2
Viverone|BI|45.43|8.05|8
Vocca|VC|45.83|8.2|1
Vogogna|VB|46.01|8.29|0
Volpedo|AL|44.89|8.99|7
Volpeglino|AL|44.89|8.96|7
Volpiano|TO|45.2|7.78|9
Voltaggio|AL|44.62|8.84|6
Volvera|TO|44.95|7.51|9
Vottignasco|CN|44.56|7.58|10
Zimone|BI|45.45|8.04|8
Zubiena|BI|45.49|8.0|8
Zumaglia|BI|45.59|8.09|1
`.trim().split('\n').map(r => {
  const [nome, prov, lat, lon, zone] = r.split('|');
  return { nome, prov, lat: +lat, lon: +lon, zone: zone.split(',').map(Number), chiave: normale(nome) };
});
const PER_NOME = new Map(COMUNI.map(c => [c.chiave, c]));
export const comuneDaNome = nome => PER_NOME.get(normale(nome || '').replace(/ (to|cn|at|al|bi|no|vb|vc)$/, '')) || null;

const STRADA = /^(via|viale|v le|corso|c so|piazza|p za|piazzale|piazzetta|largo|vicolo|strada|str|lungo\w*|salita|galleria|passaggio)\b/;
// Cerca il comune in un indirizzo scritto a mano. "Via Torino 5, Moncalieri" è Moncalieri, non Torino.
export function comuneDaIndirizzo(indirizzo) {
  const pezzi = String(indirizzo || '').replace(/\bt\.?se\b/gi, 'Torinese').replace(/\bc\.?se\b/gi, 'Canavese').split(/[,;()\n]|\s[-–]\s|\d+/).map(p => normale(p).replace(/^(\w )?(to|cn|at|al|bi|no|vb|vc) /, '').replace(/ (provincia di|prov|to|cn|at|al|bi|no|vb|vc)$/, '')).filter(p => p && (PER_NOME.has(p) || !STRADA.test(p)));
  const esatti = pezzi.map(p => PER_NOME.get(p)).filter(Boolean);
  // "Grugliasco, Torino": Torino è la provincia.
  if (esatti.length) return esatti.findLast(c => c.nome !== 'Torino') || esatti[0];
  for (const p of pezzi.reverse()) {
    const dentro = COMUNI.filter(c => p.startsWith(c.chiave + ' ') || p.endsWith(' ' + c.chiave)).sort((a, b) => b.chiave.length - a.chiave.length);
    if (dentro.length) return dentro.find(c => p.startsWith(c.chiave + ' ')) || dentro[0];
  }
  return null;
}
