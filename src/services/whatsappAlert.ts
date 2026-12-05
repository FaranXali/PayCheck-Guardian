import { lookupTranslation, type TranslationKey } from '../translations';
import type { SafetyAssessment, TrustedContact } from '../types/safety';

/**
 * Normalizes a saved Indian phone number for wa.me deep links.
 * Returns digits-only international format (e.g. 919876543210), or empty string if invalid.
 */
export function normalizeWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return digits;
  }
  if (digits.length >= 11 && digits.length <= 15) {
    return digits;
  }
  return '';
}

export function formatSmsPhone(rawPhone: string): string {
  const normalized = normalizeWhatsAppPhone(rawPhone);
  return normalized ? `+${normalized}` : '';
}

export function buildWhatsAppAlertText(
  assessment: SafetyAssessment<TranslationKey>,
  trustedContactName = '',
): string {
  const { parsed, verdict, findings } = assessment;

  const greeting = trustedContactName.trim()
    ? `Hi ${trustedContactName.trim()}, please help me check this payment before I enter my UPI PIN.`
    : 'Please help me check this payment before I enter my UPI PIN.';

  const verdictLabel =
    verdict === 'STOP'
      ? 'WARNING: STOP — Looks like a scam'
      : verdict === 'BE_CAREFUL'
        ? 'CAUTION: BE CAREFUL — Please check'
        : 'CHECK: No red flags found, confirming before paying';

  const payeeLine = `Recipient name shown: ${parsed.pn ?? 'Not given'}`;
  const upiLine = `UPI ID: ${parsed.pa ?? 'Not given'}`;
  const amountLine = parsed.am
    ? `Amount: ${parsed.cu === 'INR' || !parsed.cu ? 'Rs. ' : `${parsed.cu} `}${parsed.am}`
    : 'Amount: Not fixed';

  const lines = [
    '*PayCheck Guardian Alert*',
    greeting,
    '',
    verdictLabel,
    payeeLine,
    upiLine,
    amountLine,
  ];

  if (parsed.tn) {
    lines.push(`Note: ${parsed.tn}`);
  }

  const warningFindings = findings.filter(
    (f) => f.severity === 'high' || f.severity === 'caution',
  );
  if (warningFindings.length > 0) {
    lines.push('');
    lines.push('Reasons flagged:');
    for (const f of warningFindings.slice(0, 3)) {
      lines.push(`- ${lookupTranslation('en', f.titleKey, f.params).text}`);
    }
  }

  lines.push('');
  lines.push('Should I pay this? (Checked with PayCheck Guardian)');

  return lines.join('\n');
}

export function buildWhatsAppAlertUrl(
  assessment: SafetyAssessment<TranslationKey>,
  trustedContactName = '',
  trustedContactPhone = '',
): string {
  const message = buildWhatsAppAlertText(assessment, trustedContactName);
  const encodedText = encodeURIComponent(message);
  const phone = normalizeWhatsAppPhone(trustedContactPhone);

  return phone
    ? `https://wa.me/${phone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

export function buildGroupSmsAlertUrl(
  assessment: SafetyAssessment<TranslationKey>,
  contacts: TrustedContact[],
): string | null {
  const recipients = contacts
    .map((contact) => formatSmsPhone(contact.phone))
    .filter((phone, index, arr) => phone.length > 0 && arr.indexOf(phone) === index);

  if (recipients.length === 0) {
    return null;
  }

  const message = buildWhatsAppAlertText(assessment, '').replace(/\*/g, '');
  return `sms:${recipients.join(',')}?body=${encodeURIComponent(message)}`;
}
