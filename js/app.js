// Interfaccia dell'app: schermate, editor della ricetta, semaforo, archivio.
import { analizza, alternative, sostituzione, scala, areaTeglia, consigliCottura, costoRicetta, mediaStelle, dosiPerObiettivo, BASE_PREDEFINITA } from './calcolo.js';
import { CATEGORIE, FONTI, ALLERGENI, INGREDIENTI_BASE } from './ingredienti.js';
import { STILI, TIPI, PARAMETRI, REGOLE_BASE, RESA_TEGLIA, NOME_PORZIONE } from './regole.js';
import { MODELLI } from './modelli.js';
import { leggiProcedimento } from './procedimento.js';
import * as S from './store.js';
import { caricaJsPdf, creaPdf, suIPhone } from './pdf.js';

const $ = (sel, el = document) => el.querySelector(sel);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n, d = 0) => (n == null || isNaN(n) ? '–' : Number(n).toLocaleString('it-IT', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const euro = (n) => (n == null || isNaN(n) ? '–' : Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' }));
const stelle = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dataIt = (s) => { const [y, m, g] = String(s || '').split('-').map(Number); return y ? new Date(y, m - 1, g).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
const STATI = { verde: { txt: 'Equilibrato', ico: '●' }, giallo: { txt: 'Da rivedere', ico: '▲' }, rosso: { txt: 'Squilibrato', ico: '■' } };

let db = S.dbIngredienti();
let regole = S.regole();

// ---------- Navigazione
const rotte = {
  '': home, nuova, base: ricetteBase, ricetta: editor, archivio, backup, fonti, ingredienti, ingrediente: schedaIngrediente,
};
function vai(hash) { location.hash = hash; }
function instrada() {
  const [, nome = '', arg] = location.hash.split('/');
  db = S.dbIngredienti();
  regole = S.regole();
  app.onclick = null;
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
  avviso.t = setTimeout(() => t.classList.remove('vis'), Math.max(2600, testo.length * 60));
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
      <a class="btn grande" href="#/base">⭐ Ricette di base</a>
      <a class="btn grande" href="#/archivio">📖 Le mie ricette</a>
      <a class="btn grande" href="#/backup">💾 Copia di sicurezza</a>
      <a class="btn grande" href="#/ingredienti">🧂 Ingredienti</a>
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
    <small>${esc(STILI[r.stile]?.nome)} · ${esc(TIPI[r.tipo]?.nome)}</small></span>
    ${(() => { const m = mediaStelle(r); return m.numero ? `<span class="stelle-card" title="Media ${num(m.media, 1)} su 5"><span class="stelle">${stelle(m.media)}</span><small>${m.numero} ${m.numero === 1 ? 'prova' : 'prove'}</small></span>` : ''; })()}</a>`;
}

// ---------- Ricette di base
function ricetteBase() {
  app.innerHTML = `
    <h1>Ricette di base</h1>
    <p>Le preparazioni fondamentali da cui partire: frolle, pan di Spagna, creme e impasti. Toccane una per crearne una copia tua da modificare.</p>
    ${Object.entries(STILI).map(([k, st]) => {
      const lista = MODELLI.filter((m) => m.base && m.stile === k);
      return lista.length ? `<h2>${esc(st.nome)}</h2><div class="lista">${lista.map((m) => `<button class="card" data-m="${m.id}">
        <span class="card-testo"><strong>${esc(m.nome)}</strong><small>${esc(TIPI[m.tipo].nome)}</small></span><span>›</span></button>`).join('')}</div>` : '';
    }).join('')}`;
  app.onclick = (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    app.onclick = null;
    const m = structuredClone(MODELLI.find((x) => x.id === b.dataset.m));
    const r = { ...m, id: S.nuovoId(), modello: m.id, creato: new Date().toISOString() };
    S.salvaRicetta(r);
    vai('#/ricetta/' + r.id);
  };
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
    <button class="btn grande primario largo" id="daZero">🪄 Scegli gli ingredienti → l'app calcola le dosi</button>
    <p class="nota">Poi indichi la teglia o le porzioni: tutte le quantità, farina compresa, le calcola l'app.</p>
    <details class="riquadro"><summary>Altri modi di partire</summary>
      <button class="btn largo" id="daFile">Da un file salvato</button>
      <p class="nota">Oppure da un modello, qui sotto.</p>
    </details>
    <input type="file" id="file" accept=".json,application/json" hidden>
    <h2>⭐ Ricette di base</h2>
    <div class="lista" id="modelliBase"></div>
    <h2>Altri modelli</h2>
    <div class="lista" id="modelli"></div>
  `;
  const stile = () => $('input[name=stile]:checked').value;
  const mostraModelli = () => {
    const lista = MODELLI.filter((m) => m.stile === stile());
    const card = (m) => `<button class="card" data-m="${m.id}">
      <span class="card-testo"><strong>${esc(m.nome)}</strong><small>${esc(TIPI[m.tipo].nome)}</small></span><span>›</span></button>`;
    $('#modelliBase').innerHTML = lista.filter((m) => m.base).map(card).join('') || '<p class="vuoto">Nessuna ricetta di base per questo stile.</p>';
    $('#modelli').innerHTML = lista.filter((m) => !m.base).map(card).join('') || '<p class="vuoto">Nessun altro modello.</p>';
  };
  mostraModelli();
  $('#sceltaStile').addEventListener('change', mostraModelli);
  $('#daZero').onclick = () => {
    apriSceltaAllAvvio = true;
    const r = { id: S.nuovoId(), nome: '', stile: stile(), tipo: $('#tipo').value, porzioni: 8, righe: [], note: '', creato: new Date().toISOString() };
    S.salvaRicetta(r);
    vai('#/ricetta/' + r.id);
  };
  $('#modelliBase').onclick = (e) => $('#modelli').onclick(e);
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
let apriSceltaAllAvvio = false;
let salvaTimer;

function editor(id) {
  modificaProcedimento = false;
  R = S.ricetta(id);
  if (!R) { app.innerHTML = '<p>Ricetta non trovata.</p><a class="btn" href="#/archivio">Torna all\'archivio</a>'; return; }
  app.innerHTML = `
    <div class="editor">
      <div class="colonna">
        <input class="titolo" id="nome" placeholder="Nome della ricetta" value="${esc(R.nome)}" aria-label="Nome della ricetta">
        <button class="btn primario largo" id="btnScheda">📋 Ricetta con le dosi</button>
        <div class="riga-campi">
          <label class="campo">Stile<select id="stile">${Object.entries(STILI).map(([k, s]) => `<option value="${k}" ${k === R.stile ? 'selected' : ''}>${s.nome}</option>`).join('')}</select></label>
          <label class="campo">Tipo<select id="tipoR">${Object.entries(TIPI).map(([k, t]) => `<option value="${k}" ${k === R.tipo ? 'selected' : ''}>${t.nome}</option>`).join('')}</select></label>
          <label class="campo piccolo">Porzioni<input id="porzioni" type="number" inputmode="numeric" min="1" value="${esc(R.porzioni ?? '')}"></label>
        </div>
        <h2>Ingredienti</h2>
        <div id="righe"></div>
        <div class="griglia-btn stretta">
          <button class="btn primario" id="scegliIng">☑ Scegli gli ingredienti</button>
          <button class="btn primario" id="proponi">🪄 Calcola le dosi (teglia o porzioni)</button>
          <button class="btn" id="aggiungi">＋ Aggiungi un ingrediente</button>
        </div>
        <div class="totali" id="totali"></div>
        <h2>Procedimento</h2>
        <div class="riquadro" id="procedimento"></div>
        <h2>Costo</h2>
        <div class="riquadro" id="costo"></div>
        <h2>Cottura</h2>
        <div class="riquadro" id="cottura"></div>
        <h2>Le mie prove</h2>
        <div class="riquadro" id="prove"></div>
        <label class="campo">Note<textarea id="note" rows="4" placeholder="Procedimento, stampo, prove fatte...">${esc(R.note)}</textarea></label>
      </div>
      <div class="colonna">
        <div id="analisi"></div>
        <div class="azioni">
          <button class="btn" id="btnScala">⤢ Ridimensiona</button>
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
  if (suIPhone()) caricaJsPdf().catch(() => {});
  $('#btnScheda').onclick = mostraScheda;
  $('#btnScala').onclick = apriRidimensiona;
  $('#scegliIng').onclick = apriSceltaIngredienti;
  $('#proponi').onclick = apriProponi;
  $('#esporta').onclick = () => S.scaricaJSON(nomeFile(R.nome || 'ricetta') + '.json', { app: 'pasticceria-bilanciata', versione: 1, ricetta: R });
  $('#duplica').onclick = () => {
    const c = { ...structuredClone(R), id: S.nuovoId(), nome: (R.nome || 'Ricetta') + ' (copia)', creato: new Date().toISOString() };
    S.salvaRicetta(c);
    avviso('Copia creata');
    vai('#/ricetta/' + c.id);
  };
  $('#elimina').onclick = () => conferma(`Eliminare "${R.nome || 'questa ricetta'}"? Non si può annullare.`, () => {
    S.eliminaRicetta(R.id);
    avviso('Ricetta eliminata');
    vai('#/archivio');
  });
  disegnaProve();
  disegnaRighe();
  if (apriSceltaAllAvvio) { apriSceltaAllAvvio = false; apriSceltaIngredienti(); }
}

// ---------- Scelta di più ingredienti e proposta delle dosi
function apriSceltaIngredienti() {
  const scelti = new Set(R.righe.map((r) => r.ing));
  const gruppi = {};
  for (const i of Object.values(db)) {
    if (R.stile === 'macrobiotico' && i.macro === 'no') continue;
    if (R.stile === 'vegetale' && i.animale) continue;
    (gruppi[i.cat] ??= []).push(i);
  }
  apriDialogo(`
    <h2>Scegli gli ingredienti</h2>
    <p class="nota">${esc(STILI[R.stile].nome)} · ${esc(TIPI[R.tipo].nome)}. Spunta quelli che vuoi usare, senza pensare alle dosi: le calcola l'app.${R.stile === 'macrobiotico' ? ' Uova, burro, latticini e zucchero raffinato sono nascosti.' : R.stile === 'vegetale' ? ' Uova, latte, burro e miele sono nascosti.' : ''}</p>
    <label class="campo">Cerca<input id="cercaScelta" type="search" placeholder="Es. malto, farro"></label>
    <div id="elencoScelta">${Object.entries(CATEGORIE).filter(([c]) => gruppi[c]).map(([c, nome]) => `
      <fieldset class="gruppo-scelta"><legend>${nome}</legend>
        ${gruppi[c].sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((i) => `<label class="check" data-nome="${esc(i.nome.toLowerCase())}"><input type="checkbox" value="${i.id}" ${scelti.has(i.id) ? 'checked' : ''}> ${esc(i.nome)}</label>`).join('')}
      </fieldset>`).join('')}</div>
    <div class="azioni barra-fissa"><button class="btn" data-chiudi>Annulla</button><button class="btn primario" id="sceltaOk">Avanti: teglia o porzioni</button></div>`,
  (d) => {
    $('#cercaScelta', d).oninput = (e) => {
      const q = e.target.value.trim().toLowerCase();
      d.querySelectorAll('[data-nome]').forEach((el) => { el.hidden = q && !el.dataset.nome.includes(q); });
      d.querySelectorAll('.gruppo-scelta').forEach((f) => { f.hidden = ![...f.querySelectorAll('[data-nome]')].some((x) => !x.hidden); });
    };
    $('#sceltaOk', d).onclick = () => {
      const nuovi = [...d.querySelectorAll('#elencoScelta input:checked')].map((x) => x.value);
      if (!nuovi.length) { avviso('Spunta almeno un ingrediente'); return; }
      R.righe = R.righe.filter((r) => nuovi.includes(r.ing));
      for (const id of nuovi) if (!R.righe.some((r) => r.ing === id)) R.righe.push({ ing: id, qta: '', unita: db[id].cat === 'liquido' ? 'ml' : 'g' });
      S.salvaRicetta(R);
      d.close();
      disegnaRighe();
      apriProponi();
    };
  });
}

function apriProponi() {
  if (!R.righe.length) { apriSceltaIngredienti(); return; }
  const tipo = R.tipo;
  const conTeglia = !!RESA_TEGLIA[tipo];
  const np = NOME_PORZIONE[tipo];
  const t0 = R.teglia || (tipo === 'plumcake' ? { forma: 'rettangolare', l: 25, p: 11 } : { forma: 'tonda', d: tipo === 'frolla' ? 24 : 22 });
  const modo0 = conTeglia && !R.porzioniScelte ? 'teglia' : 'porzioni';
  apriDialogo(`
    <h2>Quanto ne vuoi fare?</h2>
    <p class="nota">Scegli la teglia${np ? '' : ' o le porzioni'}: l'app calcola tutte le quantità, farina compresa, con il semaforo equilibrato per lo stile ${esc(STILI[R.stile].nome)}.</p>
    <div class="scelte tre">
      ${conTeglia ? `<label class="scelta"><input type="radio" name="obModo" value="teglia" ${modo0 === 'teglia' ? 'checked' : ''}><span><strong>Teglia</strong></span></label>` : ''}
      <label class="scelta"><input type="radio" name="obModo" value="porzioni" ${modo0 === 'porzioni' ? 'checked' : ''}><span><strong>${np ? 'Numero di ' + np[1] : 'Porzioni'}</strong></span></label>
      <label class="scelta"><input type="radio" name="obModo" value="farina"><span><strong>${TIPI[tipo].base === 'liquido' ? 'Liquido (g)' : TIPI[tipo].base === 'totale' ? 'Peso totale (g)' : 'Farina (g)'}</strong><small>per chi preferisce</small></span></label>
    </div>
    ${conTeglia ? `<div data-ob="teglia">${campiTeglia('oT', t0)}</div>` : ''}
    <div data-ob="porzioni"><label class="campo">${np ? `Quanti ${np[1]}?` : 'Quante porzioni?'}<input id="obPorz" type="number" inputmode="numeric" min="1" value="${esc(R.porzioni || (np ? 12 : 8))}"></label></div>
    <div data-ob="farina"><label class="campo">${TIPI[tipo].base === 'liquido' ? 'Liquido in tutto (g)' : TIPI[tipo].base === 'totale' ? 'Peso totale del dolce (g)' : 'Farina in tutto (g)'}<input id="obFarina" type="number" inputmode="numeric" min="10" value="${BASE_PREDEFINITA[tipo]}"></label></div>
    <div id="obAnteprima"></div>
    <div class="azioni"><button class="btn" data-chiudi>Annulla</button><button class="btn primario" id="obApplica">Usa queste dosi</button></div>`,
  (d) => {
    let ris = null;
    const modo = () => $('input[name=obModo]:checked', d).value;
    const calcola = () => {
      d.querySelectorAll('[data-ob]').forEach((el) => { el.hidden = el.dataset.ob !== modo(); });
      if (conTeglia) {
        const f = $('#oTforma', d).value;
        d.querySelector('.oTd').hidden = f !== 'tonda';
        d.querySelector('.oTl').hidden = f === 'tonda';
        d.querySelector('.oTp').hidden = f !== 'rettangolare';
      }
      const ob = { modo: modo(), porzioni: $('#obPorz', d).value, farina: $('#obFarina', d).value, teglia: conTeglia ? leggiTeglia(d, 'oT') : null };
      ris = dosiPerObiettivo(R, db, regole, ob);
      $('#obApplica', d).disabled = !!ris.errore;
      if (ris.errore) { $('#obAnteprima', d).innerHTML = `<p class="riquadro">⚠ ${esc(ris.errore)}</p>`; return; }
      const a = analizza({ ...R, righe: ris.righe }, db, regole);
      const tc = ris.tegliaConsigliata;
      const testoTeglia = tc ? (tc.forma === 'tonda' ? `teglia tonda da ${tc.d} cm` : `stampo di circa ${tc.l} × ${tc.p} cm`) : '';
      $('#obAnteprima', d).innerHTML = `
        <div class="banner ${a.statoGenerale}"><span class="ico">${STATI[a.statoGenerale].ico}</span><div><strong>${STATI[a.statoGenerale].txt}</strong>
          <small>Totale circa ${num(ris.totale)} g · ${ob.modo === 'porzioni' ? '' : `circa ${ris.porzioni} ${np ? np[1] : 'porzioni'}`}${ob.modo === 'porzioni' && testoTeglia ? `adatto a una ${testoTeglia}` : ''}</small></div></div>
        <ul class="scheda">${ris.righe.map((r) => `<li><span>${esc(db[r.ing].nome)}${r.ing === 'uovo' ? ` <small>(${num(r.qta / 50)} uova)</small>` : ''}</span><strong>${num(r.qta, 1)} ${r.unita}</strong></li>`).join('')}</ul>
        ${ris.note.map((n) => `<p class="nota">ℹ ${esc(n)}</p>`).join('')}
        <p class="nota">Quantità per porzione e per teglia sono indicative: se il dolce ti viene troppo alto o basso, cambia la teglia e ricalcola.</p>`;
    };
    d.addEventListener('input', calcola);
    d.addEventListener('change', calcola);
    calcola();
    $('#obApplica', d).onclick = () => {
      if (!ris || ris.errore) return;
      R.righe = ris.righe;
      R.porzioni = ris.porzioni;
      R.porzioniScelte = modo() === 'porzioni';
      if (modo() === 'teglia') R.teglia = leggiTeglia(d, 'oT');
      else if (ris.tegliaConsigliata) R.teglia = ris.tegliaConsigliata;
      S.salvaRicetta(R);
      d.close();
      editor(R.id);
      avviso('Dosi calcolate');
    };
  });
}

// ---------- Diario delle prove
function disegnaProve() {
  const prove = [...(R.prove || [])].sort((a, b) => String(b.data).localeCompare(String(a.data)));
  const m = mediaStelle(R);
  $('#prove').innerHTML = `
    ${m.numero ? `<p class="media-stelle"><span class="stelle">${stelle(m.media)}</span> <strong>${num(m.media, 1)} su 5</strong> · ${m.numero} ${m.numero === 1 ? 'prova' : 'prove'}</p>` : '<p class="nota">Non hai ancora registrato prove. Dopo aver fatto il dolce, segna com\'è venuto.</p>'}
    <button class="btn primario largo" id="nuovaProva">⭐ Ho provato questo dolce</button>
    <ul class="prove">${prove.map((p) => `
      <li>
        ${p.foto ? `<img src="${p.foto}" alt="Foto della prova del ${esc(dataIt(p.data))}" class="foto-prova">` : ''}
        <div>
          <div><span class="stelle">${stelle(p.stelle)}</span> <small>${esc(dataIt(p.data))}</small></div>
          ${p.commento ? `<p>${esc(p.commento)}</p>` : ''}
          <div class="azioni-prova"><button class="btn piccolo" data-mod="${p.id}">Modifica</button><button class="btn piccolo pericolo" data-del="${p.id}">Elimina</button></div>
        </div>
      </li>`).join('')}</ul>`;
  $('#nuovaProva').onclick = () => apriProva();
  $('#prove').querySelectorAll('[data-mod]').forEach((b) => { b.onclick = () => apriProva(R.prove.find((p) => p.id === b.dataset.mod)); });
  $('#prove').querySelectorAll('[data-del]').forEach((b) => {
    b.onclick = () => conferma('Eliminare questa prova?', () => {
      R.prove = R.prove.filter((p) => p.id !== b.dataset.del);
      S.salvaRicetta(R); disegnaProve(); avviso('Prova eliminata');
    });
  });
}

function apriProva(prova) {
  const p = prova ? { ...prova } : { id: 'p' + S.nuovoId(), data: oggi(), stelle: 0, commento: '', foto: '' };
  apriDialogo(`
    <h2>${prova ? 'Modifica la prova' : 'Com\'è venuto?'}</h2>
    <form id="formProva">
      <fieldset class="voto"><legend>Voto</legend>
        ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="stella" data-n="${n}" aria-label="${n} ${n === 1 ? 'stella' : 'stelle'}">☆</button>`).join('')}
        <span id="votoTxt" class="nota"></span>
      </fieldset>
      <label class="campo">Data<input id="pData" type="date" value="${esc(p.data)}" max="${oggi()}"></label>
      <label class="campo">Commento<textarea id="pCommento" rows="3" placeholder="Es. morbido, un po' troppo dolce, 5 minuti in più di forno">${esc(p.commento)}</textarea></label>
      <label class="campo">Foto (facoltativa)<input id="pFoto" type="file" accept="image/*"></label>
      <div id="pAnteprima">${p.foto ? `<img src="${p.foto}" alt="" class="foto-prova grande"><button type="button" class="btn piccolo" id="pTogliFoto">Togli la foto</button>` : ''}</div>
      <div class="azioni"><button type="button" class="btn" data-chiudi>Annulla</button><button type="submit" class="btn primario">Salva la prova</button></div>
    </form>`,
  (d) => {
    const TESTI = ['', 'Da rifare', 'Così così', 'Buono', 'Molto buono', 'Perfetto'];
    const mostraVoto = () => {
      d.querySelectorAll('.stella').forEach((b) => { const on = Number(b.dataset.n) <= p.stelle; b.textContent = on ? '★' : '☆'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      $('#votoTxt', d).textContent = TESTI[p.stelle] || 'Tocca le stelle';
    };
    d.querySelectorAll('.stella').forEach((b) => { b.onclick = () => { p.stelle = Number(b.dataset.n); mostraVoto(); }; });
    mostraVoto();
    const togli = () => { const t = $('#pTogliFoto', d); if (t) t.onclick = () => { p.foto = ''; $('#pAnteprima', d).innerHTML = ''; $('#pFoto', d).value = ''; }; };
    togli();
    $('#pFoto', d).onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        p.foto = await riduciFoto(f);
        $('#pAnteprima', d).innerHTML = `<img src="${p.foto}" alt="" class="foto-prova grande"><button type="button" class="btn piccolo" id="pTogliFoto">Togli la foto</button>`;
        togli();
      } catch { avviso('Non riesco a leggere questa foto'); }
    };
    $('#formProva', d).onsubmit = (e) => {
      e.preventDefault();
      if (!p.stelle) { avviso('Scegli quante stelle dare'); return; }
      p.data = $('#pData', d).value || oggi();
      p.commento = $('#pCommento', d).value.trim();
      if (!prova) p.versione = { righe: structuredClone(R.righe), porzioni: R.porzioni ?? null };
      const vecchie = R.prove || [];
      R.prove = prova ? vecchie.map((x) => (x.id === p.id ? p : x)) : [...vecchie, p];
      if (!S.salvaRicetta(R)) {
        R.prove = vecchie;
        avviso('Memoria piena: prova senza foto o elimina qualche foto vecchia');
        return;
      }
      d.close();
      disegnaProve();
      avviso('Prova salvata');
    };
  });
}

// Rimpicciolisce la foto (lato lungo 640 px, JPEG) per non riempire la memoria del telefono.
function riduciFoto(file) {
  return new Promise((ok, ko) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const lato = 640, k = Math.min(1, lato / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('foto')); };
    img.src = url;
  });
}

// Conferma dentro la pagina (al posto della finestrella del browser).
function conferma(testo, siOk) {
  apriDialogo(`<p class="conferma">${esc(testo)}</p>
    <div class="azioni"><button class="btn" data-chiudi>Annulla</button><button class="btn pericolo" id="confOk">Sì, elimina</button></div>`,
  (d) => { $('#confOk', d).onclick = () => { d.close(); siOk(); }; });
}

// ---------- Procedimento
let modificaProcedimento = false;
function disegnaProcedimento() {
  const box = $('#procedimento');
  if (!box) return;
  const { passi, mio } = leggiProcedimento(R, db);
  if (modificaProcedimento) {
    box.innerHTML = `<p class="nota">Scrivi un passaggio per riga.</p>
      <textarea id="procTesto" rows="10">${esc(passi.join('\n'))}</textarea>
      <div class="azioni"><button class="btn" id="procAnnulla">Annulla</button><button class="btn primario" id="procSalva">Salva il mio procedimento</button></div>`;
    $('#procAnnulla').onclick = () => { modificaProcedimento = false; disegnaProcedimento(); };
    $('#procSalva').onclick = () => {
      const righe = $('#procTesto').value.split('\n').map((x) => x.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
      R.procedimento = righe.length ? righe : null;
      modificaProcedimento = false;
      S.salvaRicetta(R);
      disegnaProcedimento();
      avviso('Procedimento salvato');
    };
    return;
  }
  box.innerHTML = passi.length ? `
    <p class="nota">${mio ? (R.procedimentoFonte ? `Procedimento della ricetta originale (${esc(R.procedimentoFonte)}).` : 'Il tuo procedimento.') : 'Proposto dall\'app in base al tipo di dolce, allo stile e agli ingredienti: si aggiorna da solo quando cambi le dosi.'}</p>
    <ol class="passi">${passi.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    <div class="azioni"><button class="btn" id="procModifica">✏️ Modifica</button>${mio ? '<button class="btn" id="procAuto">↻ Torna a quello proposto</button>' : ''}</div>`
    : '<p class="nota">Aggiungi gli ingredienti con le quantità: il procedimento comparirà qui.</p>';
  const m = $('#procModifica');
  if (m) m.onclick = () => { modificaProcedimento = true; disegnaProcedimento(); };
  const au = $('#procAuto');
  if (au) au.onclick = () => { R.procedimento = null; S.salvaRicetta(R); disegnaProcedimento(); avviso('Procedimento proposto ripristinato'); };
}

function disegnaCosto() {
  const visti = new Set();
  const ingr = R.righe.map((r) => db[r.ing]).filter((i) => i && !visti.has(i.id) && visti.add(i.id));
  $('#costo').innerHTML = ingr.length ? `
    <p class="nota">Scrivi il prezzo in euro al kg (per i liquidi va bene il prezzo al litro). Il prezzo resta salvato per tutte le ricette.</p>
    <div class="tabella-costo">${ingr.map((i) => `
      <div class="riga-costo">
        <span class="nome-costo">${esc(i.nome)}</span>
        <label class="prezzo"><input type="number" inputmode="decimal" step="0.01" min="0" data-prezzo="${i.id}" value="${i.prezzo || ''}" placeholder="0,00" aria-label="Prezzo al kg di ${esc(i.nome)}"><span>€/kg</span></label>
        <strong class="costo-val" data-costo="${i.id}"></strong>
      </div>`).join('')}</div>
    <div id="costoTot"></div>` : '<p class="nota">Aggiungi gli ingredienti per calcolare il costo.</p>';
  $('#costo').querySelectorAll('[data-prezzo]').forEach((el) => {
    el.addEventListener('input', () => {
      S.salvaPrezzo(el.dataset.prezzo, Number(el.value.replace(',', '.')) || 0);
      db = S.dbIngredienti();
      aggiornaCosto();
    });
  });
  aggiornaCosto();
}

function aggiornaCosto() {
  if (!$('#costoTot')) return;
  const c = costoRicetta(R, db);
  const perIng = {};
  for (const r of c.righe) perIng[r.ing] = (perIng[r.ing] || 0) + r.costo;
  document.querySelectorAll('[data-costo]').forEach((el) => {
    const id = el.dataset.costo;
    el.textContent = db[id]?.prezzo ? euro(perIng[id] || 0) : '–';
  });
  $('#costoTot').innerHTML = `<p class="costo-totale"><strong>Ricetta intera: ${euro(c.totale)}</strong>${c.perPorzione != null ? ` · <strong>a porzione: ${euro(c.perPorzione)}</strong>` : ' · <span class="nota">indica le porzioni per il costo a porzione</span>'}</p>
    ${c.mancanti.length ? `<p class="nota">⚠ Manca il prezzo di: ${esc(c.mancanti.join(', '))}. Il totale non lo conta.</p>` : ''}`;
}

function testoCottura(k) {
  if (k.fornello) return k.testo;
  return `Forno statico preriscaldato a ${k.temp[0]}–${k.temp[1]} °C per ${k.tempo[0]}–${k.tempo[1]} minuti.`;
}

function disegnaCottura() {
  const k = consigliCottura(R, db);
  const c = R.cottura || {};
  $('#cottura').innerHTML = `<p><strong>Consigliato:</strong> ${esc(testoCottura(k))}</p>
    ${k.prova ? `<p><strong>Quando è pronto:</strong> ${esc(k.prova)}.</p>` : ''}
    ${k.note.map((n) => `<p class="nota">${esc(n)}</p>`).join('')}
    ${k.fornello ? '' : `<p class="nota">Valori indicativi: ogni forno è diverso. Scrivi qui sotto quelli che funzionano nel tuo.</p>
    <div class="riga-campi">
      <label class="campo piccolo">La tua temperatura (°C)<input id="cTemp" type="number" inputmode="numeric" value="${esc(c.temp ?? '')}" placeholder="${k.temp[0]}"></label>
      <label class="campo piccolo">Il tuo tempo (minuti)<input id="cTempo" type="number" inputmode="numeric" value="${esc(c.tempo ?? '')}" placeholder="${k.tempo[0]}"></label>
      <label class="campo piccolo">Forno<select id="cForno"><option value="statico" ${c.forno !== 'ventilato' ? 'selected' : ''}>Statico</option><option value="ventilato" ${c.forno === 'ventilato' ? 'selected' : ''}>Ventilato</option></select></label>
    </div>`}`;
  if (k.fornello) return;
  const agg = () => {
    R.cottura = { temp: Number($('#cTemp').value) || null, tempo: Number($('#cTempo').value) || null, forno: $('#cForno').value };
    salva();
  };
  ['cTemp', 'cTempo', 'cForno'].forEach((id) => $('#' + id).addEventListener('input', agg));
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
      ${r.parte === 'farcitura' ? '<span class="tag-farc">farcitura (non conta nel bilanciamento della base)</span>' : ''}
      <button class="x" aria-label="Togli ingrediente" title="Togli">✕</button>
      ${ing ? `<button class="btn piccolo sost" type="button">⇄ Sostituisci</button>` : ''}
      ${ing && ['altro', 'dolcificante'].includes(ing.cat) ? `<label class="fuori"><input type="checkbox" ${fuori ? 'checked' : ''}> a pezzi, fuori dall'impasto (non conta nel bilanciamento)</label>` : ''}
      ${ing?.nota ? `<p class="nota-ing">ℹ ${esc(ing.nota)}</p>` : ''}
      ${ing?.indicativo ? `<p class="nota-ing">* valori indicativi: ${esc(FONTI[ing.fonte] || '')}</p>` : ''}
    </div>`;
  }).join('');
  disegnaCottura();
  disegnaCosto();
  disegnaProcedimento();
  $('#righe').innerHTML = html || '<p class="vuoto">Nessun ingrediente. Premi "Aggiungi ingrediente".</p>';

  document.querySelectorAll('#righe .riga').forEach((el) => {
    const i = Number(el.dataset.i);
    const r = R.righe[i];
    $('.ing', el).onchange = (e) => {
      const vecchio = db[r.ing], nuovo = db[e.target.value];
      if (vecchio && nuovo && vecchio.cat === nuovo.cat && Number(r.qta) > 0) {
        // Stessa famiglia (lievito, zucchero, grasso, liquido…): ricalcola i grammi come "Sostituisci"
        const ris = sostituzione(R, i, nuovo.id, db, R.stile);
        R.righe = ris.righe;
        avviso(ris.testo.join(' '));
      } else {
        r.ing = e.target.value;
        if (!puoMl(db[r.ing])) r.unita = 'g';
        delete r.fuori;
      }
      salva(); disegnaRighe();
      $(`.riga[data-i="${i}"] .qta`)?.focus();
    };
    $('.qta', el).oninput = (e) => { r.qta = e.target.value === '' ? '' : Number(e.target.value); salva(); };
    const u = $('.unita', el);
    if (u) u.onchange = (e) => { r.unita = e.target.value; salva(); };
    const f = $('.fuori input', el);
    if (f) f.onchange = (e) => { r.fuori = e.target.checked; salva(); };
    $('.x', el).onclick = () => { R.righe.splice(i, 1); salva(); disegnaRighe(); };
    const sb = $('.sost', el);
    if (sb) sb.onclick = () => apriSostituzione(i);
  });
  aggiornaAnalisi();
}

function aggiornaAnalisi() {
  aggiornaCosto();
  if (!modificaProcedimento) disegnaProcedimento();
  const a = analizza(R, db, regole);
  const baseNome = a.tipoBase === 'liquido' ? 'liquidi' : a.tipoBase === 'totale' ? 'totale' : 'farina';

  // percentuali per riga
  for (const p of a.righe) {
    const el = $(`[data-perc="${p.indice}"]`);
    if (el) el.innerHTML = `<span>${num(p.percTotale, 1)}% del totale</span><span>${p.percBase == null ? 'fuori impasto' : num(p.percBase, 1) + '% su ' + baseNome}</span>`;
  }
  document.querySelectorAll('[data-perc]').forEach((el) => { if (!a.righe.some((p) => String(p.indice) === el.dataset.perc)) el.innerHTML = ''; });

  const porz = Number(R.porzioni) || 0;
  $('#totali').innerHTML = `<div><strong>Totale impasto:</strong> ${num(a.totale)} g${porz ? ` · ${num(a.totale / porz)} g a porzione` : ''}</div>
    <div><strong>${a.tipoBase === 'liquido' ? 'Liquidi (base di calcolo)' : a.tipoBase === 'totale' ? 'Peso totale (base di calcolo)' : 'Farine (base di calcolo)'}:</strong> ${num(a.base)} g</div>`;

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
          ${v.correzione?.ing || v.correzione?.righe ? `<button class="btn piccolo applica" data-k="${k}">Applica la correzione</button>` : ''}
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
  if (c.righe) {
    R.righe = c.righe;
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

function schedaProcedimento() {
  const { passi } = leggiProcedimento(R, db);
  return passi.length ? `<h3>Procedimento</h3><ol class="passi">${passi.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : '';
}

function schedaCosto() {
  const c = costoRicetta(R, db);
  if (!c.totale) return '';
  return `<p><strong>Costo:</strong> ${euro(c.totale)} la ricetta${c.perPorzione != null ? ` · ${euro(c.perPorzione)} a porzione` : ''}${c.mancanti.length ? ` <span class="nota">(senza: ${esc(c.mancanti.join(', '))})</span>` : ''}</p>`;
}

function schedaCottura() {
  const k = consigliCottura(R, db);
  const c = R.cottura || {};
  const mia = !k.fornello && (c.temp || c.tempo)
    ? `<p class="cottura-mia">🔥 <strong>${c.temp ? c.temp + ' °C' : ''}${c.temp && c.tempo ? ' · ' : ''}${c.tempo ? c.tempo + ' minuti' : ''}</strong> · forno ${c.forno === 'ventilato' ? 'ventilato' : 'statico'}</p>` : '';
  return `<h3>Cottura</h3>${mia}
    <p>${mia ? '<span class="nota">Consigliato: </span>' : '🔥 '}${esc(testoCottura(k))}</p>
    ${k.prova ? `<p class="nota">Quando è pronto: ${esc(k.prova)}.</p>` : ''}
    ${k.note.length ? `<p class="nota">${esc(k.note[0])}</p>` : ''}`;
}

function mostraScheda() {
  const a = analizza(R, db, regole);
  const porz = Number(R.porzioni) || 0;
  const t = R.teglia;
  const teglia = t && areaTeglia(t) ? (t.forma === 'tonda' ? `teglia tonda Ø ${t.d} cm` : t.forma === 'quadrata' ? `teglia quadrata ${t.l} cm` : `teglia ${t.l} × ${t.p} cm`) : '';
  const righe = R.righe.filter((r) => db[r.ing] && Number(r.qta) > 0);
  apriDialogo(`
    <h2>${esc(R.nome || 'Ricetta')}</h2>
    <p class="nota">${esc(STILI[R.stile].nome)} · ${esc(TIPI[R.tipo].nome)}${porz ? ` · ${porz} porzioni` : ''}${teglia ? ` · ${teglia}` : ''}</p>
    <div class="banner ${a.statoGenerale}"><span class="ico">${STATI[a.statoGenerale].ico}</span><div><strong>${STATI[a.statoGenerale].txt}</strong></div></div>
    ${(() => { const m = mediaStelle(R); return m.numero ? `<p class="media-stelle"><span class="stelle">${stelle(m.media)}</span> ${num(m.media, 1)} su 5 · ${m.numero} ${m.numero === 1 ? 'prova' : 'prove'}</p>` : ''; })()}
    ${(() => {
      const voce = (r) => {
        const ing = db[r.ing];
        const uova = r.ing === 'uovo' && (r.unita || 'g') === 'g' ? ` <small>(circa ${num(r.qta / 50, 1)} uova)</small>` : '';
        return `<li><span>${esc(ing.nome)}${uova}</span><strong>${num(r.qta, 1)} ${r.unita || 'g'}</strong></li>`;
      };
      const base = righe.filter((r) => r.parte !== 'farcitura'), farc = righe.filter((r) => r.parte === 'farcitura');
      if (!farc.length) return `<h3>Ingredienti</h3><ul class="scheda">${base.map(voce).join('') || '<li>Nessun ingrediente</li>'}</ul>`;
      return `<h3>Per la base</h3><ul class="scheda">${base.map(voce).join('')}</ul><h3>Per la farcitura</h3><ul class="scheda">${farc.map(voce).join('')}</ul>`;
    })()}
    <p><strong>Peso totale:</strong> ${num(a.totale)} g${porz ? ` · circa ${num(a.totale / porz)} g a porzione` : ''}</p>
    ${schedaProcedimento()}
    ${schedaCosto()}
    ${schedaCottura()}
    <p><strong>Allergeni:</strong> ${esc(a.allergeni.join(', ') || 'nessuno tra i 14 principali')}</p>
    ${R.note ? `<h3>Note</h3><p class="note-stampa">${esc(R.note)}</p>` : ''}
    <div class="azioni"><button class="btn primario" data-chiudi>Chiudi</button></div>`);
}

function stampa() {
  const a = analizza(R, db, regole);
  const baseNome = a.tipoBase === 'liquido' ? 'liquidi' : a.tipoBase === 'totale' ? 'totale' : 'farina';
  $('#stampa').innerHTML = `
    <h1>${esc(R.nome || 'Ricetta')}</h1>
    <p>${esc(STILI[R.stile].nome)} · ${esc(TIPI[R.tipo].nome)}${R.porzioni ? ` · ${R.porzioni} porzioni` : ''}</p>
    <table><thead><tr><th>Ingrediente</th><th>Quantità</th><th>% totale</th><th>% su ${baseNome}</th></tr></thead><tbody>
    ${R.righe.map((r, i) => { const ing = db[r.ing]; const p = a.righe.find((x) => x.indice === i); return ing ? `<tr><td>${esc(ing.nome)}</td><td>${num(r.qta, 1)} ${r.unita || 'g'}</td><td>${num(p?.percTotale, 1)}%</td><td>${p?.percBase == null ? '–' : num(p.percBase, 1) + '%'}</td></tr>` : ''; }).join('')}
    </tbody></table>
    <p><strong>Totale:</strong> ${num(a.totale)} g</p>
    <h2>Bilanciamento: ${STATI[a.statoGenerale].txt}</h2>
    <ul>${[...a.semaforo, ...a.avvisiStile].map((v) => `<li>${STATI[v.stato].ico} <strong>${esc(v.nome || v.titolo)}</strong>: ${esc(v.testo)} ${v.correzione?.testo ? esc(v.correzione.testo) : ''}</li>`).join('')}</ul>
    ${schedaProcedimento()}
    ${schedaCosto()}
    ${schedaCottura()}
    <p><strong>Zuccheri:</strong> ${esc(a.etichettaZuccheri)}</p>
    <p><strong>Allergeni:</strong> ${esc(a.allergeni.join(', ') || 'nessuno tra i 14 principali')}</p>
    ${R.note ? `<h2>Note</h2><p class="note-stampa">${esc(R.note)}</p>` : ''}`;
  if (suIPhone()) stampaPdf();
  else window.print();
}

// Sull'iPhone: crea un PDF e apre "Condividi", dove c'è "Stampa" (e anche "Salva su File", Mail, WhatsApp…).
async function stampaPdf() {
  // Apriamo subito una finestra: il tocco su "Condividi o stampa" avviene lì, così l'iPhone lo accetta sempre.
  const d = apriDialogo(`<h2>🖨 Stampa la ricetta</h2>
    <p id="pdfStato">Preparo il PDF…</p>
    <div class="azioni" id="pdfAzioni"></div>
    <p class="nota" id="pdfErrore"></p>
    <div class="azioni"><button class="btn" data-chiudi>Chiudi</button></div>`);
  let file;
  try {
    await caricaJsPdf();
    const doc = creaPdf($('#stampa'));
    const nome = (R.nome || 'Ricetta').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim() || 'Ricetta';
    file = new File([doc.output('blob')], `${nome}.pdf`, { type: 'application/pdf' });
  } catch (e) {
    $('#pdfStato', d).textContent = 'Non riesco a creare il PDF. Controlla la connessione a internet e riprova.';
    $('#pdfErrore', d).textContent = `Dettaglio per l'assistenza: ${e?.message || e}`;
    return;
  }
  const url = URL.createObjectURL(file);
  const puoCondividere = !!navigator.canShare?.({ files: [file] });
  $('#pdfStato', d).innerHTML = puoCondividere
    ? 'Il PDF è pronto. Premi <strong>Condividi o stampa</strong> e nel menu scegli <strong>Stampa</strong> (oppure "Salva su File", Mail, WhatsApp…).'
    : 'Il PDF è pronto. Premi <strong>Apri il PDF</strong>, poi il tasto Condividi e scegli <strong>Stampa</strong>.';
  $('#pdfAzioni', d).innerHTML = `${puoCondividere ? '<button class="btn primario" id="pdfCondividi">📤 Condividi o stampa</button>' : ''}
    <a class="btn ${puoCondividere ? '' : 'primario'}" href="${url}" target="_blank" rel="noopener">📄 Apri il PDF</a>`;
  const b = $('#pdfCondividi', d);
  if (b) b.onclick = () => {
    // Nessuna attesa prima di share: l'iPhone vuole che parta subito dal tocco.
    navigator.share({ files: [file], title: file.name })
      .then(() => d.close())
      .catch((e) => {
        if (e?.name === 'AbortError') return;
        $('#pdfErrore', d).textContent = `Il menu Condividi non si è aperto (${e?.name || e}). Prova con "Apri il PDF".`;
      });
  };
}

// ---------- Archivio
function archivio() {
  app.innerHTML = `
    <h1>Le mie ricette</h1>
    <div class="riga-campi">
      <label class="campo">Cerca<input id="cerca" type="search" placeholder="Nome o note"></label>
      <label class="campo">Stile<select id="fStile"><option value="">Tutti</option>${Object.entries(STILI).map(([k, s]) => `<option value="${k}">${s.nome}</option>`).join('')}</select></label>
      <label class="campo">Tipo<select id="fTipo"><option value="">Tutti</option>${Object.entries(TIPI).map(([k, t]) => `<option value="${k}">${t.nome}</option>`).join('')}</select></label>
      <label class="campo">Ordina<select id="fOrdine"><option value="recenti">Più recenti</option><option value="stelle">Più stelle</option><option value="nome">Nome</option></select></label>
    </div>
    <div class="lista" id="lista"></div>
    <a class="btn primario" href="#/nuova">＋ Nuova ricetta</a>`;
  const filtra = () => {
    const q = $('#cerca').value.trim().toLowerCase();
    const st = $('#fStile').value, ti = $('#fTipo').value;
    const lista = S.ricette().filter((r) => (!st || r.stile === st) && (!ti || r.tipo === ti) &&
      (!q || (r.nome || '').toLowerCase().includes(q) || (r.note || '').toLowerCase().includes(q)));
    const ord = $('#fOrdine').value;
    if (ord === 'stelle') lista.sort((a, b) => (mediaStelle(b).media ?? -1) - (mediaStelle(a).media ?? -1) || mediaStelle(b).numero - mediaStelle(a).numero);
    if (ord === 'nome') lista.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'it'));
    $('#lista').innerHTML = lista.length ? lista.map(cardRicetta).join('') : '<p class="vuoto">Nessuna ricetta trovata.</p>';
  };
  ['cerca', 'fStile', 'fTipo', 'fOrdine'].forEach((id) => $('#' + id).addEventListener('input', filtra));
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

// ---------- Finestra di dialogo
function apriDialogo(html, prepara) {
  const d = $('#dialogo');
  d.innerHTML = `<div class="dlg">${html}</div>`;
  prepara?.(d);
  d.querySelectorAll('[data-chiudi]').forEach((b) => { b.onclick = () => d.close(); });
  d.onclick = (e) => { if (e.target === d) d.close(); };
  if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  return d;
}

// ---------- Sostituzioni
function apriSostituzione(i) {
  const r = R.righe[i];
  const ing = db[r.ing];
  const alt = alternative(r.ing, R.stile, db);
  apriDialogo(`
    <h2>Sostituisci ${esc(ing.nome.toLowerCase())}</h2>
    <p class="nota">Quantità attuale: ${num(r.qta, 1)} ${r.unita || 'g'}. L'app mantiene uguale ${ing.cat === 'dolcificante' ? 'la quantità di zuccheri' : ing.cat === 'grasso' ? 'la quantità di grasso' : ['liquido', 'uovo'].includes(ing.cat) ? 'la quantità di acqua' : 'il peso'} e ricalcola i liquidi.</p>
    <label class="campo">Con che cosa?
      <select id="altSel"><option value="">— scegli —</option>${alt.map((a) => `<option value="${a.id}">${esc(a.nome)}${a.indicativo ? ' *' : ''}</option>`).join('')}</select>
    </label>
    <div id="altAnteprima"></div>
    <div class="azioni"><button class="btn" data-chiudi>Annulla</button><button class="btn primario" id="altOk" disabled>Applica</button></div>`,
  (d) => {
    let sost = null;
    $('#altSel', d).onchange = (e) => {
      if (!e.target.value) { sost = null; $('#altAnteprima', d).innerHTML = ''; $('#altOk', d).disabled = true; return; }
      sost = sostituzione(R, i, e.target.value, db, R.stile);
      const dopo = analizza({ ...R, righe: sost.righe }, db, regole).statoGenerale;
      $('#altAnteprima', d).innerHTML = `<div class="riquadro">${sost.testo.map((t) => `<p>${esc(t)}</p>`).join('')}
        <p><strong>Semaforo dopo la sostituzione:</strong> <span class="stato-txt ${dopo}">${STATI[dopo].ico} ${STATI[dopo].txt}</span></p></div>`;
      $('#altOk', d).disabled = false;
    };
    $('#altOk', d).onclick = () => {
      if (!sost) return;
      R.righe = sost.righe;
      S.salvaRicetta(R);
      d.close();
      disegnaRighe();
      avviso('Sostituzione fatta');
    };
  });
}

// ---------- Ridimensionamento
const FORME = { tonda: 'Tonda', quadrata: 'Quadrata', rettangolare: 'Rettangolare' };
function campiTeglia(pref, t = {}) {
  return `<div class="riga-campi">
    <label class="campo">Forma<select id="${pref}forma">${Object.entries(FORME).map(([k, v]) => `<option value="${k}" ${k === (t.forma || 'tonda') ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="campo piccolo ${pref}d">Diametro (cm)<input id="${pref}d" type="number" inputmode="decimal" value="${esc(t.d ?? '')}"></label>
    <label class="campo piccolo ${pref}l">Lato (cm)<input id="${pref}l" type="number" inputmode="decimal" value="${esc(t.l ?? '')}"></label>
    <label class="campo piccolo ${pref}p">Altro lato (cm)<input id="${pref}p" type="number" inputmode="decimal" value="${esc(t.p ?? '')}"></label>
  </div>`;
}
function leggiTeglia(d, pref) {
  return { forma: $(`#${pref}forma`, d).value, d: Number($(`#${pref}d`, d).value) || null, l: Number($(`#${pref}l`, d).value) || null, p: Number($(`#${pref}p`, d).value) || null };
}

function apriRidimensiona() {
  const a = analizza(R, db, regole);
  const t = R.teglia || {};
  apriDialogo(`
    <h2>Ridimensiona la ricetta</h2>
    <p class="nota">Peso attuale: <strong>${num(a.totale)} g</strong>${R.porzioni ? ` · ${R.porzioni} porzioni` : ''}. Le proporzioni non cambiano.</p>
    <div class="scelte tre">
      <label class="scelta"><input type="radio" name="modo" value="peso" checked><span><strong>Per peso</strong></span></label>
      <label class="scelta"><input type="radio" name="modo" value="porzioni"><span><strong>Per porzioni</strong></span></label>
      <label class="scelta"><input type="radio" name="modo" value="teglia"><span><strong>Per teglia</strong></span></label>
    </div>
    <div data-modo="peso"><label class="campo">Nuovo peso totale (g)<input id="nPeso" type="number" inputmode="decimal" value="${Math.round(a.totale) || ''}"></label></div>
    <div data-modo="porzioni" hidden>
      <div class="riga-campi">
        <label class="campo">Porzioni attuali<input id="pAtt" type="number" inputmode="numeric" value="${esc(R.porzioni ?? '')}"></label>
        <label class="campo">Porzioni che vuoi<input id="pNuove" type="number" inputmode="numeric" value=""></label>
      </div>
    </div>
    <div data-modo="teglia" hidden>
      <h3>Teglia della ricetta</h3>${campiTeglia('tA', t)}
      <h3>Teglia che vuoi usare</h3>${campiTeglia('tB', { forma: t.forma })}
      <p class="nota">Calcolo sulla superficie della teglia, con la stessa altezza del dolce.</p>
    </div>
    <div id="scalaAnteprima" class="riquadro"></div>
    <div class="azioni">
      <button class="btn" data-chiudi>Annulla</button>
      <button class="btn" id="scalaCopia" disabled>Crea una copia</button>
      <button class="btn primario" id="scalaOk" disabled>Applica a questa ricetta</button>
    </div>`,
  (d) => {
    const modo = () => $('input[name=modo]:checked', d).value;
    const aggiornaForme = () => {
      for (const pref of ['tA', 'tB']) {
        const f = $(`#${pref}forma`, d).value;
        d.querySelector(`.${pref}d`).hidden = f !== 'tonda';
        d.querySelector(`.${pref}l`).hidden = f === 'tonda';
        d.querySelector(`.${pref}p`).hidden = f !== 'rettangolare';
      }
    };
    let fattore = null;
    const calcola = () => {
      d.querySelectorAll('[data-modo]').forEach((el) => { el.hidden = el.dataset.modo !== modo(); });
      aggiornaForme();
      fattore = null;
      if (modo() === 'peso') { const n = Number($('#nPeso', d).value); if (n > 0 && a.totale) fattore = n / a.totale; }
      if (modo() === 'porzioni') { const p0 = Number($('#pAtt', d).value), p1 = Number($('#pNuove', d).value); if (p0 > 0 && p1 > 0) fattore = p1 / p0; }
      if (modo() === 'teglia') { const s0 = areaTeglia(leggiTeglia(d, 'tA')), s1 = areaTeglia(leggiTeglia(d, 'tB')); if (s0 > 0 && s1 > 0) fattore = s1 / s0; }
      const ok = fattore && isFinite(fattore) && Math.abs(fattore - 1) > 0.001;
      $('#scalaOk', d).disabled = !ok;
      $('#scalaCopia', d).disabled = !ok;
      if (!ok) { $('#scalaAnteprima', d).innerHTML = '<p class="nota">Inserisci i dati per vedere il risultato.</p>'; return; }
      const nuova = scala(R, fattore);
      const uova = nuova.righe.filter((r) => r.ing === 'uovo').reduce((s, r) => s + (Number(r.qta) || 0), 0);
      $('#scalaAnteprima', d).innerHTML = `<p><strong>Moltiplico tutto per ${num(fattore, 2)}</strong>: nuovo totale circa ${num(a.totale * fattore)} g.</p>
        <ul class="anteprima">${nuova.righe.filter((r) => db[r.ing]).map((r) => `<li>${esc(db[r.ing].nome)}: <strong>${num(r.qta, 1)} ${r.unita || 'g'}</strong></li>`).join('')}</ul>
        ${uova ? `<p class="nota">Uova intere: ${num(uova)} g, cioè circa ${num(uova / 50, 1)} uova medie (circa 50 g l'una senza guscio).</p>` : ''}`;
    };
    d.addEventListener('input', calcola);
    d.addEventListener('change', calcola);
    calcola();
    const nuovaRicetta = () => {
      const n = scala(R, fattore);
      if (modo() === 'porzioni') n.porzioni = Number($('#pNuove', d).value);
      else if (R.porzioni) n.porzioni = Math.max(1, Math.round(R.porzioni * fattore));
      if (modo() === 'teglia') n.teglia = leggiTeglia(d, 'tB');
      return n;
    };
    $('#scalaOk', d).onclick = () => { Object.assign(R, nuovaRicetta()); S.salvaRicetta(R); d.close(); editor(R.id); avviso('Ricetta ridimensionata'); };
    $('#scalaCopia', d).onclick = () => {
      const n = { ...nuovaRicetta(), id: S.nuovoId(), nome: `${R.nome || 'Ricetta'} (×${num(fattore, 2)})`, creato: new Date().toISOString() };
      S.salvaRicetta(n); d.close(); vai('#/ricetta/' + n.id); avviso('Copia ridimensionata creata');
    };
  });
}

// ---------- Ingredienti
function ingredienti() {
  const base = new Set(INGREDIENTI_BASE.map((i) => i.id));
  const utente = S.ingredientiUtente();
  app.innerHTML = `
    <h1>Ingredienti</h1>
    <p>Valori per 100 g. Tocca un ingrediente per vedere la fonte e modificarlo.</p>
    <label class="campo">Cerca<input id="cercaIng" type="search" placeholder="Es. malto, farina, burro"></label>
    <a class="btn primario" href="#/ingrediente/nuovo">＋ Nuovo ingrediente</a>
    <div id="listaIng"></div>`;
  const disegna = () => {
    const q = $('#cercaIng').value.trim().toLowerCase();
    const gruppi = {};
    for (const i of Object.values(db)) if (!q || i.nome.toLowerCase().includes(q)) (gruppi[i.cat] ??= []).push(i);
    $('#listaIng').innerHTML = Object.entries(CATEGORIE).filter(([c]) => gruppi[c]).map(([c, nome]) => `
      <h2>${nome}</h2><div class="lista">${gruppi[c].sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((i) => `
        <a class="card" href="#/ingrediente/${encodeURIComponent(i.id)}"><span class="card-testo"><strong>${esc(i.nome)}${i.indicativo ? ' *' : ''}</strong>
        <small>acqua ${num(i.acqua, 1)} · zuccheri ${num(i.zuccheri, 1)} · grassi ${num(i.grassi, 1)}${!base.has(i.id) ? ' · <b>tuo</b>' : utente[i.id] ? ' · <b>modificato</b>' : ''}</small></span><span>›</span></a>`).join('')}</div>`).join('') || '<p class="vuoto">Nessun ingrediente trovato.</p>';
  };
  $('#cercaIng').oninput = disegna;
  disegna();
}

function schedaIngrediente(id) {
  const nuovo = id === 'nuovo';
  const originale = INGREDIENTI_BASE.find((i) => i.id === id);
  const ing = nuovo ? { id: 'u' + S.nuovoId(), nome: '', cat: 'altro', acqua: 0, zuccheri: 0, grassi: 0, proteine: 0, allergeni: [], densita: 1, prezzo: 0, fonte: '' } : db[id];
  if (!ing) { app.innerHTML = '<p>Ingrediente non trovato.</p><a class="btn" href="#/ingredienti">Torna agli ingredienti</a>'; return; }
  const modificato = !!S.ingredientiUtente()[id];
  const campoNum = (k, etichetta, step = 'any') => `<label class="campo piccolo">${etichetta}<input data-k="${k}" type="number" inputmode="decimal" step="${step}" min="0" value="${esc(ing[k] ?? '')}"></label>`;
  const casella = (k, etichetta) => `<label class="check"><input type="checkbox" data-k="${k}" ${ing[k] ? 'checked' : ''}> ${etichetta}</label>`;
  app.innerHTML = `
    <a href="#/ingredienti">‹ Ingredienti</a>
    <h1>${nuovo ? 'Nuovo ingrediente' : esc(ing.nome)}</h1>
    ${originale ? `<p class="nota">Fonte: ${esc(FONTI[originale.fonte] || originale.fonte || '–')}${originale.indicativo ? ' — valori indicativi' : ''}.${modificato ? ' <strong>Hai modificato questo ingrediente.</strong>' : ''}</p>` : ''}
    ${ing.nota ? `<p class="nota">ℹ ${esc(ing.nota)}</p>` : ''}
    <form id="formIng">
      <label class="campo">Nome<input data-k="nome" required value="${esc(ing.nome)}"></label>
      <label class="campo">Categoria<select data-k="cat">${Object.entries(CATEGORIE).map(([k, v]) => `<option value="${k}" ${k === ing.cat ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <h2>Composizione (g per 100 g)</h2>
      <div class="riga-campi">${campoNum('acqua', 'Acqua')}${campoNum('zuccheri', 'Zuccheri')}${campoNum('grassi', 'Grassi')}${campoNum('proteine', 'Proteine')}</div>
      <h2>Altre informazioni</h2>
      <div class="riga-campi">${campoNum('densita', 'Densità (g per ml)')}${campoNum('potere', 'Forza lievitante (1 = lievito per dolci)')}${campoNum('prezzo', 'Prezzo (€ al kg)')}</div>
      ${casella('integrale', 'Farina integrale o semintegrale')}
      ${casella('aggiunto', 'I suoi zuccheri contano come zuccheri aggiunti (dolcificante)')}
      ${casella('raffinato', 'Contiene zucchero raffinato')}
      ${casella('pezzi', 'Di solito va a pezzi, fuori dall\'impasto')}
      ${casella('indicativo', 'Valori indicativi')}
      <label class="campo">Nel macrobiotico<select data-k="macro">
        <option value="" ${!ing.macro ? 'selected' : ''}>Ammesso</option>
        <option value="evitato" ${ing.macro === 'evitato' ? 'selected' : ''}>Di solito evitato</option>
        <option value="no" ${ing.macro === 'no' ? 'selected' : ''}>Non previsto</option></select></label>
      <h2>Allergeni</h2>
      <div class="allergeni">${ALLERGENI.map((a) => `<label class="check"><input type="checkbox" name="all" value="${a}" ${(ing.allergeni || []).includes(a) ? 'checked' : ''}> ${a}</label>`).join('')}</div>
      <label class="campo">Fonte dei valori<input data-k="fonte" value="${esc(FONTI[ing.fonte] ? ing.fonte : ing.fonte || '')}" placeholder="Es. etichetta della confezione"></label>
      <label class="campo">Nota<textarea data-k="nota" rows="2">${esc(ing.nota || '')}</textarea></label>
      <div class="azioni">
        <button class="btn primario" type="submit">Salva</button>
        ${originale && modificato ? '<button class="btn" type="button" id="ripristina">Ripristina valori originali</button>' : ''}
        ${!originale && !nuovo ? '<button class="btn pericolo" type="button" id="eliminaIng">Elimina</button>' : ''}
      </div>
    </form>`;
  $('#formIng').onsubmit = (e) => {
    e.preventDefault();
    const out = { ...ing };
    e.target.querySelectorAll('[data-k]').forEach((el) => {
      const k = el.dataset.k;
      if (el.type === 'checkbox') out[k] = el.checked;
      else if (el.type === 'number') out[k] = el.value === '' ? (k === 'potere' ? undefined : 0) : Number(el.value);
      else out[k] = el.value.trim();
    });
    if (out.cat !== 'lievitante') delete out.potere;
    if (!out.macro) delete out.macro;
    if (!out.nota) delete out.nota;
    out.densita ||= 1;
    out.allergeni = [...e.target.querySelectorAll('input[name=all]:checked')].map((x) => x.value);
    if (out.acqua + out.zuccheri + out.grassi + out.proteine > 100.5) { avviso('Acqua + zuccheri + grassi + proteine superano 100 g'); return; }
    S.salvaPrezzo(out.id, out.prezzo || 0);
    delete out.prezzo;
    S.salvaIngredienteUtente(out);
    avviso('Ingrediente salvato');
    vai('#/ingredienti');
  };
  const rip = $('#ripristina');
  if (rip) rip.onclick = () => { S.eliminaIngredienteUtente(id); avviso('Valori originali ripristinati'); instrada(); };
  const el = $('#eliminaIng');
  if (el) el.onclick = () => {
    const usato = S.ricette().filter((r) => r.righe.some((x) => x.ing === id)).length;
    conferma(usato ? `È usato in ${usato} ricette, che lo perderanno. Eliminare comunque?` : 'Eliminare questo ingrediente?', () => {
      S.eliminaIngredienteUtente(id); avviso('Ingrediente eliminato'); vai('#/ingredienti');
    });
  };
}

// ---------- Regole e fonti (modificabili)
const PARAM_PER_BASE = { farina: ['zuccheri', 'grassi', 'acqua', 'uova', 'lievito', 'lievitoBirra', 'sale', 'integrali'], liquido: ['zuccheri', 'uova', 'addensanti'], totale: ['zuccheri', 'grassi', 'addensanti'] };
function fonti() {
  const utente = S.regoleUtente();
  app.innerHTML = `
    <h1>Regole e fonti</h1>
    <p>Le percentuali sono sul peso della farina (farine + amidi); per le creme sul peso dei liquidi. Ogni stile ha regole proprie: al macrobiotico non si applicano quelle classiche.</p>
    <p class="nota">Puoi cambiare ogni intervallo. Lascia vuoti minimo e massimo per non controllare quella voce.</p>
    ${Object.entries(STILI).map(([k, s]) => `
      <details class="riquadro" ${k === 'tradizionale' ? 'open' : ''}><summary><strong>${s.nome}</strong></summary>
        ${REGOLE_BASE[k]._fonte ? `<p class="nota">${esc(REGOLE_BASE[k]._fonte)}</p>` : ''}
        ${Object.entries(TIPI).map(([t, ti]) => {
          const r = regole[k][t] || {};
          return `<form class="regola" data-stile="${k}" data-tipo="${t}">
          <h3>${ti.nome}${utente[k]?.[t] ? ' <span class="tag">modificato</span>' : ''}</h3>
          <table class="regole"><thead><tr><th>Voce</th><th>Min %</th><th>Max %</th></tr></thead><tbody>
          ${PARAM_PER_BASE[ti.base].map((p) => `<tr><td>${esc(PARAMETRI[p].nome)}</td>
            <td><input data-p="${p}" data-m="0" type="number" inputmode="decimal" step="any" min="0" value="${Array.isArray(r[p]) ? r[p][0] : ''}" aria-label="${esc(PARAMETRI[p].nome)} minimo"></td>
            <td><input data-p="${p}" data-m="1" type="number" inputmode="decimal" step="any" min="0" value="${Array.isArray(r[p]) ? r[p][1] : ''}" aria-label="${esc(PARAMETRI[p].nome)} massimo"></td></tr>`).join('')}
          </tbody></table>
          ${REGOLE_BASE[k][t]?.fonte ? `<p class="fonte">Fonte: ${esc(REGOLE_BASE[k][t].fonte)}</p>` : ''}
          ${REGOLE_BASE[k][t]?.nota ? `<p class="fonte">${esc(REGOLE_BASE[k][t].nota)}</p>` : ''}
          <div class="azioni"><button class="btn piccolo primario" type="submit">Salva</button>
          ${utente[k]?.[t] ? '<button class="btn piccolo" type="button" data-ripristina>Ripristina originali</button>' : ''}</div>
        </form>`;
        }).join('')}
      </details>`).join('')}
    <h2>Valori degli ingredienti</h2>
    <ul class="fonti">${Object.entries(FONTI).map(([k, v]) => `<li><strong>${k}</strong>: ${esc(v)}</li>`).join('')}</ul>
    <p>Gli ingredienti segnati con * hanno valori indicativi. Puoi modificarli nella pagina <a href="#/ingredienti">Ingredienti</a>.</p>`;
  app.querySelectorAll('form.regola').forEach((f) => {
    const { stile, tipo } = f.dataset;
    f.onsubmit = (e) => {
      e.preventDefault();
      const valori = {};
      for (const p of PARAM_PER_BASE[TIPI[tipo].base]) {
        const [a, b] = [0, 1].map((m) => f.querySelector(`[data-p="${p}"][data-m="${m}"]`).value);
        if (a === '' && b === '') { valori[p] = null; continue; }
        const min = a === '' ? 0 : Number(a), max = b === '' ? Infinity : Number(b);
        if (min > max) { avviso(`${PARAMETRI[p].nome}: il minimo supera il massimo`); return; }
        valori[p] = [min, max === Infinity ? 9999 : max];
      }
      S.salvaRegola(stile, tipo, valori);
      regole = S.regole();
      avviso('Intervalli salvati');
      fonti();
    };
    const rip = f.querySelector('[data-ripristina]');
    if (rip) rip.onclick = () => { S.ripristinaRegola(stile, tipo); regole = S.regole(); avviso('Intervalli originali ripristinati'); fonti(); };
  });
}

// ---------- Avvio
instrada();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
