# Stripe-Related Monetization — Reference Implementation Spec

This document describes how **payments and entitlements** work in the **Image Resizer** Chrome extension (Manifest V3). It is written so you can drop this file into another repository and have an agent **reproduce the same product pattern** in a different codebase (web app, extension, desktop, etc.).

---

## 1. Architecture pattern (name this in your port)

| Aspect | This app’s approach |
|--------|---------------------|
| **Checkout** | [Stripe Payment Links](https://docs.stripe.com/payment-links) — hosted checkout at a fixed URL (`https://buy.stripe.com/...`). No Checkout Session API calls from the client. |
| **Stripe.js / Elements** | A minified `libs/stripeJS.js` is **loaded in HTML** but **application code does not call** `Stripe()` or Elements. Payment UX is entirely “open link in new tab.” |
| **Server / webhooks** | **None** in this codebase. There is **no** Stripe webhook handler verifying purchases. |
| **Entitlement source of truth** | **Client-only:** `chrome.storage.sync` boolean `isPro` and counter `resizeCount`. |

**Implication for a production port:** Treat this as a **freemium + Payment Link** pattern. For real paid unlock tied to Stripe, you would normally add a backend (webhook → issue license / store subscription in DB) or use Stripe Customer Portal + your own auth. This spec documents **what exists** and a **recommended upgrade path** in §8.

---

## 2. Stripe Dashboard setup (conceptual)

To replicate the *same* Stripe side:

1. In Stripe Dashboard, create a **Product** (e.g. “Pro — unlimited resizes”).
2. Create a **Payment Link** for that product (one-time or recurring per your business).
3. Copy the Payment Link URL (form `https://buy.stripe.com/...`).
4. Replace every hardcoded occurrence of that URL in UI handlers with your new link (or inject via build-time env).

No API keys are required in the extension for **opening** a Payment Link in a browser tab.

---

## 3. UI specification

### 3.1 Surfaces

The same UI exists in:

- **`popup.html`** — extension popup (if used).
- **`sidepanel.html`** — side panel (primary entry in this manifest).

Both load the same script bundle for payment-related behavior (`popup2.js` in the reference tree).

### 3.2 Header — Pro CTA

| Element | ID | Default state | Behavior |
|---------|-----|---------------|----------|
| Button | `subscribeButton` | Class `btn-pro`, label “⚡ Pro Access” | **Click:** `window.open(<STRIPE_PAYMENT_LINK>, '_blank')` |
| After unlock | Same node | Class `badge-pro`, inner HTML includes “PRO Member” | Button is **replaced** via `cloneNode` to strip listeners; no longer opens checkout |

### 3.3 Paywall modal (soft limit reached)

| Element | ID / class | Role |
|---------|------------|------|
| Overlay | `#paywallModal` | Container with class `modal-overlay`; add/remove `hidden` to show/hide |
| Title | `.modal-title` | “Upgrade to Pro” |
| Body | `.modal-text` | Explains free limit (reference: **5 resizes**) |
| Features | `.feature-list` / `.feature-item` | Marketing bullets |
| Primary CTA | `#payButton` | **Click:** same `window.open(<STRIPE_PAYMENT_LINK>, '_blank')` as subscribe |
| Secondary | `#restorePurchase` | Class `restore-link`; **click** opens prompt-based “restore” (see §5) |

### 3.4 Styling (reference CSS classes)

From `popup.css` (port by copying rules or reimplementing design tokens):

- `.btn-pro`, `.badge-pro`, `.badge-pro-icon`
- `.modal-overlay`, `.modal-content`, `.modal-icon`, `.modal-title`, `.modal-text`
- `.btn-pay`, `.restore-link`, `.feature-list`, `.feature-item`, `.check-icon`

---

## 4. Entitlement & usage data model

All gating state uses **`chrome.storage.sync`** (syncs across signed-in Chrome profiles).

| Key | Type | Default | Meaning |
|-----|------|---------|---------|
| `resizeCount` | number | `0` (read as falsy → coerced) | Successful **paid-feature** actions counted toward free tier (only increments when **not** Pro). |
| `isPro` | boolean | `false` | **Unlimited** tier; when `true`, resize counter is not incremented and paywall does not block. |

**Separate key (local, not payment):**

| Key | Storage area | Purpose |
|-----|----------------|---------|
| `surveyCompleted` | `chrome.storage.local` | UX toast / survey; **not** part of Stripe entitlement. |

### 4.1 Pro semantics (reference app)

- **Free user:** may use the gated action until `resizeCount >= 5`; on the next attempt, show paywall modal instead of executing.
- **Pro user:** unlimited gated actions; `resizeCount` is not updated on success.

### 4.2 Porting to another app

Map `chrome.storage.sync` → your equivalent:

- **Extension:** `storage.sync` or your own sync backend.
- **Web app:** user account + server DB, or encrypted localStorage (weaker).

Keep the **same logical fields** (`usageCount` / `isPremium`) even if you rename them for your product.

---

## 5. Application logic (event-driven)

### 5.1 Gate before premium action

**Pseudocode** (matches reference `popup2.js` resize flow):

```
onPremiumAction():
  read sync: { resizeCount, isPro }
  count = resizeCount || 0
  isPro = isPro || false

  if !isPro && count >= LIMIT:  // LIMIT = 5 in reference
    show paywall modal
    return

  perform action...
  on success:
    if !isPro:
      count += 1
      write sync { resizeCount: count }
```

### 5.2 Open checkout

Any “upgrade” control:

```
openCheckout():
  window.open(STRIPE_PAYMENT_LINK, '_blank')
```

No return URL handling; user completes payment on Stripe’s page.

### 5.3 “Restore purchase” (reference behavior — important)

The reference implementation does **not** verify Stripe. It uses:

```
prompt("Enter your license key (or 'demo' to test unlock):")
```

If input is exactly `'demo'` OR `'unlimited'`:

- `chrome.storage.sync.set({ isPro: true })`
- Alert user to restart / refresh
- Hide paywall modal

Otherwise: alert invalid key.

**For a port:** Either keep as **dev-only QA** unlock, or replace with: OAuth to your backend, “enter email used at checkout,” license API, or deep link from Payment Link success page that sets a signed token.

### 5.4 React to entitlement changes elsewhere

Subscribe to storage changes so UI updates if `isPro` changes on another device (sync):

```
chrome.storage.onChanged.addListener((changes, area) => {
  if area === 'sync' && changes.isPro:
    refreshProBadgeUI()
})
```

On `DOMContentLoaded`, call `refreshProBadgeUI()` once.

### 5.5 Pro badge UI refresh

If `isPro`:

- Find `#subscribeButton`
- Set class to pro badge styling
- Replace node with `cloneNode(true)` to remove the checkout click handler

---

## 6. Permissions & extension manifest

### 6.1 Required permissions (reference `manifest.json`)

```json
"permissions": [
  "storage",
  "sidePanel"
]
```

- **`storage`:** Required for `chrome.storage.sync` / `local` used by limits and `isPro`.
- **`sidePanel`:** Product UX; unrelated to Stripe but required for this app’s panel entry.

**No** `identity`, **no** `https://api.stripe.com/*` host permissions — checkout runs in a normal browser tab on Stripe’s domain.

### 6.2 Content Security Policy (MV3 extension pages)

Reference CSP:

```
"extension_pages": "script-src 'self'; object-src 'self';"
```

Inline scripts are not used for payment; external Stripe.js would require CSP exceptions if you ever embedded it (this app does not rely on it for checkout).

### 6.3 `web_accessible_resources` discrepancy (reference repo)

The manifest declares:

```json
"resources": ["libs/stripe.js"],
"matches": ["<all_urls>"]
```

In the reference tree, **HTML loads `libs/stripeJS.js`**, and **`libs/stripe.js` may be missing**. For a clean port:

- Either **remove** unused Stripe bundles and WAR entries, or
- **Align** filenames and only ship what you use.

If you inject scripts into web pages (not used here), WAR + `matches` matters; for Payment Link only, you often need **no** Stripe library in the extension at all.

---

## 7. Background / service worker

Reference `service-worker.js` only configures:

```js
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
```

**No** Stripe or entitlement logic in the background script in this codebase.

---

## 8. What a “production-grade” port should add (checklist for the other agent)

Use this checklist if the goal is **real** payment-to-entitlement binding:

1. **Backend** with Stripe **webhook** (`checkout.session.completed`, `customer.subscription.*`, etc.).
2. Persist **customer id / subscription id** or **signed license JWT** tied to user identity.
3. **Restore flow** that validates against your server (not hardcoded demo strings).
4. **Deep link or success URL** from Payment Link / Checkout to your app or extension onboarding page.
5. **Rate limiting / fraud** considerations if the client still caches a boolean (prefer server-side checks for high-value features).
6. **Chrome Web Store** compliance: disclose what users pay for; if using Google’s payments for certain cases, know their policies (this pattern uses Stripe on the web, outside the store’s IAP path for extensions).

---

## 9. Minimal porting matrix (copy to your task ticket)

| Concern | Reference implementation | Your app should… |
|---------|-------------------------|------------------|
| Checkout | `window.open(PAYMENT_LINK)` | Same, or Stripe Checkout/Elements with server-created Session |
| Unlock | `storage.sync.isPro` | Same key idea or server-backed flag |
| Usage limit | `storage.sync.resizeCount`, max 5 | Rename/limit value to your feature |
| Paywall UI | Modal `#paywallModal` + `#payButton` | Rebuild UI; keep same state transitions |
| Restore | Prompt + demo secrets | Replace with verified flow |
| Permissions | `storage` (+ `sidePanel` if side panel) | Add `storage` or equivalent |
| Stripe.js | Loaded but unused for pay | Omit unless you implement Elements |

---

## 10. File map (reference repository)

| File | Role |
|------|------|
| `manifest.json` | Permissions, CSP, optional WAR for stripe bundle |
| `popup.html` / `sidepanel.html` | Paywall markup, subscribe button, script tags |
| `popup2.js` | Limits, `isPro`, paywall, Payment Link opens, restore prompt, badge UI |
| `popup1.js` | Older/alternate popup: subscribe button → same Payment Link only |
| `popup.css` | Paywall and Pro button styles |
| `libs/stripeJS.js` | Bundled library; **not** wired into payment flow in `popup2.js` |
| `service-worker.js` | Side panel only |

---

## 11. Constants to parameterize

```text
STRIPE_PAYMENT_LINK = "https://buy.stripe.com/3csbKA9cGbZPadO3cc"   // replace per environment
FREE_TIER_LIMIT     = 5
DEMO_UNLOCK_CODES  = ["demo", "unlimited"]   // remove in production
```

---

*End of spec. This file intentionally separates “what the reference does” from “what you should do in production” so an implementing agent can match behavior first, then harden.*
