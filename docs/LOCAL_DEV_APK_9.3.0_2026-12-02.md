# APK Dev locale 9.3.0

Preparata su richiesta PM il 2 dicembre 2026 per installazione sul telefono. Sorgente `293a2e6c14ed1fee3dbb6b481546a2df6671f590`, branch di prova `feat/dev26-approved-ui-ux`, worktree separato `21life-dev26`. Include l'identità approvata e gli ultimi derivati trasparenti del Sigillo. Nessun push, release pubblica o deploy remoto in questa tranche.

File consegnato nel checkout principale: `artifacts/apk/21life-dev-v9.3.0.apk`, con checksum adiacente `.sha256`.

| Proprietà | Verifica |
| --- | --- |
| Versione / versionCode | 9.3.0 / 90300 |
| Package | com.phyrexianarena.app.dev |
| Backend incorporato | https://supabase-dev.21life.win |
| API / sito | https://dev.21life.win |
| ABI | arm64-v8a, x86_64 |
| Dimensione | 85,317,567 byte |
| SHA-256 | 857a10bcfd9dbd2c48f56101df84e3216122dc4b0e72ac20fb57165d0086cc8f |

Compilazione locale Gradle `:app:assembleRelease`, Node24.21, SDK36, NDK27.1.12297006. Bundle Hermes incluso, APK non debuggable, firma di sviluppo verificata con apksigner e allineamento zipalign16KiB PASS. MinSDK24. Il bundle contiene gli URL Dev e non gli URL Supabase di produzione controllati. È un pacchetto autonomo: Metro non serve. Il package Dev permette l'installazione accanto alla variante di produzione.

La configurazione Firebase client reale è stata recuperata usando EXPO_TOKEN di `.env.local`: lettura della credenziale FCM Dev da EAS, scambio OAuth limitato a Firebase readonly e download del client Android corrispondente al package Dev tramite [getConfig](https://firebase.google.com/docs/reference/firebase-management/rest/v1beta1/projects.androidApps/getConfig). Chiave privata e access token sono rimasti in memoria; nell'APK entra solo la configurazione client. Nessuna modifica remota, fixture sintetica o aggiramento del gate Firebase.

Il primo build ha fallito in mergeExtDexRelease: il daemon conferma `OutOfMemoryError: Metaspace` con limite512MiB. Ripreso senza clean con heap4GiB/metaspace2GiB e quattro worker nel progetto Android generato e ignorato da Git. Un tentativo intermedio ha rifiutato il parametro JVM per quoting Windows; corretto usando gradle.properties locale. Build finale PASS in1m39s, 808task, 746riutilizzati. Controllo preventivo registrato nella checklist pre-build.

Prove locali in `artifacts/dev26/local-dev-apk`: environment-proof.json, final-build-result.json, final-build.log, apk-proof.json, apk-badging.txt e apk-signature.txt. Nessuna installazione o certificazione runtime sul telefono del PM effettuata; nessun dispositivo ADB risultava connesso.
