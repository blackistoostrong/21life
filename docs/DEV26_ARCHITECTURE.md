# DEV26 — Architettura e responsabilità

> Stato aggiornato 10 dicembre 2026: il codice della tranche è integrato nella 9.3.1; le note successive descrivono checkpoint storici, non lo stato corrente di distribuzione. Vedere [audit e verifica degli obiettivi](AUDIT_9.3.1_2026-12-10.md) e [correzioni successive](REMEDIATION_9.3.1_2026-12-10.md). La telemetria aggiuntiva è rinviata per decisione PM.


## Preset locali

`packages/domain/table-presets.ts` definisce DTO e policy di collezione senza dipendenze esterne. `lib/table-preset-codec.ts` riusa Zod4.6.7 già installato per il documento strict; la factory condivisa in packages/features/table-presets riceve Zod installato dal rispettivo adapter web/Expo, senza importare il runtime Root nel bundle nativo. I gate domain/data rimangono invariati.

`packages/data/table-preset-storage.ts` possiede la coda immediata per chiave account/gruppo e i comandi read/modify/write, con storage/codec/clock ricevuti da port tipizzati. Gli adapter `lib/table-presets.ts` ed `expo/lib/table-presets.ts` usano rispettivamente localStorage con lock cross-tab e AsyncStorage. Nessuna lista di dati privati viene memorizzata nel singleton: solo promise di operazioni accettate, rimosse a completamento. Codec invalido/futuro non diventa una collezione vuota e nessun comando lo sovrascrive. Controller portabile e UI web/native gestiscono CRUD, anteprima e conferma; non avviano partite o creano mazzi. Riferimenti selezionati freschi preservano le scelte valide oltre i cap dei picker. Vedi docs/DEV26_TABLE_PRESETS.md, integrato Dev6922af25.

## Rivincita: riferimenti e apertura del recap

`packages/domain/live-game-reference-validation.ts` riconcilia soltanto posti/mazzi richiesti, senza sostituzioni automatiche. `packages/data/live-game-round-references.ts` verifica membership e legge gli ID puntuali con un unico budget15s; i due adapter SDK locali condividono protocollo e colonne. Un catalogo limitato non prova che un mazzo sia stato eliminato. Policy archive esplicita: rivincita ordinaria compatibile col picker arena; preset futuri richiedono riferimenti attivi.

`use-native-live-rematch` possiede richiesta abortibile, apertura del recap e comando scoped; il controller round lo compone tramite modelli pubblici. Il corrispondente owner web resta `use-web-live-round-commands`. Cambio account/gruppo, chiusura e unmount invalidano i risultati tardivi; la propria chiusura dopo una partenza accettata conserva persistenza/sync. Busy lookup esclude soltanto il round precedente. Offline conserva metadati scoped del recap; letture malformate non diventano una partenza offline. Nessuna cache/query duplicata nei renderer.

## Presentazione personale e archiviata

Dashboard, schede profilo/mazzo, dettagli e stagioni archiviate web/Expo consumano `formatWinRate` dal dominio comune. Lo snapshot profilo conserva il MatchRecord completo del builder, compreso il valore numerico storico; la neutralità appartiene alla presentazione. I grafici conservano valori, settori e dimensioni: una label opzionale distingue il testo visibile/accessibile dal numero che disegna il grafico. Nessuna nuova query o regola di ordinamento. Vista pubblica web/Expo e testo share usano ora lo stesso formatter. Per i colori pubblici, `formatWinRateSummary` consuma percentuale e denominatore già presenti nel payload, senza introdurre campi API o ricostruire il numeratore. La percentuale numerica storica rimane invariata.

## Presentazione di record neutrali — tranche report gruppo

`packages/domain/win-rate.ts` mantiene il valore numerico storico0 quando non esiste un denominatore; `formatWinRate` mostra— per assenza di partite decisive e0% per sconfitte reali. `averageWinRate` conserva la media non pesata già mostrata, escludendo soltanto giocatori senza partite decisive. I compatibilità adapter web/Expo esportano lo stesso contratto: nessuna seconda formula nei componenti.

Report giocatori, classifica mazzi e report colori/coppie del gruppo usano questa distinzione su entrambe le piattaforme. Ordinamento e soglie di campione restano numerici e invariati; righe colore prive di denominatore non mostrano né0% né un suggerimento che le tratti come sconfitte. La migrazione del valore storico e il ridisegno dei grafici sono fuori da questa correzione. I requisiti di DEV26-07 per altri consumatori restano da verificare separatamente.

## Candidato strutturale dei quattro target — 26 novembre

Gli entrypoint sono ora profile529, tavolo713, trackerweb658 e trackernativo648righe non vuote. I controller possiedono risorse e comandi, i renderer compongono viste e interazioni. Il numero di righe è un vincolo di organizzazione, non la prova unica di qualità: gate, confronti AST e test dei proprietari verificano i confini. Integrazione/export aggiornati e collaudo visuale/dispositivo finale sono ancora necessari prima di dichiarare chiuso il punto6.

| Proprietario nativo | Crea/aggiorna/rilascia | Righe non vuote |
| --- | --- | ---: |
| use-native-live-setup | Draft, ripristino e proiezione catalogo per account/gruppo | Feature già verificata |
| native-live-session-journal | Snapshot, queue/history, intenti terminali, ACK e archivio del singolo opening | 251 |
| use-native-live-journal | Osservazione Zustand e lease della proiezione carte in focus | 36 |
| use-native-live-session | Bootstrap, sync single-flight, timer per epoch, subscription e outbox privato; cleanup dei callback prima della rimozione | 430 |
| use-native-live-connectivity | Listener NetInfo/AppState, singolo polling/read pendente e cleanup piattaforma | Feature già verificata |
| use-native-live-round-commands | Validazione e lease start/end/discard; compone rivincita, stato busy ed eventi tipizzati verso la UI | 287 |
| use-native-live-rematch | Apertura recap, riferimenti correnti e cancellazione scoped prima della partenza | 194 |
| native-live-round-result-dialog | Presentazione controllata; nessun client/query/journal, delega soltanto il container immagine esistente | 212 |
| native-live-screen-styles | Dichiarazioni StyleSheet della schermata e del suo dialogo, senza logica | 330 |
| play.tsx | Composizione, controlli del tavolo, orientamento/fullscreen e timer di presentazione | 648 |

Il cambio account/gruppo sostituisce epoch, journal e risorse; JWT dello stesso actor mantiene il proprietario. Queue storage serializzata per account, nessuna seconda queue nascosta nel writer. I callback vecchi non possono adottare client nuovi, aggiornare il nuovo owner o cancellarne timer. Il controller round usa i modelli pubblici di setup/sessione, il catalogo e un callback di eventi di presentazione: nessun ref bag o context privato universale.

Round d54a2e79:10statement AST conservati dopo conversione dichiarata dei setter UI in eventi. Il test dei precedenti8comandi esegue ora anche il callback UI del renderer. Il dialogo e l'oggetto StyleSheet conservano il proprio AST senza cambi di condizioni, testo, ordine o valori; i test immagini/dispositivi richiesti dal PM restano separati.

Verifica di modificabilità: una regola del win rate cambia nel dominio analytics condiviso e nei relativi contratti; una voce del recap cambia nel proprietario recap della piattaforma; un errore sync nel controller sessione e nella presentazione condivisa degli stati; un campo setup nel controller setup e nella sua vista. Nessuno richiede due implementazioni della regola o l'aggiunta di I/O nelle route. La stessa mappa si applica ai proprietari web descritti sotto.

## Controller sessione nativa — 26 novembre

`expo/hooks/use-native-live-session.ts`430righe possiede bootstrap, sincronizzazione, subscription, timer, stato rete/errori e outbox privato. Compone il journal per apertura e il controller piattaforma; la pagina1394righe riceve snapshot, conteggi e azioni. Il runtime non espone ref o array privati dei recuperi. Un singolo callback di presentazione comunica il completamento remoto; setup e comandi round restano distinti. L'estrazione7356b843 conserva34statement AST da1e842f7e dopo adattamenti dichiarati, prima dei fix successivi.

I callback di scheduling verificano lo scope prima di toccare timer; la cancellazione verifica l'epoch del proprietario anche durante cleanup. Lo scarto dei recuperi conferma per CAS soltanto gli snapshot selezionati e legge il residuo dopo l'ACK storage. Archivi aggiunti/revisionati rimangono; errore e cambio account non pubblicano falsi successi. Discard e replay non partono simultaneamente e i tap doppi condividono la Promise. Il dialog resta aperto e disabilitato durante la scrittura, chiude solo su successo.

La chiusura remota è un comando del journal: la sua cancellazione dello snapshot può smontare il canale prima del seguito asincrono. L'ACK può pubblicare il recap solo se lo scope è corrente e il journal ancora chiuso senza nuovo round; eventi/status del canale smontato sono sempre ignorati.9contratti dell'effetto e11azioni estratte PASS;12browser eseguono controller, React/StrictMode, Zustand, scope e vero useFocusEffect Expo, sostituendo soltanto I/O e port di piattaforma. Non è certificazione del renderer RN o dei dispositivi.

## Realtime dopo creazione locale — 26 novembre

Web e native derivano l'identità del canale dallo snapshot osservabile e da `needsCreate`: il passaggio da round locale a creazione confermata deve riattivare l'effetto anche a ID invariato. Dipendere dal solo ID lasciava il creatore senza subscription. Le modifiche ai punti vita non cambiano l'identità del canale. Cleanup invalida prima i callback e poi rimuove il canale; anche il completamento tardivo di refresh o chiusura storage deve controllare quel lease. Il nuovo test autenticato osserva join/ACK Phoenix senza memorizzare payload o credenziali. Sei contratti eseguono l'effetto nativo effettivo e le sue dipendenze attraverso il parser TS; non certificano il renderer RN.

## Journal nativo — 26 novembre, estrazione runtime ancora in corso

`expo/lib/native-live-session-journal.ts`251righe possiede snapshot, queue/history, intenti terminali, archiviazione e tracking delle scritture. Usa uno store Zustand vanilla per apertura; la dipendenza esisteva già. Nessun singleton privato, schema o versione storage nuova. `use-native-live-journal.ts`36righe osserva quel solo store; il renderer non mantiene più16stati/ref paralleli. Gli altri controller leggono snapshot e invocano azioni tipizzate.

La queue account appartiene all'adapter AsyncStorage: ogni snapshot entra subito, il writer segue soltanto esito e drenaggio. Due ROSSI effettivi dimostravano remount con snapshot superato e resurrezione dopo clear. I nuovi ingressi da scope scaduto o sessione sigillata sono respinti; le scritture già accettate conservano l'actor catturato. Un lookup vuoto non elimina operazioni pendenti. Archiviazione/replacement sigillano lo stato prima dell'I/O e lo ripristinano su errore; ACK dei batch conserva append concorrenti. Il creator può ripristinare un pod composto solo da guest.

La proiezione delle carte rimane sullo store per-player già esistente, con un lease opaco della schermata in focus. Il journal continua a ricevere dati mentre la route è nascosta; non può sovrascrivere il tavolo visibile. Al ritorno in focus ripubblica il proprio snapshot. Cleanup vecchi non cancellano il lease successivo.

17contratti modello e2lease, precedenti8comandi/4ordinamento e qualityExpo646+3skip/140floor PASS; root868+7skip/75script/149floor PASS.42browser React/SDK consolidati PASS, inclusi6nuovi con il vero hook Expo useFocusEffect e port di navigazione/storage/crypto controllati. A→B→A, gruppo, focus sovrapposto, JWT e unmount verificati separatamente dal rendererRN/dispositivo, rinviato dal PM. Pagina1676righe: bootstrap/sync e comandi sono ancora da estrarre; build/export e integrazione della tranche ancora richiesti.

## Proprietari runtime live web — 26 novembre, verificato

Tranche verificata fd37f487: build pulito56route3.25/18MiB; quality868+7skip/75script/149floor,7contratti journal,6browser React/StrictMode e24autenticati desktop/mobile PASS.2match per2flussi finalizzati, cleanup Dev verificati. Il resto del codice Expo/packages è identico aDev0093bb65; nessun export/APK/migrazione. Confronto sullo stesso Dev: renderer1213→658righe, senza comprimere la presentazione. Profilo529 e tavolo713 sono già sotto800; native1948 resta da chiudere. Il collaudo immagini/dispositivi è separato e rinviato dal PM. Questa verifica completa la nota di build/browser pendenti sotto.

Il renderer è sceso a658righe non vuote e compone i controller senza SDK, richieste o accesso diretto al journal persistente. Restano UI, dialoghi, drag/danno, roulette e timer di presentazione. Un gate top-level impedisce la reintroduzione di trasporti/storage privati; il grafo verifica confini e cicli.

| Proprietario | Responsabilità | Dimensione non vuota |
| --- | --- | ---: |
| `lib/web-live-session-journal.ts` | Snapshot unico; queue, undo/redo, intenti terminali, ACK e persistenza account/gruppo tramite adapter esistente |161|
| `hooks/use-web-live-journal.ts` | Durata del proprietario e osservazione React con useSyncExternalStore, senza stato/ref paralleli |13|
| `hooks/use-web-live-session.ts` | Bootstrap, sync/recovery, Realtime, timer sync, listener rete/background e telemetria |347|
| `hooks/use-web-live-round-commands.ts` | Start/rematch, validazione partecipanti, risultato e annullamento tramite slot dello stesso scope |197|

Gli altri controller ricevono snapshot e azioni tipizzate, mai refs del journal. I port di presentazione sono callback specifici; il controller non importa il renderer. Nessun singleton privato, nuovo package, nuovo formato storage o SQL. Lo snapshot mantiene identità finché non cambia e non notifica una persistenza senza cambiamenti di stato. Il gate dei trasporti è distinto dall'accesso alla sola preferenza onboarding, ancora locale al renderer.

Le transizioni di stato e la persistenza sono coperte da7contratti con adapter storage effettivo: undo/redo e ID operazioni, append durante ACK, writer scaduto, bytes corrotti, notifiche/cleanup, finalizzazione ripristinata e round pendente non sostituibile.6browser React reali in development/StrictMode PASS su A→B→A, gruppo, unmount e aggiornamenti della vista. Il codice del motore viene chiamato direttamente, senza replicarlo nei test.

Estrazione runtime da3c2d6a55:28statement confrontati con AST canonico, adattando soltanto getter durata, callback remoti e azioni pubbliche di slot/dismissal. Estrazione round da8ba43885:5statement e RNG sicuro confrontati, sostituendo il solo setter completamento con callback tipizzato. L'owner journal è una riscrittura della gestione privata, non dichiarata estrazione AST identica: aggiunge ACK su prefisso e impedisce start/resume sopra un round pendente. Qualityroot868+7skip/75script/149floor PASS sul codice applicativo; build e collaudi autenticati dell'intera tranche ancora richiesti. Il target nativo e il punto6 complessivo restano aperti.

## Durata comandi live web — 26 novembre, verifica in corso

Verificato su5860d4f4: buildweb56route,3.25/18MiB;6browser nuovi e18regressioni consolidate PASS (desktop/mobile,4giocatori/2client, offline/risposta persa/recap/fullscreen e cambio reale account).2match per2flussi, cleanup confermati. Qualityroot861+7skip/75script/149floor e4testSDK PASS. Resta aperta la separazione dei proprietari del journal/controller; questa tranche protegge le operazioni prima del loro spostamento. Catalogo precedente integrato Devbcb7e5a0 viaPR274, albero identico a21be5836.

