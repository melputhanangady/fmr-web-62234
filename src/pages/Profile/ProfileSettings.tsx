import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { User, Settings, Eye, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../config/firebase';
import PhotoUpload from '../../components/PhotoUpload/PhotoUpload';
import MarriageTimelineVisual from '../../components/MarriageTimelineVisual';
import ProfileCard from '../../components/ProfileCard/ProfileCard';
import { isDemoMode } from '../../utils/demoMode';
import { savePhotosToLocal, getUserPhotos } from '../../utils/photoStorage';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { setAppTourCompleted } from '@/constants/appTour';
import { PROMPT_SUGGESTIONS } from '../../constants/promptSuggestions';
import type { User as AppUser, ProfilePrompt } from '../../types';
import { nanoid } from 'nanoid';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const APP_THEME_KEY = 'app-theme';
const THEMES = [
  { id: 'default', label: 'Default (current UI)' },
  { id: 'hyperpop-dark', label: 'Hyperpop Dark' },
  { id: 'neo-brutalist-pop', label: 'Neo-Brutalist Pop' },
  { id: 'cozy-bento', label: 'Cozy Bento' },
] as const;
type ThemeId = (typeof THEMES)[number]['id'];
type SettingsTab = 'edit' | 'settings' | 'preview';

const INTERESTS = [
  'Travel', 'Music', 'Sports', 'Art', 'Food', 'Movies', 'Books', 'Fitness',
  'Photography', 'Dancing', 'Gaming', 'Cooking', 'Nature', 'Technology',
  'Fashion', 'Adventure', 'Yoga', 'Coffee', 'Wine', 'Pets'
];

const CITIES = [
  'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia',
  'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville',
  'Fort Worth', 'Columbus', 'Charlotte', 'San Francisco', 'Indianapolis',
  'Seattle', 'Denver', 'Washington', 'Boston', 'El Paso', 'Nashville',
  'Detroit', 'Oklahoma City', 'Portland', 'Las Vegas', 'Memphis', 'Louisville',
  'Miami'
];

const SPIRITUALITY_OPTIONS = [
  'Benedictine (prayer/work)',
  'Franciscan (simplicity/poverty)',
  'Dominican (study/preaching)',
  'Ignatian (discernment)',
  'Carmelite (contemplative)',
  'Lay Movements/Other Traditions',
];

const EDUCATION_LEVELS = [
  'High School',
  'Some College',
  "Associate's",
  "Bachelor's",
  "Master's",
  'Doctorate',
  'Other',
];

const PROFESSIONS = [
  'Healthcare',
  'Education',
  'Technology',
  'Business / Finance',
  'Legal',
  'Creative / Arts',
  'Engineering',
  'Science / Research',
  'Government / Public Service',
  'Trades / Skilled Labor',
  'Retail / Hospitality',
  'Student',
  'Homemaker',
  'Retired',
  'Other',
];

const PERSONALITY_OPTIONS = [
  'Active listener',
  'Book worm',
  'Outdoorsy',
  'Homebody',
  'Social butterfly',
  'Thoughtful / Reflective',
  'Adventurous',
  'Calm / Easygoing',
  'Driven / Ambitious',
  'Creative',
  'Analytical',
  'Other',
];

const POLITICAL_VIEWS_OPTIONS = [
  'Conservative',
  'Moderate',
  'Liberal',
  'Progressive',
  'Libertarian',
  'Prefer not to say',
  'Other',
];

const HEIGHT_OPTIONS = [
  "4'10\"", "4'11\"", "5'0\"", "5'1\"", "5'2\"", "5'3\"", "5'4\"", "5'5\"", "5'6\"", "5'7\"", "5'8\"", "5'9\"", "5'10\"", "5'11\"",
  "6'0\"", "6'1\"", "6'2\"", "6'3\"", "6'4\"", "6'5\"", "6'6\"", "6'7\"", "6'8\"",
];

/** Human-readable label for marriage timeline (from preferences.marriageTimelineYears). */
function marriageTimelineLabel(years: number | undefined): string {
  if (years === undefined || years === null) return '—';
  if (years === 6) return '5 years or more';
  if (years === 0) return 'Within a year';
  return `${years} years`;
}

interface UserProfile {
  name: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  age: number;
  bio: string;
  city: string;
  interests: string[];
  photos: string[];
  preferences: {
    minAge: number;
    maxAge: number;
    interestedIn: 'men' | 'women' | 'both';
    cities: string[];
    marriageTimelineYears?: number;
  };
  prayerFrequency?: string;
  maritalStatus?: string;
  sexWithinMarriageOnly?: boolean | null;
  gender?: string;
  birthDate?: string;
  spirituality?: string;
  convertToFaith?: boolean | null;
  openToLongDistance?: boolean | null;
  educationLevel?: string[];
  profession?: string;
  personalityTraits?: string[];
  politicalViews?: string;
  height?: string;
  drinksAlcohol?: boolean | null;
  smokes?: boolean | null;
  hasChildren?: boolean | null;
  prompts?: ProfilePrompt[];
}

function SortablePromptRow({
  prompt,
  onRemove,
}: {
  prompt: ProfilePrompt;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: prompt.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 p-3 rounded-xl border border-border bg-card ${
        isDragging ? 'opacity-50 shadow-lg' : ''
      }`}
    >
      <button
        type="button"
        className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted touch-none cursor-grab active:cursor-grabbing"
        aria-label="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <span className="flex-1 text-sm font-medium text-foreground line-clamp-2">{prompt.question}</span>
      <button
        type="button"
        onClick={onRemove}
        className="p-1.5 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        aria-label="Remove prompt"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

const ProfileSettings: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userRole, setUserRole] = useState<'regular' | 'matchmaker' | 'admin'>('regular');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('edit');
  const [appTheme, setAppTheme] = useState<ThemeId>(() => {
    if (typeof window === 'undefined') return 'default';
    const s = localStorage.getItem(APP_THEME_KEY);
    return (THEMES.some(t => t.id === s) ? s : 'default') as ThemeId;
  });
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const s = localStorage.getItem(APP_THEME_KEY);
    if (THEMES.some(t => t.id === s)) setAppTheme(s as ThemeId);
    else setAppTheme('default');
  }, []);

  const [customPromptInput, setCustomPromptInput] = useState('');
  const [showCustomPromptInput, setShowCustomPromptInput] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    firstName: '',
    middleName: '',
    lastName: '',
    age: 25,
    bio: '',
    city: '',
    interests: [],
    photos: [],
    preferences: {
      minAge: 18,
      maxAge: 35,
      interestedIn: 'both',
      cities: [],
      marriageTimelineYears: undefined
    },
    prayerFrequency: '',
    maritalStatus: '',
    sexWithinMarriageOnly: null,
    gender: '',
    birthDate: '',
    spirituality: '',
    convertToFaith: null,
    openToLongDistance: null,
    educationLevel: [],
    profession: '',
    personalityTraits: [],
    politicalViews: '',
    height: '',
    drinksAlcohol: null,
    smokes: null,
    hasChildren: null,
    prompts: []
  });

  const previewUser = useMemo<AppUser | null>(() => {
    const composedName = [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ');
    const fullName = composedName || profile.name || '';

    const hasBasicContent =
      fullName ||
      profile.bio ||
      profile.city ||
      (profile.photos && profile.photos.length > 0) ||
      (profile.interests && profile.interests.length > 0);

    if (!hasBasicContent) {
      return null;
    }

    return {
      id: 'preview',
      name: fullName || 'Your profile',
      firstName: profile.firstName,
      middleName: profile.middleName,
      lastName: profile.lastName,
      age: profile.age,
      bio: profile.bio,
      city: profile.city || 'Your city',
      interests: profile.interests,
      photos: profile.photos,
      preferences: {
        minAge: profile.preferences.minAge ?? 18,
        maxAge: profile.preferences.maxAge ?? 35,
        interestedIn: profile.preferences.interestedIn ?? 'both',
        cities: profile.preferences.cities ?? [],
        marriageTimelineYears: profile.preferences.marriageTimelineYears,
      },
      prayerFrequency: profile.prayerFrequency,
      maritalStatus: profile.maritalStatus,
      sexWithinMarriageOnly: profile.sexWithinMarriageOnly,
      prompts: profile.prompts,
      gender: profile.gender,
      birthDate: profile.birthDate,
      spirituality: profile.spirituality,
      convertToFaith: profile.convertToFaith,
      openToLongDistance: profile.openToLongDistance,
      educationLevel: profile.educationLevel,
      profession: profile.profession,
      personalityTraits: profile.personalityTraits,
      politicalViews: profile.politicalViews,
      height: profile.height,
      drinksAlcohol: profile.drinksAlcohol,
      smokes: profile.smokes,
      hasChildren: profile.hasChildren,
      hobbies: [],
      education: undefined,
      occupation: undefined,
      relationshipStatus: undefined,
      lookingFor: undefined,
      lifestyle: [],
      personality: [],
      dealBreakers: [],
      funFacts: [],
      likedUsers: [],
      passedUsers: [],
      matches: [],
      role: userRole,
      isMatchmakerVerified: false,
      matchmakerInfo: undefined,
    };
  }, [profile, userRole]);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }

    const loadProfile = async () => {
      try {
        setLoading(true);
        
        if (isDemoMode()) {
          const demoProfile = localStorage.getItem('demo-user-profile');
          if (demoProfile) {
            const userData = JSON.parse(demoProfile);
            const prefs = userData.preferences || { minAge: 18, maxAge: 35, interestedIn: 'both', cities: [] };
            setProfile({
              name: userData.name || '',
              firstName: userData.firstName || '',
              middleName: userData.middleName || '',
              lastName: userData.lastName || '',
              age: userData.age || 25,
              bio: userData.bio || '',
              city: userData.city || '',
              interests: userData.interests || [],
              photos: userData.photos || [],
              preferences: { ...prefs, marriageTimelineYears: prefs.marriageTimelineYears },
              prayerFrequency: userData.prayerFrequency || '',
              maritalStatus: userData.maritalStatus || '',
              sexWithinMarriageOnly: userData.sexWithinMarriageOnly ?? null,
              gender: userData.gender || '',
              birthDate: userData.birthDate || '',
              spirituality: userData.spirituality || '',
              convertToFaith: userData.convertToFaith ?? null,
              openToLongDistance: userData.openToLongDistance ?? null,
              educationLevel: userData.educationLevel || [],
              profession: userData.profession || '',
              personalityTraits: userData.personalityTraits || [],
              politicalViews: userData.politicalViews || '',
              height: userData.height || '',
              drinksAlcohol: userData.drinksAlcohol ?? null,
              smokes: userData.smokes ?? null,
              hasChildren: userData.hasChildren ?? null,
              prompts: userData.prompts || []
            });
          } else {
            // Keep default profile values
          }
        } else {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            
            // Set user role
            setUserRole(userData.role || 'regular');
            
            // Redirect MatchMaker users to MatchMaker profile page
            if (userData.role === 'matchmaker') {
              navigate('/matchmaker/profile');
              return;
            }
            
            // Get photos from Firebase Storage URLs (stored in Firestore)
            const photos = getUserPhotos(currentUser.uid, userData.photos || []);
            const prefs = userData.preferences || { minAge: 18, maxAge: 35, interestedIn: 'both', cities: [] };

            setProfile({
              name: userData.name || '',
              firstName: userData.firstName || '',
              middleName: userData.middleName || '',
              lastName: userData.lastName || '',
              age: userData.age || 25,
              bio: userData.bio || '',
              city: userData.city || '',
              interests: userData.interests || [],
              photos,
              preferences: { ...prefs, marriageTimelineYears: prefs.marriageTimelineYears },
              prayerFrequency: userData.prayerFrequency || '',
              maritalStatus: userData.maritalStatus || '',
              sexWithinMarriageOnly: userData.sexWithinMarriageOnly ?? null,
              gender: userData.gender || '',
              birthDate: userData.birthDate || '',
              spirituality: userData.spirituality || '',
              convertToFaith: userData.convertToFaith ?? null,
              openToLongDistance: userData.openToLongDistance ?? null,
              educationLevel: userData.educationLevel || [],
              profession: userData.profession || '',
              personalityTraits: userData.personalityTraits || [],
              politicalViews: userData.politicalViews || '',
              height: userData.height || '',
              drinksAlcohol: userData.drinksAlcohol ?? null,
              smokes: userData.smokes ?? null,
              hasChildren: userData.hasChildren ?? null,
              prompts: userData.prompts || []
            });
          } else {
            toast({
              title: "No Profile Found",
              description: "Please complete your profile setup first",
              variant: "destructive",
            });
            navigate('/onboarding');
          }
        }
      } catch (error) {
        console.error('Error loading profile:', error);
        toast({
          title: "Error",
          description: `Failed to load profile: ${error instanceof Error ? error.message : 'Unknown error'}`,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [currentUser, navigate]);

  const handleInputChange = (field: string, value: any) => {
    setProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleInterestToggle = (interest: string) => {
    setProfile(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const handleEducationToggle = (level: string) => {
    setProfile(prev => ({
      ...prev,
      educationLevel: prev.educationLevel?.includes(level)
        ? (prev.educationLevel || []).filter(l => l !== level)
        : [...(prev.educationLevel || []), level]
    }));
  };

  const handlePersonalityToggle = (trait: string) => {
    setProfile(prev => ({
      ...prev,
      personalityTraits: prev.personalityTraits?.includes(trait)
        ? (prev.personalityTraits || []).filter(t => t !== trait)
        : [...(prev.personalityTraits || []), trait]
    }));
  };

  const prompts = profile.prompts || [];
  const addPrompt = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    setProfile(prev => ({
      ...prev,
      prompts: [...(prev.prompts || []), { id: nanoid(), question: trimmed, order: (prev.prompts || []).length }]
    }));
    setCustomPromptInput('');
    setShowCustomPromptInput(false);
  };
  const removePrompt = (id: string) => {
    setProfile(prev => ({
      ...prev,
      prompts: (prev.prompts || []).filter(p => p.id !== id).map((p, i) => ({ ...p, order: i }))
    }));
  };
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const handlePromptsDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldList = [...prompts];
    const oldIndex = oldList.findIndex(p => p.id === active.id);
    const newIndex = oldList.findIndex(p => p.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(oldList, oldIndex, newIndex).map((p, i) => ({ ...p, order: i }));
    setProfile(prev => ({ ...prev, prompts: reordered }));
  };

  const handleSave = async () => {
    if (!currentUser) return;


    // Validate required name fields
    if (!profile.firstName || !profile.lastName || !profile.bio || !profile.city) {
      toast({
        title: "Error",
        description: "Please fill in all required fields (First Name, Last Name, Bio, City)",
        variant: "destructive",
      });
      return;
    }

    if (profile.photos.length === 0) {
      toast({
        title: "Error",
        description: "Please upload at least one photo",
        variant: "destructive",
      });
      return;
    }

    if (profile.interests.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one interest",
        variant: "destructive",
      });
      return;
    }

    try {
      setSaving(true);
      
      if (isDemoMode()) {
        // In demo mode, store in localStorage (include faith fields)
        const composedName = [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ').trim();
        const profileData = {
          ...profile,
          name: composedName || profile.name || '',
          preferences: {
            ...profile.preferences,
            marriageTimelineYears: profile.preferences.marriageTimelineYears
          },
          updatedAt: new Date()
        };
        localStorage.setItem('demo-user-profile', JSON.stringify(profileData));
        window.dispatchEvent(new CustomEvent('profile-updated'));
        toast({
          title: "Success",
          description: "Profile updated successfully! (Demo mode)",
        });
      } else {
        // In production mode, save to Firebase
        // Note: savePhotosToLocal does nothing in production mode (photos are in Firebase Storage)
        savePhotosToLocal(currentUser.uid, profile.photos);
        
        // Store profile data with photo URLs and faith/intention fields
        const composedName = [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ').trim();
        const profileData = {
          name: composedName || profile.name || '',
          firstName: profile.firstName,
          middleName: profile.middleName,
          lastName: profile.lastName,
          age: profile.age,
          bio: profile.bio,
          city: profile.city,
          interests: profile.interests,
          photos: profile.photos,
          preferences: profile.preferences,
          prayerFrequency: profile.prayerFrequency,
          maritalStatus: profile.maritalStatus,
      sexWithinMarriageOnly: profile.sexWithinMarriageOnly,
      prompts: profile.prompts ?? [],
      gender: profile.gender,
      birthDate: profile.birthDate,
          spirituality: profile.spirituality,
          convertToFaith: profile.convertToFaith,
          openToLongDistance: profile.openToLongDistance,
          educationLevel: profile.educationLevel,
          profession: profile.profession,
          personalityTraits: profile.personalityTraits,
          politicalViews: profile.politicalViews,
          height: profile.height,
          drinksAlcohol: profile.drinksAlcohol,
          smokes: profile.smokes,
          hasChildren: profile.hasChildren,
          updatedAt: new Date()
        };

        await updateDoc(doc(db, 'users', currentUser.uid), profileData);
        toast({
          title: "Success",
          description: "Profile updated successfully! (Photos saved to cloud storage)",
        });
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: "Error",
        description: "Failed to update profile. Try reducing the number of photos.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Error logging out:', error);
      toast({
        title: "Error",
        description: "Failed to logout",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-6 gradient-subtle">
        <div className="max-w-4xl mx-auto animate-fade-in-up">
          {/* Header Skeleton */}
          <div className="skeleton-card mb-6" style={{ height: '150px' }}>
            <div className="p-6 space-y-3">
              <div className="skeleton-text-long" style={{ height: '32px', width: '250px' }}></div>
              <div className="skeleton-text-medium" style={{ height: '20px', width: '200px' }}></div>
            </div>
          </div>
          
          {/* Tabs Skeleton */}
          <div className="flex space-x-4 mb-6">
            <div className="skeleton" style={{ width: '120px', height: '48px', borderRadius: '8px' }}></div>
            <div className="skeleton" style={{ width: '150px', height: '48px', borderRadius: '8px' }}></div>
          </div>
          
          {/* Form Skeleton */}
          <div className="skeleton-card p-6 space-y-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-2">
                <div className="skeleton-text-short" style={{ width: '120px' }}></div>
                <div className="skeleton-text-long" style={{ height: '44px' }}></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const handleThemeChange = (themeId: ThemeId) => {
    setAppTheme(themeId);
    if (themeId === 'default') {
      localStorage.removeItem(APP_THEME_KEY);
      document.documentElement.removeAttribute('data-theme');
    } else {
      localStorage.setItem(APP_THEME_KEY, themeId);
      document.documentElement.setAttribute('data-theme', themeId);
    }
    toast({
      title: 'Theme updated',
      description: 'Your preference has been saved.',
    });
  };

  return (
    <div className="min-h-screen gradient-subtle p-4 lg:p-6">
      <div className="max-w-5xl mx-auto animate-fade-in-up flex flex-col md:flex-row gap-6 lg:gap-8">
        {/* Vertical column: profile pic + name, then Edit Profile / Settings */}
        <nav className="md:w-48 shrink-0 flex flex-col gap-4">
          <div className="flex flex-col items-center md:items-start gap-3 pb-4 md:pb-0 md:border-b md:border-border md:mb-2">
            {profile.photos && profile.photos.length > 0 ? (
              <img
                src={profile.photos[0]}
                alt={[profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ') || profile.name || 'Profile'}
                className="w-20 h-20 lg:w-24 lg:h-24 rounded-full object-cover ring-2 ring-primary/20 shrink-0"
              />
            ) : (
              <Avatar className="h-20 w-20 lg:h-24 lg:w-24 rounded-full ring-2 ring-primary/20 shrink-0">
                <AvatarFallback className="rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground text-2xl lg:text-3xl font-bold">
                  {([profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ') || profile.name || '?').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            )}
            <h1 className="text-xl lg:text-2xl font-bold text-foreground truncate w-full text-center md:text-left">
              {[profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ') || profile.name || 'Your profile'}
            </h1>
          </div>
          <ul className="flex flex-row md:flex-col gap-1 p-1 rounded-xl bg-muted/50 md:bg-muted/30 border border-border md:border-0">
            <li>
              <button
                type="button"
                onClick={() => setSettingsTab('edit')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors ${
                  settingsTab === 'edit'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground hover:bg-muted'
                }`}
              >
                <User className="h-5 w-5 shrink-0" />
                Edit Profile
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setSettingsTab('preview')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors ${
                  settingsTab === 'preview'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground hover:bg-muted'
                }`}
              >
                <Eye className="h-5 w-5 shrink-0" />
                Preview profile
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setSettingsTab('settings')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors ${
                  settingsTab === 'settings'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground hover:bg-muted'
                }`}
              >
                <Settings className="h-5 w-5 shrink-0" />
                Settings
              </button>
            </li>
          </ul>
        </nav>

        {/* Main content */}
        <main className="flex-1 min-w-0">
          {settingsTab === 'settings' && (
            <div className="modern-card overflow-hidden mb-6 animate-fade-in-down">
              <div className="gradient-primary p-6 lg:p-8 text-white relative overflow-hidden">
                <div className="absolute inset-0 opacity-20" style={{
                  backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.3) 0%, transparent 50%)'
                }}></div>
                <div className="relative z-10">
                  <h1 className="text-2xl lg:text-3xl font-bold mb-2">Settings</h1>
                  <p className="text-white/90 text-base">Appearance and preferences</p>
                </div>
              </div>
              <div className="p-6 lg:p-8 bg-background">
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-foreground mb-2">Theme</h2>
                    <p className="text-muted-foreground text-sm mb-3">Choose a theme for the app. Your choice is saved and applied across the app.</p>
                    <div className="flex flex-wrap gap-2">
                      {THEMES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleThemeChange(t.id)}
                          className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                            appTheme === t.id
                              ? 'bg-primary text-primary-foreground shadow-sm'
                              : 'border border-border bg-muted/50 text-foreground hover:bg-muted'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-foreground mb-2">App tour</h2>
                    <p className="text-muted-foreground text-sm mb-3">Show the guided tour again to learn how to discover profiles, update preferences, and edit your profile.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setAppTourCompleted(false);
                        window.dispatchEvent(new CustomEvent('app-tour-request'));
                      }}
                      className="px-4 py-2.5 rounded-xl text-sm font-medium border border-border bg-muted/50 text-foreground hover:bg-muted transition-colors"
                    >
                      Show app tour again
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {settingsTab === 'edit' && (
            <>
        {/* Content */}
        <div className="modern-card overflow-hidden">
          <div className="p-6 lg:p-8 bg-background">
            <div className="space-y-8 animate-fade-in-up">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        <label className="block text-sm font-semibold text-foreground mb-2">
                          First Name <span className="text-destructive">*</span>
                        </label>
                        <input
                          type="text"
                          value={profile.firstName}
                          onChange={(e) => handleInputChange('firstName', e.target.value)}
                          className="input-modern"
                          placeholder="Enter your first name"
                          required
                        />
                      </div>
                      
                      <div className="animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
                        <label className="block text-sm font-semibold text-foreground mb-2">
                          Middle Name
                        </label>
                        <input
                          type="text"
                          value={profile.middleName}
                          onChange={(e) => handleInputChange('middleName', e.target.value)}
                          className="input-modern"
                          placeholder="Enter your middle name"
                        />
                      </div>
                      
                      <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        <label className="block text-sm font-semibold text-foreground mb-2">
                          Last Name <span className="text-destructive">*</span>
                        </label>
                        <input
                          type="text"
                          value={profile.lastName}
                          onChange={(e) => handleInputChange('lastName', e.target.value)}
                          className="input-modern"
                          placeholder="Enter your last name"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="animate-fade-in-up" style={{ animationDelay: '0.25s' }}>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Age <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="number"
                      min="18"
                      max="100"
                      value={profile.age}
                      onChange={(e) => handleInputChange('age', parseInt(e.target.value))}
                      className="input-modern"
                      required
                    />
                  </div>
                </div>

                {/* Faith / intention chips (from onboarding) – above bio, same style as Interests */}
                {(profile.gender || profile.prayerFrequency || profile.maritalStatus || profile.sexWithinMarriageOnly != null || profile.preferences.marriageTimelineYears != null) && (
                  <div className="animate-fade-in-up space-y-4" style={{ animationDelay: '0.28s' }}>
                    <div className="flex flex-wrap gap-2">
                      {profile.gender && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium border border-primary/30 text-foreground bg-primary/5">
                          {profile.gender}
                        </span>
                      )}
                      {profile.prayerFrequency && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium border border-primary/30 text-foreground bg-primary/5">
                          Prays · {profile.prayerFrequency}
                        </span>
                      )}
                      {profile.maritalStatus && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium border border-primary/30 text-foreground bg-primary/5">
                          {profile.maritalStatus}
                        </span>
                      )}
                      {profile.sexWithinMarriageOnly === true && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium border border-primary/30 text-foreground bg-primary/5">
                          Values Chastity
                        </span>
                      )}
                    </div>
                    {profile.preferences.marriageTimelineYears != null && (
                      <MarriageTimelineVisual value={profile.preferences.marriageTimelineYears} />
                    )}
                  </div>
                )}

                <div className="animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Bio <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    value={profile.bio}
                    onChange={(e) => handleInputChange('bio', e.target.value)}
                    className="input-modern min-h-[120px] resize-none"
                    maxLength={500}
                    required
                  />
                  <p className="text-sm text-muted-foreground mt-2 font-medium">
                    {profile.bio.length}/500 characters
                  </p>
                </div>

                <div className="animate-fade-in-up" style={{ animationDelay: '0.35s' }}>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    City <span className="text-destructive">*</span>
                  </label>
                  <select
                    value={profile.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    className="input-modern"
                    required
                  >
                    <option value="">Select your city</option>
                    {CITIES.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>

                <div className="animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                  <label className="block text-sm font-semibold text-foreground mb-3">
                    Photos <span className="text-destructive">*</span>
                  </label>
                  <div className="modern-card p-4">
                    <PhotoUpload
                      onPhotosChange={(photos) => handleInputChange('photos', photos)}
                      maxPhotos={6}
                      currentPhotos={profile.photos}
                      userId={currentUser?.uid}
                    />
                  </div>
                </div>

                <div className="animate-fade-in-up" style={{ animationDelay: '0.45s' }}>
                  <label className="block text-sm font-semibold text-foreground mb-3">
                    Interests <span className="text-destructive">*</span>
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {INTERESTS.map((interest, index) => (
                      <button
                        key={interest}
                        onClick={() => handleInterestToggle(interest)}
                        className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-smooth focus-visible-modern min-h-[44px] ${
                          profile.interests.includes(interest)
                            ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-primary hover:scale-[1.05] active:scale-[0.95]'
                            : 'bg-muted text-foreground hover:bg-muted/80 hover:scale-[1.02] active:scale-[0.98] border border-border'
                        }`}
                        style={{ animationDelay: `${index * 0.03}s` }}
                      >
                        {interest}
                      </button>
                    ))}
                  </div>
                  {profile.interests.length > 0 && (
                    <p className="text-sm text-muted-foreground mt-3 font-medium">
                      {profile.interests.length} {profile.interests.length === 1 ? 'interest' : 'interests'} selected
                    </p>
                  )}
                </div>

                {/* Profile prompts – questions for others to respond to on your Discover card */}
                <div className="animate-fade-in-up pt-6 border-t border-border space-y-4" style={{ animationDelay: '0.48s' }}>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-1">Profile prompts</h3>
                    <p className="text-sm text-muted-foreground">
                      Add questions for others to answer when they see your card in Discover. Drag to reorder.
                    </p>
                  </div>
                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handlePromptsDragEnd}>
                    <SortableContext items={prompts.map(p => p.id)} strategy={verticalListSortingStrategy}>
                      <div className="space-y-2">
                        {prompts.sort((a, b) => a.order - b.order).map(p => (
                          <SortablePromptRow key={p.id} prompt={p} onRemove={() => removePrompt(p.id)} />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                  <div className="flex flex-wrap gap-2">
                    {PROMPT_SUGGESTIONS.slice(0, 5).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => addPrompt(q)}
                        className="px-3 py-2 rounded-xl text-sm font-medium border border-border bg-muted/50 text-foreground hover:bg-muted transition-colors"
                      >
                        + {q.slice(0, 35)}{q.length > 35 ? '…' : ''}
                      </button>
                    ))}
                    {!showCustomPromptInput ? (
                      <button
                        type="button"
                        onClick={() => setShowCustomPromptInput(true)}
                        className="px-3 py-2 rounded-xl text-sm font-medium border border-primary/50 bg-primary/5 text-primary hover:bg-primary/10 transition-colors inline-flex items-center gap-1"
                      >
                        <Plus className="h-4 w-4" /> Write your own
                      </button>
                    ) : (
                      <div className="flex gap-2 flex-1 min-w-[200px]">
                        <input
                          type="text"
                          value={customPromptInput}
                          onChange={(e) => setCustomPromptInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && addPrompt(customPromptInput)}
                          placeholder="Your question..."
                          className="input-modern flex-1 min-w-0"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => addPrompt(customPromptInput)}
                          className="px-4 py-2 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:opacity-90"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowCustomPromptInput(false); setCustomPromptInput(''); }}
                          className="px-2 py-2 rounded-xl text-sm text-muted-foreground hover:bg-muted"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* More about you – optional, complete later */}
                <div className="animate-fade-in-up pt-6 border-t border-border space-y-6" style={{ animationDelay: '0.5s' }}>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-1">More about you</h3>
                    <p className="text-sm text-muted-foreground">Optional. You can complete these later.</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Spirituality</label>
                    <select
                      value={profile.spirituality || ''}
                      onChange={(e) => handleInputChange('spirituality', e.target.value)}
                      className="input-modern"
                    >
                      <option value="">Select (optional)</option>
                      {SPIRITUALITY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Do you believe sex only belongs within the bonds of marriage?
                    </label>
                    <div className="flex gap-3">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleInputChange('sexWithinMarriageOnly', opt === 'Yes')}
                          className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                            profile.sexWithinMarriageOnly === (opt === 'Yes')
                              ? 'border-primary bg-primary/10 text-foreground'
                              : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Are you a convert to the faith?</label>
                    <div className="flex gap-3">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleInputChange('convertToFaith', opt === 'Yes')}
                          className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                            profile.convertToFaith === (opt === 'Yes') ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Open to dating long-distance (3+ hours away)?</label>
                    <div className="flex gap-3">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleInputChange('openToLongDistance', opt === 'Yes')}
                          className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                            profile.openToLongDistance === (opt === 'Yes') ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Educational level (select all that apply)</label>
                    <div className="flex flex-wrap gap-2">
                      {EDUCATION_LEVELS.map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => handleEducationToggle(level)}
                          className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                            profile.educationLevel?.includes(level) ? 'bg-primary/10 border border-primary text-foreground' : 'border border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Profession</label>
                    <select
                      value={profile.profession || ''}
                      onChange={(e) => handleInputChange('profession', e.target.value)}
                      className="input-modern"
                    >
                      <option value="">Select (optional)</option>
                      {PROFESSIONS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Personality (select all that apply)</label>
                    <div className="flex flex-wrap gap-2">
                      {PERSONALITY_OPTIONS.map((trait) => (
                        <button
                          key={trait}
                          type="button"
                          onClick={() => handlePersonalityToggle(trait)}
                          className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                            profile.personalityTraits?.includes(trait) ? 'bg-primary/10 border border-primary text-foreground' : 'border border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {trait}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Political views</label>
                    <select
                      value={profile.politicalViews || ''}
                      onChange={(e) => handleInputChange('politicalViews', e.target.value)}
                      className="input-modern"
                    >
                      <option value="">Select (optional)</option>
                      {POLITICAL_VIEWS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Height</label>
                    <select
                      value={profile.height || ''}
                      onChange={(e) => handleInputChange('height', e.target.value)}
                      className="input-modern"
                    >
                      <option value="">Select (optional)</option>
                      {HEIGHT_OPTIONS.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Do you drink alcohol?</label>
                    <div className="flex gap-3">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleInputChange('drinksAlcohol', opt === 'Yes')}
                          className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                            profile.drinksAlcohol === (opt === 'Yes') ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Do you smoke?</label>
                    <div className="flex gap-3">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleInputChange('smokes', opt === 'Yes')}
                          className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                            profile.smokes === (opt === 'Yes') ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Do you have children?</label>
                    <div className="flex gap-3">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleInputChange('hasChildren', opt === 'Yes')}
                          className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                            profile.hasChildren === (opt === 'Yes') ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

            {/* Enhanced Action Buttons */}
            <div className="flex flex-col mt-10 pt-8 border-t border-border animate-fade-in-up">
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full btn-modern btn-modern-primary font-semibold text-lg py-4 px-6 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed min-h-[52px]"
              >
                {saving ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </span>
                ) : (
                  '💾 Save Changes'
                )}
              </button>
            </div>
          </div>
        </div>
            </>
          )}

          {settingsTab === 'preview' && (
            <div className="modern-card overflow-hidden animate-fade-in-up">
              <div className="p-6 lg:p-8 bg-background">
                {previewUser ? (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-lg lg:text-xl font-bold text-foreground mb-2">Preview profile</h2>
                      <p className="text-sm text-muted-foreground">
                        This is how your profile and Discover card appear to other members based on your saved details.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                      <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-3">Profile page preview</h3>
                        <div className="modern-card p-4 bg-background/70">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <p className="text-base font-bold text-foreground">
                                {previewUser.name}
                              </p>
                              <p className="text-sm text-muted-foreground flex items-center">
                                <span className="mr-1">📍</span>
                                {previewUser.city}
                              </p>
                            </div>
                            <span className="text-lg font-semibold text-primary">
                              {previewUser.age}
                            </span>
                          </div>
                          {previewUser.bio && (
                            <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3 mb-3">
                              {previewUser.bio}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            {previewUser.gender && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                {previewUser.gender}
                              </span>
                            )}
                            {previewUser.height && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                {previewUser.height}
                              </span>
                            )}
                            {previewUser.prayerFrequency && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                Prays · {previewUser.prayerFrequency}
                              </span>
                            )}
                            {previewUser.maritalStatus && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                {previewUser.maritalStatus}
                              </span>
                            )}
                            {previewUser.sexWithinMarriageOnly === true && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                Values Chastity
                              </span>
                            )}
                            {previewUser.spirituality && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                {previewUser.spirituality}
                              </span>
                            )}
                            {previewUser.convertToFaith === true && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                Convert to the faith
                              </span>
                            )}
                            {previewUser.openToLongDistance === true && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                Open to long-distance
                              </span>
                            )}
                            {previewUser.educationLevel?.map((level) => (
                              <span
                                key={level}
                                className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5"
                              >
                                {level}
                              </span>
                            ))}
                            {previewUser.profession && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                {previewUser.profession}
                              </span>
                            )}
                            {previewUser.personalityTraits?.map((trait) => (
                              <span
                                key={trait}
                                className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5"
                              >
                                {trait}
                              </span>
                            ))}
                            {previewUser.politicalViews && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                Political views · {previewUser.politicalViews}
                              </span>
                            )}
                            {previewUser.drinksAlcohol === false && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                Non-drinker
                              </span>
                            )}
                            {previewUser.smokes === false && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                Non-smoker
                              </span>
                            )}
                            {previewUser.hasChildren === true && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium border border-primary/30 text-foreground bg-primary/5">
                                Has children
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-3">Discover card preview</h3>
                        <ProfileCard
                          user={previewUser}
                          onLike={() => {}}
                          onPass={() => {}}
                          loading={false}
                          isPassed={false}
                          onExpand={undefined}
                        />
                        <p className="mt-2 text-xs text-muted-foreground">
                          This matches how your card appears in Discover, including name, age, city, photos, and interests.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <h2 className="text-lg lg:text-xl font-bold text-foreground">Preview profile</h2>
                    <p className="text-sm text-muted-foreground">
                      Fill in your basic profile details (name, age, city, photos, interests) and save your changes to see a preview.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default ProfileSettings;
