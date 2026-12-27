import { balanceColor } from '@/packages/domain/table-balance';
export function BalanceBar({value, label, compact, observed}: {observed?: boolean; compact?: boolean; value: number | null; label: string}) {
  if (value == null || !Number.isFinite(value)) return null;
  const level = Math.min(100, Math.max(0, value));
  const color = balanceColor(level, observed);
  return <div className="space-y-2 py-1">
    {!compact && <span>{label}</span>}
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(level)} className="h-2.5 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full" style={{width: level + "%", backgroundColor: color}} />
    </div>
  </div>;
}
