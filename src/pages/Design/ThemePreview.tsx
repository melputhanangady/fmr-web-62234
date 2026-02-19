import React, { useState } from 'react';
import '../../styles/theme-tokens.css';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Heart, MapPin, Users } from 'lucide-react';
import ProfileCard from '../../components/ProfileCard/ProfileCard';
import type { User } from '../../types';

const THEMES = [
  { id: 'hyperpop-dark', label: 'Hyperpop Dark' },
  { id: 'neo-brutalist-pop', label: 'Neo-Brutalist Pop' },
  { id: 'cozy-bento', label: 'Cozy Bento' },
] as const;
type ThemeId = (typeof THEMES)[number]['id'];

const MOCK_USER: User = {
  name: 'Alex Rivera',
  age: 28,
  city: 'San Francisco',
  bio: 'Love hiking and coffee. Looking for someone who values faith and family.',
  photos: [],
  interests: ['Travel', 'Music', 'Photography'],
  preferences: {
    minAge: 24,
    maxAge: 34,
    interestedIn: 'women',
    cities: ['San Francisco'],
    marriageTimelineYears: 2,
  },
  likedUsers: [],
  passedUsers: [],
  matches: [],
  role: 'regular',
  gender: 'Man',
  height: "5'10\"",
  prayerFrequency: 'Daily',
  maritalStatus: 'Single',
  sexWithinMarriageOnly: true,
  educationLevel: ["Bachelor's"],
  profession: 'Software Engineer',
  politicalViews: 'Moderate',
};

const MOCK_LIKED = [
  { id: '1', name: 'Jordan Lee', age: 26, city: 'Oakland', bio: 'Artist and yoga enthusiast.', interests: ['Art', 'Yoga'], photos: [] },
  { id: '2', name: 'Sam Taylor', age: 29, city: 'Berkeley', bio: 'Teacher who loves the outdoors.', interests: ['Hiking', 'Books'], photos: [] },
];

