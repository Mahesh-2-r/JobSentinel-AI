import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShimmerButton } from '@/components/watermelon/shimmer-button';

const HeroPreviewCard = lazy(() =>
  import('@/components/analysis/HeroPreviewCard').then((m) => ({
    default: m.HeroPreviewCard,
  }))
);

const LandingBelowFold = lazy(() =>
  import('@/components/landing/LandingBelowFold').then((m) => ({
    default: m.LandingBelowFold,
  }))
);

const BELOW_FOLD_HASHES = new Set(['#about', '#features', '#how-it-works', '#safety-guide']);

function HeroPreviewSkeleton() {
  return (
    <div aria-hidden="true" className="relative">
      <div className="absolute -inset-2.5 sm:-inset-3.5 rounded-3xl bg-[#101B36]/[0.045] dark:bg-[#315EF5]/[0.08] border border-[#E2E8F0] -z-10" />
      <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white min-h-[590px]">
        <div className="h-[64px] border-b border-[#1E2E54] bg-[#101B36] px-5 py-3.5" />
        <div className="p-4 sm:p-6 space-y-5">
          <div className="h-[340px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]" />
          <div className="h-[118px] rounded-xl border border-[#E2E8F0] bg-[#F6F8FC]" />
        </div>
      </div>
    </div>
  );
}

function BelowFoldFallback() {
  return (
    <div aria-hidden="true" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
      <div id="about" className="h-72 rounded-xl border border-[#E2E8F0] bg-white/60" />
      <div id="features" className="h-72 rounded-xl border border-[#E2E8F0] bg-white/60" />
      <div id="how-it-works" className="h-56 rounded-xl border border-[#E2E8F0] bg-white/60" />
      <div id="safety-guide" className="h-72 rounded-xl border border-[#E2E8F0] bg-white/60" />
    </div>
  );
}

export function LandingPage() {
  const { hash } = useLocation();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [loadBelowFold, setLoadBelowFold] = useState(() =>
    BELOW_FOLD_HASHES.has(hash)
  );

  useEffect(() => {
    if (BELOW_FOLD_HASHES.has(hash)) {
      setLoadBelowFold(true);
    }
  }, [hash]);

  useEffect(() => {
    if (loadBelowFold) return;

    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setLoadBelowFold(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLoadBelowFold(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [loadBelowFold]);

  const scrollToHowItWorks = () => {
    setLoadBelowFold(true);
    setTimeout(() => {
      const el = document.getElementById('how-it-works');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  return (
    <PublicLayout>
      {/* 1. HERO SECTION — immediate render with zero entrance animation delay for optimal LCP */}
      <section id="home" className="relative overflow-hidden border-b border-[#E2E8F0] bg-white">
        <div aria-hidden="true" className="absolute inset-0 sentinel-grid opacity-65 pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <Badge variant="primary" className="px-3 py-1 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                Recruitment Fraud Protection · Detect Fake Jobs. Protect Your Future.
              </Badge>

              <h1 className="text-4xl font-extrabold tracking-tight text-[#101B36] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Don&apos;t Let Fake Jobs Steal Your Future.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg">
                JobSentinel AI helps students and job seekers identify fraudulent job postings,
                suspicious internships and misleading recruitment opportunities before they apply.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <ShimmerButton asChild variant="primary">
                  <Link to="/scan">
                    <ScanSearch className="w-4 h-4" />
                    Scan a Job
                  </Link>
                </ShimmerButton>

                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={scrollToHowItWorks}
                >
                  Explore How It Works
                </Button>

                <Button asChild variant="outline" size="lg">
                  <Link to="/login">
                    Login
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t border-[#E2E8F0] text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A36A]" />
                  Public scanner available without login
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-[#315EF5]" />
                  Simulated demo risk assessment
                </span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <Suspense fallback={<HeroPreviewSkeleton />}>
                <HeroPreviewCard />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* Lazy-loaded Below-the-Fold Sections */}
      <div ref={sentinelRef}>
        {loadBelowFold ? (
          <Suspense fallback={<BelowFoldFallback />}>
            <LandingBelowFold />
          </Suspense>
        ) : (
          <BelowFoldFallback />
        )}
      </div>
    </PublicLayout>
  );
}
