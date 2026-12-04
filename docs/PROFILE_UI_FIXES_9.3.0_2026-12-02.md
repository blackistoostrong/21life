# Correzioni profilo e logo 9.3.0

Feedback PM del 2 dicembre 2026 sulle schermate reali di Dev. Implementazione nel worktree `21life-dev26`, branch di prova `feat/dev26-approved-ui-ux`; checkout principale del PM preservato.

- Filtri: ricerca e ordinamento su una riga desktop, colori su una riga dedicata; disposizione verticale su telefono. Riutilizzati i simboli mana SVG esistenti, con nomi accessibili e selezione annunciata. Ricerca e icona condividono un contenitore flex; niente posizionamento assoluto rispetto a una cella allungata.
- Account: rimosso l'avatar fisso e lo spazio decorativo associato; identità e azioni Nickname/Password precedono Archidekt. Rimossa anche l'etichetta decorativa PLAYER CARD e migliorato il contrasto del placeholder Archidekt.
- Mazzi: pulsante con tre punti e menu Radix in portal, esterno al flusso della card. Azioni e permessi esistenti preservati; voci nominate, gestione collisioni, chiusura esterna/Escape e ritorno del focus.
- Sigillo: derivato con alpha reale, estratto tramite image_gen dal master approvato. Nuovo percorso web `public/brand/sigillo-transparent.png` per evitare la vecchia risorsa in cache. Aggiornati i derivati UI/splash Expo; master originali e icone launcher invariati. Prompt esatto in `public/brand/sigillo-transparent-prompt.txt`, metodo/hash in `public/brand/asset-provenance.json` e metadati incorporati nei PNG. DESIGN.md riconcilia la precedente restrizione con la nuova istruzione esplicita del PM.

## Verifiche

- Quality web: 1063 test PASS, 7 skip; 92 test script PASS. Due regressioni mirate dei filtri PASS.
- Build produzione Next: 56 route, TypeScript PASS; ripetuta dopo le due correzioni emerse dalla review.
- E2E autenticati: desktop e mobile PASS, ripetuti sul build finale; fixture Dev eliminate con readback. Catalogo QA controllato di 31 mazzi, non dati di un account PM.
- E2E: simboli/nome accessibile, recupero filtro vuoto, centratura ricerca, menu con cinque azioni, altezza card invariata, limiti viewport, Escape/focus, apertura del collegamento lista, chiusura esterna e assenza overflow orizzontale. Zero violazioni axe serious/critical sulla superficie menu.
- ESLint dei componenti modificati, `git diff --check`, budget web 3.64 MiB/18 MiB e verifica asset/alpha/safe-area PASS. Scansione Impeccable eseguita una volta: advisory revisionati; nessun ulteriore passaggio detector dopo le correzioni.
- Sei catture finali esaminate: `artifacts/dev26/profile-ux-fixes/profile-{desktop,mobile}-{top,filters,menu}.png`. Review indipendente completa richiesta nuovamente dopo il feedback PM; esito in report adiacente.

Nessuna modifica backend, schema o produzione. I derivati Expo sono verificati come asset; questa tranche non certifica un nuovo runtime Android e non distribuisce APK. Il deploy di prova Dev mantiene il branch feature già autorizzato; il successivo deploy ordinario dovrà ripristinare il branch Dokploy `Dev`.
