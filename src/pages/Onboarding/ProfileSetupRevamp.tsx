/**
 * Main onboarding – Catholic-style flow (Welcome, basics, faith, profile, intentions).
 * Saves to Firestore / demo-user-profile.
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../config/firebase';
import { isDemoMode } from '../../utils/demoMode';
import { savePhotosToLocal } from '../../utils/photoStorage';
import { rateLimiter } from '../../utils/rateLimiter';
import PhotoUpload from '../../components/PhotoUpload/PhotoUpload';
import { useToast } from '@/hooks/use-toast';
import { validateUserProfile } from '../../utils/validation';
import { InputSanitizer } from '../../utils/sanitizer';
import {
  TOTAL_STEPS,
  GENDER_OPTIONS,
  PRAYER_FREQUENCY_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  MARRIAGE_TIMELINE_OPTIONS,
  CITIES,
  INTERESTS,
  defaultCatholicOnboardingData,
  marriageTimelineToYears,
  interestedInFromGender,
  type CatholicOnboardingData,
} from './constants/catholicOnboarding';

const INTERESTS_MIN = 5;
const INTERESTS_MAX = 15;
const PHOTOS_MIN = 3;

const ProfileSetupRevamp: React.FC = () => {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CatholicOnboardingData>(defaultCatholicOnboardingData);
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const update = (partial: Partial<CatholicOnboardingData>) => {
    setData((prev) => ({ ...prev, ...partial }));
  };

  const validateStep = (s: number): string[] => {
    const errs: string[] = [];
    if (s === 1) {
      if (!data.firstName?.trim()) errs.push('First name is required');
      else if (data.firstName.trim().length < 2) errs.push('First name must be at least 2 characters');
    }
    if (s === 2) {
      if (!data.birthDate) errs.push('Please enter your birth date');
      else {
        const age = Math.floor((Date.now() - new Date(data.birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        if (age < 18) errs.push('You must be at least 18');
        if (age > 120) errs.push('Please check your birth date');
      }
    }
    if (s === 3) {
      if (!data.gender) errs.push('Please select your gender');
    }
    if (s === 4) {
      if (!data.city?.trim()) errs.push('City is required');
    }
    if (s === 5) {
      if (!data.prayerFrequency) errs.push('Please select an option');
    }
    if (s === 6) {
      if (!data.maritalStatus) errs.push('Please select your marital status');
    }
    if (s === 7) {
      if (data.sexWithinMarriageOnly === null) errs.push('Please select Yes or No');
    }
    if (s === 8) {
      if (data.photos.length < PHOTOS_MIN) errs.push(`Please upload at least ${PHOTOS_MIN} photos`);
    }
    if (s === 9) {
      if (data.interests.length < INTERESTS_MIN) errs.push(`Pick at least ${INTERESTS_MIN} interests`);
      if (data.interests.length > INTERESTS_MAX) errs.push(`Pick at most ${INTERESTS_MAX} interests`);
    }
    if (s === 10) {
      if (!data.marriageTimeline) errs.push('Please select when you intend to get married');
    }
    return errs;
  };

  const handleNext = () => {
    if (step === 0) {
      setData((prev) => ({ ...prev, agreedToValues: true }));
      setStep(1);
      return;
    }
    if (step >= 1 && step <= 10) {
      const errs = validateStep(step);
      if (errs.length > 0) {
        toast({ title: 'Validation', description: errs[0], variant: 'destructive' });
        return;
      }
    }
    if (step === TOTAL_STEPS - 1) {
      handleSubmit();
      return;
    }
    setStep((prev) => Math.min(prev + 1, TOTAL_STEPS - 1));
  };

  const handleBack = () => {
    if (step > 0) setStep((prev) => prev - 1);
  };

  const handleSubmit = async () => {
    if (!currentUser) return;
    if (!currentUser.emailVerified) {
      toast({ title: 'Verify your email', description: 'Please verify your email before creating a profile.', variant: 'destructive' });
      return;
    }

    const errs = validateStep(1).length ? validateStep(1) : [];
    [2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((s) => errs.push(...validateStep(s)));
    if (errs.length > 0) {
      toast({ title: 'Validation', description: errs[0], variant: 'destructive' });
      return;
    }

    const age = Math.floor((Date.now() - new Date(data.birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    const firstName = InputSanitizer.sanitizeText(data.firstName);
    const lastName = ''; // optional; not collected in this flow
    const name = lastName ? `${firstName} ${lastName}`.trim() : firstName;
    const bio = 'Complete your bio in Profile settings.';
    const city = InputSanitizer.sanitizeText(data.city);
    const interests = data.interests.slice(0, 10).map((i) => InputSanitizer.sanitizeText(i));
    const marriageTimelineYears = marriageTimelineToYears[data.marriageTimeline as keyof typeof marriageTimelineToYears] ?? 2;
    const preferences = {
      minAge: 18,
      maxAge: 35,
      interestedIn: interestedInFromGender(data.gender),
      cities: [] as string[],
      marriageTimelineYears,
    };

    const profilePayload = {
      name,
      firstName,
      middleName: '',
      lastName,
      age,
      bio,
      city,
      interests,
      photos: data.photos,
      preferences,
    };

    const result = validateUserProfile(profilePayload, true, 'regular');
    if (!result.isValid) {
      toast({ title: 'Validation failed', description: result.errors.join(', '), variant: 'destructive' });
      return;
    }

    const rateLimitResult = rateLimiter.isAllowed(currentUser.uid, 'profile_create');
    if (!rateLimitResult.allowed) {
      toast({ title: 'Rate limit', description: 'Please wait before trying again.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const userData = {
        name,
        firstName,
        middleName: '',
        lastName,
        age,
        bio,
        city,
        interests,
        photos: data.photos,
        personality: [] as string[],
        preferences,
        gender: data.gender,
        birthDate: data.birthDate,
        prayerFrequency: data.prayerFrequency,
        maritalStatus: data.maritalStatus,
        sexWithinMarriageOnly: data.sexWithinMarriageOnly,
        createdAt: new Date(),
        likedUsers: [] as string[],
        passedUsers: [] as string[],
        matches: [] as string[],
      };

      if (isDemoMode()) {
        localStorage.setItem('demo-user-profile', JSON.stringify(userData));
        savePhotosToLocal(currentUser.uid, data.photos);
        toast({ title: 'Success', description: 'Profile created successfully! (Demo mode)' });
        navigate('/discover');
      } else {
        const profileData = {
          name: userData.name,
          firstName: userData.firstName,
          middleName: userData.middleName,
          lastName: userData.lastName,
          age: userData.age,
          bio: userData.bio,
          city: userData.city,
          interests: userData.interests,
          personality: userData.personality,
          photos: userData.photos,
          preferences: userData.preferences,
          gender: userData.gender,
          birthDate: userData.birthDate,
          prayerFrequency: userData.prayerFrequency,
          maritalStatus: userData.maritalStatus,
          sexWithinMarriageOnly: userData.sexWithinMarriageOnly,
          createdAt: userData.createdAt,
          likedUsers: userData.likedUsers,
          passedUsers: userData.passedUsers,
          matches: userData.matches,
        };
        await setDoc(doc(db, 'users', currentUser.uid), profileData);
        const verifyDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (!verifyDoc.exists()) {
          throw new Error('Profile verification failed');
        }
        toast({ title: 'Success', description: 'Profile created successfully!' });
        await new Promise((r) => setTimeout(r, 2000));
        window.location.href = `/discover?t=${Date.now()}`;
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Something went wrong';
      toast({ title: 'Error', description: String(message), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const showBack = step > 0 && step < TOTAL_STEPS - 1;
  const showProgress = step > 0 && step < TOTAL_STEPS - 1;
  const progressSteps = TOTAL_STEPS - 2;
  const progress = showProgress ? (step / progressSteps) * 100 : 0;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-lg mx-auto">
        {showProgress && (
          <div className="mb-6">
            <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Step {step} of {progressSteps}
            </p>
          </div>
        )}

        <div className="bg-card border border-border rounded-2xl shadow-modern p-6 md:p-8">
          {/* Step 0: Welcome */}
          {step === 0 && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-foreground">Welcome</h1>
              <p className="text-muted-foreground">
                As you begin this journey, keep in mind our core values: intentionality, respect, and community.
                Please adhere to these values at all times so we can cultivate a space where individuals build
                lasting, Christ-centered relationships.
              </p>
              <p className="text-sm text-muted-foreground">
                You can finish the rest of your profile later, or update it anytime under Edit Profile.
              </p>
              <p className="text-xs text-muted-foreground text-center">
                Please adhere to our <a href="/about" className="underline text-primary">Safety Protocol</a>.
                Inappropriate behavior will result in your account being permanently blocked.
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <p className="text-sm text-muted-foreground uppercase tracking-wide">Let&apos;s get the basics</p>
              <h2 className="text-xl font-semibold text-foreground">What&apos;s your first name?</h2>
              <div className="relative">
                <input
                  type="text"
                  value={data.firstName}
                  onChange={(e) => update({ firstName: e.target.value })}
                  className="w-full px-4 py-3 border-b border-input bg-transparent focus:ring-0 focus:border-primary focus:outline-none"
                  placeholder="First name"
                  maxLength={30}
                />
                {data.firstName && (
                  <button type="button" onClick={() => update({ firstName: '' })} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="Clear">✕</button>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <p className="text-sm text-muted-foreground uppercase tracking-wide">Let&apos;s get the basics</p>
              <h2 className="text-xl font-semibold text-foreground">When were you born?</h2>
              <p className="text-sm text-muted-foreground">We use this to calculate the age on your profile.</p>
              <input
                type="date"
                value={data.birthDate}
                onChange={(e) => update({ birthDate: e.target.value })}
                className="w-full px-4 py-3 border border-input rounded-xl focus:ring-2 focus:ring-ring bg-background"
                max={new Date().toISOString().slice(0, 10)}
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <p className="text-sm text-muted-foreground uppercase tracking-wide">Let&apos;s get the basics</p>
              <h2 className="text-xl font-semibold text-foreground">What&apos;s your gender?</h2>
              <div className="space-y-2">
                {GENDER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => update({ gender: opt })}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors ${
                      data.gender === opt ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <p className="text-sm text-muted-foreground uppercase tracking-wide">Let&apos;s get the basics</p>
              <h2 className="text-xl font-semibold text-foreground">What city do you live in?</h2>
              <p className="text-sm text-muted-foreground">This helps us locate matches in your area.</p>
              <div className="relative">
                <input
                  type="text"
                  value={data.city}
                  onChange={(e) => update({ city: e.target.value })}
                  className="w-full px-4 py-3 border-b border-input bg-transparent focus:ring-0 focus:border-primary focus:outline-none"
                  placeholder="City"
                  list="profile-city-suggestions"
                />
                <datalist id="profile-city-suggestions">
                  {CITIES.map((c) => <option key={c} value={c} />)}
                </datalist>
                {data.city && (
                  <button type="button" onClick={() => update({ city: '' })} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="Clear">✕</button>
                )}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">How often do you pray?</h2>
              <div className="space-y-2">
                {PRAYER_FREQUENCY_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => update({ prayerFrequency: opt })}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors ${
                      data.prayerFrequency === opt ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">What&apos;s your marital status?</h2>
              <div className="space-y-2">
                {MARITAL_STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => update({ maritalStatus: opt })}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors ${
                      data.maritalStatus === opt ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">
                Do you believe that sex belongs solely within the bonds of marriage?
              </h2>
              <div className="flex gap-4">
                {(['Yes', 'No'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => update({ sexWithinMarriageOnly: opt === 'Yes' })}
                    className={`flex-1 px-4 py-3 rounded-xl border transition-colors flex items-center justify-center gap-2 ${
                      data.sexWithinMarriageOnly === (opt === 'Yes') ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {(opt === 'Yes' && data.sexWithinMarriageOnly === true) || (opt === 'No' && data.sexWithinMarriageOnly === false) ? '✓ ' : ''}
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">Upload photos</h2>
              <p className="text-sm text-muted-foreground">
                You need to upload at least {PHOTOS_MIN} photos to continue. You can change them later.
              </p>
              <PhotoUpload
                onPhotosChange={(urls) => update({ photos: urls })}
                maxPhotos={6}
                currentPhotos={data.photos}
                userId={currentUser?.uid}
              />
              {data.photos.length > 0 && (
                <span className="inline-block mt-2 text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded">
                  First photo is your main profile photo
                </span>
              )}
            </div>
          )}

          {step === 9 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">What are your interests?</h2>
              <p className="text-sm text-muted-foreground">
                Pick at least {INTERESTS_MIN} interests (and up to {INTERESTS_MAX}) to make your profile stand out!
              </p>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => {
                      const next = data.interests.includes(interest)
                        ? data.interests.filter((i) => i !== interest)
                        : data.interests.length >= INTERESTS_MAX ? data.interests : [...data.interests, interest];
                      update({ interests: next });
                    }}
                    disabled={!data.interests.includes(interest) && data.interests.length >= INTERESTS_MAX}
                    className={`px-3 py-2 rounded-full text-sm font-medium transition-colors disabled:opacity-50 ${
                      data.interests.includes(interest) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                {data.interests.length} selected (min {INTERESTS_MIN}, max {INTERESTS_MAX})
              </p>
            </div>
          )}

          {step === 10 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">When do you intend to get married?</h2>
              <div className="grid grid-cols-2 gap-2">
                {MARRIAGE_TIMELINE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => update({ marriageTimeline: opt })}
                    className={`px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                      data.marriageTimeline === opt ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === TOTAL_STEPS - 1 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">You&apos;re all set</h2>
              <p className="text-muted-foreground">
                You can finish the rest of your profile later, or update it anytime under Edit Profile.
              </p>
            </div>
          )}

          <div className="flex gap-3 mt-8">
            {showBack ? (
              <button type="button" onClick={handleBack} className="flex-1 py-3 px-4 rounded-xl border border-border bg-muted hover:bg-muted/80 text-foreground font-medium">
                Back
              </button>
            ) : (
              <div className="flex-1" />
            )}
            <button
              type="button"
              onClick={handleNext}
              disabled={step >= 1 && step <= 10 && validateStep(step).length > 0}
              className="flex-1 py-3 px-4 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {step === TOTAL_STEPS - 1 ? (loading ? 'Saving…' : 'Continue to Discover') : step === 0 ? 'I agree' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileSetupRevamp;
