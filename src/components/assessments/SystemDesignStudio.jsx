import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '../ui/Button';
import { EditorialTextarea } from '../ui/Input';
import { SectionKicker } from '../ui/Interactive';
import { fetchSystemDesignData, submitSystemDesign } from '../../services/projectDesignApi';

const EMPTY_DESIGN = {
  requirements: '',
  apiDesign: '',
  dataAndIndexing: '',
  cachingAndQueues: '',
  scalingAndReliability: '',
  authAndObservability: '',
  tradeoffs: '',
};

const DESIGN_FIELDS = [
  ['requirements', '1. Functional & non-functional requirements (incl. scale/latency)'],
  ['apiDesign', '2. API design & contracts'],
  ['dataAndIndexing', '3. Database selection, schema & indexing'],
  ['cachingAndQueues', '4. Caching strategies & async message queues'],
  ['scalingAndReliability', '5. Load balancing, scaling, rate limiting & fault tolerance'],
  ['authAndObservability', '6. Authentication, authorization & observability'],
  ['tradeoffs', '7. Core trade-offs, bottlenecks & distributed considerations'],
];

export function SystemDesignStudio() {
  const [scenarios, setScenarios] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [scenarioId, setScenarioId] = useState('');
  const [design, setDesign] = useState(EMPTY_DESIGN);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSystemDesignData()
      .then((res) => {
        setScenarios(res.scenarios || []);
        setAttempts(res.attempts || []);
        if (res.scenarios?.[0]) setScenarioId(res.scenarios[0].id);
      })
      .catch((err) => setError(err.message));
  }, []);

  const scenario = scenarios.find((s) => s.id === scenarioId) || scenarios[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!scenario) return;
    setBusy(true);
    setError('');
    try {
      const res = await submitSystemDesign({ scenarioId: scenario.id, design });
      setResult(res.attempt);
      setAttempts((prev) => [res.attempt, ...prev]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!scenario) {
    return <p className="py-16 text-center type-kicker text-ink-muted">{error || 'Loading architecture scenarios…'}</p>;
  }

  return (
    <div className="space-y-10 py-10">
      <div className="border-b border-rule pb-6 space-y-5">
        <SectionKicker index="System Design" label="14 Core Architecture Domains" />
        <h2 className="type-section text-ink">{scenario.title}</h2>
        <p className="text-[15px] text-ink-secondary max-w-[64ch]">{scenario.prompt}</p>
        <p className="font-index text-[10.5px] uppercase text-amber-text">{scenario.scaleHints}</p>

        <div className="flex flex-wrap gap-2 pt-2">
          {scenarios.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setScenarioId(s.id);
                setResult(null);
                setDesign(EMPTY_DESIGN);
              }}
              className={`px-3 py-1.5 text-[12.5px] border rounded-[2px] cursor-pointer ${
                s.id === scenario.id ? 'border-ink bg-ink text-paper' : 'border-rule text-ink-secondary hover:border-ink'
              }`}
            >
              {s.title.replace('Design a ', '')}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-[820px]">
        {DESIGN_FIELDS.map(([key, label]) => (
          <EditorialTextarea
            key={key}
            label={label}
            rows={2}
            value={design[key]}
            onChange={(e) => setDesign((p) => ({ ...p, [key]: e.target.value }))}
            placeholder="Outline concrete decisions and why…"
          />
        ))}
        {error && <p className="text-[13px] text-sienna">{error}</p>}
        <Button type="submit" variant="primary" size="lg" disabled={busy}>
          <Send className="h-4 w-4" strokeWidth={1.5} />
          <span>{busy ? 'Evaluating architecture…' : 'Evaluate system design'}</span>
        </Button>
      </form>

      {result && (
        <div className="border border-rule bg-paper-elevated p-7 space-y-6 max-w-[900px]">
          <div className="flex items-baseline justify-between border-b border-rule pb-4">
            <div>
              <p className="type-kicker text-amber-text">Architecture Evaluation · {result.aiSource}</p>
              <h3 className="font-editorial text-[26px] text-ink">{result.title}</h3>
            </div>
            <p className="font-editorial text-[34px] text-ink tabular-nums">{result.overallScore}%</p>
          </div>
          <p className="text-[14.5px] leading-relaxed text-ink-secondary">{result.feedbackSummary}</p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-index text-[10.5px] uppercase">
            {Object.entries(result.scores || {}).map(([k, v]) => (
              <div key={k} className="border border-rule-subtle bg-paper p-3">
                <span className="block text-ink-muted mb-1">{k}</span>
                <span className={`text-[15px] ${v >= 70 ? 'text-verdigris' : 'text-amber-text'}`}>{v}%</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[13.5px]">
            <div>
              <p className="type-kicker text-verdigris mb-2">Covered Domains ({result.coveredDomains?.length || 0}/14)</p>
              <p className="text-ink-secondary">{result.coveredDomains?.join(' · ') || 'None yet'}</p>
            </div>
            <div>
              <p className="type-kicker text-sienna mb-2">Missing Domains</p>
              <p className="text-ink-secondary">{result.missingDomains?.join(' · ') || 'All 14 addressed'}</p>
            </div>
          </div>

          <div className="border-l-2 border-amber pl-5 space-y-2">
            <p className="type-kicker text-amber-text">Targeted Follow-Up Questions</p>
            {(result.followUpQuestions || []).map((q, i) => (
              <p key={i} className="font-editorial text-[18px] text-ink">• {q}</p>
            ))}
          </div>
        </div>
      )}

      {attempts.length > 0 && (
        <div className="border-t border-rule pt-8 max-w-[820px]">
          <p className="type-kicker text-ink-muted mb-3">Saved Design Attempts ({attempts.length})</p>
          <ul className="divide-y divide-rule-subtle text-[13.5px]">
            {attempts.slice(0, 5).map((a, i) => (
              <li key={a._id || i} className="py-2.5 flex justify-between">
                <span className="text-ink">{a.title}</span>
                <span className="font-index text-amber-text">{a.overallScore}% ({a.coveredDomains?.length || 0}/14 domains)</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
