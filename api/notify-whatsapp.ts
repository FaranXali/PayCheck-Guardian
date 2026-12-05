export const MAX_NOTIFY_BODY_BYTES = 8192;
export const MAX_RECIPIENTS = 3;
const UPSTREAM_TIMEOUT_MS = 5000;

interface RequestLike {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ResponseLike {
  status: (code: number) => ResponseLike;
  json: (payload: unknown) => void;
}

interface RecipientInput {
  name?: unknown;
  phone?: unknown;
}

function getHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  name: string,
): string | undefined {
  if (!headers) return undefined;
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      return Array.isArray(value) ? value[0] : value;
    }
  }
  return undefined;
}

function byteLengthUtf8(text: string): number {
  return new TextEncoder().encode(text).length;
}

function normalizePhoneDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (
    digits.length === 12 &&
    digits.startsWith('91') &&
    /^[6-9]\d{9}$/.test(digits.slice(2))
  ) {
    return digits;
  }
  if (digits.length >= 11 && digits.length <= 15) {
    return digits;
  }
  return '';
}

function parseJsonBody(rawBody: unknown): {
  ok: boolean;
  statusCode?: number;
  error?: string;
  data?: Record<string, unknown>;
} {
  if (typeof rawBody === 'string') {
    if (byteLengthUtf8(rawBody) > MAX_NOTIFY_BODY_BYTES) {
      return { ok: false, statusCode: 413, error: 'Request payload too large' };
    }
    try {
      const parsed: unknown = JSON.parse(rawBody);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return { ok: false, statusCode: 400, error: 'Request body must be a JSON object' };
      }
      return { ok: true, data: parsed as Record<string, unknown> };
    } catch {
      return { ok: false, statusCode: 400, error: 'Invalid JSON request body' };
    }
  }

  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return { ok: false, statusCode: 400, error: 'Request body must be a JSON object' };
  }

  if (byteLengthUtf8(JSON.stringify(rawBody)) > MAX_NOTIFY_BODY_BYTES) {
    return { ok: false, statusCode: 413, error: 'Request payload too large' };
  }

  return { ok: true, data: rawBody as Record<string, unknown> };
}

async function sendViaTwilioWhatsApp(
  toDigits: string,
  message: string,
  accountSid: string,
  authToken: string,
  fromWhatsApp: string,
): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const normalizedFrom = fromWhatsApp.startsWith('whatsapp:')
      ? fromWhatsApp
      : `whatsapp:${fromWhatsApp.startsWith('+') ? fromWhatsApp : `+${fromWhatsApp}`}`;

    const form = new URLSearchParams({
      From: normalizedFrom,
      To: `whatsapp:+${toDigits}`,
      Body: message,
    });

    const auth = btoa(`${accountSid}:${authToken}`);
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
        signal: controller.signal,
      },
    );

    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function sendViaMetaWhatsApp(
  toDigits: string,
  message: string,
  accessToken: string,
  phoneNumberId: string,
  templateName?: string,
): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const bodyPayload = templateName
      ? {
          messaging_product: 'whatsapp',
          to: toDigits,
          type: 'template',
          template: {
            name: templateName,
            language: { code: 'en' },
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: toDigits,
          type: 'text',
          text: { body: message },
        };

    const response = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bodyPayload),
        signal: controller.signal,
      },
    );

    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export default async function handler(req: RequestLike, res: ResponseLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const contentType = getHeader(req.headers, 'content-type');
  if (contentType !== undefined && !contentType.toLowerCase().includes('application/json')) {
    res.status(415).json({ error: 'Content-Type must be application/json' });
    return;
  }

  const contentLengthHeader = getHeader(req.headers, 'content-length');
  if (contentLengthHeader !== undefined) {
    const len = Number(contentLengthHeader);
    if (!Number.isFinite(len) || len < 0) {
      res.status(400).json({ error: 'Invalid Content-Length header' });
      return;
    }
    if (len > MAX_NOTIFY_BODY_BYTES) {
      res.status(413).json({ error: 'Request payload too large' });
      return;
    }
  }

  const parsedBody = parseJsonBody(req.body);
  if (!parsedBody.ok || !parsedBody.data) {
    res.status(parsedBody.statusCode ?? 400).json({ error: parsedBody.error });
    return;
  }

  const { contacts, message } = parsedBody.data;
  if (typeof message !== 'string' || message.trim().length === 0) {
    res.status(400).json({ error: 'message must be a non-empty string' });
    return;
  }
  if (message.length > 1500) {
    res.status(400).json({ error: 'message exceeds maximum length of 1500' });
    return;
  }

  if (!Array.isArray(contacts) || contacts.length === 0) {
    res.status(400).json({ error: 'contacts must be a non-empty array' });
    return;
  }
  if (contacts.length > MAX_RECIPIENTS) {
    res.status(400).json({ error: `Maximum ${MAX_RECIPIENTS} contacts allowed` });
    return;
  }

  const normalizedRecipients: Array<{ name: string; phoneDigits: string }> = [];
  const seenPhones = new Set<string>();

  for (const item of contacts as RecipientInput[]) {
    if (typeof item !== 'object' || item === null) continue;
    const rawPhone = typeof item.phone === 'string' ? item.phone : '';
    const phoneDigits = normalizePhoneDigits(rawPhone);
    if (!phoneDigits || seenPhones.has(phoneDigits)) continue;
    seenPhones.add(phoneDigits);
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, 80) : '';
    normalizedRecipients.push({ name, phoneDigits });
  }

  if (normalizedRecipients.length === 0) {
    res.status(400).json({ error: 'No valid phone numbers provided' });
    return;
  }

  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_WHATSAPP_FROM;

  const metaToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const metaTemplate = process.env.WHATSAPP_TEMPLATE_NAME;

  const useTwilio = Boolean(twilioSid && twilioToken && twilioFrom);
  const useMeta = !useTwilio && Boolean(metaToken && metaPhoneId);

  if (!useTwilio && !useMeta) {
    res.status(503).json({
      status: 'unconfigured',
      sentCount: 0,
      failedCount: normalizedRecipients.length,
    });
    return;
  }

  const safeText = message.trim();
  const outcomes = await Promise.all(
    normalizedRecipients.map((recipient) => {
      const personalized = recipient.name
        ? `Hi ${recipient.name},\n${safeText}`
        : safeText;

      return useTwilio
        ? sendViaTwilioWhatsApp(
            recipient.phoneDigits,
            personalized,
            twilioSid!,
            twilioToken!,
            twilioFrom!,
          )
        : sendViaMetaWhatsApp(
            recipient.phoneDigits,
            personalized,
            metaToken!,
            metaPhoneId!,
            metaTemplate,
          );
    }),
  );

  const sentCount = outcomes.filter(Boolean).length;
  const failedCount = outcomes.length - sentCount;
  const status =
    sentCount === outcomes.length
      ? 'sent'
      : sentCount > 0
        ? 'partial'
        : 'failed';

  res.status(200).json({
    status,
    provider: useTwilio ? 'twilio' : 'meta',
    sentCount,
    failedCount,
  });
}
