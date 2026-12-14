// Prove dei calcoli: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizza, scala, sostituzione, alternative, areaTeglia, consigliCottura, costoRicetta, mediaStelle, proponiDosi, dosiPerObiettivo } from '../js/calcolo.js';
import { INGREDIENTI_BASE } from '../js/ingredienti.js';
import { REGOLE_BASE } from '../js/regole.js';
import { MODELLI } from '../js/modelli.js';

const db = Object.fromEntries(INGREDIENTI_BASE.map((i) => [i.id, i]));
const modello = (id) => structuredClone(MODELLI.find((m) => m.id === id));
const param = (a, p) => a.semaforo.find((s) => s.param === p);
const vicino = (a, b, tol = 0.6) => assert.ok(Math.abs(a - b) <= tol, `${a} non è vicino a ${b}`);

test('tutti i modelli usano ingredienti esistenti', () => {
  for (const m of MODELLI) for (const r of m.righe) assert.ok(db[r.ing], `${m.id}: manca ${r.ing}`);
});

test('tutti i modelli risultano equilibrati (semaforo verde)', () => {
  for (const m of MODELLI) {
    const a = analizza(m, db, REGOLE_BASE);
    const nonVerdi = [...a.semaforo, ...a.avvisiStile].filter((s) => s.stato !== 'verde');
    assert.equal(nonVerdi.length, 0, `${m.nome}: ${nonVerdi.map((s) => s.testo).join(' | ')}`);
  }
});

test('TRADIZIONALE - ciambellone: percentuali calcolate a mano', () => {
  const a = analizza(modello('m-ciambellone'), db, REGOLE_BASE);
  // latte 120 ml x 1,03 = 123,6 g; totale = 300+200+150+100+123,6+16+2+5 = 896,6 g
  vicino(a.totale, 896.6, 0.01);
  assert.equal(a.base, 300);
  vicino(param(a, 'zuccheri').valore, 66.7);          // 200/300
  // grassi: olio 100 + uova 150*8,7% (13,05) + latte 123,6*3,6% (4,45) + farina 300*0,7% (2,1) + limone 0,015 = 119,6 -> 39,9%
  vicino(param(a, 'grassi').valore, 39.9);
  // acqua: uova 115,65 + latte 107,5 + lievito 0,8 + limone 4,08 + zucchero 1 = 229 -> 76,3%
  vicino(param(a, 'acqua').valore, 76.2);
  vicino(param(a, 'uova').valore, 50);
  vicino(param(a, 'lievito').valore, 5.3);
  assert.deepEqual(a.allergeni.sort(), ['glutine', 'latte', 'uova']);
  assert.match(a.etichettaZuccheri, /zucchero raffinato/);
});

test('TRADIZIONALE - liquidi scarsi: semaforo rosso e correzione in grammi', () => {
  const r = modello('m-ciambellone');
  r.righe = r.righe.filter((x) => x.ing !== 'latte'); // tolgo il latte
  const a = analizza(r, db, REGOLE_BASE);
  const acqua = param(a, 'acqua');
  // acqua = 115,65 + 0,8 + 4,08 = 120,5 -> 40,2% (minimo 65)
  vicino(acqua.valore, 40.2);
  assert.equal(acqua.stato, 'rosso');
  // obiettivo 65 + 0,2*45 = 74% -> servono (74-40,18)/100*300 = 101,5 g di acqua -> latte 87,5% -> 116 g
  assert.equal(acqua.correzione.ing, 'latte');
  vicino(acqua.correzione.quantita, 116, 1.5);
  assert.equal(a.statoGenerale, 'rosso');
});

test('SALUTARE - torta di mele: mele fuori impasto e farine integrali', () => {
  const a = analizza(modello('m-melesalutare'), db, REGOLE_BASE);
  assert.equal(a.base, 250);
  vicino(param(a, 'integrali').valore, 100);
  // zuccheri: 110 * 90% = 99 -> 39,6%
  vicino(param(a, 'zuccheri').valore, 39.6);
  // le mele non contano nell'acqua: uova 77,1 + yogurt 130,5 + canna 2,75 + lievito 0,7 + limone 4,08 = 215,1 -> 86%
  vicino(param(a, 'acqua').valore, 86.0);
  assert.equal(a.statoGenerale, 'verde');
});

