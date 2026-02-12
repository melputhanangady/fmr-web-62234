/**
 * Onboarding – one question (or one logical group) per page, 6 steps.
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
import {
  validateFirstName,
  validateMiddleName,
  validateLastName,
  validateAge,
  validateBio,
  validateCity,
  validatePhotos,
  validateInterests,
  validateUserProfile,
} from '../../utils/validation';
import { InputSanitizer } from '../../utils/sanitizer';

const INTERESTS = [
  'Travel', 'Music', 'Sports', 'Art', 'Food', 'Movies', 'Books', 'Fitness',
  'Photography', 'Dancing', 'Gaming', 'Cooking', 'Nature', 'Technology',
  'Fashion', 'Adventure', 'Yoga', 'Coffee', 'Wine', 'Pets',
];

const PERSONALITY_TRAITS = [
  'Adventurous', 'Creative', 'Optimistic', 'Independent', 'Caring', 'Funny',
  'Intellectual', 'Spontaneous', 'Organized', 'Relaxed', 'Ambitious', 'Loyal',
  'Honest', 'Confident', 'Humble', 'Passionate', 'Calm', 'Energetic',
];

const CITIES = [
  'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia',
  'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville',
  'Fort Worth', 'Columbus', 'Charlotte', 'San Francisco', 'Indianapolis',
  'Seattle', 'Denver', 'Washington', 'Boston', 'El Paso', 'Nashville',
  'Detroit', 'Oklahoma City', 'Portland', 'Las Vegas', 'Memphis', 'Louisville',
  'Miami',
];

const GENDER_OPTIONS = ['Male', 'Female'];

const STEPS = [
  'Name',
  'Gender & Age',
  'City',
  'Bio & Describe yourself',
  'Photos',
  'Interests',
];

const ProfileSetupRevamp: React.FC = () => {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    gender: '',
    age: '',
    city: '',
    bio: '',
    personality: [] as string[],
    photos: [] as string[],
    interests: [] as string[],
    preferences: {
      minAge: 18,
      maxAge: 35,
      interestedIn: 'both' as 'men' | 'women' | 'both',
      cities: [] as string[],
    },
  });

  const handleInputChange = (field: string, value: string | number | string[]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePersonalityToggle = (trait: string) => {
    setFormData((prev) => ({
      ...prev,
      personality: prev.personality.includes(trait)
        ? prev.personality.filter((p) => p !== trait)
        : [...prev.personality, trait],
    }));
  };

  const handleInterestToggle = (interest: string) => {
    setFormData((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((i) => i !== interest)
        : [...prev.interests, interest],
    }));
  };

  const validateStep = (s: number): string[] => {
    const errors: string[] = [];
    if (s === 0) {
      errors.push(...validateFirstName(formData.firstName).errors);
      errors.push(...validateMiddleName(formData.middleName).errors);
      errors.push(...validateLastName(formData.lastName).errors);
    }
    if (s === 1) {
      errors.push(...validateAge(formData.age).errors);
    }
    if (s === 2) {
      errors.push(...validateCity(formData.city).errors);
    }
    if (s === 3) {
      errors.push(...validateBio(formData.bio).errors);
    }
    if (s === 4) {
      errors.push(...validatePhotos(formData.photos, true).errors);
    }
    if (s === 5) {
      errors.push(...validateInterests(formData.interests).errors);
    }
    return errors;
  };

  const handleNext = () => {
    const errs = validateStep(step);
    if (errs.length > 0) {
      toast({ title: 'Validation', description: errs[0], variant: 'destructive' });
      return;
    }
    if (step < STEPS.length - 1) setStep((prev) => prev + 1);
  };

  const handleBack = () => {
    if (step > 0) setStep((prev) => prev - 1);
  };

  const handleSubmit = async () => {
    if (!currentUser) return;

    const errs = validateStep(step);
    if (errs.length > 0) {
      toast({ title: 'Validation', description: errs[0], variant: 'destructive' });
      return;
    }

    const name = `${formData.firstName} ${formData.middleName} ${formData.lastName}`.trim();
    const sanitized = {
      name: InputSanitizer.sanitizeText(name),
      firstName: InputSanitizer.sanitizeText(formData.firstName),
      middleName: InputSanitizer.sanitizeText(formData.middleName),
      lastName: InputSanitizer.sanitizeText(formData.lastName),
      bio: InputSanitizer.sanitizeHtml(formData.bio),
      city: InputSanitizer.sanitizeText(formData.city),
      interests: formData.interests.map((i) => InputSanitizer.sanitizeText(i)),
    };

    const preferences = {
      ...formData.preferences,
      marriageTimelineYears: 2,
    };
    const profilePayload = {
      ...sanitized,
      age: parseInt(formData.age, 10),
      photos: formData.photos,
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
        ...sanitized,
        age: parseInt(formData.age, 10),
        gender: formData.gender,
        personality: formData.personality,
        photos: formData.photos,
        preferences,
        createdAt: new Date(),
        likedUsers: [] as string[],
        passedUsers: [] as string[],
        matches: [] as string[],
      };

      if (isDemoMode()) {
        localStorage.setItem('demo-user-profile', JSON.stringify(userData));
        savePhotosToLocal(currentUser.uid, formData.photos);
        toast({ title: 'Success', description: 'Profile created successfully! (Demo mode)' });
        navigate('/discover');
      } else {
        const profileData = {
          name: userData.name,
          firstName: userData.firstName,
          middleName: userData.middleName,
          lastName: userData.lastName,
          age: userData.age,
          gender: userData.gender,
          bio: userData.bio,
          city: userData.city,
          interests: userData.interests,
          personality: userData.personality,
          photos: userData.photos,
          preferences: userData.preferences,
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
        const timestamp = Date.now();
        window.location.href = `/discover?t=${timestamp}`;
      }
    } catch (e: any) {
      toast({ title: 'Error', description: e?.message || 'Something went wrong', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const isLastStep = step === STEPS.length - 1;

  return (
    <div className="min-h-screen gradient-subtle p-4 md:p-8">
      <div className="max-w-lg mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Profile setup</h1>
          <div className="flex gap-1 mt-3">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  i <= step ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            Step {step + 1} of {STEPS.length}: {STEPS[step]}
          </p>
        </div>

        <div className="bg-card border border-border rounded-2xl shadow-modern p-6 md:p-8">
          {/* Step 0: First, Middle, Last name */}
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">What’s your name?</h2>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">First name *</label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  className="w-full px-4 py-3 border border-input rounded-xl focus:ring-2 focus:ring-ring focus:border-transparent bg-background"
                  placeholder="First name"
                  maxLength={30}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Middle name</label>
                <input
                  type="text"
                  value={formData.middleName}
                  onChange={(e) => handleInputChange('middleName', e.target.value)}
                  className="w-full px-4 py-3 border border-input rounded-xl focus:ring-2 focus:ring-ring focus:border-transparent bg-background"
                  placeholder="Middle name (optional)"
                  maxLength={30}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Last name *</label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange('lastName', e.target.value)}
                  className="w-full px-4 py-3 border border-input rounded-xl focus:ring-2 focus:ring-ring focus:border-transparent bg-background"
                  placeholder="Last name"
                  maxLength={30}
                />
              </div>
            </div>
          )}

          {/* Step 1: Gender & Age */}
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">Gender & age</h2>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => handleInputChange('gender', e.target.value)}
                  className="w-full px-4 py-3 border border-input rounded-xl focus:ring-2 focus:ring-ring bg-background"
                >
                  <option value="">Select</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Age *</label>
                <input
                  type="number"
                  min={18}
                  max={100}
                  value={formData.age}
                  onChange={(e) => handleInputChange('age', e.target.value)}
                  className="w-full px-4 py-3 border border-input rounded-xl focus:ring-2 focus:ring-ring bg-background"
                  placeholder="18+"
                />
              </div>
            </div>
          )}

          {/* Step 2: City */}
          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">Where are you located?</h2>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">City *</label>
                <select
                  value={formData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  className="w-full px-4 py-3 border border-input rounded-xl focus:ring-2 focus:ring-ring bg-background"
                >
                  <option value="">Select your city</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Step 3: Bio & Describe yourself (word cloud) */}
          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">Bio & describe yourself</h2>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Short bio *</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  className="w-full px-4 py-3 border border-input rounded-xl focus:ring-2 focus:ring-ring bg-background resize-none"
                  placeholder="Tell us about yourself..."
                  rows={4}
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground mt-1">{formData.bio.length}/500</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Describe yourself (word cloud)</label>
                <p className="text-sm text-muted-foreground mb-3">Tap words that describe you</p>
                <div className="flex flex-wrap gap-2">
                  {PERSONALITY_TRAITS.map((trait) => (
                    <button
                      key={trait}
                      type="button"
                      onClick={() => handlePersonalityToggle(trait)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        formData.personality.includes(trait)
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {trait}
                    </button>
                  ))}
                </div>
                {formData.personality.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-2">Selected: {formData.personality.join(', ')}</p>
                )}
              </div>
            </div>
          )}

          {/* Step 4: Photos */}
          {step === 4 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">Upload photos</h2>
              <p className="text-sm text-muted-foreground">At least one photo required, up to 6.</p>
              <PhotoUpload
                onPhotosChange={(urls) => handleInputChange('photos', urls)}
                maxPhotos={6}
                currentPhotos={formData.photos}
                userId={currentUser?.uid}
              />
            </div>
          )}

          {/* Step 5: Interests */}
          {step === 5 && (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">What are you into?</h2>
              <p className="text-sm text-muted-foreground">Select at least one, up to 10.</p>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => handleInterestToggle(interest)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      formData.interests.includes(interest)
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{formData.interests.length}/10 selected</p>
            </div>
          )}

          <div className="flex gap-3 mt-8">
            {step > 0 ? (
              <button
                type="button"
                onClick={handleBack}
                className="flex-1 py-3 px-4 rounded-xl border border-border bg-muted hover:bg-muted/80 text-foreground font-medium"
              >
                Back
              </button>
            ) : <div className="flex-1" />}
            {isLastStep ? (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 py-3 px-4 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 disabled:opacity-50"
              >
                {loading ? 'Saving…' : 'Complete'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="flex-1 py-3 px-4 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90"
              >
                Next
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Template only – not part of main onboarding until approved.
        </p>
      </div>
    </div>
  );
};

export default ProfileSetupRevamp;
