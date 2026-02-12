import React from 'react';
import { Link } from 'react-router-dom';

const About: React.FC = () => {
  return (
    <div className="min-h-screen gradient-subtle flex flex-col">
      <div className="flex-1 max-w-2xl mx-auto px-4 py-12 text-foreground">
        <div className="flex items-center gap-3 mb-8">
          <span className="text-4xl">💕</span>
          <h1 className="text-2xl font-bold text-primary">FindMyRib</h1>
        </div>
        <h2 className="text-xl font-semibold mb-4">About us</h2>
        <p className="text-muted-foreground leading-relaxed mb-4">
          FindMyRib is a dating app focused on helping you find meaningful connections
          with people who share your values and interests. We believe in quality over
          quantity and aim to make the journey to finding your match a positive one.
        </p>
        <p className="text-muted-foreground leading-relaxed mb-8">
          Whether you&apos;re looking for a long-term relationship or someone to share
          experiences with, our platform is designed to put you in control while keeping
          your privacy and safety in mind.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center text-primary font-semibold hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
};

export default About;
