import type { TranslationKey } from '../translations';
import type { ParsedUpiInstruction, RuleFinding } from '../types/safety';

const RECEIVE_PRETEXT_PATTERNS: RegExp[] = [
  /\breceive\b/i,
  /\bget\s+(?:your\s+)?(?:money|cash|payment|refund|amount|rs|inr|₹)/i,
  /\bscan\s+(?:this\s+|the\s+)?(?:qr\s+)?to\s+(?:receive|get|accept|claim)/i,
  /\benter\s+(?:your\s+)?(?:upi\s+)?pin\s+to\s+(?:receive|get|accept|claim)/i,
  /\bcredit(?:ed)?\s+(?:to|into)\s+(?:your\s+)?(?:account|bank|upi)/i,
  /\baccept\s+(?:money|payment|refund)/i,
  /\bcollect\s+(?:your\s+)?(?:refund|money|prize)/i,
  /\bpaise\s+(?:paane|lene|aayenge|milenge)/i,
  /\brefund\s+(?:paane|lene|milega|aayega)/i,
];

const REFUND_CLAIM_PATTERNS: RegExp[] = [
  /\bclaim\s+(?:your\s+)?(?:refund|prize|cashback|reward|bonus)\b/i,
  /\b(?:refund|prize|cashback|reward|bonus)\s+claim\b/i,
  /\bwon\s+(?:a\s+)?(?:prize|lottery|reward|jackpot)\b/i,
  /\blottery\s+(?:winner|prize|claim)\b/i,
];

const REFUND_OR_REWARD_WORD_PATTERNS: RegExp[] = [
  /\brefund\b/i,
  /\bcashback\b/i,
  /\bprize\b/i,
  /\blottery\b/i,
  /\bjackpot\b/i,
  /\breward\b/i,
  /\bbonus\b/i,
];

const SCAN_OR_PIN_ACTION_PATTERNS: RegExp[] = [
  /\bscan\b/i,
  /\benter\s+(?:your\s+)?(?:upi\s+)?pin\b/i,
  /\btype\s+(?:your\s+)?(?:upi\s+)?pin\b/i,
  /\bapprove\b/i,
  /\bopen\s+(?:this\s+|the\s+)?link\b/i,
];

const BILL_OR_KYC_TOPIC_PATTERNS: RegExp[] = [
  /\belectricity\b/i,
  /\bpower\s*bill\b/i,
  /\butility\s*bill\b/i,
  /\bkyc\b/i,
  /\bsim\b/i,
  /\bpan\s*card\b/i,
  /\bbank\s*account\b/i,
  /\bcustoms\b/i,
  /\bparcel\b/i,
];

const THREAT_OR_COERCION_PATTERNS: RegExp[] = [
  /\bdisconnect(?:ed|ion)?\b/i,
  /\bpower\s*cut\b/i,
  /\bcut\s*off\b/i,
  /\bblock(?:ed)?\b/i,
  /\bsuspend(?:ed)?\b/i,
  /\bfreez(?:e|ing)\b/i,
  /\bfrozen\b/i,
  /\bdeactivat(?:e|ed|ion)\b/i,
  /\bexpir(?:e|ed|ing)\b/i,
  /\blegal\s*action\b/i,
  /\bdigital\s*arrest\b/i,
  /\barrest\b/i,
  /\bwarrant\b/i,
  /\bcustoms\s*(?:duty|fee|clearance)\b/i,
];

const EXPLICIT_SCAM_THREAT_PATTERNS: RegExp[] = [
  /\bdigital\s*arrest\b/i,
  /\bpower\s*(?:cut|disconnect|disconnection)\b/i,
  /\bsim\s*(?:block|suspend|deactivat)/i,
  /\baccount\s*(?:block|freeze|suspend|close)/i,
  /\bcustoms\s*(?:duty|fee|clearance)\b/i,
];

const URGENCY_PATTERNS: RegExp[] = [
  /\b(?:urgent|urgently|immediately|right\s*now|tonight|today\s*only|within\s*\d+\s*(?:min|minute|minutes|hour|hours))\b/i,
];

const REMOTE_ACCESS_PATTERNS: RegExp[] = [
  /\b(?:anydesk|teamviewer|quicksupport|rustdesk)\b/i,
];

const AUTHORITY_OR_IMPERSONATION_PATTERNS: RegExp[] = [
  /\bcustomer\s*(?:care|support|service)\b/i,
  /\bhelpline\b/i,
  /\bbank\s*(?:officer|manager|staff|employee)\b/i,
  /\b(?:police|cbi|ncb|trai|rbi|income\s*tax)\b/i,
  /\barmy\s*(?:officer|canteen|camp)\b/i,
  /\b(?:olx|quikr)\s*(?:buyer|payment|token)\b/i,
];

