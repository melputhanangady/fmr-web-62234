import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUnreadMessages } from '../../hooks/useUnreadMessages';

const MobileNav: React.FC = () => {
  const location = useLocation();
  const unreadCount = useUnreadMessages();

  const navItems = [
    { path: '/discover', label: 'Discover', icon: '🔍' },
    { path: '/matches', label: 'Matches', icon: '💕', showBadge: true },
    { path: '/likes', label: 'Likes', icon: '❤️' },
    { path: '/liked-by', label: 'Liked By', icon: '💖' },
    { path: '/passed', label: 'Passed', icon: '👎' },
    { path: '/preferences', label: 'Preferences', icon: '⚙️' },
    { path: '/profile', label: 'Profile', icon: '👤' }
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background border-t border-border z-50 lg:hidden">
      <div className="overflow-x-auto scrollbar-hide">
        <div className="flex min-w-max px-4 py-2 space-x-2">
          {navItems.map((item) => (
            <Button
              key={item.path}
              asChild
              variant={isActive(item.path) ? "default" : "ghost"}
              className={cn(
                "flex flex-col items-center py-2 px-3 h-auto min-w-[60px] flex-shrink-0 relative",
                isActive(item.path) && "bg-primary text-primary-foreground"
              )}
            >
              <Link to={item.path}>
                <span className="text-2xl mb-1">{item.icon}</span>
                <span className="text-xs font-medium">{item.label}</span>
                {item.showBadge && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center font-bold">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            </Button>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default MobileNav;

