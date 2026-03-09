---
name: Email verification onboarding
overview: Enable Firebase native email verification so that new users must verify their email before they can create a profile. Use Firebase Auth's built-in sendEmailVerification and gate onboarding and Firestore profile creation on emailVerified, with optional server-side enforcement via Firestore rules.
todos: []
isProject: false
---

# Email verification for onboarding (Firebase, Blaze)

## Current flow (no verification)

- **[Signup.tsx](src/pages/Auth/Signup.tsx)** calls `signup(email, password)` → **[AuthContext](src/contexts/AuthContext.tsx)** uses `createUserWithEmailAndPassword` only (no verification).
- User is redirected to `/`; **[ProtectedRoute](src/components/Layout/ProtectedRoute.tsx)** sees no profile → redirects to `/onboarding`.
- **[ProfileSetupRevamp](src/pages/Onboarding/ProfileSetupRevamp.tsx)** `handleSubmit` writes profile to Firestore `users/{uid}` with no email check.

Result: any signed-in user can create a profile document.

## Goal

- Do **not** create a profile unless the user’s email is verified.
- Use Firebase under the **Blaze plan** and keep cost minimal.
- **Seamless UX**: When the user clicks the link in the email, the site opens and they go straight to the rest of onboarding (no extra “I’ve verified” click, no re-login on the same device).

---

## How other sites typically do it

- **Common pattern**: Sign up → “Check your email” → user clicks link in email → link opens (same or new tab) → user is taken to a “Verified” or “Continue” step, then into the app.
- **Two variants**:
  - **Same device / same browser**: Link opens your app; you complete verification (e.g. apply the code) and redirect to the next step (e.g. onboarding). No second click and no re-login if the session is still valid.
  - **Different device / incognito**: Link opens your app with no existing session; you show “Email verified! Sign in to continue” and send them to login, then to onboarding after sign-in.
- What you want (link opens → user lands on your site and continues onboarding) matches the first variant and is standard; it just requires your verification link to point at **your** app and your app to finish the action and redirect to onboarding.

---

## Option A: Seamless flow (recommended) – custom email action handler

Use Firebase’s **custom email action handler** so the verification link opens **your app**. Your page applies the code, refreshes the auth token, then redirects to onboarding. One click in the email → open app → continue onboarding.

**Flow**

1. **Sign up** → create auth user → send verification email with **actionCodeSettings** whose `url` is your app (e.g. `https://yourapp.com/verify-email-handler`). Redirect user to a “Check your email” page (`/verify-email`).
2. **User clicks link in email** → link goes to your handler URL with Firebase params, e.g.
  `https://yourapp.com/verify-email-handler?mode=verifyEmail&oobCode=...&apiKey=...`
3. **Handler page** (new route, e.g. `/verify-email-handler`):
  - Read `mode` and `oobCode` from the URL.
  - Call `applyActionCode(auth, oobCode)` to complete verification.
  - If the same browser/device: Firebase Auth is already persisted; call `currentUser.reload()` so the token has `emailVerified: true`.
  - Redirect: **if** there is a signed-in user → redirect to `/onboarding` (seamless). **Else** (different device) → redirect to `/login?verified=1&redirect=/onboarding` (“Email verified! Sign in to continue”).
4. **ProtectedRoute** → if `currentUser && !currentUser.emailVerified`, redirect to `/verify-email` (except for `/verify-email`, `/verify-email-handler`, `/login`, `/signup`).
5. **Onboarding** and **Firestore** → same as before: guard profile create on `emailVerified` and Firestore rule `request.auth.token.email_verified == true`.

**Why this is seamless**

- Link opens your site → handler runs in your app → `applyActionCode` + `reload()` → redirect to `/onboarding`. User sees onboarding steps immediately with no “I’ve verified” button and no re-login on the same device.
- Same pattern many sites use: link brings the user back to your app and your app finishes the action and continues the flow.

**Firebase setup**

