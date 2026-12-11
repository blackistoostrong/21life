/* Real product captures; demonstration accounts are identified in the captions. */
window.renderHome = function renderHome({ t, button, url, APP }) {
  return `<section class="home-opening" aria-labelledby="hero-title">
    <div class="opening-copy">
      <h1 id="hero-title">${t('Contavita e statistiche<br>per <em>Commander.</em>', 'Life counter and statistics<br>for <em>Commander.</em>')}</h1>
      <div class="opening-invitation">
        <p class="lead">${t('Conta vite e danni su un telefono o tablet condiviso. Quando la partita finisce, salva il risultato nel playgroup.', 'Track life and damage on a shared phone or tablet. Save the result to your playgroup when the game ends.')}</p>
        <div class="actions">${button(APP, t('Apri 21Life', 'Open 21Life'), true)}${button(url('download'), t('Scarica per Android', 'Download for Android'))}</div>
        <p class="opening-details">Android <span aria-hidden="true">·</span> Web</p>
      </div>
    </div>
    <figure class="table-proof">
      <a href="/assets/web-live-table.png" target="_blank" rel="noopener" aria-label="${t('Apri la schermata del tavolo a dimensione intera', 'Open the full-size table screenshot')}"><img src="/assets/web-live-table.png" width="1440" height="1000" alt="${t('Tavolo reale 21Life con quattro giocatori, vite e comandi ruotati verso ogni posto', 'The actual 21Life table with four players, life totals and controls rotated toward each seat')}" fetchpriority="high" decoding="async"></a>
      <figcaption><span>${t('Contavita web con quattro giocatori di esempio.', 'Web life counter with four example players.')}</span><a href="/assets/web-live-table.png" target="_blank" rel="noopener">${t('Apri la schermata', 'Open screenshot')}</a></figcaption>
    </figure>
  </section>
  <section class="group-story" id="experience" aria-labelledby="group-title">
    <div class="group-story-copy">
      <h2 id="group-title">${t('Playgroup e partite', 'Playgroups and matches')}</h2>
      <p>${t('Nel playgroup trovi partecipanti, stagioni, risultati e classifiche.', 'The playgroup shows members, seasons, match results and rankings.')}</p>
      <ul class="play-sequence">
        <li><h3>${t('Riprendi una partita', 'Resume a game')}</h3><p>${t('Se hai lasciato una partita in corso, puoi riaprirla dalla home.', 'Reopen an unfinished game from the home screen.')}</p></li>
        <li><h3>${t('Gioca o registra il risultato', 'Play Game or Record Match')}</h3><p>${t('Gioca apre il contavita live. Registra partita serve per inserire una partita già conclusa.', 'Play Game opens the live counter. Record Match adds the result of a game you have already finished.')}</p></li>
        <li><h3>${t('Aggiungi ospiti', 'Add guests')}</h3><p>${t('I giocatori senza account possono partecipare come ospiti.', 'Players without an account can join as guests.')}</p></li>
      </ul>
      ${button(url('guida'), t('Leggi la guida', 'Read the guide'))}
    </div>
    <div class="android-captures">
      <figure><img src="/assets/android-home.png" width="1080" height="2424" alt="${t('Home Android con i comandi per entrare, creare o unirsi a un playgroup', 'Android home with controls to open, create or join a playgroup')}" loading="lazy" decoding="async"><figcaption>${t('Elenco dei playgroup', 'Playgroup list')}</figcaption></figure>
      <figure><img src="/assets/android-playgroup.png" width="1080" height="2424" alt="${t('Playgroup Android con i comandi Gioca e Registra partita', 'Android Playgroup with Play Game and Record Match actions')}" loading="lazy" decoding="async"><figcaption>${t('Partite del gruppo', 'Group matches')}</figcaption></figure>
      <p class="capture-note">${t('Schermate Android con dati di esempio.', 'Android screenshots with example data.')}</p>
    </div>
  </section>
  <section class="deck-story" aria-labelledby="decks-title">
    <h2 id="decks-title">${t('Mazzi, classifiche e stagioni', 'Decks, rankings and seasons')}</h2>
    <div><p>${t('Importa i mazzi da Moxfield o Archidekt e associali alle partite. Consulta le classifiche di giocatori, mazzi e comandanti, oppure i risultati di una stagione passata.', 'Import decks from Moxfield or Archidekt and assign them to your matches. View player, deck and commander rankings, or check the results of a previous season.')}</p><a class="text-link" href="${url('info')}">${t('Tutte le funzioni', 'All features')}</a></div>
  </section>
  ${draftOpenSource()}${draftFaq()}`;
};
