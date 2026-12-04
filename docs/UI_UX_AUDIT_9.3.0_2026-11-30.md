# 21life 9.3.0 — audit UI/UX Android e web

Data: 30 novembre 2026. Sorgente: `89746b66fcd453247d6282b4eb00af16e40c7018`, Dev integrato dalla PR285. Letto il rapporto conclusivo `artifacts/dev26/DEV26_REPORT_9.3.0_2026-11-30.md`.

## Mandato e criterio di valutazione

Audit e proposte, con mock semplice; nessuna modifica applicativa richiesta. Modalità Impeccable **Operate**: completare la partita, trovare i dati e gestire la collezione con poco sforzo. Conservare identità scura, accento verde, artwork dei comandanti e maestria.

Direttiva PM aggiornata durante l'audit: **ottimizzare principalmente per telefoni dal 2022 in poi**. Il viewport 320×640 è una prova limite di compatibilità legacy, non il riferimento estetico o la base per ridurre la densità su tutti i dispositivi. La valutazione principale usa un emulatore Pixel 9, 1080×2424 / density420, circa411×923dp. Web desktop: proposta verificata a1440×1000 CSSpx. Una dimensione non rappresenta tutte le generazioni hardware: resta necessaria una matrice di viewport e caratteri.

Metodo web: due valutazioni indipendenti, `/root/web_design_review` (design e percorsi) e `/root/web_technical_evidence` (detector e verifiche tecniche). Metodo nativo: lettura sorgenti e confronto diretto sull'emulatore; il detector HTML non si applica a React Native. L'audit non estende il refactoring backend già concluso.

## Giudizio

L'identità è riconoscibile e coerente con Commander. Non propongo un cambio di brand. Le opportunità principali sono **gerarchia, significato dei dati, accessibilità dei controlli e coerenza web/native**.

Il nativo ha già due soluzioni da conservare: schede con artwork e menu compatto delle azioni, e filtri collassabili con riepilogo. Non bisogna reintrodurle come nuove funzionalità. Il web può riprendere il menu delle azioni nativo.

### Copertura delle cinque dimensioni

| Dimensione | Riscontro | Limite |
|---|---|---|
| Accessibilità | Contrasto pulsanti nativi misurato; stati di selezione e focus verificati nel codice; font130% osservato sul legacy | TalkBack e tastiera web non collaudati end-to-end |
| Performance | Liste native includono FlashList; architettura e gate9.3 già nel report precedente | Nessun nuovo profiling di frame, startup o memoria; nessun voto prestazionale |
| Tema | Token nativi e regole desktop web presenti; identità da mantenere | Tema chiaro e Dynamic Color non fanno parte di un requisito confermato |
| Adattamento | Emulatore reale e mock a varie larghezze; problemi legacy separati dalle priorità moderne | Nessuna certificazione tablet, iOS o foldable |
| Integrità | Sistema esistente riconoscibile, ma selezioni e termini non sempre coerenti | Le3 segnalazioni stilistiche del detector non dimostrano danni UX |

**Nessun punteggio complessivo /20:** assegnare numeri a performance e accessibilità non collaudate darebbe una precisione ingannevole. Questa è una revisione mirata con evidenze, non una certificazione dell'intera app.

## Problemi prioritari

### F1 · P1 · Contrasto dei pulsanti primari Android

- **Posizione:** `expo/components/ui/button.tsx:96,130`; `expo/constants/theme.ts` (`primary=#4bdb63`, `white=#ffffff`).
- **Prova:** colore testo/sfondo misurato da token: **1,81:1**. Il testo bianco compare anche nelle catture reali. Non è una misura estratta dai pixel antialias dei caratteri.
- **Impatto:** leggibilità insufficiente anche per testo grande; riferimento WCAG1.4.3, con soglia4,5:1 per testo normale e3:1 per testo grande.
- **Proposta:** ruolo semantico `onPrimary` scuro. `#070908` sul verde esistente raggiunge **11,04:1** senza cambiare il brand. Verificare anche icone, stato premuto e varianti.
- **Comando:** `$impeccable colorize`, poi `$impeccable audit`.

