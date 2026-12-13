// Stili, tipi di preparazione e intervalli di bilanciamento.
// Gli intervalli sono percentuali sul peso della BASE:
//  - sulla farina (farine + amidi) per impasti e torte;
//  - sui liquidi per le creme.
// Ogni intervallo è modificabile dall'app. Le fonti sono spiegate in FONTI.md.

export const STILI = {
  tradizionale: { nome: 'Tradizionale', descr: 'Pasticceria classica.' },
  salutare: { nome: 'Salutare', descr: 'Meno zuccheri e grassi, farine integrali o poco raffinate.' },
  macrobiotico: { nome: 'Macrobiotico', descr: 'Senza zucchero raffinato, uova, burro e latticini.' },
  vegetale: { nome: 'Vegetale', descr: 'Senza uova, latte, burro e miele. Zucchero di canna, sciroppi e oli ammessi.' },
};

export const TIPI = {
  torta: { nome: 'Torta / ciambella', base: 'farina' },
  plumcake: { nome: 'Plumcake / quattro quarti', base: 'farina' },
  panspagna: { nome: 'Pan di Spagna', base: 'farina' },
  muffin: { nome: 'Muffin', base: 'farina' },
  biscotti: { nome: 'Biscotti', base: 'farina' },
  frolla: { nome: 'Frolla / crostata', base: 'farina' },
  lievitati: { nome: 'Lievitati dolci (lievito di birra)', base: 'farina' },
  crepes: { nome: 'Crêpes (in padella)', base: 'farina' },
  pancake: { nome: 'Pancake (in padella)', base: 'farina' },
  crema: { nome: 'Crema / farcitura', base: 'liquido' },
  cucchiaio: { nome: 'Dolci al cucchiaio', base: 'totale' },
};

// Cosa misura ogni parametro (testi per il semaforo).
export const PARAMETRI = {
  zuccheri: { nome: 'Zuccheri aggiunti', spiega: 'zuccheri portati da zucchero, malto, miele, datteri, succhi e simili' },
  grassi: { nome: 'Grassi', spiega: 'grasso contenuto in tutti gli ingredienti (il burro è circa 83% grasso, l\'olio 100%)' },
  acqua: { nome: 'Liquidi (acqua totale)', spiega: 'acqua contenuta in latte, uova, burro, malto, succhi... (esclusa quella delle farine)' },
  uova: { nome: 'Uova', spiega: 'peso delle uova senza guscio' },
  lievito: { nome: 'Lievitanti', spiega: 'in grammi di lievito per dolci equivalenti' },
  sale: { nome: 'Sale', spiega: 'peso del sale' },
  integrali: { nome: 'Farine integrali', spiega: 'quota di farine integrali o semintegrali sul totale delle farine' },
  addensanti: { nome: 'Addensanti', spiega: 'amido, farina, kuzu, agar (in amido equivalente)' },
  lievitoBirra: { nome: 'Lievito di birra', spiega: 'in grammi di lievito di birra secco (1 g secco = circa 2-2,5 g fresco)' },
};

