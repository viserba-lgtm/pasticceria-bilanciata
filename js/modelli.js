// Ricette modello da cui partire. Le dosi sono quelle tipiche delle ricette casalinghe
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
    id: 'm-panspagna', nome: 'Pan di Spagna', stile: 'tradizionale', tipo: 'panspagna', porzioni: 10,
    righe: [R('uovo', 300), R('zucchero', 150), R('farina00', 75), R('fecola', 75), R('sale', 1), R('vaniglia', 2)],
    note: 'Montare a lungo uova e zucchero. Teglia di 24 cm.',
  },
  {
    id: 'm-frolla', nome: 'Pasta frolla 3:2:1', stile: 'tradizionale', tipo: 'frolla', porzioni: 10,
    righe: [R('farina00', 300), R('burro', 200), R('zucchero', 100), R('uovo', 50), R('sale', 1), R('limone', 5)],
    note: 'Per una crostata di 24-26 cm.',
  },
  {
    id: 'm-muffin', nome: 'Muffin semplici', stile: 'tradizionale', tipo: 'muffin', porzioni: 12,
    righe: [R('farina00', 250), R('zucchero', 120), R('burro', 100), R('uovo', 100), R('latte', 200, 'ml'), R('lievito', 12), R('sale', 2)],
  },
  {
    id: 'm-pasticcera', nome: 'Crema pasticcera', stile: 'tradizionale', tipo: 'crema', porzioni: 8,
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
    id: 'm-cremamacro', nome: 'Crema di soia al kuzu', stile: 'macrobiotico', tipo: 'crema', porzioni: 6,
    righe: [R('soia', 500, 'ml'), R('maltoriso', 80), R('kuzu', 35), R('salemarino', 0.5), R('limone', 3)],
    note: 'Sciogliere il kuzu nella bevanda fredda prima di scaldare.',
  },
];