test('SALUTARE - zucchero bianco e farina 00 danno avvisi', () => {
  const r = modello('m-melesalutare');
  r.righe = r.righe.map((x) => (x.ing === 'zcanna' ? { ...x, ing: 'zucchero' } : x.ing === 'farinaint' ? { ...x, ing: 'farina00' } : x));
  r.righe = r.righe.map((x) => (x.ing === 'farina1' ? { ...x, ing: 'farina00' } : x));
  const a = analizza(r, db, REGOLE_BASE);
  assert.equal(param(a, 'integrali').stato, 'rosso');
  assert.match(param(a, 'integrali').correzione.testo, /Sostituisci circa 150 g/);
  assert.ok(a.avvisiStile.some((x) => x.stato === 'giallo' && /raffinato/.test(x.testo)));
});

test('MACROBIOTICO - torta di mele: regole proprie, senza zucchero raffinato ma con zuccheri', () => {
  const a = analizza(modello('m-melemacro'), db, REGOLE_BASE);
  assert.equal(a.base, 300);
  // zuccheri: malto 150*46,4% = 69,6 + succo 104*9,6% = 9,98 -> 79,6 -> 26,5%
  vicino(param(a, 'zuccheri').valore, 26.5);
  assert.equal(param(a, 'uova'), undefined, 'nel macrobiotico non si applica la regola classica sulle uova');
  assert.match(a.etichettaZuccheri, /Senza zucchero raffinato, ma NON senza zuccheri/);
  assert.equal(a.statoGenerale, 'verde');
  assert.ok(a.allergeni.includes('glutine') && a.allergeni.includes('soia'));
});

test('MACROBIOTICO - burro, uova e zucchero vengono segnalati con sostituzione in grammi', () => {
  const r = modello('m-melemacro');
  r.righe.push({ ing: 'burro', qta: 100, unita: 'g' }, { ing: 'uovo', qta: 100, unita: 'g' }, { ing: 'zucchero', qta: 80, unita: 'g' });
  const a = analizza(r, db, REGOLE_BASE);
  const rossi = a.avvisiStile.filter((x) => x.stato === 'rosso');
  assert.equal(rossi.length, 3);
  const burro = rossi.find((x) => x.nome === 'Burro');
  assert.equal(burro.correzione.sostituzione.con, 'oliomais');
  assert.equal(burro.correzione.sostituzione.grammi, 83); // stesso grasso: 100 x 83,4%
});

test('CREMA - le percentuali si calcolano sul liquido', () => {
  const a = analizza(modello('m-pasticcera'), db, REGOLE_BASE);
  vicino(a.base, 515, 0.01); // 500 ml di latte x 1,03
  vicino(param(a, 'zuccheri').valore, 29.1);
  vicino(param(a, 'uova').valore, 19.4);
  vicino(param(a, 'addensanti').valore, 8.7);
});

test('senza farina il semaforo lo dice', () => {
  const a = analizza({ stile: 'tradizionale', tipo: 'torta', righe: [{ ing: 'zucchero', qta: 100 }] }, db, REGOLE_BASE);
  assert.equal(a.semaforo[0].param, 'base');
  assert.equal(a.semaforo[0].stato, 'rosso');
});

test('raddoppiare la ricetta non cambia le percentuali', () => {
  const r = modello('m-ciambellone');
  const a1 = analizza(r, db, REGOLE_BASE);
  const a2 = analizza(scala(r, 2), db, REGOLE_BASE);
  for (const s of a1.semaforo) vicino(param(a2, s.param).valore, s.valore, 0.11);
});

test('SOSTITUZIONE burro -> olio: stesso grasso e acqua del burro compensata', () => {
  const r = modello('m-muffin'); // burro 100 g, latte 200 ml
  const i = r.righe.findIndex((x) => x.ing === 'burro');
  const s = sostituzione(r, i, 'oliomais', db, 'tradizionale');
  assert.equal(s.righe[i].ing, 'oliomais');
  assert.equal(s.righe[i].qta, 83);
  // il burro portava 14,1 g di acqua, l'olio 0: aggiungo 14,1 / 0,875 = 16,1 g di latte = 15,6 ml -> 215,6 ml
  const latte = s.righe.find((x) => x.ing === 'latte');
  vicino(latte.qta, 216, 0.6);
  // la quantità di grasso resta quasi uguale
  const prima = analizza(r, db, REGOLE_BASE), dopo = analizza({ ...r, righe: s.righe }, db, REGOLE_BASE);
  vicino(dopo.quantita.grassi, prima.quantita.grassi, 1);
  vicino(dopo.quantita.acqua, prima.quantita.acqua, 1);
});