### F2 · P1 · Selezione visiva senza stato accessibile

- **Web:** `components/live-game/web-tracker-wizard.tsx:126,147` (giocatori/vita), `components/live-game/web-live-game.tsx:566–572` (modalità, bersagli, drain), `components/profile/profile-deck-filters.tsx:55` (colori).
- **Android:** `expo/components/live-game/live-game-configurator.tsx:276` (vita iniziale); `expo/components/live-game/native-live-round-result-dialog.tsx:76,98` (pareggio e vincitore).
- **Prova:** selezioni rese con classi, bordi o check; mancano `aria-pressed`/radio sul web o ruoli/stati equivalenti su questi controlli nativi. Altri controlli vicini li hanno già. Le descrizioni possono essere lette: il difetto riguarda soprattutto l'annuncio della selezione, non l'assenza assoluta di nomi.
- **Impatto:** chi usa uno screen reader non riceve in modo affidabile la scelta attiva. Riferimento WCAG4.1.2 sul web e semantica di accessibilità Android.
- **Proposta:** radio/radiogroup per scelte esclusive, pressed/checked per toggle; nomi estesi dei colori. Eseguire successivamente un percorso TalkBack reale, senza dedurre il risultato dalla sola presenza delle props.
- **Comando:** `$impeccable harden`.

### F3 · P1 · Filtro giocatore web che nasconde la via di uscita

- **Posizione:** `components/profile/profile-deck-filters.tsx:21`; `hooks/use-profile-deck-collection.ts:23`.
- **Prova:** il pannello filtri richiede `visibleDecks.length > 0`, ma quella lista ha già applicato il filtro amministrativo per giocatore. Se il giocatore scelto non ha mazzi attivi, scompare anche il selettore necessario per cambiare giocatore. Percorso verificato nel codice; non riprodotto nel browser in questa sessione.
- **Impatto:** risultato vuoto senza recupero locale immediato; rilevante soprattutto per amministratori, non per tutti gli utenti.
- **Proposta:** mantenere la barra quando esiste il catalogo di base o un filtro attivo. Vuoto filtrato: “Nessun mazzo corrisponde” e “Azzera filtri”, senza confonderlo con il primo utilizzo.
- **Comando:** `$impeccable harden`.

### F4 · P1 · Focus tastiera invisibile nell'importo danno web

- **Posizione:** `components/live-game/web-live-game.tsx:579`.
- **Prova:** input con `outline-none`, senza trattamento focus dedicato o focus-within sul contenitore esaminato. Gli input standard hanno invece anelli di focus.
- **Impatto:** difficile identificare l'elemento attivo durante l'inserimento del danno; riferimento WCAG2.4.7.
- **Proposta:** indicatore focus percepibile e coerente con il tema. Verifica tastiera richiesta prima di chiudere il finding.
- **Comando:** `$impeccable harden`.

### F5 · P2 · Nomi delle sezioni Arena nascosti sul web mobile

- **Posizione:** `app/table/[id]/page.tsx:530,539,548,557,566`.
- **Prova:** etichette `hidden md:inline`, con icone e nomi ARIA conservati. Il nativo mostra già i nomi: non estendere a esso questo difetto web.
- **Impatto:** un nuovo utente deve indovinare le sezioni, soprattutto Meta/Premi. Non è una mancanza di nome accessibile per screen reader.
- **Proposta:** nomi brevi sempre visibili; strip orizzontale quando necessario. Target consigliato44CSSpx web/48dp Android. I36px web non sono di per sé una violazione del minimo WCAGAA24px.
- **Comando:** `$impeccable clarify`, `$impeccable adapt`.

### F6 · P2 · Testo grande limitato e nomi di navigazione troncati sul legacy

