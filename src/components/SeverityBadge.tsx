import type { SymptomSeverity } from '@/domain/appointments';
import { useT } from '@/lib/i18n';

import { Badge } from './ui';

const TONE = { mild: 'primary', moderate: 'warning', severe: 'danger' } as const;

/** How strong a symptom is. Always a word as well as a color, so it never relies on color alone. */
export function SeverityBadge({ severity }: { severity: SymptomSeverity }) {
  const t = useT();
  return <Badge label={t(`appointment.severity.${severity}`)} tone={TONE[severity]} />;
}
