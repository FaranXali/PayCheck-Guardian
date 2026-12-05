import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { MAX_NOTIFY_BODY_BYTES } from '../../api/notify-whatsapp';

function createMockRes() {
  return {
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
}

describe('api/notify-whatsapp', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('rejects invalid methods, oversized payloads, and more than 3 contacts', async () => {
    const methodRes = createMockRes();
    await handler({ method: 'GET' }, methodRes);
    expect(methodRes.statusCode).toBe(405);

    const bigRes = createMockRes();
    await handler(
      {
        method: 'POST',
        body: {
          message: 'a'.repeat(MAX_NOTIFY_BODY_BYTES + 100),
          contacts: [{ name: 'Ravi', phone: '9876543210' }],
        },
      },
      bigRes,
    );
    expect(bigRes.statusCode).toBe(413);

    const tooManyRes = createMockRes();
    await handler(
      {
        method: 'POST',
        body: {
          message: 'STOP scam warning',
          contacts: [
            { name: 'A', phone: '9876543210' },
            { name: 'B', phone: '9876543211' },
            { name: 'C', phone: '9876543212' },
            { name: 'D', phone: '9876543213' },
          ],
        },
      },
      tooManyRes,
    );
    expect(tooManyRes.statusCode).toBe(400);
  });

  it('returns 503 unconfigured when no WhatsApp provider credentials exist', async () => {
    vi.stubEnv('TWILIO_ACCOUNT_SID', '');
    vi.stubEnv('WHATSAPP_ACCESS_TOKEN', '');

    const res = createMockRes();
    await handler(
      {
        method: 'POST',
        body: {
          message: 'STOP alert',
          contacts: [{ name: 'Ravi', phone: '9876543210' }],
        },
      },
      res,
    );

    expect(res.statusCode).toBe(503);
    expect(res.payload).toMatchObject({ status: 'unconfigured', sentCount: 0 });
  });

  it('sends automatic WhatsApp alerts to up to 3 family numbers when Twilio credentials are configured', async () => {
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC_TEST');
    vi.stubEnv('TWILIO_AUTH_TOKEN', 'AUTH_TEST');
    vi.stubEnv('TWILIO_WHATSAPP_FROM', 'whatsapp:+14155238886');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ sid: 'SM123' }), { status: 201 }));

    const res = createMockRes();
    await handler(
      {
        method: 'POST',
        body: {
          message: 'STOP! Do not enter your UPI PIN.',
          contacts: [
            { name: 'Ravi', phone: '9876543210' },
            { name: 'Priya', phone: '+91 98111-22233' },
            { name: 'Dad', phone: '9822233344' },
          ],
        },
      },
      res,
    );

    expect(res.statusCode).toBe(200);
    expect(res.payload).toEqual({
      status: 'sent',
      provider: 'twilio',
      sentCount: 3,
      failedCount: 0,
    });
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });
});