- **Posizione:** `expo/lib/layout.ts:9`; `expo/components/ui/button.tsx:69`; `expo/components/ui/input.tsx`; `expo/app/(tabs)/_layout.tsx`.
- **Prova:** `maxFontSizeMultiplier=1.3` su controlli condivisi; sullo schermo320×640 con font130%, “Playgroups” diventa “Playgro…”. Screenshot `native-profile-font130.png`. Sul moderno411×923 a130% non ho osservato quel troncamento, ma le etichette “Profile” e “Settings” risultano molto ravvicinate (`native-modern-font130.png`). Non è stato collaudato il200%.
- **Impatto:** utenti con esigenze di lettura ingrandita; lo zoom non coincide con la vecchia generazione del device.
- **Proposta:** espansione verticale dei controlli, etichette brevi e supporto200% nei percorsi critici, senza introdurre un cap globale come soluzione al layout. Conservare il test legacy e ripetere sulla baseline moderna.
- **Comando:** `$impeccable adapt`.

### F7 · P2 · “Preferito” e “maestria più alta” sono concetti diversi

- **Web:** `app/profile/page.tsx:254`; `hooks/use-profile-deck-collection.ts:71`.
- **Android:** `expo/app/(tabs)/profile.tsx`, `personalSnapshot.favorite` e testo `Favorite/Preferito`.
- **Prova:** il riepilogo deriva da `getHighestMasteryDeck`; la stella usa `is_favorite`. Nella fixture reale, **Elfi** ha la stella mentre il riepilogo indica **Meren**. Screenshot `native-profile.png` e `native-decks.png`.
- **Impatto:** sembra che l'app non conservi il preferito scelto.
- **Proposta consigliata:** rinominare il riepilogo “Maggiore maestria”; mantenere la stella come preferenza esplicita. In alternativa derivarlo dalla stella, definendo come trattare più preferiti.
- **Comando:** `$impeccable clarify`.

### F8 · P2 · Gesture web cancellata trattata come conclusa

- **Posizione:** `components/live-game/web-live-game.tsx:261–272`.
- **Prova:** `pointercancel` richiama lo stesso callback di `pointerup`; con un bersaglio attivo può aprire la bozza danno.
- **Impatto:** un'interruzione della gesture può aprire un editor inatteso. Il difetto del callback è nel codice; la gesture di interruzione non è stata riprodotta sul browser.
- **Proposta:** cancel deve ripulire lo stato senza completare l'azione; verificare touch reale o sintetizzato, perdita capture e navigazione.
- **Comando:** `$impeccable harden`.

### F9 · P2 · Metadati Arena e peso dei contenitori

- **Posizione:** `expo/components/table/arena-command-panel.tsx:53–54,76–80`; `expo/app/table/[id]/index.tsx:622–651`; `expo/components/ui/phyrexian-panel.tsx`.
- **Prova legacy:** a320×640 non è leggibile nessuna partita prima dello scroll; nella vista Giocatori nemmeno una riga di classifica. Stagione e date occupano un riquadro annidato, con label9sp e titolo ristretto. Quasi tutti i pannelli hanno un contorno verde, quindi l'accento segnala contemporaneamente struttura, selezione e azione.
- **Interpretazione aggiornata PM:** questo risultato è un vincolo legacy, non basta a giustificare una UI compressa sui telefoni moderni. Sul moderno valutare se lo spazio impiegato produce orientamento utile oppure ripetizione.
- **Prova moderna:** `native-modern-arena.png` mostra già lo storico nella prima schermata: il finding è un affinamentoP2, non un blocco di utilizzo. In `native-modern-profile.png`, riepilogo e filtri occupano invece tutta la prima schermata prima delle schede mazzo. Qui conviene collassare i filtri avanzati mantenendo ricerca e riepilogo delle selezioni, anziché ridurre artwork o caratteri.
- **Proposta:** stagione in una riga associata ai dati; codice invito sotto “Invita”; sfondi/bordi neutri per sezioni passive e verde per azione/selezione. Conservare filtri collassabili e accesso ai preset. Sul moderno mantenere respiro e artwork; sul legacy consentire scroll e azioni raggiungibili.
- **Comando:** `$impeccable layout`, `$impeccable distill`.

### F10 · P3 · Schede mazzo web con percentuale ripetuta e troppi comandi visibili

