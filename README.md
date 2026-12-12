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

## Seconda versione
- Pagina **Ingredienti**: modifichi valori, allergeni, prezzo e fonte, oppure aggiungi ingredienti tuoi. Per quelli di base c'è "Ripristina valori originali".
- Pagina **Regole e fonti**: cambi minimo e massimo di ogni voce, per stile e per tipo di dolce.
- **Sostituisci** su ogni ingrediente. Mantiene uguali zuccheri (dolcificanti), grasso (grassi) o acqua (liquidi e uova) e ricalcola i liquidi. Mostra il semaforo che avrai dopo la sostituzione.
- **Ridimensiona** per peso totale, porzioni o teglia (tonda, quadrata, rettangolare). Puoi applicare il risultato alla ricetta o crearne una copia.

## Stile Vegetale e lievitati (dicembre 2026)
- Quarto stile **Vegetale**: senza uova, latte, burro e miele; intervalli ricavati da *Cucina botanica* di Carlotta Perego.
- Nuovo tipo **Lievitati dolci** con lievito di birra secco o fresco.
- Nuovi ingredienti: avena, cocco, olio di cocco, semi di lino e chia, pistacchi, anacardi, sciroppo d'agave, pasta di datteri, purea di zucca, succo di limone, confettura, lievito di birra.

## Prossime versioni
- Fatto: temperatura e tempi di cottura; food cost per ricetta e per porzione (prezzi in euro al kg, salvati per tutte le ricette).
- Verifica di tutti i valori degli ingredienti con CREA e USDA.

## Per chi sviluppa
App statica senza installazioni: HTML, CSS e JavaScript.
- Prova in locale: `python3 -m http.server`, poi apri `http://localhost:8000`.
- Prove dei calcoli: `npm test` (Node 18 o successivo).
- Fonti dei valori e degli intervalli: [FONTI.md](FONTI.md).
