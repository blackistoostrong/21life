'use client';
import { useLanguage } from '@/components/language-provider';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Report = { eligible:number; rated:number; paired:number; manual:number; manualRated:number;
  distribution:number[]; segments:{seats:number; win_condition:string | null; limited:number | null;
    sample:number; v2:number | null; v4:number | null}[] };

export function BalanceCalibration({group}: {group:string}) {
  const {language} = useLanguage();
  const it = language === 'it';
  const [report, setReport] = useState<Report | null>(null);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void supabase.rpc('table_balance_calibration', {p_group:group}).abortSignal(controller.signal).then(result => {
      if (active && !result.error) setReport(result.data);
    });
    return () => {active = false; controller.abort();};
  }, [group]);
  if (!report || !report.eligible) return null;
  const coverage = report.rated + '/' + report.eligible + (it ? ' partite con voto' : ' games rated');
  const manual = report.manualRated + '/' + report.manual + (it ? ' risultati manuali con voto' : ' manual results rated');
  const paired = report.paired + (it ? ' con voto e previsioni V2 e V4' : ' with a rating and both V2 and V4 predictions');
  const insight = (segment: Report['segments'][number]) => {
    const label = segment.seats + (it ? ' posti' : ' seats') + ' · ' + (segment.win_condition ?? '—') + ' · ' +
      (segment.limited ?? '—') + (it ? ' con storico breve' : ' with limited history');
    return label + ' · n=' + segment.sample + (segment.v2 == null || segment.v4 == null
      ? (it ? ' · correlazione non disponibile' : ' · correlation unavailable')
      : ' · r V2 ' + segment.v2.toFixed(2) + ' · r V4 ' + segment.v4.toFixed(2));
  };
  return <section className="space-y-2 rounded-xl border border-border p-4">
    <h3 className="font-semibold">{it ? 'Calibrazione equilibrio β' : 'Balance calibration β'}</h3>
    <p>{coverage} · {manual}</p>
    <ul className="flex flex-wrap gap-3 text-sm">{report.distribution.map((count,i) => <li key={i}>{i+1}/5 · {count}</li>)}</ul>
    <p>{paired}</p>
    {report.segments.map((row,i) => <p className="text-sm text-muted-foreground" key={i}>{insight(row)}</p>)}
  </section>;
}
