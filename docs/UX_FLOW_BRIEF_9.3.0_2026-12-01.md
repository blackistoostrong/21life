# 21Life — Brief UX approvato, 1 dicembre 2026

Stato: discovery e sequenza confermate dal PM; prototipo navigabile in `artifacts/dev26/uiux-audit/ux-prototype/index.html`. Il PM autorizza a lavorare direttamente su Dev; Il PM ha successivamente approvato l'implementazione completa sulla9.3.0: stato e verifiche in `UI_UX_IMPLEMENTATION_9.3.0_2026-12-01.md`. Identità approvata: graficaA, Sigillo rivisto, Marcellus400 solo21Life, Inter per interfaccia. Termine di prodotto: **Playgroup**.

## Specifiche confermate dal PM

- Uso soprattutto su telefono/tablet condiviso; priorità visiva dispositivi dal2022, legacy compatibile.
- Home dell’utente abituale: lista dei propri Playgroup/tavoli; ingresso e gioco rapido. Partita esistente: resume rapido.
- Primo accesso offre creare oppure unirsi. Guida più utile al creatore; chi è invitato spesso riceve assistenza dagli amici.
- Utenti registrati prima, ospiti come alternativa. Non equivale a rendere obbligatorio un account per ogni partecipante.
- Impostazioni iniziali: giocatori/mazzi, punti vita, disposizione. Stagioni/importazioni/statistiche spiegate dopo, quando pertinenti.
- Wizard attuale ritenuto abbastanza buono, ma da auditare insieme a in-game e post-game.

## Percorso confermato

1. **Primo accesso:** scelta “Crea un Playgroup” / “Unisciti a un Playgroup”. Breve frase su cosa conserva il Playgroup. Aiuto saltatile e riapribile; nessun carosello obbligatorio.
2. **Creazione:** dati essenziali del gruppo, poi guida contestuale a invitare utenti registrati e preparare giocatori/mazzi. Ospiti in seconda posizione ma trovabili. Inviti pendenti espliciti, con alternativa ospite disponibile: non richiedere l’accettazione dell’invito come condizione implicita per tutto il flusso.
3. **Ingresso tramite invito:** accesso al gruppo e orientamento breve, senza rifare la guida del creatore. Aiuto completo disponibile su richiesta.
4. **Dentro il Playgroup:** “Gioca live” con spiegazione “Usa il dispositivo come contavita e registra la partita”; “Registra risultato” con spiegazione “La partita è già finita”. Niente obbligo di provare il live prima del manuale.
5. **Utente abituale:** home → Playgroup → wizard. Se esiste una partita, “Riprendi partita” già sulla voce del Playgroup e dentro il gruppo. Mostrare quale partita si riprende; più gruppi attivi non devono essere confusi in un unico resume generico. Riprendere non resetta la configurazione.
6. **Wizard:** conservare numero giocatori → vita iniziale → disposizione → posti con giocatore/mazzo. Preset esistenti disponibili. Utenti prima degli ospiti, senza nascondere questi ultimi. Indicazione esplicita di cosa manca a un posto e del perché Avvia sia disabilitato; configurazione esistente preservata dove già supportato.
7. **In-game:** vita e identità dei posti predominanti; feedback immediato per ogni variazione; danno con fonte, destinazione e quantità riconoscibili. Annulla/Ripristina disponibili. Aiuti riapribili, coerenti con il dispositivo condiviso. Stati locale/sincronizzato/pending non confusi con il salvataggio definitivo nello storico.
8. **Uscita/finale:** distinguere lasciare la schermata conservando la partita, concludere e salvare il risultato, scartare. Non attribuire a “Pausa” l’arresto del cronometro senza prima verificare il dominio: nel codice attuale l’azione ispezionata torna alla schermata precedente.
9. **Post-game:** risultato, modalità di vittoria/pareggio e salvataggio comprensibili; riepilogo esistente. Scelta “Rivincita con gli stessi mazzi”, “Cambia mazzi”, “Torna al Playgroup”. Condivisione volontaria secondaria. Non mostrare conferma di sincronizzazione remota prima del relativo riscontro.

## Audit mirato del flusso esistente — integrazione al report precedente

Metodo: lettura dei componenti e dei percorsi9.3.0 al commit89746b66; riuso dei riscontri emulatori del precedente audit, **nessun nuovo collaudo runtime in questa tranche**. Le indicazioni sotto sono miglioramenti/prove da fare, non dichiarazioni di nuovi bug riprodotti.

### Da conservare

