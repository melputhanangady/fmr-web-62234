import { addDoc, collection, doc, getDoc, getDocs, query, where, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { sendMessage } from './chatService';
import { rateLimiter } from '../utils/rateLimiter';
import { validateMessage } from '../utils/validation';
import { InputSanitizer } from '../utils/sanitizer';
import { isDemoMode } from '../utils/demoMode';

const PROMPT_RESPONSES_COLLECTION = 'promptResponses';

export type SubmitPromptResponseResult =
  | { success: true; isMatch: true }
  | { success: true; isMatch: false }
  | { success: false; error: string };

function formatPromptReplyMessage(question: string | undefined, answer: string): string {
  const q = (question || 'Prompt').trim();
  return q ? `${q} Re: ${answer}` : `Re: ${answer}`;
}

/**
 * Submit a response to a user's profile prompt.
 * If the pair is already matched, the response is sent as a chat message.
 * Otherwise, it is stored in promptResponses and the prompt owner is notified.
 * When posted to chat, the message is formatted as "{ Question } Re: { Answer }".
 */
export async function submitPromptResponse(
  responderId: string,
  promptOwnerId: string,
  promptId: string,
  responseText: string,
  promptQuestion?: string
): Promise<SubmitPromptResponseResult> {
  try {
    if (isDemoMode()) {
      return { success: true, isMatch: false };
    }

    const sanitized = InputSanitizer.sanitizeText(responseText.trim());
    if (!sanitized) {
      return { success: false, error: 'Response cannot be empty.' };
    }
    const validation = validateMessage(sanitized);
    if (!validation.isValid) {
      return { success: false, error: validation.errors[0] ?? 'Invalid message.' };
    }

    const rateLimit = rateLimiter.isAllowed(responderId, 'message');
    if (!rateLimit.allowed) {
      return { success: false, error: 'Rate limit exceeded. Please wait before sending another response.' };
    }

    const responderRef = doc(db, 'users', responderId);
    const ownerRef = doc(db, 'users', promptOwnerId);
    const [responderDoc, ownerDoc] = await Promise.all([getDoc(responderRef), getDoc(ownerRef)]);
    if (!responderDoc.exists() || !ownerDoc.exists()) {
      return { success: false, error: 'User not found.' };
    }

    const responderMatches: string[] = responderDoc.data().matches ?? [];
    const ownerMatches: string[] = ownerDoc.data().matches ?? [];
    const sharedMatchId = responderMatches.find((id) => ownerMatches.includes(id));

    if (sharedMatchId) {
      const chatMessage = formatPromptReplyMessage(promptQuestion, sanitized);
      await sendMessage(sharedMatchId, responderId, chatMessage);
      return { success: true, isMatch: true };
    }

    await addDoc(collection(db, PROMPT_RESPONSES_COLLECTION), {
      responderId,
      promptOwnerId,
      promptId,
      responseText: sanitized,
      promptQuestion: promptQuestion ?? null,
      createdAt: new Date(),
      migrated: false,
    });

    return { success: true, isMatch: false };
  } catch (err) {
    console.error('submitPromptResponse:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to send response.',
    };
  }
}

export interface PromptResponseNotificationItem {
  id: string;
  fromUserId: string;
  fromUserName: string;
  promptId: string;
  createdAt: Date;
}

/**
 * Fetch unread prompt response notifications for a user (the prompt owner).
 */
export async function getPromptResponseNotifications(
  promptOwnerId: string
): Promise<PromptResponseNotificationItem[]> {
  if (isDemoMode()) return [];

  const q = query(
    collection(db, PROMPT_RESPONSES_COLLECTION),
    where('promptOwnerId', '==', promptOwnerId),
    where('migrated', '==', false)
  );
  const snapshot = await getDocs(q);
  const items: PromptResponseNotificationItem[] = [];
  for (const d of snapshot.docs) {
    const data = d.data();
    const responderId = data.responderId as string;
    const responderSnap = await getDoc(doc(db, 'users', responderId));
    const fromUserName = responderSnap.exists() ? (responderSnap.data().name as string) ?? 'Someone' : 'Someone';
    items.push({
      id: d.id,
      fromUserId: responderId,
      fromUserName,
      promptId: data.promptId as string,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
    });
  }
  return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * When two users match, migrate any pending prompt responses between them into the match's chat.
 * Call this after createMatch.
 */
export async function migratePromptResponsesToMatch(
  matchId: string,
  userId1: string,
  userId2: string
): Promise<void> {
  if (isDemoMode()) return;

  const ref = collection(db, PROMPT_RESPONSES_COLLECTION);
  const q1 = query(
    ref,
    where('responderId', '==', userId1),
    where('promptOwnerId', '==', userId2),
    where('migrated', '==', false)
  );
  const q2 = query(
    ref,
    where('responderId', '==', userId2),
    where('promptOwnerId', '==', userId1),
    where('migrated', '==', false)
  );
  const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
  const docs = [...snap1.docs, ...snap2.docs];
  for (const d of docs) {
    const data = d.data();
    const responseText = data.responseText as string;
    const promptQuestion = data.promptQuestion as string | undefined;
    const chatMessage = formatPromptReplyMessage(promptQuestion, responseText);
    try {
      await sendMessage(matchId, data.responderId as string, chatMessage);
      await updateDoc(d.ref, { migrated: true });
    } catch (err) {
      console.error('Error migrating prompt response to chat:', err);
    }
  }
}
