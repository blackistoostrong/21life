export type GuideMode = 'welcome' | 'group' | 'game';

/** Presentation copy only; the existing feature owners keep every command. */
export function getPlaygroupGuideCopy(language: string, mode: GuideMode) {
  const it = language === 'it';
  return {
    title: mode === 'welcome'
      ? it ? 'Il tuo gruppo, le vostre partite' : 'Your group, your games'
      : mode === 'group' ? it ? 'Prepara il primo tavolo' : 'Prepare your first table'
      : it ? 'I comandi del tavolo' : 'Table controls',
    help: it ? 'Aiuto' : 'Help',
    skip: it ? 'Esploro da solo' : 'Explore on my own',
    create: it ? 'Crea un Playgroup' : 'Create a Playgroup',
    join: it ? 'Ho un invito' : 'I have an invite',
    invite: it ? 'Invita e gestisci giocatori' : 'Invite and manage players',
    play: it ? 'Prepara la partita' : 'Prepare game',
    record: it ? 'Registra risultato' : 'Record result',
    steps: mode === 'welcome' ? it ? [
      'Crea un Playgroup per riunire amici, mazzi e risultati.',
      'Hai un invito? Entra direttamente nel gruppo dei tuoi amici. La guida resta disponibile quando serve.',
    ] : [
      'Create a Playgroup to bring friends, decks and results together.',
      'Have an invite? Join your friends directly. Help stays available whenever you need it.',
    ] : mode === 'group' ? it ? [
      'Invita gli utenti registrati. Gli inviti in attesa sono visibili nella gestione giocatori; per chi non ha un account puoi aggiungere un ospite.',
      'Prepara il tavolo: numero di giocatori, vita iniziale, disposizione, poi giocatori e mazzi. Le configurazioni salvate restano disponibili.',
      'Gioca live usa il dispositivo condiviso come contavita. Registra risultato serve se la partita è già finita. Stagioni e statistiche possono aspettare.',
    ] : [
      'Invite registered users. Pending invites remain visible in player management; add a guest for someone without an account.',
      'Prepare the table: player count, starting life, layout, then players and decks. Saved setups remain available.',
      'Play live uses your shared device as a life counter. Record result is for a game already finished. Seasons and statistics can wait.',
    ] : it ? [
      '+ e − modificano la vita; tieni premuto per variazioni di 10. Annulla e Ripristina recuperano le variazioni.',
      'Trascina fra due giocatori per aprire la conferma del danno: controlla fonte, bersaglio e quantità. I comandi del posto offrono anche le azioni esplicite.',
      'La bandierina apre il risultato da confermare. Uscire conservando, concludere e scartare sono azioni diverse.',
      'Controlla lo stato di salvataggio: un’operazione locale o in attesa non equivale alla conferma del server.',
    ] : [
      '+ and − change life; hold to change by 10. Undo and Redo recover changes.',
      'Drag between two players to confirm damage: check source, target and amount. Seat controls also offer explicit actions.',
      'The flag opens the result for confirmation. Leaving while keeping the game, finishing and discarding are different actions.',
      'Check save status: a local or pending operation is not a server confirmation.',
    ],
  };
}