La barriera preliminare all'estrazione del journal/session controller usa i lease esistenti di `useCommandScope`: slot distinti per comando UI, sync, bootstrap, refresh e telemetria. La chiusura account/gruppo annulla il trasporto e invalida gli ACK. `lib/web-live-command-client.ts` acquisisce una sessione SDK limitata nel tempo, verifica actor e cattura il JWT; il client isolato non adotta login successivi. Le richieste includono deadline15s sul body, non soltanto sugli header. L'avvio offline resta locale e non acquisisce un client Auth. Notifica legacy post-finalizzazione mantiene endpoint/payload, usa il bearer del comando e limite5s.

La subscription partita ha anche un flag di apertura, disattivato prima della rimozione: un evento tardivo dello stesso game non passa soltanto perché l'account è ancora identico. Continuazioni foreground/online non iniziano sync dopo cleanup. Le refs del journal rimangono per ora nel renderer: questa protezione è distinta dalla successiva separazione dei proprietari, ancora obbligatoria. Baseline ROSSA Back su validazione start;4test SDK e qualityroot861/149floor PASS. Browser e build di questa tranche ancora richiesti.

## Catalogo tracker web — 26 novembre

Verifica completata: buildweb pulito c8341cc7,56route e3.25/18MiB.10browser autenticati desktop/mobile PASS (Back su entrambe le query iniziali, cambio reale account, cold-error/retry, rinnovo JWT con ACK osservato sul vero SDK). Altri8flussi critici PASS:4giocatori/2client, offline, risposta di finalizzazione persa, recap e ownership fullscreen;2match per2flussi, cleanup verificato. Query e proiezioni Expo invariate; nessuna nuova APK. Aggiorna la nota di verifica pendente sottostante, senza chiudere il write-side.

La route play compone Auth, lingua, loader/retry e WebLiveGame senza accesso SDK. `useWebLiveCatalog` possiede snapshot account/gruppo, richiesta singola e subscription; `lib/web-live-catalog-read.ts` possiede query e proiezione già esistenti. Usa i lease di `useCommandScope`, deadline condivisa15s e AbortSignal su ogni query; il servizio termina anche le richieste sorelle nel proprio finally. Nessun nuovo stato globale o dipendenza.

Cambio account/gruppo nasconde immediatamente snapshot precedenti; layout cleanup annulla i job. L'ACK controlla la validità anche nel setter React. Rinnovo JWT dello stesso account conserva owner e draft; errori, arena vuota o membership assente durante refresh conservano un READY già acquisito per evitare l'espulsione di una partita attiva. Il primo caricamento conserva errore/retry e redirect membership precedenti. I comandi/journal del renderer rimangono una responsabilità distinta ancora da completare.

Estrazione meccanica86d8afc8:8statement confrontati via AST. Baseline reale ROSSA Back:1lettura groups,0annullamenti; successivi check funzionali da registrare. Qualityroot857+7skip/75script/149floor PASS, senza riduzione delle soglie.

Tranche piattaforma nativa integrata Dev0042cdb6 viaPR273: albero identico ae18f30d2, exportAndroid+iOS Dev PASS9.36/12MiB. Questo aggiornamento supera le note di integrazione ancora richiesta sotto.

## Risorse piattaforma native — 26 novembre

`useNativeLiveConnectivity` possiede NetInfo, AppState e un intervallo10s. La pagina conserva il journal e fornisce soltanto getter/comandi tipizzati: nessun ref mutabile privato attraversa il confine finale. I callback leggono i port aggiornati al commit, ma il lease catturato dall'effect impedisce a eventi del vecchio epoch di invocare comandi del nuovo. Cleanup prima disattiva il proprietario, poi rimuove listener/intervallo; cancella il timer sync solo se non appartiene a un epoch successivo. Lettura NetInfo singola pendente, rejection gestita e nessuna prosecuzione dopo unmount/cambioaccount. La telemetria usa il clientSDK con JWT catturato, senza leggere la sessione globale.

Estrazione901c0336 conserva tre statement daed3adfe5; fix successivo separato. ROSSO sul vero hook React: completamento readNetInfo dopo unmount invoca ancora sync/resume/retry.36browser consolidati desktop/mobile PASS, inclusi8nuovi (cleanup, cambioaccount, single-flight e JWT rinnovato); quality623native/857web e140/149floor PASS. Controller66/pagina1948nonempty; dimensione e ownership complessiva del runtime rimangono aperte. Export e integrazione finale della tranche da registrare, nessun collaudo dispositivo/immagini.

Import membri precedente integrato Dev e9b919d4, albero identico aed3adfe5 ed exportAndroid/iOS Dev PASS (Android9.36MiB). NessunaAPK nuova.

## Setup: import membri — 26 novembre

`useLiveSetupMemberSync` possiede avanzamento, richiesta corrente e retry del catalogo dopo import confermato. Estrazione4239bd45: quattro statement conservati da7aad1a33 con confronto AST, prima del fix. Il job vive nell'epoch account/gruppo; layout cleanup azzera UI e interrompe il trasporto. Slot sincrono per target esclude tap doppi, ogni finally rilascia soltanto il proprio job. I rinnovi JWT dello stesso account conservano la richiesta in corso.

Il servizio Archidekt accetta opzionalmente un comando con bearer catturato e AbortSignal. Questo consumer possiede il proprio slot e non adotta una vecchia Promise nel pending globale; i chiamanti legacy conservano il coalescing precedente. Controllo di cancellazione prima del POST e prima del refresh; una richiesta già accettata sul server può completare, ma non popola il nuovo owner. Retry refresh-only conserva conteggi e riferimento dell'import parziale, senza ripetere il POST.

Owner96/pagina1991righe non vuote. ROSSO su React reale: cambioA→B lascia progressA visibile.28browser consolidati PASS inclusi8nuovi (scope, token renewal, abort unmount, doppio tap, refresh retry); quality623native/857web con3/7skip,140/149floor immutati. Export e integrazione di questa tranche ancora da registrare; non certifica altri consumer Archidekt o il renderer React Native/dispositivo completo.

Round condiviso precedente integrato Dev246a89e7: albero identico a7aad1a33, buildweb ed exportAndroid+iOS Dev stessoSHA PASS, budget3.24web/9.36nativeMiB.8browser autenticati con4giocatori/2client PASS, esattamente2match per2flussi finalizzati e cleanup Dev verificati. NessunaAPK nuova.

## Round condiviso — 25 novembre, verifica funzionale in corso

`packages/domain/live-game-round.ts` possiede la costruzione di uno stato nuovo per avvio/rivincita. Riceve soltanto identità, timestamp, RNG, configurazione e metadati dei posti; ricrea i giocatori tramite il motore condiviso e non trasferisce counters, danni, eliminazioni o log dalla partita precedente. Tre copie produttive sono state rimosse. I moduli `lib/live-game-round` web/Expo offrono lo stesso contratto senza cambiare il barrel legacy: il test degli export installati rimane identico. Nessun clock/RNG ambientale nel dominio.

Contratto unico eseguito da entrambi gli adapter per2/4/6posti misti user/guest, input non mutato e nessun alias fra round. Nuovi floor100 portano web149/native140 senza abbassare soglie. Quality857web/620native (7/3skip) PASS; build/export e wizard completo restano da verificare. Entrypoint web1163/native2053nonempty: diminuzione dovuta alla rimozione di tre costruttori, non chiusura del refactor o degli800target. I comandi continuano a possedere journal, permessi, feedback e trasporti nei rispettivi owner; nessuna regola IO è entrata nel dominio.

La tranche precedente lifecycle/journal/setup è integrata suDev703bd2a0 con albero identico af48176e9: quality616nativi/853web,28browser React e exportAndroid+iOS Dev verificati su f48176e9; Android9.36/12MiB. I risultati di quella tranche non certificano i nuovi consumer round prima dei loro controlli finali.

## ACK archivio nativo — 25 novembre

Il replay non salva più una copia completa dell'outbox letta prima di una richiesta di rete. `acknowledgeLiveGameOutboxItem`, nell'owner storage, rilegge l'archivio dentro la coda per account e confronta ID/snapshot dell'elemento inviato. Sostituisce/rimuove solo quella voce. Archivio revisionato o rimosso: nessuna scrittura, replay fermato e stato corrente restituito; altre partite aggiunte mentre il server risponde restano intatte. Il read/compare/write è serializzato insieme ad archiviazione/clear, senza tenere il lock durante la rete. Non promette transazioni fra processi OS distinti o rollback server: i comandi remoti già accettati restano idempotenti al retry.

Due regressioni sullo storage reale con adapter AsyncStorage in memoria perdevano i dati prima della correzione; quattro casi finali coprono aggiunta, revisione stesso ID, clear volontario e due replay concorrenti. QualityExpo614+3skip/139floor PASS, nessuna soglia precedente ridotta. Verifica finale con Dev/logout e bundle ancora separata.

## Setup nativo — 25 novembre

`useNativeLiveSetup` possiede draft (posti, vite, layout, deck selezionati), proiezione del catalogo, preload e ripristino persistito. Non riceve una collezione di setter dalla pagina: crea lo stato e ne governa il reset per account/gruppo. L'estrazione77ca8717 conserva24statement da095eb14e; il fix successivo lega storage e lookup a un job dell'epoch, valida contro il catalogo corrente, cancella il trasporto al cambio scope/unmount e applica deadline8s. Il rinnovo JWT conserva il draft. La proiezione pura `arena-deck-option` mantiene il re-export del componente per i consumer esistenti.

Pagina nativa2111righe non vuote, setup201 e replay53: il target dimensionale della pagina rimane aperto. Prova ROSSA sul blocco precedente: B rimane fermo dietro la lettura A (1read invece di2). Matrice finale28browser React reali desktop/mobile PASS, quality610nativi e853web (3/7skip rispettivamente; SQL opzionali non configurate),139/148floor invariati e71script. Il fixture setup risiede in Expo per essere compilato con gli alias nativi; il driver Playwright lo carica col bundler reale. Nessuna esclusione TS/Knip o nuova dipendenza. Non equivale a un collaudo su dispositivo o all'esecuzione del renderer React Native completo.

## Lifecycle sync nativo — 25 novembre

Comandi start/end/discard/rematch: lo stesso owner espone uno slot sincrono per l'epoch, rilasciato per identità. Un finally vecchio non libera il comando di un nuovo account. I consumer controllano la lease dopo lookup/setup/journal/archivio e prima di feedback, navigazione e nuovo sync. Il busy lookup usa il client con JWT catturato. Le scritture account-specifiche già partite possono completare, ma non modificano lo stato del nuovo owner. Verifica aggiuntiva: sei regressioni su handler produttivi estratti dal parser TypeScript falliscono sul commit precedente; otto casi finali e16 browser React verdi. QualityExpo608+3skip,139floor. Questo completa il blocco di guard asincrone dei quattro comandi, non il refactor dimensionale o il collaudo fisico della pagina.

`useLiveGameCommandScope` possiede l'epoch account/gruppo e il cleanup al commit React. Il rinnovo della sessione dello stesso account aggiorna il token disponibile senza sostituire l'epoch. `createLiveGameCommandClient` lega ogni comando a un bearer catturato usando l'opzione pubblica accessToken dell'SDK installato: una nuova sessione sul client globale non cambia l'identità di un comando già partito. Nessuna sessione viene persistita o rinnovata da questi client; i servizi non usano il loro modulo Auth.

`live-game-outbox-replay` possiede il replay dell'archivio account-specifico: creazione, batch, finalizzazione/cancellazione e ACK persistiti. Ogni await è seguito da un controllo di appartenenza prima di aggiornare UI, proseguire o confermare l'elemento. Le notifiche usano il bearer del comando. Una richiesta già accettata dal server non è annullata: un ACK arrivato dopo cambio scope lascia il comando nel journal per il replay idempotente successivo.

La pagina conserva bootstrap, sync e Realtime, ora protetti dall'epoch e dall'ID partita. Il cambio account/gruppo azzera subito refs/UI locali e distacca i job vecchi; il loro finally non libera slot dei job nuovi. Le scritture locali già accodate restano legate all'account originario. Restano separatamente aperti i comandi di avvio/chiusura/scarto/rematch e la riduzione dimensionale della pagina. Prove: 13 test servizio/client e6 casi browser sul vero hook React/SDK; quality600 nativi e857 web, nessun vecchio floor ridotto. Nessuna certificazione dispositivo o chiusura globale del punto6.

Versione candidata 9.3.0; base Dev bac40b9c. Documento di lavoro: **refactoring delle schermate parziale**, non attestazione di completamento del punto6.

## Stato corrente — 20 novembre

| Target | Righe non vuote | Stato |
|---|---:|---|
| Profilo web |529|I/O privato delegato agli owner; tranche comandi verificata80/80 browser |
| Tavolo web |713|Report/roster verificati; storico189/share220/export148, scope/apertura in verifica; refactor restante congelato per candidato testabile |
| Live web |1191|Lifecycle/sync e finalizzazione ancora da completare |
| Live native |2227|Ownership sessione/outbox/setup/finalizzazione ancora da completare |

Profilo7b00ea55: quality772+3skip/71script/142floor, clean56route build/3.22MiB e80browser desktop/mobile PASS, cleanup Dev verificato. Ramo export web senza consumer eliminato, API export consumata da Expo preservata. Il gate sicurezza verifica chiamate autenticate negli owner e vieta trasporto privato diretto nella route. Le prove11d e gli altri tre target rimangono aperti; il solo target dimensionale del profilo non chiude il punto6.

## Confini già introdotti

Manual match writes: `packages/domain/arena-match-write.ts` builds the common typed header/participant snapshot and localized failure copy. `packages/data/arena-match-write.ts` owns one actor-bound RPC, a 15-second deadline, cancellation and exact UUID acknowledgement. Each platform supplies its own installed SDK adapter. `hooks/use-arena-match-write.ts` owns web request identity and command leases; `expo/hooks/use-arena-match-write.ts` owns native transactions, and `use-arena-match-form-command.ts` owns native form cancellation and feedback. Create/edit no longer issue separate header/participant writes or duplicate notification HTTP calls. Existing server triggers own notifications and guest timestamps transactionally. Form drafts/presentation extraction and broader native catalog lifecycle remain separate pending work; this checkpoint does not close point6.

App26028392: clean web/Android/iOS exports and56 real Dev API/browser cases PASS; another6 web cases verify committed-response-loss replay and form-close cancellation/reopen. `tests/e2e/arena-match-native-owners.spec.ts` bundles the actual native command/form hooks with native React19.2.3 and ReactDOM using the installed Vitest toolchain; only SDK and RNG boundaries are supplied by the fixture. Eight browser cases prove duplicate suppression, retry identity, fresh identity after success/reopening, cancellation on close/account/unmount, A→B→A and discarded late feedback. These are functional hook lifetime checks, not physical-device or visual-parity certification.

`packages/domain` contiene un'unica implementazione di win rate, identità partecipanti e visibilità ranking. Web e mobile mantengono adapter ai percorsi precedenti. Nessuna dipendenza React/Next/Expo/Supabase/storage nel dominio. Il controllo AST `verify-domain-boundaries.mjs` rifiuta import esterni, accesso a globali di piattaforma e cicli; entrambi i quality lo invocano.

Coverage: mantenute le soglie dei vecchi adapter e aggiunte le stesse soglie alle implementazioni condivise. Il mobile raccoglie esplicitamente coverage dei file esterni tramite percorso assoluto e allowExternal; senza questa configurazione Vitest ometteva i file e il ratchet ha correttamente fallito. Non sono state abbassate soglie.

## Proprietari attuali e destinazione

