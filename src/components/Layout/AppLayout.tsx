import React, { useState, useEffect } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import OnboardingTour, { type TourStep } from '@/components/OnboardingTour/OnboardingTour';
import { Compass, SlidersHorizontal, User, Heart, MessageCircle } from 'lucide-react';
import { APP_TOUR_STORAGE_KEY } from '@/constants/appTour';

const APP_TOUR_STEPS: TourStep[] = [
  {
    id: 'discover',
    targetSelector: '[data-tour="discover"]',
    mobileTargetSelector: 'nav.fixed.bottom-0 [data-tour="discover"]',
    title: 'Discover profiles',
    description:
      "Swipe through profile cards and tap Like when you're interested or Pass to move on. You can open a profile to see more details and photos.",
    icon: Compass,
  },
  {
    id: 'preferences',
    targetSelector: '[data-tour="preferences"]',
    mobileTargetSelector: 'nav.fixed.bottom-0 [data-tour="preferences"]',
    title: 'Update preferences',
    description:
      "Set your match preferences here: age range, location, and when you'd like to get married. Better preferences help us show you more relevant profiles.",
    icon: SlidersHorizontal,
  },
  {
    id: 'profile',
    targetSelector: '[data-tour="profile"]',
    mobileTargetSelector: 'nav.fixed.bottom-0 [data-tour="profile"]',
    title: 'Add details to your profile',
    description:
      'Add a bio, interests, and more so others can get to know you. A complete profile gets more likes and better matches.',
    icon: User,
  },
  {
    id: 'likes',
    targetSelector: '[data-tour="likes"]',
    mobileTargetSelector: 'nav.fixed.bottom-0 [data-tour="likes"]',
    title: 'See who you liked',
    description:
      "Your Likes list shows everyone you've liked. From here you can view their profile again or remove a like.",
    icon: Heart,
  },
  {
    id: 'matches',
    targetSelector: '[data-tour="matches"]',
    mobileTargetSelector: 'nav.fixed.bottom-0 [data-tour="matches"]',
    title: 'Matches & messages',
    description:
      "When someone you liked likes you back, it's a match! Come here to see your matches and start a conversation.",
    icon: MessageCircle,
  },
];

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    const completed = localStorage.getItem(APP_TOUR_STORAGE_KEY);
    if (completed !== 'true') {
      const t = setTimeout(() => setTourOpen(true), 600);
      return () => clearTimeout(t);
    }
  }, []);

  const closeTour = () => {
    setTourOpen(false);
    localStorage.setItem(APP_TOUR_STORAGE_KEY, 'true');
  };

  useEffect(() => {
    const onRequestTour = () => setTourOpen(true);
    window.addEventListener('app-tour-request', onRequestTour);
    return () => window.removeEventListener('app-tour-request', onRequestTour);
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <div className="flex flex-1 relative">
        <Sidebar />
        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-6 lg:ml-64">
          {children}
        </main>
      </div>
      <MobileNav />
      <OnboardingTour
        steps={APP_TOUR_STEPS}
        open={tourOpen}
        onClose={closeTour}
        onComplete={closeTour}
      />
    </div>
  );
};

export default AppLayout;