test('SOSTITUZIONE zucchero -> malto: stessi zuccheri e liquidi ridotti', () => {
  const r = modello('m-ciambellone');
  const s = sostituzione(r, 1, 'maltoriso', db, 'macrobiotico');
  assert.equal(s.righe[1].qta, 429); // 200 x 0,995 / 0,464
  const prima = analizza(r, db, REGOLE_BASE), dopo = analizza({ ...r, righe: s.righe }, db, REGOLE_BASE);
  vicino(dopo.quantita.zuccheri, prima.quantita.zuccheri, 1);
  vicino(dopo.quantita.acqua, prima.quantita.acqua, 1.5);
});

test('SOSTITUZIONE uova nel macrobiotico: si propongono liquidi ammessi', () => {
  const alt = alternative('uovo', 'macrobiotico', db).map((a) => a.id);
  assert.equal(alt[0], 'soia');
  assert.ok(!alt.includes('latte') && !alt.includes('albume'));
});

test('RIDIMENSIONAMENTO per teglia: da 24 a 28 cm di diametro', () => {
  const f = areaTeglia({ forma: 'tonda', d: 28 }) / areaTeglia({ forma: 'tonda', d: 24 });
  vicino(f, 1.361, 0.001); // (28/24)^2
  const r = scala(modello('m-ciambellone'), f);
  assert.equal(r.righe[0].qta, 408); // 300 x 1,361
  vicino(areaTeglia({ forma: 'rettangolare', l: 30, p: 20 }), 600, 0.001);
  vicino(areaTeglia({ forma: 'quadrata', l: 20 }), 400, 0.001);
});

test('COTTURA: forno per le torte, fornello per le creme, nota sul malto', () => {
  const t = consigliCottura(modello('m-ciambellone'), db);
  assert.deepEqual(t.temp, [170, 180]);
  assert.ok(!t.note.some((n) => /Malto/.test(n)));
  const m = consigliCottura(modello('m-melemacro'), db);
  assert.ok(m.note.some((n) => /Malto/.test(n)));
  const c = consigliCottura(modello('m-cremamacro'), db);
  assert.ok(c.fornello && /kuzu/.test(c.testo));
});

test('FOOD COST: costo per ricetta e per porzione, ml convertiti in grammi', () => {
  const r = modello('m-ciambellone'); // 10 porzioni
  const prezzati = { ...db, farina00: { ...db.farina00, prezzo: 1.2 }, zucchero: { ...db.zucchero, prezzo: 1.5 }, latte: { ...db.latte, prezzo: 1.6 } };
  const c = costoRicetta(r, prezzati);
  // farina 0,300 x 1,2 = 0,36; zucchero 0,200 x 1,5 = 0,30; latte 120 ml x 1,03 = 0,1236 kg x 1,6 = 0,198
  vicino(c.totale, 0.858, 0.001);
  vicino(c.perPorzione, 0.0858, 0.0001);
  assert.ok(c.mancanti.includes('Uovo intero (senza guscio)'));
  assert.ok(!c.mancanti.includes('Farina 00'));
});

test('DIARIO: media delle stelle', () => {
  assert.deepEqual(mediaStelle({ prove: [] }), { media: null, numero: 0 });
  assert.deepEqual(mediaStelle({ prove: [{ stelle: 5 }, { stelle: 4 }, { stelle: 4 }] }), { media: 4.3, numero: 3 });
});

test('PROPOSTA DOSI: dai soli ingredienti dei modelli si ottiene sempre il semaforo verde', () => {
  for (const m of MODELLI) {
    const r = { ...m, righe: m.righe.map((x) => ({ ing: x.ing, qta: '', unita: 'g' })) };
    const p = proponiDosi(r, db, REGOLE_BASE);
    const a = analizza({ ...r, righe: p.righe }, db, REGOLE_BASE);
    assert.equal(a.statoGenerale, 'verde', `${m.nome}: ${[...a.semaforo, ...a.avvisiStile].filter((x) => x.stato !== 'verde').map((x) => x.testo).join(' | ')}`);
  }
});

test('PROPOSTA DOSI: uova intere arrotondate a 50 g e avviso se manca un liquido', () => {
  const r = { stile: 'tradizionale', tipo: 'torta', righe: ['farina00', 'zucchero', 'uovo', 'lievito'].map((ing) => ({ ing, qta: '' })) };
  const p = proponiDosi(r, db, REGOLE_BASE, 300);
  assert.equal(p.righe.find((x) => x.ing === 'uovo').qta % 50, 0);
  assert.ok(p.note.some((n) => /un liquido/.test(n) && /un grasso/.test(n)));
  const senzaFarina = proponiDosi({ stile: 'tradizionale', tipo: 'torta', righe: [{ ing: 'zucchero' }] }, db, REGOLE_BASE);
  assert.ok(senzaFarina.errore);
});

