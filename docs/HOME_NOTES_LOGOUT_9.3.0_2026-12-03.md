# Home, Notes e logout 9.3.0 — 3 dicembre 2026

## Risultato e causa dei bug

Il logout segnalato dal PM era immediato con notifiche attive. Riprodotto su Dev con un dispositivo registrato: trenta POST di registrazione riusciti, poi DELETE rifiutata con429 e Retry-After3597s. Registrazione e revoca condividevano la quota30/h. Il collaudo precedente su emulatore senza token FCM registrato non copriva questo percorso.

La revoca ora usa la quota autonoma pushTokenRevoke (60/min); registrazioni già confermate con stesso utente, bearer, token e lingua non consumano altre richieste durante la stessa apertura. Cambi di token/lingua e richieste fallite continuano a registrare. La revoca push rimane obbligatoria prima della rimozione delle credenziali: nessun errore viene ignorato per fingere il logout.

Prova ripetuta sul server standalone corretto collegato a Supabase Dev: trenta registrazioni200, token presenti1; DELETE200 nonostante la quota registrazione esaurita, token presenti0. Account QA eliminato e verificato. Il fix deve essere distribuito anche sull'API Dev; il solo aggiornamento APK non modifica la quota condivisa del server precedente.

Il difetto Notes è stato riprodotto sulla APK c140f712. EditMatchModal conservava un'altezza fissa e un footer assoluto; la verifica precedente dei sei moduli non copriva questa combinazione. Il footer ora appartiene al Modal condiviso, il corpo può restringersi e lo scroll reagisce anche ai cambi di dimensione del contenuto. L'input Notes ha un nome accessibile, senza timer di focus non cancellati.

## UI e nomenclatura

Home più decisa nella direzione A: Sigillo e wordmark più presenti su Android, primo Playgroup con superficie lime piena e testo scuro, azione Apri scura, gruppi successivi più quieti. Ordine dei gruppi e resume per gruppo conservati; nessun significato di preferito o raccomandato è attribuito alla prima posizione. Creazione e ingresso usano azioni secondarie delineate. Web coerente con la stessa gerarchia e contrasto delle azioni verificato. Nessun nuovo asset o palette.

Play Game per il gioco live; Edit Match e Record Match per risultati registrati, con Modifica partita e Registra partita in italiano. Rimossi Battle/battaglia dai testi UI pertinenti, inclusi stati vuoti e feedback. Chiavi interne, dati salvati, contratti API e nomi dei mazzi/gruppi personali restano compatibili.

## Verifiche

- Quality web1065PASS/7skip e92scriptPASS; native883PASS/3skip; ratchet di copertura invariati.
- Build web Dev56route e APK Dev standalone dal commit e06fb069b84c7f1551147e3358f2c752b4867c9e. Quattro E2E web desktop/mobile PASS con cleanup e controllo Axe della home e della classifica: nessun finding critical/serious.
- Notes con tastiera aperta su telefono, testo130% e tablet orizzontale: campo visibile sopra a IME e footer. Test multilinea, Save con tastiera aperta e riapertura; readback reale conferma le note e lascia invariati vincitore, quattro partecipanti e relativi mazzi.
- Home su telefono,130%, tablet verticale/orizzontale e viewport320×640. Le ultime classi sono override dello stesso AVD Pixel_9 Android17/API37, non hardware o vecchi OS certificati. Impostazioni ripristinate. Le acquisizioni della matrice provengono da ec518bbb, con sorgenti native uguali a e06fb069; l'APK finale è stata installata e ricontrollata su home/Notes/logout con confronto hash.
- Dispositivo tornato al login senza alert. Il caso con token registrato e quota esaurita è verificato attraverso API e database reali, separatamente dalla disponibilità FCM dell'emulatore; nessuna certificazione di consegna push su telefono fisico.
- Dati QA e account rimossi; letture degli ID esatti confermano gruppi, profili, mazzi e partite assenti. La redazione dei log Windows ha incontrato EBUSY sul log della preview ancora aperta, dopo il cleanup DB: preview propria fermata, assenza account riconfermata e redazione conclusa. Nessuna produzione o migrazione.

Prove ignorate in artifacts/dev26/home-notes-logout: confronto quota prima/dopo, salvataggio note, matrice PNG/XML, APK installata, cleanup e ripristino impostazioni. Review diretta Impeccable: **ship nel perimetro verificato**; non un nuovo audit indipendente dell'intera app.

## APK e distribuzione Dev

Consegna locale artifacts/apk/21life-dev-v9.3.0-home-fixes.apk nel checkout principale. Package com.phyrexianarena.app.dev,9.3.0/90300,85,320,335byte. SHA-256 6c72a87801c99f9021187293179ef130571cebc9d96d0b7a664474a7b224a6b6. Firma Dev, bundle autonomo, ABIarm64-v8a/x86_64, zipalign16KiB e URL Supabase/API Dev verificati; URL Supabase produzione assente.

Destinazione API/UI web: dev.21life.win, applicazione Dokploy Dev DockerfileNode24.21, branch feat/dev26-approved-ui-ux. Nessun merge, tag o deploy produzione. La prova di accettazione del deploy e lo SHA remoto finale sono registrati in deployment-proof.json; l'esito della build remota non viene monitorato, come da workflow PM.
