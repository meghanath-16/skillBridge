import { AppShell } from '../components/layout/AppShell';
import { SectionKicker } from '../components/ui/Interactive';
import { RepositoryIntelligencePanel } from '../components/profile/RepositoryIntelligencePanel';

export function GitHubIntelligencePage() {
  return (
    <AppShell>
      <section className="pt-10 pb-8 border-b border-rule mb-10">
        <SectionKicker index="GitHub Studio" label="Project Review & Mastery Check" className="mb-3" />
        <h1 className="type-display text-ink max-w-[24ch] mb-3">
          Understand how your projects are really built.
        </h1>
        <p className="type-body-lg text-ink-secondary max-w-[62ch]">
          Analyze any public repository (even during busy rate-limit windows), inspect its structure, and take a curated 10-question mixed test that pinpoints the exact areas you should strengthen.
        </p>
      </section>
      <RepositoryIntelligencePanel />
    </AppShell>
  );
}
