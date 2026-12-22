export type Report = { eligible:number; rated:number; paired:number; manual:number; manualRated:number;
  distribution:number[]; segments:{seats:number; win_condition:string | null; limited:number | null;
    sample:number; v2:number | null; v4:number | null}[] };

export function calibrationCopy(report:Report,it:boolean) {
  const coverage = report.rated + '/' + report.eligible + (it ? ' partite con voto' : ' games rated');
  const manual = report.manualRated + '/' + report.manual + (it ? ' risultati manuali con voto' : ' manual results rated');
  const paired = report.paired + (it ? ' con voto e previsioni V2 e V4' : ' with a rating and both V2 and V4 predictions');
  const insight = (segment: Report['segments'][number]) => {
    const label = segment.seats + (it ? ' posti' : ' seats') + ' · ' + (segment.win_condition?.replaceAll('_',' ') ?? '—') + ' · ' +
      (segment.limited ?? '—') + (it ? ' con storico breve' : ' with limited history');
    return label + ' · n=' + segment.sample + (segment.v2 == null || segment.v4 == null
      ? (it ? ' · correlazione non disponibile' : ' · correlation unavailable')
      : ' · r V2 ' + segment.v2.toFixed(2) + ' · r V4 ' + segment.v4.toFixed(2));
  };

  const caution = it
    ? 'I voti sono facoltativi e possono rappresentare solo alcune partite. Con meno di 5 casi per gruppo di confronto la correlazione non viene calcolata.'
    : 'Optional ratings may represent only some games. Correlations require at least 5 cases per segment.';
  return {coverage,manual,paired,insight,caution};
}
