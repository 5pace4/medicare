import type { SymptomSeverity } from '@/domain/appointments';

import type { Theme } from './theme';

/**
 * Accent for how strong a symptom is: blue, amber, red. Always paired with the word, so color
 * is never the only signal.
 */
export function severityColor(theme: Theme, severity: SymptomSeverity): string {
  return severity === 'severe'
    ? theme.danger
    : severity === 'moderate'
      ? theme.warning
      : theme.primary;
}

export function severitySoftColor(theme: Theme, severity: SymptomSeverity): string {
  return severity === 'severe'
    ? theme.dangerSoft
    : severity === 'moderate'
      ? theme.warningSoft
      : theme.primarySoft;
}