- **Posizione:** `components/profile/profile-deck-grid.tsx:62,136,149` e barra azioni seguente.
- **Prova:** percentuale nel record e nuovamente nel footer; stella, archivio, dettagli, collegamento e manutenzione competono per attenzione. Il nativo attuale ha già un menu compatto: non proporre di aggiungerlo una seconda volta.
- **Proposta:** una sola percentuale con campione; recordV/P/N; maestria separata; Dettagli, Preferito e menu delle azioni rare. Conservare l'artwork e verificare lo scrim del testo sopra le immagini.
- **Comando:** `$impeccable distill`, poi `$impeccable polish`.

## Tre proposte di prodotto da valutare

1. **Arena orientata alla partita.** “Gioca partita” è l'azione primaria; “Registra risultato” chiarisce il percorso a posteriori. Se c'è una partita attiva, un solo invito principale “Riprendi partita”, non due pulsanti verdi diretti alla stessa route. Inviti e amministrazione diventano accessi secondari. Nessun cambio ai controller o alle regole di salvataggio.
2. **Statistiche interpretabili nella riga.** Mostrare “33% · 1 vittoria / 3 decisive”, totale4partite e1pareggio, periodo/bracket del report. La formula e l'esclusione dei pareggi sono già corrette: renderle consultabili su richiesta, senza rimuoverle. Il recap resta “periodo → anteprima → condivisione volontaria”, più vicino alle statistiche rispetto a “Gestione Arena”.
3. **Coerenza della collezione.** Portare al web il menu compatto già presente sul nativo, separare preferito da maestria e mantenere sempre accessibile l'azzeramento filtri. Il mock dei mazzi è schematico, non propone di eliminare le immagini.

## Aspetti riusciti

- Tema e immagini dei comandanti caratterizzano il prodotto; non serve una palette nuova.
- Formula del win rate, gestione dei pareggi e contesto dei report sono già esplicitati.
- Errori di statistiche/catalogo hanno retry e non vengono automaticamente presentati come dati vuoti validi.
- Stati di storico salvato/non aggiornato e caricamento parziale sono espliciti in `arena-history-status`.
- Safe area, tastiera, reduced motion e struttura modale hanno componenti dedicati.
- I filtri Arena nativi sono già collassabili, con riepilogo dello stato.
- Il nativo usa FlashList nella collezione; non c'è evidenza per accusare tutte le liste di mancata virtualizzazione.

## Detector web

Tre warning, nessun errore di esecuzione. File raw `artifacts/dev26/uiux-audit/web-detector.json`:

| Regola | Posizione | Esito della verifica |
|---|---|---|
| gradient-text | `components/ui/mana-logo.tsx:43` | Trattamento del marchio; non contato come problema UX |
| overused-font | `app/globals.css:73` | Inter per il corpo; la popolarità del font non è una ragione sufficiente per sostituirlo |
| ai-color-palette | `app/profile/page.tsx:251` | Indicatore stilistico su viola; non dimostra un difetto di accessibilità |

## Cosa non è ancora provato

- Alert web condivisi senza max-height esplicito: rischio a zoom alto/landscape e testo lungo, da riprodurre prima di classificarlo come overflow effettivo (`components/ui/alert-dialog.tsx:39`).
- Nessun confronto hardware fisico, TalkBack completo, profiling60/120Hz o misurazione prestazioni in release.
- Il banner “Open debugger to view warnings” appartiene al debug: chiuso tramite il suo controllo prima del confronto, non contato come difetto della release.
- La APK installata è la shell debug già disponibile, hash `f657dd0366cd5613decf707db7e88fd9edf61f746a6face22d18d9b36c04f937`; Metro serve i sorgenti89746b66 con backendDev. Nessuna nuova compilazione o certificazione della APK di distribuzione.
- Browser interattivo della sessione non disponibile: web reale verificato nei sorgenti e nelle evidenze archiviate, mock nuovi renderizzati con `impeccable shot`. Screenshot storici non usati per dichiarare bug attuali senza conferma nel codice.

