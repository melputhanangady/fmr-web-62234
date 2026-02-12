/**
 * Preferences page – match preferences (age range, marriage timeline, cities).
 * "Interested in" is derived from user gender from profile.
 */

import React, { useState, useEffect } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../config/firebase';
import { isDemoMode } from '../../utils/demoMode';
import { useToast } from '@/hooks/use-toast';
import { validatePreferences } from '../../utils/validation';
import { cn } from '@/lib/utils';

const CITIES = [
  'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia',
  'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville',
  'Fort Worth', 'Columbus', 'Charlotte', 'San Francisco', 'Indianapolis',
  'Seattle', 'Denver', 'Washington', 'Boston', 'El Paso', 'Nashville',
  'Detroit', 'Oklahoma City', 'Portland', 'Las Vegas', 'Memphis', 'Louisville',
  'Miami',
];

const DEMO_PROFILE_KEY = 'demo-user-profile';

function interestedInFromGender(gender: string): 'men' | 'women' | 'both' {
  if (gender === 'Female') return 'men';
  if (gender === 'Male') return 'women';
  return 'both';
}

const defaultPreferences = {
  minAge: 18,
  maxAge: 35,
  interestedIn: 'both' as 'men' | 'women' | 'both',
  cities: [] as string[],
  marriageTimelineYears: 2 as number,
};

const MARRIAGE_TIMELINE_VALUES = [0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6];
function marriageTimelineLabel(value: number): string {
  if (value === 6) return '5 years or more';
  if (value === 0) return 'Within a year';
  return `${value} years`;
}

function normMarriageTimeline(v: unknown): number {
  if (typeof v !== 'number') return 2;
  if (v === 0.5) return 0;
  return MARRIAGE_TIMELINE_VALUES.includes(v) ? v : 2;
}

