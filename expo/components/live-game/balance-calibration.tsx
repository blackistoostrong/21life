import { PhyrexianPanel } from '@/components/ui/phyrexian-panel';

import { Text } from '@/components/ui/text';
import { useLanguage } from '@/contexts/language-context';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

import {calibrationCopy, type Report} from '../../../packages/features/table-balance/calibration';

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
  return <PhyrexianPanel style={{gap: 10}}>
    <Text accessibilityRole="header" style={{fontWeight: '700'}}>{it ? 'Calibrazione equilibrio β' : 'Balance calibration β'}</Text>
    <Text>{coverage} · {manual}</Text>
    {report.distribution.map((count,i) => <Text key={i}>{i+1}/5 · {count}</Text>)}
    <Text>{paired}</Text>
    <Text>{caution}</Text>
    {report.segments.map((row,i) => <Text key={i}>{insight(row)}</Text>)}
  </PhyrexianPanel>;
}
