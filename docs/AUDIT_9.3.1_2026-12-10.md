# Audit 9.3.1 — 10 dicembre 2026

## Esito

La 9.3.1 supera i controlli applicativi principali e le prove aggiuntive svolte. **Non è corretto dichiarare tutti gli obiettivi del passaggio alla 9.3 completamente chiusi, né assenza di anomalie.** Restano un requisito di telemetria non implementato, problemi nei metadati e nei controlli di rilascio, e un rischio operativo del backup automatico di produzione. Non sono emersi blocchi funzionali confermati nei percorsi collaudati; il test originale di finalizzazione e il gate CI Android non sono tutti verdi, per cause descritte sotto.

Audit del codice, della storia Git, dei lockfile, dei controlli automatici, delle migrazioni e dei permessi, della produzione in sola lettura e delle funzioni mediante fixture Dev. Nessuna correzione applicativa permanente, migrazione di produzione, pubblicazione, merge o ricompilazione APK/IPA effettuata. Le prove Dev hanno creato esclusivamente fixture sintetiche, con cleanup verificato.

## Versioni e perimetro

| Oggetto | Riferimento osservato |
|---|---|
| Codice web corrente `origin/main` | `af7427e824feb78010a9ee95ef100f4d38b43605` |
| `origin/Dev` | `7c979572`, precedente agli hotfix successivi su main |
| Tag standard pubblico `v9.3.1` | `305d70762ec5d8d6579722fefbc243fae5a92e76` |
| Candidata Android con intervento nativo del 5 dicembre | workflow `47512705623`, SHA `5f51b19e`, concluso success |
| Variante F-Droid 9.3.1 | `0aa4bf4d`, reference workflow `47397508713` success |

Le piattaforme hanno interventi e distribuzioni differenti. **Gli hotfix solo web non richiedono ricompilazione Android: la diversità di SHA non costituisce da sola un difetto.** Non è stato osservato quale APK sia installato sui dispositivi del PM. L'APK pubblico e la candidata del 5 dicembre sono oggetti distinti; il tag pubblico non è stato spostato. Non è stato ricertificato il runtime F-Droid in questo audit.

Il checkout primario era su Dev storico `bac40b9c`, con modifiche locali del PM. È stato preservato. Verifiche svolte nel nuovo worktree isolato `C:/Users/marco/Documents/GitHub/21life-audit-931` sul main remoto aggiornato. Nessuna risoluzione di merge necessaria; nessun conflitto pendente nel candidato. Il delta main/Dev contiene gli hotfix successivi, senza prova di danneggiamento della storia. Il ritorno di questi hotfix su Dev resta un'attività di integrazione futura.

## Obiettivi dell'audit precedente

Riferimenti: `docs/AUDIT_STRATEGICO_2026-11-11_EVIDENZE.md` e piano esecutivo corrente `docs/IMPLEMENTATION_PLAN_DEV_2026-11-12.md`, ticket DEV26-00–12. La valutazione segue i sei punti richiesti, non le checkbox storiche rimaste nei documenti.