- `expo/components/live-game/live-game-configurator.tsx`: quattro passaggi, preview disposizione, ricerca mazzi, preferito proposto quando disponibile, esclusione dei giocatori già assegnati altrove. Non sostituire il wizard solo per cambiare aspetto.
- `expo/components/live-game/native-table-presets.tsx` e `expo/app/table/[id]/play.tsx:581`: preset già presenti; non contarli come nuova feature UX.
- `expo/components/live-game/table-arena.tsx:830`: guida “Tre gesti utili” già presente per pressione lunga, trascinamento e finale. Utile come base per aiuti contestuali.
- `expo/components/live-game/table-arena.tsx:652–667`: controlli Annulla/Ripristina con nomi e stati accessibili.
- `expo/components/live-game/damage-confirm-sheet.tsx`: conferma danno con parametri dedicati; mantenere l’alternativa esplicita alle gesture.
- `expo/app/table/[id]/play.tsx:460` e seguenti: scelta uscita conservando oppure scartando, con conferma dedicata. Non aggiungere una seconda logica di recupero.
- `expo/app/table/[id]/play.tsx:650–696`: recap e rivincita stessi mazzi/cambia mazzi già disponibili.

### Priorità di revisione

**P1 esistenti, da portare nel nuovo flusso:** contrasto dei pulsanti; stati accessibili delle scelte vita e vincitore; recupero dai filtri vuoti web e focus dell’importo danno. Riferimenti e limiti nel report `UI_UX_AUDIT_9.3.0_2026-11-30.md`.

**P2 primo accesso:** dashboard con azioni crea/unisciti e stato vuoto non costituisce da sola un percorso guidato completo. Definire i due ingressi e accompagnare il creatore fino a un tavolo pronto; distinguere “nessun membro/mazzo” da caricamento o invito pendente.

**P2 wizard:** progressione attuale mostra numeri e nome del solo passo attivo (`live-game-configurator.tsx:227`); valutare etichette brevi dei passi, senza aprire navigazione arbitraria che salti validazioni. Controllare che posto incompleto, mazzo mancante e sync/import in corso abbiano istruzioni e recupero vicino al controllo. Il pulsante reset richiama `onReset`; verificare mantenimento/cancellazione e necessità della conferma prima di classificarlo come perdita dati. Provare nomi lunghi, tastiera, ritorno indietro e rotazione.

**P2 in-game:** la guida usa il flag locale `live-onboarding-v1` (`table-arena.tsx:326,837`): sul dispositivo condiviso essere già stata chiusa non implica che tutti i giocatori la conoscano. Proporre un accesso Aiuto sempre riapribile; non presumere che manchi in tutta l’app senza ispezionare ogni menu. La frase “bandierina conclude e salva” anticipa un esito che passa da dialogo/operazione: preferire “Apri il riepilogo per concludere e salvare”. Verificare che l’overlay non copra il posto o la toolbar a tutte le disposizioni; il solo offset nel codice non prova un’assenza di sovrapposizioni.

**P2 post-game:** la rivincita esiste; migliorare i nomi “stessi mazzi”/“cambia mazzi” e la lettura del salvataggio. Verificare permanenza nello storico, pending locale, errori e retry, chiusura del recap, doppio tap e rientro nel Playgroup. Non promettere salvataggio server sulla sola presenza del recap.

## Criteri di accettazione per il prototipo e il successivo collaudo

- Creatore e invitato ricevono aiuti proporzionati; guida saltatile e riapribile, senza mostrare sempre il tutorial al veterano.
- Utente abituale arriva al wizard senza passare dalla guida; partita attiva raggiungibile con una CTA nominata nel Playgroup corretto.
- Invitare utenti è il percorso primario; inviti in attesa e ospiti restano gestibili senza vicoli ciechi.
- Chi registra una partita finita non viene obbligato a creare una partita live fittizia.
- Conteggio giocatori, vita, disposizione e assegnazioni restano coerenti dopo navigazione/rotazione; errori non cancellano inutilmente quanto inserito.
- Funzioni principali usabili con il dispositivo sul tavolo, in orientamenti/disposizioni previsti e con font ingrandito.
- Pressioni lunghe e trascinamento si possono scoprire; ogni azione importante ha feedback e alternativa esplicita dove già prevista.
- Uscire, scartare e salvare sono distinguibili. Un errore di rete non viene presentato come successo remoto.
- Dopo il finale è semplice fare rivincita o tornare al Playgroup senza duplicare la partita.

## Confini e prossimo passo

Questo documento descrive la sequenza approvata, non certifica l'app. Il prototipo rappresenta primo accesso, utenti abituali, ripresa e rete assente con dati sintetici e stato in memoria: ricaricando la pagina si riparte. Inviti, accettazione, sincronizzazione e condivisione sono simulati ed esplicitamente indicati. Un solo game attivo e un mazzo dimostrativo per giocatore sono limiti della demo, non nuovi requisiti del prodotto.

Verifiche della proposta: rendering HTML a 1440×1100 e 411×923 per otto stati, live anche a 820×1180 e 320×640; 43 controlli delle transizioni in Node VM con DOM minimo. Non sono prove di click nel browser, TalkBack, persistenza o E2E Android. Il precedente audit su emulatore rimane nel report separato e riguarda l'app esistente.

Niente nuovi requisiti di account, cambi delle regole di gioco/statistica o refactoring backend introdotti come effetto collaterale del redesign. Rinomina visibile completa a Playgroup da includere nel lavoro successivo; identificatori interni del codice non sono copy utente.