// Intervalli [min, max] in percentuale sulla base.
// "fonte" spiega da dove vengono; "indicativo" segnala quelli meno solidi.
export const REGOLE_BASE = {
  tradizionale: {
    torta: {
      zuccheri: [60, 100], grassi: [20, 60], acqua: [65, 110], uova: [40, 100], lievito: [2.5, 6], sale: [0.2, 1.5],
      fonte: 'Regole per torte a impasto montato con grasso (Gisslen, Professional Baking): zucchero non oltre la farina; uova + liquidi circa pari alla farina. Convertite in acqua e grasso contenuti.',
    },
    plumcake: {
      zuccheri: [80, 110], grassi: [60, 95], acqua: [70, 110], uova: [70, 110], lievito: [0, 3], sale: [0.3, 1.5],
      fonte: 'Quattro quarti 1:1:1:1 (farina, burro, zucchero, uova), formula classica (Gisslen, pound cake), con margine.',
    },
    panspagna: {
      zuccheri: [80, 120], grassi: [0, 30], acqua: [110, 200], uova: [150, 250], lievito: [0, 2], sale: [0, 1],
      fonte: 'Pan di Spagna classico: uova circa il doppio della farina, zucchero circa pari alla farina (es. 300 g uova, 150 g zucchero, 150 g farina).',
    },
    muffin: {
      zuccheri: [35, 75], grassi: [20, 55], acqua: [80, 130], uova: [15, 50], lievito: [3, 6.5], sale: [0.3, 1.5],
      fonte: 'Muffin con metodo "muffin" (Gisslen): zucchero ~40%, grasso ~40%, uova ~40%, latte ~90%, lievito ~6% sulla farina, con margine.',
    },
    biscotti: {
      zuccheri: [25, 80], grassi: [15, 60], acqua: [10, 45], uova: [0, 40], lievito: [0, 4], sale: [0.2, 1.5],
      fonte: 'I biscotti sono molto diversi tra loro: intervallo ampio e indicativo, ricavato da formule classiche di biscotti secchi e frollini.',
      indicativo: true,
    },
    frolla: {
      zuccheri: [25, 60], grassi: [40, 65], acqua: [12, 35], uova: [10, 35], lievito: [0, 1.5], sale: [0.1, 1],
      fonte: 'Pasta frolla classica 3:2:1 (farina, burro, zucchero) con uova circa 15-30% della farina.',
    },
    crema: {
      zuccheri: [15, 35], uova: [10, 30], addensanti: [5, 12],
      fonte: 'Crema pasticcera classica: per 1 litro di latte circa 200-300 g di zucchero, 150-250 g di tuorli, 70-100 g di amido.',
    },
  },
  salutare: {
    torta: { zuccheri: [35, 70], grassi: [15, 45], acqua: [65, 115], uova: [30, 100], lievito: [2.5, 6], sale: [0.2, 1.2], integrali: [50, 100] },
    plumcake: { zuccheri: [50, 80], grassi: [40, 75], acqua: [70, 115], uova: [60, 110], lievito: [0, 4], sale: [0.2, 1.2], integrali: [50, 100] },
    panspagna: { zuccheri: [55, 90], grassi: [0, 30], acqua: [110, 200], uova: [150, 250], lievito: [0, 2], sale: [0, 1], integrali: [30, 100] },
    muffin: { zuccheri: [25, 50], grassi: [15, 40], acqua: [80, 135], uova: [15, 50], lievito: [3, 6.5], sale: [0.2, 1.2], integrali: [50, 100] },
    biscotti: { zuccheri: [15, 55], grassi: [12, 45], acqua: [10, 45], uova: [0, 40], lievito: [0, 4], sale: [0.2, 1.2], integrali: [50, 100] },
    frolla: { zuccheri: [15, 45], grassi: [30, 55], acqua: [12, 40], uova: [10, 35], lievito: [0, 1.5], sale: [0.1, 1], integrali: [50, 100] },
    crema: { zuccheri: [8, 25], uova: [8, 30], addensanti: [5, 12] },
  },
  macrobiotico: {
    torta: { zuccheri: [5, 45], grassi: [10, 40], acqua: [75, 120], lievito: [3, 6], sale: [0.3, 1.2], integrali: [50, 100], fonte: 'Franco Berrino, Torta Paradiso (ricetta pubblicata su panefocaccia.com): zuccheri aggiunti solo dall\'uvetta (circa 10% della farina), la dolcezza viene da mela e pera; niente olio, i grassi (circa 38%) vengono da mandorle, nocciole e semi di lino; farine 100% integrali; liquidi circa 80%; lievito circa 4%.', nota: 'Nella cucina di Berrino la dolcezza viene soprattutto dalla frutta: per questo gli zuccheri aggiunti possono essere molto bassi.', indicativo: true },
    plumcake: { zuccheri: [15, 45], grassi: [15, 40], acqua: [70, 115], lievito: [3, 6], sale: [0.3, 1.2], integrali: [50, 100] },
    panspagna: {
      zuccheri: [15, 45], grassi: [10, 35], acqua: [75, 120], lievito: [3, 6], sale: [0.3, 1.2], integrali: [30, 100],
      nota: 'Senza uova non si ottiene un vero pan di Spagna: l\'app usa le regole di una torta soffice.',
    },
    muffin: { zuccheri: [15, 45], grassi: [12, 35], acqua: [85, 130], lievito: [3.5, 6.5], sale: [0.3, 1.2], integrali: [50, 100] },
    biscotti: { zuccheri: [10, 45], grassi: [15, 40], acqua: [10, 45], lievito: [0, 3], sale: [0.2, 1.2], integrali: [50, 100] },
    frolla: { zuccheri: [15, 45], grassi: [18, 58], acqua: [15, 40], lievito: [0, 6.5], sale: [0.2, 1.2], integrali: [50, 100], fonte: 'Crostathina della famiglia Berrino (dosi da gzrecipes.com / Timo e lenticchie): 250 g farina integrale, 160 g uvetta, 160 g mandorle, 5 cucchiai di olio EVO, succo di limone, 1 cucchiaino di bicarbonato. Zuccheri circa 38% (solo uvetta), grassi circa 55% (mandorle e olio), lievito circa 6% in lievito equivalente.', nota: 'Le frolle di Berrino sono morbide: molta frutta secca al posto del burro e bicarbonato attivato dal limone. Ricetta collaudata dall\'utente: il calcolo automatico delle dosi punta alle sue proporzioni.', obiettivo: { zuccheri: 38, grassi: 54, acqua: 33, lievito: 6, sale: 0.4, altro: { mandorle: 64, nocciole: 64 } } },
    crema: { zuccheri: [5, 20], addensanti: [4, 10] },
  },
};

