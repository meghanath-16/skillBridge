import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Masthead, Footer } from '../components/ui/Navigation';
import { Button, CompassCTA } from '../components/ui/Button';
import { EditorialInput, EditorialTextarea, EditorialSelect } from '../components/ui/Input';
import { AccordionRow, SectionKicker, SegmentedTabs, StatusMark } from '../components/ui/Interactive';
import { PaperReveal } from '../components/ui/MotionPrimitives';

const PALETTE = [
  { group: 'Notebook Grounds & Rules', swatches: [
    { name: 'Study Paper', token: '--color-paper', hex: '#F8FAFC', swatch: 'bg-paper border border-rule' },
    { name: 'Sky Notebook Tint', token: '--color-paper-sunken', hex: '#EEF4FF', swatch: 'bg-paper-sunken border border-rule' },
    { name: 'Pure Sheet', token: '--color-paper-elevated', hex: '#FFFFFF', swatch: 'bg-paper-elevated border border-rule' },
    { name: 'Notebook Rule', token: '--color-rule', hex: '#CBD8EA', swatch: 'bg-rule' },
  ]},
  { group: 'Oxford Inks & Chalkboard', swatches: [
    { name: 'Oxford Navy Ink', token: '--color-ink', hex: '#0F2137', swatch: 'bg-ink' },
    { name: 'Slate Body Ink', token: '--color-ink-secondary', hex: '#334B68', swatch: 'bg-ink-secondary' },
    { name: 'Steel Index Ink', token: '--color-ink-muted', hex: '#526A85', swatch: 'bg-ink-muted' },
    { name: 'Chalkboard Navy', token: '--color-obsidian', hex: '#0D1F33', swatch: 'bg-obsidian' },
  ]},
  { group: 'Educational Accents', swatches: [
    { name: 'Academic Royal Blue', token: '--color-amber', hex: '#1D63DC', swatch: 'bg-amber' },
    { name: 'Collegiate Cobalt (AA+)', token: '--color-amber-text', hex: '#144BB0', swatch: 'bg-amber-text' },
    { name: 'Scholar Gold (Dark Accent)', token: '--color-amber-glow', hex: '#F5B731', swatch: 'bg-amber-glow' },
    { name: 'Campus Emerald (Mastery)', token: '--color-verdigris', hex: '#0E7A5F', swatch: 'bg-verdigris' },
    { name: 'Terracotta Coral (Gaps)', token: '--color-sienna', hex: '#C8462A', swatch: 'bg-sienna' },
    { name: 'Scholar Plum (Practice)', token: '--color-sage', hex: '#6B46C1', swatch: 'bg-sage' },
  ]},
];

const SPACING = [
  { name: 'space-1', px: '4px', rem: '0.25rem' },
  { name: 'space-2', px: '8px', rem: '0.5rem' },
  { name: 'space-4', px: '16px', rem: '1rem' },
  { name: 'space-6', px: '24px', rem: '1.5rem' },
  { name: 'space-8', px: '32px', rem: '2rem' },
  { name: 'space-12', px: '48px', rem: '3rem' },
  { name: 'space-16', px: '64px', rem: '4rem' },
  { name: 'space-24', px: '96px', rem: '6rem' },
];