Candidatec3b3102e verified: web857+3skip/71scripts/148coverage floors; Expo579/137floors; clean web56routes/3.24MiB and Android/iOS exports9.34MiB on the same code SHA.68core+10live+2admin=80/80 functional browser checks PASS, all Dev cleanup verified. Live includes four participants/two clients, recovery and exactly two finalized matches for two flows; admin covers filters/CSV/denied member access. Both export draft regressions pass desktop/mobile. Local Dev-backed preview is available at127.0.0.1:3105; no remote Dev deploy, native installable build or physical/visual certification is claimed. See `DEV26_9.3.0_TEST_CANDIDATE.md`. Further extraction is frozen for the PM's testable-candidate priority; original point6/11d remains open.

History and browser sharing: `arena-history-panel.tsx` renders existing rows/pagination/actions without private I/O; creation is an explicit parent callback, preserving click-time timestamp and action order without pulling a clock runtime into presentation. `use-arena-sharing.ts` owns existing invitation/statistics/match browser sharing functions, consuming report/history models without private reads. `use-arena-session-export.ts` owns day grouping/expansion, complete-export query composition and the intro draft. Its command epoch is account/group/history-scope bound; openings cancel old share leases, context transitions mask and clear private drafts, and pending browser share replies cannot close or report on a newer opening. Browser share/clipboard APIs cannot cancel an already launched OS operation; cancellation discards stale completion and prevents subsequent fallback/copy/feedback. The existing complete-day query still owns SDK cancellation. An actual pre-fix A→B→A case onac0e9e4c showed the old intro/modal restored; initial textbox selector timeout was a fixture issue, not product failure evidence. Final quality/build/browser verification is pending. No further extraction is required before the PM's newly prioritized testable candidate; full point6 remains open.

Report/rosterac0e9e4c verified: quality857+3skip/71scripts/148coverage floors, clean56route web build/3.24MiB and52/52 desktop/mobile report/membership/catalog/guest cases PASS in2.8min with verified Dev cleanup. Root1169/controller143/player presentation177/roster82 nonempty lines. No native executable/schema/dependency change; no visual or physical-device certification. Fetched Dev has zero commits missing from the candidate; PR241 remains a draft, not merged into Dev.

Report scope and roster: `hooks/use-arena-reports.ts` owns period/bracket state and report query/projections through two hooks composed at the existing positions, retaining history-before-analytics initialization and parent lifetime for sort/provisional/award selections. It reuses the existing analytics request owner. `lib/types/arena-player-report.ts` is the unchanged view contract. `arena-player-report.tsx` renders the leaderboard and its existing private guest-delete button; `arena-member-roster.tsx` renders registered membership and delegates direct invitation to the existing container. The roster and guest directory remain siblings outside report error/loading gates. Twenty-three statements, three ranking helpers and both JSX trees were mechanically preserved against8841f44c; only status/totalMatches/userId projection changed. Final quality/build/browser verification is pending.

Report presentation: `arena-awards-panel.tsx`, `arena-deck-rankings-panel.tsx` and `arena-meta-panel.tsx` render three distinct tabs from typed report data and effective loading/error/retry status. `ArenaDataStatusProps` exposes the unchanged status contract. Loading, permissions and shared period/bracket/sort/provisional/view state keep their current parent lifetime in this mechanical tranche; no local state was moved into a component that could reset on parent loading. Existing DeckImage and EDHREC badge containers retain their I/O and are explicit delegates of the boundary gate. The panels themselves own no SDK, query or subscription. Full JSX was copied againstc9f80e0b, normalizing only the three effective status expressions. A two-viewport functional baseline covers retry, neutral draws, provisional visibility and award view switching; final post-extraction verification is pending.

Report panelsfaa77b42 verified: quality857+3skip/71scripts/148coverage floors, clean56route build/3.24MiB and36/36 desktop/mobile report/catalog/recap/guest cases PASS with verified Dev cleanup. The same pre/post report scenario preserves error/retry, neutral draws, provisional toggling across tab changes, deck/player award switching and color metadata. No visual comparison or physical-device certification; no new native executable change.

Active discovery: `hooks/use-arena-active-game.ts` owns the per-account/group/admin result, one pending lookup and the focus/visibility listeners. The epoch masks previous IDs synchronously, guards late updates and aborts all SDK stages within a shared15-second deadline. `fetchActiveLiveGame` accepts the same signal throughout participation, authoritative-game and creator fallback queries, and stops between awaits after cancellation. Existing active/non-eliminated participation authority and eliminated-host fallback semantics remain unchanged. The route no longer imports SDK/private transport services or issues network calls; both profile and arena composition are protected by AST/security gates. A pre-fix real browser case observed two concurrent participation reads at entry; final cancellation/overlap verification is pending at this checkpoint.

Active discovery0cc3a577 verified: quality857+3skip/71scripts/148coverage floors, clean56route build/3.24MiB and38/38 desktop/mobile discovery/catalog/details/save cases PASS, with verified Dev cleanup. Six discovery cases prove one live pending read, Back/account cancellation, no extra network fetch across overlapping focus/visibility events and no read after unmount. The fetch counter observes only the network boundary, and a visible document plus two animation frames establish the event-processing boundary. No native executable change or visual/device certification.

Historical details: `hooks/use-arena-match-details.ts` owns the private opening snapshot, optional legacy request, cancellation/deadline and guarded response/loading state. Its epoch binds actor/group/admin; each opening has a serial, so closure/reopening and A→B→A cannot revive previous state. `fetchLiveGameByMatchId` accepts a captured group and SDK AbortSignal while preserving existing unscoped-call compatibility. The owner adds a15-second deadline. Current tracking>=3 uses the match snapshot without another lookup; legacy failures retain the existing historical fallback. `arena-match-details-dialog.tsx` presents the model and delegates only the image container. A real pre-fix browser case proved Close left one request active; final browser verification remains pending at this checkpoint.

Details393c650e verified: quality851+3skip/71scripts/148coverage floors, clean56route build/3.24MiB and42/42 desktop/mobile match cases PASS, including12detail lifecycle cases; Dev cleanup verified. The committed-response-loss test now asserts HTTP, persistent data, retry availability and form closure: the existing single-toast queue can replace transient command feedback with the transactional match-completed notification. Diagnostics confirmed two completed replies and a closed form while that notification was visible; no persistence defect was inferred from a missing toast. No application patch, timeout increase or click retry was used to hide that test assumption.

`hooks/use-arena-match-editor.ts` owns the historical match snapshot, winner/draw/date/notes, participant identity/deck/search state, historical-user options, owner-only replacement validation, opening and atomic save. `lib/types/arena-match.ts` supplies the unchanged web view contract. `components/arena/arena-match-edit-dialog.tsx` presents that model and delegates only occasional-deck/image containers. The route composes the editor and supplies shared catalog/enrichment/invalidation callbacks. Seventeen copied statements, view types and full JSX were compared againstef85de25, with only actor/type spelling normalized. A positive baseline confirms notes can be saved without inventing unknown dates or changing participant identities; the fixture uses the existing all-time mode because a current-season report excludes undated matches.

Editorbb27c2b0 verified: quality848+3skip/71scripts/148coverage floors, clean56route build/3.24MiB and34/34 desktop/mobile match/guest cases PASS with verified Dev cleanup. Positive unknown-date edits retain participant identities; rollback, context/form cancellation, retry identity and guest recovery remain green. No native executable change or visual/physical-device certification.

`hooks/use-arena-match-creation.ts` owns the creation draft, participant selection/default deck, validation, opening/reset and coordination with the scoped atomic writer. It receives catalog lookup/enrichment/invalidation callbacks and does not own catalog reads or subscriptions. `components/arena/arena-match-create-dialog.tsx` renders that typed model; only the existing occasional-deck and image containers own their own I/O. The route supplies shared catalog data, composes the dialog and connects guest/occasional-deck results. The edit draft remains a separate pending extraction. Fifteen statements and the creation JSX were compared against439ef34f; only actor/type names were normalized, with no new UI behavior.

Creation9f873e8f: quality848+3skip/71scripts/148coverage floors, clean56route build/3.24MiB and66/66 desktop/mobile guest/match cases PASS with verified Dev cleanup. Includes close/reopen, account/navigation cancellation, duplicate suppression, rollback, committed-response-loss retry with one match/two participants, guest CRUD and partial-creation recovery. Native executable sources remain identical to26028392; its Android/iOS exports stand without another web-only export cycle. No visual or physical-device certification is claimed.

| Proprietario attuale | Responsabilità da separare | Confine desiderato |
|---|---|---|
| app/table/[id]/page.tsx | catalogo/membership, match editor, storico, analytics, inviti | controller per feature e route compositiva |
| app/profile/page.tsx | ricerca/import carte, catalogo mazzi, editing, premi, analytics | servizi ricerca/import, controller collezione, pannelli |
| components/live-game/web-live-game.tsx | setup, journal, sync, lifecycle, dialoghi, finalizzazione | controller lifecycle/sync, UI tavolo e dialoghi |
| expo/app/table/[id]/play.tsx | stato locale, outbox, listener, setup, finalizzazione e rivincita | controller equivalenti con adapter nativi |

Le estrazioni sono parziali e non soddisfano ancora i quattro target dimensionali. Non trasferire ogni riga in un unico useController: ogni query/subscription/journal deve avere un proprietario unico con cleanup e contratto documentati.

## Punti di manutenzione già unificati

- Regola win rate: packages/domain/win-rate.ts, usata da entrambi i client.
- Identità utente/ospite: packages/domain/participant-keys.ts.
- Soglia provvisoria e filtro: packages/domain/deck-ranking-visibility.ts.

Restano da dimostrare i percorsi recap, errore sync e setup richiesti da11d, i lifecycle account/gruppo e i limiti dimensionali delle quattro schermate. Non dichiarare completato DEV26-11/12 con il solo dominio comune.

## Confini aggiunti durante il rafforzamento sync

`packages/domain/live-game-sync-presentation.ts` possiede gli stati e i conteggi condivisi, la classificazione degli errori di autenticazione e le istruzioni IT/EN. Il cambio di significato di un errore sync ha ora un punto comune ai client, coperto dalle rispettive suite. `WebSyncBadge` possiede esclusivamente i timer di visibilità/annuncio e la presentazione; non accede a Supabase o al journal. L'adapter storage web delega la validazione al contratto separato e conserva tipi di compatibilità. Il writer nativo serializza le scritture e preserva gli errori per i chiamanti che richiedono durabilità; il controller resta proprietario della catena e della sessione.

Questi sono confini preparatori necessari a DEV26-05. Non sostituiscono la scomposizione dei quattro target, l'audit dei lifecycle o le prove di manutenzione11d. Nessuna riduzione globale delle responsabilità delle quattro schermate è ancora certificata.

## Baseline strutturale misurata (AST)

| Target | Righe non vuote | useState | useEffect |
|---|---:|---:|---:|
| Tavolo web |4159|75|13|
| Profilo web |3555|63|10|
| Partita web |1718|43|15|
| Partita mobile |2140|37|12|

Inventario dettagliato in artifacts/dev26/architecture-before.json (locale ignorato). Il successivo step profilo estrae richieste/contratti e rimuove scansioni raw e fallback; `use-profile-metrics`, i moduli condivisi `profile-catalog-*` e le API admin possiedono ora questi confini. Questo avanzamento non costituisce ancora la misura dopo e le prove11d dell'intero refactoring: tavolo e schermate partita restano da scomporre. Le verifiche aggiornate sono nella checklist e in DEV26_ANALYTICS.md; i vecchi conteggi394web/352mobile rappresentano solo la baseline storica.

Misura intermedia dopo profilo (AST, artifact `architecture-after-profile.json`): tavolo4159righe/75state/13effect; profilo3483/63/11; partita web1745/45/14; partita native2227/40/13. I nuovi controlli di sicurezza hanno aggiunto stato nelle partite: non c'è ancora la riduzione strutturale richiesta dal punto6. Queste cifre sono una diagnosi, non una certificazione di11d.

Il raggruppamento UTC dei giorni arena passa a `packages/domain/arena-session.ts`, con soli re-export compatibili web/native. Estrazione meccanica: conservate soglia08:00UTC e condizione del giorno precedente presente, inclusi i test del caso isolato. Lo step storico successivo deve distinguere quel contratto dalla vecchia funzione di semplice shift: non usare range08:00–08:00 come sostituto del raggruppamento condizionale.


## Native history and catalog ownership checkpoint

`expo/hooks/use-arena-history.ts` owns versioned history requests, parent-context cancellation, revision/cursor continuity, explicit cached/error/loading states and native page accumulation. `useArena` coordinates metadata/cache writes and supplies legacy cache rows without treating them as complete reports. Context keys mask old metadata before effects; late reads and subscription replies cannot overwrite the new account/group. An explicit metadata error replaces an indefinite loader. `expo/hooks/use-arena-day-export.ts` owns complete-day preparation and cancellation; export selection captures account/group/day/period and intro together, with an acknowledgement scoped to the selection ID. Presentation components receive counts/status/callbacks and do not create queries or subscriptions. The legacy raw native match reader was removed.

Native conformance tests execute the same shared query/serialization contract as web. Additional owner tests cover cached counts, late group replies, account masking before effects, superseded requests, duplicate load-more presses, metadata failure, export cancellation and null-date editing/sharing. These are controller/component tests, not a physical-device certification. Native history remains an all-time traversal with explicit partial-page counts; server-side period filtering, full catalog traversal, aggregate/fallback invalidation and final device checks remain unfinished. The four large entrypoints still do not satisfy the final size/ownership gates.


## Arena settings editor: mechanical boundary

`components/arena/arena-settings-editor.tsx` owns the opening snapshot, six local state cells, metadata write, conditional season command, feedback and modal presentation. The route retains only the open flag, passes the existing season reload command and applies the returned metadata. This is a feature container with SDK access, not a presentational component. Existing authorization remains server-side; the existing trigger visibility is unchanged.

The extraction preserves markup, classes, draft defaults, trim semantics and the metadata→season→reload sequence. Browser characterization against the preceding built candidate passed desktop/mobile (2/2): cancel discards drafts, empty name disables saving, month dropdown works, rejected metadata leaves the editor open and never invokes season mutation, success targets the current group and applies trimmed fields. Network writes are intercepted; these checks do not certify database permissions. The rebuilt extracted candidate must pass the same checks before this boundary is considered verified.

Remaining pre-existing risks are explicitly separate from this mechanical commit: metadata and season writes are not atomic, and late editor completion is not yet context guarded. This slice does not close DEV26-11/12 or establish the four entrypoint size gates.


The extracted candidate8a699662 passed the same desktop/mobile browser characterization (2/2), a clean web production build (56routes), full web quality (690+7skip;58script;126ratchet files). Optional SQL fixture payloads were absent in this quality invocation; final checks must supply all three. ESLint and Playwright must run sequentially because Playwright recreates test-results.

The following behavior fix is separate: the editor owns one cancellable command at a time, a15second transport deadline per write and a guarded continuation chain. Closing or unmounting aborts transport and suppresses subsequent commands/feedback. The route keys opening by account/group, masks an old editor immediately and only applies returned fields to the same group. Cancellation does not roll back a server-committed write; the old two-command save is still not atomic. Browser red proof on8a699662: cancellation left the pending PATCH signal active. Cancel/reopen and SPA navigation/back regression checks target the actual React editor with interception only at the network boundary.


## Confini automatici delle feature (11c)

`scripts/verify-feature-boundaries.mjs` integra il controllo del dominio nei quality web e native. Usa AST TypeScript e resolver del client effettivo: controlla tutti i moduli data, i quattro entrypoint obbligatori, la schermata tavolo native e i controller/pannelli estratti elencati nel manifesto `featureOwners`. Le nuove feature devono estendere quel manifesto. Risolve anche barrel, import dinamici statici e require; rifiuta accessi a moduli calcolati. Il grafo runtime raggiungibile deve essere aciclico, senza runtime Next nel native o Expo/React Native nel web. Le dipendenze locali web→UI native e native→UI web sono vietate; adapter legacy isomorfici in expo/lib rimangono possibili soltanto se la loro chiusura non importa runtime native.

