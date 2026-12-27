# Checklist obbligatoria prima di compilare o distribuire

- [ ] Promozione9.3.2: migrazione20261210094433 verificata SOLO Dev, SHA2561618442036ec9cc4ce015bb744df12ccf84ebb1a73ef3f31b27d379450bb5afd. Prima di nuovi client in produzione servono autorizzazione PM e applicazione/verifica dello schema additivo. Registrazione push e preferenze sono codice Expo: una distribuzione Android richiede APK9.3.2/90302. Export Hermes e rendering browser non certificano la ricezione FCM/APNs su dispositivo fisico.

- [ ] Lost-finalization-ACK E2E: tenere interrotti anche i retry del vecchio documento fino al reload; verificare pending persistito, recupero e oracolo di un solo match per flusso. Non gareggiare con il retry automatico tra lettura journal e navigazione.

- [ ] Dokploy deploy: una risposta2xx può essere vuota; parsare JSON solo se presente, poi verificare ID/titolo/stato del nuovo deployment. Se il parsing fallisce dopo la POST, fare readback prima di ogni retry per evitare doppi deploy. Incidente website04Dec recuperato senza ripetere l'avvio.

- [ ] Eseguire il contratto `tests/scripts/mobile-version-sync.test.mjs`: il sincronizzatore deve accettare il colore corrente del badge README, seguire gli owner effettivi dopo i rework e validare tutti i campi prima di scrivere. Eseguire la sincronizzazione della versione corrente su fixture complete: nessuna differenza nei sorgenti. Il solo gate Obtainium non esegue questo preflight del runner APK.

- [ ] Promozioni main/Dev: verificare ancestry prima del ciclo CI, anche quando il contenuto dei fix precedenti è stato cherry-picked. Se il merge riporta implementazioni live monolitiche vecchie, confrontare con gli owner attuali e i relativi test; risolvere per hunk, preservare i registri di entrambi i rami, confrontare l'albero col candidato certificato e usare merge commit per mantenere l'ancestry.

- [ ] APK locale Expo57: il default Gradle MaxMetaspaceSize512m ha esaurito memoria in mergeExtDexRelease (02Dec2026). Verificare RAM libera e impostare esplicitamente heap/metaspace adeguati nel runner locale; riprendere senza clean per riutilizzare i task nativi riusciti. Non confondere daemon disappeared con un errore sorgente senza leggere il log del daemon.

- [ ] Prima dei guard merge salvare stato/draft/head/mergeable effettivi e ref branch indipendente; il solo base.sha del PR non prova il ref corrente. Se il guard fallisce, riportare il predicato e fare readback prima di ogni retry: nessuna PUT da stato presunto.


- [ ] Collaudi con E2E_BASE_URL: verificare preview login200HTML prima di creare utenze; una preview scaduta non è un ROSSO del prodotto. Il runner rifiuta host produzione e controlla raggiungibilità prima del preflight backend e provisioning. Per realtime verificare esplicitamente join/ACK del round creato localmente: il solo badge Synced non certifica una sottoscrizione attiva.

- [ ] Build locale Windows: prima di spostare .next, identificare e fermare esclusivamente il preview del checkout, poi verificare che il processo sia terminato. process.kill invia l'arresto ma non ne attende il completamento;26Nov renameEPERM ha fermato correttamente la compilazione prima del build. Non cancellare ricorsivamente cache o fermare processi non identificati.

- [ ] Collaudi Dev remoti: preflight Auth health e REST JSON con querylimit0 prima delle fixture;502 prima del test non è una regressione applicativa. Dopo cold boot verificare gateway Dev e allocazioni overlay; non riavviare VM/Docker condivisi per correggere un singolo container Dev. Incidente26Nov documentato in SUPABASE_OPERATIONS.

- [ ] Riallineamento branch mobile concorrenti: controllare conflitti e marker sia PROJECT_CHECKLIST sia MERGE_FAILURES; preservare entrambe le aggiunte. Ricertificare combinazione logout/journal/lifecycle sullo SHA finale, senza attribuire al merge i risultati dei singoli rami.

