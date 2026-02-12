import { useState, useCallback, useRef, useEffect } from 'react';
import { setTypingIndicator, clearTypingIndicator } from '../services/chatService';

interface UseTypingIndicatorProps {
  matchId: string;
  userId: string;
  userName: string;
}

export const useTypingIndicator = ({ matchId, userId, userName }: UseTypingIndicatorProps) => {
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTypingUpdateRef = useRef<number>(0);

  const debouncedSetTyping = useCallback(async () => {
    if (!matchId) return; // Don't proceed if matchId is empty
    
    const now = Date.now();
    const twoSecondsAgo = now - 2000;

    // Only update if it's been at least 2 seconds since last update
    if (now - lastTypingUpdateRef.current < 2000) {
      return;
    }

    lastTypingUpdateRef.current = now;
    
    try {
      await setTypingIndicator(matchId, userId, userName);
      setIsTyping(true);
    } catch (error) {
      console.error('Error setting typing indicator:', error);
    }
  }, [matchId, userId, userName]);

  const handleTyping = useCallback(() => {
    if (!matchId) return; // Don't proceed if matchId is empty
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set typing indicator
    debouncedSetTyping();

    // Set timeout to clear typing after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(async () => {
      try {
        await clearTypingIndicator(matchId, userId);
        setIsTyping(false);
      } catch (error) {
        console.error('Error clearing typing indicator:', error);
      }
    }, 3000);
  }, [matchId, userId, debouncedSetTyping]);

  const stopTyping = useCallback(async () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    if (!matchId) return; // Don't proceed if matchId is empty

    try {
      await clearTypingIndicator(matchId, userId);
      setIsTyping(false);
    } catch (error) {
      console.error('Error clearing typing indicator:', error);
    }
  }, [matchId, userId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      // Clear typing indicator on unmount only if matchId exists
      if (matchId) {
        clearTypingIndicator(matchId, userId).catch(console.error);
      }
    };
  }, [matchId, userId]);

  return {
    isTyping,
    handleTyping,
    stopTyping
  };
};
