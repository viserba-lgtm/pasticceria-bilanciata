// Motore di calcolo: percentuali, bilanciamento, semaforo e suggerimenti in grammi.
// Funzioni "pure": non toccano la pagina, così si possono provare con i test.

import { TIPI, PARAMETRI, CORRETTORI, SOSTITUZIONI_MACRO } from './regole.js';

const tondo = (n, d = 0) => { const f = 10 ** d; return Math.round(n * f) / f; };

// Grammi di una riga (i liquidi possono essere in ml).
export function grammi(riga, ing) {
  const q = Number(riga.qta) || 0;
  if (riga.unita === 'ml') return q * (ing?.densita || 1);
  return q;
}

// Peso di ogni ingrediente che conta per un parametro, per ogni grammo di ingrediente.
// Restituisce 0 se l'ingrediente non conta.
export function quotaPerGrammo(param, ing) {
  switch (param) {
    case 'zuccheri': return ing.aggiunto ? ing.zuccheri / 100 : 0;
    case 'grassi': return ing.grassi / 100;
    case 'acqua': return ing.cat === 'farina' ? 0 : ing.acqua / 100;
    case 'uova': return ing.cat === 'uovo' ? 1 : 0;
    case 'lievito': return ing.cat === 'lievitante' ? (ing.potere ?? 1) : 0;
    case 'sale': return ing.cat === 'sale' ? 1 : 0;
    case 'addensanti':
      if (ing.cat === 'addensante') return ing.potereAddensante ?? (ing.id === 'agar' ? 8 : 1);
      if (ing.cat === 'farina') return ing.amido ? 1 : 0.6;
      return 0;
    default: return 0;
  }
}

// Categoria "principale" da regolare per ciascun parametro.
const CAT_PRINCIPALE = {
  zuccheri: ['dolcificante'], grassi: ['grasso'], acqua: ['liquido'], uova: ['uovo'],
  lievito: ['lievitante'], sale: ['sale'], addensanti: ['addensante', 'farina'],
};

// Analisi completa di una ricetta.
// ricetta: { stile, tipo, righe: [{ ing, qta, unita, fuori }] }
// db: { id: ingrediente }   regole: oggetto come REGOLE_BASE
export function analizza(ricetta, db, regole) {
  const stile = ricetta.stile || 'tradizionale';
  const tipo = TIPI[ricetta.tipo] ? ricetta.tipo : 'torta';
  const tipoBase = TIPI[tipo].base;
  const regola = regole?.[stile]?.[tipo] || {};

  // 1. Righe valide con i grammi
  const righe = (ricetta.righe || [])
    .map((r, i) => {
      const ing = db[r.ing];
      if (!ing) return null;
      const g = grammi(r, ing);
      const fuori = r.fuori ?? !!ing.pezzi;
      return { i, r, ing, g, fuori };
    })
    .filter(Boolean);

  const totale = righe.reduce((s, x) => s + x.g, 0);
  const impasto = righe.filter((x) => !x.fuori);
  const somma = (lista, f) => lista.reduce((s, x) => s + f(x), 0);

  const farina = somma(impasto, (x) => (x.ing.cat === 'farina' ? x.g : 0));
  const liquidi = somma(impasto, (x) => (x.ing.cat === 'liquido' ? x.g : 0));
  const base = tipoBase === 'liquido' ? liquidi : farina;

  // 2. Quantità per parametro (solo ingredienti dell'impasto)
  const quantita = {};
  for (const p of ['zuccheri', 'grassi', 'acqua', 'uova', 'lievito', 'sale', 'addensanti']) {
    quantita[p] = somma(impasto, (x) => x.g * quotaPerGrammo(p, x.ing));
  }
  const farineIntegrali = somma(impasto, (x) => (x.ing.cat === 'farina' && x.ing.integrale ? x.g : 0));
  const zuccheriTotali = somma(righe, (x) => x.g * (x.ing.zuccheri || 0) / 100);

  // 3. Percentuali per riga
  const percRighe = righe.map((x) => ({
    indice: x.i,
    grammi: x.g,
    percTotale: totale ? (x.g / totale) * 100 : 0,
    percBase: base && !x.fuori ? (x.g / base) * 100 : null,
  }));

  // 4. Semaforo
  const semaforo = [];
  if (!base) {
    semaforo.push({
      param: 'base', stato: 'rosso',
      titolo: tipoBase === 'liquido' ? 'Manca il liquido' : 'Manca la farina',
      testo: tipoBase === 'liquido'
        ? 'Per una crema le percentuali si calcolano sul liquido (latte, bevanda vegetale, acqua): aggiungilo per vedere il bilanciamento.'
        : 'Le percentuali si calcolano sul peso della farina: aggiungi almeno una farina o un amido.',
    });
  } else {
    for (const [param, intervallo] of Object.entries(regola)) {
      if (!Array.isArray(intervallo) || !PARAMETRI[param]) continue;
      const valore = param === 'integrali'
        ? (farina ? (farineIntegrali / farina) * 100 : 0)
        : (quantita[param] / base) * 100;
      semaforo.push(valuta(param, valore, intervallo, { base, tipoBase, stile, impasto, db, farina, farineIntegrali }));
    }
  }

  // 5. Regole proprie dello stile
  const avvisiStile = controllaStile(stile, righe, db);

  // 6. Zuccheri: "senza zucchero raffinato" non vuol dire "senza zuccheri"
  const conRaffinato = righe.some((x) => x.ing.raffinato && x.g > 0);
  let etichettaZuccheri;
  if (quantita.zuccheri < 0.5 && zuccheriTotali < 0.5) etichettaZuccheri = 'Senza zuccheri';
  else if (quantita.zuccheri < 0.5) etichettaZuccheri = `Senza zuccheri aggiunti, ma contiene circa ${tondo(zuccheriTotali)} g di zuccheri naturali (latte, frutta, cereali)`;
  else if (!conRaffinato) etichettaZuccheri = `Senza zucchero raffinato, ma NON senza zuccheri: contiene circa ${tondo(zuccheriTotali)} g di zuccheri (malto, datteri, succhi, frutta...)`;
  else etichettaZuccheri = `Contiene zucchero raffinato. Zuccheri totali circa ${tondo(zuccheriTotali)} g`;

  // 7. Allergeni
  const allergeni = [...new Set(righe.filter((x) => x.g > 0).flatMap((x) => x.ing.allergeni || []))];

  const peggiore = [...semaforo, ...avvisiStile].reduce((s, v) => Math.max(s, { verde: 0, giallo: 1, rosso: 2 }[v.stato] ?? 0), 0);

  return {
    stile, tipo, tipoBase, base, totale, farina, liquidi,
    quantita, zuccheriTotali, farineIntegrali,
    righe: percRighe, semaforo, avvisiStile, etichettaZuccheri, allergeni,
    statoGenerale: ['verde', 'giallo', 'rosso'][peggiore],
    nota: regola.nota, fonte: regola.fonte, indicativo: !!regola.indicativo || stile !== 'tradizionale',
  };
}

