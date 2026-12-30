# PinkPocket

A mobile-first digital cash envelope budgeting app built with React, TypeScript, Vite, Tailwind CSS, and Lucide icons.

PinkPocket is **not** a bank or wallet—it does not connect to your bank account, hold money, or automatically verify transactions. It helps you divide your weekly spending into envelopes and launch your preferred UPI app (`upi://pay`) when you're ready to spend.

## Features

- **Digital Cash Envelopes** — Weekly budgets with category icons, soft pastel paper tints, progress bars, and clear visual spending states (`Healthy`, `Watch pace`, `Almost empty`, `Empty`).
- **Safe to Spend Today** — Shows your remaining weekly budget divided by the days left in the week.
- **UPI Deep-Link Spend Flow** — Validates against overspending, launches `upi://pay?pa=...&pn=...&am=...&cu=INR` on mobile, prompts *"Did you complete the payment?"* when you return, and provides a manual **Record Payment** fallback.
- **Activity Log** — Day-grouped transaction history with search and envelope filters. Deleting an envelope preserves its past transactions.
- **Weekly Reset & Optional Carryover** — Local-timezone Monday → Sunday weeks with optional carryover toggle (OFF by default).
- **Local-Only Persistence & Resilience** — Stored in `localStorage` via a clean `storageService` abstraction with schema validation, in-memory fallback, and corrupted-data recovery.
- **Themes & Data Controls** — Light, Dark, and System modes, JSON data export, sample data loader, and reset confirmation.

## Development

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest unit tests
npm run build    # Type-check and build for production
```

## Notes

- Configure your recipient UPI ID in **Settings → UPI** (or inline inside the Spend sheet) before launching payments on mobile.
- Because the app does not verify bank transactions, payments are only deducted after you confirm them.