I trasporti data possono importare soltanto domain/data, anche per i tipi. La presentazione non può raggiungere SDK Supabase, proprietari del journal o trasporti data attraverso wrapper locali. I type-only import non allocano risorse e non costituiscono archi runtime. La composizione del pannello guest native delega esplicitamente al container immagini `expo/components/deck/deck-image.tsx`, che già possiede caricamento/cache immagini: questa singola frontiera non consente SDK direttamente nel pannello, come prova una regressione. Il ciclo di vita del container immagini rimane distinto da quello delle query guest. Il controllo non analizza internamente i pacchetti npm e non sostituisce gli export/build reali né l'audit lifecycle.

Il primo controllo ha rilevato un ciclo reale web: `deck-collection-analytics → deck-commander-cmc → deck-collection-analytics`. Ora entrambi dipendono da `lib/deck-commander-names`, mentre la normalizzazione testuale vive in `packages/domain/commander-names`. Gli export precedenti restano compatibili. La diversa vecchia normalizzazione native non è stata cambiata incidentalmente. I test condivisi eseguono la regola pura sotto entrambi i resolver; deduplica dei lookup, priorità opzioni, cache e limiti del batch sono verificati separatamente. Nessuna soglia di copertura ridotta dopo l'estrazione.

```mermaid
flowchart TD
  Web[Route web] --> Editor[Container editor impostazioni]
  Web --> WH[Controller storico / analytics / season]
  Editor --> SDK[SDK Supabase]
  WH --> Data[packages/data]
  Data --> Domain[packages/domain]
  Native[Route native] --> NH[Controller native]
  NH --> Data
  UI[Presentazione] --> Domain
```

| Risorsa | Proprietario | Uscita / cambio contesto |
|---|---|---|
| Draft e comando impostazioni web | ArenaSettingsEditor | Abort su chiusura/unmount; guardia continuazioni, deadline15s e invio unico |
| Apertura editor / applicazione metadata | Route tavolo | Key account+gruppo, mascheratura immediata e ack per stesso gruppo |
| Storico web e cursori | useArenaMatchHistory | Abort/epoch; dati mascherati sul cambio scope |
| Statistiche complete e premi season | useArenaAnalytics web/native | Chiavi account/gruppo/periodo/bracket; abort richieste precedenti |
| Season web / foreground | useArenaSeasonContext | Abort e rimozione listener/timer; errore esplicito |
| Storico/cache native | useArenaHistory + coordinamento useArena | Accumulo revisionato, cancellazione e mascheratura contesto |
| Export giorno | useArenaDayExport di piattaforma | Traversal completo, abort e nessun export parziale; dialogo web ancora nella route |
| Catalogo/membership web | Route tavolo (da estrarre) | Lifecycle e traversamento completo ancora da completare |

Misura intermedia della tranche editor, contro01faad78: route3934→3801righe non vuote, useState70→64; editor194righe non vuote con6stati e1cleanup. Il route effect aggiunto per azzerare l'apertura contestuale è intenzionale. Il candidato0fa75a83 ha superato buildweb56route e browser desktop/mobile12/12, inclusi annullamento e navigazione/back con PATCH sospesa e abort osservato. Il limite800rimane ampiamente non raggiunto: il punto6 resta aperto.


## Web tracker display boundary

`hooks/use-web-tracker-display.ts` owns the table ref/size, fullscreen state/listener, orientation entry/restore and ResizeObserver cleanup. It receives only the current record identity/reference plus copy/notification functions; it cannot access Supabase, journal or game commands. `WebLiveGame` consumes that display contract. Mechanical extraction preserves full-record observer dependencies and existing fullscreen timing. Any observer churn or late fullscreen completion fixes require their own regression and behavior commit.

Characterization before extraction on candidatee23efe2e passed the real4player/2client critical flow desktop/mobile2/2: offline recovery, simultaneous commands,401, quota failure, lost finalization response and exactly2saved matches with verified cleanup. Typecheck/lint and the expanded runtime graph gate pass after extraction; build and browser verification remain required. This does not complete game lifecycle/sync separation or prove physical orientation behavior.


Extracted display candidate2c78542d passed its clean56route build and the same real critical flow desktop/mobile2/2, with exactly2saved matches and cleanup verified. A subsequent behavior regression on that built candidate proved observer churn: one life mutation increased created observers1→2 while active remained1. The separate fix binds a stable callback ref to the actual DOM surface and ignores obsolete callbacks after detach. It deliberately does not depend only on record ID, which can be available before a cached game's surface mounts after bootstrap. Browser assertions cover no recreation after mutation, observation after reload and zero live table observers in the recap. Pending fullscreen promises after unmount remain a separate audit item.


Observer fix candidatefb8df020 passed a clean56route build and the instrumented real4player/2client flow desktop/mobile2/2: observer stable on mutation, active after reload/cache recovery and detached in recap. Exactly2matches and fixture cleanup were verified. This is a DOM resource ownership check; pending fullscreen/unmount and full account/group controller lifecycle remain open.


## Fullscreen asynchronous ownership

A browser regression onfb8df020 proved a late completion bug: after pausing and unmounting the tracker, resolving its pending fullscreen request still increased orientation locks1→2. The next behavior fix adds document-scoped opaque display leases, a single pending fullscreen request and guarded continuations. A late rejection cannot notify a departed tracker; a late success restores document fullscreen only when no newer tracker claims display. Late orientation locks release when their owner is gone and no newer owner needs them. The WeakMap contains only a boolean resource lease per Document, never actor/game data. It coordinates one browser-wide resource rather than sharing business state across accounts.

The actual React/browser tests defer fullscreen resolution/rejection at the browser API boundary, pause through the existing UI and assert no new lock/fullscreen/error toast after departure. Their live games use disposable Dev users; authenticated fixture cancellation follows the same policy as normal cancellation. Physical browser/PWA orientation behavior, full account/group reset and all four entrypoint structural targets remain final/open gates.


Fullscreendadecac0 verified: full web quality699+3skip/66script/128ratchet, clean56route build and desktop/mobile browser8/8. Cases include the instrumented critical4player/2client flow, deferred fullscreen success/rejection after pause and remounting a new tracker before old completion. Exactly2matches, authenticated cancellation of disposable pending games and group/Auth fixture cleanup passed. No native build changes or physical certification in this web-only slice.

| Intermediate target after display | Nonempty lines | useState | useEffect |
|---|---:|---:|---:|
| Web table |3801|64|11|
| Web profile |3483|63|11|
| Web game |1653|43|11|
| Native game |2227|40|13|
| Web display hook |156|2|2|

Measured with TypeScript AST; ignored artifact `architecture-after-display.json`. All four entrypoints still exceed800lines. Next extraction owns setup persistence/draft/catalog additions separately from wizard presentation; preserving rematch and sticky wizard layout is mandatory.


## Web setup and wizard extraction

`useWebTrackerSetup` owns the setup draft, nine state cells (including occasional catalog/busy state), existing per-account/group v1 storage, last-deck selection and art preloading. The game controller invokes its persistence command and keeps the existing durability feedback; it owns game creation/journal and does not duplicate setup writes. Rematch reselection uses the same restore command without changing the four-field snapshot or resetting additional UI state. `WebTrackerWizard` renders setup, seats/deck search/layout preview/sticky controls. It receives one feature controller plus scoped context/status/navigation commands, rather than the game/journal controller. The existing `OccasionalDeckForm` remains the authorized HTTP/container owner and is an explicit presentation delegate. Shared tracker view types move to `lib/types/web-tracker` with old component type exports preserved.

This mechanical extraction preserves storage keys, draft initialization, conditional search, occasional-seat guard, classes, labels and action order. Account/group draft reinitialization and stale callbacks require a separate behavior change; moving state is not a claim that those old lifecycle problems are solved. Baseline golden wizard previews2/2 and the real critical/fullscreen8/8 checks passed before extraction; new candidate checks remain required. No native behavior or SQL changes.


Setup extraction checks before build: full web quality699+3skip/66script/128ratchet PASS, runtime graph and8guard regressions PASS. The old static occasional contract was updated to follow the extracted owners while retaining automatic-selection/private-catalog assertions and adding wiring checks. AST: WebLiveGame1653→1270nonempty lines and43→34state cells; setup controller81lines/9state/1effect; wizard345lines/0state/0effect. The entrypoint still exceeds800and game sync/finalization/dialog ownership remains unfinished.


Setup/wizard84ad4a05 verified: clean56route build and browser desktop/mobile10/10, including unchanged pod2–6goldens, real4player/2client recovery/finalization and observer/fullscreen/new-owner cases. Exactly2saved matches and fixture cleanup passed. No golden/tolerance changes. Next shared-domain boundary is the existing single engine in expo/lib/live-game: split models/events/mutations/results, leaving clock/RNG defaults in compatibility adapters. This is still partial point6; WebLiveGame1270and the other targets remain above limits.


## Shared live engine, history and clock boundary

The existing single engine is split into `packages/domain/live-game-types`, `live-game-events`, `live-game-players`, `live-game-mutations`, `live-game-results` and `live-game-state`; the scoped `live-game` facade preserves the public feature contract. Models own the canonical layout variant type, re-exported by the old geometry path. Pure history moves to `packages/domain/live-game-history`. Clock and RNG are required inputs to pure mutations/selection, including recursive group/drain/last-standing calls. `packages/data/live-game-runtime` preserves installed clients' ambient defaults and both platform import paths delegate to it. This is a shared IO adapter, not pure domain logic.

The purity gate now rejects ambient Date construction/Date.now/Math.random; explicit date parsing and injected providers remain valid. The previously shared datetime helper still hid a current-date fallback: its domain input is now explicit and `match-datetime-runtime` retains the existing platform API/defaults, including null-history behavior. Existing clock behavior is preserved rather than silently replacing KO time with mutation time.

A local oracle loads the actual old engine0f40a647 and the extracted implementation under the same controlled clock/RNG.1382comparisons passed across21public functions,26runtime exports,2/4/6players, mutations/recursion/drain/counters/emblems/normalization, history and dates; outputs, ambient call counts and input immutability match. Original source/report remain ignored local QA artifacts, not a second product implementation. Committed deterministic conformance tests execute the same rules under both resolvers; a frozen public API fixture checks compatibility. Typecheckweb,27targeted tests and import gates pass; complete quality, reviewed coverage floors and real build/export/browser checks remain required.


Pre-build verification for the engine extraction: web quality707+3skip/67script and native quality511PASS. Ten new reviewed per-file floors per client preserve the measured extracted implementations; existing floors are unchanged. Ratchets138web/130native PASS. Shared tests cover injected recursive clocks, atomic group/drain versioning, RNG consumption, default compatibility, bounded undo/redo and legacy recovery; the original web API rule tests also execute through the native resolver. Build/export and browser checks still pending at this checkpoint.


## Engine checkpoint752667a1 verified

Web quality707+3skip/67script and native511PASS; expanded ratchets138/130PASS with existing floors unchanged. Clean web56route build and Android/iOS exports PASS; web2.85/18MiB and Android9.32/12MiB budgets PASS. Browser desktop/mobile12/12PASS: unchanged wizard goldens, real4player/2client recovery/finalization, observer/fullscreen/new-owner checks and complete history/null/revision/export. Exactly2matches and fixture cleanup were verified. Engine source modules range8–214nonempty lines; API/defaults are preserved, backed by1382oracle comparisons and shared conformance tests.

This closes the current shared-engine tranche. Point6 and the original plan remain open: four entrypoints still exceed800lines, the complete account/group/sync/journal/finalization owners, profile/table decomposition and final maintenance-path proofs remain required. Physical device checks are deferred to the final candidate per PM. Resume from the sole ledger `.agents/PROJECT_CHECKLIST.md`; worktree/branch and remaining tickets are recorded there. PM requested PC shutdown after closing/saving the current task near the context margin; no further feature tranche starts in this shutdown window.


## Web completed-game presentation (2026-11-18)

`WebCompletedGame` owns recap presentation, the existing rematch confirmation and the slot-sorted previous setup snapshot. The session controller still owns creation, journal/finalization, setup restoration and navigation; the panel receives typed commands. Markup, labels, confirmation and action order are preserved. The reachable recap builder now imports only pure engine functions directly, rather than pulling ambient IO defaults through the compatibility facade; the presentation gate caught that dependency without a new exception.

Before extraction, the built752667a1 critical flow passed desktop/mobile2/2; enhanced characterization also passed2/2 for cancel confirmation and restore/reselect. After a recovered finalize/reload, the wizard opens at its existing first step; the test navigates to step4 before checking restored seats, preserving that behavior. The initial contrary test expectation was corrected without changing the app. Exactly2matches and fixture cleanup passed. Source typecheck/lint/import gate pass; quality/build/export/browser after extraction remain pending.

Intermediate WebLiveGame1270→1192nonempty lines and34→33state cells; panel107lines/one local state. The800line target and full sync/journal/lifecycle decomposition remain open. This extraction does not complete rematch feature08.


Completed-game candidate0ee34b64 verified18-11: full qualityweb707+3skip/67script and native511PASS, ratchets138/130 unchanged. Clean56route build, Android/iOS exports and budgets2.85/18MiB web,9.32/12MiB Android PASS. Browser desktop/mobile10/10PASS including rematch confirmation cancellation, restored setup/reselection, real4player/2client recovery/idempotency, display ownership and unchanged wizard goldens. Exactly2matches and fixture cleanup verified. The remaining original plan/point6 and actual rematch robustness08 remain open; no physical-device certification.

## Profile catalog and enrichment ownership (2026-11-18)

`useProfileCatalog` owns the complete personal/admin catalog traversal, state and request cancellation. It returns a scoped successful load result; the route only schedules enrichment against that result. `useProfileMetadataEnrichment` owns the color/bracket and CMC batch jobs, pause/inflight refs, collection mirror and CMC progress. The route provides its original color resolver explicitly: the similarly named library helper has different image fallbacks/delays and is not silently substituted. `lib/types/profile-deck` holds the existing deck/import-preview view contracts. SDK calls live in the two named containers, not presentation. Both owners join the runtime graph gate.

This commit is mechanical: both enrichment callback bodies match the previous page AST text after line-ending normalization; request routes, batch limits, delay values, write order and updates remain unchanged. Catalog assertion is one compatible typed boundary, with no added runtime validation or unknown-cast chain. Adding stable setter/resolver hook dependencies changes no execution identity. Existing lifecycle defects (background work after navigation/context changes, pause races and loading state across scopes) are follow-up behavior changes, not certified fixed by this extraction.

Before characterization on application1e6839a0 passed desktop/mobile4/4:251decks across250+1pages, failed final page hides the partial collection, retry resets cursor/revision and finds deck251; missing CMC causes one intercepted lookup/PATCH without dropping the collection. Backend Auth is real and disposable; catalog/metadata/write boundaries are mocked, no synthetic deck write reaches Dev. Fixture cleanup verified.

| Target/owner | Nonempty lines | useState | useEffect |
|---|---:|---:|---:|
| Profile before (be401b64) |3480|63|11|
| Profile after extraction |3274|58|9|
| Catalog controller |49|4|1|
| Metadata enrichment controller |165|1|2|