- [ ] JobExpo CI con test condivisi root: `npm ci` sia root sia Expo; il PASS locale con entrambi i node_modules non certifica un runner con il solo Expo. Verificare check remoti prima del merge e APK dal commit finale di Dev.

- [ ] Se cambiano backup/restore: le query sul sorgente devono essere server-side READ ONLY; SQL di ripristino soltanto emesso nel pacchetto ed eseguito sul clone. Eseguire la regressione backup-source-readonly e verificare che la prova reale rifiuti una mutazione. Incidente Dev documentato in docs/DEV26_BACKUP_INCIDENT.md.

Leggere il [registro dei merge falliti](MERGE_FAILURES.md) prima di iniziare.
Se Next interrompe il build con `SecurityFatalError`, conservare advisory/report e correggere la versione compatibile prima di riprovare. La compilazione precedente al gate non certifica il build; il suggerimento di ripetere il comando non sostituisce la patch.
Controllare tutti i punti applicabili PRIMA di lanciare ogni build, creare o
pubblicare un tag, oppure avviare un deploy. Registrare le prove e gli SHA nella
voce del task in `PROJECT_CHECKLIST.md`. Un punto non verificato blocca il passo
che ne dipende; non equivale a un risultato positivo.

## 1. Arresto sugli errori

- [ ] In PowerShell abilitare l'arresto su errori PowerShell e comandi nativi:

  ```powershell
  $ErrorActionPreference = 'Stop'
  $PSNativeCommandUseErrorActionPreference = $true
  ```

  Se il secondo parametro non è supportato, controllare `$LASTEXITCODE`
  immediatamente dopo OGNI comando nativo e lanciare `throw` se diverso da zero.
  `$ErrorActionPreference` da solo non garantisce questo controllo.
- [ ] Nell'orchestrazione degli strumenti, controllare `exit_code` e l'esito API
  prima di qualsiasi chiamata dipendente. Una sessione ancora in esecuzione non
  prova il successo. Non continuare perché l'ultimo comando del blocco è riuscito.
- [ ] Dopo un fallimento o risposta incerta, fermare tag/build/deploy dipendenti,
  rileggere lo stato remoto e aggiornare `MERGE_FAILURES.md` prima di riprovare.

## 2. Merge realmente concluso

- [ ] Destinazione richiesta confermata: `main` per web/APK/IPA produzione;
  `fdroid-prep` per la variante F-Droid; `Dev` solo per sviluppo.
- [ ] PR corretta, SHA sorgente atteso, check obbligatori verdi e conflitti risolti.
  Non usare admin bypass o cambiare protezioni per superare un errore.
- [ ] Comando merge riuscito E API/stato remoto della PR `MERGED`, con SHA del
  merge presente. In caso di errore API non presumere né successo né fallimento.
- [ ] `git fetch origin <destinazione>` riuscito; HEAD del worktree di build
  coincide con il commit remoto finale atteso.
- [ ] Albero e modifiche funzionali attese verificati. Un solo messaggio «merge
  riuscito», un branch locale o l'assenza di conflitti non bastano.

## 3. Sorgenti e versione

- [ ] Worktree di build pulito e separato dalle modifiche locali del PM.
- [ ] Versione di package web/mobile e lockfile coerente con la release.
- [ ] `expo/app.json`, versionCode Android, buildNumber iOS e versioni visualizzate
  coerenti. Correzione richiesta effettivamente presente nei sorgenti.
- [ ] Controlli richiesti passati sui sorgenti candidati. Dopo il merge confermare
  l'uguaglianza dell'albero; nuove modifiche richiedono nuova verifica pertinente.
- [ ] Tag annotato creato solo dopo le verifiche del merge e delle versioni.
  `git rev-parse '<tag>^{}'` coincide con il commit finale richiesto; dopo il push
  verificare anche il riferimento remoto. Non spostare tag di release esistenti.

## 4. Ambiente e avvio

- [ ] Ambiente produzione confermato per ogni piattaforma: API/Supabase,
  identificativo app, profilo EAS, firma Android e branch Dokploy.
