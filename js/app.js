// Interfaccia dell'app: schermate, editor della ricetta, semaforo, archivio.
import { analizza } from './calcolo.js';
import { CATEGORIE, FONTI } from './ingredienti.js';
import { STILI, TIPI, PARAMETRI } from './regole.js';
import { MODELLI } from './modelli.js';
import * as S from './store.js';

const $ = (sel, el = document) => el.querySelector(sel);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n, d = 0) => (n == null || isNaN(n) ? '–' : Number(n).toLocaleString('it-IT', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const STATI = { verde: { txt: 'Equilibrato', ico: '●' }, giallo: { txt: 'Da rivedere', ico: '▲' }, rosso: { txt: 'Squilibrato', ico: '■' } };

let db = S.dbIngredienti();
let regole = S.regole();

// ---------- Navigazione
const rotte = {
  '': home, nuova, ricetta: editor, archivio, backup, fonti,
};
function vai(hash) { location.hash = hash; }
function instrada() {
  const [, nome = '', arg] = location.hash.split('/');
  db = S.dbIngredienti();
  regole = S.regole();
  (rotte[nome] || home)(arg && decodeURIComponent(arg));
  window.scrollTo(0, 0);
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('attivo', a.getAttribute('href') === '#/' + nome));
}
window.addEventListener('hashchange', instrada);

function avviso(testo) {
  const t = $('#toast');
  t.textContent = testo;
  t.classList.add('vis');
  clearTimeout(avviso.t);
  avviso.t = setTimeout(() => t.classList.remove('vis'), 2600);
}

// ---------- Home
function home() {
  const ultime = S.ricette().slice(0, 3);
  app.innerHTML = `
    <section class="intro">
      <h1>Bilancia le tue ricette</h1>
      <p>Inserisci gli ingredienti in grammi: l'app calcola le proporzioni e ti dice, con un semaforo, cosa è equilibrato e come correggerlo.</p>
    </section>
    <div class="griglia-btn">
      <a class="btn grande primario" href="#/nuova">＋ Nuova ricetta</a>
      <a class="btn grande" href="#/archivio">📖 Le mie ricette</a>
      <a class="btn grande" href="#/backup">💾 Copia di sicurezza</a>
      <a class="btn grande" href="#/fonti">📚 Regole e fonti</a>
    </div>
    ${ultime.length ? `<h2>Ultime ricette</h2><div class="lista">${ultime.map(cardRicetta).join('')}</div>` : ''}
  `;
}

function cardRicetta(r) {
  let stato = 'verde';
  try { stato = analizza(r, db, regole).statoGenerale; } catch { /* ricetta incompleta */ }
  return `<a class="card" href="#/ricetta/${encodeURIComponent(r.id)}">
    <span class="pallino ${stato}" title="${STATI[stato].txt}">${STATI[stato].ico}</span>
    <span class="card-testo"><strong>${esc(r.nome || 'Senza nome')}</strong>
    <small>${esc(STILI[r.stile]?.nome)} · ${esc(TIPI[r.tipo]?.nome)}</small></span></a>`;
}

// ---------- Nuova ricetta
function nuova() {
  app.innerHTML = `
    <h1>Nuova ricetta</h1>
    <label class="campo">Stile
      <div class="scelte" id="sceltaStile">${Object.entries(STILI).map(([k, s], i) => `
        <label class="scelta"><input type="radio" name="stile" value="${k}" ${i === 0 ? 'checked' : ''}>
        <span><strong>${s.nome}</strong><small>${s.descr}</small></span></label>`).join('')}
      </div>
    </label>
    <label class="campo">Che cosa prepari?
      <select id="tipo">${Object.entries(TIPI).map(([k, t]) => `<option value="${k}">${t.nome}</option>`).join('')}</select>
    </label>
    <h2>Da dove parti?</h2>
    <div class="griglia-btn">
      <button class="btn grande primario" id="daZero">Da zero</button>
      <button class="btn grande" id="daFile">Da un file salvato</button>
    </div>
    <input type="file" id="file" accept=".json,application/json" hidden>
    <h2>Oppure da un modello</h2>
    <div class="lista" id="modelli"></div>
  `;
  const stile = () => $('input[name=stile]:checked').value;
  const mostraModelli = () => {
    const lista = MODELLI.filter((m) => m.stile === stile());
    $('#modelli').innerHTML = lista.map((m) => `<button class="card" data-m="${m.id}">
      <span class="card-testo"><strong>${esc(m.nome)}</strong><small>${esc(TIPI[m.tipo].nome)}</small></span><span>›</span></button>`).join('');
  };
  mostraModelli();
  $('#sceltaStile').addEventListener('change', mostraModelli);
  $('#daZero').onclick = () => {
    const r = { id: S.nuovoId(), nome: '', stile: stile(), tipo: $('#tipo').value, porzioni: 8, righe: [], note: '', creato: new Date().toISOString() };
    S.salvaRicetta(r);
    vai('#/ricetta/' + r.id);
  };
  $('#modelli').onclick = (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const m = structuredClone(MODELLI.find((x) => x.id === b.dataset.m));
    const r = { ...m, id: S.nuovoId(), modello: m.id, creato: new Date().toISOString() };
    S.salvaRicetta(r);
    vai('#/ricetta/' + r.id);
  };
  $('#daFile').onclick = () => $('#file').click();
  $('#file').onchange = (e) => leggiFile(e.target.files[0], () => vai('#/archivio'));
}

function leggiFile(file, dopo) {
  if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const esito = S.importa(JSON.parse(fr.result));
      avviso(`Importate: ${esito.aggiunte} nuove, ${esito.aggiornate} aggiornate`);
      dopo?.();
    } catch (err) {
      avviso(err.message.startsWith('Il file') ? err.message : 'Non riesco a leggere questo file.');
    }
  };
  fr.readAsText(file);
}

