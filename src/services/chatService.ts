import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  doc, 
  getDoc,
  getDocs,
  where,
  limit,
  startAfter,
  DocumentSnapshot,
  updateDoc,
  setDoc,
  arrayRemove
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Message, ChatUser, TypingIndicator } from '../types';
import { validateMessage } from '../utils/validation';
import { InputSanitizer } from '../utils/sanitizer';
import { rateLimiter } from '../utils/rateLimiter';

export const sendMessage = async (matchId: string, senderId: string, text: string): Promise<string> => {
  try {
    // Rate limiting check
    const rateLimitResult = rateLimiter.isAllowed(senderId, 'message');
    if (!rateLimitResult.allowed) {
      throw new Error('Rate limit exceeded. Please wait before sending another message.');
    }

    // Sanitize and validate message
    const sanitizedText = InputSanitizer.sanitizeText(text);
    const validationResult = validateMessage(sanitizedText);
    
    if (!validationResult.isValid) {
      throw new Error(`Invalid message: ${validationResult.errors.join(', ')}`);
    }

    const docRef = await addDoc(collection(db, 'messages', matchId, 'messages'), {
      senderId,
      text: sanitizedText,
      timestamp: new Date(),
      read: false,
      status: 'sent'
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
};

export const subscribeToMessages = (
  matchId: string, 
  callback: (messages: Message[]) => void
): (() => void) => {
  const messagesRef = collection(db, 'messages', matchId, 'messages');
  const q = query(messagesRef, orderBy('timestamp', 'asc'));

  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp.toDate(),
      editedAt: doc.data().editedAt?.toDate(),
      deletedAt: doc.data().deletedAt?.toDate()
    })) as Message[];
    
    callback(messages);
  });
};

export const getMatchesWithUsers = async (userId: string): Promise<ChatUser[]> => {
  try {
    // Get user's matches
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      return [];
    }

    const userData = userDoc.data();
    const matchIds = userData.matches || [];

    if (matchIds.length === 0) {
      return [];
    }

    // Get match documents to find other users
    const matches: ChatUser[] = [];
    
    for (const matchId of matchIds) {
      const matchRef = doc(db, 'matches', matchId);
      const matchDoc = await getDoc(matchRef);
      
      if (matchDoc.exists()) {
        const matchData = matchDoc.data();
        const otherUserId = matchData.users.find((id: string) => id !== userId);
        
        if (otherUserId) {
          // Get other user's profile
          const otherUserRef = doc(db, 'users', otherUserId);
          const otherUserDoc = await getDoc(otherUserRef);
          
          if (otherUserDoc.exists()) {
            const otherUserData = otherUserDoc.data();
            
            // Get last message
            const messagesRef = collection(db, 'messages', matchId, 'messages');
            const lastMessageQuery = query(
              messagesRef, 
              orderBy('timestamp', 'desc'), 
              limit(1)
            );
            const lastMessageSnapshot = await getDocs(lastMessageQuery);
            
            let lastMessage = '';
            let lastMessageTime: Date | undefined;
            let unreadCount = 0;

            if (!lastMessageSnapshot.empty) {
              const lastMessageDoc = lastMessageSnapshot.docs[0];
              const lastMessageData = lastMessageDoc.data();
              lastMessage = lastMessageData.text;
              lastMessageTime = lastMessageData.timestamp.toDate();
              
              // Count unread messages (messages not sent by current user)
              // Get all messages and filter in application to avoid composite index requirement
              const allMessagesQuery = query(messagesRef);
              const allMessagesSnapshot = await getDocs(allMessagesQuery);
              unreadCount = allMessagesSnapshot.docs.filter(doc => {
                const data = doc.data();
                return data.senderId !== userId && data.read === false;
              }).length;
            }

            matches.push({
              id: otherUserId,
              name: otherUserData.name,
              photos: otherUserData.photos || [],
              lastMessage,
              lastMessageTime,
              unreadCount
            });
          }
        }
      }
    }

    // Remove duplicates based on user ID
    const uniqueMatches = matches.filter((match, index, self) => 
      index === self.findIndex(m => m.id === match.id)
    );

    // Sort by last message time
    return uniqueMatches.sort((a, b) => {
      if (!a.lastMessageTime && !b.lastMessageTime) return 0;
      if (!a.lastMessageTime) return 1;
      if (!b.lastMessageTime) return -1;
      return b.lastMessageTime.getTime() - a.lastMessageTime.getTime();
    });
  } catch (error) {
    console.error('Error getting matches with users:', error);
    return [];
  }
};

export const markMessagesAsRead = async (matchId: string, userId: string): Promise<void> => {
  try {
    const messagesRef = collection(db, 'messages', matchId, 'messages');
    // Get all messages and filter in application to avoid composite index requirement
    const allMessagesQuery = query(messagesRef);
    const snapshot = await getDocs(allMessagesQuery);
    
    const unreadMessages = snapshot.docs.filter(doc => {
      const data = doc.data();
      return data.senderId !== userId && data.read === false;
    });
    
    const batch = [];
    unreadMessages.forEach(doc => {
      batch.push(updateDoc(doc.ref, { 
        read: true,
        status: 'read'
      }));
    });
    
    await Promise.all(batch);
  } catch (error) {
    console.error('Error marking messages as read:', error);
    throw error;
  }
};

