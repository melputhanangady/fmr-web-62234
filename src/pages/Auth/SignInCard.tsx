import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useWaitlistCampaign } from '../../contexts/WaitlistCampaignContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

const SignInCard: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { isCampaignActive, loading: campaignLoading } = useWaitlistCampaign();
  const redirectTo = searchParams.get('redirect') || '/';
  const verified = searchParams.get('verified') === '1';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({
        title: 'Error',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }
    try {
      setLoading(true);
      await login(email, password);
      toast({ title: 'Success', description: verified ? 'Email verified! Welcome back.' : 'Welcome back!' });
      navigate(redirectTo, { replace: true });
    } catch (error: any) {
      console.error('Login error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to log in',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md shadow-modern border-border bg-card/95 backdrop-blur-sm animate-fade-in [animation-delay:200ms] opacity-0">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-2xl sm:text-3xl font-bold">Welcome back</CardTitle>
        <CardDescription>
          {verified ? 'Email verified! Sign in to continue to onboarding.' : 'Sign in to find your perfect match'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="hero-email" className="text-sm font-medium">
              Email address
            </label>
            <Input
              id="hero-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="transition-smooth"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="hero-password" className="text-sm font-medium">
              Password
            </label>
            <Input
              id="hero-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              className="transition-smooth"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full transition-smooth">
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <div className="mt-5 text-center">
          <p className="text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            {!campaignLoading && !isCampaignActive ? (
              <Link to="/signup" className="text-primary hover:text-primary/80 font-semibold">
                Sign up
              </Link>
            ) : (
              <Link to="/waitlist" className="text-primary hover:text-primary/80 font-semibold">
                Join the waitlist
              </Link>
            )}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default SignInCard;