| Punto | Implementazione ed evidenza | Valutazione |
|---|---|---|
| 1 — Ambiente, dipendenze, rate limit | Installazioni pulite dei due lockfile con Node 24.21.0/npm 11.16.0; toolchain, lint, typecheck, coverage e confini passano. Il parser rate limit rifiuta risposte malformate e applica fail-closed. Audit attuale senza high/critical; advisory residui descritti sotto. | Nucleo raggiunto; inventario dipendenze/documentazione da aggiornare. |
| 2 — Pacchetto automatico e restore isolato Dev | Nuova esecuzione del vero produttore v2/entrypoint one-shot: 61 tabelle, owner/ACL di tabelle e schemi, due login, REST autorizzato e cross-user negato, quattro oggetti Storage/hash/xattr, roundtrip cifrato, configurazione dal pacchetto scaricato e cleanup PASS. Restore 23,26 s; totale 69,32 s. | Raggiunto per il mandato Dev. Il job produzione rimane legacy, come previsto dai limiti originari; rischio di produzione ancora aperto. |
| 3 — Test reali e sincronizzazione affidabile | Journal account/gruppo, recovery, pending terminali, quota, 401, doppio client, cancellazione e lifecycle coperti. 42 regressioni resume e 126 contratti browser PASS. Flusso reale quattro giocatori/due client e finalizzazione diagnosticato senza duplicazioni. Mancano nella telemetria versione client e anzianità della coda richieste da DEV26-05. CI Android corrente non interamente verde. | **Parziale**, non chiudibile integralmente. |
| 4 — Analytics completi e denominatori | SQL Dev oltre il cap: 10.002 partecipazioni registrate + 6 guest; catalogo 1.006 ID; storico 2.501 partite su 26 pagine. Conteggi, filtri, concorrenza e ruoli PASS; 63 contratti client sui payload SQL reali PASS. Formule condivise: 1W/1L/1D = 50%; nessuna partita decisiva visualizzata come `—`; campione ridotto e contesto IT/EN. | Raggiunto nel perimetro verificato. |
| 5 — Rivincita, preset, recap | Regole condivise e riferimenti correnti; preset locali per account/gruppo, massimo 10, nome massimo 40, schema futuro preservato e nessun avvio automatico; recap 7/30 giorni con anteprima e nomi opt-in. Test reali Dev e contratti web/native PASS. Nessun messaggio inviato a persone. | Raggiunto nei percorsi verificati; nessuna nuova attestazione fisica iOS. |
| 6 — Refactoring e dominio comune | I quattro entrypoint sono sotto 800 righe non vuote; moduli di hooks/domain/data/features esaminati tutti sotto 500. Dominio senza dipendenze di piattaforma, gate import/cicli e ownership passano; build web ed export Android/iOS reali PASS. | Obiettivo strutturale raggiunto e verificabile nel codice. Manca una chiusura documentale consolidata; nessun nuovo confronto immagini completo o collaudo fisico iOS effettuato. |

Il piano escludeva esplicitamente dalla tranche il passaggio a SecureStore per tutte le sessioni, la revisione CSP/proxy e altre proposte strategiche. Non vengono trasformate retroattivamente in requisiti mancanti dei punti 1–6. Restano raccomandazioni distinte.

## Findings ordinati

### A — Priorità alta operativa: backup produzione ancora nel formato precedente

Verifica SSH in sola lettura: `/etc/cron.d` avvia ogni giorno alle 03:00 UTC `/opt/scripts/supabase-backup.sh`. Il file installato contiene ancora `pg_dump --format=custom --no-owner --no-privileges`; non richiama il produttore v2. Il backup e il marker off-site sono aggiornati al 10 dicembre, con sette copie giornaliere presenti: **il job funziona, ma non offre le garanzie di ripristino completo del v2**.

Il repository contiene già il produttore che include owner/ACL, ruoli, configurazione e xattr; il restore Dev fresco passa. La documentazione dichiara che il job produzione non è stato aggiornato. Questa limitazione era intenzionale nella tranche Dev e non dimostra una regressione della 9.3.1; rimane però il rischio operativo più rilevante nell'audit della produzione. Non usare il PASS del drill v2 come certificazione delle copie giornaliere legacy. Follow-up: installazione produzione autorizzata del pacchetto completo e verifica del suo ripristino.

### B — Priorità media: requisito DEV26-05 di telemetria incompleto

`expo/lib/live-game-telemetry.ts`, riusato dal web tramite re-export, è invariato rispetto alla baseline dell'audit. Registra piattaforma, contatori, massima profondità della coda, durata sync massima ed errore sanitizzato. Non registra versione del client né anzianità della coda; non emerge un percorso alternativo che completi queste metriche. Access log con versione app non equivalgono a telemetria sync per versione/sessione.

Il piano richiede metriche aggregabili per versione/piattaforma e tempi/anzianità utili. Il miglioramento del journal e dello stato visibile è presente; **questo sottorequisito resta aperto**. Non è stato dimostrato un guasto di salvataggio causato da questa omissione.

### C — Priorità media: provenienza della build web dichiarata in modo errato

