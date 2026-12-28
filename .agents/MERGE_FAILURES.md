# Registro dei merge falliti

## 2026-12-10 — PR303, fault injection del reload live

- E2E Dev locale del candidato676e fallito nell'attesa recap dopo reload; fixture ripulite. PR303 OPEN/head676e, nessun merge o deploy. La correzione iniziale accettava pending oppure recap ma lasciava terminare un retry tra lettura e reload.
- Recupero: mantenere la perdita di tutti gli ACK terminali nel vecchio documento e sbloccarli solo dopo la navigazione principale. Conservare verifica di pending, recupero e oracolo di un match per flusso. Nessun bug applicativo o bisogno di nuova APK dedotto dal test.
- Prevenzione: fault injection stabile attraverso il confine di navigazione; provare il vero flusso quattro giocatori/due client su Dev e i controlli CI prima del merge.

## 2026-12-09 — PR #300, regression E2E Web sync concorrente

- Run `48296588717`, PR head `811637cd5d21b3ad71894debcd0c33547af19ee1`; CI completa. Web `Run state-changing Live Game E2E` fallito dopo 8m46s in `tests/e2e/live-game-complete-flow.spec.ts:215`; CodeQL, Expo e `android-core / core` passati. Nessun merge, build finale o deploy avviato.
- Causa osservata: Playwright segnala `route.continue: Route is already handled!` nel test che ritarda la risposta RPC della mutazione durante il click di finalizzazione; retry 1 e 2 identici. Non è un errore applicativo attestato dal run.
- Recupero: sostituire l’intercettazione/continuazione della route con un wrapper `fetch` limitato al test, lasciando concludere la mutazione server e trattenendo solo l’ACK client finché la finalizzazione non è in attesa; lint e typecheck locali passano. La CI va rilanciata prima del merge.
- Prevenzione: testare concorrenza ritardando la consegna della risposta client senza completare una route Playwright già risolta; verificare che la scrittura remota avvenga prima dello sblocco dell’ACK.

## 2026-12-04 — risposta vuota avvio website

Nessun merge fallito. Pubblicazione autorizzata del solo website: upload, SHA e manifest remoto verificati, sorgente precedente conservata. application.deploy ha risposto con successo HTTP senza corpo; il parser JSON incondizionato ha interrotto il runner. Nessuna seconda POST: readback application.one conferma deploy1BYqGEoQ4LU7QSvu6_aLj DONE per candidato25e3ef5d. Smoke pubblico byte-identico PASS. Prevenzione: leggere il corpo come testo e parsare solo se presente; l'accettazione richiede comunque la nuova ricevuta di deployment. In caso di risposta incerta leggere stato remoto prima di riprovare.

## 2026-12-04 — pubblicazione Android9.3 fermata prima della compilazione
- Il tag annotato v9.3.0 punta al main982e43a1 certificato. Run47289863214 ha passato la qualità completa ma è fallito in update-mobile-version.mjs: regex README vincolata al vecchio colore7c3aed invece del badge lime approvato. Nessuna release GitHub/APK pubblica e quindi nessun aggiornamento disponibile in Obtainium. Nessun errore di merge e nessun tag spostato.
- La regressione completa ha riprodotto anche il successivo riferimento obsoleto a expo/lib/scryfall-search.ts: lo User-Agent è ora in packages/data/scryfall-transport.ts. Recupero: versione del badge indipendente dal colore, owner corretto e validazione di tutti i campi prima di qualsiasi scrittura. Contratti verificano no-op sulla versione corrente, aggiornamento coerente e assenza di scritture parziali su errore.
- Prevenzione: contratto incluso in test:scripts e checklist prima di nuove build. Documentazione di distribuzione pubblica limitata ad Android/web per richiesta PM. Nuova pubblicazione subordinata alla scelta PM della versione; conservare il tag remoto esistente finché non interviene autorizzazione esplicita contraria.

