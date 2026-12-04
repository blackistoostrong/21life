# 21Life 9.3.0 — implementazione UI/UX approvata

1 dicembre 2026. Destinazione sviluppo: Dev. Implementazione nel worktree `21life-dev26`, branch `feat/dev26-approved-ui-ux`, dalla base Dev `89746b66fcd453247d6282b4eb00af16e40c7018`. Il checkout principale con modifiche del PM è stato preservato. Nessuna pubblicazione, migrazione o modifica alla produzione.

## Risultato

Grafica A con Sigillo approvato (cornice sottile e dado grande), wordmark Marcellus400 e interfaccia Inter. Palette verde-nero, azioni lime con testo scuro, contorni neutri, icone condivise per Playgroup, premi e trofei. Asset web/native, splash, favicon e adaptive icon derivano dalla stessa immagine approvata; provenienza e licenze in `public/brand/` e nelle directory dei font. Il generatore verifica il contenuto del dado nel cerchio sicuro Android; le derivazioni non ridisegnano il simbolo.

Home con lista dei Playgroup e ripresa specifica per account/gruppo. Primo accesso con scelta crea/unisciti e guida facoltativa, riapribile e contestuale. Il creatore arriva alla preparazione del tavolo; gli invitati possono procedere senza tutorial obbligatorio. Gestione degli utenti registrati prima degli ospiti, senza trasformare gli inviti pendenti in un blocco al gioco.

Wizard esistente conservato in quattro passaggi: giocatori, vita, disposizione, posti con giocatore e mazzo. Preset e configurazioni esistenti rimangono disponibili. Azioni separate “Gioca live” e “Registra risultato”. Toolbar live compatta con Strumenti/Aiuto; assegnazione danno esplicita alternativa al trascinamento, stessi comandi di dominio e Annulla/Ripeti. Nel web a due giocatori il cambio della fonte può invertire automaticamente il bersaglio.

Uscita con conservazione oppure scarto, finale da confermare, riepilogo e rivincita con stessi/cambio mazzi. Il riepilogo nativo dichiara il salvataggio sul dispositivo e distingue le operazioni ancora pendenti; la conferma remota rimane verificabile nello storico. Journal, sincronizzazione, persistenza e comandi di gioco mantengono le implementazioni esistenti. L'unico adattamento al servizio di lettura nativo propaga un AbortSignal facoltativo per limitare la ricerca del resume.

## Copertura dell'audit iniziale

| Finding | Implementazione |
|---|---|
| F1 contrasto primario | Testo e icone scuri su lime; corretto anche il contrasto del distruttivo web rilevato da Axe. |
| F2 selezioni | Stati pressed/checked e radio nei controlli censiti, nomi estesi dei colori. |
| F3 filtro senza uscita | Barra conservata sul vuoto filtrato, reset e due regressioni dedicate. |
| F4 focus danno | Focus visibile sul campo importo; prova web con editor aperto. |
| F5 sezioni mobili | Nomi sempre visibili, strip orizzontale quando serve. |
| F6 testo ingrandito | Contenuti e controlli fino a2; navigazione cresce in altezza; tabs del gruppo scorrono senza auto-riduzione. Badge notifiche compatto con conteggio nel nome accessibile. |
| F7 significato preferito | Riepilogo “Maggiore maestria”; stella mantiene `is_favorite`. |
| F8 cancellazione gesture | Pointer cancel ripulisce il trascinamento e non apre il danno. |
| F9 gerarchia e metadati | Home aperta, pannelli neutrali, stagione semplificata/date a capo, filtri avanzati profilo collassabili. |
| F10 scheda mazzo web | Una percentuale, risultato partite, dettagli/preferito e menu per azioni meno frequenti. |

“Playgroup” è la terminologia visibile aggiornata. Identificatori tecnici e route `arena` rimangono compatibili.

## Prove e limiti

- Qualità web: lint, TypeScript, confini di dominio/feature, test con coverage/security, script, manifest operativo e dipendenze. 1063 test passati,7 saltati;92 test script passati. Warning ESLint preesistente in `ops/site-click-counters/worker.mjs`.
- Qualità Expo: lint, TypeScript, confini, coverage, asset e dipendenze. 870 test passati,3 saltati. Il servizio di lettura include tre regressioni sulla cancellazione della catena di query.
- Build web di produzione locale:56 pagine generate. Export Android Hermes; budget verificati: web3.59MiB/18MiB, Android9.50MiB/12MiB. Non è stata prodotta una nuova APK di distribuzione.
- E2E web su account Dev effimeri: quattro casi primo accesso/aiuto/inviti desktop+mobile passati; due flussi completi wizard/danno/sync/finale/recap/rivincita passati, esattamente due match finalizzati. Axe senza finding serious/critical nelle superfici coperte. Il caso primo accesso usa una lettura della lista gruppi controllata come vuota, con autenticazione reale; non simula l'intera applicazione.
- Android reale su emulatore Pixel9/API37,1080×2424,density420 (~411×923dp), font100/200%; viewport tablet820×1180/density160 e limite legacy320×640/density160/font130%. Verificati inviti, danno3 con Annulla, finale patta e rivincita30/30. Cambi viewport/font possono ricreare l'attività: ogni prova rientra nella schermata richiesta.
- Client Android di sviluppo preesistente con JavaScript/font correnti da Metro: le catture non certificano la nuova icona installata né tempi di avvio/performance di una release. Gli asset launcher sono verificati dal generatore e dalle tavole di controllo.
- Revisione Impeccable indipendente: **ship** nel perimetro UI documentato, report `UI_UX_IMPLEMENTATION_REVIEW_9.3.0_2026-12-01.md`. Corrette sovrapposizione del selettore lingua web, navigazione/testo grande, menu Strumenti nativo e stagione al200%.
- Il detector web è stato eseguito una volta: i warning sui font non prevalgono sulla scelta esplicita Inter; Inter Variable è un alias documentato. Le classi legacy di gradiente del profilo sono neutralizzate dallo stile approvato globale, confermato nel rendering. Il detector HTML non valuta React Native.
- Nessuna certificazione TalkBack, iOS runtime o prestazioni su hardware fisico. Rimane utile un collaudo del PM su un futuro candidato di distribuzione.

## Evidenze locali

In `artifacts/dev26/uiux-implementation/`: `web-live-e2e-review-fixed.log`, `web-e2e-review-fix.log`, `build-web-certified.log`, `quality-web-certified.log`, `quality-native-final-certified.log`, `android-export-certified.log` e `finish-review.md`. Catture valide web: `web-{desktop,mobile}-{home,players,welcome,live,damage}.png`. Pacchetto nativo finale elencato nella review indipendente; le immagini intermedie di bootstrap non sono evidenza.

Dati temporanei Dev eliminati e assenza verificata con lettura indipendente. Il redattore dei log ha incontrato un file occupato dopo la cancellazione riuscita: la prova successiva verifica gruppo e quattro utenze assenti (`native-extended-cleanup-verified.json`); non è un errore di cancellazione dei dati. Anche le fixture E2E web risultano ripulite. Nessun servizio o processo altrui è stato arrestato.

## Ownership

`packages/features/playgroup-guide` contiene la copia condivisa; i componenti web/Expo gestiscono le preferenze contestuali. `packages/features/brand-icons` contiene il catalogo dei simboli. `expo/components/ui/text.tsx` seleziona i font locali per peso. I componenti dashboard-resume compongono le letture già esistenti. Design e regole persistiti in `DESIGN.md`, `PRODUCT.md`, `.impeccable/design.json`; mappa del codice aggiornata nella skill di progetto.