// Dolci al cucchiaio (budini, panna cotta, tiramisù, mousse, cheesecake senza forno): percentuali sul PESO TOTALE.
REGOLE_BASE.tradizionale.cucchiaio = {
  zuccheri: [10, 22], grassi: [2, 35], addensanti: [0, 10],
  fonte: 'Proporzioni tipiche di ricette casalinghe classiche: budino al latte (500 g latte, 80-100 g zucchero, 40 g amido), panna cotta (500 g panna, 80-100 g zucchero, 8-10 g gelatina), tiramisù (500 g mascarpone, 4-5 uova, 100-125 g zucchero).',
  nota: 'I grassi vanno dal budino al latte (pochi) alla panna cotta e al tiramisù (molti): l\'intervallo è largo apposta.', indicativo: true,
};
REGOLE_BASE.salutare.cucchiaio = { zuccheri: [6, 15], grassi: [2, 25], addensanti: [0, 10], indicativo: true };
REGOLE_BASE.macrobiotico.cucchiaio = { zuccheri: [4, 15], grassi: [0, 20], addensanti: [2, 10], nota: 'Budini macrobiotici: bevanda vegetale o succo di mela addensati con kuzu o agar-agar, dolcificati con malto.', indicativo: true };

// Stile Vegetale: intervalli ricavati dalle ricette di Carlotta Perego, "Cucina botanica" (vedi FONTI.md).
const CB = 'Carlotta Perego, Cucina botanica';
REGOLE_BASE.vegetale = {
  torta: { zuccheri: [30, 60], grassi: [10, 40], acqua: [105, 140], lievito: [4, 7.5], sale: [0.2, 1.2], fonte: `${CB}: torta Sacher (p. 216), torta rustica susine e mandorle (p. 169), torta di carote (p. 126). Senza uova servono più liquidi e più lievito.`, nota: 'Le torte con molta verdura grattugiata (carote) o farina di frutta secca escono da questi intervalli: è normale.', indicativo: true },
  plumcake: { zuccheri: [30, 55], grassi: [18, 40], acqua: [100, 130], lievito: [4, 7], sale: [0.2, 1.2], nota: 'Per il plumcake vegetale l\'app usa per ora le regole della torta.', indicativo: true },
  panspagna: { zuccheri: [30, 55], grassi: [10, 35], acqua: [105, 135], lievito: [4, 7.5], sale: [0.2, 1.2], nota: 'Senza uova non si ottiene un vero pan di Spagna: l\'app usa le regole di una torta soffice.', indicativo: true },
  muffin: { zuccheri: [30, 50], grassi: [0, 25], acqua: [110, 160], lievito: [4, 6], sale: [0.3, 1.2], fonte: `${CB}: pumpkin spice muffin (p. 173) e muffin semintegrali ai mirtilli; la purea di zucca o il burro di frutta secca sostituiscono gran parte del grasso.`, indicativo: true },
  biscotti: { zuccheri: [15, 45], grassi: [20, 45], acqua: [20, 45], lievito: [1, 3.5], sale: [0.2, 1.2], fonte: `${CB}: biscotti allo zenzero (p. 213), al pistacchio (p. 155), all'avena (p. 214). Con molta frutta secca i grassi salgono.`, indicativo: true },
  frolla: { zuccheri: [10, 25], grassi: [18, 32], acqua: [18, 30], lievito: [1.5, 3.5], sale: [0.4, 1.5], fonte: `${CB}: frolla dell'apple pie (p. 179), biscotti ripieni di pere (p. 174), crostatine (p. 152), crostata con crema allo yogurt (p. 120). Frolla all'olio di semi, molto coerente tra le quattro ricette.` },
  lievitati: { zuccheri: [8, 20], grassi: [4, 16], acqua: [44, 55], lievitoBirra: [1.1, 1.8], sale: [0.8, 1.2], fonte: `${CB}: cinnamon rolls (p. 210) e babka (p. 186).`, indicativo: true },
  cucchiaio: { zuccheri: [1, 15], grassi: [3, 32], addensanti: [0, 10], fonte: `${CB}: crema del tiramisù (p. 220), cheesecake scomposta ai fichi (p. 149), budino di semi di chia (p. 131). Creme di anacardi frullati, addensate con agar-agar o semi di chia.`, indicativo: true },
  crema: { zuccheri: [8, 25], addensanti: [4, 10], nota: 'Per le creme vegetali l\'app usa per ora regole simili al macrobiotico.', indicativo: true },
};
REGOLE_BASE.vegetale._fonte = 'Intervalli ricavati da 18 ricette di dolci di Carlotta Perego, Cucina botanica (Gribaudo). Le frolle sono già coerenti; torte, muffin e lievitati vanno confermati con altre ricette.';
// Lievitati negli altri stili: per ora stessi intervalli, segnati come indicativi.
for (const st of ['tradizionale', 'salutare', 'macrobiotico']) {
  REGOLE_BASE[st].lievitati = { ...REGOLE_BASE.vegetale.lievitati, nota: 'Intervalli indicativi ricavati da lievitati vegetali: una brioche classica con burro e uova ha più grassi.', fonte: REGOLE_BASE.vegetale.lievitati.fonte, indicativo: true };
}

