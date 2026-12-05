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

  it('flags a refund claim combined with an outgoing payment instruction as STOP', () => {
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

  it('does NOT label an isolated refund word in a payment note or benign refund context as fraud', () => {
    const noteOnlyUri =
      'upi://pay?pa=amit.sharma@okicici&pn=Amit%20Sharma&am=500&cu=INR&tn=Refund';
    const noteOnlyAssessment = analyzePaymentInput(noteOnlyUri);
    expect(noteOnlyAssessment.verdict).toBe('NO_RED_FLAGS_FOUND');

    const benignRefundContext = analyzePaymentInput(
      'upi://pay?pa=amit.sharma@okicici&pn=Amit%20Sharma&am=500&cu=INR&tn=Ticket%20Refund',
      'Returning refund to my friend for cancelled train tickets.',
    );
    expect(benignRefundContext.verdict).toBe('NO_RED_FLAGS_FOUND');
  });

  it('does NOT automatically trigger STOP on legitimate electricity bill, KYC, customer-support, or ordinary merchant messages', () => {
    const electricityUri =
      'upi://pay?pa=bescom@icici&pn=BESCOM&mc=4900&am=1250&cu=INR&tn=Electricity%20Bill';
    const electricityAssessment = analyzePaymentInput(
      electricityUri,
      'Paying my monthly electricity bill for May.',
    );
    expect(electricityAssessment.verdict).toBe('NO_RED_FLAGS_FOUND');

    const kycUri =
      'upi://pay?pa=bluedart@okaxis&pn=BlueDart%20Courier&am=150&cu=INR&tn=KYC%20Document%20Pickup';
    const kycAssessment = analyzePaymentInput(
      kycUri,
      'Paying courier fee for bank KYC form delivery.',
    );
    expect(kycAssessment.verdict).toBe('NO_RED_FLAGS_FOUND');

    const supportUri =
      'upi://pay?pa=billing@okhdfcbank&pn=Acme%20Software&am=999&cu=INR&tn=Annual%20Plan';
    const supportAssessment = analyzePaymentInput(
      supportUri,
      'Paying for annual customer support subscription.',
    );
    expect(supportAssessment.verdict).toBe('NO_RED_FLAGS_FOUND');

    const merchantUri =
      'upi://pay?pa=udupicafe@hdfcbank&pn=Udupi%20Tiffin%20Center&mc=5812&am=120&cu=INR&tn=Breakfast';
    const merchantAssessment = analyzePaymentInput(
      merchantUri,
      'Paying at the counter for breakfast.',
    );
    expect(merchantAssessment.verdict).toBe('NO_RED_FLAGS_FOUND');
    expect(merchantAssessment.parsed.isIdentityVerified).toBe(false);
  });

  it('flags contextual electricity/KYC threat combinations and urgency impersonation scams as STOP', () => {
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

  it('treats unknown/unsupported UPI actions as BE CAREFUL and never describes them as ordinary outgoing payments', () => {
    const unknownAction = analyzePaymentInput('upi://verify?pa=shop@okicici&pn=Shop&am=180&cu=INR');

    expect(unknownAction.parsed.kind).toBe('upi_other');
    expect(unknownAction.parsed.isPaymentInstruction).toBe(false);
    expect(unknownAction.verdict).toBe('BE_CAREFUL');
    expect(unknownAction.paymentDirectionKey).toBe('directionUnsupportedUpi');
    expect(unknownAction.findings.some((f) => f.id === 'UNSUPPORTED_UPI_ACTION')).toBe(true);

    const unknownWithScamContext = analyzePaymentInput(
      'upi://authorize?pa=help@ybl&am=500',
      'Scan this QR to receive your refund immediately.',
    );
    expect(unknownWithScamContext.verdict).toBe('STOP');
    expect(unknownWithScamContext.paymentDirectionKey).toBe('directionUnsupportedUpi');
  });

  it('flags non-UPI website links found inside QR codes as STOP', () => {
    const assessment = analyzePaymentInput('https://fake-kyc-verify.example.com/login');
    expect(assessment.verdict).toBe('STOP');
    expect(assessment.findings.some((f) => f.id === 'NON_UPI_LINK_IN_QR')).toBe(true);
  });

  it('never lowers a deterministic STOP verdict when merging external floors', () => {
    const parsed = parseUpiInput('upi://pay?pa=scam@ybl&am=500&tn=Claim%20Refund');
    const findings = evaluateDeterministicRules(parsed, 'Scan to receive refund');
    const merged = buildSafetyAssessment(parsed, findings, '', 'NO_RED_FLAGS_FOUND');
    expect(merged.verdict).toBe('STOP');
    expect(pickHigherVerdict('STOP', 'NO_RED_FLAGS_FOUND')).toBe('STOP');
  });
});
