import type { TranslationKey } from '../translations';
import type { ParsedUpiInstruction, RuleFinding } from '../types/safety';

const RECEIVE_PRETEXT_PATTERNS: RegExp[] = [
  /\breceive\b/i,
  /\bget\s+(?:your\s+)?(?:money|cash|payment|refund|amount|rs|inr|₹)/i,
  /\bscan\s+(?:this\s+|the\s+)?(?:qr\s+)?to\s+(?:receive|get|accept|claim)/i,
  /\bcredit(?:ed)?\s+(?:to|into)\s+(?:your\s+)?(?:account|bank|upi)/i,
  /\baccept\s+(?:money|payment|refund)/i,
  /\bcollect\s+(?:your\s+)?(?:refund|money|prize)/i,
  /\bpaise\s+(?:paane|lene|aayenge|milenge)/i,
  /\brefund\s+(?:paane|lene|milega|aayega)/i,
];

const REFUND_OR_PRIZE_PATTERNS: RegExp[] = [
  /\brefund\b/i,
  /\bcashback\b/i,
  /\bprize\b/i,
  /\blottery\b/i,
  /\bjackpot\b/i,
  /\bwon\b/i,
  /\bwinner\b/i,
  /\breward\b/i,
  /\bclaim\b/i,
  /\bbonus\b/i,
];

const BILL_OR_KYC_PATTERNS: RegExp[] = [
  /\belectricity\b/i,
  /\bpower\s*(?:cut|disconnect|disconnection)\b/i,
  /\bbill\s*(?:overdue|pending|disconnect)\b/i,
  /\bkyc\b/i,
  /\bsim\s*(?:block|suspend|deactivat)/i,
  /\baccount\s*(?:block|freeze|suspend|close)/i,
  /\bpan\s*(?:update|verify|link|block)/i,
  /\bdigital\s*arrest\b/i,
  /\bcustoms\s*(?:duty|fee|parcel|clearance)/i,
];

const URGENCY_OR_IMPERSONATION_PATTERNS: RegExp[] = [
  /\b(?:urgent|urgently|immediately|right\s*now|within\s*\d+\s*(?:min|minute|hour))/i,
  /\bcustomer\s*(?:care|support|service)\b/i,
  /\bhelpline\b/i,
  /\bbank\s*(?:officer|manager|staff|employee)\b/i,
  /\b(?:police|cbi|ncb|trai|rbi|income\s*tax)\b/i,
  /\b(?:anydesk|teamviewer|quicksupport|rustdesk)\b/i,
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
  }

  if (parsed.isPaymentInstruction) {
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

    const claimsToReceive =
      matchesAny(combinedNarrative, RECEIVE_PRETEXT_PATTERNS) ||
      (context.length > 0 && matchesAny(context, REFUND_OR_PRIZE_PATTERNS));

    if (claimsToReceive) {
      findings.push({
        id: 'RECEIVE_MONEY_PRETEXT',
        severity: 'high',
        titleKey: 'ruleReceivePretextTitle',
        detailKey: 'ruleReceivePretextDetail',
      });
    }

    if (note && matchesAny(note, REFUND_OR_PRIZE_PATTERNS)) {
      findings.push({
        id: 'REFUND_OR_PRIZE_IN_PAYMENT_NOTE',
        severity: 'high',
        titleKey: 'ruleRefundNoteTitle',
        detailKey: 'ruleRefundNoteDetail',
      });
    }

    if (combinedNarrative && matchesAny(combinedNarrative, BILL_OR_KYC_PATTERNS)) {
      findings.push({
        id: 'BILL_OR_KYC_PRETEXT',
        severity: 'high',
        titleKey: 'ruleBillKycPretextTitle',
        detailKey: 'ruleBillKycPretextDetail',
      });
    }

    if (context && matchesAny(context, URGENCY_OR_IMPERSONATION_PATTERNS)) {
      findings.push({
        id: 'URGENCY_OR_IMPERSONATION_CONTEXT',
        severity: 'high',
        titleKey: 'ruleUrgencyContextTitle',
        detailKey: 'ruleUrgencyContextDetail',
      });
    }

    if (payeeName && matchesAny(payeeName, PAYEE_NAME_SUSPICIOUS_PATTERNS)) {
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
  } else {
    // Even on non-UPI text or web links, check context for social engineering patterns.
    if (combinedNarrative && matchesAny(combinedNarrative, BILL_OR_KYC_PATTERNS)) {
      findings.push({
        id: 'BILL_OR_KYC_PRETEXT',
        severity: 'high',
        titleKey: 'ruleBillKycPretextTitle',
        detailKey: 'ruleBillKycPretextDetail',
      });
    }
    if (context && matchesAny(context, URGENCY_OR_IMPERSONATION_PATTERNS)) {
      findings.push({
        id: 'URGENCY_OR_IMPERSONATION_CONTEXT',
        severity: 'high',
        titleKey: 'ruleUrgencyContextTitle',
        detailKey: 'ruleUrgencyContextDetail',
      });
    }
  }

  return findings;
}
