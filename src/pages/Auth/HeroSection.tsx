import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import SignInCard from './SignInCard';
import heroBg from '@/assets/hero-bg.jpg';

const HeroSection: React.FC = () => {
  return (
    <section className="relative min-h-screen overflow-hidden">
      {/* Background image with overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroBg})` }}
      >
        <div className="absolute inset-0 gradient-hero opacity-[0.85]" />
      </div>

      {/* Floating decorative hearts */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <Heart className="absolute top-20 left-[10%] text-primary/10 animate-float" size={40} />
        <Heart className="absolute top-40 right-[15%] text-primary/8 animate-float [animation-delay:1s]" size={28} />
        <Heart className="absolute bottom-32 left-[20%] text-primary/6 animate-float [animation-delay:2s]" size={32} />
        <Heart className="absolute top-60 left-[60%] text-primary/5 animate-float [animation-delay:1.5s]" size={24} />
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation */}
        <nav className="flex items-center justify-between py-6 animate-fade-in">
          <Link to="/login" className="flex items-center gap-2">
            <span className="text-3xl" role="img" aria-label="hearts">💕</span>
            <span className="text-2xl font-bold text-primary font-display">FindMyRib</span>
          </Link>
          <div className="hidden sm:flex items-center gap-6 text-sm text-muted-foreground">
            <Link to="/#features" className="hover:text-primary transition-colors">Features</Link>
            <Link to="/about" className="hover:text-primary transition-colors">About</Link>
          </div>
        </nav>

        {/* Hero Content */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16 py-12 lg:py-20">
          {/* Left side - Branding */}
          <div className="flex-1 max-w-xl animate-fade-in [animation-delay:100ms] opacity-0">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-foreground">
              Find your{' '}
              <span className="text-gradient">perfect match</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-lg">
              FindMyRib helps you connect with people who share your values and
              interests. Sign in to continue your journey toward meaningful connections.
            </p>
          </div>

          {/* Right side - Sign In Card */}
          <div className="w-full lg:w-auto flex justify-center lg:justify-end">
            <SignInCard />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
