// Procedimento proposto in automatico: passaggi scritti in base al tipo di dolce,
// allo stile e agli ingredienti scelti (con le quantità). È un punto di partenza:
// l'utente può modificarlo e salvare la propria versione.
import { consigliCottura } from './calcolo.js';
import { TIPI } from './regole.js';

const minuscolo = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const quanti = (r) => {
  const q = Number(r.qta) || 0;
  const n = q < 10 ? Math.round(q * 10) / 10 : Math.round(q);
  return `${String(n).replace('.', ',')} ${r.unita === 'ml' ? 'ml' : 'g'}`;
};
const nomeBreve = (ing) => minuscolo(ing.nome.replace(/\s*\(.*?\)/g, '').replace(' / aromi', '').replace(' / farina di mandorle', ''));
const PEZZO = { uovo: [50, 'uovo', 'uova'], tuorlo: [20, 'tuorlo', 'tuorli'], albume: [30, 'albume', 'albumi'] };
const voce = (v) => {
  const pz = PEZZO[v.ing.id];
  if (pz && (v.r.unita || 'g') === 'g') {
    const n = Math.max(1, Math.round((Number(v.r.qta) || 0) / pz[0]));
    return `${n} ${n === 1 ? pz[1] : pz[2]} (${quanti(v.r)})`;
  }
  return `${quanti(v.r)} di ${nomeBreve(v.ing)}`;
};
const elenco = (voci) => {
  const t = voci.map(voce);
  return t.length > 1 ? `${t.slice(0, -1).join(', ')} e ${t[t.length - 1]}` : t[0] || '';
};

