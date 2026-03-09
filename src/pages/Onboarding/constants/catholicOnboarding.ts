/**
 * Constants for Catholic-style onboarding (temporary preview flow).
 */

export const STORAGE_KEY = 'onboarding-catholic-preview';

export const TOTAL_STEPS = 10; // 0 Welcome .. 9 Done (prayer & chastity moved to profile settings)

export const GENDER_OPTIONS = ['Male', 'Female'] as const;
export type Gender = typeof GENDER_OPTIONS[number];

export const PRAYER_FREQUENCY_OPTIONS = [
  'Daily',
  'Multiple times a week',
  'Once a week',
  'Occasionally (a few times per month)',
  'Rarely (a few times per year)',
  'Never',
] as const;

export const MARITAL_STATUS_OPTIONS = [
  'Never married',
  'Annulled',
  'Widowed',
  'Other',
] as const;

export const MARRIAGE_TIMELINE_OPTIONS = [
  '1-2 months',
  '3-4 months',
  '5-12 months',
  '1-2 years',
  '3-4 years',
  '4+ years',
] as const;

export const CITIES = [
  'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia',
  'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville',
  'Fort Worth', 'Columbus', 'Charlotte', 'San Francisco', 'Indianapolis',
  'Seattle', 'Denver', 'Washington', 'Boston', 'El Paso', 'Nashville',
  'Detroit', 'Oklahoma City', 'Portland', 'Las Vegas', 'Memphis', 'Louisville',
  'Miami',
];

export const INTERESTS = [
  'Travel', 'Music', 'Sports', 'Art', 'Food', 'Movies', 'Books', 'Fitness',
  'Photography', 'Dancing', 'Gaming', 'Cooking', 'Nature', 'Technology',
  'Fashion', 'Adventure', 'Yoga', 'Coffee', 'Wine', 'Pets',
];

export type PrayerFrequency = typeof PRAYER_FREQUENCY_OPTIONS[number];
export type MaritalStatus = typeof MARITAL_STATUS_OPTIONS[number];
export type MarriageTimeline = typeof MARRIAGE_TIMELINE_OPTIONS[number];

export interface CatholicOnboardingData {
  agreedToValues: boolean;
  firstName: string;
  birthDate: string; // ISO date or ''
  gender: Gender | '';
  city: string;
  prayerFrequency: PrayerFrequency | '';
  maritalStatus: MaritalStatus | '';
  sexWithinMarriageOnly: boolean | null;
  photos: string[];
  mainPhotoIndex: number;
  interests: string[];
  marriageTimeline: MarriageTimeline | '';
  sawBlurredPhotosInfo?: boolean;
}

export const defaultCatholicOnboardingData: CatholicOnboardingData = {
  agreedToValues: false,
  firstName: '',
  birthDate: '',
  gender: '',
  city: '',
  prayerFrequency: '',
  maritalStatus: '',
  sexWithinMarriageOnly: null,
  photos: [],
  mainPhotoIndex: 0,
  interests: [],
  marriageTimeline: '',
};

/** Map marriage timeline label to preferences.marriageTimelineYears (0 = within a year, 6 = 5+ years) */
export const marriageTimelineToYears: Record<MarriageTimeline, number> = {
  '1-2 months': 0,
  '3-4 months': 0,
  '5-12 months': 1,
  '1-2 years': 2,
  '3-4 years': 3.5,
  '4+ years': 6,
};

/** Set preferences.interestedIn to the other gender: Female → men, Male → women */
export function interestedInFromGender(gender: Gender | ''): 'men' | 'women' | 'both' {
  if (gender === 'Female') return 'men';
  if (gender === 'Male') return 'women';
  return 'both';
}
