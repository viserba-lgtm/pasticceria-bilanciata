// Motore di calcolo: percentuali, bilanciamento, semaforo e suggerimenti in grammi.
// Funzioni "pure": non toccano la pagina, così si possono provare con i test.

import { TIPI, PARAMETRI, CORRETTORI, SOSTITUZIONI_MACRO, SOSTITUZIONI_VEG, COTTURA, PORZIONE_G, RESA_TEGLIA } from './regole.js';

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
    case 'lievitoBirra': return ing.cat === 'lievitante' ? (ing.birra || 0) : 0;
    case 'sale': return ing.cat === 'sale' ? 1 : 0;
    case 'addensanti':
      if (ing.potereAddensante) return ing.potereAddensante;
      if (ing.cat === 'addensante') return ing.potereAddensante ?? (ing.id === 'agar' ? 8 : 1);
      if (ing.cat === 'farina') return ing.amido ? 1 : 0.6;
      return 0;
    default: return 0;
  }
}

// Categoria "principale" da regolare per ciascun parametro.
const CAT_PRINCIPALE = {
  zuccheri: ['dolcificante'], grassi: ['grasso'], acqua: ['liquido'], uova: ['uovo'],
  lievito: ['lievitante'], lievitoBirra: ['lievitante'], sale: ['sale'], addensanti: ['addensante', 'farina'],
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
      const fuori = r.parte === 'farcitura' ? true : (r.fuori ?? !!ing.pezzi);
      return { i, r, ing, g, fuori };
    })
    .filter(Boolean);

  const totale = righe.reduce((s, x) => s + x.g, 0);
  const impasto = righe.filter((x) => !x.fuori);
  const somma = (lista, f) => lista.reduce((s, x) => s + f(x), 0);

  const farina = somma(impasto, (x) => (x.ing.cat === 'farina' ? x.g : x.g * (x.ing.farinaInterna || 0)));
  const liquidi = somma(impasto, (x) => (x.ing.cat === 'liquido' ? x.g : 0));
  const pesoImpasto = impasto.reduce((t, x) => t + x.g, 0);
  const base = tipoBase === 'liquido' ? liquidi : tipoBase === 'totale' ? pesoImpasto : farina;

  // 2. Quantità per parametro (solo ingredienti dell'impasto)
  const quantita = {};
  for (const p of ['zuccheri', 'grassi', 'acqua', 'uova', 'lievito', 'lievitoBirra', 'sale', 'addensanti']) {
    quantita[p] = somma(impasto, (x) => x.g * quotaPerGrammo(p, x.ing));
  }
  const farineIntegrali = somma(impasto, (x) => (x.ing.cat === 'farina' && x.ing.integrale ? x.g : 0));
  const zuccheriTotali = somma(righe, (x) => x.g * (x.ing.zuccheri || 0) / 100);

  // 3. Percentuali per riga
  const percRighe = righe.map((x) => ({
    indice: x.i,
    grammi: x.g,
    percTotale: totale ? (x.g / totale) * 100 : 0,
    percBase: x.fuori ? null : base ? (x.g / base) * 100 : 0,
  }));

  // 4. Semaforo
  const semaforo = [];
  if (!base) {
    semaforo.push({
      param: 'base', stato: 'rosso',
      titolo: tipoBase === 'liquido' ? 'Manca il liquido' : tipoBase === 'totale' ? 'Mancano gli ingredienti' : 'Manca la farina',
      testo: tipoBase === 'totale' ? 'Per i dolci al cucchiaio le percentuali si calcolano sul peso totale: aggiungi gli ingredienti con le quantità.' : tipoBase === 'liquido'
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
  const avvisiStile = controllaStile(stile, righe, db, ricetta);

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
  const baseNome = ctx.tipoBase === 'liquido' ? 'sui liquidi' : ctx.tipoBase === 'totale' ? 'sul peso totale' : 'sulla farina';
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
    lievitoBirra: sotto ? 'L\'impasto lieviterà lentamente e resterà compatto.' : 'Troppo lievito di birra: sapore acido e impasto che collassa.',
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
export function controllaStile(stile, righe, db, ricetta) {
  const avvisi = [];
  for (const x of righe) {
    if (x.g <= 0) continue;
    if (stile === 'macrobiotico') {
      if (x.ing.macro === 'no') {
        const s = SOSTITUZIONI_MACRO[x.ing.id];
        let correzione;
        if (s && db[s.con] && ricetta) {
          const sost = sostituzione(ricetta, x.i, s.con, db, stile);
          correzione = { testo: sost.testo.join(' '), righe: sost.righe, sostituzione: { da: x.ing.id, con: s.con, grammi: sost.grammi } };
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
    if (stile === 'vegetale' && x.ing.animale) {
      const s = SOSTITUZIONI_VEG[x.ing.id];
      let correzione;
      if (s && db[s.con] && ricetta) {
        const sost = sostituzione(ricetta, x.i, s.con, db, stile);
        correzione = { testo: sost.testo.join(' '), righe: sost.righe, sostituzione: { da: x.ing.id, con: s.con, grammi: sost.grammi } };
      }
      avvisi.push({ stato: 'rosso', nome: x.ing.nome, testo: `${x.ing.nome} è di origine animale: non è previsto nello stile vegetale.`, correzione });
    }
    if (stile === 'salutare' && x.ing.raffinato) {
      avvisi.push({ stato: 'giallo', nome: x.ing.nome, testo: `${x.ing.nome} è raffinato: nello stile salutare puoi usare zucchero di canna integrale, malto o datteri.` });
    }
  }
  return avvisi;
}

// ---------------- SOSTITUZIONI ----------------
// Criterio: si mantiene uguale il componente che conta per quella categoria
// (zuccheri per i dolcificanti, grasso per i grassi, acqua per liquidi e uova, peso per il resto).
// Poi si ricalcolano i liquidi: la differenza d'acqua viene compensata sul liquido principale.
const CRITERIO = { dolcificante: 'zuccheri', grasso: 'grassi', liquido: 'acqua', uovo: 'acqua', lievitante: 'potere' };
const CRITERIO_TESTO = { zuccheri: 'stessa quantità di zuccheri', grassi: 'stessa quantità di grasso', acqua: 'stessa quantità di acqua', potere: 'stessa forza lievitante', birra: 'stessa forza lievitante', peso: 'stesso peso' };

const qtaTonda = (n) => (n < 10 ? tondo(n, 1) : Math.round(n));
const puoMl = (ing) => ing && (ing.cat === 'liquido' || (ing.densita && ing.densita !== 1));

export function alternative(idIng, stile, db) {
  const a = db[idIng];
  if (!a) return [];
  let cats = [a.cat];
  if (a.cat === 'uovo' && stile === 'macrobiotico') cats = ['liquido'];
  if (a.cat === 'uovo' && stile === 'vegetale') cats = ['liquido'];
  const mappa = stile === 'macrobiotico' ? SOSTITUZIONI_MACRO[idIng]?.con : stile === 'vegetale' ? SOSTITUZIONI_VEG[idIng]?.con : null;
  const voto = (i) => (i.id === mappa ? -10 : 0)
    + (stile === 'macrobiotico' && i.macro === 'evitato' ? 5 : 0)
    + (stile !== 'tradizionale' && i.raffinato ? 5 : 0)
    + (stile !== 'tradizionale' && i.integrale ? -1 : 0);
  return Object.values(db)
    .filter((i) => i.id !== idIng && (cats.includes(i.cat) || i.id === mappa))
    .filter((i) => !(stile === 'macrobiotico' && i.macro === 'no') && !(stile === 'vegetale' && i.animale))
    .sort((x, y) => voto(x) - voto(y) || x.nome.localeCompare(y.nome, 'it'));
}

export function sostituzione(ricetta, indice, idNuovo, db, stile = ricetta.stile) {
  const righe = ricetta.righe.map((r) => ({ ...r }));
  const r = righe[indice];
  const A = db[r?.ing], B = db[idNuovo];
  if (!A || !B) return { righe, testo: ['Sostituzione non possibile.'], grammi: 0 };
  const gA = grammi(r, A);
  let criterio = CRITERIO[A.cat] || 'peso';
  if (criterio === 'potere' && A.birra && B.birra) criterio = 'birra';
  const comp = (i) => (criterio === 'peso' ? 1 : (i[criterio] || 0) / 100);
  if (criterio !== 'peso' && (!comp(A) || !comp(B))) criterio = 'peso';
  const mappa = (stile === 'vegetale' ? SOSTITUZIONI_VEG : SOSTITUZIONI_MACRO)[A.id];
  let gB = mappa?.con === B.id && mappa.fattore ? gA * mappa.fattore : gA * comp(A) / comp(B);
  gB = qtaTonda(gB);

  const unitaB = r.unita === 'ml' && puoMl(B) ? 'ml' : 'g';
  Object.assign(r, { ing: B.id, qta: unitaB === 'ml' ? qtaTonda(gB / (B.densita || 1)) : gB, unita: unitaB });
  delete r.fuori;
  const testo = [`Sostituisci ${qtaTonda(gA)} g di ${A.nome.toLowerCase()} con ${unitaB === 'ml' ? r.qta + ' ml' : gB + ' g'} di ${B.nome.toLowerCase()} (${mappa?.con === B.id && mappa.fattore ? mappa.perche : CRITERIO_TESTO[criterio]}).`];

  // Ricalcolo dei liquidi
  const fuori = ricetta.righe[indice].fuori ?? !!A.pezzi;
  const acquaConta = (i) => (i.cat === 'farina' ? 0 : (i.acqua || 0) / 100);
  const deltaAcqua = fuori ? 0 : gB * acquaConta(B) - gA * acquaConta(A);
  if (Math.abs(deltaAcqua) >= 2) {
    const liquidi = righe
      .map((x, i) => ({ x, i, ing: db[x.ing] }))
      .filter(({ x, i, ing }) => i !== indice && ing?.cat === 'liquido' && !(x.fuori ?? ing.pezzi) && ing.acqua > 0)
      .sort((p, q) => grammi(q.x, q.ing) - grammi(p.x, p.ing));
    let L = liquidi[0];
    if (!L && deltaAcqua < 0) {
      const id = CORRETTORI[stile]?.acqua;
      if (id && db[id]) { righe.push({ ing: id, qta: 0, unita: 'g' }); L = { x: righe[righe.length - 1], ing: db[id] }; }
    }
    if (L) {
      const gL = Math.abs(deltaAcqua) / (L.ing.acqua / 100);
      const attuale = grammi(L.x, L.ing);
      let nuovo = deltaAcqua > 0 ? attuale - gL : attuale + gL;
      let nonBasta = false;
      if (nuovo < 0) { nuovo = 0; nonBasta = true; }
      const inMl = L.x.unita === 'ml';
      L.x.qta = qtaTonda(inMl ? nuovo / (L.ing.densita || 1) : nuovo);
      const diff = qtaTonda(inMl ? gL / (L.ing.densita || 1) : gL);
      testo.push(deltaAcqua > 0
        ? `Il nuovo ingrediente porta circa ${qtaTonda(deltaAcqua)} g di acqua in più: togli circa ${diff} ${inMl ? 'ml' : 'g'} di ${L.ing.nome.toLowerCase()}.`
        : `Il nuovo ingrediente porta circa ${qtaTonda(-deltaAcqua)} g di acqua in meno: aggiungi circa ${diff} ${inMl ? 'ml' : 'g'} di ${L.ing.nome.toLowerCase()}.`);
      if (nonBasta) testo.push('Il liquido non basta a compensare: aggiungi un po\' di farina e controlla il semaforo.');
    } else if (deltaAcqua > 0) {
      testo.push(`Il nuovo ingrediente porta circa ${qtaTonda(deltaAcqua)} g di acqua in più e non c'è un liquido da ridurre: controlla il semaforo, potrebbe servire un po' di farina.`);
    }
  }
  if (A.cat === 'uovo' && B.cat !== 'uovo') testo.push('Senza uova il dolce ha meno struttura: controlla i lievitanti nel semaforo.');
  if (A.cat === 'dolcificante' && criterio === 'zuccheri' && B.acqua > A.acqua + 10) testo.push('I dolcificanti liquidi rendono l\'impasto più umido: il ricalcolo dei liquidi ne tiene conto.');
  if (A.cat === 'farina' && B.integrale && !A.integrale) testo.push('Le farine integrali assorbono più liquidi: se l\'impasto è troppo sodo aggiungi un po\' di liquido.');
  return { righe, testo, grammi: gB, criterio };
}

// ---------------- RIDIMENSIONAMENTO ----------------
export function areaTeglia(t) {
  if (!t) return 0;
  const n = (v) => Number(v) || 0;
  if (t.forma === 'tonda') return Math.PI * (n(t.d) / 2) ** 2;
  if (t.forma === 'quadrata') return n(t.l) ** 2;
  return n(t.l) * n(t.p);
}

// Ridimensiona una ricetta moltiplicando tutte le quantità (usato anche dai test).
export function scala(ricetta, fattore) {
  return { ...ricetta, righe: ricetta.righe.map((r) => ({ ...r, qta: qtaTonda((Number(r.qta) || 0) * fattore) })) };
}

// ---------------- COTTURA ----------------
// Restituisce la cottura consigliata (forno statico) e le note che dipendono dalla ricetta.
export function consigliCottura(ricetta, db) {
  const tipo = TIPI[ricetta.tipo] ? ricetta.tipo : 'torta';
  const c = COTTURA[tipo];
  if (c.fornello) return { fornello: true, testo: c.fornello[ricetta.stile] || c.fornello.tradizionale, note: [] };
  const note = [];
  const liquidiDolci = (ricetta.righe || []).some((r) => {
    const ing = db[r.ing];
    return ing && ing.cat === 'dolcificante' && ing.acqua >= 15 && ing.acqua < 50 && (Number(r.qta) || 0) > 0;
  });
  if (liquidiDolci) note.push('Malto, miele e sciroppi fanno scurire prima la superficie: se colora troppo, copri con carta forno o abbassa di 10 °C (indicativo).');
  note.push('Forno ventilato: circa 10-20 °C in meno.');
  note.push('Teglia più larga e dolce più basso: meno tempo. Stampo più alto o stretto: più tempo.');
  return { fornello: false, temp: c.temp, tempo: c.tempo, prova: c.prova, note };
}

// ---------------- FOOD COST ----------------
// Costo di ogni riga dal prezzo in euro al kg dell'ingrediente (anche i pezzi fuori impasto contano).
export function costoRicetta(ricetta, db) {
  const righe = [];
  const mancanti = [];
  let totale = 0;
  (ricetta.righe || []).forEach((r, indice) => {
    const ing = db[r.ing];
    if (!ing) return;
    const g = grammi(r, ing);
    const prezzo = Number(ing.prezzo) || 0;
    const costo = (g / 1000) * prezzo;
    if (g > 0 && !prezzo) mancanti.push(ing.nome);
    totale += costo;
    righe.push({ indice, ing: ing.id, grammi: g, prezzo, costo });
  });
  const porzioni = Number(ricetta.porzioni) || 0;
  return { righe, totale, perPorzione: porzioni ? totale / porzioni : null, mancanti: [...new Set(mancanti)] };
}

// ---------------- DIARIO DELLE PROVE ----------------
// Media delle stelle (1-5) delle prove di una ricetta.
export function mediaStelle(ricetta) {
  const voti = (ricetta.prove || []).map((p) => Number(p.stelle)).filter((n) => n >= 1 && n <= 5);
  if (!voti.length) return { media: null, numero: 0 };
  return { media: Math.round((voti.reduce((a, b) => a + b, 0) / voti.length) * 10) / 10, numero: voti.length };
}

// ---------------- PROPOSTA AUTOMATICA DELLE DOSI ----------------
// Dati stile, tipo e ingredienti scelti (senza quantità), calcola le dosi in modo che
// ogni voce del semaforo stia a metà del suo intervallo. Gli ingredienti "altro"
// (cacao, frutta secca, aromi...) ricevono una dose iniziale indicativa.
export const BASE_PREDEFINITA = { torta: 300, plumcake: 250, panspagna: 150, muffin: 250, biscotti: 300, frolla: 300, crema: 500, lievitati: 400, cucchiaio: 600, crepes: 150, pancake: 100 };
const DOSI_CUCCHIAIO_BASE = ['ricotta', 'mascarpone', 'anacardi', 'tofu'];
const DOSI_ALTRO_CUCCHIAIO = { tofu: 45, anacardi: 30, ricotta: 40, mascarpone: 40, chia: 12, cacao: 4, cioccolato: 12, mandorle: 10, nocciole: 10, noci: 10, pistacchi: 10, cocco: 8, mele: 30, limone: 0.5, vaniglia: 0.3, confettura: 10 };
const DOSI_ALTRO = { cacao: 12, cioccolato: 30, mandorle: 25, nocciole: 25, noci: 25, mele: 100, limone: 1.5, vaniglia: 0.5, ricotta: 60 };

const arrotDose = (g) => (g >= 100 ? Math.round(g / 5) * 5 : g >= 10 ? Math.round(g) : Math.round(g * 10) / 10);

export function proponiDosi(ricetta, db, regole, baseG) {
  const stile = ricetta.stile || 'tradizionale';
  const tipo = TIPI[ricetta.tipo] ? ricetta.tipo : 'torta';
  const tipoBase = TIPI[tipo].base;
  const regola = regole?.[stile]?.[tipo] || {};
  const B = Number(baseG) || BASE_PREDEFINITA[tipo];
  const note = [];
  // Le righe della farcitura restano come sono: le dosi si calcolano solo per la base.
  const farcitura = (ricetta.righe || []).filter((r) => db[r.ing] && r.parte === 'farcitura').map((r) => ({ ...r }));
  const righe = (ricetta.righe || []).filter((r) => db[r.ing] && r.parte !== 'farcitura').map((r) => ({ ...r }));
  const voci = righe.map((r, i) => ({ i, r, ing: db[r.ing], fuori: r.fuori ?? !!db[r.ing].pezzi }));
  const g = new Array(righe.length).fill(0);
  const di = (cat) => voci.filter((v) => v.ing.cat === cat);
  // Obiettivo: le proporzioni di una ricetta di riferimento collaudata, se c'è; altrimenti metà intervallo.
  const mezzo = (p) => (!Array.isArray(regola[p]) ? null : regola.obiettivo?.[p] ?? (regola[p][0] + Math.min(regola[p][1], 9999)) / 2);

  // 1. La base: farine (o liquidi per le creme)
  if (tipoBase === 'farina') {
    const farine = di('farina');
    if (!farine.length) return { righe, note: ['Scegli almeno una farina: le dosi si calcolano partendo da lì.'], base: B, errore: true };
    const amidi = farine.filter((v) => v.ing.amido), normali = farine.filter((v) => !v.ing.amido);
    const quotaAmidi = amidi.length && normali.length ? (tipo === 'panspagna' ? 0.5 : 0.2) : (normali.length ? 0 : 1);
    amidi.forEach((v) => { g[v.i] = (B * quotaAmidi) / amidi.length; });
    const totNormali = B * (1 - quotaAmidi);
    const integ = normali.filter((v) => v.ing.integrale), raff = normali.filter((v) => !v.ing.integrale);
    const quotaInt = mezzo('integrali');
    if (integ.length && raff.length && quotaInt != null) {
      const totInt = Math.min(totNormali, (B * quotaInt) / 100);
      integ.forEach((v) => { g[v.i] = totInt / integ.length; });
      raff.forEach((v) => { g[v.i] = (totNormali - totInt) / raff.length; });
    } else {
      normali.forEach((v) => { g[v.i] = totNormali / normali.length; });
    }
  } else if (tipoBase === 'liquido') {
    const liquidi = di('liquido');
    if (!liquidi.length) return { righe, note: ['Scegli almeno un liquido (latte, bevanda vegetale, acqua): per le creme le dosi partono da lì.'], base: B, errore: true };
    liquidi.forEach((v) => { g[v.i] = B / liquidi.length; });
  }
  // Dolci al cucchiaio: la base è il peso totale. Si parte dai liquidi (o da ricotta, mascarpone,
  // anacardi...) e le altre voci si calcolano sul totale che via via si forma; alla fine si scala tutto.
  let basiCucchiaio = [];
  if (tipoBase === 'totale') {
    basiCucchiaio = di('liquido').filter((v) => !v.fuori);
    if (!basiCucchiaio.length) basiCucchiaio = di('altro').filter((v) => !v.fuori && DOSI_CUCCHIAIO_BASE.includes(v.ing.id));
    if (!basiCucchiaio.length) return { righe, note: ['Scegli una base: latte, panna, yogurt, bevanda vegetale, ricotta, mascarpone o anacardi.'], base: B, errore: true };
    basiCucchiaio.forEach((v) => { g[v.i] = (B * 0.6) / basiCucchiaio.length; });
  }
  const sonoBasi = new Set(basiCucchiaio.map((v) => v.i));
  const totCorrente = () => voci.reduce((t, v) => (v.fuori ? t : t + g[v.i]), 0);
  const Bt = () => (tipoBase === 'totale' ? totCorrente() : B);

  // 2. Ingredienti "altro": dose iniziale indicativa in % sulla base
  const tabAltro = { ...(tipoBase === 'totale' ? DOSI_ALTRO_CUCCHIAIO : DOSI_ALTRO), ...(regola.obiettivo?.altro || {}) };
  const metti_altro = () => { for (const v of di('altro')) if (!sonoBasi.has(v.i)) g[v.i] = (Bt() * (tabAltro[v.ing.id] ?? 10)) / 100; };
  metti_altro();
  if (di('altro').some((v) => !['limone', 'vaniglia'].includes(v.ing.id))) note.push('Cacao, frutta secca, frutta e aromi hanno una dose iniziale indicativa: cambiala a piacere.');

  // Riempie un parametro dividendo il "contenuto" mancante tra i candidati
  const contributo = (p, esclusi) => voci.reduce((s, v) => (esclusi.has(v.i) || v.fuori ? s : s + g[v.i] * quotaPerGrammo(p, v.ing)), 0);
  const riempi = (p, candidati, obiettivo) => {
    const c = candidati.filter((v) => !v.fuori && quotaPerGrammo(p, v.ing) > 0);
    if (!c.length) return false;
    const resto = obiettivo - contributo(p, new Set(c.map((v) => v.i)));
    c.forEach((v) => { g[v.i] = Math.max(0, resto / c.length / quotaPerGrammo(p, v.ing)); });
    return resto > 0;
  };

  const dolci = di('dolcificante').filter((v) => !v.fuori);
  const dolciSecchi = dolci.filter((v) => v.ing.acqua < 50);
  const dolciLiquidi = dolci.filter((v) => v.ing.acqua >= 50);
  const mancano = new Set();

  // 3. Alcuni giri: uova, zuccheri, grassi, lievito, sale, addensanti e per ultimi i liquidi
  const giri = tipoBase === 'totale' ? 25 : 6;
  for (let giro = 0; giro < giri; giro++) {
    if (tipoBase === 'totale' && giro) metti_altro();
    if (mezzo('uova') != null && di('uovo').length) {
      riempi('uova', di('uovo'), (mezzo('uova') * Bt()) / 100);
      for (const v of di('uovo')) {
        const pezzo = { uovo: 50, tuorlo: 20, albume: 30 }[v.ing.id];
        if (pezzo && g[v.i] > 0) g[v.i] = Math.max(pezzo, Math.round(g[v.i] / pezzo) * pezzo);
      }
    }
    if (mezzo('zuccheri') != null) {
      const usa = dolciSecchi.length ? dolciSecchi : dolciLiquidi;
      riempi('zuccheri', usa, (mezzo('zuccheri') * Bt()) / 100);
    }
    if (mezzo('grassi') != null) riempi('grassi', di('grasso'), (mezzo('grassi') * Bt()) / 100);
    if (mezzo('lievito') != null) {
      const lievitanti = di('lievitante');
      const attivi = lievitanti.filter((v) => (v.ing.potere ?? 1) > 0);
      if (attivi.length) {
        const L = (mezzo('lievito') * Bt()) / 100;
        attivi.forEach((v) => { g[v.i] = L / attivi.length / (v.ing.potere ?? 1); });
        const bic = attivi.filter((v) => v.ing.id === 'bicarbonato').reduce((s, v) => s + g[v.i], 0);
        lievitanti.filter((v) => v.ing.id === 'cremor').forEach((v) => { g[v.i] = 2 * bic; });
      }
    }
    if (mezzo('lievitoBirra') != null) riempi('lievitoBirra', di('lievitante').filter((v) => v.ing.birra), (mezzo('lievitoBirra') * Bt()) / 100);
    if (mezzo('sale') != null) riempi('sale', di('sale'), (mezzo('sale') * Bt()) / 100);
    else di('sale').forEach((v) => { g[v.i] = Bt() * 0.002; }); // un pizzico
    if (mezzo('addensanti') != null && !riempi('addensanti', [...di('addensante'), ...(tipoBase !== 'farina' ? di('farina') : []), ...di('altro').filter((v) => v.ing.potereAddensante)], (mezzo('addensanti') * Bt()) / 100)) {
      if (!di('addensante').length && !di('farina').length && tipoBase !== 'totale') mancano.add('un addensante (amido, kuzu, agar)');
    }
    if (mezzo('acqua') != null) {
      const liquidi = [...di('liquido'), ...(dolciSecchi.length ? dolciLiquidi : [])];
      if (!riempi('acqua', liquidi, (mezzo('acqua') * Bt()) / 100) && liquidi.length && giro === 5) {
        note.push('Gli altri ingredienti portano già abbastanza acqua: i liquidi restano a zero.');
      }
    }
  }
  // Che cosa manca davvero: voci che restano sotto il minimo
  const NOMI = { lievitoBirra: 'il lievito di birra', zuccheri: 'un dolcificante', grassi: 'un grasso', acqua: 'un liquido', lievito: 'un lievitante', uova: 'le uova', addensanti: 'un addensante (amido, kuzu, agar)' };
  for (const [p, nome] of Object.entries(NOMI)) {
    if (Array.isArray(regola[p]) && regola[p][0] > 0 && (contributo(p, new Set()) / Bt()) * 100 < regola[p][0] - 0.01) mancano.add(nome);
  }
  if (tipoBase === 'totale') { // si scala tutto fino al peso totale voluto
    const k = totCorrente() ? B / totCorrente() : 1;
    voci.forEach((v) => { g[v.i] *= k; });
  }
  if (mancano.size) note.push(`Per bilanciare manca ${[...mancano].join(', ')}: il semaforo lo segnalerà.`);
  if (di('lievitante').some((v) => v.ing.id === 'cremor') && !di('lievitante').some((v) => v.ing.id === 'bicarbonato')) {
    note.push('Il cremor tartaro da solo non fa lievitare: va usato con il bicarbonato.');
  }

  // 4. Arrotondamento e unità (i liquidi in ml)
  voci.forEach((v) => {
    const grammiFinali = arrotDose(g[v.i]);
    const ml = v.ing.cat === 'liquido' || (v.r.unita === 'ml' && v.ing.densita && v.ing.densita !== 1);
    v.r.unita = ml ? 'ml' : 'g';
    v.r.qta = ml ? arrotDose(grammiFinali / (v.ing.densita || 1)) : grammiFinali;
  });
  return { righe: [...voci.map((v) => v.r), ...farcitura], note, base: B };
}

// Dosi a partire da porzioni o teglia: trova la quantità di farina (o di liquido per le creme)
// che dà il peso totale giusto, poi calcola tutto il resto con proponiDosi.
const pesoTotale = (righe, db) => righe.reduce((t, r) => t + (db[r.ing] && r.parte !== 'farcitura' ? grammi(r, db[r.ing]) : 0), 0);
const MISURE_TONDE = [16, 18, 20, 22, 24, 26, 28, 30];

export function dosiPerObiettivo(ricetta, db, regole, obiettivo) {
  const tipo = TIPI[ricetta.tipo] ? ricetta.tipo : 'torta';
  let target = null;
  if (obiettivo.modo === 'porzioni') target = (Number(obiettivo.porzioni) || 0) * PORZIONE_G[tipo];
  if (obiettivo.modo === 'teglia') target = areaTeglia(obiettivo.teglia) * (RESA_TEGLIA[tipo] || 0);
  let base = obiettivo.modo === 'farina' ? Number(obiettivo.farina) || 0 : BASE_PREDEFINITA[tipo];
  if (obiettivo.modo !== 'farina' && !(target > 0)) return { errore: 'Inserisci le porzioni o le misure della teglia.' };
  let proposta = proponiDosi(ricetta, db, regole, base);
  if (proposta.errore) return { errore: proposta.note[0] };
  if (target && TIPI[tipo].base === 'totale') {
    base = target;
    proposta = proponiDosi(ricetta, db, regole, base);
  } else if (target) {
    for (let k = 0; k < 3; k++) { // le uova arrotondate cambiano un po' il peso: due correzioni bastano
      const tot = pesoTotale(proposta.righe, db);
      if (!tot) break;
      base = base * target / tot;
      proposta = proponiDosi(ricetta, db, regole, base);
    }
  }
  const totale = pesoTotale(proposta.righe, db);
  const porzioni = obiettivo.modo === 'porzioni' ? Number(obiettivo.porzioni) : Math.max(1, Math.round(totale / PORZIONE_G[tipo]));
  let tegliaConsigliata = null;
  if (obiettivo.modo !== 'teglia' && RESA_TEGLIA[tipo]) {
    const area = totale / RESA_TEGLIA[tipo];
    if (tipo === 'plumcake') {
      const l = Math.round(Math.sqrt(area / 0.44)); // stampo lungo circa 2,3 volte la larghezza
      tegliaConsigliata = { forma: 'rettangolare', l, p: Math.round(area / l) };
    } else {
      const d = 2 * Math.sqrt(area / Math.PI);
      tegliaConsigliata = { forma: 'tonda', d: MISURE_TONDE.reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a)) };
    }
  }
  return { righe: proposta.righe, note: proposta.note, base: Math.round(base), totale, porzioni, tegliaConsigliata };
}
