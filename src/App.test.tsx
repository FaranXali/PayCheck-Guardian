import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('PayCheck Guardian product flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
    vi.restoreAllMocks();
  });

  it('guides the user from Home to bilingual STOP result, supports progressive disclosure, and switches languages', () => {
    render(<App />);

    // 1. Onboarding
    expect(screen.getByText(/Pick Your Language/i)).toBeInTheDocument();
    expect(screen.getByText(/English is always on/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /हिन्दी/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // 2. Simplified Home screen
    expect(screen.getByText("Before you pay, let's check.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Someone sent you a QR code or payment link? We'll help you understand it.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Check a QR code/i })).toBeInTheDocument();

    // Expand inline link box & enter optional context
    fireEvent.click(screen.getByRole('button', { name: /Paste a payment link/i }));
    fireEvent.change(screen.getByLabelText(/Paste the payment link here/i), {
      target: {
        value:
          'upi://pay?pa=refundhelp@ybl&pn=Refund%20Help&am=2500&cu=INR&tn=Claim%20Refund',
      },
    });
    fireEvent.change(screen.getByLabelText(/What did they tell you/i), {
      target: {
        value: 'Scan this to receive your refund.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check now/i }));

    // 3. Result screen shows direct plain warnings in English + Hindi
    expect(screen.getByText('STOP! Do not enter your UPI PIN.')).toBeInTheDocument();
    expect(
      screen.getByText('रुकें (STOP)! अपना UPI पिन न डालें।'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/This asks you to SEND money. It does not send money to you./i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/This sends ₹2,500 from your bank to Refund Help/i),
    ).toBeInTheDocument();

    // Progressive disclosure: technical details hidden until clicked
    expect(screen.queryByText('refundhelp@ybl')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /See payment details/i }));
    expect(screen.getByText('refundhelp@ybl')).toBeInTheDocument();
    expect(screen.getByText('Claim Refund')).toBeInTheDocument();
    expect(
      screen.getByText(/PayCheck Guardian only reads what is written/i),
    ).toBeInTheDocument();

    // 4. Switch language from Hindi to Kannada
    fireEvent.click(screen.getByRole('button', { name: /Settings/i }));
    fireEvent.click(screen.getByRole('button', { name: /ಕನ್ನಡ/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Save/i }));
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));

    expect(screen.getByText('STOP! Do not enter your UPI PIN.')).toBeInTheDocument();
    expect(
      screen.getByText('ನಿಲ್ಲಿಸಿ (STOP)! ನಿಮ್ಮ UPI ಪಿನ್ ಹಾಕಬೇಡಿ.'),
    ).toBeInTheDocument();

    // 5. Return to Home cleanly and verify legitimate shop payment wording
    fireEvent.click(screen.getByRole('button', { name: /Check another payment/i }));
    expect(screen.getByText("Before you pay, let's check.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Paste a payment link/i }));
    fireEvent.change(screen.getByLabelText(/Paste the payment link here/i), {
      target: {
        value:
          'upi://pay?pa=sharmakiranas@okicici&pn=Sharma%20Kirana%20Store&mc=5411&am=180&cu=INR&tn=Groceries',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check now/i }));
    expect(screen.getByText('NO RED FLAGS FOUND')).toBeInTheDocument();
    expect(
      screen.getByText(
        /We found a payment instruction to the displayed recipient. No suspicious indicators were detected in our checks./i,
      ),
    ).toBeInTheDocument();
  });

  it('opens Shared content received screen, lets user redact sensitive text before analysis, and handles empty shares', async () => {
    window.localStorage.setItem(
      'paycheck_guardian_preferences_v1',
      JSON.stringify({
        preferredLanguage: 'hi',
        onboardingComplete: true,
        trustedContactName: '',
        trustedContactPhone: '',
      }),
    );

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ status: 'unavailable', tactics: [] }), {
          status: 503,
        }),
      );
    window.history.replaceState(
      {},
      '',
      '/?text=' +
        encodeURIComponent(
          'My phone 9876543210. Scan to receive your refund upi://pay?pa=refundhelp@ybl&pn=Refund%20Help&am=2500&cu=INR&tn=Claim%20Refund',
        ),
    );

    render(<App />);

    // Shared content received screen renders BEFORE analysis; no API calls yet
    await waitFor(() => {
      expect(screen.getByText('Shared content received')).toBeInTheDocument();
    });
    expect(fetchSpy).not.toHaveBeenCalled();

    const editor = screen.getByLabelText(/Shared message or link/i) as HTMLTextAreaElement;
    expect(editor.value).toContain('9876543210');

    // User removes private phone number before tapping Check now
    fireEvent.change(editor, {
      target: {
        value:
          'Scan to receive your refund upi://pay?pa=refundhelp@ybl&pn=Refund%20Help&am=2500&cu=INR&tn=Claim%20Refund',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check now/i }));

    await waitFor(() => {
      expect(screen.getByText('STOP! Do not enter your UPI PIN.')).toBeInTheDocument();
    });
    expect(
      screen.getByText(/This sends ₹2,500 from your bank to Refund Help/i),
    ).toBeInTheDocument();
  });

  it('handles empty shared content gracefully', async () => {
    window.localStorage.setItem(
      'paycheck_guardian_preferences_v1',
      JSON.stringify({
        preferredLanguage: 'hi',
        onboardingComplete: true,
        trustedContactName: '',
        trustedContactPhone: '',
      }),
    );
    window.history.replaceState({}, '', '/share-target');

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Nothing was received to check.')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Check now/i })).toBeDisabled();
  });

  it('saves 3 family member contacts in Settings and displays notification options on a STOP alert', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 'unavailable', tactics: [] }), {
        status: 503,
      }),
    );

    window.localStorage.setItem(
      'paycheck_guardian_preferences_v1',
      JSON.stringify({
        preferredLanguage: 'hi',
        onboardingComplete: true,
        trustedContacts: [],
      }),
    );

    render(<App />);

    // Open Settings and save 3 family members
    fireEvent.click(screen.getByRole('button', { name: /Settings/i }));
    fireEvent.change(document.getElementById('trusted-name-1')!, {
      target: { value: 'Ravi' },
    });
    fireEvent.change(document.getElementById('trusted-phone-1')!, {
      target: { value: '9876543210' },
    });
    fireEvent.change(document.getElementById('trusted-name-2')!, {
      target: { value: 'Priya' },
    });
    fireEvent.change(document.getElementById('trusted-phone-2')!, {
      target: { value: '9811122233' },
    });
    fireEvent.change(document.getElementById('trusted-name-3')!, {
      target: { value: 'Dad' },
    });
    fireEvent.change(document.getElementById('trusted-phone-3')!, {
      target: { value: '9822233344' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Save/i }));
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));

    // Trigger a STOP alert
    fireEvent.click(screen.getByRole('button', { name: /Paste a payment link/i }));
    fireEvent.change(screen.getByLabelText(/Paste the payment link here/i), {
      target: {
        value:
          'upi://pay?pa=refundhelp@ybl&pn=Refund%20Help&am=2500&cu=INR&tn=Claim%20Refund',
      },
    });
    fireEvent.change(screen.getByLabelText(/What did they tell you/i), {
      target: { value: 'Scan to receive your refund.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check now/i }));

    await waitFor(() => {
      expect(screen.getByText('STOP! Do not enter your UPI PIN.')).toBeInTheDocument();
    });

    expect(
      screen.getByText('Notify your family about this alert'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ask Ravi on WhatsApp/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ask Priya on WhatsApp/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ask Dad on WhatsApp/i })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Send SMS to all saved family numbers \(3\)/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Share via WhatsApp, Telegram, or Instagram/i }),
    ).toBeInTheDocument();
  });

  it('automatically notifies saved family contacts on WhatsApp when opted-in and STOP triggers', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation((input) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/api/notify-whatsapp')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({ status: 'sent', sentCount: 2, failedCount: 0 }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ status: 'unavailable', tactics: [] }), {
            status: 503,
          }),
        );
      });

    window.localStorage.setItem(
      'paycheck_guardian_preferences_v1',
      JSON.stringify({
        preferredLanguage: 'hi',
        onboardingComplete: true,
        trustedContacts: [
          { name: 'Ravi', phone: '9876543210' },
          { name: 'Priya', phone: '9811122233' },
          { name: '', phone: '' },
        ],
        autoNotifyFamilyOnStop: false,
      }),
    );

    render(<App />);

    // Enable auto-notify toggle in Settings
    fireEvent.click(screen.getByRole('button', { name: /Settings/i }));
    fireEvent.click(
      screen.getByLabelText(/Automatically send a WhatsApp alert to saved family numbers/i),
    );
    fireEvent.click(screen.getByRole('button', { name: /^Save/i }));
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));

    // Trigger STOP alert
    fireEvent.click(screen.getByRole('button', { name: /Paste a payment link/i }));
    fireEvent.change(screen.getByLabelText(/Paste the payment link here/i), {
      target: {
        value:
          'upi://pay?pa=refundhelp@ybl&pn=Refund%20Help&am=2500&cu=INR&tn=Claim%20Refund',
      },
    });
    fireEvent.change(screen.getByLabelText(/What did they tell you/i), {
      target: { value: 'Scan to receive your refund.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check now/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Automatic WhatsApp alert sent to 2 family contact(s).'),
      ).toBeInTheDocument();
    });
    expect(
      fetchSpy.mock.calls.some(([url]) => String(url).includes('/api/notify-whatsapp')),
    ).toBe(true);
  });
});