const PAYEE_NAME_SUSPICIOUS_PATTERNS: RegExp[] = [
  /\brefund\b/i,
  /\bcustomer\s*care\b/i,
  /\bhelpdesk\b/i,
  /\bhelpline\b/i,
  /\bsupport\b/i,
  /\bkyc\b/i,
  /\bofficial\b/i,
  /\bcashback\b/i,
  /\bprize\b/i,
];

const HIGH_AMOUNT_THRESHOLD_INR = 10000;

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

function formatAmountDisplay(parsed: ParsedUpiInstruction): string {
  if (parsed.parsedAmount !== undefined) {
    return parsed.parsedAmount.toLocaleString('en-IN');
  }
  return parsed.am ?? '';
}

/**
 * Deterministic UPI safety rules engine.
 * Independent of UI components and translation text; outputs typed TranslationKeys.
 * Uses contextual combinations of indicators rather than isolated keywords for STOP verdicts.
 */
export function evaluateDeterministicRules(
  parsed: ParsedUpiInstruction,
  contextMessage = '',
): RuleFinding<TranslationKey>[] {
  const findings: RuleFinding<TranslationKey>[] = [];
  const context = contextMessage.trim();
  const note = parsed.tn ?? '';
  const payeeName = parsed.pn ?? '';
  const combinedNarrative = `${context}\n${note}`.trim();

  if (parsed.kind === 'non_upi_url') {
    findings.push({
      id: 'NON_UPI_LINK_IN_QR',
      severity: 'high',
      titleKey: 'ruleNonUpiLinkTitle',
      detailKey: 'ruleNonUpiLinkDetail',
      params: { url: parsed.extractedUri ?? parsed.rawInput },
    });
  } else if (parsed.kind === 'plain_text' || parsed.kind === 'invalid') {
    findings.push({
      id: 'PLAIN_TEXT_NOT_UPI',
      severity: 'caution',
      titleKey: 'rulePlainTextTitle',
      detailKey: 'rulePlainTextDetail',
    });
  } else if (
    parsed.kind === 'upi_other' ||
    parsed.parseIssues.includes('unusual_upi_action')
  ) {
    findings.push({
      id: 'UNSUPPORTED_UPI_ACTION',
      severity: 'caution',
      titleKey: 'ruleUnsupportedActionTitle',
      detailKey: 'ruleUnsupportedActionDetail',
    });
  }

  const hasUpiPayload = parsed.isPaymentInstruction || parsed.kind === 'upi_other';

  const hasSuspiciousPayeeName =
    payeeName.length > 0 && matchesAny(payeeName, PAYEE_NAME_SUSPICIOUS_PATTERNS);
  const hasExplicitReceivePretext =
    combinedNarrative.length > 0 &&
    matchesAny(combinedNarrative, RECEIVE_PRETEXT_PATTERNS);
  const hasRefundClaim =
    combinedNarrative.length > 0 &&
    matchesAny(combinedNarrative, REFUND_CLAIM_PATTERNS);
  const hasUrgency =
    combinedNarrative.length > 0 && matchesAny(combinedNarrative, URGENCY_PATTERNS);
  const hasThreatOrCoercion =
    combinedNarrative.length > 0 &&
    matchesAny(combinedNarrative, THREAT_OR_COERCION_PATTERNS);
  const hasRemoteAccess =
    combinedNarrative.length > 0 &&
    matchesAny(combinedNarrative, REMOTE_ACCESS_PATTERNS);
  const hasAuthorityOrImpersonation =
    context.length > 0 &&
    matchesAny(context, AUTHORITY_OR_IMPERSONATION_PATTERNS);
  const hasScanOrPinInstruction =
    context.length > 0 && matchesAny(context, SCAN_OR_PIN_ACTION_PATTERNS);

  if (hasUpiPayload) {
    if (
      parsed.parseIssues.includes('missing_pa') ||
      parsed.parseIssues.includes('invalid_pa_format')
    ) {
      findings.push({
        id: 'MISSING_OR_MALFORMED_PAYEE',
        severity: 'high',
        titleKey: 'ruleMissingPayeeTitle',
        detailKey: 'ruleMissingPayeeDetail',
      });
    }

    if (
      parsed.parseIssues.includes('invalid_amount') ||
      parsed.parseIssues.includes('zero_or_negative_amount') ||
      parsed.parseIssues.includes('non_inr_currency')
    ) {
      findings.push({
        id: 'INVALID_AMOUNT_OR_CURRENCY',
        severity: 'caution',
        titleKey: 'ruleInvalidAmountCurrencyTitle',
        detailKey: 'ruleInvalidAmountCurrencyDetail',
      });
    }

    if (parsed.kind === 'upi_mandate') {
      findings.push({
        id: 'UPI_MANDATE_RECURRING',
        severity: 'caution',
        titleKey: 'ruleMandateTitle',
        detailKey: 'ruleMandateDetail',
      });
    }

    const contextRefundWithRisk =
      context.length > 0 &&
      matchesAny(context, REFUND_OR_REWARD_WORD_PATTERNS) &&
      (hasExplicitReceivePretext ||
        hasRefundClaim ||
        hasScanOrPinInstruction ||
        hasUrgency ||
        hasAuthorityOrImpersonation ||
        hasSuspiciousPayeeName);

    const noteRefundWithRisk =
      note.length > 0 &&
      matchesAny(note, REFUND_OR_REWARD_WORD_PATTERNS) &&
      (hasExplicitReceivePretext ||
        hasRefundClaim ||
        hasSuspiciousPayeeName ||
        hasScanOrPinInstruction ||
        hasUrgency);

    if (hasExplicitReceivePretext || hasRefundClaim || contextRefundWithRisk) {
      findings.push({
        id: 'RECEIVE_MONEY_PRETEXT',
        severity: 'high',
        titleKey: 'ruleReceivePretextTitle',
        detailKey: 'ruleReceivePretextDetail',
      });
    }

    if (noteRefundWithRisk) {
      findings.push({
        id: 'REFUND_OR_PRIZE_IN_PAYMENT_NOTE',
        severity: 'high',
        titleKey: 'ruleRefundNoteTitle',
        detailKey: 'ruleRefundNoteDetail',
      });
    }

    if (hasSuspiciousPayeeName) {
      findings.push({
        id: 'SUSPICIOUS_PAYEE_NAME_KEYWORDS',
        severity: 'caution',
        titleKey: 'ruleSuspiciousPayeeTitle',
        detailKey: 'ruleSuspiciousPayeeDetail',
      });
    }

    if (
      parsed.parsedAmount !== undefined &&
      parsed.parsedAmount >= HIGH_AMOUNT_THRESHOLD_INR
    ) {
      findings.push({
        id: 'HIGH_OR_UNUSUAL_AMOUNT',
        severity: 'caution',
        titleKey: 'ruleHighAmountTitle',
        detailKey: 'ruleHighAmountDetail',
        params: { amount: formatAmountDisplay(parsed) },
      });
    }

    if (parsed.mc) {
      findings.push({
        id: 'MERCHANT_CODE_PRESENT',
        severity: 'info',
        titleKey: 'ruleMerchantCodeInfoTitle',
        detailKey: 'ruleMerchantCodeInfoDetail',
        params: { mc: parsed.mc },
      });
    }

    findings.push({
      id: 'UNVERIFIED_RECIPIENT_NOTICE',
      severity: 'info',
      titleKey: 'ruleUnverifiedInfoTitle',
      detailKey: 'ruleUnverifiedInfoDetail',
    });
  }

  // Contextual social-engineering combinations apply across UPI and non-UPI inputs.
  const hasBillOrKycTopic =
    combinedNarrative.length > 0 &&
    matchesAny(combinedNarrative, BILL_OR_KYC_TOPIC_PATTERNS);
  const hasExplicitBillThreat =
    combinedNarrative.length > 0 &&
    matchesAny(combinedNarrative, EXPLICIT_SCAM_THREAT_PATTERNS);

  if (
    hasExplicitBillThreat ||
    (hasBillOrKycTopic &&
      (hasThreatOrCoercion || hasUrgency || hasRemoteAccess))
  ) {
    findings.push({
      id: 'BILL_OR_KYC_PRETEXT',
      severity: 'high',
      titleKey: 'ruleBillKycPretextTitle',
      detailKey: 'ruleBillKycPretextDetail',
    });
  }

  const hasCombinedUrgencyOrImpersonation =
    hasRemoteAccess ||
    (hasAuthorityOrImpersonation &&
      (hasUrgency ||
        hasThreatOrCoercion ||
        hasExplicitReceivePretext ||
        hasRefundClaim ||
        hasSuspiciousPayeeName)) ||
    (hasUrgency &&
      (hasThreatOrCoercion ||
        hasExplicitReceivePretext ||
        hasRefundClaim ||
        hasSuspiciousPayeeName));

  if (hasCombinedUrgencyOrImpersonation) {
    findings.push({
      id: 'URGENCY_OR_IMPERSONATION_CONTEXT',
      severity: 'high',
      titleKey: 'ruleUrgencyContextTitle',
      detailKey: 'ruleUrgencyContextDetail',
    });
  }

  return findings;
}
