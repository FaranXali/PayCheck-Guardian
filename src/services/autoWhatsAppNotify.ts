import type { TranslationKey } from '../translations';
import type { SafetyAssessment, TrustedContact } from '../types/safety';
import { buildWhatsAppAlertText, normalizeWhatsAppPhone } from './whatsappAlert';

export type AutoWhatsAppStatus =
  | 'idle'
  | 'sending'
  | 'sent'
  | 'partial'
  | 'unconfigured'
  | 'failed'
  | 'skipped';

export interface AutoWhatsAppResult {
  status: AutoWhatsAppStatus;
  sentCount: number;
  failedCount: number;
}

export async function sendAutoWhatsAppAlert(
  assessment: SafetyAssessment<TranslationKey>,
  contacts: TrustedContact[],
): Promise<AutoWhatsAppResult> {
  const validContacts = contacts.filter(
    (c) => normalizeWhatsAppPhone(c.phone).length > 0,
  );

  if (validContacts.length === 0) {
    return { status: 'skipped', sentCount: 0, failedCount: 0 };
  }

  const message = buildWhatsAppAlertText(assessment, '').replace(/\*/g, '');
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch('/api/notify-whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contacts: validContacts.slice(0, 3),
        message,
      }),
    });

    if (response.status === 503) {
      return {
        status: 'unconfigured',
        sentCount: 0,
        failedCount: validContacts.length,
      };
    }

    if (!response.ok) {
      return {
        status: 'failed',
        sentCount: 0,
        failedCount: validContacts.length,
      };
    }

    const payload = (await response.json()) as {
      status?: string;
      sentCount?: number;
      failedCount?: number;
    };

    if (payload.status === 'sent') {
      return {
        status: 'sent',
        sentCount: payload.sentCount ?? validContacts.length,
        failedCount: payload.failedCount ?? 0,
      };
    }
    if (payload.status === 'partial') {
      return {
        status: 'partial',
        sentCount: payload.sentCount ?? 0,
        failedCount: payload.failedCount ?? 0,
      };
    }
    if (payload.status === 'unconfigured') {
      return {
        status: 'unconfigured',
        sentCount: 0,
        failedCount: validContacts.length,
      };
    }

    return {
      status: 'failed',
      sentCount: 0,
      failedCount: validContacts.length,
    };
  } catch {
    return {
      status: 'failed',
      sentCount: 0,
      failedCount: validContacts.length,
    };
  } finally {
    window.clearTimeout(timer);
  }
}
