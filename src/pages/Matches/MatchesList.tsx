import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getMatchesWithUsers } from '../../services/chatService';
import { isDemoMode } from '../../utils/demoMode';
import { getDemoUsers } from '../../utils/demoUsers';
import type { ChatUser } from '../../types';
import toast from 'react-hot-toast';
import { Eye } from 'lucide-react';

const MatchesList: React.FC = () => {
  const [matches, setMatches] = useState<ChatUser[]>([]);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // Load demo matches from localStorage
  const loadDemoMatches = async (userId: string): Promise<ChatUser[]> => {
    try {
      // Get user's match IDs from localStorage
      const userMatches = JSON.parse(localStorage.getItem(`demo-user-matches-${userId}`) || '[]');
      
      if (userMatches.length === 0) {
        return [];
      }

      // Get all demo matches
      const allMatches = JSON.parse(localStorage.getItem('demo-matches') || '[]');
      
      const userMatchObjects = allMatches.filter((match: any) => userMatches.includes(match.id));
      
      // Get demo users for profile data
      const demoUsers = getDemoUsers();
      const matches: ChatUser[] = [];
      
      for (const match of userMatchObjects) {
        const otherUserId = match.users.find((id: string) => id !== userId);
        
        if (otherUserId) {
          // Find the other user in demo users
          const otherUser = demoUsers.find(user => user.id === otherUserId);
          
          if (otherUser) {
            matches.push({
              id: otherUserId,
              name: otherUser.name,
              photos: otherUser.photos,
              lastMessage: '',
              lastMessageTime: new Date(match.createdAt),
              unreadCount: 0
            });
          }
        }
      }
      
      // Remove duplicates based on user ID
      const uniqueMatches = matches.filter((match, index, self) => 
        index === self.findIndex(m => m.id === match.id)
      );

      // Sort by match creation time
      return uniqueMatches.sort((a, b) => {
        if (!a.lastMessageTime && !b.lastMessageTime) return 0;
        if (!a.lastMessageTime) return 1;
        if (!b.lastMessageTime) return -1;
        return b.lastMessageTime.getTime() - a.lastMessageTime.getTime();
      });
    } catch (error) {
      console.error('Error loading demo matches:', error);
      return [];
    }
  };

  useEffect(() => {
    if (!currentUser) return;

    const loadMatches = async () => {
      try {
        setLoading(true);
        
        if (isDemoMode()) {
          // Load demo matches from localStorage
          const demoMatches = await loadDemoMatches(currentUser.uid);
          setMatches(demoMatches);
        } else {
          // Load real matches from Firebase
          const matchesData = await getMatchesWithUsers(currentUser.uid);
          setMatches(matchesData);
        }
      } catch (error) {
        console.error('Error loading matches:', error);
        toast.error('Failed to load matches');
      } finally {
        setLoading(false);
      }
    };

    loadMatches();
  }, [currentUser]);

  const formatTime = (date: Date) => {
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const openChat = (userId: string) => {
    navigate(`/chat/${userId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header Skeleton */}
          <div className="mb-6">
            <div className="skeleton-text-long mb-2" style={{ height: '32px', width: '200px' }}></div>
            <div className="skeleton-text-medium" style={{ height: '20px', width: '150px' }}></div>
          </div>
          
          {/* Match Cards Skeleton */}
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton-card" style={{ height: '100px' }}>
                <div className="flex items-center space-x-4 p-4">
                  <div className="skeleton-avatar"></div>
                  <div className="flex-1 space-y-2">
                    <div className="skeleton-text-medium" style={{ width: '60%' }}></div>
                    <div className="skeleton-text-short" style={{ width: '40%' }}></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="min-h-screen gradient-subtle flex items-center justify-center px-4 animate-fade-in-up">
        <div className="empty-state max-w-md w-full">
          <div className="empty-state-icon animate-scale-in">💔</div>
          <h2 className="empty-state-title animate-fade-in-up">No matches yet</h2>
          <p className="empty-state-description animate-fade-in-up">
            Start swiping to find your perfect match! Connect with people who share your interests.
          </p>
          <button
            onClick={() => navigate('/discover')}
            className="empty-state-action animate-scale-in"
          >
            Start Swiping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 lg:p-6 gradient-subtle">
      <div className="max-w-4xl mx-auto animate-fade-in-up">
        {/* Header Section */}
        <div className="mb-6 animate-fade-in-down">
          <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-2">
            Your Matches
          </h1>
          <p className="text-muted-foreground text-lg">
            {matches.length} {matches.length === 1 ? 'match' : 'matches'}
          </p>
          
          {/* Demo mode notice */}
          {isDemoMode() && (
            <div className="glass-card p-4 mt-4 animate-slide-in-right border-blue-200">
              <p className="text-sm text-blue-800 dark:text-blue-200">
                <strong>Demo Mode:</strong> These are simulated matches. 
                Set up Firebase to enable real matching and chat functionality.
              </p>
            </div>
          )}
        </div>

        {/* Matches List */}
        <div className="space-y-3">
          {matches.map((match, index) => (
            <div
              key={match.id}
              className={`modern-card p-5 cursor-pointer transition-smooth ${
                match.unreadCount > 0 ? 'modern-card-active' : ''
              } animate-fade-in-up hover-lift`}
              style={{ animationDelay: `${index * 0.1}s` }}
              onClick={() => openChat(match.id)}
            >
              <div className="flex items-center space-x-4 relative">
                {/* Avatar with Unread Badge */}
                <div className="relative flex-shrink-0">
                  <div className={`relative w-16 h-16 rounded-full overflow-hidden ring-2 ring-offset-2 ring-offset-background ${
                    match.unreadCount > 0 ? 'ring-primary' : 'ring-border'
                  }`}>
                    <img
                      src={match.photos[0] || '/default-avatar.png'}
                      alt={match.name}
                      className="w-full h-full object-cover transition-smooth hover:scale-110"
                    />
                  </div>
                  {match.unreadCount > 0 && (
                    <div className={`badge-unread absolute -top-1 -right-1 w-6 h-6 flex items-center justify-center text-xs font-bold shadow-modern`}>
                      {match.unreadCount > 99 ? '99+' : match.unreadCount}
                    </div>
                  )}
                </div>
                
                {/* Content */}
                <div className="flex-1 min-w-0 pr-16">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold text-foreground truncate">
                      {match.name}
                    </h3>
                    {match.lastMessageTime && (
                      <span className="text-sm text-muted-foreground whitespace-nowrap ml-2 flex-shrink-0">
                        {formatTime(match.lastMessageTime)}
                      </span>
                    )}
                  </div>
                  
                  {match.lastMessage ? (
                    <p className="text-muted-foreground truncate text-sm">
                      {match.lastMessage}
                    </p>
                  ) : (
                    <p className="text-muted-foreground text-sm italic">
                      No messages yet
                    </p>
                  )}
                </div>

                {/* Eye Icon - View Profile Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/profile/${match.id}`);
                  }}
                  className="absolute right-0 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-muted hover:bg-primary hover:text-primary-foreground transition-smooth z-10 shadow-modern hover:shadow-primary focus-visible-modern"
                  aria-label="View Profile"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </div>
              
              {/* Unread Indicator Line */}
              {match.unreadCount > 0 && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary to-secondary rounded-l-2xl"></div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MatchesList;
