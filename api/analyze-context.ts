export type AiTacticId =
  | 'refund_pretext'
  | 'impersonation_authority'
  | 'urgency_pressure'
  | 'remote_access_app'
  | 'qr_receive_myth'
  | 'fake_support_or_bill';

export type AiRiskLevel = 'low' | 'medium' | 'high';

const ALLOWED_TACTICS = new Set<AiTacticId>([
  'refund_pretext',
  'impersonation_authority',
  'urgency_pressure',
  'remote_access_app',
  'qr_receive_myth',
  'fake_support_or_bill',
]);

interface RequestLike {
  method?: string;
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

export default async function handler(req: RequestLike, res: ResponseLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ status: 'unavailable', tactics: [], aiRisk: 'low' });
    return;
  }

  const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as {
    contextMessage?: unknown;
    payeeName?: unknown;
    amount?: unknown;
    note?: unknown;
  };

  const contextMessage =
    typeof body.contextMessage === 'string' ? body.contextMessage.trim().slice(0, 1000) : '';

  if (!contextMessage) {
    res.status(200).json({ status: 'skipped', tactics: [], aiRisk: 'low' });
    return;
  }

  const payeeName = typeof body.payeeName === 'string' ? body.payeeName.slice(0, 120) : '';
  const amount = typeof body.amount === 'string' ? body.amount.slice(0, 32) : '';
  const note = typeof body.note === 'string' ? body.note.slice(0, 200) : '';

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
    `Payee name: ${JSON.stringify(payeeName)}`,
    `Amount: ${JSON.stringify(amount)}`,
    `Note: ${JSON.stringify(note)}`,
  ].join('\n');

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const parsedJson = JSON.parse(rawText) as {
      aiRisk?: unknown;
      tactics?: unknown;
    };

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
  }
}