// Valuta un parametro e prepara spiegazione e correzione.
function valuta(param, valore, [min, max], ctx) {
  const info = PARAMETRI[param];
  const baseNome = ctx.tipoBase === 'liquido' ? 'sui liquidi' : 'sulla farina';
  const v = tondo(valore, 1);
  const out = { param, nome: info.nome, valore: v, min, max, stato: 'verde' };
  const intervallo = `${min}–${max}% ${baseNome}`;

  if (valore >= min - 1e-9 && valore <= max + 1e-9) {
    out.testo = `${v}% ${baseNome}: nella norma (${intervallo}).`;
    return out;
  }
  const sotto = valore < min;
  const limite = sotto ? min : max;
  const distanza = Math.abs(valore - limite);
  const tolleranza = Math.max(2, 0.15 * Math.max(max, 1));
  out.stato = distanza <= tolleranza ? 'giallo' : 'rosso';
  out.testo = `${v}% ${baseNome}: ${sotto ? 'troppo basso' : 'troppo alto'} (consigliato ${intervallo}). ${perche(param, sotto)}`;

  // Obiettivo: rientrare un po' dentro l'intervallo
  const ampiezza = max - min;
  const obiettivo = sotto ? min + 0.2 * ampiezza : max - 0.2 * ampiezza;
  out.correzione = correggi(param, valore, obiettivo, ctx);
  return out;
}

function perche(param, sotto) {
  const t = {
    zuccheri: sotto ? 'Il dolce può risultare poco dolce, pallido e asciutto.' : 'Troppi zuccheri: il dolce può collassare, scurirsi troppo o restare appiccicoso.',
    grassi: sotto ? 'Il dolce può risultare secco e duro.' : 'Troppi grassi: impasto pesante, unto o che si sbriciola troppo.',
    acqua: sotto ? 'Impasto troppo asciutto: il dolce resta compatto e secco.' : 'Troppo liquido: il dolce può restare crudo, umido o abbassarsi.',
    uova: sotto ? 'Poca struttura e poco volume.' : 'Troppe uova: consistenza gommosa e sapore di uovo.',
    lievito: sotto ? 'Il dolce può crescere poco.' : 'Troppo lievito: sapore amaro/metallico, il dolce cresce e poi si abbassa.',
    sale: sotto ? 'Un pizzico di sale esalta i sapori.' : 'Troppo sale si sente nel sapore.',
    integrali: sotto ? 'Per questo stile almeno metà delle farine dovrebbe essere integrale o semintegrale.' : '',
    addensanti: sotto ? 'La crema può restare troppo liquida.' : 'La crema può diventare troppo densa o gommosa.',
  };
  return t[param] || '';
}

