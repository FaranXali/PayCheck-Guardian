import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

describe('PayCheck Guardian simplified UX flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('guides the user in 3 steps, shows plain-language results, supports progressive disclosure, and switches languages', () => {
    render(<App />);

    // 1. Onboarding
    expect(screen.getByText(/Pick Your Language/i)).toBeInTheDocument();
    expect(screen.getByText(/English is always on/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /हिन्दी/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // 2. Simplified single-screen Home
    expect(screen.getByText('Not sure about a payment?')).toBeInTheDocument();
    expect(screen.getByText("Let's check it together.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Choose QR photo/i })).toBeInTheDocument();

    // Expand inline link box & enter optional context
    fireEvent.click(screen.getByRole('button', { name: /Paste payment link/i }));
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

    // 3. Result screen shows direct plain warnings in English + Hindi (no essay headings)
    expect(screen.getByText('STOP! Do not enter your UPI PIN.')).toBeInTheDocument();
    expect(
      screen.getByText('रुकें (STOP)! अपना UPI पिन न डालें।'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/This sends ₹2,500 from your bank to Refund Help/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Listen to this warning/i }),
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
    fireEvent.click(screen.getByRole('button', { name: /Change language/i }));
    fireEvent.click(screen.getByRole('button', { name: /ಕನ್ನಡ/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Save/i }));
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));

    expect(screen.getByText('STOP! Do not enter your UPI PIN.')).toBeInTheDocument();
    expect(
      screen.getByText('ನಿಲ್ಲಿಸಿ (STOP)! ನಿಮ್ಮ UPI ಪಿನ್ ಹಾಕಬೇಡಿ.'),
    ).toBeInTheDocument();

    // 5. Return to Home cleanly
    fireEvent.click(screen.getByRole('button', { name: /Check another payment/i }));
    expect(screen.getByText('Not sure about a payment?')).toBeInTheDocument();
  });
});
