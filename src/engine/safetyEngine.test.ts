import QRCode from 'qrcode';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { analyzePaymentInput } from './analyzePayment';
import { decodeQrFromRgba } from './qrDecoder';
import { parseUpiInput } from './upiParser';
import { buildSafetyAssessment, pickHigherVerdict } from './verdictMerger';
import { evaluateDeterministicRules } from './rulesEngine';

async function encodeTextToRgbaPng(text: string): Promise<{
  data: Uint8ClampedArray;
  width: number;
  height: number;
}> {
  const buffer = await QRCode.toBuffer(text, {
    type: 'png',
    width: 320,
    margin: 4,
    errorCorrectionLevel: 'M',
  });
  const png = PNG.sync.read(buffer);
  return {
    data: new Uint8ClampedArray(png.data),
    width: png.width,
    height: png.height,
  };
}

describe('Core Safety Engine', () => {
  it('parses a valid UPI payment URI and never claims identity verification', () => {
    const uri =
      'upi://pay?pa=ravi.store@okaxis&pn=Ravi%20General%20Store&am=450.50&cu=INR&tn=Milk%20and%20Bread&tr=TXN8812';
    const parsed = parseUpiInput(uri);

    expect(parsed.kind).toBe('upi_pay');
    expect(parsed.isPaymentInstruction).toBe(true);
    expect(parsed.isIdentityVerified).toBe(false);
    expect(parsed.pa).toBe('ravi.store@okaxis');
    expect(parsed.pn).toBe('Ravi General Store');
    expect(parsed.am).toBe('450.50');
    expect(parsed.parsedAmount).toBe(450.5);
    expect(parsed.cu).toBe('INR');
    expect(parsed.tn).toBe('Milk and Bread');
    expect(parsed.tr).toBe('TXN8812');
    expect(parsed.paValidSyntax).toBe(true);
  });

  it('decodes a real QR PNG containing a valid UPI payment URI using jsQR', async () => {
    const uri =
      'upi://pay?pa=sharmakiranas@okicici&pn=Sharma%20Kirana%20Store&mc=5411&am=180&cu=INR&tn=Groceries';
    const image = await encodeTextToRgbaPng(uri);
    const decoded = decodeQrFromRgba(image.data, image.width, image.height);

    expect(decoded.status).toBe('decoded');
    if (decoded.status === 'decoded') {
      expect(decoded.rawText).toBe(uri);
      const assessment = analyzePaymentInput(decoded.rawText);
      expect(assessment.verdict).toBe('NO_RED_FLAGS_FOUND');
      expect(assessment.parsed.pa).toBe('sharmakiranas@okicici');
    }
  });

  it('reports no_qr or unreadable for blank or tiny images without faking success', () => {
    const width = 200;
    const height = 200;
    const blankRgba = new Uint8ClampedArray(width * height * 4).fill(255);
    const blankResult = decodeQrFromRgba(blankRgba, width, height);
    expect(blankResult.status).toBe('no_qr');

    const tinyRgba = new Uint8ClampedArray(4 * 4 * 4).fill(255);
    const tinyResult = decodeQrFromRgba(tinyRgba, 4, 4);
    expect(tinyResult.status).toBe('unreadable');
  });

  it('flags a refund-related suspicious payment note as STOP', () => {
    const uri =
      'upi://pay?pa=refunddesk99@ybl&pn=Customer%20Refund&am=2500&cu=INR&tn=Claim%20Refund';
    const assessment = analyzePaymentInput(
      uri,
      'Scan this QR code to receive your ₹2,500 refund.',
    );

    expect(assessment.verdict).toBe('STOP');
    const ruleIds = assessment.findings.map((f) => f.id);
    expect(ruleIds).toContain('RECEIVE_MONEY_PRETEXT');
    expect(ruleIds).toContain('REFUND_OR_PRIZE_IN_PAYMENT_NOTE');
  });

  it('does NOT label a legitimate merchant QR code as a scam', () => {
    const merchantUri =
      'upi://pay?pa=udupicafe@hdfcbank&pn=Udupi%20Tiffin%20Center&mc=5812&am=120&cu=INR&tn=Breakfast';
    const assessment = analyzePaymentInput(merchantUri);

    expect(assessment.verdict).toBe('NO_RED_FLAGS_FOUND');
    expect(assessment.findings.some((f) => f.severity === 'high')).toBe(false);
    expect(assessment.findings.some((f) => f.severity === 'caution')).toBe(false);
    expect(assessment.parsed.isIdentityVerified).toBe(false);
  });

  it('flags fake electricity bill / KYC urgency requests as STOP', () => {
    const uri =
      'upi://pay?pa=power.officer@axl&pn=Electricity%20Support&am=1450&cu=INR&tn=Bill%20Update';
    const assessment = analyzePaymentInput(
      uri,
      'Urgent: electricity will be disconnected in 10 minutes unless KYC is updated.',
    );

    expect(assessment.verdict).toBe('STOP');
    const ruleIds = assessment.findings.map((f) => f.id);
    expect(ruleIds).toContain('BILL_OR_KYC_PRETEXT');
    expect(ruleIds).toContain('URGENCY_OR_IMPERSONATION_CONTEXT');
  });

  it('flags non-UPI website links found inside QR codes as STOP', () => {
    const assessment = analyzePaymentInput('https://fake-kyc-verify.example.com/login');
    expect(assessment.verdict).toBe('STOP');
    expect(assessment.findings.some((f) => f.id === 'NON_UPI_LINK_IN_QR')).toBe(true);
  });

  it('never lowers a deterministic STOP verdict when merging external floors', () => {
    const parsed = parseUpiInput('upi://pay?pa=scam@ybl&am=500&tn=Refund%20Claim');
    const findings = evaluateDeterministicRules(parsed, 'Scan to receive refund');
    const merged = buildSafetyAssessment(parsed, findings, '', 'NO_RED_FLAGS_FOUND');
    expect(merged.verdict).toBe('STOP');
    expect(pickHigherVerdict('STOP', 'NO_RED_FLAGS_FOUND')).toBe('STOP');
  });
});
