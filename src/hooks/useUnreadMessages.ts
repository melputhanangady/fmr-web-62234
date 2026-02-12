import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getMatchesWithUsers } from '../services/chatService';
import { isDemoMode } from '../utils/demoMode';
import { getDemoUsers } from '../utils/demoUsers';
import type { ChatUser } from '../types';

export const useUnreadMessages = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) {
      setUnreadCount(0);
      return;
    }

    const loadUnreadCount = async () => {
      try {
        if (isDemoMode()) {
          // For demo mode, calculate unread count from localStorage
          const userMatches = JSON.parse(localStorage.getItem(`demo-user-matches-${currentUser.uid}`) || '[]');
          const allMatches = JSON.parse(localStorage.getItem('demo-matches') || '[]');
          const demoUsers = getDemoUsers();
          
          let totalUnread = 0;
          
          for (const matchId of userMatches) {
            const match = allMatches.find((m: any) => m.id === matchId);
            if (match) {
              const otherUserId = match.users.find((id: string) => id !== currentUser.uid);
              if (otherUserId) {
                // Get unread count for this match from localStorage
                const unreadKey = `demo-unread-${currentUser.uid}-${otherUserId}`;
                const unread = parseInt(localStorage.getItem(unreadKey) || '0');
                totalUnread += unread;
              }
            }
          }
          
          setUnreadCount(totalUnread);
        } else {
          // For production mode, get matches and calculate unread count
          const matches = await getMatchesWithUsers(currentUser.uid);
          const totalUnread = matches.reduce((sum, match) => sum + match.unreadCount, 0);
          setUnreadCount(totalUnread);
        }
      } catch (error) {
        console.error('Error loading unread count:', error);
        setUnreadCount(0);
      }
    };

    loadUnreadCount();

    // Set up real-time listener for production mode
    if (!isDemoMode()) {
      const interval = setInterval(loadUnreadCount, 5000); // Check every 5 seconds
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  return unreadCount;
};


