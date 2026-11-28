# Free Products & External Lead Magnets (EGM Brainstorm Brief)

* **Author:** Nehal Patel / Admin
* **Date:** 2026-11-21

## Overview

Enable storefront administrators to publish free offerings and lead magnets alongside paid courses and services. This supports two primary patterns:
1. **External Link Products:** The admin specifies a 3rd-party URL (e.g., SuperProfile, Gumroad, Substack). The storefront lists the product in appropriate catalog categories. Clicking it opens the 3rd-party destination in a new browser tab where the external platform manages capture and fulfillment.
2. **Local Email-Gated Products (Lead Magnets):** The admin creates a product hosted directly on the site with zero price and no external URL. The storefront renders a "Free" badge. Clicking opens the detail view where payment options are replaced with an email claim form. Submitting creates a purchase record with `payment_provider = 'free'` and invokes the existing digital/course fulfillment pipeline.

---

## Multi-Lens Analysis

### 1. Contrarian / YAGNI Lens
* **Why not use 3rd-party links for all free items?** 3rd-party links (SuperProfile) are the fastest, lowest-maintenance path (zero backend logic, zero transactional email costs, zero database rows). However, external links leak traffic off-platform, dilute SEO, and prevent automated enrollment into local courses or downloads. Supporting both gives administrators the flexibility of instant offloading or on-platform lead capture.
* **Minimalist Architecture:** Avoid creating a separate `free_products` table or a parallel checkout engine. Use the existing `storefront_offerings` table with an optional `external_url` column and treat `$0` / free products as a payment-exempt variant of the existing fulfillment flow.

### 2. Cost, Quota & Token Economics
* **Spam & Abuse Vectors:** Free forms on public websites are primary targets for automated bots. Unrestricted submissions can exhaust transactional email quotas (Resend/SendGrid/SMTP) and clutter `storefront_purchases`.
* **Protections:**
  * Client-side email validation and honeypot field.
  * Idempotency: If an email has already claimed a specific free offering version, return success immediately and grant access without generating duplicate purchase records or infinite email loops.

### 3. UX & Developer Ergonomics
* **External Offerings:**
  * Must clearly display an external icon or badge (e.g., "External Resource") so visitors are not surprised when a new browser tab opens.
  * Catalog buttons must say "Get on SuperProfile" or "Visit Resource" instead of "View details" or "Buy now".
* **Local Free Offerings:**
  * Price label displays "FREE" instead of `$0.00 USD` or empty space.
  * Detail view CTA replaces "I'm ready to join" / payment method selection (Stripe/PayPal/Razorpay) with a simple single-field form: "Enter your email to get instant access".
* **Admin Experience:**
  * In `ProductsTab.jsx`, provide clear options: "Sales Type: Paid Checkout | Free Lead Magnet | External Link".
  * When "External Link" is selected, reveal the `External Product URL` input and automatically hide Stripe price requirements and local fulfillment options.

### 4. Migration & Backward Compatibility
* Existing database constraints on `storefront_purchases` require `payment_provider text NOT NULL` and `payment_id text NOT NULL` with `UNIQUE (payment_provider, payment_id)`.
* To maintain strict schema compatibility without breaking existing financial analytics:
  * `payment_provider`: Set to `'free'`.
  * `payment_id`: Set to deterministic `free_<offering_id>_<md5_or_clean_email>` or `free_<uuid>` to preserve uniqueness.
  * `amount`: Set to `0`.
  * `currency`: Inherit storefront default (`'USD'`).
* All historical purchases and existing paid products remain completely untouched.

### 5. Observability & SRE Debuggability
* Fulfillment tracking for free items flows through the existing `FulfillmentTab` in the admin dashboard.
* If a digital download link fails to deliver, the record will show `delivery_status = 'failed'` with the customer email, allowing one-click manual redelivery.

### 6. Long-Term Tech Debt & Maintenance
* Keeping the two modes unified under `storefront_offerings` prevents catalog fragmentation.
* Code paths in `BuyViews.jsx` and `HorizontalCard.jsx` branch on `item.external_url ? external : item.is_free ? freeClaim : standardCheckout`.

### 7. Inventive Catalyst (Eliminating Contradictions)
* **The Contradiction:** E-commerce systems are designed around strict "verify payment before release" barriers. Adding free items often leads developers to either fake a $0 checkout through payment gateways (failing minimum amount rules) or duplicate the entire checkout UI.
* **The Transform (Separation by Condition):** In `PaymentSection` / `BuyDetailView`, detect zero-price products and switch the container to an `InstantClaimSection`. Access is generated directly via a dedicated lightweight RPC or function, bypassing payment gateways while preserving all downstream fulfillment guarantees.

---

## Goals vs. Non-Goals

### In-Scope Goals
1. Add `external_url` column to `storefront_offerings`.
2. Update Admin `ProductsTab.jsx` to let admins configure:
   - External URL (opens in new tab from catalog).
   - Free pricing (display as Free, email-only claim).
3. Update Storefront Catalog (`BuyViews.jsx`, `Programs.jsx`, `HorizontalCard.jsx`, `CurrentOfferPopup.jsx`):
   - External products render with external link behavior (`target="_blank"`, `rel="noopener noreferrer"`).
   - Free products render with "FREE" badge.
4. Update Storefront Buy/Detail page (`BuyDetailView.jsx`):
   - When an offering is free and local, render a clean, high-conversion email capture form instead of payment providers.
   - Record claim into `storefront_purchases` and unlock delivery/course access immediately.

### Out-of-Scope Non-Goals
* No external webhook sync back from 3rd parties (SuperProfile handles its own user list and deliveries).
* No multi-step marketing survey or funnel builder (keep capture to name + email + newsletter consent).
* No changes to paid Stripe / Razorpay logic.

---

## Alternatives Weighed

1. **Option A: External Links Only (Redirect only, no local free products)**
   * *Reason rejected:* User explicitly confirmed wanting email-gated local lead magnets with existing site fulfillment for items without 3rd party links.
2. **Option B: Processing $0 invoices through Stripe Checkout**
   * *Reason rejected:* Stripe requires minimum amounts ($0.50 USD) for standard checkout sessions and creates unnecessary friction (asking for customer billing address for a free file).
3. **Option C: Separate "Lead Magnets" database table and admin tab**
   * *Reason rejected:* Fragmenting products across two tabs degrades admin UX and prevents free lead magnets from being organized into existing catalog sections and filters alongside related offerings.

---

## Key Decisions & Staging for Next Steps

* **Admin UI:** Add an explicit choice in `ProductsTab.jsx` for product link type:
  * "Standard Storefront Product"
  * "External 3rd-Party Link" (reveals `External URL` input)
* **Price Handling:** Allow `price_usd` to be `0` or blank marked as free.
* **Claim Execution:** Implement a clean Supabase RPC or endpoint `claim_free_offering` that validates the offering, ensures rate limits, records the purchase, and dispatches fulfillment.
