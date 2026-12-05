export type RegionalLanguage = 'hi' | 'kn' | 'ta' | 'te';

export type LanguageCode = 'en' | RegionalLanguage;

export interface LanguageOption {
  code: RegionalLanguage;
  englishName: string;
  nativeName: string;
  description: string;
}

export interface TrustedContact {
  name: string;
  phone: string;
}

export interface UserPreferences {
  preferredLanguage: RegionalLanguage | null;
  onboardingComplete: boolean;
  trustedContacts: TrustedContact[];
  autoNotifyFamilyOnStop: boolean;
}

export type VerdictLevel = 'STOP' | 'BE_CAREFUL' | 'NO_RED_FLAGS_FOUND';

export type QrDecodeStatus =
  | {
      status: 'decoded';
      rawText: string;
      width: number;
      height: number;
    }
  | {
      status: 'no_qr';
      reason: 'no_qr_found';
    }
  | {
      status: 'unreadable';
      reason: 'invalid_image' | 'image_too_small' | 'canvas_error';
    };

export type UpiInstructionKind =
  | 'upi_pay'
  | 'upi_mandate'
  | 'upi_collect'
  | 'upi_other'
  | 'non_upi_url'
  | 'plain_text'
  | 'invalid';

export type ParseIssueCode =
  | 'missing_pa'
  | 'invalid_pa_format'
  | 'invalid_amount'
  | 'zero_or_negative_amount'
  | 'non_inr_currency'
  | 'unusual_upi_action'
  | 'malformed_uri';

export interface ParsedUpiInstruction {
  kind: UpiInstructionKind;
  rawInput: string;
  extractedUri?: string;
  scheme?: string;
  action?: string;
  isPaymentInstruction: boolean;
  isIdentityVerified: false;
  pa?: string;
  pn?: string;
  am?: string;
  parsedAmount?: number;
  cu?: string;
  tn?: string;
  tr?: string;
  mc?: string;
  mode?: string;
  orgid?: string;
  paValidSyntax: boolean;
  extraParams: Record<string, string>;
  parseIssues: ParseIssueCode[];
}

export type RuleId =
  | 'RECEIVE_MONEY_PRETEXT'
  | 'REFUND_OR_PRIZE_IN_PAYMENT_NOTE'
  | 'URGENCY_OR_IMPERSONATION_CONTEXT'
  | 'BILL_OR_KYC_PRETEXT'
  | 'SUSPICIOUS_PAYEE_NAME_KEYWORDS'
  | 'HIGH_OR_UNUSUAL_AMOUNT'
  | 'NON_UPI_LINK_IN_QR'
  | 'PLAIN_TEXT_NOT_UPI'
  | 'UNSUPPORTED_UPI_ACTION'
  | 'UPI_MANDATE_RECURRING'
  | 'MISSING_OR_MALFORMED_PAYEE'
  | 'INVALID_AMOUNT_OR_CURRENCY'
  | 'UNVERIFIED_RECIPIENT_NOTICE'
  | 'MERCHANT_CODE_PRESENT';

export type FindingSeverity = 'high' | 'caution' | 'info';

export interface RuleFinding<K extends string = string> {
  id: RuleId;
  severity: FindingSeverity;
  titleKey: K;
  detailKey: K;
  params?: Record<string, string>;
}

export interface SafetyAssessment<K extends string = string> {
  verdict: VerdictLevel;
  parsed: ParsedUpiInstruction;
  findings: RuleFinding<K>[];
  paymentDirectionKey: K;
  pinWarningKey: K;
  recommendedActionKey: K;
  disclaimerKeys: K[];
  hasContextInput: boolean;
}

export type InputSourceType = 'qr_image' | 'upi_link';

export interface AnalysisSessionInput {
  sourceType: InputSourceType;
  rawPayload: string;
  contextMessage: string;
}