test('DOSI DA PORZIONI O TEGLIA: il peso totale corrisponde e il semaforo resta verde', () => {
  const r = { stile: 'macrobiotico', tipo: 'torta', righe: ['farina2', 'farro', 'maltoriso', 'oliomais', 'soia', 'lievitocremor', 'salemarino', 'mele'].map((ing) => ({ ing, qta: '' })) };
  const t = dosiPerObiettivo(r, db, REGOLE_BASE, { modo: 'teglia', teglia: { forma: 'tonda', d: 24 } });
  vicino(t.totale, Math.PI * 144 * 1.8, 15); // circa 814 g
  assert.equal(analizza({ ...r, righe: t.righe }, db, REGOLE_BASE).statoGenerale, 'verde');
  const p = dosiPerObiettivo(r, db, REGOLE_BASE, { modo: 'porzioni', porzioni: 10 });
  vicino(p.totale, 900, 15);
  assert.equal(p.tegliaConsigliata.forma, 'tonda');
  const trad = { stile: 'tradizionale', tipo: 'panspagna', righe: ['uovo', 'zucchero', 'farina00', 'fecola'].map((ing) => ({ ing, qta: '' })) };
  const ps = dosiPerObiettivo(trad, db, REGOLE_BASE, { modo: 'teglia', teglia: { forma: 'tonda', d: 24 } });
  assert.equal(ps.righe.find((x) => x.ing === 'uovo').qta % 50, 0);
  vicino(ps.totale, 588, 40);
});

test('VEGETALE: uova, burro e miele segnalati con sostituto vegetale; zucchero di canna ammesso', () => {
  const r = modello('m-tortaveg');
  r.righe.push({ ing: 'burro', qta: 50 }, { ing: 'uovo', qta: 100 }, { ing: 'miele', qta: 30 });
  const a = analizza(r, db, REGOLE_BASE);
  const rossi = a.avvisiStile.filter((x) => x.stato === 'rosso').map((x) => x.correzione.sostituzione.con);
  assert.deepEqual(rossi.sort(), ['acero', 'oliogirasole', 'soia']);
  assert.ok(!a.avvisiStile.some((x) => /canna/i.test(x.nome || '')));
});

test('LIEVITATI: lievito di birra secco e fresco in secco equivalente, dosi da porzioni', () => {
  const r = { stile: 'vegetale', tipo: 'lievitati', righe: ['farina0', 'zcanna', 'soia', 'oliogirasole', 'birrafresco', 'sale'].map((ing) => ({ ing, qta: '' })) };
  const p = dosiPerObiettivo(r, db, REGOLE_BASE, { modo: 'porzioni', porzioni: 12 });
  const a = analizza({ ...r, righe: p.righe }, db, REGOLE_BASE);
  assert.equal(a.statoGenerale, 'verde');
  const fresco = p.righe.find((x) => x.ing === 'birrafresco').qta;
  const farina = p.righe.find((x) => x.ing === 'farina0').qta;
  vicino((fresco * 0.45) / farina * 100, 1.45, 0.15); // a metà di 1,1-1,8%
});

test('DOLCI AL CUCCHIAIO: percentuali sul peso totale e dosi da porzioni', () => {
  const a = analizza(modello('m-pannacotta'), db, REGOLE_BASE);
  // panna 500 ml = 500 g; totale 590 g; zuccheri 80 x 99,5% + panna 17 = 96,6 -> solo aggiunti: 79,6 / 590 = 13,5%
  vicino(a.base, 590, 0.01);
  vicino(param(a, 'zuccheri').valore, 13.5, 0.2);
  vicino(param(a, 'addensanti').valore, 5.4, 0.1); // gelatina 8 g x 4 = 32 g amido equivalente
  const r = { stile: 'tradizionale', tipo: 'cucchiaio', righe: ['latte', 'zucchero', 'amidomais', 'cacao'].map((ing) => ({ ing, qta: '' })) };
  const p = dosiPerObiettivo(r, db, REGOLE_BASE, { modo: 'porzioni', porzioni: 6 });
  vicino(p.totale, 720, 10); // 6 x 120 g
  assert.equal(analizza({ ...r, righe: p.righe }, db, REGOLE_BASE).statoGenerale, 'verde');
});

