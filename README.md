# PayCheck Guardian

A mobile-first UPI safety companion that helps users—especially elderly users and first-time smartphone users—understand what a QR code or UPI payment link will do **before** they enter their UPI PIN.

## Features

- **QR Photo Decoding (`jsQR`):** Decodes uploaded QR images on-device and handles blank or unreadable images cleanly.
- **UPI Link Parsing:** Extracts recipient name, UPI ID, amount, and transaction note from `upi://` links.
- **Deterministic Scam Rules Engine:** Runs offline on-device to flag receive-money refund pretexts, fake bill/KYC threats, urgency/impersonation signals, suspicious payee names, large amounts, mandates, and non-UPI website links.
- **Optional Gemini AI Context Analysis:** Serverless endpoint (`/api/analyze-context`) analyzes caller/message context and maps detected tactics to reviewed static translations without ever downgrading a deterministic `STOP` or `BE CAREFUL` verdict.
- **Multilingual Warnings:** Always shows **English** alongside the user's selected language (**Hindi, Kannada, Tamil, or Telugu**) using predefined static dictionaries.
- **Voice Warnings & Trusted Contact Alert:** Reads warnings aloud via the browser Web Speech API and opens a pre-filled WhatsApp alert for a trusted contact.
- **Installable PWA:** Includes `manifest.webmanifest`, app icons, and a service worker for offline shell caching.

## Local Development

```powershell
npm install
npm run dev
```

## Tests & Build

```powershell
npm run typecheck
npm test
npm run build
```

## Vercel Deployment

1. Import this repository into Vercel.
2. Add the environment variable `GEMINI_API_KEY` in **Project Settings → Environment Variables** to enable live AI context analysis on `/api/analyze-context` (deterministic rules still work if omitted).
3. Deploy.
