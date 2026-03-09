---
name: Payment plan for subscribers
overview: Add a subscription layer so free users get limited features and paid subscribers get full access, with a clear data model, feature gating, and integration options for three recommended payment providers (Stripe, Paddle, Lemon Squeezy).
todos: []
isProject: false
---

# Payment Plan for Paid Subscribers

## Current state

- **Stack:** React (Vite), Firebase (Auth, Firestore, Storage). No existing payment or subscription logic.
- **Auth:** [AuthContext.tsx](src/contexts/AuthContext.tsx) exposes `currentUser`; [ProtectedRoute.tsx](src/components/Layout/ProtectedRoute.tsx) gates routes and checks for a Firestore user profile.
- **User data:** [types/index.ts](src/types/index.ts) defines `User` with `role` but no subscription fields. User docs live in Firestore `users/{uid}`.
- **Features to gate:** Discover, Likes, Liked By, Passed, Matches, Chat, Preferences, Profile (edit), viewing others’ full profiles.

---

## 1. Free vs paid feature split


| Feature                               | Free                                          | Paid      |
| ------------------------------------- | --------------------------------------------- | --------- |
| Discover (browse cards)               | Limited (e.g. 5–10 swipes/day or 3 likes/day) | Unlimited |
| Like / Pass                           | Limited likes per day                         | Unlimited |
| See who liked you (Liked By)          | No or blurred                                 | Yes       |
| Passed list                           | No or limited                                 | Yes       |
| Matches list                          | No or limited                                 | Yes       |
| Chat with matches                     | No                                            | Yes       |
| Preferences (age, location, etc.)     | Basic only                                    | Full      |
| Edit profile (bio, photos, interests) | Basic                                         | Full      |
| View others’ full profile             | Limited (e.g. first photo + name)             | Full      |


You can tune the exact limits (e.g. daily like cap, number of “super likes”) in one config file.

---

## 2. Data model

**Option A (recommended): subscription on user doc**

- In Firestore `users/{uid}` add (or extend) a sub-object, e.g.:

```ts
// Extend User in types/index.ts
subscription?: {
  status: 'active' | 'canceled' | 'past_due' | 'trialing' | null;  // null = free
  planId: string;           // e.g. 'monthly', 'annual'
  currentPeriodEnd: number; // Unix ms
  provider: 'stripe' | 'paddle' | 'lemonsqueezy';
  providerCustomerId?: string;
  providerSubscriptionId?: string;
}
```

- **Pros:** One read with profile; easy to secure and query. **Cons:** Webhook handlers must update this doc (see below).

**Option B: separate collection**

- `subscriptions/{subscriptionId}` with `userId`, same fields as above, and use the “current” subscription per user in app logic.
- **Pros:** Clean separation; multiple subscriptions per user possible. **Cons:** Extra read or denormalization to user doc for simple “is paid?” checks.

**Recommendation:** Start with Option A; add a small **subscription service** that reads/writes `users/{uid}.subscription` and is the only place that interprets `status` and `currentPeriodEnd` (e.g. “is currently paid”).

---

## 3. App-side subscription state and gating

- **Subscription context / hook**
  - Add a `SubscriptionProvider` that, for the logged-in user, loads `users/{uid}` (or a dedicated subscription doc) and exposes:
    - `plan: 'free' | 'paid'` (or `'monthly' | 'annual'`)
    - `isPaid: boolean`
    - `limits: { dailyLikesRemaining, canChat, canSeeLikedBy, ... }` (derived from plan + config).
  - Use the same profile read in [ProtectedRoute](src/components/Layout/ProtectedRoute.tsx) (or a shared “user profile + subscription” loader) to avoid double reads where possible.
- **Feature gating**
  - **Route-level:** Wrap paid-only routes (e.g. Matches, Chat, Liked By) in a `PaidRoute` that checks `isPaid`; if false, redirect to a “Upgrade” or “Plans” page with a clear CTA.
  - **Component-level:** For Discover, use `useSubscription()` (or limits from context) to enforce daily like cap and show an “Upgrade for unlimited likes” when at limit; for Likes/Liked By/Passed, hide or blur content and show upgrade CTA for free users.
  - **Central limits config:** One module (e.g. `constants/subscriptionLimits.ts`) defining free-tier limits so product and engineering can change them without touching many files.

