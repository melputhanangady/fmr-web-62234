import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../config/firebase';
import { getPotentialMatches, likeUser, passUser } from '../../services/matchService';
import { submitPromptResponse } from '../../services/promptResponseService';
import type { User } from '../../types';
import { isDemoMode } from '../../utils/demoMode';
import { getDemoUsers } from '../../utils/demoUsers';
import ProfileCard from '../../components/ProfileCard/ProfileCard';
import toast from 'react-hot-toast';

const DiscoverQueue: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserIndex, setCurrentUserIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [matchedUser, setMatchedUser] = useState<User | null>(null);
  const [passedUsers, setPassedUsers] = useState<string[]>([]);

  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // Demo mode match simulation
  const simulateDemoLike = async (currentUserId: string, likedUserId: string): Promise<boolean> => {
    try {
      
      // Get current user's liked users from localStorage
      const currentUserLikes = JSON.parse(localStorage.getItem(`demo-likes-${currentUserId}`) || '[]');
      
      // Add to liked users
      if (!currentUserLikes.includes(likedUserId)) {
        currentUserLikes.push(likedUserId);
        localStorage.setItem(`demo-likes-${currentUserId}`, JSON.stringify(currentUserLikes));
      }

      // Check if it's a mutual like (simulate some matches)
      const likedUserLikes = JSON.parse(localStorage.getItem(`demo-likes-${likedUserId}`) || '[]');
      
      if (likedUserLikes.includes(currentUserId)) {
        // It's a match! Create demo match
        await createDemoMatch(currentUserId, likedUserId);
        return true;
      }

      // Simulate some random matches for demo purposes (30% chance)
      const randomChance = Math.random();
      
      if (randomChance < 0.3) {
        // Add the other user to their likes to simulate mutual like
        if (!likedUserLikes.includes(currentUserId)) {
          likedUserLikes.push(currentUserId);
          localStorage.setItem(`demo-likes-${likedUserId}`, JSON.stringify(likedUserLikes));
        }
        
        // Create demo match
        await createDemoMatch(currentUserId, likedUserId);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error simulating demo like:', error);
      return false;
    }
  };

  const createDemoMatch = async (userId1: string, userId2: string): Promise<void> => {
    try {
      const matchId = `demo-match-${Date.now()}`;
      const match = {
        id: matchId,
        users: [userId1, userId2],
        createdAt: new Date().toISOString()
      };


      // Save match to localStorage
      const existingMatches = JSON.parse(localStorage.getItem('demo-matches') || '[]');
      existingMatches.push(match);
      localStorage.setItem('demo-matches', JSON.stringify(existingMatches));

      // Add match to both users' matches
      const user1Matches = JSON.parse(localStorage.getItem(`demo-user-matches-${userId1}`) || '[]');
      const user2Matches = JSON.parse(localStorage.getItem(`demo-user-matches-${userId2}`) || '[]');
      
      user1Matches.push(matchId);
      user2Matches.push(matchId);
      
      localStorage.setItem(`demo-user-matches-${userId1}`, JSON.stringify(user1Matches));
      localStorage.setItem(`demo-user-matches-${userId2}`, JSON.stringify(user2Matches));
      
    } catch (error) {
      console.error('Error creating demo match:', error);
    }
  };

  const loadPotentialMatches = useCallback(async () => {
    if (!currentUser) {
      return;
    }

    try {
      setLoading(true);
      
      const demoMode = isDemoMode();
      
      if (demoMode) {
        // In demo mode, use demo users – only show opposite gender of current user
        const allDemoUsers = getDemoUsers();
        const currentUserProfile = localStorage.getItem('demo-user-profile');
        let targetGenders: ('Male' | 'Female')[] = ['Male', 'Female'];

        if (currentUserProfile) {
          const userData = JSON.parse(currentUserProfile);
          const currentGender = userData.gender;
          targetGenders =
            currentGender === 'Female' ? ['Male'] : currentGender === 'Male' ? ['Female'] : ['Male', 'Female'];

          const demoPassedUsers = JSON.parse(localStorage.getItem(`demo-passed-${currentUser.uid}`) || '[]');
          setPassedUsers(demoPassedUsers);
        }

        const oppositeGenderUsers = allDemoUsers.filter(
          (u) => u.gender && targetGenders.includes(u.gender as 'Male' | 'Female')
        );
        setUsers(oppositeGenderUsers);
        setCurrentUserIndex(0);
      } else {
        // In production mode, use Firebase
        // Get current user's data
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (!userDoc.exists()) {
          navigate('/onboarding');
          return;
        }

        const userData = userDoc.data() as User;
        const potentialMatches = await getPotentialMatches(currentUser.uid, userData);
        
        // Load current user's passed users
        setPassedUsers(userData.passedUsers || []);
        
        setUsers(potentialMatches);
        setCurrentUserIndex(0);
      }
    } catch (error) {
      console.error('Error loading potential matches:', error);
      toast.error('Failed to load potential matches');
    } finally {
      setLoading(false);
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    loadPotentialMatches();
  }, [loadPotentialMatches]);

  const handleLike = async () => {
    if (!currentUser || currentUserIndex >= users.length || actionLoading) return;

    const currentUserProfile = users[currentUserIndex];
    const isViewingOwnProfile = isDemoMode() && currentUserIndex === 0 && currentUserProfile.id === currentUser.uid;
    
    setActionLoading(true);

    try {
      if (isDemoMode()) {
        if (isViewingOwnProfile) {
          // Can't like your own profile
          toast.error("You can't like your own profile! 😄");
        } else {
          // In demo mode, simulate liking and create demo matches
          const isMatch = await simulateDemoLike(currentUser.uid, currentUserProfile.id);
          
          if (isMatch) {
            setMatchedUser(currentUserProfile);
            setShowMatchModal(true);
            toast.success("It's a match! 🎉 (Demo mode)");
          } else {
            toast.success('Like sent! 💕 (Demo mode)');
          }
        }
        
        // Move to next user
        setCurrentUserIndex(prev => prev + 1);
      } else {
        // In production mode, use Firebase
        const result = await likeUser(currentUser.uid, currentUserProfile.id);
        
        if (result.alreadyMatched) {
          toast.error(result.error || 'You are already matched with this user!');
          return;
        }
        
        if (!result.success) {
          toast.error(result.error || 'Failed to like user');
          return;
        }
        
        if (result.isMatch) {
          setMatchedUser(currentUserProfile);
          setShowMatchModal(true);
          toast.success("It's a match! 🎉");
        } else {
          toast.success('Like sent! 💕');
        }

        // Move to next user
        setCurrentUserIndex(prev => prev + 1);
      }
    } catch (error) {
      console.error('Error liking user:', error);
      toast.error('Failed to like user');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePass = async () => {
    if (!currentUser || currentUserIndex >= users.length || actionLoading) return;

    const currentUserProfile = users[currentUserIndex];
    const isViewingOwnProfile = isDemoMode() && currentUserIndex === 0 && currentUserProfile.id === currentUser.uid;
    
    setActionLoading(true);

    try {
      if (isDemoMode()) {
        if (isViewingOwnProfile) {
          // Can't pass your own profile
          toast.error("You can't pass your own profile! 😄");
        } else {
          // In demo mode, simulate passing
          const demoPassedUsers = JSON.parse(localStorage.getItem(`demo-passed-${currentUser.uid}`) || '[]');
          if (!demoPassedUsers.includes(currentUserProfile.id)) {
            demoPassedUsers.push(currentUserProfile.id);
            localStorage.setItem(`demo-passed-${currentUser.uid}`, JSON.stringify(demoPassedUsers));
            setPassedUsers(demoPassedUsers);
          }
          toast.success('User passed (Demo mode)');
        }
        
        // Move to next user
        setCurrentUserIndex(prev => prev + 1);
      } else {
        // In production mode, use Firebase
        await passUser(currentUser.uid, currentUserProfile.id);
        
        // Update local state
        setPassedUsers(prev => [...prev, currentUserProfile.id]);
        
        toast.success('User passed');
        
        // Move to next user
        setCurrentUserIndex(prev => prev + 1);
      }
    } catch (error) {
      console.error('Error passing user:', error);
      toast.error('Failed to pass user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleKeyPress = useCallback((event: KeyboardEvent) => {
    if (actionLoading) return;

    const target = event.target as Node;
    const isInputField =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable);
    if (isInputField) return;

    if (event.key.toLowerCase() === 'l') {
      handleLike();
    } else if (event.key.toLowerCase() === 'j') {
      handlePass();
    }
  }, [actionLoading, handleLike, handlePass]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [handleKeyPress]);

  const closeMatchModal = () => {
    setShowMatchModal(false);
    setMatchedUser(null);
  };

  const goToMatches = () => {
    navigate('/matches');
  };

  const handleExpandProfile = () => {
    if (currentUserProfile && currentUser?.uid) {
      navigate(`/profile/${currentUserProfile.id}`);
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-6 gradient-subtle flex items-center justify-center">
        <div className="max-w-md w-full animate-fade-in-up">
          {/* Profile Card Skeleton */}
          <div className="skeleton-card mb-6" style={{ height: '600px' }}>
            {/* Image skeleton */}
            <div className="skeleton h-[20rem] rounded-t-2xl"></div>
            {/* Content skeleton */}
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center">
                <div className="skeleton-text-medium" style={{ width: '150px' }}></div>
                <div className="skeleton-text-short" style={{ width: '40px' }}></div>
              </div>
              <div className="skeleton-text-short" style={{ width: '100px' }}></div>
              <div className="skeleton-text-long"></div>
              <div className="skeleton-text-medium"></div>
              <div className="flex gap-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton rounded-full" style={{ width: '80px', height: '32px' }}></div>
                ))}
              </div>
              <div className="flex gap-4 mt-6">
                <div className="skeleton flex-1" style={{ height: '48px', borderRadius: '9999px' }}></div>
                <div className="skeleton flex-1" style={{ height: '48px', borderRadius: '9999px' }}></div>
              </div>
            </div>
          </div>
          <p className="text-center text-muted-foreground animate-pulse-soft">Finding potential matches...</p>
        </div>
      </div>
    );
  }

  if (users.length === 0 || currentUserIndex >= users.length) {
    return (
      <div className="min-h-screen gradient-subtle flex flex-col items-center justify-center px-4 animate-fade-in-up">
        {/* Empty stack animation: floating deck + ghost cards */}
        <div className="relative w-full max-w-xs h-48 mb-8 empty-stack-illustration" aria-hidden>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-24 h-32 rounded-2xl border-2 border-dashed border-muted-foreground/30 bg-muted/20" style={{ animation: 'emptyStackPulse 2s ease-in-out infinite' }} />
          </div>
          <div className="empty-stack-card-ghost" />
          <div className="empty-stack-card-ghost" />
          <div className="empty-stack-card-ghost" />
        </div>
        <div className="empty-state max-w-md w-full text-center">
          <div className="empty-state-icon animate-scale-in">📭</div>
          <h2 className="empty-state-title animate-fade-in-up">Stack is empty</h2>
          <p className="empty-state-description animate-fade-in-up">
            You've seen all the potential matches in your area. Check back later for new profiles or adjust your preferences to see more people!
          </p>
          <button
            onClick={loadPotentialMatches}
            className="empty-state-action animate-scale-in"
          >
            Refresh stack
          </button>
        </div>
      </div>
    );
  }

      const currentUserProfile = users[currentUserIndex];
      const isViewingOwnProfile = isDemoMode() && currentUserIndex === 0 && currentUserProfile.id === currentUser?.uid;

      return (
        <>
          {/* Modern notification banners */}
          {isViewingOwnProfile && (
            <div className="glass-card border-green-200/50 bg-green-50/50 backdrop-blur-sm p-4 mb-4 mx-4 lg:mx-auto max-w-md animate-slide-in-down">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                    <svg className="h-5 w-5 text-green-600" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-green-900">
                    <strong>Preview Mode</strong>
                  </p>
                  <p className="text-sm text-green-700 mt-1">
                    You're viewing your own profile. Photos are stored locally and will be visible to others when you set up Firebase.
                  </p>
                </div>
              </div>
            </div>
          )}

          {isDemoMode() && !isViewingOwnProfile && (
            <div className="glass-card border-blue-200/50 bg-blue-50/50 backdrop-blur-sm p-4 mb-4 mx-4 lg:mx-auto max-w-md animate-slide-in-down">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <svg className="h-5 w-5 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-blue-900">
                    <strong>Demo Mode</strong>
                  </p>
                  <p className="text-sm text-blue-700 mt-1">
                    You're viewing sample profiles. Set up Firebase to see real users and enable matching.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Modern layout for regular profile cards */}
          <div className="flex gap-6 min-h-screen p-4 lg:p-6 gradient-subtle">
              {/* Main content area */}
              <div className="flex-1 max-w-md mx-auto animate-fade-in-up w-full">
                <div className="text-center mb-6 animate-fade-in-down">
                  <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-2">Discover</h1>
                  <p className="text-muted-foreground text-lg">
                    {currentUserIndex + 1} of {users.length} {users.length === 1 ? 'profile' : 'profiles'}
                  </p>
                </div>

                {/* Stacked cards: always show 2 placeholder cards behind for stack effect */}
                <div className="relative w-full min-h-[420px] pb-4">
                  {/* Back card 2 - furthest */}
                  <div
                    className="absolute left-1/2 w-full -translate-x-1/2 top-6 scale-[0.88] pointer-events-none z-0 rounded-2xl overflow-hidden border border-border bg-white shadow-md"
                    style={{ maxWidth: '28rem', minHeight: '420px', opacity: 0.75 }}
                  >
                    <div className="h-[20rem] bg-muted/80" />
                    <div className="p-6 space-y-4">
                      <div className="h-7 bg-muted/60 rounded w-3/4" />
                      <div className="h-4 bg-muted/50 rounded w-1/3" />
                      <div className="h-4 bg-muted/50 rounded w-full" />
                    </div>
                  </div>
                  {/* Back card 1 - middle */}
                  <div
                    className="absolute left-1/2 w-full -translate-x-1/2 top-3 scale-[0.94] pointer-events-none z-[1] rounded-2xl overflow-hidden border border-border bg-white shadow-lg"
                    style={{ maxWidth: '28rem', minHeight: '420px', opacity: 0.85 }}
                  >
                    <div className="h-[20rem] bg-muted/60" />
                    <div className="p-6 space-y-4">
                      <div className="h-7 bg-muted/50 rounded w-3/4" />
                      <div className="h-4 bg-muted/40 rounded w-1/3" />
                      <div className="h-4 bg-muted/40 rounded w-full" />
                    </div>
                  </div>
                  {/* Front card - actual profile */}
                  <div
                    className="absolute left-1/2 w-full max-w-md -translate-x-1/2 top-0 z-[2] transition-transform duration-300 ease-out"
                    style={{ maxWidth: '28rem' }}
                  >
                    <ProfileCard
                      user={currentUserProfile}
                      onLike={handleLike}
                      onPass={handlePass}
                      loading={actionLoading}
                      onExpand={handleExpandProfile}
                      isPassed={passedUsers.includes(currentUserProfile.id)}
                      currentUserId={currentUser?.uid}
                      onPromptResponse={async (promptId, responseText, questionText) => {
                        if (!currentUser?.uid) return;
                        const result = await submitPromptResponse(
                          currentUser.uid,
                          currentUserProfile.id,
                          promptId,
                          responseText,
                          questionText
                        );
                        if (!result.success) {
                          toast.error(result.error);
                          return;
                        }
                        if (result.isMatch) {
                          toast.success('Sent! You can see it in your chat.');
                        } else {
                          toast.success(
                            `${currentUserProfile.name} will see your response only if you match.`
                          );
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Mobile notices - shown below ProfileCard on mobile */}
                <div className="lg:hidden mt-6 space-y-4">
                  {/* Additional mobile notices can go here if needed */}
                </div>
              </div>

              {/* Right sidebar with notices - desktop only */}
              <div className="w-80 hidden lg:block">
                <div className="sticky top-6 space-y-4">
                  {/* Additional desktop notices can go here if needed */}
                </div>
              </div>
            </div>

          {/* Modern Match Modal */}
          {showMatchModal && matchedUser && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in-up">
              <div className="glass-card border-border p-8 max-w-sm w-full text-center animate-scale-in shadow-modern-xl">
                <div className="text-7xl mb-4 animate-scale-in" style={{ animationDelay: '0.1s' }}>🎉</div>
                <h2 className="text-3xl font-bold text-foreground mb-3 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                  It's a Match!
                </h2>
                <p className="text-muted-foreground mb-6 text-base animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                  You and <span className="font-semibold text-foreground">{matchedUser.name}</span> liked each other. Start a conversation!
                </p>
                <div className="flex flex-col sm:flex-row gap-3 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                  <button
                    onClick={closeMatchModal}
                    className="flex-1 btn-modern bg-muted hover:bg-muted/80 text-foreground font-semibold py-3 px-6 rounded-xl transition-smooth min-h-[48px]"
                  >
                    Keep Swiping
                  </button>
                  <button
                    onClick={goToMatches}
                    className="flex-1 btn-modern btn-modern-primary font-semibold py-3 px-6 rounded-xl transition-smooth min-h-[48px]"
                  >
                    View Matches
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      );
};

export default DiscoverQueue;
