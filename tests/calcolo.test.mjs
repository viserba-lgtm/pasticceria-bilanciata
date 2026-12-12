// Prove dei calcoli: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizza, scala } from '../js/calcolo.js';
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
  // acqua: uova 115,65 + latte 108,15 + lievito 0,8 + limone 4,08 = 228,7 -> 76,2%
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
  assert.equal(burro.correzione.sostituisci.con, 'oliomais');
  assert.equal(burro.correzione.sostituisci.grammi, 83);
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
