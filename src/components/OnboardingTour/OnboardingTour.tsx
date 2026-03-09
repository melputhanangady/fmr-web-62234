/**
 * Onboarding tour: spotlight highlight + step carousel (title, description, image/icon).
 * Use with steps that have targetSelector (CSS selector) for the highlighted area.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface TourStep {
  id: string;
  targetSelector: string;
  /** Used when viewport width < 1024px so the spotlight targets mobile nav instead of sidebar */
  mobileTargetSelector?: string;
  title: string;
  description: string;
  icon?: LucideIcon;
  image?: string;
}

interface OnboardingTourProps {
  steps: TourStep[];
  open: boolean;
  onClose: () => void;
  onComplete?: () => void;
  className?: string;
}

const PADDING = 12;

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  steps,
  open,
  onClose,
  onComplete,
  className,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const step = steps[currentStep];
  const isFirst = currentStep === 0;
  const isLast = currentStep === steps.length - 1;

  const getSelector = useCallback(
    () =>
      typeof window !== 'undefined' && window.innerWidth < 1024 && step?.mobileTargetSelector
        ? step.mobileTargetSelector
        : step?.targetSelector,
    [step?.targetSelector, step?.mobileTargetSelector]
  );

  const measureTarget = useCallback(() => {
    const selector = getSelector();
    if (!selector) {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(selector);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setTargetRect(rect);
  }, [getSelector]);

  useEffect(() => {
    if (!open || !step) return;
    const sel = getSelector();
    const el = sel ? document.querySelector(sel) : null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    measureTarget();
    const onScrollOrResize = () => measureTarget();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, currentStep, step, measureTarget, getSelector]);

  useEffect(() => {
    if (open) setCurrentStep(0);
  }, [open]);

  const goNext = () => {
    if (isLast) {
      onComplete?.();
      onClose();
    } else {
      setCurrentStep((i) => i + 1);
    }
  };

  const goBack = () => {
    if (isFirst) onClose();
    else setCurrentStep((i) => i - 1);
  };

  if (!open) return null;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const cardWidth = isMobile ? Math.min(320, window.innerWidth - 24) : 360;
  const cardHeight = isMobile ? 240 : 320;
  const gap = 16;
  // Bottom nav reserve (MobileNav is fixed bottom; keep carousel in safe area above it)
  const MOBILE_BOTTOM_NAV_RESERVE = 80;
  const MOBILE_TOP_PADDING = 16;
  const MOBILE_BOTTOM_PADDING = 16;

  let cardLeft: number;
  let cardTop: number;
  if (isMobile) {
    cardLeft = (window.innerWidth - cardWidth) / 2;
    const safeHeight = window.innerHeight - MOBILE_BOTTOM_NAV_RESERVE - MOBILE_TOP_PADDING - MOBILE_BOTTOM_PADDING;
    cardTop = MOBILE_TOP_PADDING + Math.max(0, (safeHeight - cardHeight) / 2);
  } else {
    // Desktop: position card to the right of the spotlight so the highlighted area stays visible
    const spaceOnRight = targetRect ? window.innerWidth - (targetRect.right + gap) : 0;
    cardLeft = targetRect
      ? spaceOnRight >= cardWidth
        ? targetRect.right + gap
        : Math.max(16, targetRect.left - cardWidth - gap)
      : 24;
    cardTop = targetRect
      ? Math.max(16, Math.min(targetRect.top + targetRect.height / 2 - cardHeight / 2, window.innerHeight - cardHeight - 16))
      : 24;
  }

  const tooltipCard = (
    <div
      className={cn(
        'absolute z-[10001] rounded-2xl border border-border bg-card shadow-xl transition-all duration-200',
        'p-4 md:p-6',
        className
      )}
      style={{ position: 'fixed', left: cardLeft, top: cardTop, width: cardWidth }}
    >
      <div className="flex items-start justify-between gap-2 mb-2 md:mb-4">
        <div className="flex items-center gap-2">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to step ${i + 1}`}
              className={cn(
                'h-2 rounded-full transition-all duration-200',
                i === currentStep ? 'w-6 bg-primary' : 'w-2 bg-muted-foreground/40 hover:bg-muted-foreground/60'
              )}
              onClick={() => setCurrentStep(i)}
            />
          ))}
        </div>
        <Button variant="ghost" size="icon" className="shrink-0 rounded-full h-8 w-8 md:h-10 md:w-10" onClick={onClose} aria-label="Close tour">
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Step visual: icon or image */}
      <div className="flex justify-center mb-2 md:mb-4 min-h-[72px] md:min-h-[100px]">
        {step.icon ? (
          <div className="rounded-xl bg-primary/10 p-4 md:p-6 text-primary">
            <step.icon className="h-10 w-10 md:h-14 md:w-14" strokeWidth={1.5} />
          </div>
        ) : step.image ? (
          <img src={step.image} alt="" className="max-h-24 md:max-h-32 w-auto rounded-xl object-cover" />
        ) : null}
      </div>

      <h3 className="text-base md:text-lg font-semibold text-foreground mb-1 md:mb-2">{step.title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed mb-4 md:mb-6 line-clamp-3 md:line-clamp-none">{step.description}</p>

      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={goBack} className="rounded-xl">
          {isFirst ? 'Skip' : (
            <>
              <ChevronLeft className="h-4 w-4 mr-1" /> Back
            </>
          )}
        </Button>
        <Button onClick={goNext} className="rounded-xl">
          {isLast ? 'Done' : (
            <>
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </>
          )}
        </Button>
      </div>
    </div>
  );

  const spotlight = targetRect ? (
    <div
      className="fixed z-[10000] rounded-xl border-2 border-primary bg-transparent shadow-[0_0_0_9999px_rgba(0,0,0,0.65)] transition-all duration-300"
      style={{
        left: targetRect.left - PADDING,
        top: targetRect.top - PADDING,
        width: targetRect.width + PADDING * 2,
        height: targetRect.height + PADDING * 2,
      }}
    />
  ) : null;

  return createPortal(
    <>
      {spotlight}
      {tooltipCard}
    </>,
    document.body
  );
};

export default OnboardingTour;
