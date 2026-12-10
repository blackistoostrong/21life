# Dev 9.3.2 — telemetria e notifiche

Richiesta PM10 dicembre2026. Candidato `feature/dev-932-telemetry-notifications`, destinazione `Dev`. La base include main69310dfe tramite fast-forward di originDev7c979572: mantiene gli hotfix web e le correzioni dell'audit9.3.1. Versioni web/Expo9.3.2, Android/iOS90302; dipendenze invariate. Nessun tag, APK/IPA di rilascio o intervento produzione.

## Registrazione e preferenze

Il blocco Registering derivava da attese native senza scadenza e dal job globale che tratteneva anche i tentativi successivi. La registrazione ora termina entro20secondi, pubblica uno stato riprovabile e libera il job. Richieste concorrenti dello stesso account condividono il tentativo; cambio account e logout lo annullano. Ogni passaggio nativo verifica la generazione prima del successivo I/O. Le risposte tardive non pubblicano successo né iniziano un POST; i POST già inviati conservano la revoca con il bearer catturato.

Il pannello distingue registrazione push da caricamento/salvataggio preferenze. Non inventa preferenze tutte attive quando il server fallisce. Letture e scritture hanno un budget10secondi, bearer catturato e annullamento al cambio account/unmount. I salvataggi sono serializzati: un errore ripristina il valore precedente e richiede una rilettura prima di altre modifiche, perché una risposta persa potrebbe seguire un commit riuscito. I messaggi di timeout/errore e i controlli di recupero sono IT/EN. Lo stato push non usa più lo stile flessibile delle etichette delle righe.

## Telemetria

Un collector privato per apertura account/gruppo sostituisce l'uso del contatore globale nella persistenza delle sessioni live. Journal e recuperi archiviati contribuiscono a profondità e numero di operazioni pendenti: creazione, mutazioni e intenti terminali. Successi e conflitti sono registrati dal servizio; il controller conta una sola volta ogni flush fallito, anche quando coinvolge replay o fallback di batch.

I campi aggiunti sono `client_version`, `client_os`, `pending_operations`, `queue_age_ms` e `max_queue_age_ms`. La piattaforma client web/Expo rimane compatibile. Le età derivano dai timestamp persistiti, quindi sopravvivono al ripristino del journal. Timestamp mancanti dei client legacy, cancellazioni senza timestamp e orologi futuri producono età sconosciuta (`NULL`); una coda vuota ha età0. Il massimo viene misurato anche prima di rimuovere le operazioni confermate. Gli interi sono limitati al tipo PostgreSQL.

Viene salvata una sola riga per utente/sessione, normalmente al massimo una volta al minuto, con single-flight e budget10secondi; un errore non conferma il checkpoint. Restano gli invii forzati su errore/background. Non viene introdotto un flusso di eventi grezzi. Gli errori nuovi sono solo categorie allow-list, senza messaggi liberi, nomi, contenuti di partita o token. Gli identificativi di utente/sessione/partita già previsti rimangono: si tratta di diagnostica autenticata, non di dati anonimi.

La retention14giorni resta invariata. `get_admin_operations_metrics()` conserva chiavi e aggregati precedenti, aggiungendo `liveGameSync14d.byClient` per versione, piattaforma e OS. Gli aggregati della coda indicano l'ultima osservazione e relativo timestamp, non una misura in tempo reale dei dispositivi disconnessi. Le versioni legacy sono raggruppate come `unknown`. L'RPC resta SECURITY INVOKER, eseguibile solo da service_role dietro la route amministrativa esistente.

## Database Dev

Backup database custom+Storage creato e verificato prima della migrazione. `20261210094433_live_game_telemetry_version_queue_health.sql` applicata tramite runner SSH con registro atomico. SHA256 dei byte locali, del manifest e del registro Dev:

`1618442036ec9cc4ce015bb744df12ccf84ebb1a73ef3f31b27d379450bb5afd`

Fine rigaLF fissato in `.gitattributes`; la migrazione applicata è immutabile. Il contratto riproducibile `scripts/qa/v932-telemetry-contract.sql` usa fixture sintetiche in transazione e ROLLBACK. PASS: payload legacy/default, vincoli versione/OS/età/conteggi, SELECT/INSERT/UPDATE tra utenti negati, riassegnazione proprietario negata, lettura anonima vuota, RPC amministrativa non eseguibile dai client, aggregati Android/web e cleanup. Verifica finale registro in transazione READ ONLY. Nessuna modifica produzione.

## Verifiche

- Quality web:1088 test passati,7 skip preesistenti;100 contratti script, lint/typecheck, coverage ratchet, security, dipendenze e manifest PASS.
- Quality Expo:897 test passati,3 skip preesistenti; lint/typecheck, coverage ratchet, loghi e dipendenze PASS. Il reporter locale segnala parser coverage su tre file storici di copy; le soglie restano invariate.
- Dodici test telemetria includono isolamento, attribuzione web/Android/iOS, dati persistiti, età sconosciute/overflow, massimo dopo ACK, privacy, throttling, retry, single-flight, scadenza owner e timeout. Regressioni push riprodotte rosse prima del fix;21 test registrazione PASS.
- Browser:68 test desktop/mobile PASS su preferenze, pannello IT/EN, sessioni, connettività, journal e rivincite. Il pannello usa componenti reali React Native Web e font Inter, con confini OS/Auth/trasporto sostituiti; non è una certificazione del renderer Android o di FCM/APNs.
- Build web e bundle Hermes Android/iOS verificati; budget web3.64MiB/18 e Android9.53MiB/12. Metro include esplicitamente il nuovo modulo condiviso.
- Expo Doctor21/21 PASS con fallback DNS pubblico limitato al processo per exp.host, dopo EAI_AGAIN del resolver locale; hostname HTTPS e controlli invariati.

Le prove locali sono sotto `artifacts/dev-932`, ignorate da Git. Nessun test di ricezione push su dispositivo fisico attestato. L'integrazione Dev richiede i check PR obbligatori `web` e `expo`, incluso il nucleo Android isolato a tre telefoni e un tablet; nessun bypass. Pubblicazione9.3.2 e applicazione dello schema in produzione restano operazioni successive autorizzate dal PM.
