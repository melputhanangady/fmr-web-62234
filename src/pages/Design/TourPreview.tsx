/**
 * Sample page for the onboarding tour: mock app layout with highlighted sections.
 * Visit /tour-preview to try the tour. No auth required.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  SlidersHorizontal,
  User,
  Heart,
  MessageCircle,
  MapPin,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import OnboardingTour, { type TourStep } from '@/components/OnboardingTour/OnboardingTour';

const TOUR_STEPS: TourStep[] = [
  {
    id: 'discover',
    targetSelector: '#tour-discover',
    title: 'Discover profiles',
    description:
      'Swipe through profile cards and tap Like when you’re interested or Pass to move on. You can open a profile to see more details and photos.',
    icon: Compass,
  },
  {
    id: 'preferences',
    targetSelector: '#tour-preferences',
    title: 'Update preferences',
    description:
      'Set your match preferences here: age range, location, and when you’d like to get married. Better preferences help us show you more relevant profiles.',
    icon: SlidersHorizontal,
  },
  {
    id: 'profile',
    targetSelector: '#tour-profile',
    title: 'Add details to your profile',
    description:
      'Add a bio, interests, and more so others can get to know you. A complete profile gets more likes and better matches.',
    icon: User,
  },
  {
    id: 'likes',
    targetSelector: '#tour-likes',
    title: 'See who you liked',
    description:
      'Your Likes list shows everyone you’ve liked. From here you can view their profile again or remove a like.',
    icon: Heart,
  },
  {
    id: 'matches',
    targetSelector: '#tour-matches',
    title: 'Matches & messages',
    description:
      'When someone you liked likes you back, it’s a match! Come here to see your matches and start a conversation.',
    icon: MessageCircle,
  },
];

const TourPreview: React.FC = () => {
  const [tourOpen, setTourOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-xl font-semibold text-foreground">App tour (sample)</h1>
          <div className="flex items-center gap-2">
            <Button onClick={() => setTourOpen(true)} className="rounded-xl">
              Start app tour
            </Button>
            <Button variant="outline" asChild className="rounded-xl">
              <Link to="/theme-preview">Theme preview</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <p className="text-muted-foreground mb-8">
          This page mimics the main app layout so the tour can highlight each area. Click “Start app tour” to run the
          guided steps.
        </p>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Mock sidebar */}
          <aside className="lg:w-56 shrink-0 space-y-1">
            <nav className="rounded-xl border border-border bg-card p-2">
              {[
                { id: null, icon: Compass, label: 'Discover' },
                { id: 'tour-likes', icon: Heart, label: 'Likes' },
                { id: 'tour-matches', icon: MessageCircle, label: 'Matches' },
                { id: null, icon: SlidersHorizontal, label: 'Preferences' },
                { id: null, icon: User, label: 'Profile' },
              ].map((item) => (
                <div
                  key={item.label}
                  id={item.id ?? undefined}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-foreground hover:bg-muted/80 transition-colors cursor-default"
                >
                  <item.icon className="h-5 w-5 text-primary" />
                  <span className="font-medium">{item.label}</span>
                </div>
              ))}
            </nav>
          </aside>

          {/* Mock main content: Discover + Preferences + Profile */}
          <div className="flex-1 space-y-8">
            {/* Discover section */}
            <section id="tour-discover" className="scroll-mt-4">
              <h2 className="text-lg font-semibold text-foreground mb-3">Discover</h2>
              <Card className="overflow-hidden max-w-sm">
                <div className="h-48 bg-muted flex items-center justify-center text-muted-foreground text-sm">
                  [Profile photo]
                </div>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-foreground">Sample profile</span>
                    <Badge variant="secondary">25</Badge>
                  </div>
                  <div className="flex items-center text-muted-foreground text-sm mb-2">
                    <MapPin className="h-4 w-4 mr-1" />
                    New York
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                    Short bio placeholder. Like or Pass to continue.
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1 rounded-xl">
                      Pass
                    </Button>
                    <Button size="sm" className="flex-1 rounded-xl">
                      Like
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Preferences section */}
            <section id="tour-preferences" className="scroll-mt-4">
              <h2 className="text-lg font-semibold text-foreground mb-3">Preferences</h2>
              <Card className="max-w-md">
                <CardContent className="p-4 space-y-4">
                  <div>
                    <label className="text-sm font-medium text-foreground">Age range</label>
                    <p className="text-sm text-muted-foreground">24 – 34</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Cities</label>
                    <p className="text-sm text-muted-foreground">San Francisco, Oakland</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Marriage timeline</label>
                    <p className="text-sm text-muted-foreground">Within 2 years</p>
                  </div>
                  <Button variant="outline" size="sm" className="rounded-xl">
                    Edit preferences
                  </Button>
                </CardContent>
              </Card>
            </section>

            {/* Profile section */}
            <section id="tour-profile" className="scroll-mt-4">
              <h2 className="text-lg font-semibold text-foreground mb-3">Your profile</h2>
              <Card className="max-w-md">
                <CardContent className="p-4 flex gap-4">
                  <div className="h-20 w-20 rounded-full bg-muted shrink-0 flex items-center justify-center text-muted-foreground text-xs">
                    Photo
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground">Your name</p>
                    <p className="text-sm text-muted-foreground mb-3">Bio, interests, and more.</p>
                    <Button variant="outline" size="sm" className="rounded-xl">
                      Edit profile
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Likes & Matches refs: already in sidebar, but tour steps point to sidebar items. So we need the sidebar items to have the ids. We have tour-likes and tour-matches on the sidebar nav items. Good. */}
          </div>
        </div>
      </main>

      <OnboardingTour
        steps={TOUR_STEPS}
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onComplete={() => setTourOpen(false)}
      />
    </div>
  );
};

export default TourPreview;
