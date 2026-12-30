import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Masthead, Footer } from '../components/ui/Navigation';
import { CompassCTA } from '../components/ui/Button';
import { PaperReveal } from '../components/ui/MotionPrimitives';
import { HeroSection } from '../components/landing/HeroSection';
import { UncertaintySection } from '../components/landing/UncertaintySection';
import { CapabilitiesSection, MissingSkillsSection } from '../components/landing/CapabilitiesAndGaps';
import { JourneyScrollSection } from '../components/landing/JourneyScrollSection';
import { ProveProgressSection, CareerOpportunitiesSection } from '../components/landing/ProofAndOpportunities';
import { AudienceSections } from '../components/landing/AudienceSections';

export function LandingPage({ onDiscover }) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="sr-only-focusable fixed left-4 top-4 z-50 bg-ink px-4 py-2 text-[13px] text-paper"
      >
        Skip to content
      </a>

      <Masthead onDiscover={onDiscover} />

      <main id="main">
        {/* Hero: Distinctive Full-Width Editorial Poster + Elevation Horizon */}
        <HeroSection onDiscover={onDiscover} />

        {/* 1. The uncertainty students face (Deep Ink Band + Noise -> Clarity) */}
        <UncertaintySection />

        {/* 2. Discover your current capabilities (Daylight Ivory + Strata Ledger) */}
        <CapabilitiesSection />

        {/* 3. Identify your missing skills (Recessed Linen + Dependency Map) */}
        <MissingSkillsSection />

        {/* 4. Build your personalised journey (Scroll-Drawn Panoramic Route) */}
        <JourneyScrollSection />

        {/* 5. Prove your progress (Timeline Spine + Confidence Calibration) */}
        <ProveProgressSection />

        {/* 6. Explore career opportunities (Open 3-Column Hairline Broadsheet) */}
        <CareerOpportunitiesSection onDiscover={onDiscover} />

        {/* Separate Dedicated Sections: Students vs Working Professionals */}
        <AudienceSections onDiscover={onDiscover} />

        {/* Closing Quiet Invitation */}
        <section className="bg-paper-elevated py-24 md:py-32">
          <PaperReveal className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
              <div className="lg:col-span-7">
                <p className="type-kicker text-amber-text mb-5">Begin calmly</p>
                <h2 className="type-display text-ink mb-5">
                  Start with five honest minutes.
                </h2>
                <p className="type-body-lg text-ink-secondary max-w-[46ch]">
                  Your future doesn’t ask for perfection today — only clarity about your next thoughtful step.
                </p>
              </div>
              <div className="lg:col-span-5 flex flex-col items-start lg:items-end gap-5">
                <CompassCTA label="Discover Your Path" onClick={onDiscover} />
                <Link
                  to="/system"
                  className="link-ink text-[13.5px] text-ink-secondary hover:text-ink"
                >
                  <span>Inspect the reusable design system</span>
                  <ArrowRight className="h-3.5 w-3.5 link-arrow" strokeWidth={1.4} />
                </Link>
              </div>
            </div>
          </PaperReveal>
        </section>
      </main>

      <Footer onDiscover={onDiscover} />
    </div>
  );
}