---

## 4. Payment provider integration (high level)

All three options below support recurring subscriptions and webhooks. The flow is the same conceptually:

```mermaid
sequenceDiagram
  participant App
  participant YourBackend
  participant Provider
  participant Firestore

  App->>YourBackend: Create checkout session (user id, plan)
  YourBackend->>Provider: Create subscription / checkout
  Provider->>App: Redirect to checkout
  User completes payment on Provider
  Provider->>YourBackend: Webhook (subscription created/updated)
  YourBackend->>Firestore: Update users/{uid}.subscription
  App->>Firestore: Read subscription (SubscriptionProvider)
  App->>App: Show paid features
```



You need a **backend** (Cloud Functions, or a small Node/Express service) to:

- Create checkout sessions / subscription links (so the API key stays server-side).
- Receive webhooks from the provider and update Firestore `users/{uid}.subscription`.

The React app never holds the provider secret key; it only opens checkout URLs or embedded components and then reads subscription state from Firestore.

---

## 5. Three recommended payment tools

### 1. **Stripe**

- **Pros:** Widely used, excellent docs, [Stripe Checkout](https://stripe.com/docs/payments/checkout) and [Stripe Billing](https://stripe.com/docs/billing) for subscriptions, strong React/JS SDKs, many Firebase/Node examples and [Firebase Stripe extension](https://extensions.dev/extensions/stripe/firestore-stripe-payments).
- **Cons:** You handle tax (or use Stripe Tax), and you are the merchant of record (more compliance work for global).
- **Fit:** Best if you want maximum flexibility, existing Stripe experience, or plan to add more payment types later. Easiest to find examples for Firebase + React.

### 2. **Paddle**

- **Pros:** [Merchant of record](https://www.paddle.com/merchant-of-record) (Paddle handles VAT/sales tax and invoicing globally), single integration for many countries, [Paddle Billing](https://developer.paddle.com/concepts/paddle-billing/overview) for subscriptions, good for SaaS/subscription-first products.
- **Cons:** Slightly less “default” in the React/Firebase ecosystem than Stripe; pricing includes MoR margin.
- **Fit:** Best if you want to ship internationally with minimal tax/compliance work and are subscription-focused.

### 3. **Lemon Squeezy**

- **Pros:** [Merchant of record](https://docs.lemonsqueezy.com/help/getting-started/merchant-of-record), simple API and [dashboard](https://app.lemonsqueezy.com), [subscriptions and webhooks](https://docs.lemonsqueezy.com/api/webhooks) are straightforward, good DX and fair pricing.
- **Cons:** Newer and smaller than Stripe/Paddle; fewer third-party integrations.
- **Fit:** Best if you want a simple, MoR-based setup and a single subscription plan without needing Stripe’s breadth.

**Summary:** Use **Stripe** for maximum control and ecosystem; **Paddle** or **Lemon Squeezy** for “we don’t want to deal with tax/compliance” and a simpler subscription product.

---

## 6. Implementation checklist (no code yet)

1. **Types and config**
  - Extend [types/index.ts](src/types/index.ts) with `subscription` on `User` (or a dedicated type).
  - Add `constants/subscriptionLimits.ts` (and optionally `plans.ts`) for free-tier limits and plan IDs.
2. **Subscription service and context**
  - Add `services/subscriptionService.ts`: read subscription from Firestore; optional helper to derive `isPaid` and limits.
  - Add `contexts/SubscriptionContext.tsx` (and `useSubscription` hook) that consumes this and optionally caches.
3. **Gating**
  - Add `PaidRoute` (or extend `ProtectedRoute`) that redirects to `/upgrade` when `!isPaid` for paid-only routes.
  - In Discover/Likes/Liked By/Passed/Matches/Chat, use `useSubscription()` to enforce limits and show upgrade CTAs.
4. **Upgrade / billing UI**
  - Add `/upgrade` (or `/settings/billing`) page: show plan comparison, “Upgrade” buttons that call your backend to create a checkout session/link, then redirect to the provider.
  - Optional: “Manage subscription” link that goes to provider’s customer portal (Stripe/Paddle/Lemon Squeezy all support this).
5. **Backend (Cloud Functions or small API)**
  - Endpoint “create checkout” (or “create subscription”): given `userId` and `planId`, create session with your chosen provider and return redirect URL (or open in new tab).
  - Webhook endpoint: verify signature, parse event (subscription created/updated/canceled), update `users/{uid}.subscription` in Firestore. Use the same subscription shape so the app stays provider-agnostic.
6. **Provider-specific**
  - Pick one provider (Stripe, Paddle, or Lemon Squeezy), implement backend + webhook for that one, then wire the “Upgrade” and “Manage” buttons to it. You can abstract the “update Firestore subscription” logic so adding a second provider later is mostly a new webhook handler and checkout creation.
7. **Testing**
  - Use provider test modes and test webhooks to simulate subscribe/cancel; confirm Firestore and UI both show free vs paid correctly and that gating (route + limits) works.

---

## 7. Suggested order of work

1. Data model + limits config + subscription service (read-only from Firestore).
2. Subscription context + `PaidRoute` + one paid-only route (e.g. Matches) and one limited feature (e.g. daily likes on Discover) to validate the flow.
3. Upgrade page (UI only, button “Upgrade” can be disabled or open a placeholder).
4. Backend: one provider (e.g. Stripe) — create checkout + webhook → update Firestore.
5. Connect upgrade page to backend; add “Manage subscription” link.
6. Roll out gating to all paid/limited features and add upgrade CTAs where needed.

This keeps the app ready for any of the three providers; the main difference is the backend webhook and checkout creation, not the React or Firestore design.

---

## 8. Mock tests for paid subscribers

### 8.1 Mock subscription state in the app

- **Subscription context override (dev/test):**
  - In `SubscriptionContext` (or wherever subscription is provided), support an override when a flag is set (e.g. `VITE_MOCK_SUBSCRIPTION=paid` or `localStorage.getItem('mock-subscription') === 'paid'`).
  - When override is active, treat the user as paid without calling Firestore (or use a stub that returns a paid subscription object). Use this only in development or on a dedicated test/staging build; never in production.
- **Demo mode alignment:**
  - You already have `isDemoMode()` (e.g. in [ProtectedRoute](src/components/Layout/ProtectedRoute.tsx) and [DiscoverQueue](src/pages/Discover/DiscoverQueue.tsx)). Extend demo mode so that:
    - Demo users can toggle “Free” vs “Paid” in UI (e.g. a dev-only control in header or on `/profile` when `isDemoMode()`), **or**
    - A second demo user is “paid” (e.g. `localStorage` or a test Firestore user with `subscription.status === 'active'`).
  - This lets you click through all flows (Discover limits, Likes, Matches, Chat, upgrade CTAs) without real payments.

### 8.2 Unit tests (subscription logic)

- **Limits and “is paid” logic:**
  - Put the logic that computes `isPaid`, `dailyLikesRemaining`, `canChat`, etc. in pure functions (e.g. in `subscriptionService` or a `subscriptionUtils` module).
  - Write unit tests (Jest/Vitest) that pass in mock user docs (with/without `subscription`, different `status` and `currentPeriodEnd`) and assert the returned plan and limits.
- **Edge cases to cover:**
  - No `subscription` field → free.
  - `status: 'active'` and `currentPeriodEnd` in the future → paid.
  - `status: 'canceled'` or `currentPeriodEnd` in the past → free.
  - Invalid or malformed `subscription` → treat as free (safe default).

### 8.3 Integration-style tests with mock Firestore

- Use **Firebase Emulator** or a **mock Firestore** (e.g. `@firebase/rules-unit-testing` or a small in-memory stub) so that:
  - A test “logs in” as a user whose document has `subscription: { status: 'active', ... }`.
  - The app (or a minimal harness that uses `SubscriptionProvider` + `ProtectedRoute` / `PaidRoute`) is rendered; assert that paid routes render and free-tier limits are not applied.
  - Repeat with a user with no subscription and assert redirect to upgrade or limits applied.
- This validates that the full path from Firestore → subscription context → gating behaves correctly without hitting a real payment provider.

### 8.4 Mock payment provider (checkout flow)

- **Backend:** In your Cloud Functions or API, support a “test mode” or “mock checkout” that:
  - Does not call Stripe/Paddle/Lemon Squeezy.
  - On a special test token or header (e.g. `x-mock-checkout: true` and a test user id), immediately writes a paid subscription into Firestore for that user (e.g. `subscription: { status: 'active', planId: 'monthly', currentPeriodEnd: ... }`) and returns a fake “success” URL that redirects back to your app.
- **E2E or manual:** Run through “Upgrade” → “Checkout” → redirect back; confirm the app shows paid state and all paid features. Disable or guard this mock in production (e.g. only when `NODE_ENV=test` or a dedicated env var is set).

---

## 9. Recommended approach: test thoroughly before moving to main app

### 9.1 Feature-flag or dedicated environment

- **Option A – Feature flag:** Add a feature flag (e.g. in Firestore config or env: `VITE_SUBSCRIPTION_ENABLED=false`). When false:
  - All users are treated as “free” for gating (or everyone as “paid” if you prefer to test paid UI first).
  - Upgrade page can be hidden or show “Coming soon.”
  - No real payment endpoints are called. When you are confident, flip the flag (or deploy with it true) and enable payment only for a subset of users if needed.
- **Option B – Staging / preview app:** Run the same app against a **staging Firebase project** (separate Firestore, Auth, and optionally a Stripe/Paddle test environment). All testing (mock paid users, real test-mode payments) happens on staging; production stays unchanged until you cut over.

### 9.2 Rollout checklist (test before main app)

1. **Logic and mocks (no payment):**
  - Subscription type and limits config in code; unit tests for “is paid” and limits.
  - Subscription context + `PaidRoute` + at least one limited feature (e.g. daily likes) working with **mock** paid/free (localStorage or test user in Firestore).
  - Demo mode (if used) supports “free” vs “paid” toggle and both paths work.
2. **UI and flows:**
  - Upgrade page shows correct plans and CTAs; “Upgrade” and “Manage subscription” (when implemented) go to the right URLs or backend.
  - Free users see upgrade CTAs where designed (e.g. when hitting like limit, when opening Matches/Liked By).
  - Paid users see no upgrade prompts and can access all gated routes and features.
3. **Backend and provider test mode:**
  - Create checkout (or subscription link) in **provider test mode**; complete a test subscription; webhook updates Firestore correctly.
  - Verify subscription in Firestore (status, period end, plan id); app shows paid state after webhook.
  - Cancel or expire subscription in provider test dashboard; webhook (or next sync) sets user back to free; app reflects it (and optionally show “Renew” CTA).
4. **Security and production readiness:**
  - Paid-only routes and limits cannot be bypassed (e.g. by manipulating client state); server-side or Firestore rules do not expose paid-only data to free users if you add server-side checks later.
  - Webhook endpoint verifies provider signature and is idempotent where needed.
  - No test/mock checkout or mock subscription code is active in production (guarded by env or feature flag).

### 9.3 Suggested order

- Implement subscription model + context + gating with **mock** paid/free only → test in dev and (if possible) staging.
- Add upgrade page and backend in **test mode** → run one full flow (checkout → webhook → Firestore → app shows paid).
- Add “Manage subscription” and cancel flow → test downgrade to free.
- Enable via feature flag or deploy to staging only; run through the checklist above.
- When satisfied, enable for production (e.g. feature flag on, or deploy to main app) and monitor webhooks and support channels for the first few days.

This keeps the main app unchanged until mock and test-mode flows are validated, and gives a clear path to cut over when ready.