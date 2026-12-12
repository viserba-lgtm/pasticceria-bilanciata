// Salvataggio dei dati sul dispositivo (localStorage) e copia di sicurezza.
import { INGREDIENTI_BASE } from './ingredienti.js';
import { REGOLE_BASE } from './regole.js';

const K = { ricette: 'pb.ricette', ingredienti: 'pb.ingredienti', regole: 'pb.regole', prezzi: 'pb.prezzi' };
const VERSIONE_DATI = 1;

function leggi(chiave, predefinito) {
  try {
    const v = localStorage.getItem(chiave);
    return v ? JSON.parse(v) : predefinito;
  } catch {
    return predefinito;
  }
}
function scrivi(chiave, valore) {
  try {
    localStorage.setItem(chiave, JSON.stringify(valore));
    return true;
  } catch {
    return false;
  }
}

export const nuovoId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---- Ricette
export function ricette() { return leggi(K.ricette, []); }
export function ricetta(id) { return ricette().find((r) => r.id === id); }
export function salvaRicetta(r) {
  const lista = ricette();
  r.modificato = new Date().toISOString();
  const i = lista.findIndex((x) => x.id === r.id);
  if (i >= 0) lista[i] = r; else lista.unshift(r);
  return scrivi(K.ricette, lista);
}
export function eliminaRicetta(id) { scrivi(K.ricette, ricette().filter((r) => r.id !== id)); }

// ---- Ingredienti (base + modifiche dell'utente)
export function ingredientiUtente() { return leggi(K.ingredienti, {}); }
export function salvaIngredienteUtente(ing) {
  const u = ingredientiUtente();
  u[ing.id] = ing;
  scrivi(K.ingredienti, u);
}
export function eliminaIngredienteUtente(id) {
  const u = ingredientiUtente();
  delete u[id];
  scrivi(K.ingredienti, u);
}
// Prezzi in euro al kg, salvati a parte: non contano come "ingrediente modificato".
export function prezzi() { return leggi(K.prezzi, {}); }
export function salvaPrezzo(id, prezzo) {
  const p = prezzi();
  if (prezzo > 0) p[id] = prezzo; else delete p[id];
  scrivi(K.prezzi, p);
}
export function dbIngredienti() {
  const db = Object.fromEntries(INGREDIENTI_BASE.map((i) => [i.id, i]));
  for (const [id, ing] of Object.entries(ingredientiUtente())) db[id] = { ...db[id], ...ing };
  for (const [id, prezzo] of Object.entries(prezzi())) if (db[id]) db[id] = { ...db[id], prezzo };
  return db;
}

// ---- Regole (base + modifiche dell'utente)
export function regoleUtente() { return leggi(K.regole, {}); }
export function salvaRegoleUtente(r) { scrivi(K.regole, r); }
export function salvaRegola(stile, tipo, valori) {
  const u = regoleUtente();
  u[stile] ??= {};
  u[stile][tipo] = valori;
  scrivi(K.regole, u);
}
export function ripristinaRegola(stile, tipo) {
  const u = regoleUtente();
  if (u[stile]) delete u[stile][tipo];
  scrivi(K.regole, u);
}
export function regole() {
  const out = structuredClone(REGOLE_BASE);
  for (const [stile, tipi] of Object.entries(regoleUtente())) {
    for (const [tipo, params] of Object.entries(tipi)) {
      out[stile] ??= {};
      out[stile][tipo] = { ...(out[stile][tipo] || {}), ...params };
    }
  }
  return out;
}

// ---- Copia di sicurezza
export function creaBackup() {
  return {
    app: 'pasticceria-bilanciata', versione: VERSIONE_DATI, data: new Date().toISOString(),
    ricette: ricette(), ingredienti: ingredientiUtente(), regole: regoleUtente(), prezzi: prezzi(),
  };
}

// Importa un file: copia di sicurezza completa oppure una singola ricetta.
// Le ricette con lo stesso codice vengono aggiornate, le altre aggiunte.
export function importa(dati) {
  if (!dati || dati.app !== 'pasticceria-bilanciata') throw new Error('Il file non è una copia di Pasticceria Bilanciata.');
  const nuove = dati.ricetta ? [dati.ricetta] : (dati.ricette || []);
  const lista = ricette();
  let aggiunte = 0, aggiornate = 0;
  for (const r of nuove) {
    if (!r || !Array.isArray(r.righe)) continue;
    r.id ||= nuovoId();
    const i = lista.findIndex((x) => x.id === r.id);
    if (i >= 0) { lista[i] = r; aggiornate++; } else { lista.unshift(r); aggiunte++; }
  }
  scrivi(K.ricette, lista);
  if (dati.ingredienti) scrivi(K.ingredienti, { ...ingredientiUtente(), ...dati.ingredienti });
  if (dati.regole) scrivi(K.regole, { ...regoleUtente(), ...dati.regole });
  if (dati.prezzi) scrivi(K.prezzi, { ...prezzi(), ...dati.prezzi });
  return { aggiunte, aggiornate };
}

export function scaricaJSON(nomeFile, dati) {
  const blob = new Blob([JSON.stringify(dati, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nomeFile;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