- In Firebase Console → Authentication → **Templates** (or **Settings**): set the “Action URL” for email verification to your handler, e.g. `https://yourapp.com/verify-email-handler`, and add your domain to **Authorized domains**.
- When calling `sendEmailVerification(user, actionCodeSettings)`, pass `actionCodeSettings.url` = that same handler URL so the link in the email points to your app.

**Cost**: Same as before; no extra charge for verification emails on Blaze.

---

## Option A (alt): Firebase default handler + “Continue” in email

Use Firebase’s default verification page (no custom handler). Link opens Firebase’s page; user clicks “Continue” and is sent to a URL you set (e.g. `https://yourapp.com/verify-success`). Your page then redirects to `/login?redirect=/onboarding` (and optionally pre-fill email via `continueUrl`). User signs in once and lands on onboarding. One extra step (sign-in) compared to the seamless handler above; no custom handler to maintain.

---

## Option A (legacy): “I’ve verified” button only (no custom handler)

If you skip the custom handler, the link in the email goes to Firebase’s default page. After the user clicks “Continue” they land on a URL you set, but the **existing app tab** still has the old token. So you keep a **“Verify email”** page with an **“I’ve verified”** button that calls `user.reload()` then navigates to `/onboarding`. Flow: sign up → “Check your inbox” → user clicks link (Firebase page) → user returns to your app tab and clicks “I’ve verified” → onboarding. No extra login, but one extra click. **ProtectedRoute**, **ProfileSetupRevamp** guard, and **Firestore rules** are the same as in the seamless flow.

---

## Option B: Native + Cloud Function (optional hardening / custom emails)

Same as Option A, plus one or both of:

- **Custom verification email**: Use a **Firebase Auth trigger** (e.g. `beforeCreate` or a custom email handler via **Firebase Extensions** or a **callable** that sends your own template). Adds Cloud Functions cost (invocations + optional SendGrid/Mailgun if you send yourself).
- **Profile creation in Function**: Only create the `users/{uid}` document from a **callable** or **onCreate** trigger that checks the user’s `emailVerified` (or a custom claim set after verification). More secure but adds complexity and Function invocations.

**Cost (Blaze)**

- Same as Option A for Auth.
- Cloud Functions: free tier (2M invocations/month); beyond that, pay per invocation and compute time. Custom email sending (if not using Firebase’s built-in) incurs third-party or SendGrid costs.

---

## Option C: Defer verification until after profile (not recommended)

Allow onboarding and profile creation first; send verification and later restrict features until verified. Does not meet your requirement (“don’t create a profile unless the email is verified”), so not recommended.

---

## Recommended: Seamless flow – implementation outline


| Area                   | Change                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **AuthContext**        | After `createUserWithEmailAndPassword`, call `sendEmailVerification(user, actionCodeSettings)` with `actionCodeSettings.url` = your handler URL (e.g. `window.location.origin + '/verify-email-handler'`). Expose `resendVerificationEmail()` for the “Check your email” page.                                                                                  |
| **Handler route**      | Add **public** route `/verify-email-handler`. Page reads `mode` and `oobCode` from query params; calls `applyActionCode(auth, oobCode)`; then if `auth.currentUser` exists, `currentUser.reload()`, then `window.location.href = '/onboarding'`; else `window.location.href = '/login?verified=1&redirect=/onboarding'`. Show “Verifying…” then “Redirecting…”. |
| **Waiting page**       | Add `/verify-email`: “Check your email”, Resend button, optional “I’ve verified” button that calls `user.reload()` and navigates to `/onboarding`.                                                                                                                                                                                                              |
| **ProtectedRoute**     | If `currentUser && !currentUser.emailVerified`, redirect to `/verify-email` except for `/verify-email`, `/verify-email-handler`, `/login`, `/signup`, and public routes.                                                                                                                                                                                        |
| **Signup.tsx**         | After `signup()`, navigate to `/verify-email`. Toast: “Account created. Check your email and click the link to continue.”                                                                                                                                                                                                                                       |
| **ProfileSetupRevamp** | In `handleSubmit`, guard: if `!currentUser.emailVerified`, toast error and return.                                                                                                                                                                                                                                                                              |
| **Firestore rules**    | `allow create` on `users/{userId}` only if `isOwner(userId) && request.auth.token.email_verified == true`.                                                                                                                                                                                                                                                      |
| **Firebase Console**   | Add your domain to Authorized domains. Set email verification action URL to your handler (e.g. `https://yourapp.com/verify-email-handler`).                                                                                                                                                                                                                     |


