import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

export interface WaitlistEntry {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: Date;
  source?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Build composite document ID for uniqueness: lastName_email (normalized).
 * Firestore document IDs: trim, lowercase, collapse spaces to single underscore in lastName.
 */
function buildCompositeId(lastName: string, email: string): string {
  const lastPart = lastName.trim().toLowerCase().replace(/\s+/g, '_');
  const emailPart = email.trim().toLowerCase();
  return `${lastPart}_${emailPart}`;
}

/**
 * Validate and trim inputs. Throws if invalid.
 */
function validateInputs(firstName: string, lastName: string, email: string): void {
  const f = firstName?.trim() ?? '';
  const l = lastName?.trim() ?? '';
  const e = email?.trim() ?? '';
  if (f.length < 2 || f.length > 100) {
    throw new Error('First name must be between 2 and 100 characters.');
  }
  if (l.length < 2 || l.length > 100) {
    throw new Error('Last name must be between 2 and 100 characters.');
  }
  if (e.length < 5 || e.length > 254) {
    throw new Error('Email must be between 5 and 254 characters.');
  }
  if (!EMAIL_REGEX.test(e)) {
    throw new Error('Please enter a valid email address.');
  }
}

/**
 * Submit a waitlist entry. Uniqueness is enforced by document ID (lastName + email).
 * Duplicate (same last name + email) will be rejected by Firestore rules (update denied).
 */
export async function submitWaitlistEntry(
  firstName: string,
  lastName: string,
  email: string,
  source?: string
): Promise<void> {
  validateInputs(firstName, lastName, email);
  const f = firstName.trim();
  const l = lastName.trim();
  const e = email.trim().toLowerCase();
  const compositeId = buildCompositeId(l, e);

  const payload: Record<string, unknown> = {
    firstName: f,
    lastName: l,
    email: e,
    createdAt: serverTimestamp(),
  };
  if (source != null && source.trim() !== '') {
    payload.source = source.trim();
  }

  try {
    await setDoc(doc(db, 'waitlist', compositeId), payload);
  } catch (err: unknown) {
    const code = err && typeof err === 'object' && 'code' in err ? (err as { code: string }).code : '';
    if (code === 'permission-denied') {
      throw new Error(
        "Could not join the waitlist. If you've already signed up with this last name and email, you're on the list; otherwise please try again or contact support."
      );
    }
    throw err;
  }
}