- [ ] Migrazioni necessarie revisionate, autorizzate per la destinazione,
  applicate e verificate; backup richiesto verificato prima delle modifiche.
- [ ] APK, IPA e web usano tutti lo SHA finale richiesto. Se il PM dice «tutto su
  main», non avviare in anticipo uno dei build da Dev, anche a parità di albero.
- [ ] Solo ora lanciare ogni build/deploy; annotare piattaforma, ID, versione e
  SHA restituiti. Una richiesta rifiutata non è una build avviata.
- [ ] Confermare accettazione/avvio. Monitorare fino alla conclusione soltanto
  quando richiesto dal PM. Non dichiarare «pubblicato» o «completato» a questo punto.

- [ ] Back-merge main/Dev: controllare checklist concorrenti; zero marker di conflitto e zero file unmerged prima di build/deploy.
- [ ] Unit test importazione: fixture offline per API esterne; HTTP403 esterni non giustificano bypass dei controlli merge.
- [ ] Shared web Button style changes: run desktop/mobile life-feedback E2E with normal/system/app reduced motion before promotion.
- [ ] Delayed Web live-game RPC tests: delay response delivery outside Playwright route resolution, and verify server mutation ACK is held while terminal finalization waits.

## Prossima release — mandato PM 2026-11-16

- [ ] Il candidato finale deve includere ENTRAMBI: recupero offline live game PR246 (archiviazione riuscita prima di sostituire il journal, reset flag terminali/history, sync escluso durante bootstrap) e rinomina GitHub PR247/248 a blackistoostrong/21life. Verificare il contenuto sui rami effettivamente rilasciati, inclusa la variante F-Droid se richiesta; la sola presenza delle PR non basta.
- [ ] Eseguire regressioni recupero/persistenza/sync e controlli web/Expo sul candidato finale, senza ridurre le soglie o ignorare dipendenze segnalate. Pubblicare anche il candidato statico aggiornato (link, client compatibile, CSP) registrato in docs/GITHUB_USERNAME_RENAME_2026-11-16.md; backup/candidato in artifacts/github-rename.
- [ ] Nessuna nuova APK/IPA o distribuzione prima della prossima release autorizzata: il PM ha rinviato esplicitamente le pubblicazioni. Nessun obbligo di aggiornare F-Droid9.2.1 per il solo cambio username.

- [ ] Promozione9.3.0: migrazione20261119181403_grant_arena_catalog_realtime_select verificata SOLO Dev. Prima di applicarla in produzione servono autorizzazione PM esplicita e verifica della policy membership/RLS; non estendere grant a INSERT o anon. Provare ricezione membro e rifiuto nonmembro. Nessuna applicazione produzione attestata da questo checkpoint.
- [ ] Promozione9.3.0: migrazione20261119193048_enforce_arena_guest_deck_group_scope verificata SOLO Dev. Prima della produzione: autorizzazione PM esplicita, conteggio mismatch guest/deck nullo, vincolo composto validato e unico rapporto FK guest/deck per preservare embedding PostgREST; rigetto23503 su insert/update tra gruppi e CRUD/cascade positivi. Nessun dato incoerente cancellato o riparato automaticamente; migrazione fail-closed se ne esistono.
- [ ] Promozione9.3.0: migrazioni20261120074242 e20261120080129 per save_arena_match_v1 verificate SOLO Dev. Prima della produzione servono autorizzazione PM e test invoker/RLS, binding actor, rollback header/partecipanti/notifiche e replay esatto; conflitti logici HTTP409/PT409, nessun fallback client alle scritture multiple. Migrazioni applicate immutabili; i client vanno collegati e verificati prima di chiudere la tranche. Nessuna applicazione produzione attestata.

- [ ] Branch dipendente da PR squashed: confrontare ancestry/delta prima del riallineamento. Conflitti documentali si risolvono per hunk preservando le aggiunte; verificare identità runtime prima di riutilizzare prove del candidato precedente. Incidente28Nov PR283.