// Lievitati tradizionali: anche dolci lievitati soffici con uova e più zucchero (es. ciambellone con pasta madre).
REGOLE_BASE.tradizionale.lievitati = {
  ...REGOLE_BASE.tradizionale.lievitati,
  zuccheri: [8, 32], grassi: [4, 22], sale: [0.4, 1.2],
  fonte: `${REGOLE_BASE.vegetale.lievitati.fonte} Ciambellone alla banana con pasta madre di La Regina del Sapone (lareginadelsapone.com, 2011): zuccheri 30%, grassi 19%, liquidi 45%, pasta madre circa 34% delle farine.`,
  nota: 'Comprende sia le brioche (zuccheri 10-20%) sia i dolci lievitati più ricchi, come i ciambelloni con pasta madre (zuccheri circa 30%).',
};

// Crêpes: pastella cotta in padella. Percentuali sulla farina.
const FG = 'Federica Gif (Instagram @federicagif, "Crêpes che passione")';
REGOLE_BASE.tradizionale.crepes = { acqua: [110, 270], uova: [0, 100], zuccheri: [0, 15], grassi: [0, 25], sale: [0.2, 1.5], fonte: `Ricetta classica francese (circa 125 g di farina, 2-3 uova, 250-300 ml di latte, 20-30 g di burro) e la versione "più classica" di ${FG}: 150 g di farina, 1 uovo, 150 g di bevanda vegetale (liquidi 118%).`, indicativo: true };
REGOLE_BASE.salutare.crepes = { acqua: [110, 220], uova: [0, 70], zuccheri: [0, 8], grassi: [0, 15], sale: [0.2, 1.2], integrali: [50, 100], indicativo: true };
REGOLE_BASE.macrobiotico.crepes = { acqua: [150, 210], zuccheri: [0, 8], grassi: [0, 10], sale: [0.2, 1.2], integrali: [50, 100], fonte: `${FG}: "la più elastica" con 100 g di farina tipo 1 e 180 g di bevanda vegetale (liquidi circa 165%); senza glutine con 100 g di grano saraceno e 200 g di acqua (200%). Niente zucchero, niente grassi, niente lievito.` };
REGOLE_BASE.vegetale.crepes = { acqua: [150, 210], zuccheri: [0, 10], grassi: [0, 10], sale: [0.2, 1.2], fonte: REGOLE_BASE.macrobiotico.crepes.fonte };
REGOLE_BASE.tradizionale.pancake = { acqua: [130, 190], uova: [0, 60], zuccheri: [0, 15], grassi: [5, 30], lievito: [3, 8], sale: [0.3, 3.2], fonte: 'Ricetta classica americana (circa 190 g di farina, 300 ml di latte, 1 uovo, 40 g di burro, 1 cucchiaio di zucchero, 3-4 cucchiaini di lievito, sale): liquidi circa 160%, lievito circa 7%.', indicativo: true };
REGOLE_BASE.salutare.pancake = { acqua: [140, 220], uova: [0, 50], zuccheri: [0, 8], grassi: [0, 20], lievito: [1, 6], sale: [0, 1.5], integrali: [50, 100], indicativo: true };
REGOLE_BASE.macrobiotico.pancake = { acqua: [170, 240], zuccheri: [0, 5], grassi: [0, 25], lievito: [0.5, 4], sale: [0, 1.2], integrali: [50, 100], fonte: `${FG}, "Banana pancakes con noci e farina di farro integrale" (blog mipiacemifabene, 2020): 90 g di farina di farro integrale, mezza banana matura schiacciata, 3 noci, un pizzico di bicarbonato, vaniglia, circa 150 g di latte vegetale. Liquidi circa 209% (compresa l'acqua della banana), grassi circa 17% (dalle noci), niente zucchero: la dolcezza viene dalla banana.`, obiettivo: { acqua: 208, grassi: 17, lievito: 1.7, sale: 0, altro: { bananapurea: 67, noci: 17, banane: 67 } } };
REGOLE_BASE.vegetale.pancake = { acqua: [170, 240], zuccheri: [0, 10], grassi: [0, 25], lievito: [0.5, 5], sale: [0, 1.2], fonte: REGOLE_BASE.macrobiotico.pancake.fonte };