export function generaProcedimento(ricetta, db) {
  const voci = (ricetta.righe || [])
    .map((r) => ({ r, ing: db[r.ing] }))
    .filter((v) => v.ing && (Number(v.r.qta) || 0) > 0)
    .map((v) => ({ ...v, fuori: v.r.fuori ?? !!v.ing.pezzi }));
  if (!voci.length) return [];
  const tipo = TIPI[ricetta.tipo] ? ricetta.tipo : 'torta';
  const c = (cat) => voci.filter((v) => v.ing.cat === cat && !v.fuori);
  const id = (x) => voci.find((v) => v.ing.id === x);
  const farine = c('farina');
  const lievitanti = c('lievitante').filter((v) => !v.ing.birra);
  const birra = c('lievitante').filter((v) => v.ing.birra);
  const sale = c('sale');
  const uova = c('uovo');
  const burro = c('grasso').filter((v) => v.ing.id === 'burro');
  const oli = c('grasso').filter((v) => v.ing.id !== 'burro');
  const dolciSecchi = c('dolcificante').filter((v) => v.ing.acqua < 15);
  const dolciUmidi = c('dolcificante').filter((v) => v.ing.acqua >= 15);
  const liquidi = c('liquido');
  const polveri = c('altro').filter((v) => ['cacao'].includes(v.ing.id) || /spezie|cannella/i.test(v.ing.nome));
  const aromi = c('altro').filter((v) => ['vaniglia', 'limone'].includes(v.ing.id));
  const altriDentro = c('altro').filter((v) => !polveri.includes(v) && !aromi.includes(v));
  const pezzi = voci.filter((v) => v.fuori);
  const addensanti = c('addensante');
  const passi = [];
  const p = (t) => passi.push(t);
  const secchi = [...farine, ...polveri, ...lievitanti, ...sale];

  // ---- Cottura (ultimo passo)
  const k = consigliCottura(ricetta, db);
  const mia = ricetta.cottura || {};
  const misura = ricetta.teglia?.forma === 'tonda' && ricetta.teglia.d ? `una teglia tonda da ${ricetta.teglia.d} cm`
    : ricetta.teglia?.l ? `una teglia da ${ricetta.teglia.l}${ricetta.teglia.p ? ' × ' + ricetta.teglia.p : ''} cm` : '';
  const teglia = misura || 'la teglia';
  const inTeglia = misura ? `in ${misura}` : 'nella teglia';
  const forno = () => {
    const temp = mia.temp ? `${mia.temp} °C` : `${k.temp[0]}-${k.temp[1]} °C`;
    const tempo = mia.tempo ? `${mia.tempo} minuti` : `${k.tempo[0]}-${k.tempo[1]} minuti`;
    return `Cuoci in forno ${mia.forno === 'ventilato' ? 'ventilato' : 'statico'} già caldo a ${temp} per ${tempo}. È pronto quando: ${k.prova}.`;
  };
  const aggiungiPezzi = (quando = 'Alla fine') => {
    if (pezzi.length) p(`${quando} incorpora ${elenco(pezzi)}, mescolando delicatamente.`);
  };
  const sciogliDolci = () => [...dolciSecchi, ...dolciUmidi];

  if (tipo === 'lievitati') {
    if (liquidi.length) p(`Scalda ${elenco(liquidi)} finché è tiepido (circa 35-40 °C, non di più) e sciogli ${elenco(birra) || 'il lievito'}.`);
    p(`In una ciotola capiente mescola ${elenco([...farine, ...dolciSecchi, ...polveri])}.${sale.length ? ` Aggiungi ${elenco(sale)} lontano dal lievito.` : ''}`);
    p(`Unisci il liquido con il lievito${oli.length || burro.length ? `, poi ${elenco([...oli, ...burro])}` : ''}${dolciUmidi.length ? ` e ${elenco(dolciUmidi)}` : ''}${uova.length ? `, ${elenco(uova)}` : ''}. Impasta circa 10 minuti a mano (5 con l'impastatrice) finché è liscio ed elastico.`);
    p('Copri e lascia lievitare in un luogo tiepido finché raddoppia (circa 1-3 ore).');
    if (pezzi.length) p(`Stendi l'impasto, distribuisci ${elenco(pezzi)}, poi arrotola o forma il dolce.`);
    else p('Dai la forma che preferisci (treccia, girelle, pagnotta) e mettila nella teglia con carta forno.');
    p('Lascia lievitare ancora circa 1 ora, coperto.');
    p(forno());
    return passi;
  }

  if (tipo === 'crepes') {
    p(`In una ciotola mescola ${elenco([...farine, ...sale, ...polveri, ...dolciSecchi])}.`);
    if (uova.length) p(`Sbatti ${elenco(uova)} e uniscile alla farina.`);
    p(`Versa a filo ${elenco([...liquidi, ...oli, ...burro, ...dolciUmidi, ...aromi]) || 'il liquido'}, mescolando con la frusta finché la pastella è liscia e senza grumi.`);
    p('Lascia riposare la pastella almeno 30 minuti (anche in frigorifero).');
    p(k.testo);
    p('Impila le crêpes su un piatto e farciscile a piacere.');
    return passi;
  }

  if (tipo === 'pancake') {
    const banana = altriDentro.filter((v) => v.ing.id === 'bananapurea');
    const secca = altriDentro.filter((v) => !banana.includes(v));
    if (banana.length) p(`Schiaccia ${elenco(banana)} con una forchetta.`);
    p(`${banana.length ? 'Unisci' : 'In una ciotola mescola'} ${elenco([...farine, ...lievitanti, ...sale, ...polveri, ...dolciSecchi]) || 'la farina'}${uova.length ? ` e ${elenco(uova)} sbattute` : ''}.`);
    p(`Aggiungi ${elenco([...liquidi, ...oli, ...burro, ...dolciUmidi, ...aromi]) || 'il liquido'} e mescola fino a una pastella quasi omogenea: pochi grumi vanno bene.`);
    if (secca.length) p(`Incorpora ${elenco(secca)}${secca.some((v) => ['noci', 'nocciole', 'mandorle', 'pistacchi', 'anacardi'].includes(v.ing.id)) ? ', tritate grossolanamente' : ''}.`);
    if (pezzi.length) p(`Tieni da parte ${elenco(pezzi)} per guarnire.`);
    p(k.testo);
    p('Servi caldi, a piacere con fettine di banana o frutta fresca e una spolverata di cannella.');
    return passi;
  }

  if (tipo === 'crema') {
    if (uova.length) {
      p(`Scalda ${elenco(liquidi)}${aromi.length ? ` con ${elenco(aromi)}` : ''} senza farlo bollire.`);
      p(`In una ciotola sbatti ${elenco(uova)} con ${elenco(sciogliDolci())}, poi aggiungi ${elenco([...farine, ...addensanti])} setacciati.`);
      p('Versa il latte caldo a filo mescolando, rimetti tutto sul fuoco medio e mescola finché bolle; cuoci ancora 1-2 minuti da quando addensa.');
    } else {
      p(`Sciogli ${elenco([...addensanti, ...farine]) || 'l\'addensante'} in ${elenco(liquidi)} ancora freddo${sciogliDolci().length ? `, insieme a ${elenco(sciogliDolci())}` : ''}${aromi.length ? ` e ${elenco(aromi)}` : ''}.`);
      p(k.testo || 'Porta a bollore mescolando sempre e cuoci 1-2 minuti finché addensa.');
    }
    p('Versa in una ciotola, copri con pellicola a contatto e lascia raffreddare prima di usarla.');
    return passi;
  }

  if (tipo === 'cucchiaio') {
    const gelatina = addensanti.filter((v) => v.ing.id === 'gelatina');
    const agar = addensanti.filter((v) => v.ing.id === 'agar');
    const amidi = [...addensanti.filter((v) => !['gelatina', 'agar'].includes(v.ing.id)), ...farine];
    const chia = id('chia');
    const crema = c('altro').filter((v) => ['anacardi', 'mascarpone', 'ricotta', 'tofu'].includes(v.ing.id));
    if (crema.some((v) => v.ing.id === 'anacardi')) p(`Metti a bagno ${elenco(crema.filter((v) => v.ing.id === 'anacardi'))} per almeno 2 ore (oppure 10 minuti in acqua bollente), poi scolali bene.`);
    if (gelatina.length) {
      p(`Ammolla ${elenco(gelatina)} in acqua fredda per 10 minuti.`);
      p(`Scalda ${elenco(liquidi)} con ${elenco(sciogliDolci())}${aromi.length ? ` e ${elenco(aromi)}` : ''} senza far bollire; togli dal fuoco e sciogli la gelatina strizzata.`);
    } else if (agar.length || amidi.length) {
      p(`Sciogli ${elenco([...agar, ...amidi])} in ${elenco(liquidi) || 'poco liquido'} freddo${sciogliDolci().length ? `, con ${elenco(sciogliDolci())}` : ''}${polveri.length ? ` e ${elenco(polveri)}` : ''}.`);
      p(agar.length ? 'Porta a bollore mescolando e fai bollire almeno 2 minuti (l\'agar si attiva solo così).' : 'Porta a bollore mescolando sempre e cuoci 1-2 minuti finché addensa.');
      if (crema.length) p(`Frulla con ${elenco(crema)} e gli altri ingredienti fino a ottenere una crema liscia.`);
    } else if (chia) {
      p(`Mescola ${elenco([chia])} con ${elenco(liquidi)}${sciogliDolci().length ? ` e ${elenco(sciogliDolci())}` : ''}${aromi.length ? `, ${elenco(aromi)}` : ''}. Dopo 10 minuti rimescola per non fare grumi.`);
    } else if (uova.length && crema.length) {
      p(`Monta ${elenco(uova)} con ${elenco(sciogliDolci())} finché sono chiari e spumosi, poi incorpora ${elenco(crema)} poco alla volta.`);
    } else {
      p(`Frulla ${elenco([...crema, ...liquidi, ...sciogliDolci(), ...c('grasso'), ...aromi, ...polveri, ...altriDentro.filter((v) => !crema.includes(v))])} fino a ottenere una crema liscia.`);
    }
    p(`Versa in bicchierini o stampini e metti in frigorifero almeno ${gelatina.length ? '4 ore' : chia ? '2 ore (meglio una notte)' : '2-3 ore'}.`);
    if (pezzi.length) p(`Al momento di servire completa con ${elenco(pezzi)}.`);
    return passi;
  }

  if (tipo === 'frolla' || tipo === 'biscotti') {
    if (burro.length) {
      p(`Lavora ${elenco([...farine])} con ${elenco(burro)} freddo a pezzetti, con la punta delle dita, finché è sabbioso.`);
      p(`Aggiungi ${elenco([...sciogliDolci(), ...uova, ...lievitanti, ...sale, ...polveri, ...aromi])}${liquidi.length ? ` e ${elenco(liquidi)}` : ''}; impasta velocemente solo finché è compatto.`);
    } else {
      p(`In una ciotola mescola ${elenco(secchi)}${altriDentro.length ? ` con ${elenco(altriDentro)}` : ''}.`);
      p(`A parte mescola ${elenco([...liquidi, ...oli, ...uova, ...sciogliDolci(), ...aromi])}${dolciSecchi.length ? ', finché lo zucchero si scioglie' : ''}.`);
      p('Versa i liquidi nei secchi e impasta solo finché il composto è omogeneo: meno lo lavori, più resta friabile.');
    }
    if (tipo === 'frolla') {
      p('Avvolgi nella pellicola e lascia riposare in frigorifero almeno 30 minuti.');
      p(`Stendi a 3-4 mm, fodera ${teglia} con carta forno, bucherella il fondo${pezzi.length ? ` e farcisci con ${elenco(pezzi)}` : ' e farcisci'}; con l'impasto avanzato fai le strisce.`);
    } else {
      aggiungiPezzi('Incorpora');
      p('Forma palline o dischi (oppure stendi a 3-4 mm e taglia con le formine) e mettili ben distanziati sulla teglia con carta forno.');
    }
    p(forno());
    if (tipo === 'biscotti') p('Lasciali raffreddare su una gratella: induriscono raffreddando.');
    return passi;
  }

  if (tipo === 'panspagna' && uova.length) {
    p(`Monta ${elenco(uova)} con ${elenco(sciogliDolci())} per 15-20 minuti, finché il composto è gonfio, chiaro e "scrive" (fa il nastro).`);
    p(`Setaccia ${elenco([...farine, ...polveri, ...sale])} e incorporali in 2-3 volte, mescolando delicatamente dal basso verso l'alto per non smontare.`);
    p(`Versa ${inTeglia} con il solo fondo foderato di carta forno.`);
    p(forno());
    p('Lascia raffreddare capovolto prima di tagliarlo.');
    return passi;
  }

  // Torte, ciambelle, plumcake, muffin
  if (uova.length && burro.length) {
    p(`Lavora ${elenco(burro)} morbido con ${elenco(dolciSecchi.length ? dolciSecchi : sciogliDolci())} finché è chiaro e cremoso.`);
    p(`Aggiungi ${elenco(uova)} una alla volta, aspettando che ognuno sia assorbito${aromi.length ? `, poi ${elenco(aromi)}` : ''}.`);
    p(`Setaccia ${elenco(secchi)} e aggiungili alternandoli con ${elenco([...liquidi, ...dolciUmidi]) || 'i liquidi'}.`);
  } else if (uova.length) {
    p(`Monta ${elenco(uova)} con ${elenco(sciogliDolci())} per 5-10 minuti, finché sono chiari e gonfi${aromi.length ? `; aggiungi ${elenco(aromi)}` : ''}.`);
    p(`Unisci a filo ${elenco([...oli, ...burro, ...liquidi])}.`);
    p(`Setaccia ${elenco(secchi)} e incorporali poco alla volta, mescolando dal basso verso l'alto.`);
  } else {
    p(`In una ciotola mescola i secchi: ${elenco(secchi)}${altriDentro.length ? `, con ${elenco(altriDentro)}` : ''}.`);
    p(`In un'altra ciotola mescola i liquidi: ${elenco([...liquidi, ...oli, ...burro, ...sciogliDolci(), ...aromi])}${dolciSecchi.length ? ', finché lo zucchero si scioglie' : ''}.`);
    p('Versa i liquidi nei secchi e mescola solo finché non ci sono grumi: se lavori troppo, il dolce viene duro.');
  }
  if (uova.length && altriDentro.length) p(`Aggiungi ${elenco(altriDentro)}.`);
  aggiungiPezzi();
  if (tipo === 'muffin') p('Riempi i pirottini per due terzi.');
  else p(`Versa ${inTeglia}, unta o foderata con carta forno, e livella.`);
  p(forno());
  p('Lascia intiepidire 10 minuti prima di sformare.');
  return passi;
}

// Procedimento da mostrare: quello scritto dall'utente se c'è, altrimenti quello proposto.
export function leggiProcedimento(ricetta, db) {
  if (Array.isArray(ricetta.procedimento) && ricetta.procedimento.length) return { passi: ricetta.procedimento, mio: true };
  return { passi: generaProcedimento(ricetta, db), mio: false };
}

