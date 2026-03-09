export type UserRole = 'regular' | 'matchmaker' | 'admin';

export interface ProfilePrompt {
  id: string;
  question: string;
  order: number;
}

export interface PromptResponse {
  id?: string;
  responderId: string;
  promptOwnerId: string;
  promptId: string;
  responseText: string;
  createdAt: Date;
  matchId?: string;
  migrated?: boolean;
}

export interface User {
  id: string;
  name: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  age: number;
  bio: string;
  city: string;
  interests: string[];
  photos: string[];
  gender?: 'Male' | 'Female' | string;
  // Additional profile fields
  hobbies?: string[];
  education?: string;
  occupation?: string;
  height?: string;
  relationshipStatus?: string;
  lookingFor?: string;
  lifestyle?: string[];
  personality?: string[];
  dealBreakers?: string[];
  funFacts?: string[];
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
  birthDate?: string;
  spirituality?: string;
  convertToFaith?: boolean | null;
  openToLongDistance?: boolean | null;
  educationLevel?: string[];
  profession?: string;
  personalityTraits?: string[];
  politicalViews?: string;
  drinksAlcohol?: boolean | null;
  smokes?: boolean | null;
  hasChildren?: boolean | null;
  likedUsers: string[];
  passedUsers: string[];
  matches: string[];
  prompts?: ProfilePrompt[];
  // Role and verification
  role: UserRole;
  isMatchmakerVerified?: boolean;
  matchmakerInfo?: MatchmakerInfo;
}

export interface MatchmakerInfo {
  businessName: string;
  licenseNumber?: string;
  experience: number; // years
  specialties: string[];
  contactEmail: string;
  phoneNumber?: string;
  website?: string;
  socialMedia?: {
    instagram?: string;
    linkedin?: string;
    facebook?: string;
  };
  bio: string;
  profilePhoto?: string;
  verificationDocuments?: string[]; // URLs to uploaded documents
  isVerified: boolean;
  verifiedAt?: Date;
  verifiedBy?: string; // Admin user ID who verified
}

export interface Match {
  id: string;
  users: string[];
  createdAt: Date;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date;
  read: boolean;
  // NEW FIELDS:
  status: 'sending' | 'sent' | 'delivered' | 'read';
  editedAt?: Date;
  isEdited?: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
}

export interface ChatUser {
  id: string;
  name: string;
  photos: string[];
  lastMessage?: string;
  lastMessageTime?: Date;
  unreadCount: number;
}

export interface TypingIndicator {
  userId: string;
  userName: string;
  matchId: string;
  timestamp: Date;
}
