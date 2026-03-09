import React from 'react';
import {
  Search,
  Heart,
  User,
  Settings,
  SlidersHorizontal,
  UserPlus,
  UserX,
} from 'lucide-react';

/**
 * Suggested lucide-react icons for the main left-hand sidebar,
 * matching the style of Edit Profile (User) and Settings (Settings).
 * Review this page before applying to Sidebar.tsx and MobileNav.tsx.
 */

const SUGGESTED_NAV_ITEMS = [
  { path: '/discover', label: 'Discover', icon: Search, description: 'Search – magnifying glass, same style as Edit Profile / Settings' },
  { path: '/matches', label: 'Matches', icon: Heart, description: 'Heart – for matches (with badge for unread)' },
  { path: '/likes', label: 'Likes', icon: Heart, description: 'Heart – people you liked' },
  { path: '/liked-by', label: 'Liked By', icon: UserPlus, description: 'UserPlus – who liked you' },
  { path: '/passed', label: 'Passed', icon: UserX, description: 'UserX – profiles you passed on' },
  { path: '/preferences', label: 'Preferences', icon: SlidersHorizontal, description: 'SlidersHorizontal – preference filters (Settings used in Profile sub-nav)' },
  { path: '/profile', label: 'Profile', icon: User, description: 'User – same as Edit Profile' },
];

const REFERENCE_ICONS = [
  { label: 'Edit Profile (reference)', icon: User },
  { label: 'Settings (reference)', icon: Settings },
];

const SidebarIconsPreview: React.FC = () => {
  return (
    <div className="min-h-screen bg-background p-6 lg:p-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="border-b border-border pb-4">
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">Sidebar icon suggestions</h1>
          <p className="text-muted-foreground mt-2">
            Lucide-react icons (same family as Edit Profile and Settings). Sample only — not applied to main app until you approve.
          </p>
        </div>

        {/* Reference: icons used in Profile sub-nav */}
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-3">Reference (Edit Profile & Settings)</h2>
          <div className="flex flex-wrap gap-4">
            {REFERENCE_ICONS.map(({ label, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-card"
              >
                <Icon className="h-5 w-5 text-foreground shrink-0" />
                <span className="text-sm font-medium text-foreground">{label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Suggested sidebar icons */}
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-3">Suggested icons for main sidebar</h2>
          <ul className="space-y-2">
            {SUGGESTED_NAV_ITEMS.map(({ path, label, icon: Icon, description }) => (
              <li
                key={path}
                className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-muted shrink-0">
                  <Icon className="h-5 w-5 text-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-foreground">{label}</div>
                  <div className="text-sm text-muted-foreground">{description}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Sidebar-style preview */}
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-3">Preview (sidebar style)</h2>
          <div className="rounded-xl border border-border bg-card/50 p-4 w-64">
            <nav className="space-y-1">
              {SUGGESTED_NAV_ITEMS.map(({ label, icon: Icon }, index) => (
                <div
                  key={label}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg ${
                    index === 1 ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="text-sm font-medium">{label}</span>
                </div>
              ))}
            </nav>
          </div>
        </section>
      </div>
    </div>
  );
};

export default SidebarIconsPreview;
