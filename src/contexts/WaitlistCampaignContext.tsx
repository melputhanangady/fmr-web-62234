import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

interface WaitlistCampaignContextType {
  /** Whether the waitlist campaign is active (default true if doc missing). */
  isCampaignActive: boolean;
  /** Still loading the config. */
  loading: boolean;
  /** Set campaign active state (admin only; Firestore rules enforce). */
  setCampaignActive: (active: boolean) => Promise<void>;
}

const WaitlistCampaignContext = createContext<WaitlistCampaignContextType | undefined>(undefined);

export const useWaitlistCampaign = () => {
  const context = useContext(WaitlistCampaignContext);
  if (context === undefined) {
    throw new Error('useWaitlistCampaign must be used within a WaitlistCampaignProvider');
  }
  return context;
};

interface WaitlistCampaignProviderProps {
  children: React.ReactNode;
}

export const WaitlistCampaignProvider: React.FC<WaitlistCampaignProviderProps> = ({ children }) => {
  const [isCampaignActive, setIsCampaignActive] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const configRef = doc(db, 'config', 'waitlistCampaign');
    const unsubscribe = onSnapshot(
      configRef,
      (snapshot) => {
        const data = snapshot.exists() ? snapshot.data() : null;
        setIsCampaignActive(data?.active ?? true);
        setLoading(false);
      },
      (error) => {
        console.error('Waitlist campaign config error:', error);
        setIsCampaignActive(true);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const setCampaignActive = async (active: boolean) => {
    await setDoc(doc(db, 'config', 'waitlistCampaign'), { active });
  };

  return (
    <WaitlistCampaignContext.Provider value={{ isCampaignActive, loading, setCampaignActive }}>
      {children}
    </WaitlistCampaignContext.Provider>
  );
};
