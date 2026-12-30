import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Unlink } from 'lucide-react';
import { Button } from '../ui/Button';
import { EditorialInput, EditorialTextarea } from '../ui/Input';
import { connectPlatform, disconnectPlatform, fetchUnifiedIntegrations } from '../../services/intelligenceApi';

function formatSync(raw) {
  if (!raw) return 'Never synced';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'Never synced';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const STATUS_BADGE = {
  connected: 'border-verdigris bg-verdigris-wash text-verdigris',
  manual: 'border-amber bg-amber-wash text-amber-text',
  restricted: 'border-rule bg-paper-sunken text-ink-secondary',
  error: 'border-sienna bg-sienna-wash text-sienna',
  disconnected: 'border-rule-subtle text-ink-muted',
};

export function IntegrationsPanel() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState(null);

  const [ghUser, setGhUser] = useState('');
  const [lcUser, setLcUser] = useState('');
  const [liUrl, setLiUrl] = useState('');
  const [liHeadline, setLiHeadline] = useState('');
  const [liSkills, setLiSkills] = useState('');
  const [hrUser, setHrUser] = useState('');
  const [kgUser, setKgUser] = useState('');

  const load = () => {
    fetchUnifiedIntegrations()
      .then((res) => {
        setData(res);
        setGhUser(res.github?.username || '');
        setLcUser(res.leetcode?.username || '');
        setLiUrl(res.platformConnections?.linkedin?.profileUrl || '');
        setLiHeadline(res.platformConnections?.linkedin?.headline || '');
        setLiSkills((res.platformConnections?.linkedin?.claimedSkills || []).join(', '));
        setHrUser(res.platformConnections?.hackerrank?.username || '');
        setKgUser(res.platformConnections?.kaggle?.username || '');
      })
      .catch((err) => setNotice({ ok: false, text: err.message }));
  };

  useEffect(() => {
    load();
  }, []);

  const runConnect = async (platform, payload) => {
    setBusy(platform);
    setNotice(null);
    try {
      await connectPlatform(platform, payload);
      setNotice({ ok: true, text: `${platform} updated and merged into your unified technical profile.` });
      load();
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    } finally {
      setBusy('');
    }
  };

  const runDisconnect = async (platform) => {
    setBusy(`rm_${platform}`);
    try {
      await disconnectPlatform(platform);
      setNotice({ ok: true, text: `Disconnected ${platform}.` });
      load();
    } finally {
      setBusy('');
    }
  };

  const platforms = data?.unified?.platforms || {};

  return (
    <div className="space-y-10">
      <div className="border-b border-rule pb-4">
        <h2 className="type-section text-ink">Professional Profile Integrations</h2>
        <p className="text-[13.5px] text-ink-secondary mt-1">
          Official API connections and honest manual supplements — SkillBridge never fabricates unavailable data or scrapes restricted platforms.
        </p>
      </div>

      {notice && (
        <p className={`flex items-center gap-2 text-[13.5px] ${notice.ok ? 'text-verdigris' : 'text-sienna'}`}>
          {notice.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{notice.text}</span>
        </p>
      )}

      {/* Unified Summary Strip */}
      {data?.unified && (
        <div className="grid grid-cols-2 sm:grid-cols-4 border border-rule bg-paper-elevated divide-x divide-y sm:divide-y-0 divide-rule">
          <div className="p-4">
            <p className="type-kicker text-ink-muted mb-1">Claimed</p>
            <p className="font-editorial text-[28px] text-ink tabular-nums">{data.unified.counts.claimed}</p>
          </div>
          <div className="p-4">
            <p className="type-kicker text-ink-muted mb-1">In Code</p>
            <p className="font-editorial text-[28px] text-amber-text tabular-nums">{data.unified.counts.implementedInCode}</p>
          </div>
          <div className="p-4">
            <p className="type-kicker text-ink-muted mb-1">Verified</p>
            <p className="font-editorial text-[28px] text-verdigris tabular-nums">{data.unified.counts.demonstratedOrVerified}</p>
          </div>
          <div className="p-4">
            <p className="type-kicker text-ink-muted mb-1">Inconsistencies</p>
            <p className="font-editorial text-[28px] text-sienna tabular-nums">{data.unified.inconsistencies.length}</p>
          </div>
        </div>
      )}

      {/* 5 Platform Rows */}
      <div className="border-t border-rule divide-y divide-rule">
        {/* 1. GitHub */}
        <div className="py-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-[22px] text-ink">GitHub</h3>
              <p className="text-[12px] text-ink-muted">Repositories, languages, source excerpts · Last sync: {formatSync(platforms.github?.lastSyncedAt)}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`font-index text-[10px] uppercase px-2 py-0.5 border ${STATUS_BADGE[platforms.github?.status || 'disconnected']}`}>
                {platforms.github?.status || 'disconnected'}
              </span>
              {platforms.github?.status === 'connected' && (
                <button type="button" onClick={() => runDisconnect('github')} className="text-ink-muted hover:text-sienna cursor-pointer" aria-label="Disconnect GitHub">
                  <Unlink className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <EditorialInput label="GitHub username" value={ghUser} onChange={(e) => setGhUser(e.target.value)} placeholder="handle" />
            <Button size="sm" variant="secondary" disabled={busy === 'github'} onClick={() => runConnect('github', { username: ghUser })}>
              {busy === 'github' ? 'Syncing…' : 'Sync GitHub'}
            </Button>
          </div>
        </div>

        {/* 2. LeetCode */}
        <div className="py-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-[22px] text-ink">LeetCode</h3>
              <p className="text-[12px] text-ink-muted">Public difficulty breakdown & solved topics · Last sync: {formatSync(platforms.leetcode?.lastSyncedAt)}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`font-index text-[10px] uppercase px-2 py-0.5 border ${STATUS_BADGE[platforms.leetcode?.status || 'disconnected']}`}>
                {platforms.leetcode?.status || 'disconnected'}
              </span>
              {platforms.leetcode?.status === 'connected' && (
                <button type="button" onClick={() => runDisconnect('leetcode')} className="text-ink-muted hover:text-sienna cursor-pointer" aria-label="Disconnect LeetCode">
                  <Unlink className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <EditorialInput label="LeetCode username" value={lcUser} onChange={(e) => setLcUser(e.target.value)} placeholder="handle" />
            <Button size="sm" variant="secondary" disabled={busy === 'leetcode'} onClick={() => runConnect('leetcode', { username: lcUser })}>
              {busy === 'leetcode' ? 'Syncing…' : 'Sync LeetCode'}
            </Button>
          </div>
        </div>

        {/* 3. LinkedIn (Official Access / Manual Supplement) */}
        <div className="py-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-[22px] text-ink">LinkedIn</h3>
              <p className="text-[12px] text-ink-muted">Official OAuth / manual experience & skills · Last updated: {formatSync(platforms.linkedin?.lastSyncedAt)}</p>
            </div>
            <span className={`font-index text-[10px] uppercase px-2 py-0.5 border ${STATUS_BADGE[platforms.linkedin?.status || 'disconnected']}`}>
              {platforms.linkedin?.status || 'disconnected'}
            </span>
          </div>
          {platforms.linkedin?.note && (
            <p className="text-[12.5px] italic font-editorial text-ink-muted">{platforms.linkedin.note}</p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <EditorialInput label="Profile URL" value={liUrl} onChange={(e) => setLiUrl(e.target.value)} placeholder="https://linkedin.com/in/…" />
            <EditorialInput label="Headline" value={liHeadline} onChange={(e) => setLiHeadline(e.target.value)} placeholder="e.g., CS Senior · Backend Intern" />
          </div>
          <EditorialTextarea
            label="Claimed skills (comma separated)"
            rows={2}
            value={liSkills}
            onChange={(e) => setLiSkills(e.target.value)}
            placeholder="React, Node.js, System Design, SQL"
          />
          <Button size="sm" variant="secondary" disabled={busy === 'linkedin'} onClick={() => runConnect('linkedin', { profileUrl: liUrl, headline: liHeadline, claimedSkillsText: liSkills })}>
            {busy === 'linkedin' ? 'Saving…' : 'Save LinkedIn details'}
          </Button>
        </div>

        {/* 4. HackerRank */}
        <div className="py-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-[22px] text-ink">HackerRank</h3>
              <p className="text-[12px] text-ink-muted">Public starred badges · Last sync: {formatSync(platforms.hackerrank?.lastSyncedAt)}</p>
            </div>
            <span className={`font-index text-[10px] uppercase px-2 py-0.5 border ${STATUS_BADGE[platforms.hackerrank?.status || 'disconnected']}`}>
              {platforms.hackerrank?.status || 'disconnected'}
            </span>
          </div>
          {platforms.hackerrank?.note && (
            <p className="text-[12.5px] italic font-editorial text-ink-muted">{platforms.hackerrank.note}</p>
          )}
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <EditorialInput label="HackerRank username" value={hrUser} onChange={(e) => setHrUser(e.target.value)} placeholder="handle" />
            <Button size="sm" variant="secondary" disabled={busy === 'hackerrank'} onClick={() => runConnect('hackerrank', { username: hrUser })}>
              {busy === 'hackerrank' ? 'Checking…' : 'Sync HackerRank'}
            </Button>
          </div>
        </div>

        {/* 5. Kaggle */}
        <div className="py-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-[22px] text-ink">Kaggle</h3>
              <p className="text-[12px] text-ink-muted">Official API datasets & notebooks · Last sync: {formatSync(platforms.kaggle?.lastSyncedAt)}</p>
            </div>
            <span className={`font-index text-[10px] uppercase px-2 py-0.5 border ${STATUS_BADGE[platforms.kaggle?.status || 'disconnected']}`}>
              {platforms.kaggle?.status || 'disconnected'}
            </span>
          </div>
          {platforms.kaggle?.note && (
            <p className="text-[12.5px] italic font-editorial text-ink-muted">{platforms.kaggle.note}</p>
          )}
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <EditorialInput label="Kaggle username" value={kgUser} onChange={(e) => setKgUser(e.target.value)} placeholder="handle" />
            <Button size="sm" variant="secondary" disabled={busy === 'kaggle'} onClick={() => runConnect('kaggle', { username: kgUser })}>
              {busy === 'kaggle' ? 'Checking…' : 'Sync Kaggle'}
            </Button>
          </div>
        </div>
      </div>

      {/* Claimed vs Demonstrated Inconsistencies */}
      {data?.unified?.inconsistencies?.length > 0 && (
        <div className="border-l-2 border-sienna pl-5 py-1 space-y-3">
          <p className="type-kicker text-sienna">Claimed vs Demonstrated Inconsistencies</p>
          <ul className="space-y-2.5 text-[14px]">
            {data.unified.inconsistencies.map((inc) => (
              <li key={inc.skill} className="text-ink-secondary">
                <strong className="text-ink font-medium">{inc.skill}:</strong> {inc.finding}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