`https://app.21life.win/api/ready` restituisce HTTP 200, versione 9.3.1 e DB ready, ma dichiara ancora SHA `fe6a67ee` del 4 dicembre. Dokploy ha entrambi i deploy del 9 dicembre conclusi `done`; `GIT_COMMIT_SHA` e `NEXT_PUBLIC_GIT_COMMIT_SHA` sono rimasti fissi al vecchio valore sia in env sia in buildArgs.

Controllo diretto del container attivo: il chunk `app/table/[id]/play/page-5f4d4aa7f46ae09e.js` contiene `portrait-primary`, presente nel nuovo hook e assente nel suo predecessore. **Il dato `/api/ready` non dimostra che gli hotfix siano mancanti: sono i metadati a essere obsoleti.** L'identificazione esatta dello SHA di una build in produzione è pertanto inaffidabile. Follow-up: rendere i metadati derivati dal checkout effettivo e verificare lo stesso valore dopo il deploy.

### D — Priorità media: due problemi di affidabilità dei controlli

1. Quality main `48343668677`: `web-checks` ed `expo` success; gate aggregato `web` failure perché `android-core / core` fallisce nella prova tablet. Le tre prove phone e il relativo cleanup passano; tablet attempt 1 fallisce, cleanup verificato. Il log riporta `DeviceServerDiedException` / gRPC `UNAVAILABLE` durante `viewHierarchy`: disconnessione del server Maestro, **non evidenza di un bug Android dell'app**. Il gate resta comunque rosso e non può essere attestato come superato.
2. E2E Dev originale `tests/e2e/live-game-complete-flow.spec.ts:271`: dopo una risposta di finalizzazione persa pretende che `pendingFinalization` resti presente. Fallisce perché il retry completa già il salvataggio. Diagnostica separata, sul medesimo codice applicativo: accettando i due stati leciti, pending oppure recap già confermato, desktop/mobile passano; entrambi mostrano recap già salvato, e l'oracolo SDK verifica **esattamente due match per due flussi**. Il test originale è stato ripristinato byte per byte; il suo FAIL rimane registrato, senza presentarne la diagnostica come PASS della suite invariata. Follow-up: rendere deterministica l'iniezione della risposta persa o correggere l'attesa, conservando la verifica indipendente dell'idempotenza.

### E — Priorità media: difese GitHub disabilitate

API repository: `dependabot_security_updates`, secret scanning e secret scanning push protection risultano `disabled`. API Dependabot alerts risponde 403 con messaggio “Dependabot alerts are disabled for this repository”; il client segnala anche lo scope amministrativo mancante, quindi non è stato ottenuto un inventario degli alert. Nessuna impostazione modificata.

Restano attivi audit schedulati e CodeQL: l'ultimo audit main è success e CodeQL non espone alert aperti. Le protezioni main richiedono `web`/`expo` strict, includono gli admin e vietano force push/deletion. L'assenza degli automatismi aggiuntivi non è prova di compromissione, ma va riconciliata con la policy di sicurezza voluta dal PM.

### F — Priorità bassa: attestazioni pubbliche, tooling e documenti

- La release pubblica contiene il solo APK. Mancano il file `.apk.sha256` e gli SBOM web/Android richiesti da `docs/OBTAINIUM_RELEASE_CHECKLIST.md`. Il digest GitHub dell'APK è disponibile e coincide con il download verificato; non è stata rilevata alterazione del pacchetto.
- `scripts/dependency-audit.mjs:78` cerca npm accanto all'eseguibile Node su Windows. Con Node portabile 24.21.0 e npm installato separatamente fallisce `spawnSync npm ENOENT`, pur con entrambi disponibili via PATH. Audit completati tramite `npm audit` esplicito, conservando i JSON. È un difetto di portabilità del controllo, non un finding high nelle dipendenze.
- Vari documenti DEV26 dichiarano ancora “Dev only”, migrazioni non in produzione o feature aperte, benché il codice sia integrato e gli hash delle migrazioni nuove corrispondano anche in produzione. Manca un rapporto finale unico che riconcili gli stati storici. Anche l'inventario advisory del 12/17 novembre non descrive più tutti gli advisory attuali.