// ---------- Editor della ricetta
let R = null; // ricetta aperta
let salvaTimer;

function editor(id) {
  R = S.ricetta(id);
  if (!R) { app.innerHTML = '<p>Ricetta non trovata.</p><a class="btn" href="#/archivio">Torna all\'archivio</a>'; return; }
  app.innerHTML = `
    <div class="editor">
      <div class="colonna">
        <input class="titolo" id="nome" placeholder="Nome della ricetta" value="${esc(R.nome)}" aria-label="Nome della ricetta">
        <div class="riga-campi">
          <label class="campo">Stile<select id="stile">${Object.entries(STILI).map(([k, s]) => `<option value="${k}" ${k === R.stile ? 'selected' : ''}>${s.nome}</option>`).join('')}</select></label>
          <label class="campo">Tipo<select id="tipoR">${Object.entries(TIPI).map(([k, t]) => `<option value="${k}" ${k === R.tipo ? 'selected' : ''}>${t.nome}</option>`).join('')}</select></label>
          <label class="campo piccolo">Porzioni<input id="porzioni" type="number" inputmode="numeric" min="1" value="${esc(R.porzioni ?? '')}"></label>
        </div>
        <h2>Ingredienti</h2>
        <div id="righe"></div>
        <button class="btn" id="aggiungi">＋ Aggiungi ingrediente</button>
        <div class="totali" id="totali"></div>
        <label class="campo">Note<textarea id="note" rows="4" placeholder="Procedimento, stampo, prove fatte...">${esc(R.note)}</textarea></label>
      </div>
      <div class="colonna">
        <div id="analisi"></div>
        <div class="azioni">
          <button class="btn" id="btnStampa">🖨 Stampa</button>
          <button class="btn" id="esporta">⬇ Esporta</button>
          <button class="btn" id="duplica">⧉ Duplica</button>
          <button class="btn pericolo" id="elimina">🗑 Elimina</button>
        </div>
      </div>
    </div>`;

  $('#nome').oninput = (e) => { R.nome = e.target.value; salva(); };
  $('#note').oninput = (e) => { R.note = e.target.value; salva(); };
  $('#porzioni').oninput = (e) => { R.porzioni = Number(e.target.value) || null; salva(); };
  $('#stile').onchange = (e) => { R.stile = e.target.value; salva(); disegnaRighe(); };
  $('#tipoR').onchange = (e) => { R.tipo = e.target.value; salva(); disegnaRighe(); };
  $('#aggiungi').onclick = () => {
    R.righe.push({ ing: '', qta: '', unita: 'g' });
    disegnaRighe();
    const sel = [...document.querySelectorAll('#righe select.ing')].pop();
    sel?.focus();
  };
  $("#btnStampa").onclick = stampa;
  $('#esporta').onclick = () => S.scaricaJSON(nomeFile(R.nome || 'ricetta') + '.json', { app: 'pasticceria-bilanciata', versione: 1, ricetta: R });
  $('#duplica').onclick = () => {
    const c = { ...structuredClone(R), id: S.nuovoId(), nome: (R.nome || 'Ricetta') + ' (copia)', creato: new Date().toISOString() };
    S.salvaRicetta(c);
    avviso('Copia creata');
    vai('#/ricetta/' + c.id);
  };
  $('#elimina').onclick = () => {
    if (confirm(`Eliminare "${R.nome || 'questa ricetta'}"? Non si può annullare.`)) {
      S.eliminaRicetta(R.id);
      avviso('Ricetta eliminata');
      vai('#/archivio');
    }
  };
  disegnaRighe();
}

