import React from 'react';
import { Link } from 'react-router-dom';
import ProfileCard from '../../components/ProfileCard/ProfileCard';
import { getDemoUsers } from '../../utils/demoUsers';

type PaletteVars = Record<string, string>;

const PALETTES: { name: string; description: string; vars: PaletteVars }[] = [
  {
    name: 'Vivid Coral & Teal',
    description: 'Bold warm + cool. Energetic, modern.',
    vars: {
      '--primary': '12 85% 55%',
      '--primary-foreground': '0 0% 100%',
      '--primary-glow': '12 95% 65%',
      '--secondary': '175 70% 42%',
      '--secondary-foreground': '0 0% 100%',
      '--accent': '45 95% 55%',
      '--accent-foreground': '30 20% 15%',
      '--background': '30 35% 96%',
      '--foreground': '30 20% 15%',
      '--muted': '175 25% 92%',
      '--muted-foreground': '30 15% 45%',
      '--border': '30 20% 88%',
      '--card': '30 20% 99%',
      '--card-foreground': '30 20% 15%',
      '--gradient-romantic': 'linear-gradient(135deg, hsl(12 85% 55%) 0%, hsl(175 70% 42%) 100%)',
      '--gradient-subtle': 'linear-gradient(180deg, hsl(30 35% 96%) 0%, hsl(12 30% 94%) 40%, hsl(175 28% 92%) 100%)',
    },
  },
  {
    name: 'Electric Pink & Purple',
    description: 'Y2K / retro-futuristic. Playful, confident.',
    vars: {
      '--primary': '330 90% 55%',
      '--primary-foreground': '0 0% 100%',
      '--primary-glow': '330 95% 65%',
      '--secondary': '270 75% 60%',
      '--secondary-foreground': '0 0% 100%',
      '--accent': '280 80% 70%',
      '--accent-foreground': '270 25% 10%',
      '--background': '330 30% 96%',
      '--foreground': '270 25% 15%',
      '--muted': '270 25% 92%',
      '--muted-foreground': '270 15% 45%',
      '--border': '330 20% 88%',
      '--card': '330 25% 99%',
      '--card-foreground': '270 25% 15%',
      '--gradient-romantic': 'linear-gradient(135deg, hsl(330 90% 55%) 0%, hsl(270 75% 60%) 100%)',
      '--gradient-subtle': 'linear-gradient(180deg, hsl(330 30% 96%) 0%, hsl(330 25% 94%) 35%, hsl(270 28% 92%) 100%)',
    },
  },
  {
    name: 'Sunset Gradient',
    description: 'Warm, optimistic. Bittersweet to gold.',
    vars: {
      '--primary': '350 82% 58%',
      '--primary-foreground': '0 0% 100%',
      '--primary-glow': '350 90% 65%',
      '--secondary': '25 95% 62%',
      '--secondary-foreground': '25 30% 15%',
      '--accent': '40 98% 58%',
      '--accent-foreground': '35 30% 15%',
      '--background': '35 40% 96%',
      '--foreground': '35 25% 15%',
      '--muted': '25 35% 92%',
      '--muted-foreground': '35 15% 45%',
      '--border': '35 25% 88%',
      '--card': '35 30% 99%',
      '--card-foreground': '35 25% 15%',
      '--gradient-romantic': 'linear-gradient(135deg, hsl(350 82% 58%) 0%, hsl(25 95% 62%) 50%, hsl(40 98% 58%) 100%)',
      '--gradient-subtle': 'linear-gradient(180deg, hsl(35 40% 96%) 0%, hsl(25 35% 94%) 45%, hsl(40 30% 92%) 100%)',
    },
  },
  {
    name: 'Mint & Berry',
    description: 'Fresh, approachable bold. Berry + teal-mint.',
    vars: {
      '--primary': '335 75% 55%',
      '--primary-foreground': '0 0% 100%',
      '--primary-glow': '335 80% 62%',
      '--secondary': '165 45% 45%',
      '--secondary-foreground': '0 0% 100%',
      '--accent': '15 90% 68%',
      '--accent-foreground': '330 20% 15%',
      '--background': '330 28% 96%',
      '--foreground': '330 20% 15%',
      '--muted': '165 28% 92%',
      '--muted-foreground': '330 15% 45%',
      '--border': '330 22% 88%',
      '--card': '330 25% 99%',
      '--card-foreground': '330 20% 15%',
      '--gradient-romantic': 'linear-gradient(135deg, hsl(335 75% 55%) 0%, hsl(165 45% 45%) 100%)',
      '--gradient-subtle': 'linear-gradient(180deg, hsl(330 28% 96%) 0%, hsl(335 22% 94%) 40%, hsl(165 25% 92%) 100%)',
    },
  },
];

const sampleUser = getDemoUsers()[0];

const PalettePreview: React.FC = () => {
  return (
    <div className="min-h-screen bg-muted/30 p-6 pb-16">
      <div className="max-w-4xl mx-auto mb-10">
        <h1 className="text-3xl font-bold text-foreground mb-2">Color palette preview</h1>
        <p className="text-muted-foreground mb-4">
          Discover page + sample card with each palette. No main CSS files are changed; pick one and we’ll apply it.
        </p>
        <Link to="/login" className="text-primary font-semibold hover:underline">
          Back to app
        </Link>
      </div>

      <div className="space-y-16">
        {PALETTES.map((palette) => (
          <section key={palette.name}>
            <div
              className="rounded-2xl border-2 border-border overflow-hidden bg-card shadow-lg"
              style={palette.vars as React.CSSProperties}
            >
              <div className="p-4 border-b border-border bg-muted/50">
                <h2 className="text-xl font-bold text-foreground">{palette.name}</h2>
                <p className="text-sm text-muted-foreground">{palette.description}</p>
              </div>
              <div className="p-6 gradient-subtle min-h-[520px]">
                <div className="max-w-md mx-auto">
                  <div className="text-center mb-6">
                    <h3 className="text-2xl font-bold text-foreground mb-1">Discover</h3>
                    <p className="text-muted-foreground">1 of 1 profile</p>
                  </div>
                  <div className="relative w-full" style={{ maxWidth: '28rem', margin: '0 auto' }}>
                    <ProfileCard
                      user={sampleUser}
                      onLike={() => {}}
                      onPass={() => {}}
                      loading={false}
                      onExpand={() => {}}
                      isPassed={false}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

export default PalettePreview;
