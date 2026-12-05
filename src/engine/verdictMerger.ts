import type { TranslationKey } from '../translations';
import type {
  ParsedUpiInstruction,
  RuleFinding,
  SafetyAssessment,
  VerdictLevel,
} from '../types/safety';

const VERDICT_RANK: Record<VerdictLevel, number> = {
  NO_RED_FLAGS_FOUND: 0,
  BE_CAREFUL: 1,
  STOP: 2,
};

export function pickHigherVerdict(a: VerdictLevel, b: VerdictLevel): VerdictLevel {
  return VERDICT_RANK[a] >= VERDICT_RANK[b] ? a : b;
}

export function deriveVerdictFromFindings(
  findings: RuleFinding<TranslationKey>[],
): VerdictLevel {
  if (findings.some((finding) => finding.severity === 'high')) {
    return 'STOP';
  }
  if (findings.some((finding) => finding.severity === 'caution')) {
    return 'BE_CAREFUL';
  }
  return 'NO_RED_FLAGS_FOUND';
}

function getPaymentDirectionKey(parsed: ParsedUpiInstruction): TranslationKey {
  if (parsed.kind === 'upi_other') {
    return 'directionUnsupportedUpi';
  }
  if (parsed.kind === 'upi_mandate') {
    return 'directionMandate';
  }
  if (parsed.kind === 'non_upi_url') {
    return 'directionNonUpiUrl';
  }
  if (!parsed.isPaymentInstruction) {
    return 'directionNotPayment';
  }
  if (parsed.parsedAmount !== undefined && parsed.parsedAmount > 0) {
    return 'directionPayWithAmount';
  }
  return 'directionPayNoAmount';
}

function getRecommendedActionKey(verdict: VerdictLevel): TranslationKey {
  switch (verdict) {
    case 'STOP':
      return 'nextActionStop';
    case 'BE_CAREFUL':
      return 'nextActionCaution';
    case 'NO_RED_FLAGS_FOUND':
      return 'nextActionNoFlags';
  }
}

/**
 * Produces the complete SafetyAssessment from parsed UPI data and deterministic findings.
 * Accepts an optional external risk floor (never allowed to downgrade a deterministic verdict).
 */
export function buildSafetyAssessment(
  parsed: ParsedUpiInstruction,
  deterministicFindings: RuleFinding<TranslationKey>[],
  contextMessage = '',
  externalVerdictFloor: VerdictLevel = 'NO_RED_FLAGS_FOUND',
): SafetyAssessment<TranslationKey> {
  const deterministicVerdict = deriveVerdictFromFindings(deterministicFindings);
  const verdict = pickHigherVerdict(deterministicVerdict, externalVerdictFloor);

  return {
    verdict,
    parsed,
    findings: deterministicFindings,
    paymentDirectionKey: getPaymentDirectionKey(parsed),
    pinWarningKey: 'pinGoldenRuleBody',
    recommendedActionKey: getRecommendedActionKey(verdict),
    disclaimerKeys: ['cannotBlockDisclaimer'],
    hasContextInput: contextMessage.trim().length > 0,
  };
}
