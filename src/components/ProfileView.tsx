import { useState } from 'react';
import { CheckCircle2, Cloud, Loader2, LogIn, LogOut, RefreshCw, UserPlus } from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import type { CareerWorkspaceState, StudentProfile } from '../types/career';
import { getInitials } from '../lib/metrics';

interface ProfileViewProps {
  state: CareerWorkspaceState;
  hasCustomProfile: boolean;
  onStartNewOnboarding: () => void;
  onSwitchToDemo: () => void;
  onSwitchToCustom: () => void;
  onReanalyzeProfile: (updated: StudentProfile) => Promise<void>;
  authUser: FirebaseUser | null;
  authBusy: boolean;
  authError: string | null;
  cloudSyncStatus: 'idle' | 'saving' | 'synced' | 'error';
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
}

export function ProfileView({
  state,
  hasCustomProfile,
  onStartNewOnboarding,
  onSwitchToDemo,
  onSwitchToCustom,
  onReanalyzeProfile,
  authUser,
  authBusy,
  authError,
  cloudSyncStatus,
  onSignInGoogle,
  onSignOutGoogle,
}: ProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<StudentProfile>(state.profile);
  const [skillsText, setSkillsText] = useState(state.profile.currentSkills.join(', '));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRegenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const parsedSkills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await onReanalyzeProfile({
        ...form,
        currentSkills: parsedSkills.length ? parsedSkills : form.currentSkills,
      });
      setEditing(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to re-analyze profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Student Identity &amp; Personalization Controls
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Student Profile
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!state.isDemo && (
            <button
              type="button"
              onClick={onSwitchToDemo}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-[#11151E] dark:text-white"
            >
              Switch to Demo (Rahul)
            </button>
          )}
          {state.isDemo && hasCustomProfile && (
            <button
              type="button"
              onClick={onSwitchToCustom}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-[#11151E] dark:text-white"
            >
              Switch to My Custom Plan
            </button>
          )}
          <button
            type="button"
            onClick={onStartNewOnboarding}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create New Roadmap</span>
          </button>
        </div>
      </div>

      {/* Google Cloud Account & Firestore Sync Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Cloud className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Cloud Account &amp; Firestore Persistence
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {authUser
                  ? `Signed in as ${authUser.displayName || authUser.email} (${authUser.email})`
                  : 'Sign in with Google to save your career roadmap, project progress, and research briefs across devices.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {authUser && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {cloudSyncStatus === 'saving' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" aria-hidden="true" />
                    <span className="text-blue-600 dark:text-blue-400">Syncing...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cloud Synced</span>
                  </>
                )}
              </span>
            )}

            {authUser ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void onSignOutGoogle()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void onSignInGoogle()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-700"
              >
                {authBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
        </div>

        {authError && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-600 dark:text-red-400">
            {authError}
          </p>
        )}
      </section>

      {/* Profile Overview Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7 dark:border-slate-800 dark:bg-[#11151E]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 font-display text-lg font-bold text-white">
              {getInitials(state.profile.name)}
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {state.profile.name}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {state.profile.educationYear} · {state.profile.branch} ·{' '}
                {state.isDemo ? 'Demo Student Mode' : 'Custom Profile'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setForm(state.profile);
              setSkillsText(state.profile.currentSkills.join(', '));
              setEditing((v) => !v);
            }}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {editing ? 'Cancel Edit' : 'Edit & Re-generate Plan'}
          </button>
        </div>

        {!editing ? (
          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 text-sm sm:grid-cols-2 dark:border-slate-800">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Target Role</dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                {state.profile.targetRole}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Career Goal</dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                {state.profile.careerGoal}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Current Skills</dt>
              <dd className="mt-1 text-slate-800 dark:text-slate-200">
                {state.profile.currentSkills.join(' · ')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                Skill Level &amp; Capacity
              </dt>
              <dd className="mt-1 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                {state.profile.skillLevel} · {state.profile.weeklyHours} hrs/week
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">GitHub Experience</dt>
              <dd className="mt-1 text-slate-800 dark:text-slate-200">
                {state.profile.githubExperience}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Existing Projects</dt>
              <dd className="mt-1 text-slate-800 dark:text-slate-200">
                {state.profile.existingProjects || 'None listed'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                Biggest Career Difficulty
              </dt>
              <dd className="mt-1 text-slate-800 dark:text-slate-200">
                {state.profile.biggestDifficulty}
              </dd>
            </div>
          </dl>
        ) : (
          <form
            onSubmit={handleRegenerate}
            className="mt-6 space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Target Role
                </label>
                <input
                  type="text"
                  value={form.targetRole}
                  onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Career Goal
                </label>
                <input
                  type="text"
                  value={form.careerGoal}
                  onChange={(e) => setForm({ ...form, careerGoal: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Current Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Weekly Hours Available
                </label>
                <input
                  type="number"
                  min={2}
                  max={50}
                  value={form.weeklyHours}
                  onChange={(e) => setForm({ ...form, weeklyHours: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Biggest Career Difficulty
              </label>
              <textarea
                rows={2}
                value={form.biggestDifficulty}
                onChange={(e) => setForm({ ...form, biggestDifficulty: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
              />
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Re-analyzing with Gemini AI...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save &amp; Regenerate CareerOS Plan</span>
                </>
              )}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
