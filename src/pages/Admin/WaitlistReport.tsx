import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useWaitlistCampaign } from '../../contexts/WaitlistCampaignContext';
import type { WaitlistEntry } from '../../services/waitlistService';
import { Users, Megaphone, Download } from 'lucide-react';

const WaitlistReport: React.FC = () => {
  const [entries, setEntries] = useState<WaitlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [campaignToggling, setCampaignToggling] = useState(false);
  const { toast } = useToast();
  const { isCampaignActive, setCampaignActive } = useWaitlistCampaign();

  const handleToggleCampaign = async () => {
    try {
      setCampaignToggling(true);
      await setCampaignActive(!isCampaignActive);
      toast({
        title: isCampaignActive ? 'Campaign deactivated' : 'Campaign activated',
        description: isCampaignActive
          ? 'Landing page now shows Sign up. /signup is available.'
          : 'Landing page now shows Join the waitlist. /signup redirects to /waitlist.',
      });
    } catch (error) {
      console.error('Toggle campaign error:', error);
      toast({
        title: 'Error',
        description: 'Failed to update campaign. You may need admin access.',
        variant: 'destructive',
      });
    } finally {
      setCampaignToggling(false);
    }
  };

  useEffect(() => {
    const waitlistRef = collection(db, 'waitlist');
    const q = query(waitlistRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: WaitlistEntry[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const createdAt = data.createdAt instanceof Timestamp
            ? data.createdAt.toDate()
            : (data.createdAt?.toDate?.() ?? new Date(0));
          return {
            id: docSnap.id,
            firstName: data.firstName ?? '',
            lastName: data.lastName ?? '',
            email: data.email ?? '',
            createdAt,
            source: data.source,
          };
        });
        setEntries(list);
        setLoading(false);
      },
      (error) => {
        console.error('Waitlist listener error:', error);
        setLoading(false);
        toast({
          title: 'Error',
          description: 'Failed to load waitlist. You may need admin access.',
          variant: 'destructive',
        });
      }
    );

    return () => unsubscribe();
  }, [toast]);

  const formatDate = (d: Date) => {
    return d.getTime() ? d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) : '—';
  };

  const escapeCsvField = (value: string): string => {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const exportToCsv = () => {
    const headers = ['First name', 'Last name', 'Email', 'Date', 'Source'];
    const rows = entries.map((entry) => [
      escapeCsvField(entry.firstName),
      escapeCsvField(entry.lastName),
      escapeCsvField(entry.email),
      entry.createdAt.getTime()
        ? entry.createdAt.toISOString()
        : '',
      escapeCsvField(entry.source ?? ''),
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Exported', description: 'Waitlist exported to CSV.' });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500" />
          <p className="mt-4 text-muted-foreground">Loading waitlist…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 p-6 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Waitlist report</h1>
          <p className="text-muted-foreground">Live list of users who joined the waitlist</p>
        </div>

        <Card className="border-border shadow-modern mb-6">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0 pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="h-4 w-4" />
              Waitlist campaign
            </CardTitle>
            <Button
              variant={isCampaignActive ? 'destructive' : 'default'}
              size="sm"
              onClick={handleToggleCampaign}
              disabled={campaignToggling}
              className="w-full sm:w-auto shrink-0"
            >
              {campaignToggling ? 'Updating…' : isCampaignActive ? 'Deactivate campaign' : 'Activate campaign'}
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-sm text-muted-foreground">
              {isCampaignActive
                ? 'Campaign is on: landing page shows "Join the waitlist" and /signup redirects to /waitlist.'
                : 'Campaign is off: landing page shows "Sign up" and /signup shows the sign-up form.'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-modern">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0 pb-2">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Total signups: {entries.length}
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={exportToCsv}
              disabled={entries.length === 0}
              className="w-full sm:w-auto shrink-0"
            >
              <Download className="h-4 w-4 mr-2" />
              Export to CSV
            </Button>
          </CardHeader>
          <CardContent>
            {entries.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center">No waitlist entries yet.</p>
            ) : (
              <div className="overflow-x-auto rounded-md border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>First name</TableHead>
                      <TableHead>Last name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="hidden sm:table-cell">Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium">{entry.firstName}</TableCell>
                        <TableCell>{entry.lastName}</TableCell>
                        <TableCell className="break-all">{entry.email}</TableCell>
                        <TableCell className="text-muted-foreground whitespace-nowrap">
                          {formatDate(entry.createdAt)}
                        </TableCell>
                        <TableCell className="text-muted-foreground hidden sm:table-cell">
                          {entry.source ?? '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default WaitlistReport;