## 2026-12-03 — riallineamento main nel candidato9.3
- Il merge locale origin/main361196ee in b7c93541 ha prodotto24conflitti: versioni9.2.1/9.3, owner live rifattorizzati, manifest/lock, documentazione e golden wizard. Nessun merge remoto/tag/build/deploy dipendente eseguito. Il warning attributi origin/main deriva dai marker temporanei dentro .gitattributes.
- Readback PR289 OPEN/draftfalse/headb7c93541/MERGEABLE; ref Dev89746b66 e main361196ee invariati. Main ha5commit di storia non antenati del candidato, con fix già evoluti nei nuovi owner Dev: confrontare contenuto e prove, non reintrodurre le implementazioni monolitiche9.2.
- Recupero locale: risolti i singoli hunk preservando versione9.3, lock verificati, owner cancellabili e test aggiuntivi; conservati196righe del registro storico main. Il confronto dopo risoluzione mostra differenze SOLO nei due registri, nessuna nei sorgenti rispetto a b7c93541. Resume partecipante/creator è nei servizi cancellabili e test estesi, redirect/catalogo negli owner, mutazioni nei moduli domain/runtime; i file SQL storico mazzi eliminati e runtime9.2.1 sono già identici a main. Manifest/gate da ricontrollare prima del commit e CI sullo SHA risultante.
- Prevenzione: confrontare ancestry main/Dev prima del ciclo CI di promozione. Preservare questa ancestry con merge commit feature→Dev e Dev→main; nessun admin bypass o reset della storia.

## 2026-11-27 — guard metadati PR281
- Il controllo preparatorio ha rifiutato lo stato PR con `PR state mismatch`; nessuna PUT merge eseguita e nessun build/deploy dipendente avviato. Il messaggio iniziale non riportava il singolo predicato fallito, quindi la causa specifica non è accertata.
- Readback REST no-cache successivo: OPEN, draft=false, head3df7610a, mergeable=true/clean; base.sha ancora7d0f3621 mentre ref origin/Dev258adbd8 riflette PR280 già integrata. Non usare base.sha come prova del ref attuale. Nessun conflitto sorgente osservato.
- Recupero: salvare metadati e ref separati, ripetere i gate sullo stesso head solo dopo il readback e verificare merge/ref/albero. Stato finale nel PROJECT_CHECKLIST; nessun merge attestato da questa voce.
- Prevenzione: salvare i valori effettivi prima dei guard e indicare il predicato fallito; confrontare il ref Dev indipendente dai metadati del PR, che possono risultare transitori.


## 2026-11-25 — integrazione logout nel lifecycle live PR269
- Merge locale origin/Dev a9251a21 in68dcf6ad interrotto con conflitti esclusivamente nei registri MERGE_FAILURES e PROJECT_CHECKLIST. PR269 OPEN/head9590c93f verificato; PR267 già MERGED con albero identico al candidato verificato. Nessun build dipendente avviato.
- Recupero: conservate entrambe le aggiunte in ciascun registro; nessun conflitto applicativo. Verificare indice senza file unmerged e marker, poi nuova quality web/Expo, prove React e bundle sullo SHA combinato prima dell'integrazione Dev.
- Prevenzione: dopo merge con registri concorrenti controllare entrambi i file, non solo PROJECT_CHECKLIST; preservare evidenze delle due tranche e ricertificare il codice combinato.

## 2026-11-25 — PR262 secondo tentativo REST
- PUT merge con SHA atteso f84b3297 restituisce HTTP502; orchestrazione interrotta immediatamente. Readback REST senza cache: OPEN, merged=false; ref remoto Dev ancora d24a578f. Tutti i check f84b3297 verdi prima della richiesta. Nessun merge attestato, nessun build/deploy dipendente.
- GraphQL PR267 mostrava il vecchio head62f903fc, mentre REST no-cache e ref remoto concordano su301cc8ff: usare REST e ref per distinguere cache da push perso. Nessun force-push/reopen o bypass. Sospesi ulteriori tentativi identici di merge finché manca evidenza nuova sul servizio.
- Prevenzione: dopo 5xx verificare separatamente merged e ref; merge_commit_sha da solo può indicare il merge di prova, non un merge avvenuto.

Prima di ogni nuova build leggere questo registro e la
[checklist pre-build](RELEASE_PREBUILD_CHECKLIST.md). A ogni merge fallito o con
esito incerto aggiungere una voce prima di proseguire. Distinguere fatti verificati,
cause ancora sconosciute e conseguenze. Non registrare token o altri segreti.
L'avanzamento dei task resta in `PROJECT_CHECKLIST.md`.

## 2026-10-05, 16:22 Europe/Rome — promozione 9.0.5, PR #155

- **Operazione:** `gh pr merge 155 --merge`, destinazione `main`, sorgente Dev
  `caacfd96700351699a0f2c669eb3872312e00803`.
- **Errore verificato:** GitHub GraphQL ha risposto «Something went wrong while
  executing your query». ID diagnostico `7CA6:206F5B:2D80574:2D33796:6AC3B2A1`.
  La causa interna di GitHub non è accertata. Non era un conflitto confermato:
  la PR era ancora OPEN/CLEAN e il merge non era avvenuto.
