# Artwork e uso al tavolo — 9.3.0 Dev

Mandato PM: ottimizzare caricamento artwork e interazione al tavolo, mantenendo identità A/Sigillo/Marcellus/Inter. Implementazione nel worktree21life-dev26, branch feat/dev26-approved-ui-ux. Nessun nuovo report, refactor backend, migrazione o deploy remoto.

## Artwork

- Il profilo e il catalogo Playgroup non avviano più il download dell'intera collezione/storico. I DeckImage montati dalla lista virtualizzata continuano a risolvere e conservare l'artwork necessario.
- Risolvere il nome di un comandante conserva solo l'immagine primaria; le altre stampe rimangono disponibili nel selettore, che carica le proprie immagini.
- Lavoro persistente in background limitato a2 download, con la coda on-demand separata. Il precaricamento delle immagini dei mazzi selezionati per giocare usa quella coda; la ricerca per nome serve soltanto se manca un URL.
- Il riscaldamento Expo usa disk, evitando di chiedere anche il mantenimento in memoria delle immagini precaricate. Cache persistente e controlli dei file restano presenti.
- Un URL di stampa scelto esplicitamente prevale sul default già memorizzato per il comandante. Deduplicazione e riuso della cache verificati nei test.
- Sul web gli artwork del tavolo sono eager/high priority; quelli della collezione mantengono lazy loading.

Prova strumentata di policy con I/O simulato, prima/dopo:8→1 download per il fallback con8 stampe,12→2 download persistenti in background contemporanei su Android. Non è un benchmark di rete, FPS o RAM su una collezione reale; le osservazioni meminfo conservate non vengono usate per attribuire un guadagno quantitativo.

## Tavolo

- Una nuova sequenza touch azzera lo stato della pressione precedente: annullare una pressione lunga non consuma il prossimo tocco. Rientrare nello stesso gesto non produce un ulteriore incremento breve.
- Sul web il timer della pressione lunga viene eliminato allo smontaggio del pulsante; puntatori secondari e pulsanti mouse diversi dal primario non avviano il timer.
- Target danni/KO/ripristino di almeno48dp su Android. Il KO conserva il glifo piccolo, con un contenitore tattile più ampio. I contatori laterali non estendono più la propria area verso le azioni vicine.
- Vite con fondo locale scuro per gli artwork chiari, cifre adattate allo spazio disponibile e area verticale distinta dai dettagli danno. Numeri grandi preservati sui telefoni moderni; disposizione più stretta sotto170dp di altezza del pannello ruotato.
- La partita veloce richiede conferma del KO come il live Playgroup. Annullamento, conferma e Undo conservano i risultati attesi.

## Verifica

- Quality web:1068PASS/7skip,92 test script e ratchet163file; l'importazione di tipi del test native è stata corretta e il gate Knip finale passa. Quality native:890PASS/3skip, ratchet151file. Soglie invariate.
- Dopo le rifiniture grafiche: lint/typecheck pertinenti, build web56route e build Android finale PASS. Web costruito da921b02c2; il suo runtime è identico al web nel sorgente finale230410ee. APK costruita da230410eeb305f5a52a7082979e9d0ab11922c2dc.
- Browser desktop/mobile:6/6 casi life-feedback normale/movimento ridotto sistema/app,4/4 casi nuovi pressione lunga/annullamento/tocco successivo e artwork bianco. L'assert sul colore verifica i pixel del colore effettivo, compatibile con la serializzazione oklab del browser.
- Android: flussi reali ±1, pressione lunga +10, Undo, KO annullato/confermato e Undo eseguiti durante la tranche; codice delle interazioni invariato nelle rifiniture finali. Sulla APK finale: valore100, pressione lunga, KO annullato e apertura dettagli; a320×640, sei giocatori, incremento Player1 e conferma KO annullata senza cambiare la vita. Test unitari separati coprono l'annullamento del gesto native.
- Review diretta Impeccable delle capture finali: telefono con100 vite, tablet portrait/landscape,320px con4/6 giocatori e telefono con6 giocatori/testo130%. Numeri e azioni non si sovrappongono nelle capture accettate. Le prove sono su emulatore, non hardware legacy fisico.
- La review ha intercettato una sovrapposizione introdotta nella prima variante compatta: corretta usando coordinate esplicite e uno spazio separato per la lettura delle vite. Le prime capture di login durante i cambi viewport e la capture130% incompleta non fanno parte delle prove accettate; l'ingresso è ripetuto dalla UI e la capture130% finale con6 giocatori mostra tutti i controlli.

Prove in artifacts/dev26/artwork-table: before-budget.log, targeted-native.log, quality-web.log, knip-web-final.log, quality-native-final.log, build-web-final.log, build-native-delivery.log, e2e-web.log/e2e-web-final.log, native-phone-verified.log, native-delivery.log, native-six-delivery.log. Capture accettate: phone-table-final.png, phone-three-digits-final.png, phone-damage-final.png, phone-font130-six-final.png, tablet-landscape-final.png, tablet-portrait-final.png, legacy-four-final.png, legacy-six-final.png e web-*-bright-table.png.

Nessun account o dato backend creato per questa QA. Dati locali del dispositivo QA cancellati, viewport/densità/font ripristinati e preview locale propria fermata.

## APK consegnata

artifacts/apk/21life-dev-v9.3.0-artwork-table.apk nel checkout principale. Package com.phyrexianarena.app.dev,9.3.0/90300,85,320,246byte. SHA256 a24a39bc0abc193984c64bcae9394500ed2b54d4558edb0c647122471493da3c. Firma Dev, bundle autonomo, ABIarm64-v8a/x86_64, allineamento16KiB e URL Supabase/API Dev verificati. APK installata estratta e confrontata tramite SHA256; corrisponde alla consegna. Nessun push/deploy: le modifiche web sono pronte e verificate localmente.