// Calcola la correzione in grammi.
function correggi(param, valore, obiettivo, ctx) {
  const { base, stile, impasto, db, farina, farineIntegrali } = ctx;

  if (param === 'integrali') {
    const servono = (obiettivo / 100) * farina - farineIntegrali;
    const g = Math.ceil(servono / 5) * 5;
    return { azione: 'sostituisci', grammi: g, testo: `Sostituisci circa ${g} g di farina raffinata con farina integrale o semintegrale (stesso peso).` };
  }

  const deltaContenuto = ((obiettivo - valore) / 100) * base; // grammi di "contenuto" da aggiungere (+) o togliere (-)
  const cats = CAT_PRINCIPALE[param];
  const candidati = impasto
    .filter((x) => cats.includes(x.ing.cat) && quotaPerGrammo(param, x.ing) > 0)
    .sort((a, b) => b.g * quotaPerGrammo(param, b.ing) - a.g * quotaPerGrammo(param, a.ing));

  if (deltaContenuto > 0) {
    let ing = candidati[0]?.ing;
    let unita = candidati[0]?.r.unita || 'g';
    if (!ing) {
      const id = CORRETTORI[stile]?.[param];
      ing = id ? db[id] : null;
      unita = 'g';
    }
    if (!ing) return { testo: 'Nessuna correzione automatica per questo stile.' };
    const g = deltaContenuto / quotaPerGrammo(param, ing);
    return formatta('aggiungi', g, ing, unita);
  }

  // Bisogna togliere
  const scelto = candidati[0];
  if (!scelto) {
    // Il parametro arriva da ingredienti "secondari" (es. acqua da uova o malto)
    return { testo: 'Riduci gli ingredienti che lo portano, oppure aumenta la farina.' };
  }
  const quota = quotaPerGrammo(param, scelto.ing);
  let g = -deltaContenuto / quota;
  let nonBasta = false;
  if (g > scelto.g) { g = scelto.g; nonBasta = true; }
  const res = formatta('togli', g, scelto.ing, scelto.r.unita || 'g');
  if (nonBasta) res.testo += ' Da solo non basta: riduci anche gli altri ingredienti che lo portano o aumenta la farina.';
  return res;
}

function formatta(azione, g, ing, unita) {
  const inMl = unita === 'ml';
  let q = inMl ? g / (ing.densita || 1) : g;
  q = q < 10 ? tondo(q, 1) : Math.round(q);
  const u = inMl ? 'ml' : 'g';
  const verbo = azione === 'aggiungi' ? 'Aggiungi circa' : 'Togli circa';
  return { azione, ing: ing.id, quantita: q, unita: u, testo: `${verbo} ${q} ${u} di ${ing.nome.toLowerCase()}.` };
}

// Controlli propri di ciascuno stile (non si applicano le regole classiche al macrobiotico).
export function controllaStile(stile, righe, db) {
  const avvisi = [];
  for (const x of righe) {
    if (x.g <= 0) continue;
    if (stile === 'macrobiotico') {
      if (x.ing.macro === 'no') {
        const s = SOSTITUZIONI_MACRO[x.ing.id];
        let correzione;
        if (s && db[s.con]) {
          const alt = db[s.con];
          const q = Math.round(x.g * s.fattore);
          correzione = { testo: `Sostituisci con circa ${q} g di ${alt.nome.toLowerCase()} (${s.perche}).`, sostituisci: { da: x.ing.id, con: alt.id, grammi: q } };
        }
        avvisi.push({
          stato: 'rosso', nome: x.ing.nome,
          testo: `${x.ing.nome} non è previsto nello stile macrobiotico (niente zucchero raffinato, uova, burro, latticini).`,
          correzione,
        });
      } else if (x.ing.macro === 'evitato') {
        avvisi.push({ stato: 'giallo', nome: x.ing.nome, testo: `${x.ing.nome} di solito si evita nella cucina macrobiotica: preferisci malto di riso o d'orzo, datteri, succo di mela, amasake.` });
      }
    }
    if (stile === 'salutare' && x.ing.raffinato) {
      avvisi.push({ stato: 'giallo', nome: x.ing.nome, testo: `${x.ing.nome} è raffinato: nello stile salutare puoi usare zucchero di canna integrale, malto o datteri.` });
    }
  }
  return avvisi;
}

// Ridimensiona una ricetta moltiplicando tutte le quantità (usato anche dai test).
export function scala(ricetta, fattore) {
  return { ...ricetta, righe: ricetta.righe.map((r) => ({ ...r, qta: tondo((Number(r.qta) || 0) * fattore, 1) })) };
}