AST artifact: `artifacts/dev26/architecture-profile-catalog.json`. Other targets remain table3801,web game1193,native game2227nonempty lines; all four still exceed800. No completion claim for point6. Web quality721+3skip/67script, ratchet139 unchanged; typecheck/lint/runtime boundaries PASS. Clean build and after-browser characterization remain pending at this checkpoint. Native source/behavior unchanged in this web-only extraction.

Catalog/enrichment327424f9 verified: full web quality721+3skip/67script, ratchet139 PASS; clean56route build and3.18/18MiB budget PASS. After-browser desktop/mobile8/8 passed complete251deck traversal/tailfailure/retry, one CMClookup/PATCH, profile complete metrics/draws and real archive/restore with Axe. Fixture cleanup verified. No native source/SQL/device/distribution changes; lifecycle behavior fixes are a separate next tranche.

## Profile catalog/enrichment lifecycle fixes (2026-11-18)

Three failures were reproduced independently against327424f9 with real mounted pages: retrying a failed final catalog page did not show loading; a pending CMC request stayed alive after SPA navigation; a deferred6000ms metadata idle callback remained queued after leaving. Failed-run fixture cleanup passed. Logs: `profile-lifecycle-red-e2e.log`, `profile-cmc-red-e2e.log`, `profile-idle-red-e2e.log` under artifacts/dev26. These are distinct behavior fixes following the verified mechanical extraction.

Catalog status/decks/completeness are one state tied to an account/admin context token. Committed context owners reject old refresh calls and local updates, including returning to the same account after an intervening context. Layout cleanup aborts the owned traversal before the next screen is interactive. A failed/initial retry shows loading; refreshing an already complete catalog preserves the existing UI while awaiting a full replacement. Admin verification masks prior scope until resolved.

Enrichment now owns the idle scheduler as well as its two job leases. Cleanup on navigation, pause and scope changes cancels queued callbacks and job controllers; replacing a catalog load propagates its abort signal through the chain. Each HTTP request includes body parsing inside a15s deadline; SDK writes use the same deadline/abort owner. The original color resolver accepts the same signal. Guards before and after writes prevent stale acknowledgements from modifying a new collection. An already accepted server write cannot be rolled back by abort.

`delay` accepts optional AbortSignal and clears its timer/listener; `runWhenIdle` returns an idempotent disposer for native idle scheduling and fallback timers, and ignores callbacks delivered after cancellation. Existing call sites which ignore the return value retain their behavior. Unit regressions cover cancellation, completed cleanup and server/nonbrowser use; all prior coverage floors stay unchanged. Background failures terminate optional enrichment rather than producing an unhandled rejection; no new business feature or package is introduced.

AST snapshot `architecture-profile-lifecycle.json`: profile3270nonempty lines/58states/9effects; catalog64lines/1state/1layout effect; enrichment225lines/1state/2layout effects. The four entrypoints still exceed800. Account/admin transition tests for the complete profile and its other commands remain open; this slice does not certify the whole page lifecycle or point6. Typecheck/lint/grafo and full web quality pass; clean build and actual green browser runs are still required at this checkpoint.

Lifecycle47deccc2 verified: web quality725+3skip/67script, ratchet139 unchanged; clean56route build and3.19/18MiB budget PASS. Browserdesktop/mobile12/12PASS with the three reproduced failures now green. Pending CMC and queued idle cases each mount/unmount twice, observe cancellation/no accumulated queue and zero late PATCH; complete251deck traversal/retry, successful CMC enrichment, aggregate metrics and archive/restore+Axe remain green. Fixture cleanup verified. Account/admin transitions beyond this catalog owner and all other profile commands still require their own ownership/tests. No native/SQL/device/distribution changes.

## Profile account credentials extraction (2026-11-18)

`useProfileAccountCredentials` owns seven existing draft/busy/panel states, nickname orchestration and password commands. It is called unconditionally by the route, preserving the old root component lifetime even while AppLoader temporarily replaces the rendered UI. `ProfileAccountPanel` is presentation only, with typed controls and a child slot for existing Archidekt settings. The parent profile directory still persists display names and owns admin nickname edits; Auth SDK calls stay in the named hook owner. No credentials or account state are moved to a singleton. Input styling remains a scoped feature export. Password validation imports the same canonical isStrongPassword implementation previously reached through a UI wrapper.

AST bodies of save-own-nickname, change-password and panel-toggle match the prior page after newline normalization. Header/form markup, labels/classes, validation, reauth/update order and feedback are preserved. Existing credential cancellation/double-submit/account-transition risks are not solved by this mechanical commit; the global Auth reauthentication step needs a separate review before complete lifecycle certification.

Before browser characterization on47deccc2 passed desktop/mobile2/2: nickname failure preserves whitespace draft, successful trim updates header/closes editor; weak/mismatching passwords block submission; failed current-password verification preserves all fields and sends no Auth user update. Auth and profile writes are intercepted, so no password or real nickname changes/email are sent. Disposable fixture cleanup verified.

| Owner | Nonempty lines | State | Effects |
|---|---:|---:|---:|
| Profile before |3270|58|9|
| Profile after |3000|51|8|
| Credential hook |115|7|1|
| Account presentation |206|0|0|

Snapshot: `artifacts/dev26/architecture-profile-account.json`. Runtime gates inventory the hook as a container and the panel as presentation; type-only contracts do not load the Auth SDK into the panel. Full web quality725+3skip/67script and ratchet139 unchanged PASS; typecheck/lint/graphs PASS. Clean build and after-browser checks remain pending. This continues point6 but all four mandatory entrypoints remain above800lines; no native/SQL/device/release change.

Account extractionacca60ab verified: full web quality725+3skip/67script and ratchet139 PASS; clean56route build/3.19MiB budget PASS. Browserdesktop/mobile16/16 passed nickname/password characterization, catalog and job lifecycle, complete aggregates, archive/restore+Axe and existing Archidekt/notification flow. Fixture cleanup verified; all credential/profile write boundaries in the new test are intercepted, with no real password update. Source lifetime and three command bodies are preserved.

Auth follow-up evidence: installed SDK supports current_password, but the official password-security guide says server enforcement is configuration-dependent. Dev-only read-only Docker metadata shows supabase/gotrue:v2.189.0 and no GOTRUE_SECURITY_UPDATE_PASSWORD_REQUIRE_CURRENT_PASSWORD setting. Do not treat sending that property as verification without checking deployed enforcement. Existing signInWithPassword stores a session and broadcasts SIGNED_IN in the installed SDK, so a lifecycle fix must address that side effect, preserve the current-password check and avoid changing global Auth configuration/installed-client compatibility. No auth configuration changed. Sources: https://supabase.com/docs/guides/auth/password-security.md and installed @supabase/auth-js/src/GoTrueClient.ts, lib/types.ts. Current changelog checked: https://supabase.com/changelog.md.

## Password command isolation and lifecycle (2026-11-18)

Two browser failures were reproduced againstacca60ab: leaving the profile did not abort password verification; successful verification replaced the browser session and the update used that new session. Logs: `profile-password-abort-red-e2e.log` and `profile-password-session-red-e2e.log`. Password writes in these cases are intercepted, so fixture passwords are not changed by browser characterization.

`useProfilePasswordChange` owns a draft/status object and an account/email/provider/panel lease. Closing/navigating/changing scope aborts work, masks and clears another account's secrets, prevents old completions/toasts and synchronous duplicate commands. Fields are disabled while saving; ordinary failure retains drafts. The route still invokes the account hook unconditionally. Nickname directory commands are a separate remaining lifecycle boundary.

`lib/profile-password` uses the installed Supabase SDK in a private nonpersistent client with a distinct storage key, no URL detection/auto-refresh or shared browser Auth broadcasts. It verifies the current password and account ID, restores the original session into private memory, verifies its user, and updates under that original JWT. The application session is never replaced by verification. Explicit local logout targets only the temporary verification JWT; SDK dispose releases background resources. A15s deadline/abort guards the operation; a near-expiry original session is rejected instead of privately rotating its refresh token. Cleanup has a separate2s bound and a promise handle; it cannot turn an acknowledged password update into a timeout. Missing verification sessions after the update are recognized through the SDK's AuthSessionMissingError predicate, not treated as a false warning.

The current_password attribute alone is insufficient with deployed enforcement disabled; verification remains explicit. No global Auth configuration, OTP/email flow or dependency was added. On servers requiring nonce reauthentication for old sessions, policy errors remain enforced; deployment must review that configuration rather than silently weaken it. Current Dev v2.189 has recent-reauth unset/defaultfalse. Official deployed-version sources: https://raw.githubusercontent.com/supabase/auth/v2.189.0/internal/api/user.go and https://raw.githubusercontent.com/supabase/auth/v2.189.0/internal/models/user.go show UpdatePassword preserving the caller's session and removing the others.

Thirteen real-SDK/offline-transport unit cases cover target identity, original JWT, wrong credentials, failed restore/update, cancellation with a late response, near expiry, stalled transport, original-token cleanup protection and acknowledged update before slow cleanup. All existing floors remain unchanged; the new service floor records96.15lines/90.9branches/87.5functions/94.91statements. Web quality738+3skip/67script passed before adding this floor.

Live QA command: `E2E_ENV_ROOT=<primary-env-root> node scripts/run-dev26-password-qa.mjs`. It hard-checks Dev/SSH/GoTrue image and password-notification defaults, records its owned fixture before creation, then changes only that disposable user's password. Actual Dev results: original client token unchanged, original refresh still valid, old password rejected/new accepted, READONLY auth.sessions contains only the original session; fixture Auth/profile cleanup verified. No mail is sent and no server settings change. Report and recovery manifest under artifacts/dev26/profile-password-live-*.json contain no credentials or JWTs. Final clean build and green browser runs remain pending at this checkpoint.

Passwordadb11c35 verified: full web quality738+3skip/67script; all139prior ratchets retained, new reviewed service floor brings140PASS. Clean56route build and3.19/18MiB budget PASS. Browserdesktop/mobile20/20PASS: both red regressions now green, pending verification aborts on leaving, successful verification keeps original-cookie fingerprint and uses the original JWT, only temporary JWT is logged out, authenticated reload succeeds; prior account/catalog/metadata/archive/Archidekt checks remain green. Fixture cleanup verified.

The tracked live Auth QA script was rerun on the same commit: actual disposable password change, old credential rejected/new accepted, original client JWT unchanged and refresh valid, READONLY auth.sessions only original remaining; Auth/profile fixture cleanup and pendingfalse manifest verified. No warning: deployed Auth reports an already revoked session as AuthSessionMissingError400, handled by the SDK predicate and a regression. Notifications, require-current-password and recent-reauth are unset/defaultfalse on Dev v2.189; no mail/configuration/production changes. No native/device certification. Remaining profile directory/nickname/import/editor and other mandatory target owners are still open, as is release dependency security.


## Profile nickname directory extraction (2026-11-18)

`useProfileDirectory` owns directory loading, nickname drafts, busy IDs and display-name persistence; `ProfileNicknameDirectory` owns presentation through a narrowed typed contract. `ProfileDirectoryEntry` is the unchanged shared feature type. The route still triggers loading and supplies its own-profile save callback. Query columns/order, RLS, trimming, error/retry feedback and markup are preserved. Load and save function AST bodies match the previous route after newline normalization. This mechanical tranche does not yet fix late replies, account/role transitions or duplicate commands.

| Owner | Nonempty lines | useState | useEffect |
|---|---:|---:|---:|
| Profile before |3000|51|8|
| Profile after |2902|48|8|
| Directory controller |66|3|0|
| Nickname presentation |60|0|0|

Before characterization passed desktop/mobile2/2 onadb11c35: correct target, failed save preserving draft, successful retry/trim, own profile unchanged. Admin role is mocked only in UI and profile writes intercepted; no actual permission grant or nickname mutation. Dev disposable fixture cleanup verified. Post-extraction quality/build/browser checks remain pending; all four mandatory entrypoints still exceed the800-line target.

Directoryb3135cfe verified: web quality738+3skip/67script, ratchet140 unchanged; clean56route build/3.19MiB budget; browserdesktop/mobile22/22 with fixture cleanup PASS. Admin nickname targeting/error/retry joins all previous profile/catalog/metadata/password/Archidekt/archive checks. No permission grant, real profile write, schema/native/device/deployment changes. Lifecycle follow-up remains open; existing Next/httpxy11close warning remains visible.


## Directory and nickname lifecycle (2026-11-18)

Before fixes on b3135cfe, browser tests reproduce a pending nickname PATCH surviving navigation and pending directory GETs surviving navigation. The directory test observes all outstanding requests: the previous parent can trigger several loads, so one-request assumptions were removed before recording the actual cancellation regression. Fixture cleanup passed for each run.

The directory controller uses an account/admin-resolution/role context token, layout cleanup, cancellation and15s deadlines. A new load supersedes the previous load. Scoped setters reject stale callbacks, and another context sees empty data immediately. Per-profile synchronous guards prevent duplicate writes while allowing distinct admin targets. A write aborts any older read, and refreshes during writes are skipped; no old read can overwrite an acknowledged nickname. Same-context dirty admin drafts survive refresh. Display-name trimming, query/order and backend RLS are unchanged. Server writes accepted before cancellation cannot be rolled back by AbortSignal.

Account nickname drafts/panel/busy state are keyed by account. A separate request lease aborts on navigation, account change or panel switching; late completion cannot close the newly opened password editor. Current-account errors preserve drafts, and directory refreshes preserve dirty nickname edits. Inputs are disabled while their write is pending. Password verification remains in its existing isolated owner. Actual account/role transition browser certification and remaining profile import/editor lifecycle are still pending.

The third regression on b3135cfe reproduces a nickname PATCH surviving a switch to the password panel (profile-nickname-panel-red-e2e.log). Directory controller114nonempty lines/1state/1layout; account owner77/1state/1effect/1layout; route2902/48state/8effect. Prebuild quality738+3skip/67script and coverage ratchet140 PASS. Green browser/build evidence pending.

Directory lifecycle4a26dfd6 verified: quality738+3skip/67script and ratchet140 PASS; clean56route build/3.19MiB budget PASS; browserdesktop/mobile28/28 PASS with verified Dev fixture cleanup. All three reproduced cancellation regressions are green; load/save run across two mounts and panel switching preserves nickname drafts/password editor. Prior account/Auth/catalog/metadata/Archidekt/archive checks remain green. No native/schema/device/deployment changes. Real account/role transition certification remains pending; this does not close point6 or the release security gate.


## Profile commander metadata extraction (2026-11-18)

`lib/profile-commander.ts` owns browser public-card search, authenticated server fallback, art cache/storage/in-flight requests, imported preview image repair, and existing commander/color preparation wrappers. It holds no private account/draft data. Eighteen function bodies are AST-identical to the previous route after newline normalization. Storage key v7,30-day public art TTL, query filters, result cap20, mappings,120ms legacy inter-item delays and fallback order remain unchanged; centralized Scryfall transport still owns the effective request rate. This mechanical extraction does not certify unbounded outer caches or fix editor/import request lifetimes. Those remain separate follow-ups.

Profile route2902→2570nonempty lines; new owner352nonempty lines, below500. No state or effect moves in this tranche. Browser before characterization on4a26dfd6 passed desktop/mobile2/2: manual commander search, selection, printing preview, source query and zero deck writes; fixture cleanup verified. A test's initial button selector omitted its accessible description; the selector was corrected without changing application UI. Thirteen adapter tests cover query/mapping/cap/cache isolation by mode, abort/fallback, DFC face selection, art request coalescing/retry/storage failures/TTL, imported preview repair, retained unknown metadata, selected images and partner colors. Full quality/build/browser-after remain pending.

