# Audit e miglioramento del pannello admin web

Data: 15 dicembre 2026. Base: `origin/Dev`, `37e59eae1584636667ff7e1e217b9e00b513c926`, versione 9.3.2. Branch: `improvement/admin-account-management`.

## Obiettivo e criteri di accettazione

- Cercare un account prima di mostrarne i campi di modifica.
- Aprire esplicitamente profilo o lista mazzi dell'utente scelto.
- Conservare importazione, creazione manuale, aggiornamento, modifica comandante/art, collegamento e cancellazione già disponibili per i mazzi.
- Cercare, filtrare e ordinare i playgroup per gestire e monitorare la popolazione del portale.
- Collegare la gestione al report utenti e alle sezioni operative esistenti, preservando autorizzazioni e comportamento degli account ordinari.

## Riscontri e interventi

| Riscontro | Intervento |
| --- | --- |
| Il profilo admin caricava la directory e mostrava un campo nickname per ogni account. | Ricerca lato database con debounce, valori letterali escapati, ID esatto e pagine da 20 account. Modifica profilo aperta su richiesta; la directory personale legge soltanto l'account autenticato. |
| Catalogo e statistiche admin erano globali anche quando si voleva gestire una sola persona. | Nessun caricamento senza proprietario selezionato. Riuso delle RPC personali `get_profile_catalog_page_v2` e `get_profile_deck_performance_v2`, che già verificano account chiamante e autorizzazione admin. Nessun nuovo privilegio, endpoint o SQL. |
| Il destinatario dei nuovi mazzi poteva essere scelto indipendentemente dalla collezione visualizzata. | Proprietario unico per lettura, importazione e creazione; il dialogo mostra il destinatario senza un secondo selettore. Scope di editor, importazioni e comandi comprendente l'account selezionato; cambio proprietario disabilitato durante scritture attive. |
| La sola apertura del pannello poteva avviare arricchimento/importazione automatica. | Enrichment e autosync automatici sospesi nella gestione admin. Gli strumenti espliciti restano disponibili. |
| Report utenti e gestione del profilo erano separati. | Collegamento “Profilo e mazzi” per ogni riga del report, con ricerca esatta dell'ID nel pannello; navigazione condivisa tra report, utenti/mazzi, playgroup, monitoraggio e log. Impostazioni personali admin richiudibili. |
| La vista playgroup era una raccolta di grandi schede senza strumenti di selezione. | Tabella admin con creatore, giocatori, partite totali, data e apertura del gruppo; codice invito ancora copiabile. Ricerca per nome/descrizione/creatore/codice, filtri con/senza partite e 0/1–3/4+ giocatori, ordinamento per nome/data/giocatori/partite in entrambe le direzioni e reset. |
| Il conteggio membri dipendeva dal trasferimento delle righe di membership. | Conteggi relazionali PostgREST e caricamento dei gruppi in pagine da 500, con ordine stabile; nessun trasferimento delle singole partite. |

Il profilo modificabile usa i campi esistenti: nome visualizzato e username Archidekt. ID e username di accesso identificano l'account e restano in sola lettura. Email, conferma, accessi e conteggi restano disponibili nel report amministrativo preesistente. Questa modifica non introduce cancellazioni account, cambi password altrui o cambi di ruolo.

## Affidabilità e verifiche

Il proprietario del catalogo cambia insieme al contesto cancellabile già presente. Le risposte tardive non sostituiscono la collezione del nuovo account. Ricerca e salvataggio profilo hanno deadline di 15 secondi e cancellazione allo smontaggio; una scrittura deve restituire la riga aggiornata prima di mostrare successo. Le bozze restano disponibili dopo un errore o timeout e gli invii duplicati sono bloccati.

Verifiche mirate: 19 nuovi test su ricerca/paginazione/escaping, destinatario, scritture fallite, timeout, doppio invio, smontaggio, cambio proprietario, metriche circoscritte e filtri/ordinamento/conteggi oltre il cap API. Aggiornata anche la regressione Playwright esistente del profilo admin al nuovo flusso di ricerca e modifica.

Verifica completa web: `npm run quality` PASS sul codice finale, con Node 24.21.0 e lockfile verificati: lint (zero errori; un warning preesistente in `ops/site-click-counters/worker.mjs`), TypeScript, 1.107 test passati e 7 skip preesistenti, coverage/ratchet, verifiche sicurezza e confini architetturali, 100 test degli script, 110 checksum migrazioni e dipendenze/knip. Nessuna soglia ridotta o controllo escluso. Nessuna build di rilascio o produzione compilata.

## Limiti e consegna

- La connessione al browser gestito è bloccata dal client desktop: “Browser attachment requires a network policy”. Nessuna attestazione di verifica visiva desktop/mobile o di esecuzione Playwright in questa sessione.
- Nessuna query o scrittura a database remoto, migrazione, deploy, tag o pubblicazione eseguita.
- Il checkout primario era fermo a `bac40b9c`, 335 commit dietro Dev. Le prove iniziali su quel checkout non certificano la consegna: i suoi file applicativi sono stati ripristinati e il lavoro è stato adattato all'architettura attuale in un worktree separato. Registri e modifiche locali del PM preservati.
- Toolchain del worktree allineata a Node 24.21.0 e a entrambi i lockfile con installazioni indipendenti; Next 16.4.6 e Vitest 5.0.3. Nessuna modifica alle dipendenze dichiarate.
