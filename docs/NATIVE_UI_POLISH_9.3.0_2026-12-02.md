# Correzioni dopo la prova APK 9.3.0

## Contratto della revisione

Rifinitura dell'interfaccia operativa esistente, guidata dal feedback esplicito del PM: «togli quel […] tasto help da ovunque», guida iniziale ammessa; persone al posto del cubo Playgroup; intestazione nome/descrizione/season pulita, senza spiegazione permanente di Play live; calcoli dietro un piccolo «?»; tutti e cinque i pulsanti del Playgroup disponibili senza scorrimento orizzontale; Notifications senza parola spezzata. Il PM chiede inoltre un giro dell'app per correggere difetti analoghi.

Restano A, verde/nero/lime, Sigillo approvato, Marcellus per il marchio e Inter per l'interfaccia. Nessun nuovo mondo grafico o comp richiesto. Il riferimento vincolante è il comportamento richiesto dal PM, documentato anche nella checklist unica e nel DESIGN aggiornato. Nessun aumento o ripristino globale dello zoom in questa tranche.

## Implementazione

- Guide chiuse senza pulsante Help residuo, web e native; rimossa anche la voce Help dagli strumenti live. Guida iniziale e relative preferenze conservate.
- Icona Playgroup con persone nel registro condiviso e nei due SVG web compatibili.
- Header Playgroup con nome, descrizione, season e date compatte; spiegazione Play live rimossa. Secondaria Record result più compatta, Indietro con target48dp.
- Cinque tab di pari larghezza, senza ScrollView orizzontale. Con caratteri ingranditi o viewport stretta vengono disposte su due righe, tutte disponibili.
- Calcoli di classifiche giocatori, mazzi e award dietro «?»: disclosure al tap su Android, hover/clic/tastiera sul web. Nessuna modifica alle formule.
- Notifiche: titolo su riga autonoma, azioni sotto; eliminata la barra laterale decorativa. Normalizzati solo titoli legacy noti che contenevano Arena; nomi e corpi personalizzati rimangono invariati.
- Corretti contrasto dei numeri delle classifiche, accenti laterali delle card, etichette decorative negli award e testi introduttivi ridondanti. I contatori tecnici dello storico completamente caricato sono nascosti; restano stati parziali, errori e avvisi sui dati non verificati.

## Difetto funzionale trovato durante il giro

Il log reale dell'APK mostrava `cannot add postgres_changes callbacks […] after subscribe()` per notifiche e richieste Archidekt, seguito dal fallback generale. Il client SDK installato riutilizza un canale con lo stesso topic mentre la rimozione asincrona precedente può essere ancora in corso. Non era un problema dei dati del gruppo.

Tre owner native ora usano topic con UUID per apertura, dipendenze su userId stabile e guardie active alla chiusura. Filtri utente, callback e rimozione del canale restano locali al proprio owner; nessuna migrazione o modifica server. Tre regressioni esercitano l'SDK installato, riproducono il rifiuto del vecchio canale e verificano la riapertura senza collisione. Riferimento API verificato: [Supabase subscribe](https://supabase.com/docs/reference/javascript/subscribe).

## Prove e limiti

La directory ignorata `artifacts/dev26/native-polish` contiene log, APK/source proof, screenshot Android non modificati, XML accessibilità e matrice viewport. Il device è un AVD Pixel_9 con Android17/API37, non un iPhone: modello/fingerprint e dimensioni effettive sono registrati in device-proof.json. Le prove tablet e legacy usano override della viewport dello stesso emulatore; non certificano hardware fisico o vecchie versioni Android.

I dati sono fixture QA dedicate su Supabase Dev. La prima sessione interrotta è stata ripulita verificando le identità e la rimozione; la sessione finale ha il proprio registro. I prompt di permesso Android non sono screenshot validi della home e vengono esclusi dalla matrice finale. Il giro finale parte dall'APK ricompilata e da un avvio a freddo; impostazioni di font, densità, dimensioni e modalità notturna vengono ripristinate.

Controlli completati: qualità web1064PASS/7skip e92script, native874PASS/3skip; build web56route e APK Dev standalone; quattro E2E web desktop/mobile su guida e disclosure PASS con cleanup. I report E2E web ricchi usano dati analitici controllati con autenticazione e membership reali delle fixture, senza modificare partite reali.

Giro runtime completato con 22 acquisizioni finali e relativi XML: telefono, testo al130%, tablet verticale/orizzontale e viewport legacy. Avvio a freddo e navigazioni dopo il fix senza errori JS o collisioni dei canali; impostazioni dell'emulatore ripristinate. Review Impeccable indipendente completa: **ship** sulle schermate verificate, documentata nel report adiacente. Cleanup delle fixture Dev completato e verificato, incluse le quattro utenze QA e il gruppo finale.

La prova Realtime sull'APK installata ha ricevuto un INSERT dedicato senza cambiare schermata: contatore notifiche da3 a4. Dopo la cancellazione verificata del dato QA, il normale cambio schermata ha ripristinato3; la consegna automatica del DELETE senza refocus non è stata verificata e non viene certificata. Nessuna modifica allo schema o al server.

APK consegnata: `artifacts/apk/21life-dev-v9.3.0-ui-fixes.apk` nel checkout principale del PM, 85,317,814byte, SHA-256 `a6db7a10c3940bd790eb4f3b3dc2ba5c87b033aeea95e2fcc1822646e2a7530f`. Sorgente runtime `b4391d818b01dd586e952e37a22cddfd82ed55a6`; package `com.phyrexianarena.app.dev`, versione9.3.0/90300. Firma Dev e bundle standalone verificati; hash dell'APK installata uguale alla consegna. Backend Supabase Dev e API Dev verificati nel bundle, URL Supabase produzione assente.

Nessun push, merge, nuovo deploy remoto o pubblicazione di produzione. La verifica non certifica push notification, TalkBack, scritture di risultati o tutte le condizioni di rete sul telefono del PM.
