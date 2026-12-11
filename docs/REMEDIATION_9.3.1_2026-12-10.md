# Correzioni dell'audit 9.3.1 — 10 dicembre 2026

Il PM ha rinviato esplicitamente la telemetria di versione/anzianità coda.
Gli altri gruppi di rilievi sono oggetto di questa manutenzione; versione
9.3.1/90301, tag e APK pubblico restano invariati. Nessuna nuova APK/IPA richiesta.
Il rapporto iniziale resta in `AUDIT_9.3.1_2026-12-10.md` come fotografia precedente.

## Interventi operativi verificati

- Backup automatico produzione aggiornato al produttore v2 già collaudato Dev.
  Script/producer installati con copia di rollback root-only; selettori del vero
  Compose produzione separati dai segreti. Cron 03:00 UTC e retention 7 conservati.
  Primo pacchetto `supabase-production-20261210T081911Z`: checksum e copia sul
  remote crypt verificati. Il percorso del job schedulato è stato eseguito davvero.
- Restore dello stesso pacchetto scaricato dal remote: 65 tabelle con conteggi e
  owner/ACL di tabelle e schemi uguali; sei file Storage con hash e xattr uguali;
  tutti gli oggetti referenziati leggibili. Due utenti sintetici creati solo nel
  clone verificano Auth, REST e dinieghi cross-user; SMTP disabilitato, rete interna
  senza porte pubbliche, nessun worker push. Restore 20,40 secondi, cleanup PASS.
  Nessuna scrittura sui dati di produzione durante la prova di restore.
- Il primo avvio del verificatore non attendeva la disponibilità di Storage prima
  di creare il bucket sintetico; prova fallita e clone rimosso. Aggiunto un check
  di readiness in lettura prima dei comandi; la prova completa successiva passa.
  Non è stato modificato Storage produzione per rendere verde il test.
- Dependabot alerts e security updates, secret scanning e push protection attivati
  e riletti via API. I 15 alert iniziali sono 14 medium e uno low, coerenti con gli
  advisory dell'audit; nessun high/critical. Le patch dipendenze restano una tranche
  separata, senza major forzate o eccezioni nuove.
- Recuperati dalla build originale `47336241283`, SHA tag `305d7076`, checksum e
  SBOM web/Android. Il validatore release conferma APK/hash/versioni; aggiunti solo
  i tre allegati mancanti, poi scaricati e verificati byte per byte. APK pubblico
  SHA256 `a03857354d6b920a918e881390023ed011ef235c90ce5aeec275a2bb9e1f3cd4`
  immutato; tag e identità degli asset preesistenti preservati.

## Correzioni sorgenti

- `scripts/build-source.cjs` ricava lo SHA dal checkout, incluse refs packed,
  detached HEAD e worktree. Il contesto Docker include soltanto HEAD/refs, senza
  configurazione Git, credenziali o oggetti. `next.config.js` congela lo stesso
  SHA per readiness server e label pubblica: variabili runtime vecchie non possono
  rinominare l'immagine compilata. Archivi senza Git accettano solo SHA espliciti
  validi; in assenza di provenienza dichiarano `unknown`.
- Il test di risposta persa conserva l'interruzione degli ACK anche per i retry
  del vecchio documento, fino alla navigazione di reload. Verifica così un intento
  terminale realmente pendente e il recupero sul nuovo documento, senza gareggiare
  con un retry automatico già riuscito. Resta l'oracolo indipendente di esattamente
  un match per flusso; nessuna attesa o soglia applicativa è stata allentata.
- Il gate Android conserva tre core phone e un core tablet obbligatori. Il tablet
  parte da un emulatore/accessibility server nuovo e dallo stesso APK CI; nessun
  retry dei test falliti e nessuna modifica al runtime Android distribuito.
- Audit npm su Windows: risoluzione della CLI dall'invocazione npm o dalla sua
  installazione nel PATH, anche con Node portabile separato. Nessuna shell per
  lanciare npm e nessun cambiamento alle soglie di sicurezza.
- Il verificatore recovery supporta anche il restore di un pacchetto produzione
  esistente. In questa modalità non contatta il Compose sorgente: configurazione
  e mount provengono dal pacchetto cifrato. Il normale runner Dev resta Dev-only.
  I selettori espliciti Dev hanno precedenza sul file recovery del job produzione.

## Verifiche e consegna

Quality locale web: 1.079 PASS / 7 skip, 100 contratti script, ratchet 163 file;
audit npm operativo PASS senza high/critical. Drill Dev sul verificatore aggiornato
PASS con cleanup. Le verifiche di build/browser e CI finale, merge e deploy web
sono registrate nella voce del task in `.agents/PROJECT_CHECKLIST.md`.

Evidenze private in `artifacts/remediation-931/`: non pubblicare l'intera directory.
Le copie giornaliere legacy precedenti non diventano retroattivamente v2. Il DB è
uno snapshot; Storage è acquisito separatamente. La prova non certifica perdita
totale della VM o un RPO/RTO contrattuale.
