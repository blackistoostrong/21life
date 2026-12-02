# Dev9.3.0 — build fallita del1dicembre2026

Diagnosi del2dicembre2026. La riga Dokploy `E6OdtXQrQ_rkoSA_lsuN3` e il file log erano già assenti al controllo. Il servizio di pulizia02:42UTC ha registrato0rimozioni: il record era stato eliminato prima; il log del servizio Dokploy mostra anche la pulizia interna23:50UTC, senza permettere di attribuire con certezza a quel solo evento la cancellazione.

La cronologia Buildx ha conservato il build `x6z60v18icknlqzawmbccwlrh`, sorgente `8c8e1195bf4155f5248e448a9a2197baafb637bc`, inizio01Dec19:53:11UTC, fine19:58:06UTC. `docker buildx history inspect/logs` accetta il ref breve; il ref completo restituito da history ls non ha funzionato per queste letture.

## Causa verificata

Next ha compilato con successo in81secondi, poi il typecheck è fallito:

- `native-live-scope.tsx`: manca `expo/hooks/use-live-game-command-scope`;
- `native-match-owners.ts`: mancano `use-arena-match-write` e `use-arena-match-form-command`;
- errore conseguente TS7006 sul parametro `signal`.

Il contesto Docker esclude `expo/*` eccetto `expo/lib`, ma includeva `tests`. Il tsconfig web seleziona anche i file test; le fixture E2E native richiedevano quindi sorgenti assenti. Il controllo nel checkout completo non riproduceva questo contesto incompleto. Nessun errore del nuovo logo o delle schermate è emerso dal log.

Problema aggiuntivo: Nixpacks1.41.0 ha installato Node24.10.0, sotto il minimo24.21 del progetto, segnalando EBADENGINE. Questo warning non è il comando che ha interrotto il build: il blocco effettivo è TypeScript.

## Correzione

- `.dockerignore` esclude `tests` e gli artifact locali; il typecheck ordinario completo rimane invariato e non viene disabilitato.
- Build Dev da riallineare al Dockerfile canonico, già fissato a Node24.21.0 con digest multiarch verificato anche per linux/arm64.
- Aggiunti al Dockerfile i due arg pubblici Sentry già configurati su Dev, per conservarli nel passaggio da Nixpacks. Nessuna credenziale server aggiunta all'immagine.
- Controllo diagnostico TypeScript del contesto: riprodotte esattamente le4diagnostiche prima della correzione;0diagnostiche senza i test nel contesto di produzione. Non è un'esecuzione Docker completa.
- Checklist pre-build aggiornata per controllare contesto reale e toolchain, oltre al checkout completo.

Le prove redatte e la verifica prima/dopo sono in `artifacts/dev26/uiux-deploy-failure/`. Nessuna modifica al backend, alla produzione o agli asset UI in questa correzione. Il nuovo deploy Dev va attestato con ID/SHA/avvio, senza confondere l'accettazione con un build riuscito.

Riavvio accettato: deployment `2vpNNczJnYzcUZFmxJECV`, commit `6e410f5a2ba5e89445f8a6577cbf7fb78efbb0ac`, stato iniziale running, builder Dockerfile. Impostazione autoDeploy originale ripristinata. Nessuna attestazione di completamento del nuovo build.
