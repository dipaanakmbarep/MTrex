---
name: metrex-project-standards
description: Core architectural, visual, accounting, and offline-first invariants for MeTrex PWA.
---

# MeTrex Project Standards

- **Visual Identity (Black + Violet GlassUI):** Dark-only `#08070D` background, `#15121F` translucent glass surfaces with `backdrop-blur` and `border-white/10`, primary `#8B5CF6`, glow `#A78BFA`, lavender `#C4B5FD`, success `#34D399`, danger `#FB7185`, text `#FFFFFF`. Respect `prefers-reduced-motion`.
- **Offline-First & Security:** All mutations save to IndexedDB (`idb`) first with UUID v4 `transaction_id` and `sync_status: 'pending'`. The browser NEVER calls Google Apps Script (`METREX_GAS_URL`) directly or holds `METREX_API_SECRET`. All remote sync passes through Next.js `/api/*` routes protected by Zod validation and in-memory rate limiting.
- **Accounting Accuracy:**
  - `Current Balance = Opening Balance + Income + Incoming Transfer - Expense - Outgoing Transfer + Adjustment`.
  - `Total Assets = sum(active account current_balance)`.
  - `TRANSFER` is NOT an expense/income and does not change Total Assets.
  - `Savings` and `Wishlist` are allocations/plans and NEVER add to Total Assets.
  - `Savings Progress = min(100, (current_amount / target_amount) * 100)` for bar display; display actual `current_amount`.
  - `Audit Difference = Actual Balance - System Balance`; corrections create a new `ADJUSTMENT` transaction rather than mutating historical transactions.
  - **Delete Policy:** Hard delete with explicit confirmation dialog.
- **User-Facing Indonesian Error Messages:** Never expose raw technical errors; always map to the exact Indonesian messages in `src/lib/errors.ts`.