export function DesignSystemPage({ onDiscover }) {
  const [tab, setTab] = useState('editorial');
  const [openAcc, setOpenAcc] = useState('a1');

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Masthead onDiscover={onDiscover} />

      <main className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14 py-14 md:py-20 space-y-24">
        {/* Header */}
        <header className="border-b border-rule pb-12">
          <Link to="/" className="link-ink text-[13px] text-ink-muted hover:text-ink mb-6">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.4} />
            <span>Back to landing page</span>
          </Link>
          <SectionKicker index="DS" label="Field Atlas · Reusable Design System" className="block mb-5" />
          <h1 className="type-display text-ink mb-5 max-w-[20ch]">
            A calm editorial grammar built for reuse.
          </h1>
          <p className="type-body-lg text-ink-secondary max-w-[58ch]">
            Every color, typographic scale, hairline rule, button, input, and motion curve used across SkillBridge lives as reusable CSS tokens and Framer Motion React components.
          </p>
        </header>

        {/* 1. Colors */}
        <PaperReveal>
          <section className="space-y-10">
            <div className="border-b border-rule pb-4">
              <SectionKicker index="01" label="Primary & Secondary Palette" />
            </div>
            {PALETTE.map((group) => (
              <div key={group.group}>
                <p className="type-kicker text-ink-muted mb-4">{group.group}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-6">
                  {group.swatches.map((s) => (
                    <div key={s.token}>
                      <div className={`h-20 w-full ${s.swatch} mb-3`} />
                      <p className="text-[14px] font-medium text-ink">{s.name}</p>
                      <p className="font-index text-[11px] text-ink-muted mt-0.5">{s.hex}</p>
                      <p className="font-mono text-[10.5px] text-ink-muted truncate">{s.token}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </PaperReveal>

        {/* 2. Typography Hierarchy */}
        <PaperReveal>
          <section className="space-y-8">
            <div className="border-b border-rule pb-4">
              <SectionKicker index="02" label="Typography Hierarchy" />
            </div>
            <div className="divide-y divide-rule-subtle">
              {[
                ['Poster · Fraunces', 'type-poster', 'Your future self is built today.'],
                ['Display · Fraunces', 'type-display', 'Honest visibility before ambition.'],
                ['Section · Fraunces', 'type-section', 'One clear path with room to grow.'],
                ['Subhead · Fraunces', 'type-subhead', 'Separate proven mastery from assumptions.'],
                ['Body · Plus Jakarta Sans', 'type-body-lg text-ink-secondary max-w-[58ch]', 'Designed for modern learning clarity with warm, friendly readability and generous line height.'],
                ['Kicker · Fira Code', 'type-kicker text-amber-text', '04 · MODERN ACADEMY · TABULAR NUMERALS'],
              ].map(([label, cls, sample]) => (
                <div key={label} className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4 py-7 items-baseline">
                  <span className="type-kicker text-ink-muted">{label}</span>
                  <p className={cls}>{sample}</p>
                </div>
              ))}
            </div>
          </section>
        </PaperReveal>

        {/* 3. Spacing System */}
        <PaperReveal>
          <section className="space-y-8">
            <div className="border-b border-rule pb-4">
              <SectionKicker index="03" label="Spacing Scale (4px Base)" />
            </div>
            <div className="space-y-3">
              {SPACING.map((s) => (
                <div key={s.name} className="grid grid-cols-[120px_80px_1fr] items-center gap-4">
                  <span className="font-mono text-[12px] text-ink">{s.name}</span>
                  <span className="font-index text-[11px] text-ink-muted">{s.px}</span>
                  <div className="h-3 bg-amber-wash border-l-2 border-amber" style={{ width: s.px, maxWidth: '100%' }} />
                </div>
              ))}
            </div>
          </section>
        </PaperReveal>

        {/* 4. Buttons & Interactive CTA */}
        <PaperReveal>
          <section className="space-y-8">
            <div className="border-b border-rule pb-4">
              <SectionKicker index="04" label="Buttons & Primary Drafting CTA" />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Button variant="primary">
                <span>Primary Action</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
              <Button variant="secondary">Secondary Outline</Button>
              <Button variant="amber">Amber Emphasis</Button>
              <Button variant="ghost">Quiet Ghost</Button>
            </div>
            <div className="pt-4">
              <p className="type-kicker text-ink-muted mb-4">Signature Hero Control</p>
              <CompassCTA label="Discover Your Path" onClick={onDiscover} />
            </div>
          </section>
        </PaperReveal>

        {/* 5. Form Inputs & Controls */}
        <PaperReveal>
          <section className="space-y-8">
            <div className="border-b border-rule pb-4">
              <SectionKicker index="05" label="Editorial Inputs & Interactive Elements" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div className="space-y-7">
                <EditorialInput
                  label="Preferred Name"
                  placeholder="Write your name…"
                  hint="Underlined drafting field with amber ink focus rule."
                />
                <EditorialSelect
                  label="Current Chapter"
                  options={[
                    { value: 'student', label: 'Student or recent graduate' },
                    { value: 'pro', label: 'Working professional' },
                    { value: 'pivot', label: 'Exploring a career pivot' },
                  ]}
                />
                <EditorialTextarea
                  label="Current Terrain"
                  placeholder="What kind of work or study absorbs you right now?"
                />
              </div>

              <div className="space-y-8">
                <div>
                  <p className="type-kicker text-ink-muted mb-3">Status Marks</p>
                  <div className="flex flex-wrap gap-5">
                    <StatusMark status="verified" />
                    <StatusMark status="developing" />
                    <StatusMark status="self_reported" />
                    <StatusMark status="unverified" />
                  </div>
                </div>

                <div>
                  <p className="type-kicker text-ink-muted mb-3">Segmented Tabs (layoutId)</p>
                  <SegmentedTabs
                    layoutId="ds-demo-tabs"
                    activeId={tab}
                    onChange={setTab}
                    tabs={[
                      { id: 'editorial', label: 'Editorial' },
                      { id: 'motion', label: 'Motion' },
                      { id: 'grid', label: 'Grid' },
                    ]}
                  />
                  <p className="mt-4 text-[14px] text-ink-secondary">
                    {tab === 'editorial'
                      ? 'Sharp 0–3px geometry with flat opaque linen surfaces and zero smeared shadows.'
                      : tab === 'motion'
                        ? 'Framer Motion easing curves inspired by heavy rag paper settling ([0.22, 1, 0.36, 1]).'
                        : '12-column responsive rhythm capped at 1360px with purposeful asymmetry.'}
                  </p>
                </div>

                <div>
                  <p className="type-kicker text-ink-muted mb-2">Disclosure Rows</p>
                  <AccordionRow
                    index="01"
                    title="Reduced motion parity"
                    meta="Accessibility"
                    open={openAcc === 'a1'}
                    onToggle={() => setOpenAcc(openAcc === 'a1' ? '' : 'a1')}
                  >
                    App root wraps in MotionConfig reducedMotion="user" so every parallax shift and path reveal honors OS accessibility settings.
                  </AccordionRow>
                  <AccordionRow
                    index="02"
                    title="Backend-ready architecture"
                    meta="Engineering"
                    open={openAcc === 'a2'}
                    onToggle={() => setOpenAcc(openAcc === 'a2' ? '' : 'a2')}
                  >
                    Every illustrative visual diagram is cleanly data-driven and free of fabricated user statistics or hardcoded backend lock-in.
                  </AccordionRow>
                </div>
              </div>
            </div>
          </section>
        </PaperReveal>
      </main>

      <Footer onDiscover={onDiscover} />
    </div>
  );
}
