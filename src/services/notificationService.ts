import { 
  doc, 
  getDoc, 
  onSnapshot, 
  collection, 
  query, 
  where, 
  getDocs,
  orderBy,
  limit,
  updateDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { isDemoMode } from '../utils/demoMode';
import { getPromptResponseNotifications } from './promptResponseService';

export interface NotificationData {
  newMatches: number;
  newLikes: number;
  newPromptResponses: number;
  totalNotifications: number;
  seenMatches: string[];
  seenLikes: string[];
  promptResponseItems: Array<{ id: string; fromUserId: string; fromUserName: string; promptId: string; createdAt: Date }>;
}

export interface NotificationListener {
  unsubscribe: () => void;
}

/**
 * Get notification counts for a user
 */
export const getNotificationCounts = async (userId: string): Promise<NotificationData> => {
  try {
    if (isDemoMode()) {
      return {
        newMatches: 0,
        newLikes: 0,
        newPromptResponses: 0,
        totalNotifications: 0,
        seenMatches: [],
        seenLikes: [],
        promptResponseItems: []
      };
    }

    // Get user document to check for new matches and likes
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      return {
        newMatches: 0,
        newLikes: 0,
        newPromptResponses: 0,
        totalNotifications: 0,
        seenMatches: [],
        seenLikes: [],
        promptResponseItems: []
      };
    }

    const userData = userDoc.data();
    const matches = userData.matches || [];
    const likedUsers = userData.likedUsers || [];
    const seenMatches = userData.seenMatches || [];
    const seenLikes = userData.seenLikes || [];
    
    // Calculate new matches (matches that haven't been seen)
    const newMatches = matches.filter((matchId: string) => !seenMatches.includes(matchId));
    
    // Calculate new likes (users who liked this user but aren't matched yet and haven't been seen)
    let newLikes = 0;
    
    // Get all users who have liked this user
    const usersRef = collection(db, 'users');
    const likedByQuery = query(usersRef, where('likedUsers', 'array-contains', userId));
    const likedBySnapshot = await getDocs(likedByQuery);
    
    // Count users who liked this user but aren't in matches yet and haven't been seen
    for (const likedByDoc of likedBySnapshot.docs) {
      const likedByData = likedByDoc.data();
      const likedByMatches = likedByData.matches || [];
      const likedByUserId = likedByDoc.id;
      
      // Check if there's a match between this user and the one who liked them
      const hasMatch = matches.some((matchId: string) => 
        likedByMatches.includes(matchId)
      );
      
      // Check if this like has been seen
      const hasBeenSeen = seenLikes.includes(likedByUserId);
      
      if (!hasMatch && !hasBeenSeen) {
        newLikes++;
      }
    }

    const promptResponseItems = await getPromptResponseNotifications(userId);
    const newPromptResponses = promptResponseItems.length;

    return {
      newMatches: newMatches.length,
      newLikes,
      newPromptResponses,
      totalNotifications: newMatches.length + newLikes + newPromptResponses,
      seenMatches,
      seenLikes,
      promptResponseItems
    };
    
  } catch (error) {
    console.error('Error getting notification counts:', error);
    return {
      newMatches: 0,
      newLikes: 0,
      newPromptResponses: 0,
      totalNotifications: 0,
      seenMatches: [],
      seenLikes: [],
      promptResponseItems: []
    };
  }
};

/**
 * Set up real-time listener for notifications
 */