// Typing Indicator Functions
export const setTypingIndicator = async (matchId: string, userId: string, userName: string): Promise<void> => {
  try {
    const typingRef = doc(db, 'typing', matchId, 'indicators', userId);
    await setDoc(typingRef, {
      userId,
      userName,
      matchId,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Error setting typing indicator:', error);
    throw error;
  }
};

export const subscribeToTypingIndicators = (
  matchId: string,
  currentUserId: string,
  callback: (isTyping: boolean, userName: string) => void
): (() => void) => {
  const typingRef = collection(db, 'typing', matchId, 'indicators');
  const q = query(typingRef, where('userId', '!=', currentUserId));

  return onSnapshot(q, (snapshot) => {
    const now = new Date();
    const fiveSecondsAgo = new Date(now.getTime() - 5000);
    
    const activeTyping = snapshot.docs.find(doc => {
      const data = doc.data();
      const timestamp = data.timestamp.toDate();
      return timestamp > fiveSecondsAgo;
    });

    if (activeTyping) {
      const data = activeTyping.data();
      callback(true, data.userName);
    } else {
      callback(false, '');
    }
  });
};

export const clearTypingIndicator = async (matchId: string, userId: string): Promise<void> => {
  try {
    const typingRef = doc(db, 'typing', matchId, 'indicators', userId);
    await setDoc(typingRef, {
      userId,
      userName: '',
      matchId,
      timestamp: new Date(0) // Set to epoch to mark as inactive
    });
  } catch (error) {
    console.error('Error clearing typing indicator:', error);
    // Don't throw error for cleanup operations
  }
};

// Message Edit/Delete Functions
export const canEditOrDelete = (message: Message, userId: string): boolean => {
  const now = new Date();
  const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);
  
  return (
    message.senderId === userId &&
    message.timestamp > fifteenMinutesAgo &&
    !message.isDeleted
  );
};

export const editMessage = async (
  matchId: string, 
  messageId: string, 
  userId: string, 
  newText: string
): Promise<void> => {
  try {
    // Rate limiting check
    const rateLimitResult = rateLimiter.isAllowed(userId, 'edit_message');
    if (!rateLimitResult.allowed) {
      throw new Error('Rate limit exceeded. Please wait before editing another message.');
    }

    // Sanitize and validate message
    const sanitizedText = InputSanitizer.sanitizeText(newText);
    const validationResult = validateMessage(sanitizedText);
    
    if (!validationResult.isValid) {
      throw new Error(`Invalid message: ${validationResult.errors.join(', ')}`);
    }

    const messageRef = doc(db, 'messages', matchId, 'messages', messageId);
    await updateDoc(messageRef, {
      text: sanitizedText,
      isEdited: true,
      editedAt: new Date()
    });
  } catch (error) {
    console.error('Error editing message:', error);
    throw error;
  }
};

export const deleteMessage = async (
  matchId: string, 
  messageId: string, 
  userId: string
): Promise<void> => {
  try {
    // Rate limiting check
    const rateLimitResult = rateLimiter.isAllowed(userId, 'delete_message');
    if (!rateLimitResult.allowed) {
      throw new Error('Rate limit exceeded. Please wait before deleting another message.');
    }

    const messageRef = doc(db, 'messages', matchId, 'messages', messageId);
    await updateDoc(messageRef, {
      isDeleted: true,
      deletedAt: new Date(),
      text: 'This message was deleted'
    });
  } catch (error) {
    console.error('Error deleting message:', error);
    throw error;
  }
};

export const updateMessageStatus = async (
  matchId: string, 
  messageId: string, 
  status: 'delivered' | 'read'
): Promise<void> => {
  try {
    const messageRef = doc(db, 'messages', matchId, 'messages', messageId);
    await updateDoc(messageRef, {
      status
    });
  } catch (error) {
    console.error('Error updating message status:', error);
    throw error;
  }
};

// Unmatch two users: remove shared matchId from both users and mark match as unmatched
export const unmatchUsers = async (currentUserId: string, otherUserId: string): Promise<void> => {
  try {
    // Load current user's matches
    const currentUserRef = doc(db, 'users', currentUserId);
    const currentUserSnap = await getDoc(currentUserRef);
    if (!currentUserSnap.exists()) return;
    const currentUserData = currentUserSnap.data();
    const matchIds: string[] = currentUserData.matches || [];

    if (!matchIds.length) return;

    // Find the match shared with otherUserId
    let sharedMatchId: string | null = null;
    for (const matchId of matchIds) {
      const matchRef = doc(db, 'matches', matchId);
      const matchSnap = await getDoc(matchRef);
      if (matchSnap.exists()) {
        const matchData = matchSnap.data();
        const users: string[] = matchData.users || [];
        if (users.includes(currentUserId) && users.includes(otherUserId)) {
          sharedMatchId = matchId;
          break;
        }
      }
    }

    if (!sharedMatchId) return;

    // Remove the match from both users
    const otherUserRef = doc(db, 'users', otherUserId);
    await Promise.all([
      updateDoc(currentUserRef, { matches: arrayRemove(sharedMatchId) }),
      updateDoc(otherUserRef, { matches: arrayRemove(sharedMatchId) }),
      updateDoc(doc(db, 'matches', sharedMatchId), { 
        status: 'unmatched', 
        unmatchedBy: currentUserId,
        unmatchedAt: new Date(),
        updatedAt: new Date() 
      })
    ]);
  } catch (error) {
    console.error('Error unmatching users:', error);
    throw error;
  }
};

