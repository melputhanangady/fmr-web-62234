import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../config/firebase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, X, MapPin, ArrowLeft, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { likeUser } from '../../services/matchService';
import { removeLike } from '../../services/notificationService';
import type { User } from '../../types';

const PassedList: React.FC = () => {
  const [passedUsers, setPassedUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (currentUser?.uid) {
      fetchPassedUsers();
    }
  }, [currentUser?.uid]);

  const fetchPassedUsers = async () => {
    if (!currentUser?.uid) return;

    try {
      setLoading(true);
      const userRef = doc(db, 'users', currentUser.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const passedUserIds = userData.passedUsers || [];
        
        if (passedUserIds.length === 0) {
          setPassedUsers([]);
          return;
        }

        // Fetch user details for each passed user
        const userPromises = passedUserIds.map(async (userId: string) => {
          const passedUserRef = doc(db, 'users', userId);
          const passedUserDoc = await getDoc(passedUserRef);
          
          if (passedUserDoc.exists()) {
            const passedUserData = passedUserDoc.data();
            return {
              id: userId,
              ...passedUserData
            } as User;
          }
          return null;
        });

        const users = (await Promise.all(userPromises)).filter(Boolean) as User[];
        setPassedUsers(users);
      }
    } catch (error) {
      console.error('Error fetching passed users:', error);
      toast({
        title: "Error",
        description: "Failed to load passed profiles. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (userId: string) => {
    if (!currentUser?.uid || actionLoading) return;

    try {
      setActionLoading(userId);
      
      // Use the existing likeUser service
      const result = await likeUser(currentUser.uid, userId);
      
      if (result.alreadyMatched) {
        toast({
          title: "Already Matched!",
          description: result.error || "You are already matched with this user!",
          variant: "destructive",
        });
        return;
      }
      
      if (result.success) {
        // Remove from passed users list
        setPassedUsers(prev => prev.filter(user => user.id !== userId));
        
        toast({
          title: "Profile Liked!",
          description: result.isMatch 
            ? `It's a match with ${passedUsers.find(u => u.id === userId)?.name}!` 
            : "Profile added to your likes.",
        });

        // If it's a match, navigate to matches
        if (result.isMatch) {
          setTimeout(() => {
            navigate('/matches');
          }, 2000);
        } else {
          // Navigate to likes page
          setTimeout(() => {
            navigate('/likes');
          }, 1000);
        }
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to like profile. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error liking user:', error);
      toast({
        title: "Error",
        description: "Failed to like profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleBack = () => {
    navigate(-1);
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

  return (
    <div className="min-h-screen gradient-subtle">
      {/* Modern Header */}
      <div className="bg-background/95 backdrop-blur-md border-b border-border shadow-modern sticky top-0 z-40 animate-fade-in-down">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <Button
              onClick={handleBack}
              variant="ghost"
              size="sm"
              className="p-2 rounded-xl hover-lift focus-visible-modern transition-smooth"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground">Passed Profiles</h1>
              <p className="text-muted-foreground">
                {passedUsers.length} profile{passedUsers.length !== 1 ? 's' : ''} you passed on
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-4 lg:p-6 animate-fade-in-up">
        {passedUsers.length === 0 ? (
          <div className="empty-state max-w-md mx-auto animate-fade-in-up">
            <div className="empty-state-icon animate-scale-in">😔</div>
            <h2 className="empty-state-title animate-fade-in-up">No passed profiles</h2>
            <p className="empty-state-description animate-fade-in-up">
              You haven't passed on any profiles yet. Start discovering to see profiles here.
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
            {passedUsers.map((user, index) => (
              <div 
                key={user.id} 
                className="modern-card overflow-hidden hover-lift transition-smooth flex flex-col h-full animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {/* Profile Photo */}
                <div className="relative h-64 bg-muted overflow-hidden">
                  {user.photos && user.photos.length > 0 ? (
                    <img
                      src={user.photos[0]}
                      alt={`${user.name} photo`}
                      className="w-full h-full object-cover transition-smooth hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-muted">
                      <Avatar className="h-24 w-24 ring-4 ring-primary/20">
                        <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-primary-foreground text-2xl font-bold">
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

                  {user.bio && (
                    <p className="text-foreground text-sm mb-4 line-clamp-2 leading-relaxed">
                      {user.bio}
                    </p>
                  )}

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
                      onClick={() => navigate(`/profile/${user.id}`)}
                      variant="outline"
                      size="sm"
                      className="flex-1 rounded-xl min-h-[40px] border-border hover:bg-muted transition-smooth focus-visible-modern"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View Profile
                    </Button>
                    <Button
                      onClick={() => handleLike(user.id)}
                      size="sm"
                      className="flex-1 btn-modern btn-modern-primary rounded-xl min-h-[40px] disabled:opacity-50"
                      disabled={actionLoading === user.id}
                    >
                      {actionLoading === user.id ? (
                        <span className="flex items-center justify-center">
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Liking...
                        </span>
                      ) : (
                        <>
                          <Heart className="w-4 h-4 mr-1 fill-current" />
                          Like
                        </>
                      )}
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

export default PassedList;
