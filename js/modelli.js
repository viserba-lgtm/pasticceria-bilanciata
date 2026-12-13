// Ricette modello da cui partire. "base: true" = ricetta di base (frolle, pan di Spagna, creme...). Le dosi sono quelle tipiche delle ricette casalinghe
// e servono come punto di partenza: si possono modificare liberamente.
const R = (ing, qta, unita = 'g', extra = {}) => ({ ing, qta, unita, ...extra });

export const MODELLI = [
  {
    id: 'm-ciambellone', nome: 'Ciambellone classico', stile: 'tradizionale', tipo: 'torta', porzioni: 10,
    righe: [R('farina00', 300), R('zucchero', 200), R('uovo', 150), R('oliogirasole', 100), R('latte', 120, 'ml'), R('lievito', 16), R('sale', 2), R('limone', 5)],
    note: 'Stampo da ciambella di 24 cm.',
  },
  {
    id: 'm-quattroquarti', nome: 'Plumcake quattro quarti', stile: 'tradizionale', tipo: 'plumcake', porzioni: 10,
    righe: [R('farina00', 200), R('burro', 200), R('zucchero', 200), R('uovo', 200), R('lievito', 4), R('sale', 2), R('vaniglia', 2)],
    note: 'Stampo da plumcake 25 x 11 cm.',
  },
  {
    id: 'm-panspagna', base: true, nome: 'Pan di Spagna', stile: 'tradizionale', tipo: 'panspagna', porzioni: 10,
    righe: [R('uovo', 300), R('zucchero', 150), R('farina00', 75), R('fecola', 75), R('sale', 1), R('vaniglia', 2)],
    note: 'Montare a lungo uova e zucchero. Teglia di 24 cm.',
  },
  {
    id: 'm-frolla', base: true, nome: 'Pasta frolla 3:2:1', stile: 'tradizionale', tipo: 'frolla', porzioni: 10,
    righe: [R('farina00', 300), R('burro', 200), R('zucchero', 100), R('uovo', 50), R('sale', 1), R('limone', 5)],
    note: 'Per una crostata di 24-26 cm.',
  },
  {
    id: 'm-muffin', nome: 'Muffin semplici', stile: 'tradizionale', tipo: 'muffin', porzioni: 12,
    righe: [R('farina00', 250), R('zucchero', 120), R('burro', 100), R('uovo', 100), R('latte', 200, 'ml'), R('lievito', 12), R('sale', 2)],
  },
  {
    id: 'm-pasticcera', base: true, nome: 'Crema pasticcera', stile: 'tradizionale', tipo: 'crema', porzioni: 8,
    righe: [R('latte', 500, 'ml'), R('tuorlo', 100), R('zucchero', 150), R('amidomais', 45), R('limone', 3)],
  },
  {
    id: 'm-melesalutare', nome: 'Torta di mele semintegrale', stile: 'salutare', tipo: 'torta', porzioni: 10,
    righe: [R('farina1', 150), R('farinaint', 100), R('zcanna', 110), R('uovo', 100), R('olioevo', 70), R('yogurt', 150), R('lievito', 14), R('sale', 2), R('mele', 300), R('limone', 5)],
    note: 'Le mele a pezzi non entrano nel bilanciamento dell\'impasto.',
  },
  {
    id: 'm-melemacro', nome: 'Torta di mele macrobiotica', stile: 'macrobiotico', tipo: 'torta', porzioni: 10,
    righe: [R('farina2', 200), R('farinaint', 100), R('maltoriso', 150), R('succomela', 100, 'ml'), R('oliomais', 70), R('soia', 200, 'ml'), R('lievitocremor', 16), R('salemarino', 2), R('mele', 300), R('limone', 5)],
    note: 'Ispirata ai dolci senza zucchero, uova e latticini della cucina macrobiotica. Dosi indicative.',
  },
  {
    id: 'm-frollamacro', nome: 'Frolla all\'olio con malto', stile: 'macrobiotico', tipo: 'frolla', porzioni: 10,
    righe: [R('farina2', 200), R('mais', 100), R('oliomais', 75), R('maltoriso', 150), R('soia', 40, 'ml'), R('lievitocremor', 3), R('salemarino', 1), R('limone', 5)],
    note: 'Dosi indicative di una frolla senza burro, uova e zucchero.',
  },
  {
    id: 'm-cremamacro', base: true, nome: 'Crema di soia al kuzu', stile: 'macrobiotico', tipo: 'crema', porzioni: 6,
    righe: [R('soia', 500, 'ml'), R('maltoriso', 80), R('kuzu', 35), R('salemarino', 0.5), R('limone', 3)],
    note: 'Sciogliere il kuzu nella bevanda fredda prima di scaldare.',
  },
  {
    id: 'm-tortaveg', nome: 'Torta vegetale al cacao', stile: 'vegetale', tipo: 'torta', porzioni: 10,
    righe: [R('farina0', 250), R('cacao', 30), R('zcanna', 125), R('soia', 300, 'ml'), R('oliogirasole', 60), R('lievito', 14), R('sale', 1.5), R('vaniglia', 2)],
    note: 'Torta senza uova, latte e burro: più liquidi e più lievito di una torta classica. Teglia da 22 cm.',
  },
  {
    id: 'm-frollaveg', base: true, nome: 'Frolla vegetale all\'olio', stile: 'vegetale', tipo: 'frolla', porzioni: 10,
    righe: [R('farina1', 300), R('zcanna', 50), R('oliogirasole', 75), R('soia', 60, 'ml'), R('acqua', 15), R('lievito', 7), R('sale', 2), R('limone', 4)],
    note: 'Proporzioni in linea con le frolle di Cucina botanica (C. Perego). Per una crostata da 24 cm.',
  },
  {
    id: 'm-lievitatoveg', base: true, nome: 'Lievitato dolce vegetale (brioche)', stile: 'vegetale', tipo: 'lievitati', porzioni: 12,
    righe: [R('farina0', 300), R('farina1', 200), R('zcanna', 70), R('soia', 260, 'ml'), R('oliogirasole', 50), R('birrasecco', 7), R('sale', 5)],
    note: 'Lasciar lievitare finché raddoppia (1-3 ore), formare e far lievitare ancora 1 ora.',
  },
  {
    id: 'm-pannacotta', nome: 'Panna cotta', stile: 'tradizionale', tipo: 'cucchiaio', porzioni: 5,
    righe: [R('panna', 500, 'ml'), R('zucchero', 80), R('gelatina', 8), R('vaniglia', 2)],
    note: 'Gelatina ammollata in acqua fredda e sciolta nella panna calda (non bollente). 4 ore in frigorifero.',
  },
  {
    id: 'm-budinochia', nome: 'Budino di chia al latte vegetale', stile: 'vegetale', tipo: 'cucchiaio', porzioni: 4,
    righe: [R('soia', 400, 'ml'), R('chia', 60), R('acero', 50), R('vaniglia', 1), R('fragole', 200)],
    note: 'Una notte in frigorifero. Fragole a pezzi sopra, al momento di servire.',
  },
  {
    id: 'm-budinokuzu', nome: 'Budino di mela al kuzu', stile: 'macrobiotico', tipo: 'cucchiaio', porzioni: 4,
    righe: [R('succomela', 300, 'ml'), R('bevriso', 200, 'ml'), R('maltoriso', 30), R('kuzu', 30), R('salemarino', 0.5), R('limone', 2)],
    note: 'Sciogliere il kuzu nel liquido freddo, portare a bollore mescolando finché diventa trasparente.',
  },
  {
    id: 'm-paradiso', nome: 'Torta Paradiso (Franco Berrino)', stile: 'macrobiotico', tipo: 'torta', porzioni: 8,
    righe: [R('farinaint', 90), R('avena', 30), R('farrofiocchi', 30), R('risosoffiato', 30), R('mandorle', 40), R('lino', 40), R('nocciole', 40), R('bevriso', 150, 'ml'), R('uvetta', 30), R('mele', 180), R('pere', 180), R('lievitocremor', 8), R('limone', 3), R('salemarino', 1)],
    note: 'Dalla ricetta del dottor Franco Berrino pubblicata su panefocaccia.com: una mela e una pera (circa 180 g l\'una), uvetta ammollata, niente zucchero e niente olio. Non ancora provata: dopo averla fatta, segna com\'è venuta nel diario delle prove.',
  },
  {
    id: 'm-crostathina', base: true, nome: 'Frolla della Crostathina (Berrino) ★ collaudata', stile: 'macrobiotico', tipo: 'frolla', porzioni: 10,
    righe: [R('farinaint', 250), R('uvetta', 160), R('mandorle', 160), R('olioevo', 50), R('soia', 40, 'ml'), R('limonesucco', 15), R('bicarbonato', 5), R('salemarino', 1), R('limone', 3)],
    note: 'Dalla Crostathina della famiglia Berrino (gzrecipes.com, blog Timo e lenticchie). Uvetta ammollata nel latte di soia tiepido e frullata; mandorle tritate finissime. Per 2 crostate da 22-24 cm: precottura 5 minuti a 180 °C, poi con la crema di mele altri 30 minuti. Base adatta anche ad altre farciture: vedi i modelli \"Farcitura di pesche\" e \"Crema tipo cheesecake\".',
  },
  {
    id: 'm-cremamele', base: true, nome: 'Crema di mele (Berrino)', stile: 'macrobiotico', tipo: 'crema', porzioni: 6,
    righe: [R('soia', 180, 'ml'), R('mele', 180, 'g', { fuori: false }), R('oliomais', 50), R('datteri', 16), R('farinaint', 20), R('salemarino', 0.5), R('limone', 2), R('vaniglia', 1)],
    note: 'Per la Crostathina: mela a pezzetti cotta 5-10 minuti con olio, datteri, farina e latte di soia, poi frullata. La mela qui è frullata nella crema, quindi conta nel bilanciamento.',
  },
  {
    id: 'm-farcpesche', nome: 'Farcitura di pesche (per la Crostathina)', stile: 'macrobiotico', tipo: 'crema', porzioni: 10,
    righe: [R('acqua', 150, 'ml'), R('succomela', 80, 'ml'), R('maltoriso', 15), R('kuzu', 12), R('salemarino', 0.3), R('limone', 2), R('pesche', 500)],
    note: 'Per una crostata da 22-24 cm sulla frolla della Crostathina precotta 5 minuti. Cuoci le pesche a fette 5 minuti nell\'acqua con succo di mela, malto e limone, aggiungi il kuzu sciolto in poco succo freddo e porta a bollore finché è lucido. Versa sulla base e cuoci altri 25-30 minuti a 180 °C.',
  },
  {
    id: 'm-farccheesecake', nome: 'Crema tipo cheesecake (per la Crostathina)', stile: 'macrobiotico', tipo: 'cucchiaio', porzioni: 10,
    righe: [R('tofu', 300), R('anacardi', 100), R('soia', 100, 'ml'), R('maltoriso', 60), R('limonesucco', 30, 'ml'), R('agar', 2), R('limone', 3), R('vaniglia', 2), R('salemarino', 0.5)],
    note: 'Per una crostata da 22-24 cm sulla frolla della Crostathina già cotta e raffreddata. Anacardi ammollati 2 ore; sciogli l\'agar nella bevanda di soia fredda e fai bollire 2 minuti, poi frulla tutto fino a crema liscia. Versa sulla base e lascia rassodare in frigorifero almeno 3 ore. Dosi indicative, non ancora provate.',
  },
  {
    id: 'm-crostathinacompleta', base: true, nome: 'Crostathina di Berrino (completa) ★ collaudata', stile: 'macrobiotico', tipo: 'frolla', porzioni: 10,
    righe: [
      R('farinaint', 250), R('uvetta', 160), R('mandorle', 160), R('olioevo', 50), R('soia', 40, 'ml'), R('limonesucco', 15), R('bicarbonato', 5), R('salemarino', 1), R('limone', 3),
      R('soia', 180, 'ml', { parte: 'farcitura' }), R('mele', 180, 'g', { parte: 'farcitura' }), R('olioevo', 50, 'g', { parte: 'farcitura' }), R('datteri', 16, 'g', { parte: 'farcitura' }),
      R('farinaint', 20, 'g', { parte: 'farcitura' }), R('bicarbonato', 0.5, 'g', { parte: 'farcitura' }), R('salemarino', 0.5, 'g', { parte: 'farcitura' }), R('limone', 3, 'g', { parte: 'farcitura' }),
      R('vaniglia', 1, 'g', { parte: 'farcitura' }), R('mele', 540, 'g', { parte: 'farcitura' }), R('limonesucco', 10, 'ml', { parte: 'farcitura' }),
    ],
    procedimentoFonte: 'famiglia Berrino, dosi da gzrecipes.com / Timo e lenticchie',
    procedimento: [
      'Metti a bagno 160 g di uvetta in un po\' di latte di soia tiepido per almeno 15 minuti.',
      'In una ciotola mescola 250 g di farina integrale con 5 g di bicarbonato e la scorza di mezzo limone.',
      'Frulla l\'uvetta ammollata con il suo latte; aggiungi 15 g di succo di limone, 50 g di olio extravergine e un pizzico di sale. Trita finissime 160 g di mandorle e uniscile.',
      'Unisci il composto alla farina e impasta. Stendi la frolla nella teglia da 22-24 cm (con queste dosi vengono 2 crostate) creando un bordo, e precuoci 5 minuti a 180 °C.',
      'Crema di mele: taglia una mela (circa 180 g) a pezzetti. In un pentolino metti 50 g di olio, la mela, un pizzico di bicarbonato e di sale, 2 datteri tritati e 2 cucchiai di farina; mescola, aggiungi 180 g di latte di soia e cuoci 5-10 minuti. Frulla e aggiungi scorza di limone e vaniglia.',
      'Taglia 3 mele (circa 540 g) a fettine sottili e bagnale con succo di limone perché non anneriscano.',
      'Versa la crema sulla base, disponi sopra le fettine di mela (se vuoi con cannella e lamelle di mandorla) e cuoci circa 30 minuti a 180 °C.',
      'Se vuoi, appena sfornata spennella con poco malto di riso sciolto in acqua per lucidarla. Si conserva 2-3 giorni in frigorifero.',
    ],
    note: 'Ricetta completa della famiglia Berrino (gzrecipes.com, blog Timo e lenticchie). Il semaforo controlla la frolla; gli ingredienti segnati "farcitura" sono la crema di mele e le mele a fette.',
  },
  {
    id: 'm-camilla', nome: 'Healthy Camilla, torta di carote senza zucchero (Federica Gif)', stile: 'macrobiotico', tipo: 'torta', porzioni: 8,
    teglia: { forma: 'tonda', d: 21 }, cottura: { temp: 190, tempo: 40, forno: 'statico' },
    righe: [R('farina1', 300), R('mandorle', 50), R('lievitocremor', 16), R('vaniglia', 0.3), R('limone', 3), R('carote', 150), R('uvetta', 100), R('soia', 290, 'ml'), R('oliogirasole', 50)],
    note: 'Da Federica Gif (mipiacemifabene, 13 maggio 2020), tortiera da 21 cm: 150 g di carote a julienne, 100 g di uvetta, 300 g di latte di soia, scorza di 1 limone, 50 g di olio di girasole alto oleico (o di riso o di germe di mais), vaniglia, 300 g di farina tipo 1, 50 g di farina di mandorle, 1 bustina di lievito per dolci. Lei raccomanda di seguire le dosi alla lettera: senza uova e senza zucchero l\'equilibrio è delicato.',
    procedimentoFonte: 'Federica Gif, mipiacemifabene',
    procedimento: [
      'Taglia le carote a julienne, a fiammifero: non frullarle, cambierebbe la consistenza.',
      'Unisci le carote, l\'uvetta, il latte di soia, l\'olio e la scorza di limone.',
      'A parte mescola la farina con la farina di mandorle, la vaniglia e il lievito, poi uniscile agli altri ingredienti e mescola bene con la frusta.',
      'Versa in una tortiera antiaderente da 21 cm leggermente unta.',
      'Cuoci in forno statico a 190 °C per circa 40 minuti. Non aprire mai il forno nei primi 35 minuti. Fai la prova stecchino: l\'interno non deve essere umido.',
      'Lascia raffreddare e, se puoi, aspetta il giorno dopo: si insaporisce di più.',
    ],
  },
  {
    id: 'm-pancakebanana', base: true, nome: 'Banana pancake con noci e farro integrale (Federica Gif)', stile: 'macrobiotico', tipo: 'pancake', porzioni: 3,
    righe: [R('farro', 90), R('bananapurea', 60), R('noci', 15), R('bicarbonato', 0.5), R('vaniglia', 0.3), R('soia', 150, 'ml'), R('banane', 60)],
    note: 'Da Federica Gif (mipiacemifabene, "Banana pancakes con noci e farina di farro integrale"): 1 banana molto matura (metà nell\'impasto, metà a fettine per guarnire), 90 g di farina di farro integrale, 3 noci, un pizzico di bicarbonato e di vaniglia, circa 150 g di latte vegetale al naturale. Per 2-3 porzioni. Senza zucchero.',
  },
  {
    id: 'm-crepeselastiche', base: true, nome: 'Crêpes elastiche (Federica Gif)', stile: 'macrobiotico', tipo: 'crepes', porzioni: 5,
    righe: [R('farina1', 100), R('soia', 175, 'ml'), R('salemarino', 0.5)],
    note: 'Da Federica Gif ("Crêpes che passione"): 100 g di farina tipo 1, 180 g di bevanda vegetale, un pizzico di sale marino. Circa 5 crêpes.',
  },
  {
    id: 'm-crepessaraceno', nome: 'Crêpes di grano saraceno senza glutine (Federica Gif)', stile: 'macrobiotico', tipo: 'crepes', porzioni: 6,
    righe: [R('saraceno', 100), R('acqua', 200, 'ml'), R('salemarino', 0.5)],
    note: 'Da Federica Gif: 100 g di farina di grano saraceno, 200 g di acqua, un pizzico di sale marino.',
  },
  {
    id: 'm-crepesclassiche', nome: 'Crêpes con uovo (Federica Gif)', stile: 'tradizionale', tipo: 'crepes', porzioni: 7,
    righe: [R('farina0', 150), R('uovo', 50), R('soia', 145, 'ml'), R('sale', 1)],
    note: 'Da Federica Gif ("più classica delle altre"): 1 uovo, 150 g di farina, 150 g di bevanda vegetale, un pizzico di sale.',
  },
];