const PreferencesRevamp: React.FC = () => {
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const { currentUser } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!currentUser) {
      setInitialized(true);
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        let interestedIn: 'men' | 'women' | 'both' = 'both';
        let prefs = { ...defaultPreferences };

        if (isDemoMode()) {
          const raw = localStorage.getItem(DEMO_PROFILE_KEY);
          if (raw) {
            const data = JSON.parse(raw);
            if (data?.gender) interestedIn = interestedInFromGender(data.gender);
            if (data?.preferences && typeof data.preferences.minAge === 'number' && typeof data.preferences.maxAge === 'number') {
              prefs = {
                minAge: data.preferences.minAge,
                maxAge: data.preferences.maxAge,
                interestedIn: data.preferences.interestedIn || interestedIn,
                cities: Array.isArray(data.preferences.cities) ? data.preferences.cities : [],
                marriageTimelineYears: normMarriageTimeline(data.preferences.marriageTimelineYears),
              };
            } else {
              prefs.interestedIn = interestedIn;
            }
          }
        } else {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists() && !cancelled) {
            const data = userDoc.data();
            if (data?.gender) interestedIn = interestedInFromGender(data.gender);
            if (data?.preferences && typeof data.preferences.minAge === 'number' && typeof data.preferences.maxAge === 'number') {
              prefs = {
                minAge: data.preferences.minAge,
                maxAge: data.preferences.maxAge,
                interestedIn: data.preferences.interestedIn || interestedIn,
                cities: Array.isArray(data.preferences.cities) ? data.preferences.cities : [],
                marriageTimelineYears: normMarriageTimeline(data.preferences.marriageTimelineYears),
              };
            } else {
              prefs.interestedIn = interestedIn;
            }
          }
        }
        if (!cancelled) setPreferences(prefs);
      } catch {
        // keep defaults
      }
      if (!cancelled) setInitialized(true);
    };
    load();
    return () => { cancelled = true; };
  }, [currentUser]);

  const handleCityToggle = (city: string) => {
    setPreferences((prev) => ({
      ...prev,
      cities: prev.cities.includes(city)
        ? prev.cities.filter((c) => c !== city)
        : prev.cities.length >= 5
          ? prev.cities
          : [...prev.cities, city],
    }));
  };

  const handleSave = async () => {
    if (!currentUser) return;
    const toSave = { ...preferences };
    const result = validatePreferences(toSave);
    if (!result.isValid) {
      toast({ title: 'Validation', description: result.errors[0], variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      if (isDemoMode()) {
        const raw = localStorage.getItem(DEMO_PROFILE_KEY);
        const profile = raw ? JSON.parse(raw) : {};
        localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify({ ...profile, preferences: toSave }));
        toast({ title: 'Saved', description: 'Preferences saved.' });
      } else {
        await updateDoc(doc(db, 'users', currentUser.uid), { preferences: toSave });
        toast({ title: 'Saved', description: 'Preferences saved.' });
      }
    } catch {
      toast({ title: 'Error', description: 'Could not save', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (!initialized) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[40vh]">
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Match preferences</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Who you see is based on your gender (from your profile). Set age range, marriage timeline, and cities below.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-modern p-6 md:p-8 space-y-6">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Age range *</label>
          <SliderPrimitive.Root
            className="relative flex w-full touch-none select-none items-center pt-2 pb-2"
            value={[preferences.minAge, preferences.maxAge]}
            min={18}
            max={100}
            step={1}
            onValueChange={(value) => {
              const [a, b] = value;
              if (a != null && b != null) {
                setPreferences((prev) => ({
                  ...prev,
                  minAge: Math.min(a, b),
                  maxAge: Math.max(a, b),
                }));
              }
            }}
          >
            <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
              <SliderPrimitive.Range className="absolute h-full bg-primary" />
            </SliderPrimitive.Track>
            <SliderPrimitive.Thumb className={cn(
              'block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              'disabled:pointer-events-none disabled:opacity-50 cursor-grab active:cursor-grabbing'
            )} />
            <SliderPrimitive.Thumb className={cn(
              'block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              'disabled:pointer-events-none disabled:opacity-50 cursor-grab active:cursor-grabbing'
            )} />
          </SliderPrimitive.Root>
          <p className="text-sm text-muted-foreground mt-1">
            {preferences.minAge} – {preferences.maxAge} years
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">How soon are you intending to get married?</label>
          <SliderPrimitive.Root
            className="relative flex w-full touch-none select-none items-center pt-2 pb-2"
            value={[MARRIAGE_TIMELINE_VALUES.indexOf(preferences.marriageTimelineYears) >= 0 ? MARRIAGE_TIMELINE_VALUES.indexOf(preferences.marriageTimelineYears) : 4]}
            min={0}
            max={MARRIAGE_TIMELINE_VALUES.length - 1}
            step={1}
            onValueChange={(value) => {
              const index = value[0];
              if (index != null && MARRIAGE_TIMELINE_VALUES[index] != null) {
                setPreferences((prev) => ({ ...prev, marriageTimelineYears: MARRIAGE_TIMELINE_VALUES[index] }));
              }
            }}
          >
            <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
              <SliderPrimitive.Range className="absolute h-full bg-primary" />
            </SliderPrimitive.Track>
            <SliderPrimitive.Thumb className={cn(
              'block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              'disabled:pointer-events-none disabled:opacity-50 cursor-grab active:cursor-grabbing'
            )} />
          </SliderPrimitive.Root>
          <p className="text-sm text-muted-foreground mt-1">
            {marriageTimelineLabel(preferences.marriageTimelineYears)}
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Cities to match in (optional, max 5)</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
            {CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => handleCityToggle(city)}
                disabled={!preferences.cities.includes(city) && preferences.cities.length >= 5}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  preferences.cities.includes(city)
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80 disabled:opacity-50 disabled:cursor-not-allowed'
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 disabled:opacity-50"
        >
          {loading ? 'Saving…' : 'Save preferences'}
        </button>
      </div>
    </div>
  );
};

export default PreferencesRevamp;