- **Errore nel nostro flusso:** la sequenza PowerShell non interrompeva i comandi
  successivi al codice di uscita nonzero di `gh`. Anche il confronto degli alberi
  fallito non fermava la sequenza. Sono stati eseguiti checkout, tag e deploy
  senza verificare il successo dei prerequisiti.
- **Conseguenze:** `v9.0.5` puntava temporaneamente al vecchio main `1c319233`,
  versione 9.0.4. Il [run 37324188214](https://github.com/marco201091-glitch/PhyrexianArena/actions/runs/37324188214)
  è fallito in «Resolve and validate release version» con «Tag/input version
  9.0.5 does not match expo/app.json version 9.0.4». Nessuna release 9.0.5 era
  pubblicata da quel run. È stato accodato anche un deploy del vecchio main.
- **Recupero verificato:** stato PR e SHA riletti; tag errato rimosso dopo verifica
  dell'assenza della release; merge REST con SHA atteso riuscito. La
  [PR #155](https://github.com/marco201091-glitch/PhyrexianArena/pull/155)
  risulta MERGED dal 2026-10-05 alle 16:23:22 Europe/Rome, commit
  `c90f5c818dc9d0304176c76df8663a46f788d09d`. Albero identico a Dev testato,
  versioni 9.0.5/90005 e correzione Archidekt verificate. Tag corretto e tre build
  avviati da quel commit. Questo registro non attesta il completamento dei build.
- **Prevenzione obbligatoria:** stop su ogni errore nativo; verifica del merge
  remoto prima del checkout; verifica di commit, contenuto, versione e tag prima
  di qualsiasi compilazione, push del tag o deploy.

## Modello per i prossimi fallimenti

## 2026-11-25 — Risposte GitHub incoerenti durante integrazione mobile

- Push logout62f903fc→6ed05bb6: primo tentativo Internal Server Error, nessun comando dipendente eseguito; lettura remota confermava62f903fc. Secondo push riuscito, ls-remote conferma6ed05bb6, ma API PR267 continua a riportare62f903fc/check precedenti. Nessuna assunzione di gate verdi sul nuovo SHA e nessun APK/deploy da questo stato.
- Merge PR262 con headf84b3297/check tutti verdi: gh restituisce502BadGateway prima dei comandi dipendenti, pertanto esito remoto inizialmente incerto. Verificare state+mergeCommit+refDev prima di qualsiasi checkout/build riferito al merge; non ritentare alla cieca.
- Prevenzione: dopo errore5xx confrontare Git ref reale e metadati PR, preservare log e verificare l'esito prima delle azioni dipendenti. Il ref locale del lavoro sync rimane f84b3297 con modifiche isolate, nessuna build di rilascio basata su merge presunto.

## 2026-11-25 — SDK57 nel ramo journal PR262

- Merge origin/maintenance/dev26-expo-sdk-patches9dfe3807 in fix/dev26-native-outbox-preservation1047baef: exit1 soltanto PROJECT_CHECKLIST, append concorrenti. PR262 OPEN/head1047baef verificati; nessun build/merge remoto dipendente avviato.
- Recupero: preservate entrambe le sezioni del registro unico; sorgenti SDK e journal non in conflitto. Verificare zero unmerged/marker e nuovi check prima dell'integrazione Dev.
- Prevenzione: confrontare le aggiunte alla checklist quando si incorporano dipendenze tra PR; non sostituire il file intero con ours/theirs.

## 2026-11-25 — Metadati PR267 non aggiornati dopo errore push GitHub

- Primo push6ed05bb6 rifiutato Internal Server Error; ref letto ancora62f903fc. Retry riuscito e ls-remote conferma6ed05bb6, ma PR267 resta OPEN/head62f903fc/check vecchi; nessun merge/build dipendente effettuato.
- Recupero: checkpoint documentale sul ramo per generare un nuovo evento push; verificare ref reale, head PR e check coerenti prima del merge. Nessuna modifica a protezioni o forzatura dei gate.

## 2026-11-25 — SDK57 nel ramo logout PR267

- Merge origin/maintenance/dev26-expo-sdk-patches9dfe3807 in fix/dev26-logout62f903fc: exit1 soltanto PROJECT_CHECKLIST per append concorrenti. PR267 OPEN/head62f903fc verificati; nessun build dipendente avviato.
- Recupero: conservare tutte le aggiunte a registro; nessun conflitto applicativo. Richiedere zero marker/unmerged e nuovi gate verdi prima del merge remoto; nessun ours/theirs del registro intero.

## 2026-11-20 — PR241 integrazione Dev bloccata dal toolchain dei test condivisi

- PM richiede merge Dev e APK9.3.0 Dev. PR241 OPEN/MERGEABLE ma BLOCKED sud83e81a3; nessun tentativo di merge/buildAPK effettuato.
- JobExpo136363506640 delrun44758180823 fallisce al typecheck: test condivisi importati da `../tests/lib` non risolvono `vitest`; il job installa solo `expo/node_modules`, mentre il modulo chiamante risolve il pacchetto dal repository root. Le installazioni locali complete spiegano il PASS locale, senza invalidare il ROSSO CI.
- Recupero: installare con `npm ci` anche il toolchain root nel jobExpo, usando i lock esistenti; nessuna esclusione di test, modifica di soglie o dipendenza nuova. Richiedere check verdi prima del merge, verificare SHA remoto finale prima di compilare APK.
- Prevenzione: ogni job che consuma test condivisi esterni alla propria directory installa entrambe le dipendenze dichiarate. Nessun bypass delle protezioni per compilare in anticipo.

- Data/ora Europe/Rome, PR, destinazione e SHA sorgente atteso:
- Comando, codice di uscita, errore/API o link al log:
- Stato remoto osservato dopo l'errore:
- Causa verificata / causa sconosciuta:
- Conseguenze e operazioni realmente eseguite:
- Correzione applicata e prova del recupero:
- Controllo preventivo aggiunto alla checklist:


## 2026-10-08 — ritorno hotfix main nel candidato Dev
- Merge locale origin/main c3d5ae34 nella feature chore/21life-domain b632fff: git merge exit1, conflitto soltanto PROJECT_CHECKLIST.md per note aggiunte alla stessa posizione.
- Verifica remota: PR175 MERGED, commit c3d5ae34; nessun build/tag/deploy dipendente avviato dopo il conflitto.
- Risoluzione revisionata: mantenere tutte le note rebranding e il record incidente comune; nessuna differenza applicativa rispetto ai due candidati testati. Conservare ancestry main, senza subset di schema/test.
- Prevenzione: verificare i conflitti checklist su back-merge e fermare build/deploy finche markers e file unmerged non sono assenti.

## 2026-10-12 — PR #193, controllo merge web bloccato da Archidekt
- Sorgente 7fab6cd978bbb33de957ba5a3d9c225fff68b9af, destinazione main. Nessun tentativo di merge/deploy effettuato; PR OPEN/BLOCKED.
- Quality run 38225800252: 342 test passati, 2 falliti in deck-importers-server.test.ts per HTTP403 Archidekt dal runner GitHub; lint/typecheck, Expo e CodeQL passati.
- Causa verificata: due unit test dipendevano da deck pubblici e immagini live; codice importazione invariato rispetto a main. Nessun problema UI individuato.
- Recupero: risposte pubbliche ridotte Archidekt/Scryfall salvate come fixture, fetch intercettato solo nei test, URL inattesi rifiutati e globals ripristinati. I due test passano senza rete; nuovo controllo CI richiesto prima del merge.
- Prevenzione: controllare che unit test importazione usino fixture, non servizi esterni; nessun bypass protezioni o retry deploy.
- Aggiornamento run38226544550: tutti344test verdi, soglia coverage per-file importatore non raggiunta dalle risposte ridotte (functions60.29<61.76, statements48.78<49.59). Aggiunti casi pertinenti top-level commander, bracket HTML frammentato e HTTP403; 346test verdi e ratchet103file passato, soglie invariate. Nessun merge/deploy effettuato.

## 2026-10-12 — PR193 desktop counter click regression
- Run38227127337: quality/build passed,25E2Epassed/4skip,3desktop life-feedback failures. PR not merged; no deployment launched.
- Root cause reproduced locally: desktop transition-property override removed transform/translate/scale animation. Existing active translate-y-px jumps a centered counter button away from pointer before mouseup; its rotated wrapper intercepts clicks. Without override the same real click changes40to41; with override timeout/life40.
- Recovery: remove only transition-property override, retaining Button default transition-all; phone and gameplay logic unchanged. Verify existing desktop/mobile life-feedback tests on fresh build and remote required checks before merge.
- Prevention: desktop restyle changes to shared Button must run actual quick-game life-feedback E2E, including normal/system/app reduced motion; setup-only smoke is insufficient.

## 2026-11-16 — PR246 conflitto documentale dopo PR248
- Stato remoto OPEN/DIRTY verificato prima del recupero. Merge locale origin/Dev30ad2a90 fallito esclusivamente su .agents/PROJECT_CHECKLIST.md: append concorrenti dei registri offline e rename.
- Risoluzione: preservate entrambe le sezioni; nessuna scelta ours/theirs sull'intero file. Verifica assenza file unmerged/marker, quindi nuova CI obbligatoria prima del merge Dev. Nessun deploy/tag/APK/IPA.
- Prevenzione: controllare base e HEAD dopo aggiornamenti concorrenti della checklist; registrare la causa prima di riprendere compilazioni dipendenti.

## 2026-11-16 — Integrazione fix odierni nel candidato 9.3.0
- Merge locale di origin/fix/dev-offline-recovery65843c20 nel branch improvement/dev26-foundation3e2cecb5: conflitti su versioni9.3.0 contro hotfix9.2.1 e relativi lockfile/User-Agent/README. PR241 e246 remote OPEN verificati; nessuna integrazione remota o deploy.
- Recupero: preservare versione candidata9.3.0/90300 e regole/toolchain del foundation, incorporare correzioni9.2.1 e patchSDK; rigenerare lock coerenti e verificare marker/file unmerged prima di quality. Nessun cambio DB o buildAPK/IPA.
- Prevenzione: distinguere versione candidata dalle versioni dei rami hotfix durante il riallineamento; validare insieme manifest/lock/config nativi.


## 2026-11-16 — PR241, snapshot wizard desktop dopo riallineamento9.2.1
- CI43839202153: web rosso al solo screenshot wizard desktop; Expo/CodeQL verdi. Nessun merge o deploy tentato.
- Artifact expected/actual ispezionati: nuova barra sticky Back/Next copre le etichette inferiori nella cattura del componente a viewport corto. Fix applicativo9.2.1 preservato.
- Recupero candidato: cattura preview desktop con altezza sufficiente, golden/tolleranza invariati; ripristino viewport originale e verifica Next→scelta posti. Test locale e nuova CI necessari prima del merge.
- Prevenzione: screenshot di componenti non deve includere overlay esterni; azioni sticky vanno verificate funzionalmente alla viewport reale. Nessun aggiornamento cieco snapshot o bypass.


## 2026-11-28 — Riallineamento ramo statistiche dopo squash recap PR283

- Merge origin/Dev2ae5d50c in fix/dev26-statistics-context9280a594: exit1 soltanto PROJECT_CHECKLIST e code map workflow. Il ramo deriva dal precedente head5e900f91, poi squashed su Dev; append statistiche e aggiornamento descrizioni incontrano le precedenti versioni documentali. Nessuna compilazione/test dipendente avviata dopo il fallimento.
- REST PR283 confermata CLOSED/merged=true, head5e900f91 e merge2ae5d50c prima del recupero. Conflitti ispezionati per hunk: mantenuta nuova voce07 (incoming vuoto) e descrizioni verificate recap/rematch; nessuna informazione entrante nuova scartata. File risolti identici a9280a594 verificati con git diff, nessuna scelta ours/theirs dell'intero file.
- Prevenzione: per branch dipendenti da una PR poi squashed, verificare ancestry e delta; preferire nuovo branch dal merge Dev e riportare soltanto il delta successivo, oppure riconciliare gli hunk documentali e provare identità runtime prima di riutilizzare build/test.

## 2026-11-28 — Primo prebuild Android del nucleo CI

- Run46139262064/headf4f94ced: job android-core/core fermato a Generate isolated Dev Android sources, errore withAndroidDangerousBaseMod: Missing Firebase Android client configuration. Nessun APK o tre esecuzioni attestati; nessun merge PR285.
- Causa verificata: expo/plugins/with-push-configuration.js richiede un client Firebase valido per package anche in debug. Il comportamento opzionale del plugin standard Expo non basta per questo progetto.
- Recupero candidato: client sintetico soltanto nel CI isolato, validato dal guard originale; nessun private_key/service_account/secret Dev. Auto-init cloud disabilitato nel solo manifest generato e permesso notifiche negato nei flussi; push resta fuori certificazione. Richiedere nuovo prebuild/build/nucleo positivo prima integrazione.
- Prevenzione: controllare sempre i plugin custom oltre alle regole SDK generiche e predisporre il client test prima di prebuild; nessuna rimozione o deroga al guard di rilascio.
## 2026-11-28 — PR285 Android post-build source guard

CI46176453495/head35f707b7 compiled and installed its isolated Dev debug APK, but run-ci-native-e2e stopped before fixture creation: the web build regenerated lib/migration-manifest.json with exact Linux checkout SQL hashes. The tracked artifact had hashes from the Windows checkout. No merge or migration was attempted. Recovery preserves the initial complete clean-tree gate, rejects every other tracked/staged change, and validates the generated manifest byte-for-byte against the existing exact-byte generator. No SQL normalization, registered-checksum changes or broad dirty-source bypass. Three disposable real-Git regression contracts passed; full quality and a fresh three-run core are still required. Local Metro CI servers also require explicit restart after source changes: reload/watch is disabled. Complete local renderer regression and cleanup passed only after restart at35f707b7.

## 2026-11-30 — PR285 empty Metro conditional

CI46178152883/headb38d36c5 passed the source guard and installed its APK, then attempted an empty VIEW URI before login. No successful native core or merge: proof attempt1 failed with cleanupVerified=true; backend removal completed. The conditional used an inline METRO_URL alias; recovery evaluates the original MAESTRO_METRO_URL parameter with a nonempty-string guard. Two Node regression contracts reproduced the false-positive branch before the fix and passed afterward;92script tests and lint passed. Actual Maestro2.13 confirmed empty/populated behavior for both flows after full emulator boot. Preserve the no-Metro standalone path and explicit development-client path; require three fresh full APK passes before integration. Initial debug startup gets a bounded login-field readiness wait, not a retry of failed suites.

## 2026-11-30 — PR285 login viewport and missing failure artifacts

CI46376817591/headd1290e2d skipped the empty Metro link correctly, reached login and entered credentials, then failed to locate login-submit after hiding the keyboard. CleanupVerified=true; no merge. The scrollable login places additional controls before submit; viewport visibility is the working diagnosis, not yet a confirmed product fault. Recovery scrolls to the actual submit before tapping in both flows. Maestro screenshots/logs under hidden .maestro directories were excluded by upload-artifact defaults; enable hidden files only within the bounded CI evidence directory, after redacting password, both backend keys and JWTs. Keep a failed debug APK separately for3days to reproduce locally, clearly marked not-a-release. Require the complete three-run core before merge; do not weaken the UI or oracle assertions.
## 2026-11-30 — PR285 login Android

Run46379746809/head68be346c conferma scroll e tap submit, poi alert generico Invalid credentials. Cleanup verificato. La causa precisa resta da misurare: il messaggio copre anche errori di rete o di sessione. Il nuovo probe usa le stesse credenziali sintetiche sulla stessa API e confronta Auth diretto solo se l'API rifiuta. Il server isolato registra esclusivamente codici HTTP per il POST di login. Nessun merge tentato.
## 2026-11-30 — PR285 diagnosed on retained APK

Local reproduction on the existing CI APK confirmed password focus was lost beneath the keyboard at320x640. Corrected focus/scroll sequencing passes exact input comparison at a synthetic HTTP receiver. The complete Dev run then exposed and handled the notification permission dialog and bootstrap timing before the recovery link. Both live/archive flows, SDK match oracle and fixture cleanup passed before the combined push. No local APK compilation. The next CI verifies the combined correction.
## 2026-11-30 — PR285 equivalent emulator and warning overlay

Run46391007933/head5ccb passed login and notifications but failed at the wizard after player-count selection. The earlier Android37/gesture local emulator differed from CI Android35/default/three-button navigation. Reproduced locally using the retained APK and the exact CI image. Count2 bounds extended into the Android navigation region, and the React Native warning banner intercepted lower wizard/tab taps. Expo Go filters that warning automatically, explaining earlier renderer passes. Recovery centers the selected count, conditionally closes the specific debug banner through its own accessible label/close region, and asserts selection plus wizard/tab transitions. Three consecutive complete local live/archive cores, SDK oracles and cleanup passed before the combined push. No app recompilation was used to diagnose or verify these fixes.


## Registrazioni storiche F-Droid preservate

## 2026-10-13  -  allineamento F-Droid 9.1.2
- Merge locale origin/main23b23fe nel candidato dafdroid-prepbfe6af2 exit1: conflitti versione/flavor/ledger. Nessun merge remoto o build dipendente avviato.
- Risoluzione: albero main testato, riapplicate solo differenze F-Droid documentate. Nessun bypass scanner o protezioni. Verificare zero unmerged, versione e gates prima build/tag.

## 2026-10-13 — gate F-Droid PR194
- Quality38409246980 Expo failed su doctor:ci: 7patchSDK pubblicate dopo main23b23fe (@expo/ui,expo,crypto,router,screen-orientation,sharing,splash-screen). 314test/coverage verdi; PR194 OPEN, nessunmerge/tag/buildrelease. Nessunbypass: aggiornare solo patch raccomandate e verificare nuovo grafo/audit/source/autolinking prima merge.
- Prevenzione: doctor:ci sul candidato prima push e preservare il gate strict anche per F-Droid.

## 2026-10-13 — reference F-Droid checkout tag
- Run38412681575 failed prima build nel nuovo checkgitcat-file tag. PR194 MERGED436fe32 e tagremoto annotatodaaac5be->436fe32 verificati; nessunAPK pubblicato.
- Causa verificata logactionscheckout: fetch +436fe32:refs/tags/fdroid-v9.1.2 sovrascrive solo il tag locale con ref lightweight. Tagremoto immutato. Recupero: rifetch del tag annotato remoto prima verifica e dispatch orchestrazione separata con checkout tagimmutabile; stessoSHA436fe32 obbligatorio, nessunmovimento del tag.
- Prevenzione: test riproduce checkoutlightweight; verificare tagremoto/fetch annotato/ancestry/HEAD; separareSHAorchestrazione daSHAsorgenti nei rerun.


## 2026-12-04 — allineamento F-Droid 9.3.1

- Merge locale `v9.3.1` cf0bec4a in `release/fdroid-9.3.1`, base origin/fdroid-prep a0aea1cf: exit1 per conflitti di versione, journal/live-game, registri e integrazioni native. Nessuna PR aperta verso fdroid-prep alla verifica remota; nessun build/tag/push dipendente eseguito.
- Causa: divergenza storica dei rami standard e F-Droid; il merge automatico non distingue vecchie correzioni comuni dagli adattamenti della variante.
- Recupero: usare l'intero albero v9.3.1 per il codice condiviso, riapplicando solo le esclusioni e il flusso di build F-Droid; conservare i registri storici. Controllare il delta rispetto a entrambi i tag e assenza di file unmerged prima delle verifiche.
- Prevenzione: classificare ogni differenza standard/variante; non ripristinare file condivisi obsoleti per risolvere i conflitti della release.

## 2026-12-10 — Riallineamento variante F-Droid9.3.2

Merge5ad86054 candidato standard in release/fdroid-9.3.2 dafdroid-prep0aa4bf4d: conflitti attesi in PROJECT_CHECKLIST, gitattributes, push-device, suo test e solo test:scripts di package.json. Azioni dipendenti F-Droid fermate; PR306 riletta OPEN/MERGEABLE, head5ad86054; ref remoti main69310dfe/fdroid-prep0aa4bf4d confermati prima della risoluzione. Causa: stub push e contratti della variante divergono intenzionalmente dal client FCM standard; append storiche e testscript nuovi incontrano append variante. Recupero per hunk: conservare stub e contratto pushdisabilitato F-Droid revisionati, unire liste testscript e attributi, mantenere tutte le registrazioni. Non ripristinare expo-notifications/Sentry, non scegliere interi documenti ours/theirs. Nessun build/tag/deploy F-Droid prima di zero unmerged/marker e verifica grafo variante.

## 2026-12-11 — riallineamento sorgente website nella manutenzione Dev

Merge locale origin/release/website-9.3.2 (93c1394a) nel nuovo candidato manutenzione, gia fast-forward daDev37e59eae a main21551a80: conflitti solo nei tre registri .agents e nel code map SKILL, per append concorrenti. Nessuna compilazione/push cleanup avviata. Riletti remotimain21551a80/Dev37e59eae/website93c1394a e PR307MERGEDf886882b; buildF-Droid48749696943 resta indipendente sul suo tagimmutabile. Recupero: conservare entrambi i blocchi di ciascuno dei4hunk, poi zero unmerged/marker e identita del runtime app conmain215 prima di quality. Non scegliere interi documenti ours/theirs e non riportare runtime9.3.1 dal ramo website.


## 2026-12-11 — manutenzione comune nella variante F-Droid

Merge locale980b0fb2 nel candidato dafdroid-prepf886882b:5conflitti limitati aMERGE_FAILURES/prebuild e3guideF-Droid, per appendstorici e sostituzione delle istruzioni9.3.1 con stato9.3.2 accettato. PR307MERGEDf886 ePR308/309OPENhead980b riletti; reference48749696943SUCCESS eMRufficiale61734MERGED/pipelineSUCCESS. Nessuna compilazione/push del candidato variante prima della risoluzione. Recupero: unire gli storici, selezionare per hunk lo stato corrente verificato delle guide e conservare i dettagli validi della toolchain; verificare stubpush/Sentry/login/config/plugins invariati e delta lock limitatoTerser. Tagpubblici invariati; nessun bypass.

## 2026-12-11 — gate CodeQL manutenzione #308/#309

PR308/309 OPEN/BLOCKED head980b0fb2, nessun merge tentato. Job analyze SUCCESS ma checkCodeQL150074229343 FAILURE:2high js/bad-tag-filter inwebsite/build.mjs48/53, regexSCRIPT case-sensitive. VariantePR310OPENffa5dde4. Mainproduzione21551a80/Dev37e59eae/fdroidf886 invariati. Causa: consolidamento del generatore statico prima fuori dal ramo principale; raccolta hashCSP non comprendevaSCRIPT maiuscolo. Recupero richiesto: parsing dei tag e attributiSRC case-insensitive, regressione del builder effettivo con tag mixed-case e corpo esterno escluso; nuovo CodeQL verde prima di merge/deploy. Nessuna deroga o soppressione del finding.


## 2026-12-11 — ritorno fixCSP nella manutenzione F-Droid

Merge locale7a1a6a12 in candidatoffa5dde4 fermo su3file: append nei2registri e lista test:scripts rootJSON (variante mantiene due contrattiFDroid aggiuntivi). PR308/309 nuovehead7a1a ePR310OPENffa5 verificati; nessun build/push dipendente. Risolvere registri conentrambe append; conservare ogni campo variante del packageJSON e unire solo la lista test includendo website-csp.test.mjs. Verificare inclusione di tutti i teststandard e dei contratti FDroid, SDK/stubimmutati, quindi riprendereCI.

## 2026-12-11 — completamento parserCSP, check CodeQL7a1a

Check150079667391 restaFAILURE su7a1a: corretti i tagmaiuscoli, le2annotazioni ora richiedono chiusureHTML valide con spazi (</script >). Nessun merge/deploy. Abbandonare il riconoscimento regex dei tag: usare htmlparser2 gia pinned nel root, attribuiti HTML canonici e hash del testo inline; testintegrato su outputisolato includera case/closing whitespace/CRLF/data-src/script esterno/commenti. Mantenere CSPoutputattuale byteidentico per le pagine esistenti e CodeQLobbligatorioverde.


## 2026-12-11 — ritorno parserHTML nel candidato F-Droid

Mergea8d2f3b8 ind7ba27b0 fermo solo sul registroMERGE_FAILURES per appendconcorrenti; codice/parser/test e guide applicati automaticamente. PR308OPENheada8d2/PR310OPENheadd7ba riletti; nessun build/push dipendente. Risoluzione: conservare entrambe le registrazioni, zero unmerged/marker e readinessF-Droid prima delpush. Pipelinecompleta sul nuovoSHA resta richiesta.
## 2026-12-16 — promozione admin e navigazione su main

Merge locale origin/Dev55be6cca nel candidato release/admin-navigation-production da origin/main21551a80: conflitto soltanto in PROJECT_CHECKLIST per append concorrenti (stato release9.3.2 e attività admin/UX). Nessun build, merge remoto o deploy avviato. Readback: nessuna PR ancora per questo branch, main21551a80 e Dev55be6cca invariati. Recupero: conservate entrambe le annotazioni; verificare zero file unmerged/marker, runtime web identico a Dev e file di rilascio/SQL111 di main preservati prima delle verifiche. Nessuna modifica applicativa risolta a mano e nessuna nuova migrazione.

## 2026-12-27 — Simulazione locale 9.4

La simulazione git merge-tree fra main 100b718a e il candidato 03c911fd rileva due conflitti. Nessun merge eseguito. Su GitHub la PR 327 è aperta verso Dev. Conservare entrambe le aggiunte di PROJECT_CHECKLIST, la raccomandazione 9.3.2 di main e le migrazioni successive. Generare nuovamente il manifest dai file del checkout verificando i checksum. Ripetere sullo SHA Dev definitivo.

## 2026-12-28 — F-Droid 9.4.1, PR 334

Il controllo version-parity del run 52359800866 ha bloccato la PR prima del merge. Il badge Android nel README indicava ancora 9.4.0. Aggiornato a 9.4.1. Includere il badge nei controlli anche quando si trasferiscono solo le modifiche condivise.