Prebuild commander quality751+3skip/67script PASS; existing140coverage floors unchanged. Adapter coverage93.42lines/72.72branches/100functions/86.31statements becomes an additional reviewed floor141. The route remains48states/8effects; the352-line browser adapter adds none.

Commander94b6f6d5 verified: quality751+3skip/67script and ratchet141 PASS with all140previous floors retained; clean56route build and3.19/18MiB budget PASS. Browserdesktop/mobile30/30 after extraction PASS, including manual search/printing preview and all existing nickname/Auth/catalog/metadata/Archidekt/archive cases. Fixture cleanup verified; commander preview performs no deck writes. No new dependency/feature, schema/native/device/deployment changes. Remaining boundaries include search/manual/import/editor ownership and cancellation on close/short query/unmount/account transition, selected target ownership and bounded outer public caches. All four mandatory entrypoints still exceed800; the overall plan and release security gate remain open.


## Profile commander search owner extraction (2026-11-18)

`useProfileCommanderSearch` owns six query/results/busy states, two request refs, two search callbacks and three effects previously owned by the route. The thirteen statements are copied unchanged; search timing400ms, partner filtering, query/result clearing and request behavior are preserved. Selection, art loading, imported previews and persistence remain outside this owner. The extracted hook intentionally preserves existing incomplete cancellation on closing, short queries and navigation, to fix in a distinct commit with reproduced browser regressions. The hook is109nonempty lines; profile2484/42states/5effects (previous2570/48/8). Before browser evidence on94b6f6d5:30/30 including manual search/printing, prior profile and cancellation regressions. Full quality/build/after browser pending.

Search ownera145f560 verified: quality751+3skip/67script/ratchet141, clean56route build/3.19MiB budget, browserdesktop/mobile30/30 after extraction with verified fixture cleanup PASS. Existing behavior remains unchanged. Proceed to explicit scoped cancellation fixes rather than considering point6 complete.


## Scoped commander search cancellation (2026-11-18)

Two valid browser regressions were reproduced against a145f560: clearing the primary query and navigating back each left the public Scryfall request pending (expected one cancellation, observed zero). The initial close test pressed Escape, but this existing modal has no onClose handler: it did not actually close, so that run is not valid close-regression evidence. The test now follows Back→Cancel and asserts the dialog is absent before evaluating cancellation. Disposable Dev fixture cleanup passed for every run.

The search owner now composes two independent channels. Each owns one state object, context lease, debounce timer and request controller. Context includes account/admin scope, manual-modal availability and partner constraints. A context change masks previous values immediately and layout cleanup aborts owned requests. Input edits abort immediately, including short/empty queries; effect cleanup cancels the400ms timer and request. The15s request deadline includes authenticated fallback/body parsing. Guarded results/busy updates and feedback cannot escape an old lease, including A→B→A. Primary/partner queries remain independent and primary-name exclusion is preserved. Parent reset no longer writes a channel's busy flag.

This fixes search ownership only. Selected commanders, target account, art/import/editor drafts and real account/role transition certification remain open. Metadata outer cache behavior is unchanged. Quality751+3skip/67script/ratchet141 PASS; final build and green browser evidence pending.

Search lifecycle767f7a05 verified: quality751+3skip/67script/ratchet141; clean56route build/3.19MiB budget; final browserdesktop/mobile36/36 PASS and verified fixture cleanup. Two valid red regressions (clear/back) are green; real closing follows Back→Cancel and asserts dialog absence. All three cancellation cases repeat two openings with no late results. Partner selection excludes primary and preserves composite name. Test-only correction after build replaces unsupported Escape assumptions; application source remains767. Search hook95nonempty lines, one state/layout/effect per independent channel; route2484/42states/5effects. Remaining import/art/editor/account-transition and security work is explicitly open.


## Separate URL and public Archidekt import preview owners (2026-11-18)

The route delegates URL draft/preview/commander/art state to `useProfileUrlImport` (six states,74nonempty lines) and public Archidekt username/catalog/selection state to `useProfileArchidektImport` (five states,64lines). `useProfileCommanderArts` (22lines, no state/effects) retains browser-first art lookup and authenticated fallback for URL/manual/editor callers. Four command/loader bodies match the previous route AST after newline normalization. Persistence, overwrite confirmation and target-account selection remain in the route; no textual decklist import or other feature is added.

Profile2484→2388nonempty lines,42→31states,5effects unchanged. Before browser characterization on767f7a05 passed URL2/2 and public username2/2 desktop/mobile: failed draft retained, retry to preview, no deck writes, unusable source excluded, All/None selection and save availability retained. Fixtures cleaned. Existing query/order, API payloads, image normalization, fallback and parent reset behavior remain unchanged. The extraction intentionally does not yet solve import/art cancellation, single-flight or account transition ownership. Full quality751+3skip/67script/ratchet141 PASS; clean build/browser-after pending.

Import owners7664b224 verified: quality751+3skip/67script/ratchet141, clean56route build/3.20MiB budget, browserdesktop/mobile40/40 after extraction PASS with verified fixture cleanup. URL and public username error/draft/retry/selection/zero-write contracts join prior profile/Auth/search/catalog/metadata/archive checks. No native/schema/device/deployment changes. Next lifecycle design: account/role context and enabled-operation leases; synchronous single-flight per import and replaceable art job; propagate cancellation through preview image repair/art fallback; delegate shared HTTP deduplication to the already-tested Scryfall transport; normalize public catalog previews with existing max3-worker utility rather than enqueueing an unbounded Promise.all. Persistence/overwrite and selected-target/editor state remain outside this preview tranche.


## Import preview and art command lifecycle (2026-11-18)

Three browser failures were reproduced on7664b224 with verified Dev fixture cleanup: pending URL import and pending public username import both survive the actual Back→Cancel flow, and an older primary art request survives selecting another commander. Each observes a started request before expecting cancellation; no production API/deck write is used.

`useProfileImportScope` owns account/role context and a separate enabled-modal epoch. Its job names are restricted to import/art: synchronous single-flight import and replaceable art work, bounded generation markers, layout cleanup and scoped callbacks. Completion marks a job no longer pending without discarding its generation before React applies an acknowledged update. Replacement/cancellation/account/modal changes invalidate that generation. Drafts remain account-scoped while results and busy jobs are tagged with modal epoch, preventing late replies from appearing in another opening even during batched commits.

URL/username controllers each own one state object. Typed reset/select commands replace exposed raw preview/art setters. Inputs are disabled while importing; ordinary failure preserves the input. URL import and art transport have15s deadlines including JSON/normalization/fallback. Public catalog HTTP has15s deadline; image repair then runs at most three workers with per-request transport deadlines, preserving order and publishing only a complete catalog. Closing or changing scope aborts active work and queued repairs stop before issuing new calls. Persistence, overwrite confirmation and selected-target/manual/editor state remain outside this preview certification.

Metadata helpers now accept cancellation through exact/fuzzy lookups, image repair and art search. The redundant outer art in-flight promise map was removed: the existing shared Scryfall transport already deduplicates HTTP with independent subscriber cancellation and fresh Response objects. The adapter unit test now verifies independent response mapping rather than incidental array identity; actual HTTP coalescing/cancellation remains covered by transport tests. Public art cache key/TTL/mapping and fallback order are retained; outer cache size/error policies remain open. Four new adapter regressions cover forwarded abort, cancelled cache hits/image repair and bounded/ordered/cancelled bulk work;17adapter tests PASS. Browser fixtures and import cases moved unchanged into a dedicated feature suite, registered in the Dev runner. Final quality/build/browser pending.

Import lifecycle prebuild quality756+3skip/67script/ratchet141 PASS with every prior floor retained. The initial coverage failure exposed an untested two-partner image-repair resolver; the added regression exercises both lookups under the caller signal and source immutability. Adapter18tests now pass with95.23lines/100functions/87.63statements/73.68branches. No floor was lowered. Client cancellation does not roll back server proxy work already accepted; server-side upstream cancellation is outside this preview proof. Source sizes: app/profile/page.tsx=2374, hooks/use-profile-url-import.ts=92, hooks/use-profile-archidekt-import.ts=90, hooks/use-profile-import-scope.ts=58, hooks/use-profile-commander-arts.ts=24, lib/profile-commander.ts=348. Green build/browser still pending.

Import lifecycle490daf83 verified: quality756+3skip/67script/ratchet141 with unchanged floors; clean56route build/3.20MiB budget; final browserdesktop/mobile50/50 PASS and verified fixture cleanup. All three valid red regressions are green. URL and public username imports cancel on actual close/back across two openings, busy inputs are disabled, no late previews appear. Art replacement cancels the previous request and explicit printing selection survives its late release. The first green test incorrectly expected automatic image replacement; the canonical resolver preserves the current image, so only the test was corrected to assert preservation and explicitly choose the new printing. Application source remains490. Prior account/Auth/search/catalog/metadata/Archidekt/archive+Axe checks stay green. No new dependency, feature, schema/native/device/deployment changes. Point6/overall plan, real account/role transitions, persistence/editor and outer cache/security gates remain open.


## Saved-deck commander editor extraction (2026-11-18)

`useProfileCommanderEditor` owns six saved-deck editor states and the existing load-art/open-editor/save-presentation commands. Catalog changes still use the scoped setter supplied by the route. Nine statements are moved without changing command bodies, CMC resolution, color merge, PATCH targeting, feedback or modal reset behavior. The140-line controller has no effects; profile2374→2265nonempty lines,31→25states,5effects unchanged. Selection, current-art preservation and immediate art persistence retain their existing behavior.

Before characterization on490daf83 passed desktop/mobile2/2: first deck PATCH fails, editor/art choice stays available, retry targets the same owned fixture ID and metadata payload, success closes the editor and updates the card image. All deck writes are intercepted. The test initially mocked the batch CMC API, whereas this editor uses direct browser Scryfall named lookup; the fixture was corrected to provide the positive CMC at that real boundary. Fixture cleanup verified. Full quality/build/after browser pending. Cancellation, duplicate writes, modal/account/editor transition scope and optional CMC failure handling remain separate follow-ups.

Editorcb5956dd verified: quality756+3skip/67script/ratchet141; clean56route build/3.20MiB budget; browserdesktop/mobile52/52 after extraction PASS with verified fixture cleanup. New saved-deck retry/target/CMC/color/card-image contract and all prior50checks remain green. Three command bodies unchanged. Existing Archidekt-prefill exhaustive-deps warning predates this extraction and remains an explicit follow-up. Next: owned editor art/CMC/save cancellation, duplicate submission and retained known CMC for art-only changes when optional lookup fails.


## Saved-deck editor command sessions (2026-11-18)

Three red regressions oncb5956dd reproduce art HTTP surviving Close, pending CMC lookup surviving navigation before a private write, and an art-only change erasing a known CMC4 with null when optional lookup is unavailable. All writes are intercepted and Dev fixture cleanup verified.

The shared lease module is now named `useProfileCommandScope`, with bounded import/art/save slots and synchronous pending checks; existing URL/public-catalog callers retain the same behavior. The commander editor owns a single account-scoped state and a new token for each deck opening. Opening/closing replaces/cancels jobs and clears selection data; callbacks, queued updates and save acknowledgments validate both job generation and editor token. Art selection cancels the preceding art request. Save captures deck/options/name/image, blocks duplicate commands and selection while pending, carries cancellation through CMC and the SDK PATCH, and checks both deadline signal and owner before starting a private write. Only the acknowledged active snapshot updates the catalog/closes the editor. Already accepted server writes cannot be rolled back by client cancellation.

The pure domain selector `resolvePresentationCommanderCmc` preserves a parsed stored CMC only when the commander identity remains unchanged and no new value resolves; a changed commander inherits nothing, and a fresh zero is valid. Seven immutable-input cases verify these rules. This avoids losing known statistics on a presentation-only optional-metadata failure. Real account/role transition certification and the existing Archidekt-prefill dependency warning remain open. Quality/build/green browser pending.

Editor lifecycle prebuild quality763+3skip/67script/ratchet141 PASS. The new pure selector has100percent in all metrics and is added as floor142 with every prior floor unchanged. Profile2259nonempty lines/25states/5effects, editor134/1state/1ref, shared command scope62lines. Three red browser regressions and fixture cleanup recorded; clean build and green58browser checks pending.

Editor lifecycle67ac171c verified: quality763+3skip/67script and142floors (all141previous retained plus new domain100percent), clean56route build/3.20MiB budget. All58desktop/mobile browser tests PASS, including the three red regressions. The runner exited1 after a group-delete cleanup error whose original status/code were not logged; it is not recorded as a successful runner invocation. Independent read-only checks against that exact owned fixture confirm zero groups/members/matches/profiles/decks/Auth users, with no recovery mutation. A fresh targeted4-test browser invocation passed and verified cleanup. The runner now logs only sanitized cleanup status/code; no retry or gate bypass. Logs: profile-editor-lifecycle-green-e2e.log, profile-editor-cleanup-verification.json and profile-editor-cleanup-smoke-e2e.log. Existing RLS/API, native/device/deployment state unchanged. Archidekt-prefill warning and remaining point6/plan/security work remain open.


## Archidekt account settings owner and panel (2026-11-18)

`useProfileArchidektSettings` owns three settings draft/busy states, profile-prefill effect and the existing own-profile save command. `ProfileArchidektSettingsPanel` is typed presentation in the existing account child slot, using the shared input style. Five statements and the panel markup are copied unchanged; profile derivation moves earlier without changing its expression. Background auto-import remains outside this owner.

Profile2259→2172nonempty lines,25→22states,5→4effects. Settings owner64lines/3states/1effect; panel57/0/0. Before browser characterization on67ac171c passed desktop/mobile2/2: auto-import requires username, failed own-ID PATCH retains whitespace/checkbox, retry trims/persists, public username import is prefilled, empty background catalog is read once with no deck persistence. Profile writes and public API response are intercepted; fixture cleanup verified. The foreign preview-setter dependency warning and async command lifetime are deliberately preserved for a distinct functional follow-up. Quality/build/after browser pending.


## Profile persistence, manual draft and import presentation (2026-11-19)

`useProfileDeckPersistence` owns the save command from confirmation through metadata lookup, private write and acknowledgment. One command lease includes account/role, target, mode and semantic draft values. It takes a snapshot before awaiting, blocks duplicate submission, settles canceled overwrite promises and rejects stale callbacks. Metadata and writes have separate 15-second deadlines. Client abort cannot roll back an already accepted server write. The administrator bulk path still uses separate writes and its atomicity remains open.

`useProfileManualDeck` owns the selected commander/partner, name, printing options and pending artwork job in one account/modal-scoped state. It composes the existing independent search channels. Closing, Back and account changes cancel artwork jobs and mask stale drafts. Saving freezes the submitted artwork choice while optional printing results may still populate; normal first-art selection remains unchanged outside submission. The owned reset clears draft, artwork request and both search channels in one command.

`ProfileManualDeckForm` (239 nonempty lines) and `ProfileDeckImportForms` (345) present existing controls through typed owner contracts. Neither owns private reads, writes, subscriptions or timers. `CommanderArtPicker` (63) is shared by manual import, URL import and the saved-deck editor; `DeckSourceBadge` (17) retains the existing source chips. The import panel delegates image and EDHREC rendering only to their existing containers, explicitly enumerated by the runtime graph gate. The four import JSX sections, artwork JSX and source badge body are preserved, with equivalent callback/target props. No style or product behavior is intentionally changed.

Profile route: 2116 nonempty lines before these November19 tranches, 1557 after the manual form, 1191 after import presentation. Persistence lifecycle passed118 desktop/mobile browser cases; manual lifecycle passed124; manual presentation passed38 targeted cases with verified Dev fixture cleanup. Desktop before/after PNGs are identical; the mobile form is visually unchanged, with only fixture-dependent global notification count differing. Import presentation5bb107f7 passed quality771+3skip/71script/142floors, clean56route build/3.21MiB budget and66desktop/mobile browser cases with verified Dev cleanup; all four entrypoints and maintenance-path certification remain open.


