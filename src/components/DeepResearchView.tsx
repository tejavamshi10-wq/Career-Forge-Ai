import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Globe,
  Loader2,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type {
  CareerWorkspaceState,
  DeepResearchReport,
  ResearchCitation,
  ResearchStepEvent,
} from '../types/career';
import { getDeepResearchStatus, startDeepResearch } from '../lib/api';
import { saveResearchReportToFirestore } from '../lib/firebase';

interface DeepResearchViewProps {
  state: CareerWorkspaceState;
  userUid: string | null;
  savedReports: DeepResearchReport[];
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function DeepResearchView({
  state,
  userUid,
  savedReports,
}: DeepResearchViewProps) {
  const starterPrompts = [
    `2026 entry-level hiring standards, core technical interview topics, and portfolio benchmarks for ${state.profile.targetRole}`,
    `Best system architecture patterns and testing strategies for "${state.projects[0]?.title || state.profile.targetRole + ' project'}"`,
    `Most effective study resources and hands-on exercises to master ${state.analysis.skillGaps[0]?.skill || 'core technical skills'} for a ${state.profile.educationYear} student`,
  ];

  const [query, setQuery] = useState(starterPrompts[0]);
  const [followUp, setFollowUp] = useState('');
  const [activeReport, setActiveReport] = useState<DeepResearchReport | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pollTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current);
      }
    };
  }, []);

  const persistIfSignedIn = async (report: {
    id: string;
    interactionId: string;
    query: string;
    status: 'in_progress' | 'completed' | 'failed';
    reportMarkdown: string;
    citations: ResearchCitation[];
  }) => {
    if (!userUid) return;
    try {
      await saveResearchReportToFirestore(userUid, report);
    } catch {
      // Errors logged by handleFirestoreError
    }
  };

  const pollInteraction = async (
    interactionId: string,
    researchQuery: string
  ) => {
    if (!mountedRef.current) return;

    try {
      const statusRes = await getDeepResearchStatus(interactionId);
      if (!mountedRef.current) return;

      const updated: DeepResearchReport = {
        id: interactionId,
        interactionId,
        query: researchQuery,
        status: statusRes.status,
        reportMarkdown: statusRes.fullReport || '',
        citations: statusRes.citations || [],
        steps: statusRes.steps || [],
        error: statusRes.error,
        updatedAt: new Date().toISOString(),
      };

      setActiveReport(updated);

      if (statusRes.status === 'in_progress') {
        pollTimerRef.current = window.setTimeout(() => {
          void pollInteraction(interactionId, researchQuery);
        }, 4500);
      } else {
        await persistIfSignedIn({
          id: interactionId,
          interactionId,
          query: researchQuery,
          status: statusRes.status,
          reportMarkdown: statusRes.fullReport || '',
          citations: statusRes.citations || [],
        });
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setErrorMsg(err instanceof Error ? err.message : 'Unable to poll deep research status.');
    }
  };

  const handleLaunchResearch = async (
    promptText: string,
    previousInteractionId?: string
  ) => {
    const trimmed = promptText.trim();
    if (!trimmed || isStarting) return;

    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    setErrorMsg(null);
    setIsStarting(true);

    try {
      const started = await startDeepResearch({
        query: trimmed,
        targetRole: state.profile.targetRole,
        skillGaps: state.analysis.skillGaps.map((g) => g.skill),
        previousInteractionId,
      });

      const initial: DeepResearchReport = {
        id: started.interactionId,
        interactionId: started.interactionId,
        query: trimmed,
        status: 'in_progress',
        reportMarkdown: '',
        citations: [],
        steps: [
          {
            id: 'init',
            type: 'thought',
            label: 'Research mission initialized',
            detail: `Autonomous web investigation queued for ${state.profile.targetRole}`,
          },
        ],
        updatedAt: new Date().toISOString(),
      };

      setActiveReport(initial);
      await persistIfSignedIn({
        id: initial.id,
        interactionId: initial.interactionId,
        query: initial.query,
        status: 'in_progress',
        reportMarkdown: '',
        citations: [],
      });

      pollTimerRef.current = window.setTimeout(() => {
        void pollInteraction(started.interactionId, trimmed);
      }, 3000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to start Deep Research.'
      );
    } finally {
      setIsStarting(false);
    }
  };

  const getStepIcon = (stepType: ResearchStepEvent['type']) => {
    if (stepType === 'search') return Search;
    if (stepType === 'url') return Globe;
    if (stepType === 'code') return Terminal;
    if (stepType === 'output') return FileSearch;
    return Sparkles;
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Autonomous Career Intelligence · {state.profile.targetRole}
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Deep Career &amp; Technical Research
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Run multi-step autonomous web research tailored to your target role, skill gaps, and engineering projects, complete with live reasoning trace and verified citations.
        </p>
      </div>

      {/* Research Launcher */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
        <label
          htmlFor="deep-research-query"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
        >
          Research Question
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <textarea
            id="deep-research-query"
            rows={2}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What hiring benchmarks, architectures, or study plans should Gemini research?"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
          />
          <button
            type="button"
            disabled={isStarting || activeReport?.status === 'in_progress' || !query.trim()}
            onClick={() => void handleLaunchResearch(query)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
          >
            {isStarting || activeReport?.status === 'in_progress' ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileSearch className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isStarting
                ? 'Starting...'
                : activeReport?.status === 'in_progress'
                ? 'Researching...'
                : 'Run Deep Research'}
            </span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {starterPrompts.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setQuery(p)}
              className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {p.length > 88 ? `${p.slice(0, 88)}...` : p}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <p className="font-semibold">Deep Research Error</p>
            <p className="mt-1">{errorMsg}</p>
          </div>
        )}
      </section>

      {/* Active Research Progress & Report */}
      {activeReport && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Live Proof-of-Work Trace */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-[#11151E]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Live Research Trace
              </h2>
              <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                {activeReport.status === 'in_progress'
                  ? 'In Progress'
                  : activeReport.status === 'completed'
                  ? 'Completed'
                  : 'Failed'}
              </span>
            </div>

            {activeReport.steps.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                {activeReport.status === 'in_progress'
                  ? 'Gathering initial sources and planning search queries...'
                  : 'No intermediate step trace recorded.'}
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {activeReport.steps.map((step) => {
                  const Icon = getStepIcon(step.type);
                  return (
                    <li
                      key={step.id}
                      className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300"
                    >
                      <Icon
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {step.label}
                        </p>
                        {step.detail && (
                          <p className="mt-0.5 break-words text-slate-500 dark:text-slate-400">
                            {step.detail}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {activeReport.status === 'in_progress' && (
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" aria-hidden="true" />
                <span>Polling Deep Research agent...</span>
              </div>
            )}
          </section>

          {/* Synthesized Findings + Citations */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-[#11151E]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Research Brief
              </h2>
              {activeReport.status === 'completed' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Verified Synthesis</span>
                </span>
              )}
            </div>

            {activeReport.error && (
              <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
                {activeReport.error}
              </p>
            )}

            {activeReport.reportMarkdown ? (
              <div className="mt-4 max-h-[540px] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {activeReport.reportMarkdown}
              </div>
            ) : (
              <div className="mt-6 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                {activeReport.status === 'in_progress' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
                    <span>
                      Synthesizing sources into an actionable report for {state.profile.targetRole}...
                    </span>
                  </>
                ) : (
                  <span>No report body was produced.</span>
                )}
              </div>
            )}

            {activeReport.citations.length > 0 && (
              <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Cited Sources ({activeReport.citations.length})
                </h3>
                <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {activeReport.citations.map((cit, i) =>
                    isSafeHttpUrl(cit.url) ? (
                      <li key={i}>
                        <a
                          href={cit.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-blue-500 hover:text-blue-600 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-300"
                        >
                          <span className="truncate">{cit.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      </li>
                    ) : null
                  )}
                </ul>
              </div>
            )}

            {activeReport.status === 'completed' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!followUp.trim()) return;
                  const nextQ = followUp.trim();
                  setFollowUp('');
                  void handleLaunchResearch(nextQ, activeReport.interactionId);
                }}
                className="mt-6 flex gap-2 border-t border-slate-200 pt-5 dark:border-slate-800"
              >
                <input
                  type="text"
                  value={followUp}
                  onChange={(e) => setFollowUp(e.target.value)}
                  placeholder="Ask a follow-up question on this report..."
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!followUp.trim() || isStarting}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-700 whitespace-nowrap"
                >
                  Deepen Research
                </button>
              </form>
            )}
          </section>
        </div>
      )}

      {/* Saved Cloud History */}
      {savedReports.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Saved Research History ({savedReports.length})
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {savedReports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {rep.query}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {rep.status} · {rep.citations.length} source(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveReport(rep)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Open Brief
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
