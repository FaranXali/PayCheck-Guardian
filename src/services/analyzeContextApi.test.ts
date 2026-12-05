import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, {
  MAX_CONTEXT_LENGTH,
  MAX_REQUEST_BYTES,
} from '../../api/analyze-context';

function createMockRes() {
  const res = {
    statusCode: 200,
    payload: null as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.payload = body;
    },
  };
  return res;
}

describe('api/analyze-context request validation and size limits', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('rejects non-POST methods with 405', async () => {
    const res = createMockRes();
    await handler({ method: 'GET' }, res);
    expect(res.statusCode).toBe(405);
  });

  it('rejects non-JSON Content-Type with 415', async () => {
    const res = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'content-type': 'text/plain' },
        body: { contextMessage: 'hello' },
      },
      res,
    );
    expect(res.statusCode).toBe(415);
  });

  it('rejects oversized requests via Content-Length or body byte length with 413', async () => {
    const resHeader = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'content-length': String(MAX_REQUEST_BYTES + 1),
        },
        body: { contextMessage: 'hello' },
      },
      resHeader,
    );
    expect(resHeader.statusCode).toBe(413);

    const resBody = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: { contextMessage: 'a'.repeat(MAX_REQUEST_BYTES + 100) },
      },
      resBody,
    );
    expect(resBody.statusCode).toBe(413);
  });

  it('rejects malformed JSON, unexpected keys, invalid types, and over-limit contextMessage with 400', async () => {
    const badJsonRes = createMockRes();
    await handler(
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad json' },
      badJsonRes,
    );
    expect(badJsonRes.statusCode).toBe(400);

    const extraKeyRes = createMockRes();
    await handler(
      {
        method: 'POST',
        body: { contextMessage: 'hello', extraField: 'nope' },
      },
      extraKeyRes,
    );
    expect(extraKeyRes.statusCode).toBe(400);

    const nonStringRes = createMockRes();
    await handler(
      {
        method: 'POST',
        body: { contextMessage: 12345 },
      },
      nonStringRes,
    );
    expect(nonStringRes.statusCode).toBe(400);

    const tooLongRes = createMockRes();
    await handler(
      {
        method: 'POST',
        body: { contextMessage: 'x'.repeat(MAX_CONTEXT_LENGTH + 1) },
      },
      tooLongRes,
    );
    expect(tooLongRes.statusCode).toBe(400);
  });

  it('returns skipped for empty trimmed context and unavailable when GEMINI_API_KEY is missing', async () => {
    const skippedRes = createMockRes();
    await handler({ method: 'POST', body: { contextMessage: '   ' } }, skippedRes);
    expect(skippedRes.statusCode).toBe(200);
    expect(skippedRes.payload).toEqual({
      status: 'skipped',
      tactics: [],
      aiRisk: 'low',
    });

    vi.stubEnv('GEMINI_API_KEY', '');
    const unavailableRes = createMockRes();
    await handler(
      { method: 'POST', body: { contextMessage: 'Scan to get refund' } },
      unavailableRes,
    );
    expect(unavailableRes.statusCode).toBe(503);
  });
});
