import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../config/firebase';
import PhotoUpload from '../../components/PhotoUpload/PhotoUpload';
import { isDemoMode } from '../../utils/demoMode';
import { savePhotosToLocal, getUserPhotos } from '../../utils/photoStorage';
import { useToast } from '@/hooks/use-toast';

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
  };
}

const ProfileSettings: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences'>('profile');
  const [userRole, setUserRole] = useState<'regular' | 'matchmaker' | 'admin'>('regular');
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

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
      cities: []
    }
  });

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
              preferences: userData.preferences || {
                minAge: 18,
                maxAge: 35,
                interestedIn: 'both',
                cities: []
              }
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
            
            setProfile({
              name: userData.name || '',
              firstName: userData.firstName || '',
              middleName: userData.middleName || '',
              lastName: userData.lastName || '',
              age: userData.age || 25,
              bio: userData.bio || '',
              city: userData.city || '',
              interests: userData.interests || [],
              photos: photos,
              preferences: userData.preferences || {
                minAge: 18,
                maxAge: 35,
                interestedIn: 'both',
                cities: []
              }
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

  const handlePreferenceChange = (field: string, value: any) => {
    setProfile(prev => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        [field]: value
      }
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

  const handleCityToggle = (city: string) => {
    setProfile(prev => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        cities: prev.preferences.cities.includes(city)
          ? prev.preferences.cities.filter(c => c !== city)
          : [...prev.preferences.cities, city]
      }
    }));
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
        // In demo mode, store in localStorage
        const profileData = {
          ...profile,
          updatedAt: new Date()
        };
        localStorage.setItem('demo-user-profile', JSON.stringify(profileData));
        toast({
          title: "Success",
          description: "Profile updated successfully! (Demo mode)",
        });
      } else {
        // In production mode, save to Firebase
        // Note: savePhotosToLocal does nothing in production mode (photos are in Firebase Storage)
        savePhotosToLocal(currentUser.uid, profile.photos);
        
        // Store profile data with photo URLs
        const profileData = {
          name: profile.name || `${profile.firstName} ${profile.middleName} ${profile.lastName}`.trim(),
          firstName: profile.firstName,
          middleName: profile.middleName,
          lastName: profile.lastName,
          age: profile.age,
          bio: profile.bio,
          city: profile.city,
          interests: profile.interests,
          photos: profile.photos, // Save photo URLs to Firestore
          preferences: profile.preferences,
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

  return (
    <div className="min-h-screen gradient-subtle p-4 lg:p-6">
      <div className="max-w-4xl mx-auto animate-fade-in-up">
        {/* Modern Header */}
        <div className="modern-card overflow-hidden mb-6 animate-fade-in-down">
          <div className="gradient-primary p-6 lg:p-8 text-white relative overflow-hidden">
            <div className="absolute inset-0 opacity-20" style={{
              backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.3) 0%, transparent 50%)'
            }}></div>
            <div className="relative z-10">
              <h1 className="text-3xl lg:text-4xl font-bold mb-2 animate-fade-in-up">Profile Settings</h1>
              <p className="text-white/90 text-base lg:text-lg animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                Manage your profile and preferences
              </p>
            </div>
          </div>

          {/* Modern Tabs */}
          <div className="bg-background border-b border-border">
            <nav className="flex px-4 lg:px-6">
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-6 py-4 text-sm font-semibold relative transition-smooth ${
                  activeTab === 'profile'
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Profile
                {activeTab === 'profile' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-secondary animate-fade-in-up"></div>
                )}
              </button>
              {/* Hide Preferences tab for MatchMaker users */}
              {userRole !== 'matchmaker' && (
                <button
                  onClick={() => setActiveTab('preferences')}
                  className={`px-6 py-4 text-sm font-semibold relative transition-smooth ${
                    activeTab === 'preferences'
                      ? 'text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Preferences
                  {activeTab === 'preferences' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-secondary animate-fade-in-up"></div>
                  )}
                </button>
              )}
            </nav>
          </div>

          {/* Content */}
          <div className="p-6 lg:p-8 bg-background">
            {activeTab === 'profile' ? (
              <div className="space-y-8 animate-fade-in-up">
                <div>
                  <h2 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">Edit Profile</h2>
                  <p className="text-muted-foreground">Update your personal information</p>
                </div>
                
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
              </div>
            ) : (
              <div className="space-y-8 animate-fade-in-up">
                <div>
                  <h2 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">Match Preferences</h2>
                  <p className="text-muted-foreground">Customize who you see in Discover</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Min Age
                    </label>
                    <input
                      type="number"
                      min="18"
                      max="100"
                      value={profile.preferences.minAge}
                      onChange={(e) => handlePreferenceChange('minAge', parseInt(e.target.value))}
                      className="input-modern"
                    />
                  </div>
                  <div className="animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Max Age
                    </label>
                    <input
                      type="number"
                      min="18"
                      max="100"
                      value={profile.preferences.maxAge}
                      onChange={(e) => handlePreferenceChange('maxAge', parseInt(e.target.value))}
                      className="input-modern"
                    />
                  </div>
                </div>

                <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Interested in
                  </label>
                  <select
                    value={profile.preferences.interestedIn}
                    onChange={(e) => handlePreferenceChange('interestedIn', e.target.value)}
                    className="input-modern"
                  >
                    <option value="both">Everyone</option>
                    <option value="men">Men</option>
                    <option value="women">Women</option>
                  </select>
                </div>

                <div className="animate-fade-in-up" style={{ animationDelay: '0.25s' }}>
                  <label className="block text-sm font-semibold text-foreground mb-3">
                    Cities to match in <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <div className="modern-card p-4 max-h-60 overflow-y-auto">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {CITIES.map((city, index) => (
                        <button
                          key={city}
                          onClick={() => handleCityToggle(city)}
                          className={`px-3 py-2 rounded-xl text-sm font-medium transition-smooth focus-visible-modern min-h-[40px] ${
                            profile.preferences.cities.includes(city)
                              ? 'bg-secondary text-secondary-foreground shadow-modern hover:scale-[1.05] active:scale-[0.95]'
                              : 'bg-muted text-foreground hover:bg-muted/80 hover:scale-[1.02] active:scale-[0.98] border border-border'
                          }`}
                          style={{ animationDelay: `${index * 0.02}s` }}
                        >
                          {city}
                        </button>
                      ))}
                    </div>
                  </div>
                  {profile.preferences.cities.length > 0 && (
                    <p className="text-sm text-muted-foreground mt-3 font-medium">
                      {profile.preferences.cities.length} {profile.preferences.cities.length === 1 ? 'city' : 'cities'} selected
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Enhanced Action Buttons */}
            <div className="flex flex-col space-y-3 mt-10 pt-8 border-t border-border animate-fade-in-up">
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
              
              <button
                onClick={handleLogout}
                className="w-full px-6 py-4 border-2 border-destructive/30 text-destructive rounded-xl hover:bg-destructive/10 transition-smooth font-semibold min-h-[52px] focus-visible-modern"
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default ProfileSettings;