// Note comuni agli stili (mostrate nella pagina Fonti e nel semaforo).
REGOLE_BASE.salutare._fonte = 'Intervalli dell\'app, indicativi: zuccheri circa un terzo in meno e grassi circa un quinto in meno rispetto al tradizionale; almeno metà delle farine integrali o semintegrali.';
REGOLE_BASE.macrobiotico._fonte = 'Intervalli indicativi ricavati da ricette di dolci in stile macrobiotico e "macromediterraneo" (es. ricette ispirate a Franco Berrino). Le fonti con numeri precisi sono poche: modificali secondo la tua esperienza.';

// Ingredienti proposti quando bisogna AGGIUNGERE qualcosa che manca nella ricetta.
export const CORRETTORI = {
  tradizionale: { zuccheri: 'zucchero', grassi: 'burro', acqua: 'latte', uova: 'uovo', lievito: 'lievito', sale: 'sale', addensanti: 'amidomais' },
  salutare: { zuccheri: 'zcanna', grassi: 'olioevo', acqua: 'lattepS', uova: 'uovo', lievito: 'lievito', sale: 'sale', addensanti: 'amidomais' },
  macrobiotico: { zuccheri: 'maltoriso', grassi: 'oliomais', acqua: 'soia', uova: null, lievito: 'lievitocasa', sale: 'salemarino', addensanti: 'kuzu', lievitoBirra: 'birrasecco' },
  vegetale: { zuccheri: 'zcanna', grassi: 'oliogirasole', acqua: 'soia', uova: null, lievito: 'lievito', sale: 'sale', addensanti: 'amidomais', lievitoBirra: 'birrasecco' },
};
for (const st of ['tradizionale', 'salutare']) CORRETTORI[st].lievitoBirra = 'birrasecco';

