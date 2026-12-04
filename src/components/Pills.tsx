import type { Scheme, Status } from '@/lib/schema';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<Status, string> = {
  Open: 'bg-success-tint text-success',
  'Opening soon': 'bg-warning-tint text-warning-text',
  Unknown: 'bg-soft text-muted',
  Closed: 'bg-soft text-muted line-through decoration-1',
  'No 2027 intake': 'bg-danger-tint text-danger',
};

/** Words always carry the meaning; colour is a secondary cue. */
export function StatusPill({ status, className }: { status: Status | null; className?: string }) {
  const s: Status = status ?? 'Unknown';
  return <span className={cn('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-semibold', STATUS_STYLES[s], className)}>{s}</span>;
}

const SCHEME_LABEL: Record<Scheme, string> = {
  Yes: 'Level 7',
  Other: 'Paralegal first',
  Unconfirmed: 'Unconfirmed',
  No: 'TC only',
};
const SCHEME_TITLE: Record<Scheme, string> = {
  Yes: 'Runs a Level 7 solicitor apprenticeship',
  Other: 'Paralegal apprenticeship first, then possible progression',
  Unconfirmed: 'Could not verify whether a scheme runs',
  No: 'Training contracts only, no apprenticeship',
};
const SCHEME_STYLES: Record<Scheme, string> = {
  Yes: 'bg-ink text-bg',
  Other: 'bg-info-tint text-info',
  Unconfirmed: 'bg-soft text-muted',
  No: 'bg-soft text-muted',
};

export function SchemePill({ scheme, className }: { scheme: Scheme; className?: string }) {
  return (
    <span title={SCHEME_TITLE[scheme]} className={cn('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-semibold', SCHEME_STYLES[scheme], className)}>
      {SCHEME_LABEL[scheme]}
    </span>
  );
}

export function schemeLabel(s: Scheme): string {
  return SCHEME_LABEL[s];
}
export function schemeDescription(s: Scheme): string {
  return SCHEME_TITLE[s];
}

export function PrepBadge() {
  return (
    <span title="Full application-prep research available" className="inline-flex items-center rounded border border-line px-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
      prep
    </span>
  );
}