- [ ] Android prebuild richiede anche il plugin custom with-push-configuration: Firebase client obbligatorio nel progetto, pure in debug. CI isolato usa solo fixture sintetica validata e cloud auto-init spento; non usare secret Dev e non certificare push con questa fixture.
- [ ] Native CI post-build: the web build regenerates migration-manifest.json from exact checkout bytes. Preserve the complete pre-build clean-tree gate; after build reject all other tracked/staged changes and require the manifest to equal exact regeneration, without changing SQL/checksums. Local Metro with CI=true disables watch/reload: restart and bind the server to the new SHA before testing a product fix.

- [ ] Maestro optional links: test the original shell parameter in JavaScript, not an inline alias that may remain unevaluated. Verify empty/missing parameters skip openLink and populated parameters preserve it; wait for initial login readiness on a cold debug bundle. ADB device availability alone does not prove emulator boot/driver readiness.

- [ ] Maestro evidence: include hidden .maestro output inside the bounded artifact directory after recursive credential/JWT redaction. Authentication controls can move outside a small viewport after keyboard input: scroll to submit before tapping. A retained failed debug APK targets disposable CI and is never a release/Obtainium build.
- [ ] Android core reproduction uses the same API35/default/x86_64 image,320x640/density160, three-button navigation and animation settings as CI. Expo Go can filter warning overlays present in standalone debug APKs. Close the specific visible debug banner before covered controls, retain logs and assert actual wizard/tab transitions. Reuse the retained APK during diagnosis before requesting another build.

- [ ] Deploy web Docker: verificare il contesto effettivo, non solo il checkout completo. Se expo/hooks è escluso, escludere anche le fixture E2E che lo importano; non disabilitare TypeScript. Controllare versione Node reale del builder rispetto .node-version: Nixpacks24.10 non soddisfa24.21; usare il Dockerfile canonico e preservare gli arg pubblici configurati. Fallimento Dev01Dec recuperato via docker buildx history inspect/logs con ref breve anche dopo rimozione Dokploy.

- [ ] Riallineamento F-Droid: codice condiviso dalla release standard richiesta, adattamenti della variante isolati e revisionati; nessun file condiviso obsoleto né marker/file unmerged.

- [ ] Riallineamento F-Droid9.3.2: verificare hunk stubpush/contratti variante e unione scriptcheck prima di compilare; nessun import expo-notifications/Sentry nel grafo mobile, zero unmerged/marker e metadata storica preservata.


- [ ] Consolidamento website: il ramo statico puo avere registri/skill piu vecchi della app. Risolvere gli append per hunk e verificare che app/components/expo/hooks/lib/supabase/package-lock siano identici al main di rilascio prima delle modifiche di manutenzione; conservare source drop e ricevute gia pubblicate.


- [ ] Manutenzione comune F-Droid: distinguere guide obsolete9.3.1 da vincoli tecnici ancora validi. Mantenere storici e toolchain verificata; confrontare package/config/plugin/login/stubpush/Sentry con la variante precedente, senza reintrodurre integrazioni standard durante il merge dei soli fix comuni.

- [ ] Gate CodeQL: verificare anche il check di analisi risultati CodeQL, non soltanto il job analyze. GeneratoreCSP: tagSCRIPT e attributoSRC sono case-insensitive inHTML; verificare hash dello script inline mixed-case ed esclusione del corpo di script esterno tramite build effettivo su fixture isolata.
- [ ] Promozione admin/navigazione 16Dec: mantenere note rilascio9.3.2, attributiLF e migrazione20261210154758 di main; unire gli append del registro senza scegliere file interi. Runtime web deve coincidere con il Dev verificato e nessun SQL/Expo/versione deve differire da main prima del build/deploy.

- [ ] 9.4.0 — Ripetere la simulazione sulle ref aggiornate. Preservare i registri di entrambi i rami, confrontare le nove migrazioni con il registro Dev, controllare i fine riga di 20261227121000 e ricostruire il manifest. Verificare su produzione /cardvisor/cm e /cardvisor/ct prima di pubblicare i client. Raccomandare 9.4.0 solo dopo la disponibilità degli asset pubblici.