## Profile collection controls and presentation (2026-11-19)

`useProfileDeckCollection` owns four local filter/sort states and four derived collection/snapshot views. It receives the single catalog and metric maps from their existing owners; no network, duplicated catalog state, effect or subscription is added. Eight existing statements retain their bodies, with only the user ID supplied as an explicit input. Favorite precedence, neutral draws, color intersection, query matching and metric sort tie-breakers are unchanged. Filter values remain available to the existing empty state.

`ProfileDeckFilters` (71 nonempty lines) renders controlled selectors. `ProfileDeckGrid` (205) renders cards and source/win-rate labels, delegating every mutation through typed callbacks. Archive feedback and link-field initialization remain in the route callbacks; existing image and EDHREC containers retain their own resource ownership. Two label helper bodies and both JSX sections are preserved. Runtime graph gates enumerate both panels and their narrow container delegates.

The route falls1191→876 nonempty lines after moving collection responsibilities and removing30 unreferenced import bindings accumulated by earlier extractions. The local collection owner is67 nonempty lines. Before characterization on the existing5bb107f7 app passed2/2 desktop/mobile: favorite priority overrides recent/metric sorts; search by commander and intersecting color filters preserve their behavior. Private deck writes are denied in this fixture; Dev cleanup verified. Before PNGs captured. Quality771+3skip/71script/142floors, clean56route build/3.22MiB and20existing browser cases passed. The initial collection fixture had inconsistent mastery points; its sorting evidence was rejected and the fixture corrected with an explicit positive-metric assertion. A separately rebuilt baseline0ea6566f and the refactored app each passed2/2 collection cases. Stable screenshot captures use a tall viewport/reduced motion after normal-viewport functional checks; desktop and mobile PNG hashes are identical. All Dev fixture cleanup verified. Remaining profile responsibilities include external-source linking/refresh, account export and catalog mutations; reaching a line target alone will not close their lifecycle follow-ups or the overall point6.


## External deck refresh owner (2026-11-19)

`useProfileDeckRefresh` owns two busy states, source refresh preparation/persistence, single-deck feedback, public EDHREC freshness checks and the existing bulk budget/concurrency coordination. Seven statements are copied unchanged; the catalog and visible filtered selection are typed inputs, not duplicated local state. Baseline4/4 desktop/mobile passes for single PATCH failure/retry and bulk denied-budget/retry, including retained commander artwork, CMC and update payload. No endpoint, SQL or business rule changes. Account/unmount cancellation, single-flight coordination and stale feedback remain explicit follow-ups requiring reproduced failures and a separate behavior commit. This mechanical extraction alone does not certify command lifecycle or close point6.

Refresh38a99422 verified: quality771+3skip/71script/142floors, clean56route build/3.22MiB budget and26desktop/mobile browser cases PASS, Dev cleanup verified. Profile route876→702 nonempty lines; refresh owner194. The profile entrypoint now meets the size target, while command lifecycle, remaining ownership and the other three entrypoints remain open. Next behavior tranche must reproduce refresh cancellation/account/double-submit failures before fixing them; no lifecycle correctness is inferred from the mechanical extraction.


## Scoped refresh command lifecycle (2026-11-19, verification pending)

The refresh owner now receives account/role scope and owns one command lease. Single and bulk dispatch cannot overlap; the UI exposes explicit busy state while retaining per-deck spinner IDs. A bulk command still runs at most two workers and snapshots the clicked visible subset. Budget, import including body parsing, optional CMC preparation and private SDK writes each have a15-second deadline, with context cancellation and checks before every later side effect. Catalog updaters and feedback validate the lease. A separate per-command IO controller aborts sibling workers on early failure without invalidating already acknowledged queued React updates; context disposal/replacement still invalidates those updates. No server rollback is implied by client cancellation.

The existing shared public EDHREC cache retains transport ownership. A refresh command can cancel/deadline its wait without aborting another container reader's shared request; transport subscriber ownership and public cache bounds remain separate review work. No database/API contract or new package is introduced. Reproduced failures on38a99422: import surviving navigation, two active budget requests surviving navigation, duplicate single dispatch. Auth transition and per-stage two-mount browser evidence plus final build remain pending.

Scoped refresh1d5d591f verified: four reproduced failures now green, including actual accountA→B cancellation;48/48 desktop/mobile browser cases and Dev cleanup PASS. Two-mount cancellation covers import, CMC and SDK phases for single/bulk; the three-deck queue test observes only two active budget requests, both aborted, with no third worker IO. Cross-command dispatch is disabled and synchronous duplicate dispatch produces one command. Quality771+3skip/71script/142floors and clean56route build/3.22MiB budget PASS. Route702, owner230 nonempty lines. Shared public EDHREC transport ownership/cache review remains open, as do linking/export/catalog mutation ownership and the other three mandatory entrypoints.


## External source link ownership (2026-11-19, mechanical verification pending)

`useProfileDeckLink` receives the single catalog and scoped catalog setter. It owns the three existing link-dialog states and link preparation/persistence command; all four statement bodies are preserved. `ProfileDeckLinkDialog` presents typed controls, preserving the original JSX, classes, focus, cancel and retry behavior. The runtime graph gate explicitly registers the owner and presentation; the dialog reaches no SDK or data resource. Account/navigation cancellation and stale command acknowledgments intentionally remain separate behavior work.

Before characterization on1d5d591f passed2/2 desktop/mobile: opening pre-fills the current source; Cancel discards the changed input with no preview/write; reopening restores the current source; PATCH failure retains draft, and retry targets the same owned ID. Success updates the source/bracket/metadata while retaining the original name and commander. All private writes are intercepted; Dev cleanup verified. Route702→592 nonempty lines, owner79, dialog59;7unused import bindings removed. Typecheck/runtime boundaries passed; quality/build/browser-after pending.

External link mechanical extraction dca24964 verified: quality771+3skip/71script/142floors, clean56route build/3.22MiB budget,32/32 desktop/mobile browser cases and Dev fixture cleanup PASS. The four copied statements and dialog JSX remain unchanged. Profile route592, owner79, dialog59 nonempty lines. Current link lifetime behavior is deliberately not certified; cancellation/account/double-submit regressions and their fixes are the next separate behavior tranche.


## Consolidated private profile commands (2026-11-19, verification pending)

The route now delegates every private operation to feature owners: it has no direct SDK, authenticated transport or network call. The obsolete account-export branch had no route consumer onf103ba6e; it is removed rather than retained as an unused hook. The existing authenticated export API remains used by Expo settings and is included in the protected-route inventory.

`useProfileDeckLink` owns one context-scoped draft and save lease, typed open/close/change commands, immutable target/catalog/URL snapshots and15-second deadlines over import/body, CMC and SDK write. Account/role change, browser navigation and Close abort the command; stale acknowledgments cannot close a newer draft or update its catalog. Busy input is frozen. The pending button says Close, preserving Cancel for an idle draft; it cancels remaining client work without promising rollback of a server write already accepted.

`useProfileCatalogActions` owns one pending archive/favorite/delete command. Permission predicates and query filters are preserved; parent-scope disposal aborts IO and prevents old feedback. The favorite rollback touches only its field and only if both optimistic value and source timestamp still match, preserving a newer authoritative server snapshot and unrelated metadata. Delete confirmation precedes IO; dismissal dispatches no mutation. Successful deletion delegates reloading to the existing catalog owner. Ordinary overlapping deck-write controls are disabled by composed controller busy states, without a global data context or generic command framework.

The initial mechanical commit preserved five statement bodies. Real browser failures on the pre-tranche app prove uncanceled link import, uncanceled favorite PATCH and an older failed favorite write reverting a newer server snapshot after actual same-account Auth renewal. All Dev fixtures cleaned. The old security check depended on an unused authenticatedFetch import in the route; it now checks actual authenticated calls in the enumerated owners, plus a new AST invariant forbidding route-level private transports. No threshold is relaxed. Profile529 nonempty lines, catalog owner82, link owner98. Full consolidated build/browser validation remains pending.

Consolidated private profile commands7b00ea55 verified:80/80 browser cases, quality772+3skip/71script/142floors, clean56route build/3.22MiB budget and Dev cleanup PASS. Real stale-rollback regression now preserves the newer server favorite snapshot after Auth renewal. Link and catalog IO cancellation, retry, duplicate submission, account transition and confirmation contracts pass against real controllers with only network/Auth-fixture boundaries controlled. No new product feature, dependency or SQL change. Next: arena catalog/membership and cancellable idle enrichment; all remaining architecture acceptance is still open.


## Tavolo: letture catalogo — 19 novembre

`hooks/use-arena-catalog.ts` possiede snapshot account/gruppo/ruolo, gruppi/membri/guest/deck, generazioni distinte per risorsa, cancellazione/deadline e coda idle del caricamento mazzi. I setter verificano contesto sia al dispatch sia quando React applica l’update; le letture sostituite verificano anche generazione. Il rinnovo Auth conserva il contesto ma sostituisce le letture. `lib/arena-catalog-read.ts` possiede RPC e fallback legacy solo per funzione assente, senza pubblicare successi parziali; errori e cancellazione interrompono i trasporti fratelli. DTO in `lib/types/arena-catalog.ts`; UI errore/retry pura in `ArenaCatalogError`.

La select guest iniziale/reload ha un unico owner. Un errore groups non viene confuso con un risultato RLS vuoto, guest/deck non disponibili sono segnalati e ritentabili. La coda metadata8000 ha ora cleanup prima dell’avvio; trasporti dei comandi metadata/immagini/colori già avviati e subscription catalogo rimangono da isolare nel blocco successivo. La tranche letture non certifica l’intera sessione tavolo, i draft o i comandi privati. Nessun SQL o nuova feature.

Prova tranche letture: appc5c65a3d, test6d64d993, quality finale779+3skip/71script/142floor PASS; cleanbuild56route/3.22MiB PASS;26/26 browser desktop/mobile PASS e cleanup Dev verificato. Diff delle sorgenti applicative rispetto al build vuoto. ROSSO groupsBack0/2 su7b00→VERDE; passano cancel metadata/guest/member-decks, cancellazione idle e accountA→B reale, errori503/retry200 e regressioni guest/storico/settings.7test servizio provano anche rigetto errori RPC senza fallback improprio e cancel fratelli su errore di un membro. Navigazione diretta gruppoA→B e late-ack dei comandi rimangono nella matrice successiva; il cap cumulativo DataAPI del picker va misurato su gruppi grandi. Nessun claim di completa ownership tavolo o chiusura11d.


## Tavolo: comandi arricchimento — 19 novembre

`useArenaDeckEnrichment` possiede metadata, immagini e colori: lease account/gruppo/ruolo, idle, delay, budget API/body/SDK, massimi3deck privati/5colori e2worker immagini. Esclusione per-deck impedisce import contemporanei metadata/immagini. `useCommandScope` riusa il runtime del profilo con emittedJS identico; il vecchio modulo offre solo i nomi compatibili. `arena-deck-enrichment` possiede selezione target e PATCH con confronto atomico dei campi sorgente/ACK reale. I merge locali confrontano ancora lo snapshot; il merge colori legge deck e override nello stesso update dell’owner catalogo. I resolver colori accettano un AbortSignal opzionale e propagano cancel senza proseguire su fallback/altre carte.

I comandi metadata/immagini rimangono best-effort; annullare una richiesta non promette rollback di scritture già accettate. La pagina conserva CRUD guest/membership/match e subscription, ancora da isolare. La chiamata immagini attesa prima del salvataggio match rigetta il cancel per interrompere il seguito della vecchia azione; il controller match resta da rendere interamente scoped. Verifiche consolidate pendenti; nessun claim chiusura punto6.

Prova arricchimento bda6d650: quality788+3skip/71script/142floor, cleanbuild56route/3.22MiB e56browser desktop/mobile PASS; cleanup Dev verificato. CAS server reale accetta snapshot invariato(ACK1) e rifiuta modifica concorrente(ACK0), su entrambe le piattaforme. Matrice include import/SDK cancel per metadata/immagini su navigazione e accountA→B, mazzi altrui read-only, esclusione doppio lavoro e regressioni catalogo/guest/storico/settings/profilo. Sorgente pulita e identica al build; nessuna nuova dipendenza/schema/native. Subscription catalogo e CRUD rimangono aperti; nessun claim chiusura11d.


## Subscription catalogo condivisa — verificata19 novembre

`packages/data/arena-catalog-realtime.ts` possiede coalescing per entità con finestra massima120ms, validazione payload e lease del canale per client/topic/actor. Gli adapter web/Expo conservano i rispettivi tipi SDK e forniscono porte pubbliche minime; nessuna dipendenza runtime Supabase/React nel core. Due schermate native index/play usano realmente useArena contemporaneamente: condividono un canale finché esiste un proprietario. Il cambio attore serializza remove prima della nuova channel(topic), perché SDK riusa il topic e removeChannel completa in modo asincrono. Su rimozione non-ok viene chiamato teardown pubblico prima del riuso. Backoff/reconnect/Auth generation restano dell’SDK installato.

`useArenaCatalog` possiede la subscription web e i listener focus/online/visibility; gli eventi batch con membership richiedono una lettura completa, guest/deck si invalidano una sola volta. Subscribe/reconnect ricaricano lo snapshot; errore/closed viene registrato localmente e il successivo refresh/ritorno online riapre il canale. Native conserva il contratto evento singolo ma riceve tutte le entità del burst e passa scope utente. Le verifiche del lifecycle nativo completo restano nel suo blocco dedicato.

17test portano a verde gli8ROSSI delle copie precedenti e provano condivisione, cambio account, rimozione timeout/reject, setup sincrono fallito, Auth pendente/fallita e reconnect. Copertura del core raccolta automaticamente dalle configurazioni packages/data già esistenti; nessuna eccezione o nuova configurazione Metro.


### Correzione backend Realtime Dev

La prima prova reale del canale privato ha fallito prima del burst: il membro valido riceveva permission denied. Introspezione SSH in READ ONLY ha confermato policy membership/trigger attivi ma grant SELECT assente. La migrazione20261119181403, creata con CLI e applicata con runner Dev, concede esclusivamente SELECT ad authenticated, dopo guard su RLS/policy esistenti. Policy immutata, anon/INSERT ancora negati; checksum rawLF verificato nel registry. Non applicata in produzione.

Prove dopo correzione:4/4 browser desktop/mobile, guest+deck concorrenti visibili senza reload e fixture ripulite; query dirette sotto ruolo authenticated/claims fixture leggono2messaggi come membro e0come nonmembro. Questo Dev segnala il topic non leggibile come timeout SDK: il collaudo negativo richiede socket sano e nonmembership RPC verificata, oltre alla prova SQL effettiva. Nessun bypass o grant di pubblicazione.

Build applicativa01fe6bc1: web56route/3.23MiB, export Android/iOS/9.33MiB PASS. Le sole aggiunte successive sono migrazione/test/docs, source native e package identici; export conservati su SHA esplicito senza dichiararli build di un altro commit. Cleanbuild finale a73d786d con manifest104:56route/3.23MiB PASS. Quality web805+3skip/71script/143floor ed Expo546+3skip/133floor PASS; tutti i floor preesistenti invariati. Regressione consolidata60/60 desktop/mobile PASS, cleanup Dev verificato. Comprende catalogo, enrichment/CAS, burst reale e diniego nonmembro, guestUI, settings, storico e mutazioni profilo. Route3359nonempty, owner catalogo168, core realtime96. Ownership CRUD e lifecycle nativo completo restano aperti; nessun claim di chiusura punto6.

