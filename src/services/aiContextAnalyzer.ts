import type { TranslationKey } from '../translations';
import type { ParsedUpiInstruction, VerdictLevel } from '../types/safety';

export type AiTacticId =
  | 'refund_pretext'
  | 'impersonation_authority'
  | 'urgency_pressure'
  | 'remote_access_app'
  | 'qr_receive_myth'
  | 'fake_support_or_bill';

export type AiRiskLevel = 'low' | 'medium' | 'high';

export const AI_TACTIC_TRANSLATION_MAP: Record<AiTacticId, TranslationKey> = {
  refund_pretext: 'aiTacticRefundPretext',
  impersonation_authority: 'aiTacticImpersonation',
  urgency_pressure: 'aiTacticUrgency',
  remote_access_app: 'aiTacticRemoteAccess',
  qr_receive_myth: 'aiTacticQrReceiveMyth',
  fake_support_or_bill: 'aiTacticFakeBillSupport',
};

export interface AiContextAnalysisResult {
  status: 'ok' | 'unavailable' | 'skipped';
  tacticKeys: TranslationKey[];
  verdictFloor: VerdictLevel;
}

export function mapAiRiskToVerdictFloor(aiRisk: AiRiskLevel): VerdictLevel {
  if (aiRisk === 'high') return 'STOP';
  if (aiRisk === 'medium') return 'BE_CAREFUL';
  return 'NO_RED_FLAGS_FOUND';
}

/**
 * Calls the serverless Gemini context proxy with a strict 4.5s timeout.
 * Falls back cleanly to 'unavailable' so deterministic rules never fail or block.
 */
export async function analyzeContextWithAi(
  contextMessage: string,
  parsed: ParsedUpiInstruction,
): Promise<AiContextAnalysisResult> {
  const trimmed = contextMessage.trim();
  if (!trimmed) {
    return {
      status: 'skipped',
      tacticKeys: [],
      verdictFloor: 'NO_RED_FLAGS_FOUND',
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);

  try {
    const response = await fetch('/api/analyze-context', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contextMessage: trimmed,
        payeeName: parsed.pn ?? '',
        amount: parsed.am ?? '',
        note: parsed.tn ?? '',
      }),
    });

    if (!response.ok) {
      return {
        status: 'unavailable',
        tacticKeys: [],
        verdictFloor: 'NO_RED_FLAGS_FOUND',
      };
    }

    const payload = (await response.json()) as {
      status?: string;
      aiRisk?: AiRiskLevel;
      tactics?: string[];
    };

    if (payload.status !== 'ok') {
      return {
        status: 'unavailable',
        tacticKeys: [],
        verdictFloor: 'NO_RED_FLAGS_FOUND',
      };
    }

    const tacticKeys: TranslationKey[] = [];
    if (Array.isArray(payload.tactics)) {
      for (const id of payload.tactics) {
        const key = AI_TACTIC_TRANSLATION_MAP[id as AiTacticId];
        if (key && !tacticKeys.includes(key)) {
          tacticKeys.push(key);
        }
      }
    }

    const risk: AiRiskLevel =
      payload.aiRisk === 'high' || payload.aiRisk === 'medium' ? payload.aiRisk : 'low';

    return {
      status: 'ok',
      tacticKeys,
      verdictFloor: mapAiRiskToVerdictFloor(risk),
    };
  } catch {
    return {
      status: 'unavailable',
      tacticKeys: [],
      verdictFloor: 'NO_RED_FLAGS_FOUND',
    };
  } finally {
    window.clearTimeout(timer);
  }
}