const nomeFile = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ricetta';

function salva() {
  clearTimeout(salvaTimer);
  salvaTimer = setTimeout(() => S.salvaRicetta(R), 300);
  aggiornaAnalisi();
}

function opzioniIngredienti(sel) {
  const gruppi = {};
  for (const ing of Object.values(db)) (gruppi[ing.cat] ??= []).push(ing);
  return `<option value="">— scegli —</option>` + Object.entries(CATEGORIE).map(([cat, nome]) =>
    gruppi[cat] ? `<optgroup label="${nome}">${gruppi[cat].sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((i) =>
      `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${esc(i.nome)}${i.indicativo ? ' *' : ''}</option>`).join('')}</optgroup>` : '').join('');
}

function puoMl(ing) { return ing && (ing.cat === 'liquido' || (ing.densita && ing.densita !== 1)); }

function disegnaRighe() {
  const html = R.righe.map((r, i) => {
    const ing = db[r.ing];
    const fuori = r.fuori ?? !!ing?.pezzi;
    return `<div class="riga" data-i="${i}">
      <select class="ing" aria-label="Ingrediente">${opzioniIngredienti(r.ing)}</select>
      <div class="qta-box">
        <input class="qta" type="number" inputmode="decimal" min="0" step="any" value="${esc(r.qta)}" placeholder="0" aria-label="Quantità">
        ${puoMl(ing) ? `<select class="unita" aria-label="Unità"><option value="g" ${r.unita !== 'ml' ? 'selected' : ''}>g</option><option value="ml" ${r.unita === 'ml' ? 'selected' : ''}>ml</option></select>` : '<span class="unita-fissa">g</span>'}
      </div>
      <div class="perc" data-perc="${i}"></div>
      <button class="x" aria-label="Togli ingrediente" title="Togli">✕</button>
      ${ing && ['altro', 'dolcificante'].includes(ing.cat) ? `<label class="fuori"><input type="checkbox" ${fuori ? 'checked' : ''}> a pezzi, fuori dall'impasto (non conta nel bilanciamento)</label>` : ''}
      ${ing?.nota ? `<p class="nota-ing">ℹ ${esc(ing.nota)}</p>` : ''}
      ${ing?.indicativo ? `<p class="nota-ing">* valori indicativi: ${esc(FONTI[ing.fonte] || '')}</p>` : ''}
    </div>`;
  }).join('');
  $('#righe').innerHTML = html || '<p class="vuoto">Nessun ingrediente. Premi "Aggiungi ingrediente".</p>';

  document.querySelectorAll('#righe .riga').forEach((el) => {
    const i = Number(el.dataset.i);
    const r = R.righe[i];
    $('.ing', el).onchange = (e) => {
      r.ing = e.target.value;
      if (!puoMl(db[r.ing])) r.unita = 'g';
      delete r.fuori;
      salva(); disegnaRighe();
      $(`.riga[data-i="${i}"] .qta`)?.focus();
    };
    $('.qta', el).oninput = (e) => { r.qta = e.target.value === '' ? '' : Number(e.target.value); salva(); };
    const u = $('.unita', el);
    if (u) u.onchange = (e) => { r.unita = e.target.value; salva(); };
    const f = $('.fuori input', el);
    if (f) f.onchange = (e) => { r.fuori = e.target.checked; salva(); };
    $('.x', el).onclick = () => { R.righe.splice(i, 1); salva(); disegnaRighe(); };
  });
  aggiornaAnalisi();
}

function aggiornaAnalisi() {
  const a = analizza(R, db, regole);
  const baseNome = a.tipoBase === 'liquido' ? 'liquidi' : 'farina';

  // percentuali per riga
  for (const p of a.righe) {
    const el = $(`[data-perc="${p.indice}"]`);
    if (el) el.innerHTML = `<span>${num(p.percTotale, 1)}% del totale</span><span>${p.percBase == null ? 'fuori impasto' : num(p.percBase, 1) + '% su ' + baseNome}</span>`;
  }
  document.querySelectorAll('[data-perc]').forEach((el) => { if (!a.righe.some((p) => String(p.indice) === el.dataset.perc)) el.innerHTML = ''; });

  const porz = Number(R.porzioni) || 0;
  $('#totali').innerHTML = `<div><strong>Totale impasto:</strong> ${num(a.totale)} g${porz ? ` · ${num(a.totale / porz)} g a porzione` : ''}</div>
    <div><strong>${a.tipoBase === 'liquido' ? 'Liquidi (base di calcolo)' : 'Farine (base di calcolo)'}:</strong> ${num(a.base)} g</div>`;

  const voci = [...a.semaforo, ...a.avvisiStile];
  const stato = R.righe.length ? a.statoGenerale : 'giallo';
  $('#analisi').innerHTML = `
    <div class="banner ${stato}">
      <span class="ico">${STATI[stato].ico}</span>
      <div><strong>${R.righe.length ? STATI[stato].txt : 'Inizia ad aggiungere ingredienti'}</strong>
      <small>Stile ${esc(STILI[a.stile].nome)} · ${esc(TIPI[a.tipo].nome)}</small></div>
    </div>
    ${a.nota ? `<p class="nota">${esc(a.nota)}</p>` : ''}
    <h2>Semaforo</h2>
    <ul class="semaforo">${voci.map((v, k) => `
      <li class="${v.stato}">
        <span class="ico" aria-label="${STATI[v.stato].txt}">${STATI[v.stato].ico}</span>
        <div><strong>${esc(v.nome || v.titolo)}</strong> <span class="stato-txt">${STATI[v.stato].txt}</span>
          <p>${esc(v.testo)}</p>
          ${v.param && PARAMETRI[v.param] ? `<small class="spiega">Conta: ${esc(PARAMETRI[v.param].spiega)}.</small>` : ''}
          ${v.correzione?.testo ? `<p class="correzione">👉 ${esc(v.correzione.testo)}</p>` : ''}
          ${v.correzione?.ing || v.correzione?.sostituisci ? `<button class="btn piccolo applica" data-k="${k}">Applica la correzione</button>` : ''}
        </div>
      </li>`).join('')}</ul>
    <div class="riquadro"><strong>Zuccheri:</strong> ${esc(a.etichettaZuccheri)}</div>
    <div class="riquadro"><strong>Allergeni:</strong> ${a.allergeni.length ? a.allergeni.map((x) => `<span class="tag">${esc(x)}</span>`).join(' ') : 'nessuno tra i 14 principali'}
      <small>Controlla sempre le etichette: possono esserci tracce.</small></div>
    <details class="riquadro"><summary>Da dove vengono questi intervalli?</summary>
      <p>${esc(a.fonte || regole[a.stile]?._fonte || '')}</p>
      ${a.indicativo ? '<p><strong>Valori indicativi:</strong> modificali se la tua esperienza dice diversamente.</p>' : ''}
      <a href="#/fonti">Tutte le regole e le fonti</a></details>`;

  document.querySelectorAll('.applica').forEach((b) => {
    b.onclick = () => { applica(voci[Number(b.dataset.k)].correzione); };
  });
}

function applica(c) {
  if (c.sostituisci) {
    const r = R.righe.find((x) => x.ing === c.sostituisci.da);
    const gia = R.righe.find((x) => x.ing === c.sostituisci.con && !x.fuori);
    if (gia && gia !== r) {
      const ing = db[gia.ing];
      gia.qta = arrot((Number(gia.qta) || 0) + (gia.unita === 'ml' ? c.sostituisci.grammi / (ing.densita || 1) : c.sostituisci.grammi));
      R.righe.splice(R.righe.indexOf(r), 1);
    } else if (r) Object.assign(r, { ing: c.sostituisci.con, qta: c.sostituisci.grammi, unita: 'g' });
  } else {
    let r = R.righe.find((x) => x.ing === c.ing && !(x.fuori ?? db[x.ing]?.pezzi) && (x.unita || 'g') === c.unita);
    if (!r && c.azione === 'aggiungi') { r = { ing: c.ing, qta: 0, unita: c.unita }; R.righe.push(r); }
    if (r) r.qta = arrot(Math.max(0, (Number(r.qta) || 0) + (c.azione === 'aggiungi' ? c.quantita : -c.quantita)));
  }
  S.salvaRicetta(R);
  disegnaRighe();
  avviso('Correzione applicata');
}
const arrot = (n) => Math.round(n * 10) / 10;

function stampa() {
  const a = analizza(R, db, regole);
  const baseNome = a.tipoBase === 'liquido' ? 'liquidi' : 'farina';
  $('#stampa').innerHTML = `
    <h1>${esc(R.nome || 'Ricetta')}</h1>
    <p>${esc(STILI[R.stile].nome)} · ${esc(TIPI[R.tipo].nome)}${R.porzioni ? ` · ${R.porzioni} porzioni` : ''}</p>
    <table><thead><tr><th>Ingrediente</th><th>Quantità</th><th>% totale</th><th>% su ${baseNome}</th></tr></thead><tbody>
    ${R.righe.map((r, i) => { const ing = db[r.ing]; const p = a.righe.find((x) => x.indice === i); return ing ? `<tr><td>${esc(ing.nome)}</td><td>${num(r.qta, 1)} ${r.unita || 'g'}</td><td>${num(p?.percTotale, 1)}%</td><td>${p?.percBase == null ? '–' : num(p.percBase, 1) + '%'}</td></tr>` : ''; }).join('')}
    </tbody></table>
    <p><strong>Totale:</strong> ${num(a.totale)} g</p>
    <h2>Bilanciamento: ${STATI[a.statoGenerale].txt}</h2>
    <ul>${[...a.semaforo, ...a.avvisiStile].map((v) => `<li>${STATI[v.stato].ico} <strong>${esc(v.nome || v.titolo)}</strong>: ${esc(v.testo)} ${v.correzione?.testo ? esc(v.correzione.testo) : ''}</li>`).join('')}</ul>
    <p><strong>Zuccheri:</strong> ${esc(a.etichettaZuccheri)}</p>
    <p><strong>Allergeni:</strong> ${esc(a.allergeni.join(', ') || 'nessuno tra i 14 principali')}</p>
    ${R.note ? `<h2>Note</h2><p class="note-stampa">${esc(R.note)}</p>` : ''}`;
  window.print();
}

// ---------- Archivio
function archivio() {
  app.innerHTML = `
    <h1>Le mie ricette</h1>
    <div class="riga-campi">
      <label class="campo">Cerca<input id="cerca" type="search" placeholder="Nome o note"></label>
      <label class="campo">Stile<select id="fStile"><option value="">Tutti</option>${Object.entries(STILI).map(([k, s]) => `<option value="${k}">${s.nome}</option>`).join('')}</select></label>
      <label class="campo">Tipo<select id="fTipo"><option value="">Tutti</option>${Object.entries(TIPI).map(([k, t]) => `<option value="${k}">${t.nome}</option>`).join('')}</select></label>
    </div>
    <div class="lista" id="lista"></div>
    <a class="btn primario" href="#/nuova">＋ Nuova ricetta</a>`;
  const filtra = () => {
    const q = $('#cerca').value.trim().toLowerCase();
    const st = $('#fStile').value, ti = $('#fTipo').value;
    const lista = S.ricette().filter((r) => (!st || r.stile === st) && (!ti || r.tipo === ti) &&
      (!q || (r.nome || '').toLowerCase().includes(q) || (r.note || '').toLowerCase().includes(q)));
    $('#lista').innerHTML = lista.length ? lista.map(cardRicetta).join('') : '<p class="vuoto">Nessuna ricetta trovata.</p>';
  };
  ['cerca', 'fStile', 'fTipo'].forEach((id) => $('#' + id).addEventListener('input', filtra));
  filtra();
}

// ---------- Copia di sicurezza
function backup() {
  const n = S.ricette().length;
  app.innerHTML = `
    <h1>Copia di sicurezza</h1>
    <p>Le ricette sono salvate su questo dispositivo, in questo browser. Ogni tanto scarica una copia e conservala (per esempio su Drive o in una email a te stesso).</p>
    <p>Ricette salvate: <strong>${n}</strong></p>
    <div class="griglia-btn">
      <button class="btn grande primario" id="scarica">⬇ Scarica la copia</button>
      <button class="btn grande" id="carica">⬆ Carica una copia</button>
    </div>
    <input type="file" id="file" accept=".json,application/json" hidden>
    <p class="nota">Caricando una copia, le ricette già presenti con lo stesso codice vengono aggiornate, le altre aggiunte. Non viene cancellato nulla.</p>`;
  $('#scarica').onclick = () => S.scaricaJSON(`pasticceria-bilanciata-copia-${new Date().toISOString().slice(0, 10)}.json`, S.creaBackup());
  $('#carica').onclick = () => $('#file').click();
  $('#file').onchange = (e) => leggiFile(e.target.files[0], backup);
}

// ---------- Regole e fonti
function fonti() {
  const riga = (stile, tipo, r) => Object.entries(r).filter(([, v]) => Array.isArray(v))
    .map(([p, [a, b]]) => `<tr><td>${esc(PARAMETRI[p].nome)}</td><td>${a}–${b}%</td></tr>`).join('');
  app.innerHTML = `
    <h1>Regole e fonti</h1>
    <p>Le percentuali sono calcolate sul peso della farina (farine + amidi); per le creme sul peso dei liquidi. Ogni stile ha regole proprie: al macrobiotico non si applicano quelle classiche.</p>
    ${Object.entries(STILI).map(([k, s]) => `
      <details class="riquadro" ${k === 'tradizionale' ? 'open' : ''}><summary><strong>${s.nome}</strong></summary>
        ${regole[k]._fonte ? `<p class="nota">${esc(regole[k]._fonte)}</p>` : ''}
        ${Object.entries(TIPI).map(([t, ti]) => regole[k][t] ? `<h3>${ti.nome}</h3>
          <table class="regole"><tbody>${riga(k, t, regole[k][t])}</tbody></table>
          ${regole[k][t].fonte ? `<p class="fonte">Fonte: ${esc(regole[k][t].fonte)}</p>` : ''}
          ${regole[k][t].nota ? `<p class="fonte">${esc(regole[k][t].nota)}</p>` : ''}` : '').join('')}
      </details>`).join('')}
    <h2>Valori degli ingredienti</h2>
    <ul class="fonti">${Object.entries(FONTI).map(([k, v]) => `<li><strong>${k}</strong>: ${esc(v)}</li>`).join('')}</ul>
    <p>Gli ingredienti segnati con * hanno valori indicativi. Nella prossima versione potrai modificare ingredienti e intervalli direttamente qui.</p>`;
}

// ---------- Avvio
instrada();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
