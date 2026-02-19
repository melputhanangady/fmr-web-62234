import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

/**
 * "Check your email" waiting page after signup.
 * Resend button and optional "I've verified" for users who verified in another tab.
 */
const VerifyEmail: React.FC = () => {
  const { currentUser, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleResend = async () => {
    if (!currentUser) return;
    try {
      setResending(true);
      await resendVerificationEmail();
      toast({ title: 'Sent', description: 'Verification email sent. Check your inbox.' });
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to resend',
        variant: 'destructive',
      });
    } finally {
      setResending(false);
    }
  };

  const handleIveVerified = async () => {
    if (!currentUser) return;
    try {
      setChecking(true);
      await currentUser.reload();
      if (currentUser.emailVerified) {
        navigate('/onboarding', { replace: true });
      } else {
        toast({
          title: 'Not verified yet',
          description: 'Click the link in your email, or try resending.',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Something went wrong',
        variant: 'destructive',
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Check your email</h1>
        <p className="text-gray-600 mb-6">
          We sent a verification link to <strong>{currentUser?.email}</strong>. Click the link to continue to onboarding.
        </p>
        <div className="space-y-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleResend}
            disabled={resending}
            className="w-full"
          >
            {resending ? 'Sending…' : 'Resend verification email'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleIveVerified}
            disabled={checking}
            className="w-full"
          >
            {checking ? 'Checking…' : "I've verified my email"}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground mt-6">
          Opened the link in another tab? Click &quot;I&apos;ve verified my email&quot; to continue.
        </p>
      </div>
    </div>
  );
};

export default VerifyEmail;
