// Scheda ricetta in PDF: serve sull'iPhone, dove l'app aperta dalla schermata Home
// non può usare la stampa del browser. Il PDF si apre con "Condividi", che contiene "Stampa".
// Usa la libreria jsPDF (licenza MIT), salvata in js/vendor e caricata solo quando serve.

const SORGENTE = './js/vendor/jspdf.umd.min.js';
let caricamento = null;

export function caricaJsPdf() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  if (!caricamento) {
    caricamento = new Promise((ok, errore) => {
      const s = document.createElement('script');
      s.src = SORGENTE;
      s.onload = () => ok(window.jspdf);
      s.onerror = () => { caricamento = null; errore(new Error('jsPDF non disponibile')); };
      document.head.appendChild(s);
    });
  }
  return caricamento;
}

export const suIPhone = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// I caratteri standard del PDF non hanno emoji e simboli speciali: li togliamo o li traduciamo.
const SIMBOLI = { '●': '[verde]', '▲': '[giallo]', '■': '[rosso]', '→': '->', '≈': '~', '×': 'x', '⇄': '' };
const ammessi = '–—‘’“”•…€';
export function pulisci(t) {
  return [...String(t).replace(/\s+/g, ' ')]
    .map((c) => (c in SIMBOLI ? SIMBOLI[c] : c.charCodeAt(0) <= 255 || ammessi.includes(c) ? c : ''))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

// Trasforma il contenuto di #stampa (titoli, paragrafi, elenchi, tabella) in un PDF A4.
export function creaPdf(contenitore) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const M = 15, L = 210 - 2 * M, FONDO = 297 - 15;
  let y = M;
  const spazio = (h) => { if (y + h > FONDO) { doc.addPage(); y = M; } };
  const scrivi = (testo, { size = 11, bold = false, rientro = 0, prima = '', dopo = 1.5 } = {}) => {
    const t = pulisci(testo);
    if (!t) return;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    const h = size * 0.42;
    const righe = doc.splitTextToSize(t, L - rientro - (prima ? 6 : 0));
    righe.forEach((r, i) => {
      spazio(h);
      if (prima && i === 0) doc.text(prima, M + rientro, y);
      doc.text(r, M + rientro + (prima ? 6 : 0), y);
      y += h;
    });
    y += dopo;
  };
  const tabella = (el) => {
    const righe = [...el.querySelectorAll('tr')].map((tr) => [...tr.children].map((c) => pulisci(c.textContent)));
    const larg = [L * 0.46, L * 0.2, L * 0.17, L * 0.17];
    righe.forEach((celle, n) => {
      doc.setFont('helvetica', n === 0 ? 'bold' : 'normal');
      doc.setFontSize(10);
      const parti = celle.map((c, i) => doc.splitTextToSize(c, (larg[i] || 30) - 2));
      const h = Math.max(...parti.map((p) => p.length)) * 4.3 + 1.5;
      spazio(h);
      let x = M;
      parti.forEach((p, i) => { doc.text(p, x + 1, y + 3.4); x += larg[i] || 30; });
      doc.setDrawColor(170);
      doc.line(M, y + h, M + L, y + h);
      y += h;
    });
    y += 3;
  };
  y += 2;
  for (const el of contenitore.children) {
    const tag = el.tagName;
    if (tag === 'H1') scrivi(el.textContent, { size: 18, bold: true, dopo: 2 });
    else if (tag === 'H2' || tag === 'H3') { y += 2; scrivi(el.textContent, { size: 13, bold: true, dopo: 1.5 }); }
    else if (tag === 'P') scrivi(el.textContent);
    else if (tag === 'TABLE') tabella(el);
    else if (tag === 'UL' || tag === 'OL') {
      [...el.children].forEach((li, i) => scrivi(li.textContent, { rientro: 2, prima: tag === 'OL' ? `${i + 1}.` : '•', dopo: 1 }));
      y += 1.5;
    } else scrivi(el.textContent);
  }
  return doc;
}
