# Ritocchi APK 9.3.0 — 3 dicembre 2026

## Risultato

Identità A, Sigillo, Marcellus e Inter preservati. Profilo senza Highest mastery, Archivio sotto i filtri. Header Playgroup con persone, nome più evidente, superficie verde dedicata, season in un elemento compatto separato e codice invito secondario. Azioni Play Game / Record Match e Gioca / Registra partita; resume conservato quando esiste una partita attiva. Eliminati il riepilogo Best Deck duplicato e Comebacker dai generatori e dal rendering degli award web/native. Dati storici e schema restano compatibili.

## Tastiera

Il difetto Delete Playgroup è stato riprodotto sulla precedente APK: campo coperto dalla IME. La correzione è comune ai modali, non locale al dialogo di eliminazione. Il contenitore sposta la finestra utile; KeyboardFormScrollView misura campo e viewport nello stesso sistema di coordinate e scorre quanto serve. La viewport esclude il footer: anche la conferma password resta sopra ai pulsanti. Rimossi gli spacer concorrenti e i contenitori keyboard-aware dalle liste dei risultati senza input.

L'editor mazzi personalizzato è stato allineato al medesimo owner, con altezza riducibile e azioni nel footer condiviso. I form root continuano a seguire l'input; gli Screen non scrollabili applicano l'avoidance, mentre il wizard live possiede il proprio scroll. Nessuna modifica globale allo zoom.

## Logout

La precedente UI attribuiva qualsiasi errore alla connessione. Il flusso ora revoca il dispositivo push prima di eliminare le credenziali, rinnova una volta il bearer scaduto solo per lo stesso utente e chiude la sessione locale, coerentemente con il web. Se l'SDK ha già cancellato la sessione locale, un errore della revoca Auth remota non provoca un falso alert sopra al login. Una revoca push non confermata continua a preservare le credenziali: non viene ignorata per nascondere l'errore.

Il messaggio del PM non è stato riprodotto identicamente sul server: la prova Dev autenticata di revoca push e logout ha risposto correttamente, con cleanup del solo account QA. Test automatici coprono revoca fallita, bearer scaduto, cambio utente e risultato Auth non riuscito con/senza sessione residua. Riferimento verificato: [Supabase signOut](https://supabase.com/docs/reference/javascript/auth-signout).

Logout dall'APK verificato senza alert, seguito da avvio a freddo ancora sul login. Permesso notifiche concesso; la registrazione FCM dell'emulatore era pendente e non esistevano token push QA nel database. Questa prova non certifica la consegna o la rimozione di un token FCM registrato su hardware fisico.

## Verifiche

- Web: quality 1064PASS/7skip, 92scriptPASS, build Dev56route, quattro E2E desktop/mobile PASS con cleanup. Il primo E2E usava una compilazione locale priva delle variabili pubbliche Dev: ricompilazione con il runner che carica e verifica l'ambiente, poi quattro casi verdi. Nessun deploy remoto. Ripristinata la sola annotazione Most played del profilo web, estranea alla rimozione Highest mastery, con typecheck/lint finali PASS.
- Native: quality finale881PASS/3skip; typecheck e lint PASS. I ratchet di copertura restano attivi. Le sole frazioni diminuite per la rimozione dei callback Comebacker già coperti sono state aggiornate; aggiunta verifica dell'ordine per durata mediana e dell'assenza dell'award ritirato.
- Giro completo su AVD Pixel_9 Android17/API37: 22PNG/XML verificati, telefono1080×2424/density420, font130%, tablet verticale/orizzontale e viewport320×640. Le ultime due classi sono override dell'emulatore, non hardware o vecchi OS certificati. Impostazioni ripristinate.
- Sei input con tastiera aperta e campo interamente visibile: Delete Playgroup, nome profilo, conferma password, URL mazzo, ricerca comandante, descrizione Playgroup. Italiano verificato con Gioca e Registra partita; apertura/annullamento registrazione partita, nessun risultato scritto dal giro UI.
- Dopo il giro completo da f4c6e4e, il delta finale c140f712 modifica soltanto editor mazzi e risultati comandante. Il relativo collaudo aggiuntivo ha fixture e prove separate in final-custom-forms: URL e ricerca comandante con campo e pulsanti Cancel/Save interamente sopra alla tastiera, più logout senza alert. Le acquisizioni precedenti conservano la propria provenienza.

Prove locali ignorate: artifacts/dev26/native-refinements. Il registro finale include identità dell'APK installata, log, matrice, casi tastiera e cleanup con lettura esatta degli ID. Nessuna produzione, migrazione, push del branch o modifica al checkout sorgente principale del PM.

## Consegna

APK Dev standalone 9.3.0/90300, package com.phyrexianarena.app.dev, sorgente c140f7129566ff3b7bc5eb4b5f89f7acf21d2162. 85,320,582byte; SHA-256 b0b043f3879b810576c413c86a131c1d564f13a6878bda4d320206c7f18c35c5. Firma Dev, bundle incluso, arm64-v8a e x86_64; backend supabase-dev.21life.win e API dev.21life.win, Supabase produzione assente nel bundle. Consegna nel checkout principale: artifacts/apk/21life-dev-v9.3.0-refinements.apk e checksum.

## Proposte successive

Per aumentare il carattere dell'app, priorità a una collezione mazzi Android a due colonne con artwork e statistiche compatte, e a uno storico partite più sintetico, con vincitore e mazzo subito leggibili e dettagli espandibili. Questo cambia la composizione e riduce i riquadri ripetitivi conservando la direzione cromatica approvata. Proposte, non modifiche già implementate in questa tranche.

Esito Impeccable: **ship nel perimetro verificato**, con review diretta delle superfici cambiate e dei casi tastiera. Nessuna nuova certificazione indipendente dell'intera app. Le due sessioni native QA sono state eliminate e verificate con query sugli ID esatti: gruppi, profili, mazzi e partite assenti; anche il cleanup E2E web è verificato.
