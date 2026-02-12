import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWaitlistCampaign } from '../../contexts/WaitlistCampaignContext';
import Signup from './Signup';

/**
 * When waitlist campaign is active, redirects /signup to /waitlist.
 * When campaign is inactive, renders the Signup page.
 */
const SignupOrRedirect: React.FC = () => {
  const { isCampaignActive, loading } = useWaitlistCampaign();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isCampaignActive) {
      navigate('/waitlist', { replace: true });
    }
  }, [loading, isCampaignActive, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500" />
          <p className="mt-4 text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }

  if (isCampaignActive) {
    return null;
  }

  return <Signup />;
};

export default SignupOrRedirect;