## Tavolo: membership verificata — 19 novembre

Owner useArenaMembership135nonempty: unico slot per kick/leave/delete, draft con epoch account/gruppo/creator/nome/ruolo, SDK cancellabile con deadline15s, guard prima trasporto e dopo ACK. Conferma leave verificata nel comando; ACK richiede riga identificata, risultato vuoto non produce successo. Componenti dialoghi134nonempty conservano layout e testi; niente SDK/subscription. Route3359→3136nonempty. Commit meccanico8190a7cc conserva12statement e JSX; fix02028ff3 separato, test ROSSO kickBack0cancel/1request prima della correzione.

Quality805+3skip/71script/143floor, cleanbuild56route/3.23MiB e36browser desktop/mobile PASS.28casi membership includono6eliminazioni Dev reali con verifica DB e cleanup, cancel Back/account, A→B→A senza riapparizione draft, doppio invio,503/retry e ACK0/ACK1. Regrediscono anche Realtime reale, guestUI e settings. Test iniziale sincronizzato con completamento NextLink prima di leggere heading; codice app identico al build. Nessun nuovo schema/native/pacchetto o soglia ridotta. Analisi screenshot e collaudi fisici rinviati al finale su istruzione PM; nessuna attestazione di confronto pixel. Guest/match e altri target restano aperti.
## Tavolo: comandi guest verificati — 19 novembre

Owner useArenaGuestCommands152nonempty: draft legato all'epoch account/gruppo/ruolo/permessi, apertura con identità propria, single-flight save e per-target delete, abort e update React guardati. Il dialogo163righe delega la ricerca al GuestCommanderPicker esistente, identificato come container: timer250ms/query/partner, deadline15s comprensiva body e cancellazione a sostituzione/chiusura/unmount. Nessun nuovo SDK, singleton privato o state manager.

arena-guest-write61righe conserva payload, nomi/colori partner e conferme; richiede ACK della riga, filtra sempre gruppo/target e recupera23505 con lookup della chiave univoca gruppo/nome quando il guest è già creato ma il deck è fallito. Non promette atomicità/rollback di due insert; il timestamp accessorio fallito non trasforma il deck già salvato in un nuovo tentativo di insert. Errori delle riletture rimangono ai relativi owner; Promise.allSettled evita rejection non gestite e falsi errori di eliminazione già confermata. Il merge di selezioni/colori/vincitore ricontrolla la lease dentro l'update.

Estrattore693a726c conserva16statement e JSX prima del fix4f2742be. ROSSI precedenti: guestPOST dopoBack e ricerca dopoClose ancora attivi0cancel/1request. Quality817+3skip/71script PASS, copertura servizio100% e nuovo floor100/ratchet144 PASS con vecchi floor identici. Build pulita4f2742be56route/3.23MiB PASS.64browser consolidati desktop/mobile e2rimontaggi ripetuti PASS, cleanup Dev verificati; compresi4percorsi CRUD/retry reali con verifica dati/cascade, catalogo volutamente stale, ACK0, doppi invii, account e cancellazione. Prima apertura non osservata in un consolidato: diagnostica isolata2/2, consolidato64/64 e rimontaggi successivi verdi senza retry del click; conservata diagnostica minima di conteggi/booleani in caso di ricorrenza, nessun confronto immagini. Source applicativa identica al build; nessun cambio native/schema/dipendenza. Fonte nativa guest e comandi match restano da rifattorizzare; nessuna chiusura11d.
## Integrità guest/deck — 19 novembre, solo Dev

La prova REST autenticata ha confermato che A, membro di G1 e nonmembro di G2, poteva inserire un deck di G1 riferito al guest di G2. Il database aveva due FK indipendenti e la policy verificava soltanto il gruppo del deck. Le fixture sono state ripulite; la verifica READ ONLY dei dati esistenti ha restituito zero relazioni incoerenti.

Migrazione20261119193048: UNIQUE parent(id,group_id), FK composto child(guest_id,group_id) con CASCADE, validazione e rimozione atomica del vecchio FK guest-only. Conserva una sola relazione tra le tabelle per non rendere ambigue le select annidate. NOTIFY ricarica la cache PostgREST; lock timeout3s e statement timeout30s limitano l'operazione. Dati già incoerenti provocano errore senza riparazione/cancellazione automatica. Nessun cambio RLS, policy, trigger applicativo, campo o funzione prodotto. Riferimenti: [FK PostgreSQL17](https://www.postgresql.org/docs/17/ddl-constraints.html#DDL-CONSTRAINTS-FK), [embedding PostgREST](https://docs.postgrest.org/en/stable/references/api/resource_embedding.html#foreign-key-joins) e [cache schema](https://docs.postgrest.org/en/stable/references/schema_cache.html#schema-cache-reloading-with-notify).

Runner SSH atomico applicato solo Dev; checksum rawLF e3e64f6819b3259cccb05be235f6977ebea2eb6a14c24e8b3dabdc37ac959a45 verificato nel registry. Postgres17.6 conferma vincolo validato, unicoFK guest/deck e RLS attiva; confronto metadati policy/trigger identico.14/14integrazioni desktop/mobile PASS: insert/update guest/update gruppo incoerenti rifiutati23503, cascade, CRUD/retry e guestUI; cleanup verificati. Il test è nel percorso autenticato predefinito. Quality817+3skip/71script/144floor, manifest105 e cleanbuild95ff832c56route/3.23MiB PASS. Nessuna differenza in app/components/hooks/packages/Expo/package o lib rispetto4f2742be, eccetto manifest. Nessun riferimento applicativo al FK rimosso; winner_guest continua a usare il proprio FK distinto. Browser/native non ripetuti per i soli metadati dopo prova equivalente. Produzione resta gate con autorizzazione PM; punto6 ancora aperto.
## Cancellazione match — 20 novembre

Il percorso precedente eliminava prima i partecipanti e poi il match. Una prova sul componente reale, con solo la DELETE del parent rifiutata503, ha lasciato il parent presente e zero partecipanti invece di2. Il vincolo match_participants.match_id aveva già ON DELETE CASCADE: la cancellazione preliminare dei figli era superflua e distruttiva su errore intermedio. Caso riprodotto e ripulito solo su fixture Dev.

Core SDK-free packages/data/arena-match-delete.ts: unica DELETE parent, identità id/gruppo, deadline15s e ACK della riga. Adapter concreti separati in lib/arena-match-write.ts ed Expo preservano gli SDK nominalmente distinti senza cast produttivi. Il controller web useArenaMatchDeletion42nonempty possiede slot singolo, conferma, timer/abort, scope account/gruppo/ruolo/permessi, feedback e refresh; messaggio ACK0 IT/EN conservato. Il percorso Expo adotta la stessa operazione atomica, ma la sua cancellazione al cambio account e gli alert del chiamante rimangono nel blocco lifecycle nativo. Nessun claim di totale ownership nativa.

Meccanico a94b5655 conserva il vecchio comando; fix ef6979fa separato.13contratti eseguiti su entrambi runner, core e adapter100%; nessun vecchio floor modificato, nuovi floor100 portano web146/native135. Quality web830+3skip/71script ed Expo559+3skip PASS. Cleanbuild56route/3.23MiB ed export Android/iOS/9.33MiB sullo stesso ef6979fa PASS.16browser desktop/mobile PASS e cleanup Dev verificato: errore parent preserva2figli, retry cancella realmente via cascade, doppio invio/conferma produce1comando, ACK0 IT/EN conserva i dati, abortBack/account e regressioni guestUI/storico. Nessuna nuova migrazione/dipendenza/feature o analisi immagini. Route2747→2728nonempty; create/edit restano non atomici, con ROSSI già osservati e nessuna dichiarazione di chiusura del punto6.
## Scritture atomiche match — backend verificato20 novembre, client aperti

save_arena_match_v1 riceve actor/gruppo/UUID comando, header e partecipanti. SECURITY INVOKER/search_path vuoto conserva RLS e trigger esistenti; actor deve corrispondere ad auth.uid anche dopo cambio token. Create inserisce header e partecipanti nella stessa transazione; edit blocca parent/figli e verifica numero/ID, preservando date ignote, snapshot e regole di sostituzione owner-only. Errori a metà annullano anche notifiche e revisioni. Il replay di create usa lo stesso UUID: identico comando/attore ritorna l'ACK esistente anche in concorrenza; payload diverso non adotta né sovrascrive il match.

Le notifiche app/push sono già prodotte dal trigger app_private.notify_match_participant, con dedupe per match/user, nella transazione. L'integrazione client dovrà togliere il POST ridondante conservando l'endpoint legacy per le app installate. Riferimento di sicurezza: [funzioni Supabase e diritti invoker](https://supabase.com/docs/guides/database/functions#security-definer-vs-invoker).

Migrazione106(20261120074242) applicata solo Dev, poi107(20261120080129) sostituisce esclusivamente3conflitti logici40001/HTTP500 con PT409/HTTP409 mantenendo immutabile106. Il primo caso di replay diverso si fermava al timeout30s; l'SDK installato non ritenta POST e non gli viene attribuita la causa. La correzione usa il [protocollo errori PostgREST](https://docs.postgrest.org/en/stable/references/errors.html#raise-errors-with-http-status-codes), senza allungare timeout o escludere casi nel risultato finale.

26/26API REST reali desktop/mobile PASS in14.4s: create/replay/concorrenza, conflitto409, rollback header/partecipanti/notifiche, ID di altro match, actor errato, anon/nonmembro, edit ordinario di B consentito ma sostituzione negata, date ignote e vincitore guest. Cleanup verificato. Metadati SSH READ ONLY: invoker, search_path vuoto, authenticated EXECUTE=true, anon/PUBLIC=false, policy preesistenti identiche. Checksum106 d488b8b44468d5772060645efd49e806f4838adf196ac29cf16495f0edc9f009 e107 cfdf413b88d951435af6939fa5106e89ebc2be3efcda0945b0eb0186bec04e46 corrispondono al registry. Quality830+3skip/71script/146floor e manifest107 PASS. Test nel percorso autenticato predefinito; produzione resta gate autorizzato dal PM.

I consumer web/Expo non usano ancora l'RPC: createBack ed editparziale restano ROSSI noti. Trasporto/payload condivisi, ID per apertura e owner di draft/comandi sono il prossimo blocco; build/export finali dopo integrazione. Nessun claim di chiusura dei client o del punto6, nessuna ripetizione build per soli metadati, nessuna analisi immagini o prova fisica.

## Preset locali — collegamento27 novembre

`packages/features/table-presets/controller.ts` possiede snapshot readonly, comandi e cancellazione per account/playgroup. I hook locali React creano il controller puro durante render e collegano i callback dopo commit; ogni comando cattura i propri callback. Nessuna dipendenza framework entra nei layer domain/data. UI web e Native montano un’apertura con chiave account/gruppo e possiedono soltanto nome, rinomina e conferma eliminazione; il wizard web riceve il container come slot, senza raggiungere storage o SDK.

`packages/data/table-preset-references.ts` usa il lettore già condiviso con rivincita, ora con nome/bracket esistenti: legge soltanto gli ID selezionati, verifica membership e scarta archivi, riferimenti mancanti o non autorizzati. I setup mantengono al massimo sei riferimenti con metadati verificati, distinti dal catalogo completo: i cap dei picker non fanno sparire una scelta valida. La conferma aggiorna esclusivamente il setup e porta alla revisione dei posti. Nessun comando di avvio o creazione deck è disponibile al controller preset.

Web Locks protegge l’intera transazione localStorage fra tab; AsyncStorage usa la coda per chiave dello stesso repository. Gli errori mantengono setup e bytes precedenti, incluse versioni future. Le prove browser Native usano hook reali e SDK reale intercettato; sostituiscono solo storage, crypto e prefetch immagini. Non certificano il renderer o un dispositivo fisico.

Il primo exportAndroid830ad708 ha rilevato che Metro non includeva i re-export verso lib web. Moduli portabili preset (controller, codec e copy) ora risiedono nel solo packages/features/table-presets, aggiunto esplicitamente ai watchFolders di Metro. Non viene esposta l’intera cartella lib web. Il codec è una factory: ciascun adapter passa la propria copia Zod già installata; nessun import runtime dalla Zod o dai servizi web nel bundle Native. Domain/data restano puri con gate invariati. Coverage include i moduli condivisi ed estende i floor, mantenendo quelli precedenti. Build/export dello SHA corretto richiesti: il buildweb precedente non certifica questa correzione.

## Recap del periodo — ownership27 novembre

Il recap riusa get_arena_history_page_v2 attraverso la stessa routine completa/revisionata dell’export storico giornaliero. Il nuovo wrapper impone since/until, dayKey nullo e boundaryHour0; nessuna scansione delle sole righe visibili o nuova RPC/tabella. Sono preservati i limiti5000partite/16MiB/30s e il rifiuto di revisioni cambiate o dati parziali. Il calendario locale7/30 include oggi, con Date fornita dal chiamante e confini ISO[since,until) verificati in processi con fusi/DST diversi.

packages/data/arena-recap-source proietta solo i metadati necessari, prima dell’aggregazione: note, email, log, link e codici invito non entrano nel modello. packages/domain/arena-recap conta risultati, identità e presenze dei comandanti, preservando dati storici mancanti e durate sconosciute. L’aggregato consegnato al controller non contiene ID. Snapshot names seguono istante/microsecondi, con tie-break deterministico; classifiche limitate ai3comandanti noti e durata mostrata con il relativo campione.

packages/features/arena-recap possiede formatter IT/EN e controller privato per account/gruppo/apertura. Gli hook locali collegano callback dopo commit React, SDK con actor/JWT catturato e adapter export. La route compone hook/dialogo, senza possedere letture o condivisione del recap. Dialoghi sono presentazione controllata; anonimo è il default a ogni apertura, opt-in nomi non causa nuove letture. L’export usa la snapshot mostrata e invoca la piattaforma prima di qualsiasi await, preservando la gesture. Close/unmount/cambio account-gruppo abortiscono letture e ignorano risposte/feedback vecchi.

Web: navigator.share soltanto su richiesta, copia dopo ACK, downloadUTF8 con filename derivato dalle date. L’adapter possiede il breve lease BlobURL, da revocare anche se il dialogo chiude. Native: Share.share, senza messaggi di pubblicazione riuscita; Android risolve sharedAction anche quando non prova un invio. Riferimenti primari: https://reactnative.dev/docs/share e https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share. Nei test gli export sono intercettati, senza invii reali.

La vecchia costruzione del riepilogo privato in use-arena-sharing e nella routeNative è rimossa. Inviti, export del giorno e log di una singola partita restano azioni distinte. La CTA recap non dipende dallo stato di un report corrente: il proprio owner prepara e valida una fonte completa. I nuovi moduli condivisi sono nei watchFolders Metro espliciti e nei controlli coverage/confini; nessuna dipendenza o migrazione nuova.

## Significato delle statistiche — 28 novembre

Report giocatori e mazzi web/native spiegano in IT/EN il denominatore: vittorie diviso partite con vincitore, patte escluse, nessuna decisiva resa con trattino. La soglia esistente5 determina soltanto la visibilità di default dei mazzi; l’aiuto non promette affidabilità statistica. I report ricordano il contesto diverso di duelli e multiplayer. La dimensione effettiva è nel singolo storico completo su entrambe le piattaforme; non viene derivata una media da report filtrati/parziali. Periodi, numeri, ordinamenti, filtri, toggle e invalidazioni restano gli esistenti. Nessuna nuova query o metrica.