## Verifiche eseguite e risultati

| Controllo fresco | Esito |
|---|---|
| `npm ci` root e `npm --prefix expo ci` | PASS, lockfile senza modifiche |
| `npm run quality` | PASS: 1.079 test + 7 skip, 96 script, ratchet 163 file, lint/typecheck/security/knip e confini |
| `npm --prefix expo run quality` | PASS: 894 test + 3 skip, ratchet 151 file, lint/typecheck/loghi/knip e confini |
| Build Next webpack standalone sul candidato con backend Dev | PASS: 56 route, JS 3,64/18 MiB |
| Export Metro Android e iOS con endpoint Dev/chiave sintetica | PASS; Android 9,52/12 MiB. Export, non pacchetti installabili né prove fisiche |
| Expo Doctor | Primo tentativo EAI_AGAIN `exp.host`; secondo PASS 21/21 con fallback DNS limitato al processo, hostname/TLS invariati, nessun controllo escluso |
| iOS readiness | PASS 9.3.1/90301 |
| Browser resume lifecycle web/native | 42/42 PASS desktop/mobile |
| Browser preset/recap/journal/rivincita web/native | 126/126 PASS; React/hook reali, I/O di confine controllato; non renderer RN fisico |
| Matrice autenticata Dev | 86 PASS, 1 FAIL e 1 non eseguito nel blocco live originale; cleanup verificato. Include atomicità/permessi, cataloghi, guest scope, campione, preset e recap |
| Diagnostica live reale quattro giocatori/due client | 2/2 PASS desktop/mobile; nessun match duplicato, oracolo e cleanup PASS; differenza dal test originale esplicitata sopra |
| QA SQL Dev aggregati/profile/catalogo/history/ruoli | PASS, transazione interamente rollback |
| Parser/client sui payload prodotti dal SQL reale | 63/63 PASS, incluse quattro prove normalmente saltate senza payload |
| Restore Dev v2 fresco | PASS, 61 tabelle e Auth/REST/Storage/ACL/cifratura/cleanup |
| Produzione HTTP | ready/health/login 200; configurazione da DB, minimo 8.1.0/raccomandata 9.3.1; operations anonimo 403 |
| Schema live Dev e produzione | Tutte le migrazioni del blocco dal 16 novembre presenti, checksum esatti dei file locali; nessuna tabella ordinaria public senza RLS |
| CodeQL remoto | Success; API alert aperti: lista vuota |
| Scan locale mirato segreti su 1.667 file tracciati | Nessuna chiave privata/token ad alta specificità rilevata; non scansione esaustiva della storia |

Dimensioni strutturali rilevate, righe non vuote: profilo web **532**, tavolo web **700**, tracker web **662**, tracker nativo **660**. La soglia degli 800 non è stata ottenuta trasferendo il monolite in un nuovo hook oltre 500 righe nei layer esaminati. Il dominio comune e gli adapter sono effettivamente consumati dai due bundle.

Prestazioni SQL sullo stesso dataset/sessione: p95 personale 64,32 → 67,86 ms; globale 131,94 → 148,55 ms; profilo 10,70 → 11,27 ms; arena 448,67 → 113,75 ms. Nessuna regressione oltre il 20%. Payload dashboard personale 1.922.547 → 2.065 byte; globale 3.857.963 → 5.976 byte. Non sono misure di latenza di rete né SLA produzione.

Il registry custom live non comprende tutte le migrazioni storiche eseguite prima della sua introduzione. Mancanze nel registro e varianti checksum preesistenti non vengono interpretate come migrazioni nuove mancanti, né rieseguite. Nel blocco recente l'unica difformità rilevata è la storica raccomandazione 9.2.1 del 14 novembre, già precedente alla tranche 9.3. Nessuna modifica effettuata al registro.

## Dipendenze e APK pubblico

Audit registry del 10 dicembre, conteggi di nodi vulnerabili, non di advisory distinti:

