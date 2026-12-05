import { afterEach, describe, expect, it, vi } from 'vitest';
import { evaluateDeterministicRules } from '../engine/rulesEngine';
import { parseUpiInput } from '../engine/upiParser';
import { buildSafetyAssessment } from '../engine/verdictMerger';
import { analyzeContextWithAi, mapAiRiskToVerdictFloor } from './aiContextAnalyzer';

describe('AI context analyzer & monotonic risk guardrail', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('skips AI call when contextMessage is empty', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const parsed = parseUpiInput('upi://pay?pa=shop@okicici&am=100');
    const result = await analyzeContextWithAi('   ', parsed);

    expect(result.status).toBe('skipped');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('falls back cleanly when API is unavailable or fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));
    const parsed = parseUpiInput('upi://pay?pa=shop@okicici&am=100');
    const result = await analyzeContextWithAi('Caller said scan to get cashback', parsed);

    expect(result.status).toBe('unavailable');
    expect(result.tacticKeys).toEqual([]);
    expect(result.verdictFloor).toBe('NO_RED_FLAGS_FOUND');
  });

  it('maps allowlisted AI tactic IDs to static translation keys and never downgrades deterministic STOP', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'ok',
          aiRisk: 'low',
          tactics: ['refund_pretext', 'unknown_hallucinated_tactic'],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const parsed = parseUpiInput('upi://pay?pa=scam@ybl&am=2500&tn=Claim%20Refund');
    const aiResult = await analyzeContextWithAi('Scan to get refund', parsed);

    expect(aiResult.status).toBe('ok');
    expect(aiResult.tacticKeys).toEqual(['aiTacticRefundPretext']);
    expect(aiResult.verdictFloor).toBe('NO_RED_FLAGS_FOUND');

    // Monotonic guardrail: even when AI returns "low", deterministic STOP stays STOP
    const deterministicFindings = evaluateDeterministicRules(parsed, 'Scan to get refund');
    const merged = buildSafetyAssessment(
      parsed,
      deterministicFindings,
      'Scan to get refund',
      aiResult.verdictFloor,
    );
    expect(merged.verdict).toBe('STOP');
    expect(mapAiRiskToVerdictFloor('high')).toBe('STOP');
  });
});
