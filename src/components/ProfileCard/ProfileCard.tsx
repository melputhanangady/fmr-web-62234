import React, { useState } from 'react';
import type { User } from '../../types';

interface ProfileCardProps {
  user: User;
  onLike: () => void;
  onPass: () => void;
  loading?: boolean;
  onExpand?: () => void;
  isPassed?: boolean;
  /** When set, the card shows response inputs for prompts (e.g. in Discover). Must be the viewer's user id. */
  currentUserId?: string;
  /** Callback when the viewer sends a response to a prompt. Only used when currentUserId is set. (promptId, responseText, questionText for chat format "{ Question } Re: { Answer }".) */
  onPromptResponse?: (promptId: string, responseText: string, questionText?: string) => void;
}

const ProfileCard: React.FC<ProfileCardProps> = ({
  user,
  onLike,
  onPass,
  loading = false,
  onExpand,
  isPassed = false,
  currentUserId,
  onPromptResponse,
}) => {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [promptResponseText, setPromptResponseText] = useState<Record<string, string>>({});
  const [sendingPromptId, setSendingPromptId] = useState<string | null>(null);

  const canRespondToPrompts = Boolean(
    currentUserId && onPromptResponse && user.id !== currentUserId && (user.prompts?.length ?? 0) > 0
  );

  const handleSendPromptResponse = async (promptId: string, questionText: string) => {
    const text = (promptResponseText[promptId] ?? '').trim();
    if (!text || !onPromptResponse) return;
    setSendingPromptId(promptId);
    try {
      onPromptResponse(promptId, text, questionText);
      setPromptResponseText((prev) => {
        const next = { ...prev };
        delete next[promptId];
        return next;
      });
    } finally {
      setSendingPromptId(null);
    }
  };

  const nextPhoto = () => {
    setCurrentPhotoIndex((prev) => 
      prev === user.photos.length - 1 ? 0 : prev + 1
    );
  };

  const prevPhoto = () => {
    setCurrentPhotoIndex((prev) => 
      prev === 0 ? user.photos.length - 1 : prev - 1
    );
  };

  return (
    <div 
      className="profile-card-modern relative w-full max-w-md mx-auto cursor-pointer animate-scale-in hover-lift transition-smooth"
      onClick={onExpand}
    >
      {/* Photo carousel */}
      <div className="profile-image-wrapper relative min-h-[18rem] h-[20rem] bg-muted">
        {user.photos.length > 0 ? (
          <>
            <img
              src={user.photos[currentPhotoIndex]}
              alt={`${user.name} photo ${currentPhotoIndex + 1}`}
              className="w-full h-full object-cover"
            />
            
            {/* Photo indicators */}
            {user.photos.length > 1 && (
              <div className="absolute top-4 left-4 flex space-x-2 z-10 animate-fade-in-down">
                {user.photos.map((_, index) => (
                  <div
                    key={index}
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      index === currentPhotoIndex 
                        ? 'bg-white shadow-lg scale-125' 
                        : 'bg-white/50 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Navigation arrows */}
            {user.photos.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); prevPhoto(); }}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white p-3 rounded-full transition-smooth hover:scale-110 focus-visible-modern z-10 shadow-modern"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); nextPhoto(); }}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white p-3 rounded-full transition-smooth hover:scale-110 focus-visible-modern z-10 shadow-modern"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}
            
            {/* Gradient overlay */}
            <div className="profile-image-gradient" />
          </>
        ) : (
          <div className="relative w-full h-full bg-muted/80 text-muted-foreground">
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 translate-y-0.5">
              <svg className="w-16 h-16 shrink-0 block" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium m-0 leading-tight">No photos</p>
            </div>
          </div>
        )}
      </div>

      {/* Profile info */}
      <div className="profile-card-content p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-foreground animate-fade-in-up">{user.name}</h2>
          <span className="text-lg font-semibold text-primary animate-fade-in-up">{user.age}</span>
        </div>

        <div className="flex items-center text-foreground mb-4 animate-fade-in-up">
          <svg className="w-4 h-4 mr-2 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="font-medium">{user.city}</span>
        </div>

        {user.bio && (
          <p className="text-foreground mb-4 leading-relaxed animate-fade-in-up">{user.bio}</p>
        )}

        {user.interests.length > 0 && (
          <div className="mb-6 animate-fade-in-up">
            <h3 className="text-sm font-semibold text-foreground mb-3">Interests</h3>
            <div className="flex flex-wrap gap-2">
              {user.interests.slice(0, 6).map((interest, index) => (
                <span
                  key={index}
                  className="px-3 py-1.5 bg-gradient-to-r from-primary/10 to-secondary/10 text-primary font-medium rounded-full text-sm border border-primary/20 hover:border-primary/40 transition-smooth"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  {interest}
                </span>
              ))}
              {user.interests.length > 6 && (
                <span className="px-3 py-1.5 bg-muted text-foreground rounded-full text-sm border border-border">
                  +{user.interests.length - 6} more
                </span>
              )}
            </div>
          </div>
        )}

        {user.prompts && user.prompts.length > 0 && (
          <div className="mb-6 animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-semibold text-foreground mb-3">Questions for you</h3>
            <div className="space-y-3">
              {[...user.prompts].sort((a, b) => a.order - b.order).map((prompt) => (
                <div
                  key={prompt.id}
                  className="rounded-xl border border-border bg-muted/30 p-3 space-y-2"
                >
                  <p className="text-sm font-medium text-foreground">{prompt.question}</p>
                  {canRespondToPrompts && (
                    <div className="flex gap-2">
                      <textarea
                        placeholder="Your response..."
                        value={promptResponseText[prompt.id] ?? ''}
                        onChange={(e) =>
                          setPromptResponseText((prev) => ({ ...prev, [prompt.id]: e.target.value }))
                        }
                        className="flex-1 min-h-[60px] px-3 py-2 text-sm rounded-lg border border-border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
                        maxLength={500}
                        rows={2}
                      />
                      <button
                        type="button"
                        onClick={() => handleSendPromptResponse(prompt.id, prompt.question)}
                        disabled={
                          sendingPromptId === prompt.id || !(promptResponseText[prompt.id] ?? '').trim()
                        }
                        className="self-end px-4 py-2 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {sendingPromptId === prompt.id ? '…' : 'Send'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

            {/* Enhanced Action buttons */}
            <div className="flex space-x-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isPassed) {
                    onPass();
                  }
                }}
                disabled={loading || isPassed}
                className={`flex-1 font-semibold py-3.5 px-6 rounded-xl transition-smooth flex items-center justify-center min-h-[48px] focus-visible-modern ${
                  isPassed 
                    ? 'bg-muted text-muted-foreground cursor-not-allowed' 
                    : 'bg-muted hover:bg-secondary/20 hover:text-secondary hover:border-secondary/50 text-foreground border border-transparent hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50'
                }`}
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
                {isPassed ? 'Passed' : 'Pass'}
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onLike();
                }}
                disabled={loading}
                className="flex-1 btn-modern font-semibold py-3.5 px-6 rounded-xl flex items-center justify-center min-h-[48px] disabled:opacity-50 disabled:cursor-not-allowed bg-primary text-primary-foreground hover:bg-secondary hover:text-secondary-foreground transition-smooth border border-transparent"
              >
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
                Like
              </button>
            </div>

            {/* Keyboard shortcuts hint */}
            <div className="mt-4 text-center text-sm text-muted-foreground animate-fade-in-up">
              <p className="lg:hidden">
                Press <kbd className="px-2 py-1 bg-muted border border-border rounded text-xs font-medium mx-1">J</kbd> to pass or <kbd className="px-2 py-1 bg-muted border border-border rounded text-xs font-medium mx-1">L</kbd> to like
              </p>
              <p className="hidden lg:block text-muted-foreground">
                Click anywhere to see more details
              </p>
            </div>
      </div>
    </div>
  );
};

export default ProfileCard;
