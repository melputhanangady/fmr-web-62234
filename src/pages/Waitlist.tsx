import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { submitWaitlistEntry } from '@/services/waitlistService';

const Waitlist: React.FC = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      toast({
        title: 'Error',
        description: 'Please fill in first name, last name, and email.',
        variant: 'destructive',
      });
      return;
    }
    try {
      setLoading(true);
      setSubmitted(false);
      await submitWaitlistEntry(firstName, lastName, email);
      setSubmitted(true);
      setFirstName('');
      setLastName('');
      setEmail('');
      toast({
        title: "You're on the list",
        description: "We'll notify you when we launch.",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-subtle flex flex-col">
      <div className="flex-1 max-w-2xl mx-auto px-4 py-12 text-foreground w-full">
        <div className="flex items-center gap-3 mb-8">
          <Link to="/login" className="flex items-center gap-2 text-foreground hover:opacity-80 transition-opacity">
            <span className="text-4xl">💕</span>
            <span className="text-2xl font-bold text-primary">FindMyRib</span>
          </Link>
        </div>
        <Card className="border-border shadow-modern bg-card/95 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl">Join the waitlist</CardTitle>
            <CardDescription>
              Interested in FindMyRib? Enter your name and email and we&apos;ll notify you when we launch.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {submitted ? (
              <p className="text-primary font-medium">You&apos;re on the list. We&apos;ll be in touch!</p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="waitlist-firstName">First name</Label>
                    <Input
                      id="waitlist-firstName"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Jane"
                      disabled={loading}
                      autoComplete="given-name"
                      className="border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="waitlist-lastName">Last name</Label>
                    <Input
                      id="waitlist-lastName"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Smith"
                      disabled={loading}
                      autoComplete="family-name"
                      className="border-border"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="waitlist-email">Email address</Label>
                  <Input
                    id="waitlist-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@example.com"
                    disabled={loading}
                    autoComplete="email"
                    className="border-border"
                  />
                </div>
                <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                  {loading ? 'Submitting…' : 'Join waitlist'}
                </Button>
              </form>
            )}
        </CardContent>
        </Card>
        <div className="mt-8">
          <Link
            to="/login"
            className="inline-flex items-center text-primary font-semibold hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Waitlist;
