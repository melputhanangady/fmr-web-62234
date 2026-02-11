import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, MapPin, ArrowLeft, Eye, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getUsersWhoLikedMe } from '../../services/notificationService';
import { likeUser } from '../../services/matchService';
import type { User } from '../../types';

const LikedByList: React.FC = () => {
  const [likedByUsers, setLikedByUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (currentUser?.uid) {
      fetchLikedByUsers();
    }
  }, [currentUser?.uid]);

  const fetchLikedByUsers = async () => {
    if (!currentUser?.uid) return;

    try {
      setLoading(true);
      const users = await getUsersWhoLikedMe(currentUser.uid);
      setLikedByUsers(users);
    } catch (error) {
      console.error('Error fetching users who liked me:', error);
      toast({
        title: "Error",
        description: "Failed to load users who liked you",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (userId: string) => {
    if (!currentUser?.uid || actionLoading) return;

    setActionLoading(userId);
    try {
      const result = await likeUser(currentUser.uid, userId);
      
      if (result.alreadyMatched) {
        toast({
          title: "Already Matched!",
          description: result.error || "You are already matched with this user!",
          variant: "destructive",
        });
        return;
      }
      
      if (!result.success) {
        toast({
          title: "Error",
          description: result.error || "Failed to like user",
          variant: "destructive",
        });
        return;
      }
      
      if (result.isMatch) {
        toast({
          title: "It's a Match! 🎉",
          description: `You and ${likedByUsers.find(u => u.id === userId)?.name} liked each other!`,
        });
        // Navigate to matches after a short delay
        setTimeout(() => {
          navigate('/matches');
        }, 2000);
      } else {
        toast({
          title: "Like Sent! 💕",
          description: "Your like has been sent!",
        });
      }
    } catch (error) {
      console.error('Error liking user:', error);
      toast({
        title: "Error",
        description: "Failed to like user",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewProfile = (userId: string) => {
    navigate(`/profile/${userId}`);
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
    <div className="min-h-screen gradient-subtle p-4 lg:p-6">
      <div className="max-w-6xl mx-auto animate-fade-in-up">
        {/* Modern Header */}
        <div className="mb-8 animate-fade-in-down">
          <div className="modern-card p-6 mb-4">
            <div className="flex items-center space-x-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center shadow-primary">
                <Heart className="h-6 w-6 text-white fill-current" />
              </div>
              <div>
                <h1 className="text-3xl lg:text-4xl font-bold text-foreground">Who Liked You</h1>
                <p className="text-muted-foreground text-lg mt-1">People who have liked your profile</p>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-muted">
                <Users className="h-4 w-4 text-primary" />
                <span className="font-medium">{likedByUsers.length} {likedByUsers.length === 1 ? 'person' : 'people'} liked you</span>
              </div>
              <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-muted">
                <Heart className="h-4 w-4 text-pink-500 fill-current" />
                <span className="font-medium">Like them back to match!</span>
              </div>
            </div>
          </div>
        </div>

        {likedByUsers.length === 0 ? (
          <div className="empty-state max-w-md mx-auto animate-fade-in-up">
            <div className="empty-state-icon animate-scale-in">💖</div>
            <h2 className="empty-state-title animate-fade-in-up">No Likes Yet</h2>
            <p className="empty-state-description animate-fade-in-up">
              Keep swiping to get more likes! Your profile will appear in other people's discovery queue.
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
            {likedByUsers.map((user, index) => (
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
                      <Eye className="w-4 h-4 mr-1" />
                      View Profile
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 btn-modern btn-modern-primary rounded-xl min-h-[40px] disabled:opacity-50"
                      onClick={() => handleLike(user.id)}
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
                          Like Back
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

export default LikedByList;
