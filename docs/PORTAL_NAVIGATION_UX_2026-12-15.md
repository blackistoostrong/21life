# Navigazione coerente del portale web

Richiesta PM, 15 dicembre 2026: la barra superiore cambiava comandi passando tra i menu. Base Dev `40bd702b`, branch `improvement/admin-navigation-consistency`.

## Intervento

La causa era strutturale: dashboard, profilo, playgroup e shell admin definivano quattro header diversi. Il profilo mostrava solo ritorno e account; la dashboard aggiungeva amministrazione e uscita; gli altri menu ricostruivano ancora un'altra combinazione.

`PortalChrome`, montato nel layout condiviso, ora possiede una sola istanza della barra. I componenti pagina presentano il contenuto e le azioni locali. Il nodo della barra resta montato quando cambia la sezione, durante il caricamento del contenuto e quando questo presenta un errore.

- Logo/home, account e uscita mantengono ordine e posizione.
- Gli amministratori hanno sempre Playgroup, Utenti e mazzi, Report utenti, Monitoraggio e Log accessi, nello stesso ordine.
- La selezione corrente cambia evidenza senza rimuovere o spostare collegamenti. Archivio mazzi appartiene alla sezione profilo; il dettaglio playgroup appartiene a Playgroup.
- Su telefono tutte le sezioni admin sono visibili in due righe, con aree di interazione di almeno 44 px. Sul desktop occupano una riga.
- Il recap è tra le azioni del playgroup, accanto a registrazione/condivisione; non modifica più i comandi globali.
- Navigazione con link semantici, stato `aria-current`, focus visibile e collegamento “Vai al contenuto” per la tastiera. Eliminato l'annidamento pulsante/link del profilo.

La barra copre dashboard, profilo/archivio, pagine admin e dettaglio playgroup. Accesso, pagine pubbliche e tavolo di gioco a schermo intero mantengono il proprio contesto.

## Verifiche

- `npm run quality` PASS: 1.123 test passati, 7 skip preesistenti, 100 test script, lint/typecheck, coverage/ratchet, sicurezza, confini architetturali, checksum e dipendenze. Un warning lint preesistente in `ops/site-click-counters/worker.mjs`.
- 16 nuove regressioni su collegamenti invarianti, selezione, ruoli, percorsi pubblici e fullscreen, semantica dei controlli.
- Rendering locale dei componenti reali con CSS del progetto e account fittizi, catturato con `impeccable shot` a 320, 390, 768 e 1280 px e ispezionato visivamente. Verificati anche testi EN e variante utente ordinario.
- 36 verifiche nel browser dell'anteprima locale: sette percorsi e stati di caricamento/errore, su quattro larghezze. Stesso nodo header, stessi collegamenti, una selezione attiva, nessun overflow, target >=44 px e spostamento massimo dei link pari a zero.
- Aggiunte due regressioni Playwright per l'app autenticata e aggiornati i selettori esistenti alla semantica link. La suite autenticata non è stata eseguita in questa sessione: il collegamento al browser interattivo del client è bloccato; il rendering locale tramite Impeccable è invece riuscito.

Prove locali in `artifacts/portal-navigation-2026-12-15/`: `shots/final/`, `shots/en/`, `shots/member/` e `checks-<larghezza>.json`. Il contenuto delle anteprime è fittizio; queste prove validano la navigazione e il suo layout, non l'accesso a dati reali.

Nessuna modifica a Expo, database, dipendenze, versione o pipeline. Nessun deploy o build remota avviato per questa correzione.
