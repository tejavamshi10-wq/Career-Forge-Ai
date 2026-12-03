import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Clock, Search } from 'lucide-react';
import type { CareerWorkspaceState } from '../types/career';
import { getLearningProgress, getSevenDayProgress } from '../lib/metrics';

interface LearningHubViewProps {
  state: CareerWorkspaceState;
  onToggleModule: (moduleId: string) => void;
  onToggleDayAction: (day: number) => void;
}

type HorizonFilter = 'All' | 'Now' | 'Next' | 'Later';

export function LearningHubView({
  state,
  onToggleModule,
  onToggleDayAction,
}: LearningHubViewProps) {
  const [horizon, setHorizon] = useState<HorizonFilter>('All');
  const [query, setQuery] = useState('');

  const learningStats = getLearningProgress(state);
  const sprintStats = getSevenDayProgress(state);

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.learningModules.filter((m) => {
      if (horizon !== 'All' && m.bucket !== horizon) return false;
      if (!q) return true;
      return (
        m.skillName.toLowerCase().includes(q) ||
        m.whyItMatters.toLowerCase().includes(q) ||
        m.practiceTask.toLowerCase().includes(q)
      );
    });
  }, [state.learningModules, horizon, query]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Learn &amp; Upskill · Personalized for {state.profile.targetRole}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Learning Hub
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Sequenced into Now, Next, and Later based on your {state.profile.weeklyHours} hrs/week capacity and critical skill gaps.
          </p>
        </div>

        <div className="flex items-center gap-6 text-sm">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Modules Done</p>
            <p className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {learningStats.completedCount}/{learningStats.totalCount} ({learningStats.percentage}%)
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">7-Day Plan</p>
            <p className="font-mono text-lg font-bold tabular-nums text-blue-600 dark:text-blue-400">
              {sprintStats.completedCount}/{sprintStats.totalCount} days
            </p>
          </div>
        </div>
      </div>

      {/* 7-Day Action Plan */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              7-Day Action Plan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily focused execution blocks designed to build momentum immediately.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {sprintStats.percentage}% Completed
          </span>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{ width: `${sprintStats.percentage}%` }}
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {state.sevenDayPlan.map((item) => (
            <button
              key={item.day}
              type="button"
              onClick={() => onToggleDayAction(item.day)}
              className={`flex flex-col justify-between rounded-lg border p-4 text-left transition-colors ${
                item.completed
                  ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                  : 'border-slate-200 bg-slate-50 hover:border-blue-400 dark:border-slate-800 dark:bg-[#0B0E14]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {item.focusSkill}
                  </span>
                  {item.completed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" aria-hidden="true" />
                  )}
                </div>
                <p
                  className={`mt-1.5 text-sm font-semibold ${
                    item.completed
                      ? 'text-slate-500 line-through dark:text-slate-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {item.title}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.task}
                </p>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.durationMinutes} min</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800/80">
          {(['All', 'Now', 'Next', 'Later'] as HorizonFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setHorizon(tab)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                horizon === tab
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#11151E] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter skills or tasks..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#11151E] dark:text-white"
          />
        </div>
      </div>

      {/* Learning Modules List */}
      {filteredModules.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#11151E]">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No learning modules match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setHorizon('All');
              setQuery('');
            }}
            className="mt-3 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredModules.map((mod) => (
            <article
              key={mod.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span>{mod.bucket}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Priority: {mod.priority}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">{mod.estimatedHours} hrs</span>
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {mod.skillName}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleModule(mod.id)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      mod.completed
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {mod.completed ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Completed</span>
                      </>
                    ) : (
                      <>
                        <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark Complete</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {mod.whyItMatters}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 border-y border-slate-100 py-3 text-xs dark:border-slate-800">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Current Level</span>
                    <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                      {mod.currentLevel}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Target Level</span>
                    <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                      {mod.targetLevel}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">
                      Recommended Study Topics (AI Suggestions)
                    </p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                      {mod.resources.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">
                      Hands-On Practice Task
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{mod.practiceTask}</p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
