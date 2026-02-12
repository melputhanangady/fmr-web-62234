import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { WaitlistCampaignProvider } from './contexts/WaitlistCampaignContext';
import ProtectedRoute from './components/Layout/ProtectedRoute';
import AppLayout from './components/Layout/AppLayout';

// Pages
import Login from './pages/Auth/Login';
import SignupOrRedirect from './pages/Auth/SignupOrRedirect';
import About from './pages/About';
import Contact from './pages/Contact';
import Waitlist from './pages/Waitlist';
import PalettePreview from './pages/Design/PalettePreview';
import ProfileSetupRevamp from './pages/Onboarding/ProfileSetupRevamp';
import PreferencesRevamp from './pages/Preferences/PreferencesRevamp';
import DiscoverQueue from './pages/Discover/DiscoverQueue';
import MatchesList from './pages/Matches/MatchesList';
import ChatRoom from './pages/Chat/ChatRoom';
import ProfileSettings from './pages/Profile/ProfileSettings';
import UserProfile from './pages/Profile/UserProfile';
import LikesList from './pages/Likes/LikesList';
import PassedList from './pages/Passed/PassedList';
import LikedByList from './pages/LikedBy/LikedByList';
import MatchDebugger from './pages/Debug/MatchDebugger';
import ChatDebugger from './pages/Debug/ChatDebugger';
import RateLimitDebugger from './pages/Debug/RateLimitDebugger';
import MatchDataCollector from './pages/Admin/MatchDataCollector';
import WaitlistReport from './pages/Admin/WaitlistReport';
import MatchMakerProfile from './pages/MatchMaker/MatchMakerProfile';
import BulkUpload from './pages/MatchMaker/BulkUpload';
import AdminRoute from './components/AdminRoute';
import MatchMakerRoute from './components/MatchMakerRoute';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Router>
            <WaitlistCampaignProvider>
        <div className="min-h-screen">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignupOrRedirect />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/waitlist" element={<Waitlist />} />
            <Route path="/palette-preview" element={<PalettePreview />} />
            
            {/* Protected routes */}
            <Route 
              path="/onboarding" 
              element={
                <ProtectedRoute requireProfile={false}>
                  <ProfileSetupRevamp />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/preferences" 
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <PreferencesRevamp />
                  </AppLayout>
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/discover" 
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <DiscoverQueue />
                  </AppLayout>
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/matches" 
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <MatchesList />
                  </AppLayout>
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/chat/:userId" 
              element={
                <ProtectedRoute>
                  <ChatRoom />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/profile" 
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <ProfileSettings />
                  </AppLayout>
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/profile/:userId" 
              element={
                <ProtectedRoute>
                  <UserProfile />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/likes" 
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <LikesList />
                  </AppLayout>
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/passed" 
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <PassedList />
                  </AppLayout>
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/liked-by" 
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <LikedByList />
                  </AppLayout>
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/debug/matches" 
              element={
                <ProtectedRoute>
                  <MatchDebugger />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/debug/chat" 
              element={
                <ProtectedRoute>
                  <ChatDebugger />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/debug/rate-limits" 
              element={
                <ProtectedRoute>
                  <RateLimitDebugger />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/admin/match-data" 
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <MatchDataCollector />
                  </AdminRoute>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/waitlist" 
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <WaitlistReport />
                  </AdminRoute>
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/matchmaker/profile" 
              element={
                <ProtectedRoute>
                  <MatchMakerRoute>
                    <AppLayout>
                      <MatchMakerProfile />
                    </AppLayout>
                  </MatchMakerRoute>
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/matchmaker/bulk-upload" 
              element={
                <ProtectedRoute>
                  <MatchMakerRoute>
                    <AppLayout>
                      <BulkUpload />
                    </AppLayout>
                  </MatchMakerRoute>
                </ProtectedRoute>
              } 
            />
            
            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/discover" replace />} />
            
            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/discover" replace />} />
          </Routes>
          
      </div>
          {/* Toast notifications */}
          <Toaster />
          <Sonner />
            </WaitlistCampaignProvider>
        </Router>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
  );
}

export default App;