// Sostituzioni per lo stile vegetale: ingredienti di origine animale -> alternativa vegetale.
export const SOSTITUZIONI_VEG = {
  burro: { con: 'oliogirasole' }, latte: { con: 'soia' }, lattepS: { con: 'soia' }, yogurt: { con: 'soia' },
  panna: { con: 'soia' }, ricotta: { con: 'soia', fattore: 0.8, perche: 'circa la stessa acqua; in alternativa tofu frullato' },
  uovo: { con: 'soia' }, tuorlo: { con: 'soia' }, albume: { con: 'soia' }, miele: { con: 'acero' },
};

// Sostituzioni proposte per lo stile macrobiotico: ingrediente non ammesso -> alternativa.
// La quantità si calcola mantenendo uguale zuccheri, grasso o acqua (vedi calcolo.js).
// "fattore" (grammi di alternativa per 1 g tolto) serve solo dove non c'è un criterio chiaro: valori indicativi.
export const SOSTITUZIONI_MACRO = {
  burro: { con: 'oliomais' },
  latte: { con: 'soia' },
  lattepS: { con: 'soia' },
  yogurt: { con: 'soia' },
  panna: { con: 'soia' },
  ricotta: { con: 'soia', fattore: 0.8, perche: 'circa la stessa acqua; in alternativa tofu frullato' },
  zucchero: { con: 'maltoriso' },
  zvelo: { con: 'maltoriso' },
  uovo: { con: 'soia' },
  tuorlo: { con: 'soia' },
  albume: { con: 'soia' },
  cioccolato: { con: 'cacao', fattore: 0.5, perche: 'cacao amaro, da addolcire con malto' },
};

