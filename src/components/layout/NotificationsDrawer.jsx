import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Bell, Check, Flame, Trash2, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { SegmentedTabs } from '../ui/Interactive';
import {
  dismissNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  saveNotificationPreferences,
} from '../../services/notificationApi';

const TYPE_LABEL = {
  daily_recommendation: 'Daily Focus',
  assessment_reminder: 'Reminder',
  revision_reminder: 'Revision',
  repo_evidence: 'Repo Evidence',
  analysis_complete: 'Analysis',
  assessment_complete: 'Evaluation',
  weekly_summary: 'Weekly Summary',
  goal_milestone: 'Goal',
};

const PREF_TOGGLES = [
  ['dailyRecommendations', 'Daily learning recommendations'],
  ['assessmentReminders', 'Assessment check reminders'],
  ['revisionReminders', 'Weak-topic revision reminders'],
  ['repoEvidenceAlerts', 'New repository skill evidence'],
  ['completionAlerts', 'Completed evaluations & analyses'],
  ['weeklySummaries', 'Weekly progress summaries'],
];

export function NotificationsTrigger() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('inbox');
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNote, setSavedNote] = useState('');
  const [prefsDraft, setPrefsDraft] = useState(null);
  const [goalDraft, setGoalDraft] = useState(null);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await fetchNotifications();
      setState(res);
      setPrefsDraft(res.preferences);
      setGoalDraft(res.learningGoal);
    } catch (err) {
      if (!silent) setError(err.status === 404 ? 'Complete onboarding to receive personalized reminders.' : err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    load(true);
  }, []);

  useEffect(() => {
    if (open) load(false);
  }, [open]);

  const handleOpenAction = async (note) => {
    if (!note.read) {
      markNotificationRead(note._id).catch(() => {});
      setState((prev) => prev ? {
        ...prev,
        unreadCount: Math.max(0, prev.unreadCount - 1),
        notifications: prev.notifications.map((n) => (n._id === note._id ? { ...n, read: true } : n)),
      } : prev);
    }
    setOpen(false);
    navigate(note.actionPath || '/dashboard');
  };

  const handleDismiss = async (id) => {
    await dismissNotification(id).catch(() => {});
    setState((prev) => {
      if (!prev) return prev;
      const target = prev.notifications.find((n) => n._id === id);
      return {
        ...prev,
        unreadCount: target && !target.read ? Math.max(0, prev.unreadCount - 1) : prev.unreadCount,
        notifications: prev.notifications.filter((n) => n._id !== id),
      };
    });
  };

  const handleReadAll = async () => {
    await markAllNotificationsRead().catch(() => {});
    setState((prev) => prev ? {
      ...prev,
      unreadCount: 0,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    } : prev);
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    if (!prefsDraft || !goalDraft) return;
    setSaving(true);
    setSavedNote('');
    setError('');
    try {
      const res = await saveNotificationPreferences({ preferences: prefsDraft, learningGoal: goalDraft });
      setState((prev) => prev ? { ...prev, preferences: res.preferences, learningGoal: res.learningGoal } : prev);
      setSavedNote('Preferences saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const unread = state?.unreadCount || 0;
  const consistency = state?.consistency;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ''}`}
        className="relative inline-flex h-8 w-8 items-center justify-center border border-transparent hover:border-rule rounded-[2px] text-ink-secondary hover:text-ink transition-colors cursor-pointer"
      >
        <Bell className="h-[16px] w-[16px]" strokeWidth={1.5} />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 h-2 w-2 rounded-full bg-amber ring-2 ring-paper"
          />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-ink/35"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Notifications and learning consistency"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-[440px] bg-paper border-l border-rule h-full flex flex-col"
            >
              <div className="flex items-center justify-between px-6 h-14 border-b border-rule shrink-0">
                <div>
                  <p className="font-editorial text-[19px] text-ink leading-none">Field Log &amp; Rhythm</p>
                  {state && (
                    <p className="font-index text-[10px] uppercase text-ink-muted mt-1">
                      {unread} unread · {state.redisLive ? 'Live updates' : 'Standard mode'}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="p-1.5 text-ink-secondary hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              <div className="px-6 py-3 border-b border-rule-subtle shrink-0">
                <SegmentedTabs
                  layoutId="notif-tabs"
                  activeId={tab}
                  onChange={setTab}
                  tabs={[
                    { id: 'inbox', label: 'Inbox' },
                    { id: 'rhythm', label: 'Rhythm' },
                    { id: 'prefs', label: 'Preferences' },
                  ]}
                />
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                {loading && <p className="type-kicker text-ink-muted py-10 text-center">Loading activity…</p>}
                {!loading && error && (
                  <p className="border border-sienna/40 bg-sienna/5 px-4 py-3 text-[13px] text-sienna">{error}</p>
                )}

                {!loading && !error && tab === 'inbox' && (
                  <>
                    {state?.notifications?.length > 0 && unread > 0 && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleReadAll}
                          className="inline-flex items-center gap-1.5 font-index text-[10.5px] uppercase text-amber-text hover:underline cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          <span>Mark all read</span>
                        </button>
                      </div>
                    )}
                    {(!state?.notifications || state.notifications.length === 0) ? (
                      <p className="font-editorial italic text-[17px] text-ink-secondary py-10 text-center">
                        Quiet log right now. New recommendations and completion notes appear without noise.
                      </p>
                    ) : (
                      <ul className="divide-y divide-rule-subtle">
                        {state.notifications.map((n) => (
                          <li key={n._id} className={`py-4 ${n.read ? 'opacity-75' : ''}`}>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-index text-[10px] uppercase text-amber-text flex items-center gap-1.5">
                                {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-amber" />}
                                {TYPE_LABEL[n.type] || n.type}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-index text-[10px] text-ink-muted">
                                  {new Date(n.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDismiss(n._id)}
                                  aria-label="Dismiss notification"
                                  className="text-ink-muted hover:text-sienna cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                                </button>
                              </div>
                            </div>
                            <p className="text-[14px] font-medium text-ink mb-1">{n.title}</p>
                            <p className="text-[13px] text-ink-secondary leading-relaxed mb-3">{n.body}</p>
                            <button
                              type="button"
                              onClick={() => handleOpenAction(n)}
                              className="inline-flex items-center gap-1 font-index text-[10.5px] uppercase text-ink hover:text-amber-text cursor-pointer"
                            >
                              <span>{n.actionLabel || 'Open'}</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}

                {!loading && !error && tab === 'rhythm' && consistency && (
                  <div className="space-y-6">
                    <div className="border border-rule bg-paper-elevated p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="type-kicker text-amber-text inline-flex items-center gap-1.5">
                          <Flame className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Learning Streak
                        </span>
                        <span className="font-index text-[11px] text-ink-muted">
                          Longest: {consistency.longestStreak}d
                        </span>
                      </div>
                      <p className="font-editorial text-[34px] text-ink leading-none tabular-nums">
                        {consistency.currentStreak} day{consistency.currentStreak === 1 ? '' : 's'}
                      </p>
                      <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1 pt-2" aria-label="Last 14 days activity">
                        {consistency.last14Days.map((d) => (
                          <div
                            key={d.date}
                            title={`${d.date}: ${d.active ? 'Active' : 'Rest'}`}
                            className={`h-6 border ${
                              d.active ? 'bg-amber border-amber' : 'bg-paper-sunken border-rule-subtle'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-rule pt-5 space-y-2.5">
                      <div className="flex justify-between text-[13.5px]">
                        <span className="text-ink font-medium">Weekly goal attainment</span>
                        <span className="font-index text-verdigris">
                          {consistency.weeklyCompleted}/{consistency.weeklyGoalTarget} sessions
                        </span>
                      </div>
                      <div className="relative h-3 flex items-center">
                        <div className="absolute inset-x-0 h-px bg-rule" />
                        <div className="absolute left-0 h-[3px] bg-verdigris" style={{ width: `${consistency.weeklyGoalProgressPct}%` }} />
                      </div>
                      <p className="text-[12.5px] text-ink-secondary">
                        Target cadence: {consistency.dailyMinutesTarget} min/day · {consistency.totalActiveDays} total active day(s) recorded.
                      </p>
                    </div>
                  </div>
                )}

                {!loading && !error && tab === 'prefs' && prefsDraft && goalDraft && (
                  <form onSubmit={handleSavePrefs} className="space-y-5">
                    <div className="space-y-3">
                      <p className="type-kicker text-ink-muted">Notification Channels</p>
                      {PREF_TOGGLES.map(([key, label]) => (
                        <label key={key} className="flex items-center justify-between gap-3 py-1.5 border-b border-rule-subtle cursor-pointer text-[13.5px]">
                          <span className="text-ink">{label}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(prefsDraft[key])}
                            onChange={(e) => setPrefsDraft((p) => ({ ...p, [key]: e.target.checked }))}
                            className="accent-amber h-4 w-4"
                          />
                        </label>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <label className="block text-[12.5px] text-ink-secondary">
                        <span className="block mb-1 font-index text-[10px] uppercase">Weekly Sessions</span>
                        <input
                          type="number"
                          min={1}
                          max={14}
                          value={goalDraft.weeklySessionsTarget}
                          onChange={(e) => setGoalDraft((g) => ({ ...g, weeklySessionsTarget: Number(e.target.value) }))}
                          className="w-full border border-rule bg-paper-elevated px-3 py-2 text-ink text-[14px]"
                        />
                      </label>
                      <label className="block text-[12.5px] text-ink-secondary">
                        <span className="block mb-1 font-index text-[10px] uppercase">Daily Minutes</span>
                        <input
                          type="number"
                          min={10}
                          max={240}
                          value={goalDraft.dailyMinutesTarget}
                          onChange={(e) => setGoalDraft((g) => ({ ...g, dailyMinutesTarget: Number(e.target.value) }))}
                          className="w-full border border-rule bg-paper-elevated px-3 py-2 text-ink text-[14px]"
                        />
                      </label>
                    </div>

                    <label className="block text-[12.5px] text-ink-secondary">
                      <span className="block mb-1 font-index text-[10px] uppercase">Max Proactive Alerts / Day (anti-noise cap)</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={prefsDraft.maxPerDay}
                        onChange={(e) => setPrefsDraft((p) => ({ ...p, maxPerDay: Number(e.target.value) }))}
                        className="w-full border border-rule bg-paper-elevated px-3 py-2 text-ink text-[14px]"
                      />
                    </label>

                    {savedNote && <p className="text-[12.5px] text-verdigris">{savedNote}</p>}
                    <Button type="submit" variant="primary" size="sm" disabled={saving}>
                      {saving ? 'Saving…' : 'Save preferences'}
                    </Button>
                  </form>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
