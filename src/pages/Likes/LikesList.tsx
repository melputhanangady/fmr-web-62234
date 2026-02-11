import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { isDemoMode } from '../../utils/demoMode';
import { removeLike } from '../../services/notificationService';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, MapPin, Calendar, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { User } from '../../types';

interface LikedUser extends User {
  id: string;
  isMatched: boolean;
}

const LikesList: React.FC = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [likedUsers, setLikedUsers] = useState<LikedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadLikedUsers = async () => {
      if (!currentUser?.uid) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        if (isDemoMode()) {
          // Demo mode - show mock data
          const mockLikedUsers: LikedUser[] = [
            {
              id: 'demo-user-1',
              name: 'Sarah Johnson',
              age: 25,
              bio: 'Love hiking and photography',
              city: 'San Francisco',
              interests: ['Photography', 'Hiking', 'Travel'],
              photos: ['/demo-photo-1.jpg'],
              preferences: {
                minAge: 22,
                maxAge: 30,
                interestedIn: 'men',
                cities: ['San Francisco', 'Oakland']
              },
              likedUsers: [],
              passedUsers: [],
              matches: [],
              role: 'regular',
              isMatched: false
            },
            {
              id: 'demo-user-2',
              name: 'Emma Wilson',
              age: 28,
              bio: 'Artist and yoga enthusiast',
              city: 'Los Angeles',
              interests: ['Art', 'Yoga', 'Meditation'],
              photos: ['/demo-photo-2.jpg'],
              preferences: {
                minAge: 25,
                maxAge: 35,
                interestedIn: 'men',
                cities: ['Los Angeles', 'San Diego']
              },
              likedUsers: [],
              passedUsers: [],
              matches: [],
              role: 'regular',
              isMatched: false
            }
          ];
          setLikedUsers(mockLikedUsers);
          setLoading(false);
          return;
        }

        // Production mode - get real data
        const userRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userRef);

        if (!userDoc.exists()) {
          setError('User profile not found');
          setLoading(false);
          return;
        }

        const userData = userDoc.data();
        const likedUserIds = userData.likedUsers || [];
        const userMatches = userData.matches || [];

        if (likedUserIds.length === 0) {
          setLikedUsers([]);
          setLoading(false);
          return;
        }

        // Get all liked users' profiles
        const likedUsersData: LikedUser[] = [];
        
        for (const likedUserId of likedUserIds) {
          try {
            const likedUserRef = doc(db, 'users', likedUserId);
            const likedUserDoc = await getDoc(likedUserRef);
            
            if (likedUserDoc.exists()) {
              const likedUserData = likedUserDoc.data() as User;
              
              // Check if this user is matched with the current user
              const likedUserMatches = likedUserData.matches || [];
              const isMatched = userMatches.some((matchId: string) => 
                likedUserMatches.includes(matchId)
              );

              likedUsersData.push({
                ...likedUserData,
                id: likedUserId,
                isMatched
              });
            }
          } catch (error) {
            console.error(`Error loading user ${likedUserId}:`, error);
          }
        }

        // Filter out matched users - only show unmatched likes
        const unmatchedLikes = likedUsersData.filter(user => !user.isMatched);
        setLikedUsers(unmatchedLikes);
        
      } catch (error) {
        console.error('Error loading liked users:', error);
        setError('Failed to load liked users');
      } finally {
        setLoading(false);
      }
    };

    loadLikedUsers();
  }, [currentUser?.uid]);

  const handleViewProfile = (userId: string) => {
    navigate(`/profile/${userId}`);
  };

  const handleRemoveLike = async (userId: string) => {
    if (!currentUser?.uid) return;
    
    try {
      const success = await removeLike(currentUser.uid, userId);
      if (success) {
        // Remove the user from the local state
        setLikedUsers(prev => prev.filter(user => user.id !== userId));
      } else {
        alert('Failed to remove like. Please try again.');
      }
    } catch (error) {
      console.error('Error removing like:', error);
      alert('Failed to remove like. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-6 gradient-subtle">
        <div className="max-w-6xl mx-auto animate-fade-in-up">
          {/* Header Skeleton */}
          <div className="mb-8">
            <div className="skeleton-card mb-4" style={{ height: '100px' }}>
              <div className="p-6 space-y-3">
                <div className="skeleton-text-long" style={{ width: '250px', height: '32px' }}></div>
                <div className="skeleton-text-medium" style={{ width: '200px' }}></div>
              </div>
            </div>
          </div>
          
          {/* Cards Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="skeleton-card" style={{ height: '400px' }}>
                <div className="skeleton h-48 rounded-t-xl"></div>
                <div className="p-4 space-y-3">
                  <div className="skeleton-text-medium" style={{ width: '150px' }}></div>
                  <div className="skeleton-text-short" style={{ width: '100px' }}></div>
                  <div className="skeleton-text-long"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen gradient-subtle flex items-center justify-center px-4 animate-fade-in-up">
        <div className="empty-state max-w-md w-full">
          <div className="empty-state-icon animate-scale-in">💔</div>
          <h2 className="empty-state-title animate-fade-in-up">Error Loading Likes</h2>
          <p className="empty-state-description animate-fade-in-up">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="empty-state-action animate-scale-in"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-subtle p-4 lg:p-6">
      <div className="max-w-6xl mx-auto animate-fade-in-up">
        {/* Modern Header */}
        <div className="mb-8 animate-fade-in-down">
          <div className="modern-card p-6 mb-4">
            <div className="flex items-center space-x-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center shadow-primary">
                <Heart className="h-6 w-6 text-white fill-current" />
              </div>
              <div>
                <h1 className="text-3xl lg:text-4xl font-bold text-foreground">Your Likes</h1>
                <p className="text-muted-foreground text-lg mt-1">People you've liked but haven't matched with yet</p>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-muted">
                <Users className="h-4 w-4 text-primary" />
                <span className="font-medium">{likedUsers.length} liked {likedUsers.length === 1 ? 'profile' : 'profiles'}</span>
              </div>
              <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-muted">
                <Heart className="h-4 w-4 text-red-500 fill-current" />
                <span className="font-medium">Waiting for mutual likes</span>
              </div>
            </div>
          </div>
        </div>

        {likedUsers.length === 0 ? (
          <div className="empty-state max-w-md mx-auto animate-fade-in-up">
            <div className="empty-state-icon animate-scale-in">💔</div>
            <h2 className="empty-state-title animate-fade-in-up">No Likes Yet</h2>
            <p className="empty-state-description animate-fade-in-up">
              Start discovering people and like profiles you're interested in!
            </p>
            <button
              onClick={() => navigate('/discover')}
              className="empty-state-action animate-scale-in"
            >
              Start Discovering
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {likedUsers.map((user, index) => (
              <div 
                key={user.id} 
                className="modern-card overflow-hidden hover-lift transition-smooth flex flex-col h-full animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {/* Profile Photo */}
                <div className="relative h-48 bg-muted overflow-hidden">
                  {user.photos && user.photos.length > 0 ? (
                    <img
                      src={user.photos[0]}
                      alt={user.name}
                      className="w-full h-full object-cover transition-smooth hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-muted">
                      <Avatar className="h-16 w-16 ring-4 ring-primary/20">
                        <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-primary-foreground text-xl font-bold">
                          {user.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                  )}
                  
                  {/* Age Badge */}
                  <div className="absolute top-3 right-3">
                    <Badge className="bg-background/90 backdrop-blur-sm text-foreground border border-border shadow-modern px-3 py-1 text-sm font-semibold">
                      {user.age}
                    </Badge>
                  </div>
                </div>

                {/* Profile Info */}
                <div className="p-5 flex flex-col flex-grow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-foreground mb-1">{user.name}</h3>
                      <div className="flex items-center text-muted-foreground text-sm">
                        <MapPin className="h-4 w-4 mr-1.5 text-primary" />
                        <span className="font-medium">{user.city}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-foreground text-sm mb-4 line-clamp-2 leading-relaxed">
                    {user.bio}
                  </p>

                  {/* Interests */}
                  {user.interests && user.interests.length > 0 && (
                    <div className="mb-4">
                      <div className="flex flex-wrap gap-2">
                        {user.interests.slice(0, 3).map((interest, idx) => (
                          <Badge 
                            key={idx} 
                            variant="outline" 
                            className="text-xs px-2 py-0.5 border-primary/30 text-foreground hover:bg-primary/5 transition-smooth"
                          >
                            {interest}
                          </Badge>
                        ))}
                        {user.interests.length > 3 && (
                          <Badge variant="outline" className="text-xs px-2 py-0.5 border-border text-muted-foreground">
                            +{user.interests.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex space-x-2 mt-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 rounded-xl min-h-[40px] border-border hover:bg-muted transition-smooth focus-visible-modern"
                      onClick={() => handleViewProfile(user.id)}
                    >
                      View Profile
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveLike(user.id)}
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-smooth focus-visible-modern min-h-[40px]"
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LikesList;
