import { useEffect, useState } from 'react';
import { withRequestDeadline } from '../../data/request-deadline';

export type Ballot = {
  match_id: string; group_id: string; group_name: string; played_at: string | null;
  commander: string | null; rating: number | null; revision: number; editable: boolean;
  average: number | null; responses: number | null; spread: number | null;
};
type Request = { abortSignal(signal: AbortSignal): PromiseLike<{data: unknown; error: unknown}> };
type Client = { rpc(name: string, args: Record<string, unknown>): Request };

export function useInboxVotes(client: Client, match?: string) {
  const [offset, setOffset] = useState(0);
  const [reload, refresh] = useState(0);
  const [rows, setRows] = useState<Ballot[]>();
  const [saving, setSaving] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setRows(undefined);
    setFailed(false);
    void withRequestDeadline({
      abortSignal: signal => client.rpc('balance_inbox', {p_match:match ?? null,p_offset:offset}).abortSignal(signal),
    }, 8000, controller.signal).then(({data,error}) => {
      if (error || !Array.isArray(data)) throw Error('BALLOT_READ');
      if (!controller.signal.aborted) setRows(data);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [client, match, offset, reload]);

  async function submit(row: Ballot, rating: number | null) {
    if (saving || !row.editable || row.rating === rating) return false;
    setSaving(row.match_id);
    setFailed(false);
    try {
      const {data,error} = await withRequestDeadline({
        abortSignal: signal => client.rpc('save_match_balance', {
          p_match:row.match_id, p_group:row.group_id, p_rating:rating, p_revision:row.revision,
        }).abortSignal(signal),
      }, 8000);
      if (error || typeof data !== 'number') throw Error('BALLOT_WRITE');
      setRows(current => current?.map(item => item.match_id === row.match_id
        ? {...item, rating, revision:data, average:null, responses:null, spread:null} : item));
      return true;
    } catch { setFailed(true); return false; }
    finally { setSaving(undefined); }
  }
  return {rows:rows?.slice(0,10), saving, failed, submit, retry:() => refresh(v => v + 1),
    previous:offset > 0 ? () => setOffset(offset - 10) : undefined,
    next:rows && rows.length > 10 ? () => setOffset(offset + 10) : undefined};
}

export function ballotCopy(it:boolean) {
  return it ? {
    waiting:'La media appare 24 ore dopo il primo voto dell’ultimo partecipante che ha votato.',
    open:'Vota la partita', history:'Vota le partite passate', close:'Chiudi votazione',
    question:'Quanto è stata equilibrata la partita?', edit:'Puoi modificare il voto per 24 ore dal primo invio.',
    locked:'Votazione conclusa', remove:'Rimuovi voto', retry:'Ricarica voti', failed:'Dati non confermati.',
    empty:'Nessuna partita disponibile per il voto.', previous:'Più recenti', next:'Precedenti',
    saved:'Voto salvato', saving:'Invio…', loading:'Caricamento…', average:'Media', replies:'Risposte',
  } : {
    waiting:'The average appears 24 hours after the latest participant casts their first vote.',
    open:'Rate this game', history:'Rate past games', close:'Close ratings',
    question:'How balanced was this game?', edit:'You can change your rating for 24 hours after your first vote.',
    locked:'Voting closed', remove:'Remove rating', retry:'Reload ratings', failed:'Could not confirm ratings.',
    empty:'No games available to rate.', previous:'Newer', next:'Older',
    saved:'Rating saved', saving:'Saving…', loading:'Loading…', average:'Average', replies:'Responses',
  };
}

export function ballotDate(row:Ballot,it:boolean) {
  const time = row.played_at && new Date(row.played_at).toLocaleString(it ? 'it-IT' : 'en-US',
    {day:'numeric', month:'short',year:'numeric', hour:'2-digit',minute:'2-digit'});
  return [time,row.commander].filter(Boolean).join(' · ');
}
