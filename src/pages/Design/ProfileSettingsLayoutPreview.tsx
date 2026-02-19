import React, { useState } from 'react';
import '../../styles/theme-tokens.css';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, Settings } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const THEMES = [
  { id: 'default', label: 'Default (current UI)' },
  { id: 'hyperpop-dark', label: 'Hyperpop Dark' },
  { id: 'neo-brutalist-pop', label: 'Neo-Brutalist Pop' },
  { id: 'cozy-bento', label: 'Cozy Bento' },
] as const;
type ThemeId = (typeof THEMES)[number]['id'];

type TabId = 'edit' | 'settings';

const ProfileSettingsLayoutPreview: React.FC = () => {
  const [tab, setTab] = useState<TabId>('edit');
  const [theme, setTheme] = useState<ThemeId>('default');

  return (
    <div
      className={theme === 'default' ? 'min-h-screen bg-background' : 'theme-preview-wrapper min-h-screen bg-background'}
      data-theme={theme === 'default' ? undefined : theme}
      style={{ background: 'linear-gradient(to bottom, hsl(var(--background)), hsl(var(--muted)))' }}
    >
      <div className="border-b border-border bg-card/95 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 py-3">
          <p className="text-sm text-muted-foreground">Sample layout — not applied to main app. Theme applies to this page only.</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4 lg:p-6">
        <div className="flex flex-col md:flex-row gap-6 lg:gap-8">
          {/* Vertical column: profile pic + name, then Edit Profile / Settings */}
          <nav className="md:w-48 shrink-0 flex flex-col gap-4">
            <div className="flex flex-col items-center md:items-start gap-3 pb-4 md:pb-0 md:border-b md:border-border md:mb-2">
              <Avatar className="h-20 w-20 lg:h-24 lg:w-24 rounded-full ring-2 ring-primary/20 shrink-0">
                <AvatarFallback className="rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground text-2xl lg:text-3xl font-bold">
                  S
                </AvatarFallback>
              </Avatar>
              <h1 className="text-xl lg:text-2xl font-bold text-foreground truncate w-full text-center md:text-left">Sample User</h1>
            </div>
            <ul className="flex flex-row md:flex-col gap-1 p-1 rounded-xl bg-muted/50 md:bg-muted/30 border border-border md:border-0">
              <li>
                <button
                  type="button"
                  onClick={() => setTab('edit')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors ${
                    tab === 'edit'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-foreground hover:bg-muted'
                  }`}
                >
                  <User className="h-5 w-5 shrink-0" />
                  Edit Profile
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors ${
                    tab === 'settings'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-foreground hover:bg-muted'
                  }`}
                >
                  <Settings className="h-5 w-5 shrink-0" />
                  Settings
                </button>
              </li>
            </ul>
          </nav>

          {/* Content area */}
          <main className="flex-1 min-w-0">
            {tab === 'edit' && (
              <div className="modern-card p-6 lg:p-8 animate-fade-in-up">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="first" className="text-foreground">First name</Label>
                      <Input id="first" placeholder="First name" className="rounded-xl border-border" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="last" className="text-foreground">Last name</Label>
                      <Input id="last" placeholder="Last name" className="rounded-xl border-border" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bio" className="text-foreground">Bio</Label>
                    <Input id="bio" placeholder="Tell us about yourself" className="rounded-xl border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city" className="text-foreground">City</Label>
                    <Input id="city" placeholder="City" className="rounded-xl border-border" />
                  </div>
                  <div className="pt-4">
                    <Button className="rounded-xl">Save changes (sample)</Button>
                  </div>
                </div>
              </div>
            )}

            {tab === 'settings' && (
              <div className="modern-card p-6 lg:p-8 animate-fade-in-up">
                <h2 className="text-xl font-bold text-foreground mb-2">Settings</h2>
                <p className="text-muted-foreground text-sm mb-6">Appearance and preferences.</p>

                <div className="space-y-4">
                  <div>
                    <Label className="text-foreground font-medium block mb-3">Theme</Label>
                    <p className="text-sm text-muted-foreground mb-3">
                      Choose a theme for the UI. In this sample, it applies only to this page.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {THEMES.map((t) => (
                        <Button
                          key={t.id}
                          variant={theme === t.id ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setTheme(t.id)}
                          className="rounded-xl"
                        >
                          {t.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettingsLayoutPreview;
