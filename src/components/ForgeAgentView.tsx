import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import type { CareerWorkspaceState, MentorMessage } from '../types/career';
import {
  getDynamicReadinessScore,
  getLearningProgress,
  getOverallProjectProgress,
  getPortfolioStrength,
} from '../lib/metrics';

interface ForgeAgentViewProps {
  state: CareerWorkspaceState;
  onSendMessage: (question: string) => Promise<void>;
  onToggleWeeklyAction: (id: string) => void;
  onRefreshWeeklyPlan: () => Promise<void>;
}

const AGENT_PROMPTS = [
  'What should I do today?',
  'What should I learn next?',
  'What project should I build?',
  'What skill am I missing?',
  'How close am I to my target role?',
  'What should I improve this week?',
];

export function ForgeAgentView({
  state,
  onSendMessage,
  onToggleWeeklyAction,
  onRefreshWeeklyPlan,
}: ForgeAgentViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const readiness = getDynamicReadinessScore(state);
  const learning = getLearningProgress(state);
  const projects = getOverallProjectProgress(state);
  const portfolio = getPortfolioStrength(state);

  const handleSubmit = async (question: string) => {
    if (!question.trim() || sending) return;
    setErrorMsg(null);
    setSending(true);
    setInput('');
    try {
      await onSendMessage(question.trim());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Forge.');
    } finally {
      setSending(false);
    }
  };

  const handleRefreshWeek = async () => {
    setErrorMsg(null);
    setRefreshing(true);
    try {
      await onRefreshWeeklyPlan();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update weekly actions.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
          Persistent Personal AI Career Agent
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Forge — Your CareerOS Agent
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Forge tracks your target role, skill gaps, learning completion, project milestones, and portfolio strength across every session.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Agent Memory Snapshot + MY NEXT 7 DAYS */}
        <div className="space-y-6 xl:col-span-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Active Memory Context
            </h2>
            <dl className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 dark:text-slate-400">Target Role</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  {state.profile.targetRole}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 dark:text-slate-400">Readiness Score</dt>
                <dd className="font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                  {readiness}% ({state.analysis.currentLevel})
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 dark:text-slate-400">Top Skill Gap</dt>
                <dd className="max-w-[200px] truncate text-right font-semibold text-red-600 dark:text-red-400">
                  {state.analysis.skillGaps[0]?.skill}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 dark:text-slate-400">Learning Hub</dt>
                <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {learning.completedCount}/{learning.totalCount} modules
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 dark:text-slate-400">Project Milestones</dt>
                <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {projects.completedMilestones}/{projects.totalMilestones} complete
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500 dark:text-slate-400">Portfolio Strength</dt>
                <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {portfolio.score}% ({portfolio.label})
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  My Next 7 Days
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Prioritized weekly action sprint
                </p>
              </div>
              <button
                type="button"
                disabled={refreshing}
                onClick={handleRefreshWeek}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {refreshing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Regenerate Week</span>
              </button>
            </div>

            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {state.weeklyActions.map((w) => (
                <li key={w.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onToggleWeeklyAction(w.id)}
                    className="flex w-full items-start gap-3 text-left"
                  >
                    {w.completed ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold ${
                          w.completed
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {w.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {w.category} · {w.impact}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right: Persistent Conversation Thread */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-white xl:col-span-7 min-h-[540px] max-h-[720px] dark:border-slate-800 dark:bg-[#11151E]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Ask Forge
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Grounded in live workspace state
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {state.forgeHistory.map((msg: MentorMessage) => (
              <div
                key={msg.id}
                className={`rounded-lg p-4 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'ml-10 bg-blue-600 text-white'
                    : 'mr-6 border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-200'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" aria-hidden="true" />
                <span>Forge is analyzing your latest progress...</span>
              </div>
            )}

            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {errorMsg}
              </p>
            )}
          </div>

          <div className="border-t border-slate-200 p-4 dark:border-slate-800">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {AGENT_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => handleSubmit(q)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-500 hover:text-blue-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit(input);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Forge what to learn, build, or prioritize next..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message to Forge"
                className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-blue-600 px-4 text-white transition-colors hover:bg-blue-700 disabled:opacity-40"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
