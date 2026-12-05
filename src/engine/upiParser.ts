import type { ParseIssueCode, ParsedUpiInstruction, UpiInstructionKind } from '../types/safety';

const VPA_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/;
const UPI_URI_EXTRACT_PATTERN = /(upi:\/\/[^\s"'<>]+|upiglobal:\/\/[^\s"'<>]+)/i;
const WEB_URL_PATTERN = /^https?:\/\/[^\s]+$/i;

const KNOWN_UPI_KEYS = new Set(['pa', 'pn', 'am', 'cu', 'tn', 'tr', 'mc', 'mode', 'orgid']);

function cleanParam(value: string | null): string | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function classifyUpiKind(scheme: string, action: string): UpiInstructionKind {
  if (scheme === 'upi' || scheme === 'upiglobal') {
    if (action === 'pay') return 'upi_pay';
    if (action === 'mandate') return 'upi_mandate';
    if (action === 'collect') return 'upi_collect';
    return 'upi_other';
  }
  return 'invalid';
}

/**
 * Parses a raw UPI link or decoded QR payload using standard URL and URLSearchParams APIs.
 * Always marks isIdentityVerified = false because URI fields are self-declared strings.
 */
export function parseUpiInput(rawInput: string): ParsedUpiInstruction {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      kind: 'invalid',
      rawInput,
      isPaymentInstruction: false,
      isIdentityVerified: false,
      paValidSyntax: false,
      extraParams: {},
      parseIssues: ['malformed_uri'],
    };
  }

  const upiMatch = trimmed.match(UPI_URI_EXTRACT_PATTERN);
  const candidate = upiMatch ? upiMatch[1] : trimmed;

  if (!upiMatch && WEB_URL_PATTERN.test(trimmed)) {
    return {
      kind: 'non_upi_url',
      rawInput,
      extractedUri: trimmed,
      scheme: trimmed.toLowerCase().startsWith('https://') ? 'https' : 'http',
      isPaymentInstruction: false,
      isIdentityVerified: false,
      paValidSyntax: false,
      extraParams: {},
      parseIssues: [],
    };
  }

  if (!upiMatch && !/^upi(global)?:\/\//i.test(candidate)) {
    return {
      kind: 'plain_text',
      rawInput,
      isPaymentInstruction: false,
      isIdentityVerified: false,
      paValidSyntax: false,
      extraParams: {},
      parseIssues: [],
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(candidate);
  } catch {
    return {
      kind: 'invalid',
      rawInput,
      extractedUri: candidate,
      isPaymentInstruction: false,
      isIdentityVerified: false,
      paValidSyntax: false,
      extraParams: {},
      parseIssues: ['malformed_uri'],
    };
  }

  const scheme = parsedUrl.protocol.replace(':', '').toLowerCase();
  const action = (parsedUrl.hostname || parsedUrl.pathname.replace(/^\/+/, '')).toLowerCase();
  const kind = classifyUpiKind(scheme, action);

  const searchParams = new URLSearchParams(parsedUrl.search);
  const pa = cleanParam(searchParams.get('pa'));
  const pn = cleanParam(searchParams.get('pn'));
  const am = cleanParam(searchParams.get('am'));
  const cu = cleanParam(searchParams.get('cu'))?.toUpperCase();
  const tn = cleanParam(searchParams.get('tn'));
  const tr = cleanParam(searchParams.get('tr'));
  const mc = cleanParam(searchParams.get('mc'));
  const mode = cleanParam(searchParams.get('mode'));
  const orgid = cleanParam(searchParams.get('orgid'));

  const extraParams: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    if (!KNOWN_UPI_KEYS.has(key.toLowerCase()) && value.trim()) {
      extraParams[key] = value.trim();
    }
  });

  const parseIssues: ParseIssueCode[] = [];
  const paValidSyntax = Boolean(pa && VPA_PATTERN.test(pa));

  if (!pa) {
    parseIssues.push('missing_pa');
  } else if (!paValidSyntax) {
    parseIssues.push('invalid_pa_format');
  }

  let parsedAmount: number | undefined;
  if (am !== undefined) {
    const numeric = Number(am);
    if (!Number.isFinite(numeric) || !/^\d+(\.\d{1,2})?$/.test(am)) {
      parseIssues.push('invalid_amount');
    } else if (numeric <= 0) {
      parseIssues.push('zero_or_negative_amount');
      parsedAmount = numeric;
    } else {
      parsedAmount = numeric;
    }
  }

  if (cu !== undefined && cu !== 'INR') {
    parseIssues.push('non_inr_currency');
  }

  if (kind === 'upi_other') {
    parseIssues.push('unusual_upi_action');
  }

  return {
    kind,
    rawInput,
    extractedUri: candidate,
    scheme,
    action,
    isPaymentInstruction:
      kind === 'upi_pay' ||
      kind === 'upi_mandate' ||
      kind === 'upi_collect' ||
      kind === 'upi_other',
    isIdentityVerified: false,
    pa,
    pn,
    am,
    parsedAmount,
    cu,
    tn,
    tr,
    mc,
    mode,
    orgid,
    paValidSyntax,
    extraParams,
    parseIssues,
  };
}
