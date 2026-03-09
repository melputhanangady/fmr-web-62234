import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Heart, UserPlus, UserX, SlidersHorizontal, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUnreadMessages } from '../../hooks/useUnreadMessages';

const Sidebar: React.FC = () => {
  const location = useLocation();
  const unreadCount = useUnreadMessages();

  const navItems = [
    { path: '/discover', label: 'Discover', Icon: Search, tourId: 'discover' },
    { path: '/matches', label: 'Matches', Icon: Heart, showBadge: true, tourId: 'matches' },
    { path: '/likes', label: 'Likes', Icon: Heart, tourId: 'likes' },
    { path: '/liked-by', label: 'Liked By', Icon: UserPlus },
    { path: '/passed', label: 'Passed', Icon: UserX },
    { path: '/preferences', label: 'Preferences', Icon: SlidersHorizontal, tourId: 'preferences' },
    { path: '/profile', label: 'Profile', Icon: User, tourId: 'profile' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <aside className="fixed left-0 top-14 h-[calc(100vh-3.5rem)] w-64 bg-background/95 backdrop-blur-md border-r border-border z-40 hidden lg:block shadow-modern animate-slide-in-left">
      {/* Navigation Items */}
      <nav className="p-4 pt-6 space-y-1.5">
        {navItems.map((item, index) => (
          <div key={item.path} className="nav-item-modern" style={{ animationDelay: `${index * 0.05}s` }}>
            <Button
              asChild
              variant={isActive(item.path) ? "default" : "ghost"}
              className={cn(
                "w-full justify-start h-12 px-4 relative transition-smooth rounded-xl",
                isActive(item.path) 
                  ? "bg-primary text-primary-foreground shadow-primary hover:shadow-primary hover:scale-[1.02]" 
                  : "hover:bg-muted hover:text-foreground",
                "focus-visible-modern"
              )}
            >
              <Link to={item.path} className="flex items-center w-full" data-tour={item.tourId ?? undefined}>
                <item.Icon className={cn(
                  "h-5 w-5 shrink-0 mr-3 transition-transform duration-300",
                  isActive(item.path) && "scale-110"
                )} />
                <span className="font-medium">{item.label}</span>
                {item.showBadge && unreadCount > 0 && (
                  <span className="badge-unread absolute -top-1 -right-1 text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold shadow-modern animate-scale-in">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
                {/* Active Indicator */}
                {isActive(item.path) && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-primary-foreground rounded-full animate-scale-in"></div>
                )}
              </Link>
            </Button>
          </div>
        ))}
      </nav>
      
      {/* Footer decoration */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-secondary to-primary opacity-20"></div>
    </aside>
  );
};

export default Sidebar;