export const subscribeToNotifications = (
  userId: string, 
  callback: (notifications: NotificationData) => void
): NotificationListener => {
  if (isDemoMode()) {
    // In demo mode, return a no-op listener
    return {
      unsubscribe: () => {}
    };
  }

  // Listen to user document changes
  const userRef = doc(db, 'users', userId);
  const unsubscribe = onSnapshot(userRef, async (userDoc) => {
    if (userDoc.exists()) {
      const userData = userDoc.data();
      const matches = userData.matches || [];
      const seenMatches = userData.seenMatches || [];
      const seenLikes = userData.seenLikes || [];
      const newMatches = matches.filter((matchId: string) => !seenMatches.includes(matchId));
      
      let newLikes = 0;
      try {
        const usersRef = collection(db, 'users');
        const likedByQuery = query(usersRef, where('likedUsers', 'array-contains', userId));
        const likedBySnapshot = await getDocs(likedByQuery);
        
        for (const likedByDoc of likedBySnapshot.docs) {
          const likedByData = likedByDoc.data();
          const likedByMatches = likedByData.matches || [];
          const likedByUserId = likedByDoc.id;
          const hasMatch = matches.some((matchId: string) => likedByMatches.includes(matchId));
          const hasBeenSeen = seenLikes.includes(likedByUserId);
          if (!hasMatch && !hasBeenSeen) newLikes++;
        }
      } catch (error) {
        console.error('Error calculating new likes:', error);
      }

      let promptResponseItems: NotificationData['promptResponseItems'] = [];
      try {
        promptResponseItems = await getPromptResponseNotifications(userId);
      } catch (error) {
        console.error('Error fetching prompt response notifications:', error);
      }
      const newPromptResponses = promptResponseItems.length;

      const notifications: NotificationData = {
        newMatches: newMatches.length,
        newLikes,
        newPromptResponses,
        totalNotifications: newMatches.length + newLikes + newPromptResponses,
        seenMatches,
        seenLikes,
        promptResponseItems
      };

      callback(notifications);
    } else {
      callback({
        newMatches: 0,
        newLikes: 0,
        newPromptResponses: 0,
        totalNotifications: 0,
        seenMatches: [],
        seenLikes: [],
        promptResponseItems: []
      });
    }
  });

  return { unsubscribe };
};

/**
 * Get recent activity for notifications
 */
export const getRecentActivity = async (userId: string) => {
  try {
    if (isDemoMode()) {
      return [];
    }

    // Get user's matches and check for recent activity
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      return [];
    }

    const userData = userDoc.data();
    const matches = userData.matches || [];
    
    const activities = [];
    
    // Check for new matches
    for (const matchId of matches) {
      try {
        const matchRef = doc(db, 'matches', matchId);
        const matchDoc = await getDoc(matchRef);
        
        if (matchDoc.exists()) {
          const matchData = matchDoc.data();
          const otherUserId = matchData.users?.find((id: string) => id !== userId);
          
          if (otherUserId) {
            // Get other user's info
            const otherUserRef = doc(db, 'users', otherUserId);
            const otherUserDoc = await getDoc(otherUserRef);
            
            if (otherUserDoc.exists()) {
              const otherUserData = otherUserDoc.data();
              activities.push({
                type: 'match',
                userId: otherUserId,
                userName: otherUserData.name,
                timestamp: matchData.createdAt
              });
            }
          }
        }
      } catch (error) {
        console.error('Error getting match activity:', error);
      }
    }
    
    return activities.sort((a, b) => b.timestamp - a.timestamp);
    
  } catch (error) {
    console.error('Error getting recent activity:', error);
    return [];
  }
};

/**
 * Mark matches as seen
 */
export const markMatchesAsSeen = async (userId: string, matchIds: string[]): Promise<boolean> => {
  try {
    if (isDemoMode()) {
      return true;
    }

    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      seenMatches: arrayUnion(...matchIds)
    });

    return true;
  } catch (error) {
    console.error('Error marking matches as seen:', error);
    return false;
  }
};

/**
 * Mark likes as seen
 */
export const markLikesAsSeen = async (userId: string, likeUserIds: string[]): Promise<boolean> => {
  try {
    if (isDemoMode()) {
      return true;
    }

    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      seenLikes: arrayUnion(...likeUserIds)
    });

    return true;
  } catch (error) {
    console.error('Error marking likes as seen:', error);
    return false;
  }
};

/**
 * Mark all notifications as seen
 */
