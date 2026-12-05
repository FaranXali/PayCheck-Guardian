export type AiTacticId =
  | 'refund_pretext'
  | 'impersonation_authority'
  | 'urgency_pressure'
  | 'remote_access_app'
  | 'qr_receive_myth'
  | 'fake_support_or_bill';

export type AiRiskLevel = 'low' | 'medium' | 'high';

export const MAX_REQUEST_BYTES = 8192;
export const MAX_CONTEXT_LENGTH = 1000;
export const MAX_PAYEE_NAME_LENGTH = 120;
export const MAX_AMOUNT_LENGTH = 32;
export const MAX_NOTE_LENGTH = 200;
const GEMINI_TIMEOUT_MS = 4000;

const ALLOWED_TACTICS = new Set<AiTacticId>([
  'refund_pretext',
  'impersonation_authority',
  'urgency_pressure',
  'remote_access_app',
  'qr_receive_myth',
  'fake_support_or_bill',
]);

const ALLOWED_BODY_KEYS = new Set([
  'contextMessage',
  'payeeName',
  'amount',
  'note',
]);

interface RequestLike {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ResponseLike {
  status: (code: number) => ResponseLike;
  json: (payload: unknown) => void;
}

function sanitizeRisk(value: unknown): AiRiskLevel {
  if (value === 'high' || value === 'medium' || value === 'low') {
    return value;
  }
  return 'low';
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

function parseJsonBody(rawBody: unknown): {
  ok: boolean;
  statusCode?: number;
  error?: string;
  data?: Record<string, unknown>;
} {
  if (typeof rawBody === 'string') {
    if (byteLengthUtf8(rawBody) > MAX_REQUEST_BYTES) {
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

  const serializedBytes = byteLengthUtf8(JSON.stringify(rawBody));
  if (serializedBytes > MAX_REQUEST_BYTES) {
    return { ok: false, statusCode: 413, error: 'Request payload too large' };
  }

  return { ok: true, data: rawBody as Record<string, unknown> };
}

function validateOptionalStringField(
  data: Record<string, unknown>,
  field: string,
  maxLength: number,
): { ok: true; value: string } | { ok: false; error: string } {
  const raw = data[field];
  if (raw === undefined) {
    return { ok: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: `${field} must be a string` };
  }
  if (raw.length > maxLength) {
    return { ok: false, error: `${field} exceeds maximum length of ${maxLength}` };
  }
  return { ok: true, value: raw.trim() };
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
    const contentLength = Number(contentLengthHeader);
    if (!Number.isFinite(contentLength) || contentLength < 0) {
      res.status(400).json({ error: 'Invalid Content-Length header' });
      return;
    }
    if (contentLength > MAX_REQUEST_BYTES) {
      res.status(413).json({ error: 'Request payload too large' });
      return;
    }
  }

  const parsedBody = parseJsonBody(req.body);
  if (!parsedBody.ok || !parsedBody.data) {
    res.status(parsedBody.statusCode ?? 400).json({ error: parsedBody.error });
    return;
  }

  const data = parsedBody.data;
  for (const key of Object.keys(data)) {
    if (!ALLOWED_BODY_KEYS.has(key)) {
      res.status(400).json({ error: `Unexpected field: ${key}` });
      return;
    }
  }

  if (typeof data.contextMessage !== 'string') {
    res.status(400).json({ error: 'contextMessage must be a string' });
    return;
  }
  if (data.contextMessage.length > MAX_CONTEXT_LENGTH) {
    res
      .status(400)
      .json({ error: `contextMessage exceeds maximum length of ${MAX_CONTEXT_LENGTH}` });
    return;
  }

  const contextMessage = data.contextMessage.trim();
  if (!contextMessage) {
    res.status(200).json({ status: 'skipped', tactics: [], aiRisk: 'low' });
    return;
  }

  const payeeField = validateOptionalStringField(data, 'payeeName', MAX_PAYEE_NAME_LENGTH);
  if (!payeeField.ok) {
    res.status(400).json({ error: payeeField.error });
    return;
  }
  const amountField = validateOptionalStringField(data, 'amount', MAX_AMOUNT_LENGTH);
  if (!amountField.ok) {
    res.status(400).json({ error: amountField.error });
    return;
  }
  const noteField = validateOptionalStringField(data, 'note', MAX_NOTE_LENGTH);
  if (!noteField.ok) {
    res.status(400).json({ error: noteField.error });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ status: 'unavailable', tactics: [], aiRisk: 'low' });
    return;
  }

  const prompt = [
    'You are a UPI payment scam classifier for Indian users.',
    'Analyze the user-provided message context alongside the payment summary.',
    'Return ONLY JSON matching this exact schema:',
    '{"aiRisk":"low"|"medium"|"high","tactics":["refund_pretext"|"impersonation_authority"|"urgency_pressure"|"remote_access_app"|"qr_receive_myth"|"fake_support_or_bill"]}',
    'Rules:',
    '- Only pick tactics from the exact allowed strings above.',
    '- Use "high" if any social-engineering scam tactic is present.',
    '- Use "medium" if uncertain or slightly suspicious.',
    '- Use "low" if normal benign personal/shop context.',
    '',
    `Message context: ${JSON.stringify(contextMessage)}`,
    `Payee name: ${JSON.stringify(payeeField.value)}`,
    `Amount: ${JSON.stringify(amountField.value)}`,
    `Note: ${JSON.stringify(noteField.value)}`,
  ].join('\n');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!response.ok) {
      res.status(200).json({ status: 'unavailable', tactics: [], aiRisk: 'low' });
      return;
    }

    const result = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const parsedJson = JSON.parse(rawText) as {
      aiRisk?: unknown;
      tactics?: unknown;
    };

    if (typeof parsedJson !== 'object' || parsedJson === null || Array.isArray(parsedJson)) {
      res.status(200).json({ status: 'unavailable', tactics: [], aiRisk: 'low' });
      return;
    }

    const tactics = Array.isArray(parsedJson.tactics)
      ? parsedJson.tactics.filter(
          (item): item is AiTacticId =>
            typeof item === 'string' && ALLOWED_TACTICS.has(item as AiTacticId),
        )
      : [];

    res.status(200).json({
      status: 'ok',
      aiRisk: sanitizeRisk(parsedJson.aiRisk),
      tactics: Array.from(new Set(tactics)),
    });
  } catch {
    res.status(200).json({ status: 'unavailable', tactics: [], aiRisk: 'low' });
  } finally {
    clearTimeout(timeout);
  }
}
