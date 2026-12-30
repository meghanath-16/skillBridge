import { motion } from 'framer-motion';
import { DRAW_EASE, EDITORIAL_EASE } from '../ui/MotionPrimitives';

export function StepIllustration({ step, draft }) {
  return (
    <div className="border border-rule bg-paper-elevated p-6 sm:p-7">
      <div className="flex items-center justify-between mb-5 border-b border-rule-subtle pb-3">
        <span className="type-kicker text-ink-muted">Atlas Plate 0{step}</span>
        <span className="font-index text-[10px] uppercase text-amber-text">
          {draft.profileType === 'professional' ? 'Professional' : 'Student'}
        </span>
      </div>

      <div className="aspect-[5/4] w-full flex items-center justify-center">
        {step === 1 && <CompassGoalSvg hasGoal={Boolean(draft.goal)} />}
        {step === 2 && <ElevationStageSvg stage={draft.journeyStage} />}
        {step === 3 && <SkillConstellationSvg skills={draft.skills} />}
        {step === 4 && <HorizonFrameSvg rolesCount={draft.idealFuture.targetRoles.length} hasText={Boolean(draft.idealFuture.careerGoals.trim())} />}
        {step === 5 && <CadenceDialSvg availability={draft.timeAvailability} />}
        {step === 6 && <LearningStudioSvg styleChoice={draft.learningStyle} />}
      </div>
    </div>
  );
}

function CompassGoalSvg({ hasGoal }) {
  return (
    <svg viewBox="0 0 280 220" className="w-full h-full" fill="none" aria-hidden="true">
      <circle cx="140" cy="110" r="82" stroke="var(--color-rule)" strokeWidth="1" />
      <circle cx="140" cy="110" r="54" stroke="var(--color-rule-subtle)" strokeWidth="1" strokeDasharray="3 5" />
      <line x1="140" y1="16" x2="140" y2="204" stroke="var(--color-rule-subtle)" strokeWidth="0.9" />
      <line x1="46" y1="110" x2="234" y2="110" stroke="var(--color-rule-subtle)" strokeWidth="0.9" />
      <motion.g
        animate={{ rotate: hasGoal ? 38 : -12 }}
        transition={{ duration: 0.75, ease: EDITORIAL_EASE }}
        style={{ transformOrigin: '140px 110px' }}
      >
        <path d="M140 36 L148 110 L140 122 L132 110 Z" fill={hasGoal ? 'var(--color-amber)' : 'var(--color-ink-muted)'} />
        <path d="M140 184 L148 110 L140 98 L132 110 Z" fill="var(--color-paper-sunken)" stroke="var(--color-ink-muted)" strokeWidth="1" />
      </motion.g>
      <circle cx="140" cy="110" r="5" fill="var(--color-paper-elevated)" stroke="var(--color-ink)" strokeWidth="1.6" />
      <text x="140" y="13" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--color-ink-muted)">DIRECTION</text>
      <text x="140" y="216" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--color-ink-muted)">TODAY</text>
    </svg>
  );
}

