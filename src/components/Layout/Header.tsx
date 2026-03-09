import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { isDemoMode } from '../../utils/demoMode';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../config/firebase';
import NotificationIcon from '../NotificationIcon';

const Header: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [userName, setUserName] = useState<string>('');
  const [firstName, setFirstName] = useState<string>('');
  const [userPhoto, setUserPhoto] = useState<string>('');
  const [isAdminUser, setIsAdminUser] = useState<boolean>(false);
  const [isMatchMaker, setIsMatchMaker] = useState<boolean>(false);

  useEffect(() => {
    const applyUserData = (userData: Record<string, unknown> | null) => {
      if (!userData) {
        setUserName('');
        setFirstName('');
        setUserPhoto('');
        setIsAdminUser(false);
        setIsMatchMaker(false);
        return;
      }
      setUserName((userData.name as string) || 'User');
      setFirstName((userData.firstName as string) || (userData.name as string)?.split(' ')[0] || 'User');
      setUserPhoto((userData.photos as string[])?.[0] || '');
      setIsAdminUser(userData.role === 'admin');
      setIsMatchMaker(userData.role === 'matchmaker');
    };

    const fetchDemoUserData = () => {
      const demoProfile = localStorage.getItem('demo-user-profile');
      if (demoProfile) {
        try {
          applyUserData(JSON.parse(demoProfile));
        } catch {
          applyUserData(null);
        }
      } else {
        applyUserData(null);
      }
    };

    let unsubscribeFirestore: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        unsubscribeFirestore?.();
        unsubscribeFirestore = undefined;
        setUserName('');
        setFirstName('');
        setUserPhoto('');
        setIsAdminUser(false);
        setIsMatchMaker(false);
        return;
      }
      const userId = user.uid;
      if (isDemoMode()) {
        fetchDemoUserData();
        return;
      }
      // Subscribe to user document so name/photo updates when profile is saved
      unsubscribeFirestore = onSnapshot(doc(db, 'users', userId), (snap) => {
        if (snap.exists()) {
          applyUserData(snap.data());
        } else {
          applyUserData(null);
        }
      }, (err) => {
        console.error('Error subscribing to user data:', err);
        setUserName('User');
        setFirstName('User');
        setUserPhoto('');
      });
    });

    if (currentUser?.uid && isDemoMode()) {
      fetchDemoUserData();
    }

    const onProfileUpdated = () => {
      if (isDemoMode() && currentUser?.uid) fetchDemoUserData();
    };
    window.addEventListener('profile-updated', onProfileUpdated);

    return () => {
      unsubscribeAuth();
      unsubscribeFirestore?.();
      window.removeEventListener('profile-updated', onProfileUpdated);
    };
  }, [currentUser?.uid]);

  const handleLogout = async () => {
    try {
      await logout();
      setUserName(''); // Clear userName on logout
      setFirstName(''); // Clear firstName on logout
      setUserPhoto(''); // Clear userPhoto on logout
      toast({
        title: "Success",
        description: "Logged out successfully",
      });
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
      toast({
        title: "Error",
        description: "Failed to logout",
        variant: "destructive",
      });
    }
  };

  const handleProfileClick = () => {
    navigate('/profile');
  };

  const handleMatchesClick = () => {
    navigate('/matches');
  };

  const handleLikesClick = () => {
    navigate('/likes');
  };

  const handleAdminClick = () => {
    navigate('/admin/match-data');
  };

  const handleWaitlistClick = () => {
    navigate('/admin/waitlist');
  };

  return (
    <header className="bg-background/95 backdrop-blur-md border-b border-border px-4 sm:px-6 py-3 shadow-modern sticky top-0 z-50 animate-fade-in-down">
      <div className="flex justify-between items-center w-full">
        {/* App Logo and Name - Visible on all screen sizes */}
        <div className="flex items-center space-x-3 group cursor-pointer" onClick={() => navigate('/discover')}>
          <div className="text-2xl sm:text-3xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12">
            💕
          </div>
          <h1 className="text-base sm:text-lg font-bold text-primary animate-fade-in-right">
            FindMyRib
          </h1>
        </div>
        
        {/* Right side - Notification and User Profile */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Notification Icon */}
          <div className="animate-fade-in-left">
            <NotificationIcon />
          </div>
          
          {/* User Profile Dropdown */}
          <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              className="flex items-center space-x-2 sm:space-x-3 focus-visible-modern transition-smooth rounded-lg px-2 sm:px-3 hover:bg-primary/5 hover:text-foreground"
            >
              <Avatar className="w-8 h-8 sm:w-9 sm:h-9 ring-2 ring-offset-2 ring-offset-background ring-primary/20 hover:ring-primary/40 transition-smooth">
                {userPhoto ? (
                  <AvatarImage src={userPhoto} alt={firstName || 'User'} className="object-cover" />
                ) : null}
                <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-primary-foreground text-xs sm:text-sm font-semibold">
                  {firstName?.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="text-left hidden sm:block">
                <p className="text-sm font-semibold text-foreground">
                  {firstName || 'User'}
                </p>
                <p className="text-xs text-muted-foreground">Signed in</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent 
            align="end" 
            sideOffset={8}
            className="w-[calc(100vw-2rem)] sm:w-64 md:w-56 glass-card border-border shadow-modern-lg animate-scale-in mx-2 sm:mx-0"
          >
            <div className="px-4 py-3 sm:px-3 sm:py-2.5 border-b border-border/50">
              <p className="text-base sm:text-sm font-semibold text-foreground">{firstName || 'User'}</p>
              <p className="text-sm sm:text-xs text-muted-foreground mt-0.5">Signed in</p>
            </div>
            <div className="py-2 sm:py-1">
              {/* Hide Profile Settings for MatchMaker users */}
              {!isMatchMaker && (
                <DropdownMenuItem 
                  onClick={handleProfileClick}
                  className="transition-smooth hover:bg-primary/10 focus:bg-primary/10 active:bg-primary/20 cursor-pointer min-h-[44px] sm:min-h-[36px] px-4 sm:px-2 py-3 sm:py-1.5 text-base sm:text-sm rounded-lg sm:rounded-sm mx-2 sm:mx-0"
                >
                  <span className="text-lg sm:text-base mr-3 sm:mr-2">👤</span>
                  <span>Profile Settings</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem 
                onClick={handleMatchesClick}
                className="transition-smooth hover:bg-primary/10 focus:bg-primary/10 active:bg-primary/20 cursor-pointer min-h-[44px] sm:min-h-[36px] px-4 sm:px-2 py-3 sm:py-1.5 text-base sm:text-sm rounded-lg sm:rounded-sm mx-2 sm:mx-0"
              >
                <span className="text-lg sm:text-base mr-3 sm:mr-2">💕</span>
                <span>My Matches</span>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={handleLikesClick}
                className="transition-smooth hover:bg-primary/10 focus:bg-primary/10 active:bg-primary/20 cursor-pointer min-h-[44px] sm:min-h-[36px] px-4 sm:px-2 py-3 sm:py-1.5 text-base sm:text-sm rounded-lg sm:rounded-sm mx-2 sm:mx-0"
              >
                <span className="text-lg sm:text-base mr-3 sm:mr-2">❤️</span>
                <span>My Likes</span>
              </DropdownMenuItem>
              {isAdminUser && (
                <>
                  <DropdownMenuItem 
                    onClick={handleAdminClick}
                    className="transition-smooth hover:bg-primary/10 focus:bg-primary/10 active:bg-primary/20 cursor-pointer min-h-[44px] sm:min-h-[36px] px-4 sm:px-2 py-3 sm:py-1.5 text-base sm:text-sm rounded-lg sm:rounded-sm mx-2 sm:mx-0"
                  >
                    <span className="text-lg sm:text-base mr-3 sm:mr-2">📊</span>
                    <span>Match Data Collector</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={handleWaitlistClick}
                    className="transition-smooth hover:bg-primary/10 focus:bg-primary/10 active:bg-primary/20 cursor-pointer min-h-[44px] sm:min-h-[36px] px-4 sm:px-2 py-3 sm:py-1.5 text-base sm:text-sm rounded-lg sm:rounded-sm mx-2 sm:mx-0"
                  >
                    <span className="text-lg sm:text-base mr-3 sm:mr-2">📋</span>
                    <span>Waitlist</span>
                  </DropdownMenuItem>
                </>
              )}
              {isMatchMaker && (
                <>
                  <DropdownMenuItem 
                    onClick={() => navigate('/matchmaker/profile')}
                    className="transition-smooth hover:bg-primary/10 focus:bg-primary/10 active:bg-primary/20 cursor-pointer min-h-[44px] sm:min-h-[36px] px-4 sm:px-2 py-3 sm:py-1.5 text-base sm:text-sm rounded-lg sm:rounded-sm mx-2 sm:mx-0"
                  >
                    <span className="text-lg sm:text-base mr-3 sm:mr-2">🎯</span>
                    <span>MatchMaker Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => navigate('/matchmaker/bulk-upload')}
                    className="transition-smooth hover:bg-primary/10 focus:bg-primary/10 active:bg-primary/20 cursor-pointer min-h-[44px] sm:min-h-[36px] px-4 sm:px-2 py-3 sm:py-1.5 text-base sm:text-sm rounded-lg sm:rounded-sm mx-2 sm:mx-0"
                  >
                    <span className="text-lg sm:text-base mr-3 sm:mr-2">📤</span>
                    <span>Bulk Upload</span>
                  </DropdownMenuItem>
                </>
              )}
            </div>
            <div className="border-t border-border/50 py-2 sm:py-1">
              <DropdownMenuItem 
                onClick={handleLogout} 
                className="text-destructive hover:bg-destructive/10 focus:bg-destructive/10 active:bg-destructive/20 cursor-pointer transition-smooth min-h-[44px] sm:min-h-[36px] px-4 sm:px-2 py-3 sm:py-1.5 text-base sm:text-sm rounded-lg sm:rounded-sm mx-2 sm:mx-0 font-semibold sm:font-normal"
              >
                <span className="text-lg sm:text-base mr-3 sm:mr-2">🚪</span>
                <span>Logout</span>
              </DropdownMenuItem>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

export default Header;