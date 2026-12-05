import { describe, expect, it } from 'vitest';
import { analyzePaymentInput } from '../engine/analyzePayment';
import {
  buildGroupSmsAlertUrl,
  buildWhatsAppAlertText,
  buildWhatsAppAlertUrl,
  normalizeWhatsAppPhone,
} from './whatsappAlert';

describe('WhatsApp trusted contact alert', () => {
  it('normalizes 10-digit Indian mobile numbers to 91-prefixed wa.me format', () => {
    expect(normalizeWhatsAppPhone('9876543210')).toBe('919876543210');
    expect(normalizeWhatsAppPhone('+91 98765-43210')).toBe('919876543210');
    expect(normalizeWhatsAppPhone('12345')).toBe('');
  });

  it('builds a clean pre-filled WhatsApp alert URL with and without a saved phone', () => {
    const assessment = analyzePaymentInput(
      'upi://pay?pa=refundhelp@ybl&pn=Refund%20Help&am=2500&cu=INR&tn=Claim%20Refund',
      'Scan to receive your refund',
    );

    const text = buildWhatsAppAlertText(assessment, 'Ravi');
    expect(text).toContain('Hi Ravi');
    expect(text).toContain('WARNING: STOP');
    expect(text).toContain('refundhelp@ybl');
    expect(text).toContain('2500');

    const urlWithPhone = buildWhatsAppAlertUrl(assessment, 'Ravi', '9876543210');
    expect(urlWithPhone.startsWith('https://wa.me/919876543210?text=')).toBe(true);

    const urlWithoutPhone = buildWhatsAppAlertUrl(assessment, '', '');
    expect(urlWithoutPhone.startsWith('https://wa.me/?text=')).toBe(true);
  });

  it('builds a group SMS alert URI for up to 3 saved family numbers and deduplicates', () => {
    const assessment = analyzePaymentInput(
      'upi://pay?pa=refundhelp@ybl&pn=Refund%20Help&am=2500&cu=INR&tn=Claim%20Refund',
      'Scan to receive your refund',
    );

    const smsUrl = buildGroupSmsAlertUrl(assessment, [
      { name: 'Ravi', phone: '9876543210' },
      { name: 'Priya', phone: '+91 98111-22233' },
      { name: 'Dad', phone: '9822233344' },
    ]);

    expect(smsUrl).not.toBeNull();
    expect(smsUrl?.startsWith('sms:+919876543210,+919811122233,+919822233344?body=')).toBe(
      true,
    );

    expect(
      buildGroupSmsAlertUrl(assessment, [
        { name: '', phone: '' },
        { name: 'Invalid', phone: '123' },
      ]),
    ).toBeNull();
  });
});