function ElevationStageSvg({ stage }) {
  const levels = [
    'Just getting started.',
    'I know the fundamentals.',
    "I've built some projects.",
    'I can build applications independently.',
    'I already have professional experience.',
  ];
  const activeIdx = levels.indexOf(stage);

  return (
    <svg viewBox="0 0 280 220" className="w-full h-full" fill="none" aria-hidden="true">
      <line x1="20" y1="185" x2="260" y2="185" stroke="var(--color-rule)" strokeWidth="1" />
      {levels.map((lv, idx) => {
        const h = 28 + idx * 28;
        const x = 32 + idx * 44;
        const y = 185 - h;
        const reached = activeIdx >= idx;
        const isCurrent = activeIdx === idx;
        return (
          <g key={lv}>
            <motion.rect
              x={x}
              y={y}
              width="34"
              height={h}
              fill={
                isCurrent
                  ? 'var(--color-amber-wash)'
                  : reached
                    ? 'var(--color-verdigris-wash)'
                    : 'var(--color-paper)'
              }
              stroke={
                isCurrent
                  ? 'var(--color-amber)'
                  : reached
                    ? 'var(--color-verdigris)'
                    : 'var(--color-rule)'
              }
              strokeWidth={isCurrent ? 1.8 : 1}
              initial={{ opacity: 0.5 }}
              animate={{ opacity: 1 }}
            />
            {isCurrent && (
              <motion.circle
                cx={x + 17}
                cy={y - 12}
                r="4.5"
                fill="var(--color-amber)"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
              />
            )}
            <text
              x={x + 17}
              y="202"
              textAnchor="middle"
              fontSize="9"
              fontFamily="var(--font-mono)"
              fill={isCurrent ? 'var(--color-amber-text)' : 'var(--color-ink-muted)'}
            >
              0{idx + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SkillConstellationSvg({ skills }) {
  const slots = [
    { x: 140, y: 110 },
    { x: 76, y: 74 },
    { x: 204, y: 78 },
    { x: 84, y: 152 },
    { x: 202, y: 148 },
    { x: 140, y: 42 },
    { x: 140, y: 178 },
    { x: 42, y: 112 },
    { x: 238, y: 112 },
  ];
  const visible = Math.min(skills.length, slots.length);

  return (
    <svg viewBox="0 0 280 220" className="w-full h-full" fill="none" aria-hidden="true">
      <circle cx="140" cy="110" r="88" stroke="var(--color-rule-subtle)" strokeWidth="0.9" strokeDasharray="3 5" />
      <circle cx="140" cy="110" r="46" stroke="var(--color-rule-subtle)" strokeWidth="0.9" />

      {visible > 1 &&
        slots.slice(1, visible).map((pt, i) => (
          <motion.line
            key={`l-${i}`}
            x1={slots[0].x}
            y1={slots[0].y}
            x2={pt.x}
            y2={pt.y}
            stroke="var(--color-rule)"
            strokeWidth="1.2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, ease: DRAW_EASE }}
          />
        ))}

      {visible === 0 ? (
        <>
          <circle cx="140" cy="110" r="8" stroke="var(--color-ink-muted)" strokeDasharray="2 3" strokeWidth="1.3" />
          <text x="140" y="142" textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fill="var(--color-ink-muted)">
            ADD A SKILL TO PLOT
          </text>
        </>
      ) : (
        slots.slice(0, visible).map((pt, i) => (
          <motion.g
            key={`${pt.x}-${pt.y}`}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
          >
            <circle
              cx={pt.x}
              cy={pt.y}
              r={i === 0 ? 11 : 7}
              fill={i % 2 === 0 ? 'var(--color-verdigris)' : 'var(--color-amber)'}
            />
            {skills[i] && i < 3 && (
              <text
                x={pt.x}
                y={pt.y + 22}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="var(--font-sans)"
                fill="var(--color-ink-secondary)"
              >
                {skills[i].name.slice(0, 12)}
              </text>
            )}
          </motion.g>
        ))
      )}
    </svg>
  );
}

function HorizonFrameSvg({ rolesCount, hasText }) {
  const ready = rolesCount > 0 || hasText;
  return (
    <svg viewBox="0 0 280 220" className="w-full h-full" fill="none" aria-hidden="true">
      {/* Framing Brackets */}
      <path d="M36 68 L36 42 L68 42" stroke="var(--color-ink-muted)" strokeWidth="1.1" />
      <path d="M244 68 L244 42 L212 42" stroke="var(--color-ink-muted)" strokeWidth="1.1" />
      <path d="M36 152 L36 178 L68 178" stroke="var(--color-ink-muted)" strokeWidth="1.1" />
      <path d="M244 152 L244 178 L212 178" stroke="var(--color-ink-muted)" strokeWidth="1.1" />

      <path d="M40 148 C100 112, 165 110, 240 86" stroke="var(--color-rule)" strokeWidth="1.2" strokeDasharray="4 5" />
      <motion.path
        d="M40 148 C100 112, 165 110, 240 86"
        stroke={ready ? 'var(--color-amber)' : 'var(--color-rule)'}
        strokeWidth="2.2"
        initial={{ pathLength: 0.25 }}
        animate={{ pathLength: ready ? 1 : 0.25 }}
        transition={{ duration: 0.7, ease: DRAW_EASE }}
      />
      <rect
        x="228"
        y="74"
        width="16"
        height="16"
        transform="rotate(45 236 82)"
        fill={ready ? 'var(--color-amber-wash)' : 'var(--color-paper)'}
        stroke={ready ? 'var(--color-amber)' : 'var(--color-ink-muted)'}
        strokeWidth="1.5"
      />
      <circle cx="48" cy="144" r="5" fill="var(--color-verdigris)" />
      <text x="140" y="198" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="var(--color-ink-muted)">
        {rolesCount > 0 ? `${rolesCount} TARGET HORIZON${rolesCount > 1 ? 'S' : ''} FRAMED` : 'FRAME YOUR TARGET'}
      </text>
    </svg>
  );
}

function CadenceDialSvg({ availability }) {
  const ratio =
    availability.mode === 'daily'
      ? Math.min(1, availability.amount / 240)
      : Math.min(1, availability.amount / 25);

  const circumference = 2 * Math.PI * 68;
  const label =
    availability.mode === 'daily'
      ? `${availability.amount}m / day`
      : `${availability.amount}h / wk`;

  return (
    <svg viewBox="0 0 280 220" className="w-full h-full" fill="none" aria-hidden="true">
      <circle cx="140" cy="110" r="68" stroke="var(--color-rule)" strokeWidth="6" />
      <motion.circle
        cx="140"
        cy="110"
        r="68"
        stroke="var(--color-amber)"
        strokeWidth="6"
        strokeLinecap="butt"
        strokeDasharray={circumference}
        animate={{ strokeDashoffset: circumference * (1 - Math.max(0.08, ratio)) }}
        transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
        transform="rotate(-90 140 110)"
      />
      <text x="140" y="106" textAnchor="middle" fontSize="22" fontFamily="var(--font-serif)" fill="var(--color-ink)">
        {label}
      </text>
      <text x="140" y="128" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="var(--color-ink-muted)">
        {availability.rhythm.toUpperCase()}
      </text>
    </svg>
  );
}

function LearningStudioSvg({ styleChoice }) {
  const isProjects = styleChoice === 'Practical projects.';
  const isLessons = styleChoice === 'Structured lessons.';
  const isChallenges = styleChoice === 'Coding challenges.';
  const isReading = styleChoice === 'Reading and documentation.';

  return (
    <svg viewBox="0 0 280 220" className="w-full h-full" fill="none" aria-hidden="true">
      <rect x="44" y="42" width="192" height="136" stroke="var(--color-rule)" fill="var(--color-paper)" />
      {isProjects && (
        <>
          <rect x="66" y="66" width="66" height="44" fill="var(--color-amber-wash)" stroke="var(--color-amber)" />
          <rect x="146" y="66" width="68" height="88" fill="var(--color-verdigris-wash)" stroke="var(--color-verdigris)" />
          <rect x="66" y="122" width="66" height="32" fill="var(--color-paper-sunken)" stroke="var(--color-ink-muted)" />
        </>
      )}
      {isLessons && (
        <>
          {[70, 98, 126, 152].map((y, i) => (
            <g key={y}>
              <circle cx="78" cy={y} r="4.5" fill={i === 0 ? 'var(--color-verdigris)' : i === 1 ? 'var(--color-amber)' : 'var(--color-rule)'} />
              <line x1="94" y1={y} x2={i === 2 ? 176 : 204} y2={y} stroke="var(--color-ink-secondary)" strokeWidth="2" />
            </g>
          ))}
        </>
      )}
      {isChallenges && (
        <>
          <path d="M98 92 L78 110 L98 128" stroke="var(--color-amber)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M182 92 L202 110 L182 128" stroke="var(--color-verdigris)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="150" y1="84" x2="130" y2="136" stroke="var(--color-ink)" strokeWidth="2" />
        </>
      )}
      {isReading && (
        <>
          <rect x="70" y="64" width="68" height="92" fill="var(--color-paper-sunken)" stroke="var(--color-ink-muted)" />
          <rect x="142" y="64" width="68" height="92" fill="var(--color-paper-elevated)" stroke="var(--color-ink-muted)" />
          {[82, 98, 114, 130].map((y) => (
            <line key={y} x1="82" y1={y} x2="124" y2={y} stroke="var(--color-rule)" strokeWidth="1.5" />
          ))}
          {[82, 98, 114].map((y) => (
            <line key={y} x1="154" y1={y} x2="196" y2={y} stroke="var(--color-amber)" strokeWidth="1.5" />
          ))}
        </>
      )}
      {!isProjects && !isLessons && !isChallenges && !isReading && (
        <>
          <circle cx="116" cy="110" r="30" stroke="var(--color-verdigris)" strokeWidth="1.5" fill="var(--color-verdigris-wash)" />
          <circle cx="164" cy="110" r="30" stroke="var(--color-amber)" strokeWidth="1.5" fill="var(--color-amber-wash)" />
          <line x1="140" y1="70" x2="140" y2="150" stroke="var(--color-ink)" strokeWidth="1" strokeDasharray="3 3" />
        </>
      )}
    </svg>
  );
}
