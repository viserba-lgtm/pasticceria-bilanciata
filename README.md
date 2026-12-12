# Pasticceria Bilanciata

App web per bilanciare le ricette di pasticceria e da forno in tre stili: **tradizionale**, **salutare** e **macrobiotico**.
Funziona su telefono e computer, anche senza internet, e si può installare come un'app.

## Cosa fa (prima versione)
- Inserisci gli ingredienti in grammi (i liquidi anche in ml).
- Calcola le percentuali sul totale e sulla farina (per le creme: sui liquidi).
- Calcola il bilanciamento di zuccheri, grassi, liquidi (anche l'acqua contenuta negli ingredienti), uova, lievitanti, sale e farine integrali.
- Un **semaforo** dice cosa è equilibrato, spiega il perché e propone la correzione in grammi, che si applica con un tocco.
- Ogni stile ha regole proprie. Nel macrobiotico segnala burro, uova, latticini e zucchero raffinato e propone il sostituto.
- Distingue "senza zucchero raffinato" da "senza zuccheri".
- Mostra gli allergeni (i 14 del Reg. UE 1169/2011).
- Archivio delle ricette con note, ricerca, stampa, esportazione e importazione.
- Copia di sicurezza di tutti i dati in un file.

## Prossime versioni
- Modifica di ingredienti e intervalli dall'app.
- Sostituzioni guidate, ridimensionamento per peso, porzioni o teglia.
- Temperatura e tempo di cottura, food cost.

## Per chi sviluppa
App statica senza installazioni: HTML, CSS e JavaScript.
- Prova in locale: `python3 -m http.server`, poi apri `http://localhost:8000`.
- Prove dei calcoli: `npm test` (Node 18 o successivo).
- Fonti dei valori e degli intervalli: [FONTI.md](FONTI.md).