// Cottura consigliata per forno STATICO, preriscaldato, teglia di misura casalinga (es. 22-26 cm).
// Valori indicativi da ricette casalinghe italiane comuni; vedi FONTI.md.
export const COTTURA = {
  torta: { temp: [170, 180], tempo: [40, 50], prova: 'stecchino asciutto al centro' },
  plumcake: { temp: [160, 175], tempo: [50, 60], prova: 'stecchino asciutto al centro; la crepa in superficie è normale' },
  panspagna: { temp: [170, 180], tempo: [30, 40], prova: 'superficie dorata ed elastica al tocco; non aprire il forno nei primi 20 minuti' },
  muffin: { temp: [180, 190], tempo: [20, 25], prova: 'stecchino asciutto al centro' },
  biscotti: { temp: [170, 180], tempo: [12, 18], prova: 'bordi appena dorati: induriscono raffreddando' },
  frolla: { temp: [170, 180], tempo: [30, 40], prova: 'bordi e fondo dorati (per biscotti di frolla: 12-15 minuti)' },
  crepes: {
    fornello: {
      tradizionale: 'Padella antiaderente da 22-24 cm ben calda e appena unta: versa un mestolino di pastella, ruota la padella per stenderla sottile, cuoci 1-2 minuti finché si stacca, gira e cuoci ancora 1 minuto.',
      salutare: 'Padella antiaderente da 22-24 cm ben calda e appena unta: versa un mestolino di pastella, ruota la padella per stenderla sottile, cuoci 1-2 minuti finché si stacca, gira e cuoci ancora 1 minuto.',
      macrobiotico: 'Padella antiaderente da 22-24 cm ben calda e appena unta con olio: versa un mestolino di pastella, ruota per stenderla sottile, cuoci 1-2 minuti finché si stacca, gira e cuoci ancora 1 minuto. La pastella di grano saraceno va mescolata prima di ogni crêpe.',
      vegetale: 'Padella antiaderente da 22-24 cm ben calda e appena unta con olio: versa un mestolino di pastella, ruota per stenderla sottile, cuoci 1-2 minuti finché si stacca, gira e cuoci ancora 1 minuto.',
    },
  },
  pancake: {
    fornello: {
      tradizionale: 'Padella antiaderente dal fondo spesso, a fuoco medio, appena unta: versa un mestolino di pastella senza stenderla, cuoci 2-3 minuti finché in superficie compaiono le bollicine, gira e cuoci ancora 1-2 minuti.',
      salutare: 'Padella antiaderente dal fondo spesso, a fuoco medio, appena unta: versa la pastella a cucchiaiate, cuoci 2-3 minuti finché compaiono le bollicine, gira e cuoci ancora 1-2 minuti.',
      macrobiotico: 'Padella antiaderente dal fondo spesso con un goccio d\'olio: quando la temperatura è stabile versa la pastella a cucchiaiate e cuoci i pancake da entrambi i lati (2-3 minuti per lato, fuoco medio-basso).',
      vegetale: 'Padella antiaderente dal fondo spesso con un goccio d\'olio, fuoco medio-basso: versa la pastella a cucchiaiate, cuoci 2-3 minuti finché compaiono le bollicine, gira e cuoci ancora 1-2 minuti.',
    },
  },
  cucchiaio: {
    fornello: {
      tradizionale: 'Budino: porta a bollore il latte con amido e zucchero mescolando, cuoci 1-2 minuti. Panna cotta: scalda la panna senza bollire e sciogli la gelatina ammollata. Poi almeno 4 ore in frigorifero.',
      salutare: 'Budino: porta a bollore mescolando e cuoci 1-2 minuti da quando addensa. Con l\'agar-agar fai bollire 2 minuti. Poi almeno 3-4 ore in frigorifero.',
      macrobiotico: 'Sciogli kuzu o agar-agar nel liquido freddo, porta a bollore mescolando (kuzu 1-2 minuti finché è trasparente, agar almeno 2 minuti). Rapprende raffreddando: 2-3 ore in frigorifero.',
      vegetale: 'Creme di anacardi: frulla e metti in frigorifero almeno 2 ore. Con l\'agar-agar fai bollire 2 minuti nel latte vegetale. Budino di chia: almeno 2 ore (meglio una notte) in frigorifero.',
    },
  },
  lievitati: { temp: [175, 185], tempo: [25, 35], prova: 'superficie dorata; prima di infornare l\'impasto deve raddoppiare di volume (circa 1-3 ore)' },
  crema: {
    fornello: {
      tradizionale: 'Sul fuoco medio, mescolando sempre: porta a bollore e cuoci ancora 1-2 minuti da quando addensa.',
      salutare: 'Sul fuoco medio, mescolando sempre: porta a bollore e cuoci ancora 1-2 minuti da quando addensa.',
      vegetale: 'Sul fuoco medio, mescolando sempre: porta a bollore e cuoci 1-2 minuti finché addensa. Le creme di frutta secca frullata (anacardi) non si cuociono: si rassodano in frigorifero.',
      macrobiotico: 'Sciogli kuzu o amido nel liquido freddo, poi porta a bollore mescolando e cuoci 1-2 minuti, finché diventa lucida e trasparente. Con l\'agar-agar fai bollire almeno 2 minuti: rapprende raffreddando.',
    },
  },
};

// Quanto impasto serve (valori indicativi, modificabili in futuro):
// - PORZIONE_G: grammi di dolce per una porzione (per muffin e biscotti: per un pezzo);
// - RESA_TEGLIA: grammi di impasto per ogni cm² di teglia, ricavati dalle ricette modello
//   (es. pan di Spagna classico 600 g in teglia da 24 cm = 1,3 g/cm²; quattro quarti 800 g in stampo 25x11 = 2,9 g/cm²).
export const PORZIONE_G = { torta: 90, plumcake: 80, panspagna: 60, muffin: 85, biscotti: 20, frolla: 50, crema: 80, lievitati: 70, cucchiaio: 120, crepes: 50, pancake: 60 };
export const RESA_TEGLIA = { torta: 1.8, plumcake: 2.9, panspagna: 1.3, frolla: 1.0 };
export const NOME_PORZIONE = { muffin: ['muffin', 'muffin'], biscotti: ['biscotto', 'biscotti'], crepes: ['crêpe', 'crêpes'], pancake: ['pancake', 'pancake'] };