## Mock e verifica

- `artifacts/dev26/uiux-audit/mock.html`: Arena, statistiche, mazzi; dati dimostrativi; ricerca con vuoto recuperabile; filtri statistici e finestre che dichiarano le azioni simulate.
- `artifacts/dev26/uiux-audit/confronto.html`: confronto affiancato Android reale / proposta; distingue baseline moderna e prova limite legacy.
- L'anteprima ha solo tre sezioni dimostrative: **non è una proposta di sostituire la navigazione globale Playgroups/Stats/Profile/Settings**.
- Vista moderna coerente con il criterio PM, rendering desktop1440×1000 e controllo layout legacy320×640; sintassi JavaScript verificata. Interazioni HTML non collaudate tramite click end-to-end in questa sessione.
- Screenshot nativi e dumpXML nella stessa cartella; nessun dato di account reali.

### Prova Android effettivamente eseguita

| Ruolo | Emulatore | Viewport | Esito osservato |
|---|---|---|---|
| Principale, telefoni moderni | Pixel9 / API37 / x86_64 | 1080×2424px,420dpi, circa411×923dp | Login, dashboard, Arena, Giocatori, profilo e schede; storico già visibile in prima schermata |
| Accessibilità moderna | Stesso Pixel9 | Font100% e130% | Nessun troncamento “Playgroups” a130%; spaziatura dei tab da migliorare |
| Compatibilità limite | DEV26_Core_API35 / API35 / x86_64 | 320×640px,160dpi, nav3pulsanti | Dashboard, Arena, Giocatori, profilo, schede e primo passo wizard; scroll necessario per i dati Arena |
| Accessibilità legacy | Stesso API35 | Font100% e130% | “Playgroups” troncato a130% |

Font ripristinato al100%; nessuna modifica persistente al tema. Creati e rimossi esclusivamente account e dati QA Dev. Ogni tentativo di provisioning ha eseguito cleanup, inclusi il primo tentativo senza Maestro nel PATH, lo startup Maestro non progredito e la prima attesa XML sul Pixel non ancora pronta. L'override del vecchio AVD è stato ripristinato; non è stato usato come prova moderna perché il sistema limitava l'altezza forzata a1920px. Si è passati al vero AVD Pixel9. Non scambiare questi problemi degli strumenti per regressioni prodotto. Ricevuta finale `artifacts/dev26/uiux-audit/native-cleanup.json`, `cleanupVerified=true` (4utenti,5mazzi,4partite nell'ultimo campione).

Nessuna nuova APK compilata; riutilizzata la shell il cui hash coincide con il rapporto precedente. La prova su API37 amplia il confronto visivo, non sostituisce il gate Android35 già certificato e non attesta tutte le versioni Android dal2022.

## Ordine consigliato

1. **Prima della release:** `$impeccable colorize` perF1 e `$impeccable harden` perF2–F4; correggereF7 insieme alle etichetteIT/EN.
2. **Prima tranche UI:** `$impeccable layout` e `$impeccable clarify` su Arena e statistiche, con baseline moderna. `$impeccable adapt` per testo130/200%, larghezze compatte e accessibilità dei tab.
3. **Seconda tranche:** `$impeccable harden` sul cancel gesture e sugli empty state; `$impeccable distill` sulle schede web. Riprodurre i rischi dei dialoghi prima di correggerli.
4. **Chiusura:** `$impeccable polish`, poi nuovo `$impeccable audit` sui flussi eseguiti.

Criteri di accettazione: chi avvia o riprende una partita individua una sola azione principale; il denominatore è comprensibile senza leggere un paragrafo; tutti i filtri si possono azzerare anche a risultato vuoto; TalkBack annuncia le selezioni; focus tastiera sempre visibile; artwork e statistiche non si degradano a font grande; legacy raggiungibile via scroll senza imporre quella densità al moderno.

Le azioni possono essere eseguite singolarmente o insieme, nell'ordine concordato con il PM. Questo audit e il mock non costituiscono autorizzazione a modificare o pubblicare l'app.