export const markAllNotificationsAsSeen = async (userId: string): Promise<boolean> => {
  try {
    if (isDemoMode()) {
      return true;
    }

    // Get current user data to get all matches and likes
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      return false;
    }

    const userData = userDoc.data();
    const matches = userData.matches || [];
    const seenMatches = userData.seenMatches || [];
    const seenLikes = userData.seenLikes || [];

    // Get all users who have liked this user
    const usersRef = collection(db, 'users');
    const likedByQuery = query(usersRef, where('likedUsers', 'array-contains', userId));
    const likedBySnapshot = await getDocs(likedByQuery);
    
    const allLikeUserIds: string[] = [];
    for (const likedByDoc of likedBySnapshot.docs) {
      const likedByData = likedByDoc.data();
      const likedByMatches = likedByData.matches || [];
      const likedByUserId = likedByDoc.id;
      
      // Check if there's a match between this user and the one who liked them
      const hasMatch = matches.some((matchId: string) => 
        likedByMatches.includes(matchId)
      );
      
      if (!hasMatch) {
        allLikeUserIds.push(likedByUserId);
      }
    }

    // Mark all unseen matches as seen
    const unseenMatches = matches.filter((matchId: string) => !seenMatches.includes(matchId));
    
    // Mark all unseen likes as seen
    const unseenLikes = allLikeUserIds.filter((likeUserId: string) => !seenLikes.includes(likeUserId));

    // Update the user document
    const updates: any = {};
    if (unseenMatches.length > 0) {
      updates.seenMatches = arrayUnion(...unseenMatches);
    }
    if (unseenLikes.length > 0) {
      updates.seenLikes = arrayUnion(...unseenLikes);
    }

    if (Object.keys(updates).length > 0) {
      await updateDoc(userRef, updates);
    }

    return true;
  } catch (error) {
    console.error('Error marking all notifications as seen:', error);
    return false;
  }
};

/**
 * Remove a like (unlike a user)
 */
export const removeLike = async (currentUserId: string, likedUserId: string): Promise<boolean> => {
  try {
    if (isDemoMode()) {
      return true;
    }

    const userRef = doc(db, 'users', currentUserId);
    await updateDoc(userRef, {
      likedUsers: arrayRemove(likedUserId)
    });

    return true;
  } catch (error) {
    console.error('Error removing like:', error);
    return false;
  }
};

/**
 * Fetch users who have liked the current user
 */
export const getUsersWhoLikedMe = async (currentUserId: string): Promise<any[]> => {
  try {
    if (isDemoMode()) {
      // In demo mode, return empty array or demo data
      return [];
    }

    // First, get the current user's matches to filter them out
    const currentUserRef = doc(db, 'users', currentUserId);
    const currentUserDoc = await getDoc(currentUserRef);
    const currentUserMatches = currentUserDoc.exists() ? currentUserDoc.data().matches || [] : [];
    
    // Query all users to find those who have liked the current user
    const usersRef = collection(db, 'users');
    const usersSnapshot = await getDocs(usersRef);
    
    const usersWhoLikedMe: any[] = [];
    
    usersSnapshot.forEach((doc) => {
      const userData = doc.data();
      const userId = doc.id;
      
      // Check if this user liked the current user
      if (userData.likedUsers && userData.likedUsers.includes(currentUserId)) {
        // Check if they are already matched (both users have each other in matches)
        const otherUserMatches = userData.matches || [];
        const isAlreadyMatched = currentUserMatches.includes(userId) && otherUserMatches.includes(currentUserId);
        
        // Also check if they share any match IDs (in case matches are stored as match IDs rather than user IDs)
        const hasSharedMatches = currentUserMatches.some(matchId => otherUserMatches.includes(matchId));
        
        // Only include if not already matched (either by user IDs or shared match IDs)
        if (!isAlreadyMatched && !hasSharedMatches) {
          usersWhoLikedMe.push({
            id: userId,
            ...userData
          });
        }
      }
    });
    return usersWhoLikedMe;
  } catch (error) {
    console.error('Error fetching users who liked me:', error);
    return [];
  }
};
