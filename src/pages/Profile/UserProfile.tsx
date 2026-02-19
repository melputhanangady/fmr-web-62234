import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, arrayRemove } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { removeLike } from '../../services/notificationService';
import { unmatchUsers } from '../../services/chatService';
import { likeUser, passUser } from '../../services/matchService';
import toast from 'react-hot-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ArrowLeft, MapPin, Calendar, Heart, X } from 'lucide-react';
import VerificationBadge from '../../components/VerificationBadge';
import MarriageTimelineVisual from '../../components/MarriageTimelineVisual';
import type { User } from '../../types';

const UserProfile: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isRemovingLike, setIsRemovingLike] = useState(false);
  const [isPassed, setIsPassed] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setError('User ID not provided');
      setLoading(false);
      return;
    }

    const loadUserProfile = async () => {
      try {
        setLoading(true);
        setError(null);

        const userRef = doc(db, 'users', userId);
        const userDoc = await getDoc(userRef);

        if (!userDoc.exists()) {
          setError('User profile not found');
          setLoading(false);
          return;
        }

        const userData = userDoc.data() as User;
        setUser(userData);

        // Check if current user has already liked or passed this user
        if (currentUser?.uid) {
          const currentUserRef = doc(db, 'users', currentUser.uid);
          const currentUserDoc = await getDoc(currentUserRef);
          
          if (currentUserDoc.exists()) {
            const currentUserData = currentUserDoc.data();
            const likedUsers = currentUserData.likedUsers || [];
            const passedUsers = currentUserData.passedUsers || [];
            setIsLiked(likedUsers.includes(userId));
            setIsPassed(passedUsers.includes(userId));
          }
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
        setError('Failed to load user profile');
      } finally {
        setLoading(false);
      }
    };

    loadUserProfile();
  }, [userId]);

  const handleBack = () => {
    navigate(-1); // Go back to previous page
  };

  const handleLike = async () => {
    if (!currentUser?.uid || !userId || actionLoading) return;
    
    try {
      setActionLoading(true);
      
      const result = await likeUser(currentUser.uid, userId);
      
      if (result.alreadyMatched) {
        toast.error(result.error || 'You are already matched with this user!');
        return;
      }
      
      if (!result.success) {
        toast.error(result.error || 'Failed to like user');
        return;
      }
      
      if (result.isMatch) {
        toast.success("It's a match! 🎉");
        // Navigate to matches page to see the new match
        navigate('/matches');
      } else {
        toast.success('Like sent! 💕');
        // Navigate to likes page to see the liked user
        navigate('/likes');
      }
    } catch (error) {
      console.error('Error liking user:', error);
      toast.error('Failed to like user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleNotInterested = async () => {
    if (!currentUser?.uid || !userId || isRemovingLike) return;
    
    try {
      const confirmed = window.confirm(
        'Are you sure you are no longer interested in this person?\nIf you proceed, chat functionality will be disabled and you will no longer be a match.'
      );
      if (!confirmed) return;

      setIsRemovingLike(true);

      // Attempt to unmatch (removes chat and match visibility)
      await unmatchUsers(currentUser.uid, userId);

      // Also remove like if it exists
      await removeLike(currentUser.uid, userId);

      setIsLiked(false);
      toast.success('Match removed. Chat disabled.');
      navigate('/matches');
    } catch (error) {
      console.error('Error removing like:', error);
      toast.error('Failed to remove match. Please try again.');
    } finally {
      setIsRemovingLike(false);
    }
  };

  const handlePass = async () => {
    if (!currentUser?.uid || !userId || actionLoading || isPassed) return;
    
    try {
      setActionLoading(true);
      
      await passUser(currentUser.uid, userId);
      setIsPassed(true);
      toast.success('User passed');
      
      // Navigate back to discover page
      navigate('/discover');
    } catch (error) {
      console.error('Error passing user:', error);
      toast.error('Failed to pass user');
    } finally {
      setActionLoading(false);
    }
  };

  const nextPhoto = () => {
    if (user?.photos && user.photos.length > 1) {
      setCurrentPhotoIndex((prev) => 
        prev === user.photos.length - 1 ? 0 : prev + 1
      );
    }
  };

  const prevPhoto = () => {
    if (user?.photos && user.photos.length > 1) {
      setCurrentPhotoIndex((prev) => 
        prev === 0 ? user.photos.length - 1 : prev - 1
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-6 gradient-subtle">
        <div className="max-w-4xl mx-auto animate-fade-in-up">
          {/* Header Skeleton */}
          <div className="skeleton-card mb-6" style={{ height: '80px' }}>
            <div className="flex items-center space-x-4 p-4">
              <div className="skeleton rounded-full" style={{ width: '40px', height: '40px' }}></div>
              <div className="skeleton-text-medium" style={{ width: '200px' }}></div>
            </div>
          </div>
          
          {/* Content Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Photo Skeleton */}
            <div className="skeleton-card" style={{ height: '500px' }}>
              <div className="skeleton h-full rounded-t-xl"></div>
            </div>
            
            {/* Profile Info Skeleton */}
            <div className="space-y-4">
              <div className="skeleton-card p-6 space-y-4">
                <div className="skeleton-text-medium" style={{ width: '150px' }}></div>
                <div className="skeleton-text-short" style={{ width: '100px' }}></div>
                <div className="skeleton-text-long"></div>
                <div className="skeleton-text-medium"></div>
              </div>
              <div className="skeleton-card p-6" style={{ height: '200px' }}></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen gradient-subtle flex items-center justify-center px-4 animate-fade-in-up">
        <div className="empty-state max-w-md w-full">
          <div className="empty-state-icon animate-scale-in">😞</div>
          <h2 className="empty-state-title animate-fade-in-up">Profile Not Found</h2>
          <p className="empty-state-description animate-fade-in-up">
            {error || 'User profile could not be loaded'}
          </p>
          <button
            onClick={handleBack}
            className="empty-state-action animate-scale-in"
          >
            <ArrowLeft className="w-4 h-4 mr-2 inline" />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-subtle">
      {/* Modern Header */}
      <div className="bg-background/95 backdrop-blur-md border-b border-border shadow-modern sticky top-0 z-40 animate-fade-in-down">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <Button
              onClick={handleBack}
              variant="ghost"
              size="sm"
              className="p-2 rounded-xl hover-lift focus-visible-modern transition-smooth"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl lg:text-2xl font-bold text-foreground">{user.name}</h1>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 lg:p-6 animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Enhanced Photos */}
          <div className="space-y-4 animate-fade-in-up">
            <div className="profile-card-modern overflow-hidden">
              <div className="profile-image-wrapper relative min-h-[18rem] h-[20rem] bg-muted">
                {user.photos && user.photos.length > 0 ? (
                  <>
                    <img
                      src={user.photos[currentPhotoIndex]}
                      alt={`${user.name} photo ${currentPhotoIndex + 1}`}
                      className="w-full h-full object-cover transition-smooth"
                    />
                    
                    {/* Photo Navigation */}
                    {user.photos.length > 1 && (
                      <>
                        <Button
                          onClick={prevPhoto}
                          className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white shadow-modern transition-smooth hover:scale-110 focus-visible-modern z-10"
                          size="sm"
                        >
                          <ArrowLeft className="w-5 h-5" />
                        </Button>
                        <Button
                          onClick={nextPhoto}
                          className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white shadow-modern transition-smooth hover:scale-110 focus-visible-modern z-10"
                          size="sm"
                        >
                          <ArrowLeft className="w-5 h-5 rotate-180" />
                        </Button>
                        
                        {/* Photo Indicators */}
                        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 z-10 animate-fade-in-down">
                          {user.photos.map((_, index) => (
                            <button
                              key={index}
                              onClick={() => setCurrentPhotoIndex(index)}
                              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                                index === currentPhotoIndex 
                                  ? 'bg-white shadow-lg scale-125' 
                                  : 'bg-white/50 hover:bg-white/75'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                    
                    {/* Gradient overlay */}
                    <div className="profile-image-gradient" />
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <Avatar className="h-24 w-24 ring-4 ring-primary/20">
                      <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-primary-foreground text-3xl font-bold">
                        {user.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                )}
              </div>
            </div>

            {/* Enhanced Action Buttons */}
            <div className="flex space-x-3 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              {isLiked ? (
                <>
                  <Button
                    onClick={handleNotInterested}
                    variant="outline"
                    size="lg"
                    className="flex-1 min-h-[52px] rounded-xl border-border hover:bg-destructive/10 hover:border-destructive/50 transition-smooth focus-visible-modern"
                    disabled={isRemovingLike}
                  >
                    {isRemovingLike ? (
                      <span className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Removing...
                      </span>
                    ) : (
                      <>
                        <X className="w-5 h-5 mr-2" />
                        Not Interested
                      </>
                    )}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    className="flex-1 min-h-[52px] rounded-xl bg-gradient-to-r from-primary to-secondary text-white shadow-primary cursor-not-allowed"
                    disabled
                  >
                    <Heart className="w-5 h-5 mr-2 fill-current" />
                    Liked
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={handlePass}
                    variant="outline"
                    size="lg"
                    className={`flex-1 min-h-[52px] rounded-xl border-border transition-smooth focus-visible-modern ${
                      isPassed 
                        ? 'bg-muted text-muted-foreground cursor-not-allowed' 
                        : 'hover:bg-muted/80 hover:scale-[1.02] active:scale-[0.98]'
                    }`}
                    disabled={actionLoading || isPassed}
                  >
                    {actionLoading ? (
                      <span className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Passing...
                      </span>
                    ) : (
                      <>
                        <X className="w-5 h-5 mr-2" />
                        {isPassed ? 'Passed' : 'Pass'}
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handleLike}
                    size="lg"
                    className="flex-1 btn-modern btn-modern-primary min-h-[52px] rounded-xl disabled:opacity-50"
                    disabled={actionLoading}
                  >
                    <Heart className="w-5 h-5 mr-2 fill-current" />
                    Like
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Profile Info */}
          <div className="space-y-6 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            {/* Basic Info */}
            <div className="modern-card p-6 lg:p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <h2 className="text-2xl lg:text-3xl font-bold text-foreground">{user.name}</h2>
                    <VerificationBadge isVerified={user.isMatchmakerVerified} />
                  </div>
                  <div className="flex items-center text-muted-foreground">
                    <MapPin className="h-4 w-4 mr-2 text-primary" />
                    <span className="font-medium">{user.city}</span>
                  </div>
                </div>
                <Badge variant="secondary" className="text-lg px-4 py-2 rounded-xl font-semibold bg-primary/10 text-primary border border-primary/20">
                  {user.age}
                </Badge>
              </div>

              {/* Faith / intention chips – above bio, same style as Interests; height with gender */}
              {(user.gender || user.height || user.prayerFrequency || user.maritalStatus || user.sexWithinMarriageOnly != null || (user.preferences && user.preferences.marriageTimelineYears != null)) && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {user.gender && (
                      <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                        {user.gender}
                      </Badge>
                    )}
                    {user.height && (
                      <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                        {user.height}
                      </Badge>
                    )}
                    {user.prayerFrequency && (
                      <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                        Prays · {user.prayerFrequency}
                      </Badge>
                    )}
                    {user.maritalStatus && (
                      <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                        {user.maritalStatus}
                      </Badge>
                    )}
                    {user.sexWithinMarriageOnly === true && (
                      <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                        Values Chastity
                      </Badge>
                    )}
                  </div>
                  {user.preferences?.marriageTimelineYears != null && (
                    <MarriageTimelineVisual value={user.preferences.marriageTimelineYears} />
                  )}
                </div>
              )}
            </div>

            {/* Bio – separate card, italic for a conversational feel */}
            {user.bio && (
              <div className="modern-card p-6 lg:p-8">
                <p className="text-foreground text-base leading-relaxed italic">
                  {user.bio}
                </p>
              </div>
            )}

            {/* More about you – chips from optional profile fields (height is in first block) */}
            {(user.spirituality || user.convertToFaith === true || user.openToLongDistance === true ||
              (user.educationLevel && user.educationLevel.length > 0) || user.education || user.profession || user.occupation ||
              (user.personalityTraits && user.personalityTraits.length > 0) || user.politicalViews ||
              user.relationshipStatus || user.lookingFor ||
              user.drinksAlcohol != null || user.smokes != null || user.hasChildren != null) && (
              <div className="modern-card p-6 lg:p-8">
                <h3 className="text-xl font-bold text-foreground mb-4 flex items-center">
                  <div className="w-1 h-6 bg-gradient-to-b from-primary to-secondary rounded-full mr-3"></div>
                  More about you
                </h3>
                <div className="flex flex-wrap gap-2">
                  {user.spirituality && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      {user.spirituality}
                    </Badge>
                  )}
                  {user.convertToFaith === true && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      Convert to the faith
                    </Badge>
                  )}
                  {user.openToLongDistance === true && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      Open to long-distance
                    </Badge>
                  )}
                  {user.educationLevel?.map((level, i) => (
                    <Badge key={i} variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      {level}
                    </Badge>
                  ))}
                  {!user.educationLevel?.length && user.education && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      {user.education}
                    </Badge>
                  )}
                  {user.profession && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      {user.profession}
                    </Badge>
                  )}
                  {!user.profession && user.occupation && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      {user.occupation}
                    </Badge>
                  )}
                  {user.relationshipStatus && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      {user.relationshipStatus}
                    </Badge>
                  )}
                  {user.lookingFor && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      {user.lookingFor}
                    </Badge>
                  )}
                  {user.personalityTraits?.map((trait, i) => (
                    <Badge key={i} variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      {trait}
                    </Badge>
                  ))}
                  {user.politicalViews && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      Political views · {user.politicalViews}
                    </Badge>
                  )}
                  {user.drinksAlcohol === true && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      Drinks alcohol
                    </Badge>
                  )}
                  {user.drinksAlcohol === false && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-muted-foreground/30 text-muted-foreground font-medium bg-muted/30">
                      Doesn&apos;t drink
                    </Badge>
                  )}
                  {user.smokes === true && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      Smokes
                    </Badge>
                  )}
                  {user.smokes === false && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-muted-foreground/30 text-muted-foreground font-medium bg-muted/30">
                      Non-smoker
                    </Badge>
                  )}
                  {user.hasChildren === true && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                      Has children
                    </Badge>
                  )}
                  {user.hasChildren === false && (
                    <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-muted-foreground/30 text-muted-foreground font-medium bg-muted/30">
                      No children
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {/* Hobbies */}
            {user.hobbies && user.hobbies.length > 0 && (
              <div className="modern-card p-6 lg:p-8">
                <h3 className="text-xl font-bold text-foreground mb-4 flex items-center">
                  <div className="w-1 h-6 bg-gradient-to-b from-primary to-secondary rounded-full mr-3"></div>
                  Hobbies & Interests
                </h3>
                <div className="flex flex-wrap gap-2">
                  {user.hobbies.map((hobby, index) => (
                    <Badge 
                      key={index} 
                      variant="outline" 
                      className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium hover:bg-primary/5 transition-smooth"
                      style={{ animationDelay: `${index * 0.03}s` }}
                    >
                      {hobby}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Interests */}
            {user.interests && user.interests.length > 0 && (
              <div className="modern-card p-6 lg:p-8">
                <h3 className="text-xl font-bold text-foreground mb-4 flex items-center">
                  <div className="w-1 h-6 bg-gradient-to-b from-primary to-secondary rounded-full mr-3"></div>
                  Interests
                </h3>
                <div className="flex flex-wrap gap-2">
                  {user.interests.map((interest, index) => (
                    <Badge 
                      key={index} 
                      variant="outline" 
                      className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium hover:bg-primary/5 transition-smooth"
                      style={{ animationDelay: `${index * 0.03}s` }}
                    >
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Lifestyle */}
            {user.lifestyle && user.lifestyle.length > 0 && (
              <div className="modern-card p-6 lg:p-8">
                <h3 className="text-xl font-bold text-foreground mb-4 flex items-center">
                  <div className="w-1 h-6 bg-gradient-to-b from-primary to-secondary rounded-full mr-3"></div>
                  Lifestyle
                </h3>
                <div className="space-y-3 overflow-hidden">
                  {user.lifestyle.map((item, index) => (
                    <div key={index} className="flex items-start gap-3 text-foreground animate-fade-in-up min-w-0" style={{ animationDelay: `${index * 0.05}s` }}>
                      <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <svg className="w-3 h-3 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <span className="font-medium break-words min-w-0">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Personality */}
            {user.personality && user.personality.length > 0 && (
              <div className="modern-card p-6 lg:p-8">
                <h3 className="text-xl font-bold text-foreground mb-4 flex items-center">
                  <div className="w-1 h-6 bg-gradient-to-b from-primary to-secondary rounded-full mr-3"></div>
                  Personality
                </h3>
                <div className="flex flex-wrap gap-2">
                  {user.personality.map((trait, index) => (
                    <Badge 
                      key={index} 
                      variant="outline" 
                      className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium hover:bg-primary/5 transition-smooth"
                      style={{ animationDelay: `${index * 0.03}s` }}
                    >
                      {trait}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Fun Facts */}
            {user.funFacts && user.funFacts.length > 0 && (
              <div className="modern-card p-6 lg:p-8">
                <h3 className="text-xl font-bold text-foreground mb-4 flex items-center">
                  <div className="w-1 h-6 bg-gradient-to-b from-primary to-secondary rounded-full mr-3"></div>
                  Fun Facts
                </h3>
                <div className="space-y-3 overflow-hidden">
                  {user.funFacts.map((fact, index) => (
                    <div key={index} className="flex items-start gap-3 text-foreground animate-fade-in-up min-w-0" style={{ animationDelay: `${index * 0.05}s` }}>
                      <span className="text-primary font-bold mt-1 text-lg shrink-0">•</span>
                      <span className="font-medium leading-relaxed break-words min-w-0">{fact}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Deal Breakers */}
            {user.dealBreakers && user.dealBreakers.length > 0 && (
              <div className="modern-card p-6 lg:p-8 border-destructive/20">
                <h3 className="text-xl font-bold text-foreground mb-4 flex items-center">
                  <div className="w-1 h-6 bg-gradient-to-b from-destructive to-red-600 rounded-full mr-3"></div>
                  Deal Breakers
                </h3>
                <div className="space-y-3 overflow-hidden">
                  {user.dealBreakers.map((breaker, index) => (
                    <div key={index} className="flex items-start gap-3 text-foreground animate-fade-in-up min-w-0" style={{ animationDelay: `${index * 0.05}s` }}>
                      <div className="w-5 h-5 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <svg className="w-3 h-3 text-destructive" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <span className="font-medium break-words min-w-0">{breaker}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
};

export default UserProfile;