**Same device vs different device**: Same browser → after `applyActionCode` + `reload()` the handler redirects to `/onboarding` (seamless). Different device/incognito → no `currentUser` in that tab, so handler redirects to `/login?verified=1&redirect=/onboarding`.

---

## Cost summary (Blaze)

- **Email verification (Options A and B)**: **No additional cost**; covered by Firebase Auth.
- **Verification email quotas**: 100,000/day (address verification emails); sufficient for typical apps.
- **Cloud Functions (Option B only)**: Free tier applies; extra cost only if you exceed it or add custom email sending.

---

## Mermaid: Seamless flow (click link → app → onboarding)

```mermaid
sequenceDiagram
  participant User
  participant App
  participant AuthContext
  participant FirebaseAuth
  participant Handler
  participant Onboarding
  participant Firestore

  User->>App: Sign up (email, password)
  App->>AuthContext: signup(email, password)
  AuthContext->>FirebaseAuth: createUserWithEmailAndPassword
  AuthContext->>FirebaseAuth: sendEmailVerification(user, url=handler)
  FirebaseAuth-->>User: Verification email
  App->>App: navigate /verify-email

  User->>User: Clicks link in email
  User->>Handler: Opens yourapp.com/verify-email-handler?oobCode=...
  Handler->>FirebaseAuth: applyActionCode(auth, oobCode)
  FirebaseAuth-->>Handler: ok
  Handler->>FirebaseAuth: currentUser.reload()
  FirebaseAuth-->>Handler: token email_verified true
  Handler->>App: redirect /onboarding
  App->>Onboarding: render ProfileSetupRevamp
  User->>Onboarding: Complete steps, Submit
  Onboarding->>Firestore: setDoc(users/uid, profileData)
  Firestore->>Firestore: rule: isOwner and email_verified
  Firestore-->>Onboarding: allow
```



---

## Files to add or touch

- **[src/contexts/AuthContext.tsx](src/contexts/AuthContext.tsx)** – send verification with `actionCodeSettings.url` pointing at `/verify-email-handler`; expose `resendVerificationEmail()`.
- **New: `src/pages/Auth/VerifyEmailHandler.tsx**` – public route; read `oobCode`, call `applyActionCode`, then `reload()` and redirect to `/onboarding` or `/login?verified=1&redirect=/onboarding`.
- **New: `src/pages/Auth/VerifyEmail.tsx**` – “Check your email” waiting page with Resend and optional “I’ve verified” button.
- **[src/App.tsx](src/App.tsx)** – add public route `/verify-email-handler` and protected `/verify-email` (no `requireProfile`; allow when logged in but unverified).
- **[src/components/Layout/ProtectedRoute.tsx](src/components/Layout/ProtectedRoute.tsx)** – redirect unverified users to `/verify-email`; allow `/verify-email-handler` without redirect.
- **[src/pages/Auth/Signup.tsx](src/pages/Auth/Signup.tsx)** – after signup, navigate to `/verify-email`.
- **[src/pages/Onboarding/ProfileSetupRevamp.tsx](src/pages/Onboarding/ProfileSetupRevamp.tsx)** – guard `handleSubmit` with `currentUser.emailVerified`.
- **[firestore.rules](firestore.rules)** – `allow create` on `users` only when `request.auth.token.email_verified == true`.
- **Firebase Console** – add app domain to Authorized domains; set email verification action URL to your handler URL.

No backend or Cloud Functions required; cost stays within standard Blaze Auth usage.