// Ingredienti di base. Valori per 100 g di prodotto.
// Ogni voce ha la sua fonte; "indicativo: true" = valore approssimato o molto variabile
// (controllare l'etichetta della propria confezione). Tutto è modificabile dall'app.
//
// Campi:
//  cat: farina | dolcificante | grasso | liquido | uovo | lievitante | sale | addensante | altro
//  acqua, zuccheri, grassi, proteine: g per 100 g
//  integrale: true per farine integrali o semintegrali
//  raffinato: true se contiene zucchero raffinato
//  aggiunto: true se i suoi zuccheri contano come "zuccheri aggiunti" (dolcificanti, cioccolato)
//  macro: "no" = non previsto nel macrobiotico, "evitato" = di solito evitato, assente = ammesso
//  potere: solo lievitanti, forza rispetto al lievito per dolci (1 = uguale)
//  birra: solo lievito di birra, grammi di secco equivalenti per 1 g
//  animale: di origine animale (non ammesso nello stile vegetale)
//  densita: g per ml (per inserire i liquidi in ml)
//  allergeni: dai 14 dell'allegato II del Reg. UE 1169/2011
//  prezzo: euro al kg (da inserire), 0 = non indicato

export const FONTI = {
  CREA: 'Tabelle di composizione degli alimenti CREA Alimenti e Nutrizione (alimentinutrizione.it), verificate a dicembre 2026',
  STIMA_DATTERI: 'Stima dell\'app: datteri frullati con un po\' d\'acqua (circa 25% acqua, 55% zuccheri); controlla l\'etichetta',
  STIMA: 'Stima dell\'app: a metà tra farina 0 e integrale CREA (le tabelle CREA non hanno le farine tipo 1 e 2)',
  USDA: 'USDA FoodData Central (SR Legacy), valori verificati sulla banca dati a dicembre 2026 (tranne semi di lino, semi di chia, fragole, confettura e mele, ancora da ricontrollare)',
  ETICHETTA: 'Etichette di prodotti in commercio: valore indicativo, controlla la tua confezione',
  NESSUNA: 'Nessuna fonte affidabile trovata: valore molto indicativo, inserisci quello della tua etichetta',
  CONVENZIONE: 'Convenzione dell\'app (vedi FONTI.md)',
  REGINASAPONE: 'La Regina del Sapone, "6 alternative al lievito artificiale per dolci" (lareginadelsapone.com, 2013)',
};

export const ALLERGENI = [
  'glutine', 'crostacei', 'uova', 'pesce', 'arachidi', 'soia', 'latte',
  'frutta a guscio', 'sedano', 'senape', 'sesamo', 'solfiti', 'lupini', 'molluschi',
];

const I = (id, nome, cat, v, extra = {}) => ({
  id, nome, cat,
  acqua: v[0], zuccheri: v[1], grassi: v[2], proteine: v[3],
  allergeni: [], prezzo: 0, densita: 1, ...extra,
});

