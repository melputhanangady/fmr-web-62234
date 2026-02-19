// Comprehensive input validation utilities for production security

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// Sanitization utilities
export const sanitizeString = (input: string): string => {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocols
    .replace(/on\w+=/gi, '') // Remove event handlers
    .slice(0, 1000); // Limit length
};

export const sanitizeHtml = (input: string): string => {
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '') // Remove iframe tags
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '') // Remove object tags
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '') // Remove embed tags
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, ''); // Remove event handlers
};

// User profile validation
export const validateName = (name: string): ValidationResult => {
  const errors: string[] = [];
  
  if (!name || name.trim().length === 0) {
    errors.push('Name is required');
  } else if (name.length < 2) {
    errors.push('Name must be at least 2 characters');
  } else if (name.length > 50) {
    errors.push('Name must be less than 50 characters');
  } else if (!/^[a-zA-Z\s'-]+$/.test(name)) {
    errors.push('Name can only contain letters, spaces, hyphens, and apostrophes');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateFirstName = (firstName: string): ValidationResult => {
  const errors: string[] = [];
  
  if (!firstName || firstName.trim().length === 0) {
    errors.push('First name is required');
  } else if (firstName.length < 2) {
    errors.push('First name must be at least 2 characters');
  } else if (firstName.length > 30) {
    errors.push('First name must be less than 30 characters');
  } else if (!/^[a-zA-Z'-]+$/.test(firstName)) {
    errors.push('First name can only contain letters, hyphens, and apostrophes');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateMiddleName = (middleName: string): ValidationResult => {
  const errors: string[] = [];
  
  if (middleName && middleName.trim().length > 0) {
    if (middleName.length < 2) {
      errors.push('Middle name must be at least 2 characters');
    } else if (middleName.length > 30) {
      errors.push('Middle name must be less than 30 characters');
    } else if (!/^[a-zA-Z'-]+$/.test(middleName)) {
      errors.push('Middle name can only contain letters, hyphens, and apostrophes');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateLastName = (lastName: string): ValidationResult => {
  const errors: string[] = [];
  // Last name is optional; if provided, validate format and length
  if (lastName && lastName.trim().length > 0) {
    if (lastName.length < 2) {
      errors.push('Last name must be at least 2 characters');
    } else if (lastName.length > 30) {
      errors.push('Last name must be less than 30 characters');
    } else if (!/^[a-zA-Z'-]+$/.test(lastName)) {
      errors.push('Last name can only contain letters, hyphens, and apostrophes');
    }
  }
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateAge = (age: number | string): ValidationResult => {
  const errors: string[] = [];
  const ageNum = typeof age === 'string' ? parseInt(age, 10) : age;
  
  if (isNaN(ageNum)) {
    errors.push('Age must be a valid number');
  } else if (ageNum < 18) {
    errors.push('You must be at least 18 years old');
  } else if (ageNum > 100) {
    errors.push('Age must be less than 100');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateBio = (bio: string): ValidationResult => {
  const errors: string[] = [];
  
  if (!bio || bio.trim().length === 0) {
    errors.push('Bio is required');
  } else if (bio.length < 10) {
    errors.push('Bio must be at least 10 characters');
  } else if (bio.length > 500) {
    errors.push('Bio must be less than 500 characters');
  } else if (bio.includes('<script') || bio.includes('javascript:')) {
    errors.push('Bio contains invalid content');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateCity = (city: string): ValidationResult => {
  const errors: string[] = [];
  
  if (!city || city.trim().length === 0) {
    errors.push('City is required');
  } else if (city.length < 2) {
    errors.push('City must be at least 2 characters');
  } else if (city.length > 50) {
    errors.push('City must be less than 50 characters');
  } else if (!/^[a-zA-Z\s-]+$/.test(city)) {
    errors.push('City can only contain letters, spaces, and hyphens');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateInterests = (interests: string[]): ValidationResult => {
  const errors: string[] = [];
  
  if (!interests || interests.length === 0) {
    errors.push('At least one interest is required');
  } else if (interests.length > 10) {
    errors.push('Maximum 10 interests allowed');
  } else {
    interests.forEach((interest, index) => {
      if (!interest || interest.trim().length === 0) {
        errors.push(`Interest ${index + 1} cannot be empty`);
      } else if (interest.length > 30) {
        errors.push(`Interest ${index + 1} must be less than 30 characters`);
      } else if (!/^[a-zA-Z\s-]+$/.test(interest)) {
        errors.push(`Interest ${index + 1} contains invalid characters`);
      }
    });
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validatePhotos = (photos: string[], required: boolean = true): ValidationResult => {
  const errors: string[] = [];
  
  if (required && (!photos || photos.length === 0)) {
    errors.push('At least one photo is required');
  } else if (photos && photos.length > 6) {
    errors.push('Maximum 6 photos allowed');
  } else if (photos && photos.length > 0) {
    photos.forEach((photo, index) => {
      if (!photo || photo.trim().length === 0) {
        errors.push(`Photo ${index + 1} is required`);
      } else if (!isValidImageUrl(photo)) {
        errors.push(`Photo ${index + 1} has an invalid URL`);
      }
    });
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validatePreferences = (preferences: {
  minAge: number;
  maxAge: number;
  interestedIn: string;
  cities: string[];
}): ValidationResult => {
  const errors: string[] = [];
  
  // Validate age range
  if (preferences.minAge < 18 || preferences.minAge > 100) {
    errors.push('Minimum age must be between 18 and 100');
  }
  
  if (preferences.maxAge < 18 || preferences.maxAge > 100) {
    errors.push('Maximum age must be between 18 and 100');
  }
  
  if (preferences.minAge > preferences.maxAge) {
    errors.push('Minimum age cannot be greater than maximum age');
  }
  
  // Validate interested in
  if (!['men', 'women', 'both'].includes(preferences.interestedIn)) {
    errors.push('Invalid preference for interested in');
  }
  
  // Validate cities
  if (preferences.cities.length > 5) {
    errors.push('Maximum 5 cities allowed in preferences');
  }
  
  preferences.cities.forEach((city, index) => {
    if (!city || city.trim().length === 0) {
      errors.push(`City preference ${index + 1} cannot be empty`);
    } else if (city.length > 50) {
      errors.push(`City preference ${index + 1} must be less than 50 characters`);
    }
  });
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Message validation
export const validateMessage = (text: string): ValidationResult => {
  const errors: string[] = [];
  
  if (!text || text.trim().length === 0) {
    errors.push('Message cannot be empty');
  } else if (text.length > 1000) {
    errors.push('Message must be less than 1000 characters');
  } else if (text.includes('<script') || text.includes('javascript:')) {
    errors.push('Message contains invalid content');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateMessageEdit = (text: string, originalTimestamp: Date): ValidationResult => {
  const errors: string[] = [];
  
  // Same validation as new messages
  if (!text || text.trim().length === 0) {
    errors.push('Message cannot be empty');
  } else if (text.length > 1000) {
    errors.push('Message must be less than 1000 characters');
  } else if (text.includes('<script') || text.includes('javascript:')) {
    errors.push('Message contains invalid content');
  }
  
  // Additional edit-specific validation
  const now = new Date();
  const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);
  
  if (originalTimestamp < fifteenMinutesAgo) {
    errors.push('Message can only be edited within 15 minutes of sending');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Email validation
export const validateEmail = (email: string): ValidationResult => {
  const errors: string[] = [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  if (!email || email.trim().length === 0) {
    errors.push('Email is required');
  } else if (!emailRegex.test(email)) {
    errors.push('Please enter a valid email address');
  } else if (email.length > 254) {
    errors.push('Email must be less than 254 characters');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Password validation
export const validatePassword = (password: string): ValidationResult => {
  const errors: string[] = [];
  
  if (!password || password.length === 0) {
    errors.push('Password is required');
  } else if (password.length < 6) {
    errors.push('Password must be at least 6 characters');
  } else if (password.length > 128) {
    errors.push('Password must be less than 128 characters');
  } else if (!/(?=.*[a-z])/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  } else if (!/(?=.*[A-Z])/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  } else if (!/(?=.*\d)/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Utility functions
export const isValidImageUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    const validProtocols = ['http:', 'https:'];
    const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    
    return validProtocols.includes(urlObj.protocol) &&
           validExtensions.some(ext => url.toLowerCase().includes(ext));
  } catch {
    return false;
  }
};

export const isValidUserId = (userId: string): boolean => {
  return userId && userId.length > 0 && userId.length < 100;
};

// Alias for backward compatibility
export const validateUserId = isValidUserId;

// Rate limiting (client-side basic check)
export const checkRateLimit = (action: string, userId: string): boolean => {
  const key = `rate_limit_${action}_${userId}`;
  const now = Date.now();
  const lastAction = localStorage.getItem(key);
  
  if (lastAction) {
    const timeDiff = now - parseInt(lastAction, 10);
    const minInterval = getMinInterval(action);
    
    if (timeDiff < minInterval) {
      return false;
    }
  }
  
  localStorage.setItem(key, now.toString());
  return true;
};

const getMinInterval = (action: string): number => {
  switch (action) {
    case 'like':
    case 'pass':
      return 1000; // 1 second between likes/passes
    case 'message':
      return 500; // 0.5 seconds between messages
    case 'profile_update':
      return 5000; // 5 seconds between profile updates
    default:
      return 1000;
  }
};

// Comprehensive user profile validation
export const validateUserProfile = (profile: {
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
    interestedIn: string;
    cities: string[];
  };
  // MatchMaker-specific fields
  businessName?: string;
  contactEmail?: string;
  experience?: number;
  professionalBio?: string;
}, requirePhotos: boolean = true, role?: string): ValidationResult => {
  const allErrors: string[] = [];
  
  // Validate name fields if they exist (new structure)
  if (profile.firstName !== undefined || profile.lastName !== undefined) {
    const firstNameResult = validateFirstName(profile.firstName || '');
    const middleNameResult = validateMiddleName(profile.middleName || '');
    const lastNameResult = validateLastName(profile.lastName || '');
    
    allErrors.push(...firstNameResult.errors);
    allErrors.push(...middleNameResult.errors);
    allErrors.push(...lastNameResult.errors);
  } else {
    // Fallback to old name validation
    const nameResult = validateName(profile.name);
    allErrors.push(...nameResult.errors);
  }
  
  // Validate other fields
  const ageResult = validateAge(profile.age);
  const bioResult = validateBio(profile.bio);
  const cityResult = validateCity(profile.city);
  const photosResult = validatePhotos(profile.photos, requirePhotos);
  
  // Skip interests validation for MatchMaker users
  if (role !== 'matchmaker') {
    const interestsResult = validateInterests(profile.interests);
    allErrors.push(...interestsResult.errors);
  }
  
  // Skip preferences validation for MatchMaker users
  if (role !== 'matchmaker') {
    const preferencesResult = validatePreferences(profile.preferences);
    allErrors.push(...preferencesResult.errors);
  }
  
  // Add MatchMaker-specific validation
  if (role === 'matchmaker') {
    // Validate MatchMaker fields if they exist in the profile
    if (profile.businessName !== undefined) {
      if (!profile.businessName || profile.businessName.trim().length === 0) {
        allErrors.push('Business name is required for MatchMaker users');
      } else if (profile.businessName.length > 100) {
        allErrors.push('Business name must be less than 100 characters');
      }
    }
    
    if (profile.contactEmail !== undefined) {
      const emailResult = validateEmail(profile.contactEmail);
      allErrors.push(...emailResult.errors);
    }
    
    if (profile.experience !== undefined) {
      if (profile.experience < 0) {
        allErrors.push('Experience must be a positive number');
      } else if (profile.experience > 50) {
        allErrors.push('Experience cannot exceed 50 years');
      }
    }
    
    if (profile.professionalBio !== undefined) {
      if (!profile.professionalBio || profile.professionalBio.trim().length === 0) {
        allErrors.push('Professional bio is required for MatchMaker users');
      } else if (profile.professionalBio.length < 10) {
        allErrors.push('Professional bio must be at least 10 characters');
      } else if (profile.professionalBio.length > 1000) {
        allErrors.push('Professional bio must be less than 1000 characters');
      }
    }
  }
  
  // Collect all errors
  allErrors.push(...ageResult.errors);
  allErrors.push(...bioResult.errors);
  allErrors.push(...cityResult.errors);
  allErrors.push(...photosResult.errors);
  
  return {
    isValid: allErrors.length === 0,
    errors: allErrors
  };
};
