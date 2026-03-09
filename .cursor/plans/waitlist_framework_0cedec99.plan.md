---
name: Waitlist framework
overview: Add a public waitlist signup (first name, last name, email), store entries in a dedicated Firestore collection with document ID = composite of last name + email to prevent duplicates, and an admin-only live reporting page.
todos: []
isProject: false
---

# Waitlist Framework Plan (with uniqueness)

## 1. Firestore: collection, document ID, and rules

- **Collection:** `waitlist`
- **Document ID:** Composite key for uniqueness: `normalize(lastName)_normalize(email)`  
Example: `smith_jane@example.com` (last name + email lowercased and trimmed; use a delimiter that won’t appear in email, e.g. `_`).
- **Document fields:** `firstName` (string), `lastName` (string), `email` (string), `createdAt` (timestamp), optional `source` (string).

**Uniqueness:** Use the composite as the document ID and allow **create only** (no update/delete from client). A second signup with the same last name + email will try to **update** that document and will be denied by rules, so duplicates are rejected.

**Rules in [firestore.rules](firestore.rules):**

- **Create:** Allow unauthenticated create only when:
  - Required: `firstName`, `lastName`, `email`, `createdAt`.
  - `firstName`, `lastName`: string, length 2–100.
  - `email`: string, length 5–254.
  - `createdAt`: timestamp.
- **Update / delete:** Deny for everyone (so duplicate submit = update = permission denied).
- **Read / list:** Only admins:  
`allow read, list: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';`

Add a `match /waitlist/{entryId}` block with a helper like `isValidWaitlistEntry()` for create validation.

---

## 2. Waitlist service

- **New file:** `src/services/waitlistService.ts`
- **Exports:**
  - `submitWaitlistEntry(firstName: string, lastName: string, email: string, source?: string)`  
    - Compute `compositeId =` ${lastName.trim().toLowerCase()}_${email.trim().toLowerCase()}`` (ensure no invalid characters; if needed, sanitize for Firestore document ID).
    - Use `setDoc(doc(db, 'waitlist', compositeId), { firstName, lastName, email, createdAt: serverTimestamp(), ...(source && { source }) })` (no merge).
    - First submit: create succeeds. Duplicate (same last name + email): second write is an update → rules deny → catch permission-denied and return a friendly “Already on the waitlist” (or throw a typed error for the UI).
- **Client-side validation:** Trim and validate firstName, lastName length and email format before calling Firestore.

---

## 3. Public waitlist signup page

- **New page:** e.g. `src/pages/Waitlist.tsx`
- **Form fields:** First name, Last name, Email, Submit.
- **On submit:** Call `submitWaitlistEntry(firstName, lastName, email, source?)`. On success show “You’re on the list.” On permission-denied (duplicate), show “You’re already on the waitlist.”
- **Route:** Public route in [src/App.tsx](src/App.tsx), e.g. `path="/waitlist" element={<Waitlist />}`.
- **Discovery:** Add “Join the waitlist” link in [src/pages/Auth/Login.tsx](src/pages/Auth/Login.tsx) footer (and optionally HeroSection, About, Contact).

---

## 4. Admin live reporting page

- **New page:** `src/pages/Admin/WaitlistReport.tsx`
- Use **real-time listener** (`onSnapshot`) on `waitlist` ordered by `createdAt` desc.
- Table columns: First name, Last name, Email, Date (and optional source). Show total count.
- **Route:** `path="/admin/waitlist"` with `ProtectedRoute` → `AdminRoute` → `WaitlistReport`.
- **Navigation:** In [src/components/Layout/Header.tsx](src/components/Layout/Header.tsx), add a “Waitlist” admin dropdown item linking to `/admin/waitlist`.

---

## 5. Uniqueness summary


| Scenario                        | Result                                               |
| ------------------------------- | ---------------------------------------------------- |
| First signup (lastName + email) | Create allowed → success                             |
| Same last name + email again    | Update → denied → show “Already on the waitlist”     |
| Same email, different last name | Different document ID → create allowed (two entries) |
| Same last name, different email | Different document ID → create allowed (two entries) |


**Files to add:** `src/services/waitlistService.ts`, `src/pages/Waitlist.tsx`, `src/pages/Admin/WaitlistReport.tsx`.  
**Files to change:** `firestore.rules`, `src/App.tsx`, `src/pages/Auth/Login.tsx`, `src/components/Layout/Header.tsx` (and optionally HeroSection, About, Contact).