const ThemePreview: React.FC = () => {
  const [theme, setTheme] = useState<ThemeId>('cozy-bento');

  return (
    <div
      className="theme-preview-wrapper min-h-screen bg-background"
      data-theme={theme}
      style={{ background: 'linear-gradient(to bottom, hsl(var(--background)), hsl(var(--muted)))' }}
    >
      <div className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center gap-4">
          <span className="text-sm font-medium text-muted-foreground">Theme:</span>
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
          <span className="text-xs text-muted-foreground ml-auto">Sample only — not applied to main app</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-4 lg:p-6 space-y-12">
        {/* 1) Sample User Profile */}
        <section>
          <h2 className="text-2xl font-bold text-foreground mb-4 border-b border-border pb-2">Sample: User Profile</h2>
          <div className="max-w-2xl space-y-6">
            <div className="modern-card p-6 lg:p-8">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-2xl font-bold text-foreground">Alex Rivera</h3>
                  <div className="flex items-center text-muted-foreground mt-1">
                    <MapPin className="h-4 w-4 mr-2 text-primary" />
                    <span className="font-medium">San Francisco</span>
                  </div>
                </div>
                <Badge variant="secondary" className="text-lg px-4 py-2 rounded-xl font-semibold bg-primary/10 text-primary border border-primary/20">
                  28
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">Man</Badge>
                <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">5&apos;10&quot;</Badge>
                <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">Prays · Daily</Badge>
                <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">Single</Badge>
                <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">Values Chastity</Badge>
              </div>
            </div>
            <div className="modern-card p-6 lg:p-8">
              <p className="text-foreground text-base leading-relaxed italic">
                Love hiking and coffee. Looking for someone who values faith and family.
              </p>
            </div>
            <div className="modern-card p-6 lg:p-8">
              <h3 className="text-xl font-bold text-foreground mb-4 flex items-center">
                <div className="w-1 h-6 bg-gradient-to-b from-primary to-secondary rounded-full mr-3" />
                More about you
              </h3>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">Bachelor&apos;s</Badge>
                <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">Software Engineer</Badge>
                <Badge variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">Political views · Moderate</Badge>
              </div>
            </div>
            <div className="modern-card p-6 lg:p-8">
              <h3 className="text-xl font-bold text-foreground mb-4">Interests</h3>
              <div className="flex flex-wrap gap-2">
                {['Travel', 'Music', 'Photography'].map((i) => (
                  <Badge key={i} variant="outline" className="text-sm px-3 py-1.5 rounded-xl border-primary/30 text-foreground font-medium bg-primary/5">
                    {i}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2) Sample Discover */}
        <section>
          <h2 className="text-2xl font-bold text-foreground mb-4 border-b border-border pb-2">Sample: Discover</h2>
          <div className="max-w-md mx-auto">
            <ProfileCard
              user={MOCK_USER}
              onLike={() => {}}
              onPass={() => {}}
              loading={false}
            />
          </div>
        </section>

        {/* 3) Sample Profile Settings */}
        <section>
          <h2 className="text-2xl font-bold text-foreground mb-4 border-b border-border pb-2">Sample: Profile Settings</h2>
          <div className="max-w-xl space-y-6">
            <div className="modern-card p-6 lg:p-8 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-foreground font-medium">Name</Label>
                <Input id="name" placeholder="Your name" className="rounded-xl border-border bg-background" defaultValue="Alex Rivera" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio" className="text-foreground font-medium">Bio</Label>
                <Input id="bio" placeholder="Tell us about yourself" className="rounded-xl border-border bg-background" defaultValue="Love hiking and coffee." />
              </div>
              <div className="space-y-2">
                <Label className="text-foreground font-medium">Marital status</Label>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="rounded-xl">Single</Button>
                  <Button variant="ghost" size="sm" className="rounded-xl">Married</Button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <Label className="text-foreground font-medium">Values chastity</Label>
                <Button variant="outline" size="sm" className="rounded-xl">Yes</Button>
              </div>
            </div>
          </div>
        </section>

        {/* 4) Sample Likes List */}
        <section>
          <h2 className="text-2xl font-bold text-foreground mb-4 border-b border-border pb-2">Sample: Likes List</h2>
          <div className="space-y-6">
            <div className="modern-card p-6 mb-6">
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-md">
                  <Heart className="h-6 w-6 text-primary-foreground fill-current" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-foreground">Your Likes</h3>
                  <p className="text-muted-foreground text-base">People you&apos;ve liked but haven&apos;t matched with yet</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-muted">
                  <Users className="h-4 w-4 text-primary" />
                  <span className="font-medium">2 liked profiles</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {MOCK_LIKED.map((user) => (
                <Card key={user.id} className="overflow-hidden border border-border">
                  <div className="relative h-48 bg-muted">
                    <div className="w-full h-full flex items-center justify-center">
                      <Avatar className="h-16 w-16 ring-4 ring-primary/20">
                        <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-primary-foreground text-xl font-bold">
                          {user.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    <div className="absolute top-3 right-3">
                      <Badge className="bg-background/90 backdrop-blur-sm text-foreground border border-border">
                        {user.age}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="p-5">
                    <h4 className="font-bold text-lg text-foreground mb-1">{user.name}</h4>
                    <div className="flex items-center text-muted-foreground text-sm mb-2">
                      <MapPin className="h-4 w-4 mr-1.5 text-primary" />
                      <span>{user.city}</span>
                    </div>
                    <p className="text-foreground text-sm mb-4 line-clamp-2">{user.bio}</p>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {user.interests.map((i) => (
                        <Badge key={i} variant="outline" className="text-xs px-2 py-0.5 border-primary/30 text-foreground">
                          {i}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1 rounded-xl">View Profile</Button>
                      <Button variant="ghost" size="sm" className="rounded-xl text-muted-foreground hover:text-destructive">Remove</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ThemePreview;
