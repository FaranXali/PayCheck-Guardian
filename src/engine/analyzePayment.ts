import type { TranslationKey } from '../translations';
import type { SafetyAssessment } from '../types/safety';
import { evaluateDeterministicRules } from './rulesEngine';
import { parseUpiInput } from './upiParser';
import { buildSafetyAssessment } from './verdictMerger';

export function analyzePaymentInput(
  rawPayload: string,
  contextMessage = '',
): SafetyAssessment<TranslationKey> {
  const parsed = parseUpiInput(rawPayload);
  const findings = evaluateDeterministicRules(parsed, contextMessage);
  return buildSafetyAssessment(parsed, findings, contextMessage);
}