| Grafo | Low | Moderate | High | Critical |
|---|---:|---:|---:|---:|
| Web completo | 0 | 9 | 0 | 0 |
| Web omit-dev | 0 | 3 | 0 | 0 |
| Expo completo e omit-dev | 3 | 14 | 0 | 0 |

Advisory diretti: glob (cancellazione/traversal e due problemi dei pattern ignore), minimatch (amplificazione e escaping), terser (sourcesContent nelle sourcemap), css-what (delimitatori e ricorsione parser/serializer), node-forge (chiavi RSA multiprime). Gli altri nodi sono propagazioni nelle catene. Glob/minimatch/terser e node-forge sono principalmente tooling build/CLI nei percorsi rilevati; css-what arriva da react-native-svg, e l'uso applicativo di SvgXml trovato è sulle icone locali controllate. Nessun exploit applicativo dimostrato. Il numero omit-dev di Expo include tool CLI dipendenti del pacchetto SDK: non coincide con il contenuto vulnerabile effettivamente incluso in Hermes.

Fonti primarie per i nuovi dettagli: [glob ignore limit](https://github.com/advisories/GHSA-qxr8-q827-836c), [glob braces](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g), [minimatch escape](https://github.com/advisories/GHSA-c859-jr93-m5j4), [Terser](https://github.com/advisories/GHSA-6jpm-p5cq-9q44), [css-what delimiters](https://github.com/advisories/GHSA-4x64-245j-54h4), [css-what parser](https://github.com/advisories/GHSA-2xp8-p559-r942), [css-what serializer](https://github.com/advisories/GHSA-9j36-46c5-8qff), [node-forge](https://github.com/advisories/GHSA-w73w-hhm4-q25p). Il registry segnala rimedi per diversi nodi, ma per alcune catene propone downgrade major di Expo/react-native-svg: non sono stati applicati. Occorre valutare patch transitive compatibili, non eseguire un audit fix forzato.

APK pubblico scaricato nuovamente e verificato: package `com.phyrexianarena.app`, 9.3.1/90301, minSdk 24, targetSdk 36, arm64-v8a e x86_64; firma valida con certificato storico SHA256 `5d25e32cdf901becfba81adf93189e1d755e50a90b897efa21da4c2ab3002106`. SHA256 file `a03857354d6b920a918e881390023ed011ef235c90ce5aeec275a2bb9e1f3cd4`, uguale al digest GitHub. Non è stato installato durante questo audit.

## Limiti ed evidenze riprendibili

Nessuna nuova prova fisica iPhone/iPad/telefono del PM, installazione Obtainium, login OAuth interattivo, consegna push reale, invio email o importazione live di tutti i provider. Nessun pentest esaustivo, prova di perdita totale VM o ripristino delle copie legacy produzione. Le prove SQL funzionali sono su Dev; la produzione è stata letta per metadati, permessi strutturali, deploy e backup, senza modifiche. I PASS non certificano ogni possibile percorso dell'app.

Evidenze locali ignorate: `C:/Users/marco/Documents/GitHub/21life-audit-931/artifacts/audit-931/`: quality, build/export, JSON audit completi/omit-dev, SQL e contratti client, matrice autenticata, diagnostica finalizzazione, restore, risposta HTTP e configurazione deploy sanitizzata; log CI/phone/tablet e APK pubblico. Il report restore sanitizzato è anche in `artifacts/recovery/imp12-50d770224ab1.json`. I dump/config recuperati dal drill sono stati cancellati dal cleanup previsto; restano i report. I file delle prove non vanno pubblicati in blocco.

Priorità di chiusura: rendere affidabile la provenienza delle build e i gate, completare telemetria DEV26-05, pianificare l'adozione produzione del backup v2 nel perimetro autorizzato, riconciliare policy GitHub, attestazioni release e documentazione finale. Nessuna necessità dedotta di ricompilare Android per gli hotfix esclusivamente web.

## Aggiornamento successivo del PM

Telemetria rinviata esplicitamente; remediation degli altri rilievi in [REMEDIATION_9.3.1_2026-12-10.md](REMEDIATION_9.3.1_2026-12-10.md). Le osservazioni sopra restano la fotografia prima degli interventi.
