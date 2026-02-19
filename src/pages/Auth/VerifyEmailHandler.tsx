import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { auth } from '../../config/firebase';
import { applyActionCode } from 'firebase/auth';

/**
 * Public route: /verify-email-handler?mode=verifyEmail&oobCode=...
 * Applies the email verification code, then redirects to onboarding (same device)
 * or to login with redirect=/onboarding (different device).
 */
const VerifyEmailHandler: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'redirecting' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const oobCode = searchParams.get('oobCode');
    const mode = searchParams.get('mode');

    if (mode !== 'verifyEmail' || !oobCode) {
      setStatus('error');
      setErrorMessage('Invalid or missing verification link.');
      return;
    }

    let cancelled = false;

    const run = async () => {
      try {
        await applyActionCode(auth, oobCode);
        if (cancelled) return;
        setStatus('redirecting');

        let user = auth.currentUser;
        if (!user) {
          await new Promise((r) => setTimeout(r, 1200));
          user = auth.currentUser;
        }
        if (user) {
          await user.reload();
          if (cancelled) return;
          window.location.href = '/onboarding';
        } else {
          window.location.href = '/login?verified=1&redirect=/onboarding';
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Verify email error:', err);
        setStatus('error');
        setErrorMessage(err instanceof Error ? err.message : 'Verification failed. The link may have expired.');
      }
    };

    run();
    return () => { cancelled = true; };
  }, [searchParams]);

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
          <h1 className="text-xl font-semibold text-destructive mb-2">Verification failed</h1>
          <p className="text-muted-foreground mb-6">{errorMessage}</p>
          <a href="/login" className="text-primary font-medium hover:underline">Return to sign in</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4" />
        <p className="text-muted-foreground">
          {status === 'verifying' ? 'Verifying your email…' : 'Redirecting to onboarding…'}
        </p>
      </div>
    </div>
  );
};

export default VerifyEmailHandler;