test('CAROTE GRATTUGIATE: di solito fuori dai liquidi (torta carote e mandorle di panefocaccia.com)', () => {
  const r = { stile: 'tradizionale', tipo: 'torta', righe: [['farina00', 200], ['fecola', 50], ['carote', 250], ['mandorle', 100], ['succoarancia', 75], ['zucchero', 200], ['oliogirasole', 80], ['uovo', 150], ['lievito', 16], ['sale', 1]].map(([ing, qta]) => ({ ing, qta, unita: 'g' })) };
  const a = analizza(r, db, REGOLE_BASE);
  assert.equal(param(a, 'acqua').stato, 'verde');
  assert.ok(param(a, 'acqua').valore < 90);
});

test('PROCEDIMENTO: proposto per ogni modello, con quantità e cottura', async () => {
  const { generaProcedimento } = await import('../js/procedimento.js');
  for (const m of MODELLI) {
    const passi = generaProcedimento(m, db);
    assert.ok(passi.length >= 3, `${m.nome}: troppo pochi passaggi`);
    assert.ok(!passi.some((t) => /undefined|NaN/.test(t)), `${m.nome}: ${passi.join(' | ')}`);
  }
  const c = generaProcedimento(modello('m-ciambellone'), db);
  assert.match(c[0], /3 uova \(150 g\)/);
  assert.ok(c.some((t) => /170-180 °C/.test(t)));
});

test('RIFERIMENTO COLLAUDATO: le dosi automatiche della frolla macrobiotica ricalcano la Crostathina di Berrino', () => {
  const m = modello('m-crostathina');
  const r = { ...m, righe: m.righe.map((x) => ({ ing: x.ing, qta: '', unita: x.unita })) };
  const p = dosiPerObiettivo(r, db, REGOLE_BASE, { modo: 'farina', farina: 250 });
  const q = (id) => p.righe.find((x) => x.ing === id).qta;
  vicino(q('uvetta'), 160, 20); // con i valori dell'app per l'uvetta
  vicino(q('bicarbonato'), 5, 0.6);
  vicino(q('mandorle'), 160, 5);
  vicino(q('olioevo'), 50, 10);
  assert.equal(analizza({ ...r, righe: p.righe }, db, REGOLE_BASE).statoGenerale, 'verde');
});

test('BASE E FARCITURA: la crema della Crostathina completa non entra nel bilanciamento della frolla', () => {
  const completa = analizza(modello('m-crostathinacompleta'), db, REGOLE_BASE);
  const sola = analizza(modello('m-crostathina'), db, REGOLE_BASE);
  for (const s of sola.semaforo) vicino(param(completa, s.param).valore, s.valore, 0.01);
  assert.ok(completa.totale > sola.totale + 900);
  const r = modello('m-crostathinacompleta');
  const p = proponiDosi({ ...r, righe: r.righe.map((x) => (x.parte ? x : { ...x, qta: '' })) }, db, REGOLE_BASE, 250);
  assert.equal(p.righe.filter((x) => x.parte === 'farcitura').length, 11);
  vicino(p.righe.find((x) => x.ing === 'mandorle').qta, 160, 5);
});

test('PANCAKE: i banana pancake di Federica Gif sono verdi e le dosi automatiche riproducono la ricetta', () => {
  const m = MODELLI.find((x) => x.id === 'm-pancakebanana');
  const a = analizza(m, db, REGOLE_BASE);
  for (const s of a.semaforo) assert.equal(s.stato, 'verde', `${s.param}: ${s.testo}`);
  const vuota = { ...m, righe: m.righe.map((x) => ({ ...x, qta: 0 })) };
  const d = proponiDosi(vuota, db, REGOLE_BASE, 90);
  const g = (id) => d.righe.find((x) => x.ing === id).qta;
  assert.equal(g('soia'), 150);
  assert.equal(g('bananapurea'), 60);
  assert.equal(g('noci'), 15);
});

test('SOSTITUZIONE LIEVITI: si conserva la forza lievitante, non il peso', () => {
  const r = { stile: 'macrobiotico', tipo: 'frolla', righe: [{ ing: 'farinaint', qta: 250, unita: 'g' }, { ing: 'bicarbonato', qta: 5, unita: 'g' }] };
  const s = sostituzione(r, 1, 'lievitocasa', db);
  assert.equal(s.righe[1].ing, 'lievitocasa');
  assert.equal(s.righe[1].qta, 15);
  const b = sostituzione({ ...r, righe: [r.righe[0], { ing: 'birrafresco', qta: 10, unita: 'g' }] }, 1, 'birrasecco', db);
  assert.equal(b.righe[1].qta, 4.5);
});
