import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import type { CareerWorkspaceState, WorkspaceSection } from '../types/career';
import {
  getDynamicReadinessScore,
  getLearningProgress,
  getOverallProjectProgress,
  getPortfolioStrength,
  getSevenDayProgress,
} from '../lib/metrics';

interface DashboardViewProps {
  state: CareerWorkspaceState;
  onNavigate: (section: WorkspaceSection, projectId?: string) => void;
  onToggleWeeklyAction: (id: string) => void;
  onRefreshWeeklyPlan: () => Promise<void>;
}

export function DashboardView({
  state,
  onNavigate,
  onToggleWeeklyAction,
  onRefreshWeeklyPlan,
}: DashboardViewProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const readiness = getDynamicReadinessScore(state);
  const learning = getLearningProgress(state);
  const projectProg = getOverallProjectProgress(state);
  const sprint = getSevenDayProgress(state);
  const portfolio = getPortfolioStrength(state);

  const primaryGap = state.analysis.skillGaps[0]?.skill || 'Core Skill Gaps';

  const handleRefresh = async () => {
    setRefreshing(true);
    setRefreshError(null);
    try {
      await onRefreshWeeklyPlan();
    } catch (err) {
      setRefreshError(err instanceof Error ? err.message : 'Unable to refresh weekly actions.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Summary */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {state.profile.educationYear} · {state.profile.branch} · {state.analysis.currentLevel} Level
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Welcome back, {state.profile.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Target Role: <span className="font-semibold text-slate-900 dark:text-white">{state.analysis.careerGoal}</span> — {state.profile.careerGoal}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('agent')}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-[#11151E] dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Ask Forge Career Agent</span>
        </button>
      </div>

      {/* Dominant Focal Anchor: Your Next Best Move */}
      <section className="rounded-xl border border-blue-200 bg-white p-6 sm:p-7 dark:border-blue-900/60 dark:bg-[#11151E]">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <Target className="h-4 w-4" aria-hidden="true" />
              <span>Your Next Best Move</span>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              {state.nextBestMove.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {state.nextBestMove.reason}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                onNavigate(state.nextBestMove.targetView, state.nextBestMove.targetId)
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <span>Execute This Move</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 md:grid-cols-2 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              This Week&apos;s Goal
            </p>
            <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
              {state.thisWeekGoal}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Today&apos;s Recommended Action
            </p>
            <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
              {state.todayAction}
            </p>
          </div>
        </div>
      </section>

      {/* Core KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Career Readiness Score
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {readiness}%
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {state.analysis.currentLevel}
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${readiness}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Learning Progress
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {learning.percentage}%
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
              {learning.completedCount}/{learning.totalCount} modules
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${learning.percentage}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Project Progress
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {projectProg.percentage}%
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
              {projectProg.completedMilestones}/{projectProg.totalMilestones} milestones
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${projectProg.percentage}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Portfolio Strength
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {portfolio.score}%
            </span>
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
              {portfolio.label}
            </span>
          </div>
          <p className="mt-3 truncate text-xs text-slate-500 dark:text-slate-400">
            Top Gap: {primaryGap}
          </p>
        </div>
      </section>

      {/* Learn -> Build -> Prove Visual Chain */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Your Learn → Build → Prove Pipeline
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              How your current learning directly converts into portfolio proof for {state.profile.targetRole}.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            7-Day Sprint: {sprint.completedCount}/{sprint.totalCount} complete
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0E14]">
            <p className="font-mono text-xs font-medium text-red-600 dark:text-red-400">
              Skill Gap
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {state.analysis.learnBuildProve.skillGap}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('learning')}
            className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-blue-500 dark:border-slate-800 dark:bg-[#0B0E14]"
          >
            <p className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
              01 · Learn
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {state.analysis.learnBuildProve.learningStep}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('projects', state.projects[0]?.id)}
            className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-blue-500 dark:border-slate-800 dark:bg-[#0B0E14]"
          >
            <p className="font-mono text-xs font-medium text-amber-600 dark:text-amber-400">
              02 · Build
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {state.analysis.learnBuildProve.projectStep}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('showcase')}
            className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-blue-500 dark:border-slate-800 dark:bg-[#0B0E14]"
          >
            <p className="font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">
              03 · Prove
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {state.analysis.learnBuildProve.proofStep}
            </p>
          </button>
        </div>
      </section>

      {/* Two-Column Split: MY NEXT 7 DAYS + Top 3 Priorities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#11151E]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                My Next 7 Days
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                High-value weekly actions prioritized by Forge from your live progress.
              </p>
            </div>
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {refreshing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Adapt with Forge</span>
            </button>
          </div>

          {refreshError && (
            <p className="mt-3 text-xs font-medium text-red-600 dark:text-red-400">
              {refreshError}
            </p>
          )}

          <ul className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
            {state.weeklyActions.map((action) => (
              <li key={action.id} className="py-3.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => onToggleWeeklyAction(action.id)}
                  className="flex w-full items-start gap-3 text-left"
                >
                  {action.completed ? (
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="mt-0.5 h-5 w-5 shrink-0 text-slate-300 dark:text-slate-600"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        action.completed
                          ? 'text-slate-400 line-through dark:text-slate-500'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {action.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {action.category} · {action.impact}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#11151E]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Top 3 Priorities
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Full Analysis
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tailored specifically for {state.profile.name}&apos;s {state.profile.targetRole} path.
          </p>

          <ol className="mt-5 space-y-4">
            {state.analysis.topPriorities.slice(0, 3).map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                  0{idx + 1}.
                </span>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {item}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Strong Areas
            </p>
            <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
              {state.analysis.strongAreas.join(' · ')}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
