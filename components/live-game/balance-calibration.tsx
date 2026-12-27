'use client';
import { useLanguage } from '@/components/language-provider';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

import {calibrationCopy, type Report} from '@/packages/features/table-balance/calibration';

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
  const {coverage,manual,paired,insight,caution} = calibrationCopy(report,it);
  return <section className="space-y-2 rounded-xl border border-border p-4">
    <h3 className="font-semibold">{it ? 'Calibrazione equilibrio β' : 'Balance calibration β'}</h3>
    <p>{coverage} · {manual}</p>
    <ul className="flex flex-wrap gap-3 text-sm">{report.distribution.map((count,i) => <li key={i}>{i+1}/5 · {count}</li>)}</ul>
    <p>{paired}</p>
    <p className="text-sm text-muted-foreground">{caution}</p>
    {report.segments.map((row,i) => <p className="text-sm text-muted-foreground" key={i}>{insight(row)}</p>)}
  </section>;
}
