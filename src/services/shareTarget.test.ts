import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  combineSharedText,
  consumeIncomingShare,
  extractLinkFromSharedText,
} from './shareTarget';

describe('shareTarget service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState({}, '', '/');
  });

  it('combines unique shared title, text, and URL without duplicating URL already in text', () => {
    const combined = combineSharedText(
      'Refund message',
      'Scan this link upi://pay?pa=help@ybl&am=500',
      'upi://pay?pa=help@ybl&am=500',
    );
    expect(combined).toBe('Refund message\nScan this link upi://pay?pa=help@ybl&am=500');
  });

  it('extracts UPI or web links from shared WhatsApp messages cleanly', () => {
    expect(
      extractLinkFromSharedText('Pay here: upi://pay?pa=shop@okicici&am=180.'),
    ).toBe('upi://pay?pa=shop@okicici&am=180');
    expect(extractLinkFromSharedText('Please check https://example.com/pay!')).toBe(
      'https://example.com/pay',
    );
    expect(extractLinkFromSharedText('Just plain text with no link')).toBeNull();
  });

  it('consumes a transient POST share payload with an image file and clears URL params', async () => {
    const sampleBytes = btoa('PNGDATA');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          title: 'QR Screenshot',
          text: 'Scan to get refund',
          url: '',
          fileName: 'whatsapp-qr.png',
          fileType: 'image/png',
          fileBase64: sampleBytes,
          unsupportedFile: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    window.history.replaceState({}, '', '/?share=abc-123');
    const result = await consumeIncomingShare(window.location.search, window.location.pathname);

    expect(result).not.toBeNull();
    expect(result?.text).toBe('Scan to get refund');
    expect(result?.imageFile).toBeInstanceOf(File);
    expect(result?.imageFile?.name).toBe('whatsapp-qr.png');
    expect(window.location.search).toBe('');
  });

  it('handles unsupported shared file metadata and direct GET share query params', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          title: '',
          text: '',
          url: '',
          fileName: 'statement.pdf',
          fileType: 'application/pdf',
          fileBase64: '',
          unsupportedFile: true,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const unsupported = await consumeIncomingShare('?share=pdf-1', '/');
    expect(unsupported?.unsupportedFileName).toBe('statement.pdf');
    expect(unsupported?.imageFile).toBeNull();

    const getShare = await consumeIncomingShare(
      '?text=Urgent+electricity+bill&url=https%3A%2F%2Fexample.com',
      '/share-target',
    );
    expect(getShare?.text).toBe('Urgent electricity bill');
    expect(getShare?.url).toBe('https://example.com');
  });

  it('handles Telegram title+text+url and Instagram URL shares cleanly', async () => {
    const telegramShare = await consumeIncomingShare(
      '?title=Telegram+Forward&text=Scan+this+to+receive+refund&url=upi%3A%2F%2Fpay%3Fpa%3Dscam%40ybl%26am%3D500',
      '/',
    );
    expect(telegramShare).not.toBeNull();
    const telegramCombined = combineSharedText(
      telegramShare!.title,
      telegramShare!.text,
      telegramShare!.url,
    );
    expect(extractLinkFromSharedText(telegramCombined)).toBe(
      'upi://pay?pa=scam@ybl&am=500',
    );

    const instaUrlShare = await consumeIncomingShare(
      '?url=https%3A%2F%2Fwww.instagram.com%2Fp%2Ftest123%2F',
      '/',
    );
    expect(instaUrlShare?.url).toBe('https://www.instagram.com/p/test123/');
  });
});
