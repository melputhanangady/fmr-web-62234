import React from 'react';
import { Link } from 'react-router-dom';
import HeroSection from './HeroSection';

const Login: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <HeroSection />

      {/* Footer: About Us, Contact Support */}
      <footer className="relative z-10 border-t border-border/60 bg-background/80 backdrop-blur-sm py-4 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-sm text-muted-foreground">
          <Link to="/about" className="hover:text-primary transition-colors">
            About us
          </Link>
          <span className="hidden sm:inline" aria-hidden>·</span>
          <Link to="/contact" className="hover:text-primary transition-colors">
            Contact support
          </Link>
          <span className="hidden sm:inline" aria-hidden>·</span>
          <Link to="/waitlist" className="hover:text-primary transition-colors">
            Join the waitlist
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default Login;