export const INGREDIENTI_BASE = [
  // FARINE E AMIDI          [acqua, zuccheri, grassi, proteine]
  I('farina00', 'Farina 00', 'farina', [14.2, 1.7, 0.7, 11.0], { allergeni: ['glutine'], fonte: 'CREA' }),
  I('farina0', 'Farina 0', 'farina', [14.2, 1.8, 1.0, 11.5], { allergeni: ['glutine'], fonte: 'CREA' }),
  I('farina1', 'Farina tipo 1 (semintegrale)', 'farina', [13.8, 1.9, 1.3, 11.7], { integrale: true, allergeni: ['glutine'], fonte: 'STIMA', indicativo: true }),
  I('farina2', 'Farina tipo 2 (semintegrale)', 'farina', [13.6, 2.0, 1.6, 11.8], { integrale: true, allergeni: ['glutine'], fonte: 'STIMA', indicativo: true }),
  I('farinaint', 'Farina integrale di grano tenero', 'farina', [13.4, 2.1, 1.9, 11.9], { integrale: true, allergeni: ['glutine'], fonte: 'CREA' }),
  I('farro', 'Farina integrale di farro', 'farina', [11.0, 6.8, 2.4, 14.6], { integrale: true, allergeni: ['glutine'], fonte: 'USDA' }),
  I('riso', 'Farina di riso integrale', 'farina', [12.0, 0.7, 2.8, 7.2], { integrale: true, fonte: 'USDA' }),
  I('mais', 'Farina di mais fioretto', 'farina', [10.3, 0.6, 3.6, 8.1], { fonte: 'USDA', indicativo: true }),
  I('saraceno', 'Farina di grano saraceno', 'farina', [11.2, 2.6, 3.1, 12.6], { integrale: true, fonte: 'USDA' }),
  I('avena', 'Fiocchi o farina d\'avena', 'farina', [10.8, 1.0, 6.5, 13.2], { integrale: true, allergeni: ['glutine'], fonte: 'USDA', nota: 'L\'avena è tra i cereali con glutine per la legge europea, salvo prodotti certificati senza glutine.' }),
  I('farrofiocchi', 'Fiocchi di farro', 'farina', [11, 6.8, 2.4, 14.6], { integrale: true, allergeni: ['glutine'], fonte: 'USDA', indicativo: true, nota: 'Valori del farro intero.' }),
  I('risosoffiato', 'Riso soffiato', 'farina', [4, 0.5, 0.6, 6], { fonte: 'ETICHETTA', indicativo: true }),
  I('amidomais', 'Amido di mais (maizena)', 'farina', [8.3, 0, 0.1, 0.3], { amido: true, fonte: 'USDA' }),
  I('fecola', 'Fecola di patate', 'farina', [17.0, 0, 0.1, 0.1], { amido: true, fonte: 'ETICHETTA', indicativo: true }),

  // DOLCIFICANTI
  I('zucchero', 'Zucchero semolato', 'dolcificante', [0.5, 99.5, 0, 0], { raffinato: true, aggiunto: true, macro: 'no', fonte: 'CREA', nota: 'Le tabelle CREA scrivono 104,5 g di zuccheri perché li esprimono come glucosio e fruttosio; in peso il saccarosio è il 99,5%.' }),
  I('zvelo', 'Zucchero a velo', 'dolcificante', [0, 97, 0, 0], { raffinato: true, aggiunto: true, macro: 'no', fonte: 'ETICHETTA', indicativo: true }),
  I('zcanna', 'Zucchero di canna integrale (mascobado)', 'dolcificante', [2.5, 90, 0, 0.5], { aggiunto: true, macro: 'evitato', fonte: 'ETICHETTA', indicativo: true }),
  I('miele', 'Miele', 'dolcificante', [17.1, 82.1, 0, 0.3], { animale: true, aggiunto: true, macro: 'evitato', fonte: 'USDA' }),
  I('acero', 'Sciroppo d\'acero', 'dolcificante', [32.4, 60.5, 0.1, 0], { aggiunto: true, fonte: 'USDA', densita: 1.32 }),
  I('maltoriso', 'Malto di riso (tradizionale, con orzo)', 'dolcificante', [21, 46.4, 0.4, 1.5], { aggiunto: true, allergeni: ['glutine'], fonte: 'ETICHETTA', indicativo: true, nota: 'Molti malti di riso tradizionali contengono orzo maltato: controlla l\'etichetta per il glutine. Oltre agli zuccheri contiene circa 30 g di altri carboidrati (destrine).' }),
  I('sciropporiso', 'Sciroppo di riso (senza orzo)', 'dolcificante', [22, 76.8, 0.2, 0.5], { aggiunto: true, fonte: 'ETICHETTA', indicativo: true }),
  I('maltoorzo', 'Malto d\'orzo', 'dolcificante', [24, 50, 0, 1], { aggiunto: true, allergeni: ['glutine'], fonte: 'ETICHETTA', indicativo: true }),
  I('datteri', 'Datteri secchi denocciolati', 'dolcificante', [20.5, 63.4, 0.4, 2.5], { aggiunto: true, fonte: 'USDA' }),
  I('uvetta', 'Uvetta', 'dolcificante', [15.5, 65.2, 0.3, 3.3], { aggiunto: true, allergeni: ['solfiti'], fonte: 'USDA', nota: 'Alcune uvette sono trattate con solfiti: controlla l\'etichetta.' }),
  I('succomela', 'Succo di mela (senza zuccheri aggiunti)', 'dolcificante', [88.2, 9.6, 0.1, 0.1], { aggiunto: true, fonte: 'USDA', densita: 1.04 }),
  I('agave', 'Sciroppo d\'agave', 'dolcificante', [23, 68, 0.5, 0.1], { aggiunto: true, densita: 1.35, fonte: 'USDA' }),
  I('pastadatteri', 'Pasta di datteri', 'dolcificante', [25, 55, 0.4, 2], { aggiunto: true, fonte: 'STIMA_DATTERI', indicativo: true }),
  I('amasake', 'Amasake di riso', 'dolcificante', [75, 15, 1, 2], { aggiunto: true, fonte: 'NESSUNA', indicativo: true }),

  // GRASSI
  I('burro', 'Burro', 'grasso', [14.1, 1.1, 83.4, 0.8], { animale: true, allergeni: ['latte'], macro: 'no', fonte: 'CREA' }),
  I('olioevo', 'Olio extravergine di oliva', 'grasso', [0, 0, 99.9, 0], { densita: 0.91, fonte: 'CREA' }),
  I('oliogirasole', 'Olio di semi di girasole', 'grasso', [0, 0, 100, 0], { densita: 0.92, fonte: 'CREA' }),
  I('oliococco', 'Olio di cocco', 'grasso', [0, 0, 99.1, 0], { fonte: 'USDA' }),
  I('oliomais', 'Olio di semi di mais', 'grasso', [0, 0, 100, 0], { densita: 0.92, fonte: 'CREA' }),
  I('tahini', 'Tahin (crema di sesamo)', 'grasso', [3.0, 0.5, 53.8, 17.0], { allergeni: ['sesamo'], fonte: 'USDA' }),

  // LIQUIDI
  I('acqua', 'Acqua', 'liquido', [100, 0, 0, 0], { fonte: 'CONVENZIONE' }),
  I('latte', 'Latte intero', 'liquido', [87.0, 4.9, 3.6, 3.3], { animale: true, allergeni: ['latte'], macro: 'no', densita: 1.03, fonte: 'CREA' }),
  I('lattepS', 'Latte parzialmente scremato', 'liquido', [88.5, 5.0, 1.5, 3.5], { animale: true, allergeni: ['latte'], macro: 'no', densita: 1.03, fonte: 'CREA' }),
  I('soia', 'Bevanda di soia (senza zucchero)', 'liquido', [92.0, 0.5, 1.9, 3.3], { allergeni: ['soia'], densita: 1.03, fonte: 'ETICHETTA', indicativo: true }),
  I('bevriso', 'Bevanda di riso', 'liquido', [89.0, 5.0, 1.0, 0.3], { densita: 1.03, fonte: 'ETICHETTA', indicativo: true }),
  I('bevavena', 'Bevanda di avena', 'liquido', [89.0, 4.0, 1.5, 1.0], { allergeni: ['glutine'], densita: 1.03, fonte: 'ETICHETTA', indicativo: true }),
  I('bevmandorla', 'Bevanda di mandorla', 'liquido', [96.0, 0.1, 1.1, 0.5], { allergeni: ['frutta a guscio'], densita: 1.02, fonte: 'ETICHETTA', indicativo: true }),
  I('aceto', 'Aceto di mele', 'liquido', [93.8, 0.4, 0, 0], { densita: 1.01, fonte: 'USDA', nota: 'Acido per attivare il bicarbonato: circa 80 ml di aceto e 10 g di bicarbonato per 500 g di farina (La Regina del Sapone).' }),
  I('limonesucco', 'Succo di limone', 'liquido', [92.3, 2.5, 0.2, 0.4], { densita: 1.03, fonte: 'USDA' }),
  I('succoarancia', 'Succo d\'arancia', 'liquido', [88.3, 8.4, 0.2, 0.7], { densita: 1.04, fonte: 'USDA' }),
  I('zucca', 'Purea di zucca cotta', 'liquido', [93.7, 2.1, 0.1, 0.7], { fonte: 'USDA', nota: 'Nei muffin vegetali sostituisce parte del grasso e dei liquidi.' }),
  I('yogsoia', 'Yogurt di soia (bianco)', 'liquido', [85, 1.5, 2.5, 4], { allergeni: ['soia'], fonte: 'ETICHETTA', indicativo: true }),
  I('yogurt', 'Yogurt intero', 'liquido', [87.0, 4.3, 3.9, 3.8], { animale: true, allergeni: ['latte'], macro: 'no', fonte: 'CREA' }),
  I('panna', 'Panna da montare (35% grassi)', 'liquido', [58.5, 3.4, 35.0, 2.3], { animale: true, allergeni: ['latte'], macro: 'no', densita: 1.0, fonte: 'CREA' }),

  // UOVA (peso senza guscio)
  I('uovo', 'Uovo intero (senza guscio)', 'uovo', [77.1, 0, 8.7, 12.4], { animale: true, allergeni: ['uova'], macro: 'no', fonte: 'CREA', nota: 'Un uovo medio pesa circa 50 g senza guscio (indicativo).' }),
  I('tuorlo', 'Tuorlo', 'uovo', [53.5, 0, 29.1, 15.8], { animale: true, allergeni: ['uova'], macro: 'no', fonte: 'CREA', nota: 'Un tuorlo medio pesa circa 18-20 g (indicativo).' }),
  I('albume', 'Albume', 'uovo', [87.7, 0, 0, 10.7], { animale: true, allergeni: ['uova'], macro: 'no', fonte: 'CREA', nota: 'Un albume medio pesa circa 30-33 g (indicativo).' }),

  // LIEVITANTI
  I('lievito', 'Lievito per dolci', 'lievitante', [5, 0, 0, 0], { potere: 1, fonte: 'CONVENZIONE' }),
  I('birrasecco', 'Lievito di birra secco', 'lievitante', [5, 0, 0, 0], { potere: 0, birra: 1, fonte: 'CONVENZIONE', nota: 'Per i lievitati dolci. 1 g di secco equivale a circa 2-2,5 g di fresco.' }),
  I('pastamadre', 'Pasta madre (lievito naturale da pane, pasta acida)', 'lievitante', [33, 0, 0.7, 7], { potere: 0, birra: 0.05, farinaInterna: 0.67, allergeni: ['glutine'], fonte: 'CONVENZIONE', indicativo: true, nota: 'Pasta madre solida (idratazione circa 50%: due terzi farina, un terzo acqua; la sua farina conta nella base di calcolo). Regola pratica: 100 g di pasta madre lievitano come circa 10-12 g di lievito di birra fresco, cioè circa 5 g di secco. Tempi lunghi: rinfresco la sera prima e 2-3 lievitazioni.' }),
  I('birrafresco', 'Lievito di birra fresco', 'lievitante', [70, 0, 0, 0], { potere: 0, birra: 0.45, fonte: 'CONVENZIONE', indicativo: true, nota: 'In Cucina botanica 5 g di secco = 10 g di fresco e 8 g = 20 g: l\'app usa 1 g fresco = 0,45 g secco.' }),
  I('lievitocremor', 'Lievito per dolci al cremor tartaro', 'lievitante', [5, 0, 0, 0], { potere: 1, fonte: 'CONVENZIONE' }),
  I('lievitocasa', 'Lievito naturale per dolci (cremor tartaro e bicarbonato)', 'lievitante', [5, 0, 0, 0], { potere: 1, fonte: 'REGINASAPONE', nota: 'Miscela: 100 g di cremor tartaro, 70 g di bicarbonato, 30 g di amido di mais. Dose: 25 g per 500 g di farina (5%). Il bicarbonato è il 35% della miscela: forza circa pari al lievito per dolci (35% x 3 = 1,05).' }),
  I('bicarbonato', 'Bicarbonato di sodio', 'lievitante', [0, 0, 0, 0], { potere: 3, fonte: 'CONVENZIONE', indicativo: true, nota: 'Agisce solo con un acido (cremor tartaro, limone, aceto, yogurt, succo di mela): va mescolato alla farina prima dei liquidi. Il "potere 3" è un\'approssimazione. Senza cremor tartaro: circa 10 g ogni 500 g di farina con 80 ml di aceto di mele o uno yogurt (La Regina del Sapone).' }),
  I('cremor', 'Cremor tartaro', 'lievitante', [0, 0, 0, 0], { potere: 0, fonte: 'CONVENZIONE', nota: 'È l\'acido che attiva il bicarbonato: di solito circa 2 parti di cremor tartaro per 1 di bicarbonato.' }),

  // SALE
  I('sale', 'Sale fino', 'sale', [0, 0, 0, 0], { fonte: 'CONVENZIONE' }),
  I('salemarino', 'Sale marino integrale', 'sale', [0, 0, 0, 0], { fonte: 'CONVENZIONE' }),

  // ADDENSANTI
  I('kuzu', 'Kuzu', 'addensante', [14, 0, 0.1, 0.2], { fonte: 'ETICHETTA', indicativo: true }),
  I('gelatina', 'Gelatina in fogli (colla di pesce)', 'addensante', [13, 0, 0.1, 85.6], { potereAddensante: 4, animale: true, macro: 'no', fonte: 'USDA', indicativo: true, nota: 'Di origine animale. Va ammollata e sciolta nel liquido caldo, senza bollire. Forza indicativa: circa metà dell\'agar-agar.' }),
  I('agar', 'Agar-agar in polvere', 'addensante', [8.7, 3.0, 0.3, 6.2], { fonte: 'USDA', indicativo: true, nota: 'Molto più forte del kuzu: bastano pochi grammi per mezzo litro.' }),

  // ALTRO
  I('cacao', 'Cacao amaro in polvere', 'altro', [3.0, 1.8, 13.7, 19.6], { fonte: 'USDA' }),
  I('cioccolato', 'Cioccolato fondente 70%', 'altro', [1.4, 24.2, 42.6, 7.8], { raffinato: true, aggiunto: true, macro: 'no', allergeni: ['latte', 'soia'], fonte: 'USDA', nota: 'Allergeni da verificare in etichetta (spesso tracce di latte, lecitina di soia).' }),
  I('mandorle', 'Mandorle / farina di mandorle', 'altro', [4.4, 4.4, 49.9, 21.2], { allergeni: ['frutta a guscio'], fonte: 'USDA' }),
  I('nocciole', 'Nocciole', 'altro', [5.3, 4.3, 60.8, 15.0], { allergeni: ['frutta a guscio'], fonte: 'USDA' }),
  I('noci', 'Noci', 'altro', [4.1, 2.6, 65.2, 15.2], { allergeni: ['frutta a guscio'], fonte: 'USDA' }),
  I('pistacchi', 'Pistacchi', 'altro', [4.4, 7.7, 45.3, 20.2], { allergeni: ['frutta a guscio'], fonte: 'USDA' }),
  I('anacardi', 'Anacardi', 'altro', [5.2, 5.9, 43.9, 18.2], { allergeni: ['frutta a guscio'], fonte: 'USDA' }),
  I('cocco', 'Cocco rapè (disidratato)', 'altro', [3.0, 7.4, 64.5, 6.9], { fonte: 'USDA' }),
  I('lino', 'Semi di lino', 'altro', [7, 1.6, 42.2, 18.3], { fonte: 'USDA' }),
  I('chia', 'Semi di chia', 'altro', [5.8, 0, 30.7, 16.5], { potereAddensante: 0.4, fonte: 'USDA', nota: 'Assorbono liquido e addensano: nei dolci al cucchiaio valgono come addensante (forza indicativa).' }),
  I('carote', 'Carote grattugiate', 'altro', [88.3, 4.7, 0.2, 0.9], { pezzi: true, fonte: 'USDA', nota: 'Grattugiate trattengono quasi tutta la loro acqua: per questo di solito non contano nei liquidi. Se le frulli in purea, togli la spunta "a pezzi".' }),
  I('pere', 'Pere (a pezzi)', 'altro', [84, 9.8, 0.1, 0.4], { pezzi: true, fonte: 'USDA', nota: 'Una pera media pesa circa 180 g (indicativo).' }),
  I('banane', 'Banane (a pezzi)', 'altro', [74.9, 12.2, 0.3, 1.1], { pezzi: true, fonte: 'USDA' }),
  I('bananapurea', 'Banana matura (schiacciata nell\'impasto)', 'altro', [74.9, 12.2, 0.3, 1.1], { fonte: 'USDA', nota: 'Schiacciata con la forchetta si scioglie nell\'impasto: la sua acqua conta nei liquidi e dà dolcezza senza zucchero aggiunto. Una banana media sbucciata pesa circa 120 g (indicativo).' }),
  I('pesche', 'Pesche (a fette)', 'altro', [88.9, 8.4, 0.3, 0.9], { pezzi: true, fonte: 'USDA' }),
  I('tofu', 'Tofu al naturale', 'altro', [84.6, 0.6, 4.8, 8.1], { allergeni: ['soia'], fonte: 'USDA', nota: 'Frullato fa da base cremosa al posto di ricotta e formaggio fresco.' }),
  I('fichi', 'Fichi freschi', 'altro', [79.1, 16.3, 0.3, 0.8], { fonte: 'USDA' }),
  I('fragole', 'Fragole', 'altro', [91, 4.9, 0.3, 0.7], { pezzi: true, fonte: 'USDA' }),
  I('mascarpone', 'Mascarpone', 'altro', [48, 3.5, 42, 5], { animale: true, allergeni: ['latte'], macro: 'no', fonte: 'ETICHETTA', indicativo: true }),
  I('confettura', 'Confettura (per farcire)', 'altro', [30, 48.5, 0.1, 0.4], { aggiunto: true, pezzi: true, fonte: 'USDA', indicativo: true }),
  I('mele', 'Mele fresche (a pezzi)', 'altro', [85.6, 10.4, 0.2, 0.3], { pezzi: true, fonte: 'USDA', nota: 'Una mela media pesa circa 180 g (indicativo).' }),
  I('ricotta', 'Ricotta vaccina', 'altro', [75.7, 3.5, 10.9, 8.8], { animale: true, allergeni: ['latte'], macro: 'no', fonte: 'CREA' }),
  I('limone', 'Scorza di limone grattugiata', 'altro', [81.6, 4.2, 0.3, 1.5], { fonte: 'USDA' }),
  I('vaniglia', 'Vaniglia / aromi', 'altro', [0, 0, 0, 0], { fonte: 'CONVENZIONE' }),
];

export const CATEGORIE = {
  farina: 'Farine e amidi',
  dolcificante: 'Dolcificanti',
  grasso: 'Grassi',
  liquido: 'Liquidi',
  uovo: 'Uova',
  lievitante: 'Lievitanti',
  sale: 'Sale',
  addensante: 'Addensanti',
  altro: 'Altro',
};
