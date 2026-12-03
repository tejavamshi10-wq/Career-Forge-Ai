import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Circle,
  ExternalLink,
  FolderGit2,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import type { CareerWorkspaceState, MentorMessage, SkillLevel } from '../types/career';
import { getProjectProgress } from '../lib/metrics';
import { askProjectMentor } from '../lib/api';

interface ProjectLabViewProps {
  state: CareerWorkspaceState;
  selectedProjectId: string | null;
  onSelectProject: (id: string | null) => void;
  onToggleMilestone: (projectId: string, milestoneId: string) => void;
  onUpdateProjectMeta: (
    projectId: string,
    patch: Partial<{ githubUrl: string; liveDemoUrl: string; inShowcase: boolean }>
  ) => void;
  onAppendProjectMessage: (projectId: string, messages: MentorMessage[]) => void;
  onOpenShowcase: () => void;
}

const MENTOR_QUICK_PROMPTS = [
  'I completed milestone 1. What should I do next?',
  'I am getting an error in my project.',
  'How can I improve this project?',
  'What should I add to make this project stronger for my resume?',
];

export function ProjectLabView({
  state,
  selectedProjectId,
  onSelectProject,
  onToggleMilestone,
  onUpdateProjectMeta,
  onAppendProjectMessage,
  onOpenShowcase,
}: ProjectLabViewProps) {
  const [levelFilter, setLevelFilter] = useState<'All' | SkillLevel>('All');
  const [questionInput, setQuestionInput] = useState('');
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorError, setMentorError] = useState<string | null>(null);

  const activeProject = selectedProjectId
    ? state.projects.find((p) => p.id === selectedProjectId) || null
    : null;

  const filteredProjects =
    levelFilter === 'All'
      ? state.projects
      : state.projects.filter((p) => p.difficulty === levelFilter);

  const handleAskMentor = async (promptText: string) => {
    if (!activeProject || !promptText.trim() || mentorLoading) return;
    setMentorError(null);

    const existingMsgs = state.projectChats[activeProject.id] || [];
    const userMsg: MentorMessage = {
      id: `pm-${Date.now()}-u`,
      role: 'user',
      content: promptText.trim(),
      timestamp: new Date().toISOString(),
    };

    onAppendProjectMessage(activeProject.id, [userMsg]);
    setQuestionInput('');
    setMentorLoading(true);

    try {
      const { reply } = await askProjectMentor({
        profile: state.profile,
        project: activeProject,
        messages: [...existingMsgs, userMsg],
        question: promptText.trim(),
      });
      const assistantMsg: MentorMessage = {
        id: `pm-${Date.now()}-a`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toISOString(),
      };
      onAppendProjectMessage(activeProject.id, [assistantMsg]);
    } catch (err) {
      setMentorError(
        err instanceof Error ? err.message : 'Unable to reach AI Project Mentor right now.'
      );
    } finally {
      setMentorLoading(false);
    }
  };

  // PROJECT BUILDER WORKSPACE + AI PROJECT MENTOR
  if (activeProject) {
    const progress = getProjectProgress(activeProject);
    const completedCount = activeProject.milestones.filter((m) => m.completed).length;
    const chatHistory = state.projectChats[activeProject.id] || [];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
          <div>
            <button
              type="button"
              onClick={() => onSelectProject(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Project Lab</span>
            </button>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {activeProject.title}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {activeProject.difficulty} · {activeProject.estimatedTime} ·{' '}
              {activeProject.techStack.join(' / ')}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onUpdateProjectMeta(activeProject.id, {
                  inShowcase: !activeProject.inShowcase,
                })
              }
              className={`min-h-[40px] rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeProject.inShowcase
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11151E] dark:text-white'
              }`}
            >
              {activeProject.inShowcase ? 'Added to Showcase' : 'Add to Showcase'}
            </button>

            <button
              type="button"
              onClick={onOpenShowcase}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <span>Open Showcase</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Project Progress Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Build Progress
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {progress}% ({completedCount}/{activeProject.milestones.length} milestones complete)
              </p>
            </div>
            <p className="hidden max-w-md text-right text-xs text-slate-500 sm:block dark:text-slate-400">
              {activeProject.expectedGithubOutcome}
            </p>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Workspace 2-Column Layout: Left = Specs + Milestones, Right = AI Project Mentor */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-7">
            {/* Overview & Problem Statement */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Project Overview &amp; Problem Statement
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {activeProject.overview}
              </p>
              <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Problem Statement
                </p>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                  {activeProject.problemStatement}
                </p>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Core Features to Build
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                    {activeProject.features.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Technology Stack &amp; Skills
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                    Stack: {activeProject.techStack.join(' · ')}
                  </p>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                    Practicing: {activeProject.skillsPracticed.join(' · ')}
                  </p>
                </div>
              </div>
            </section>

            {/* Milestones Checklist */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Development Roadmap Milestones
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Check off milestones as you ship code. Your Showcase proof and Forge agent update automatically.
              </p>

              <ul className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
                {activeProject.milestones.map((ms) => (
                  <li key={ms.id} className="py-4 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onToggleMilestone(activeProject.id, ms.id)}
                      className="flex w-full items-start gap-3.5 text-left"
                    >
                      {ms.completed ? (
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
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              ms.completed
                                ? 'text-slate-400 line-through dark:text-slate-500'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {ms.title}
                          </span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {ms.phase}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {ms.description}
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
                          Deliverable: {ms.deliverable}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* Repo & Live Links */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Repository &amp; Deployment Links
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>GitHub Repository URL</span>
                  </label>
                  <input
                    type="url"
                    value={activeProject.githubUrl || ''}
                    onChange={(e) =>
                      onUpdateProjectMeta(activeProject.id, { githubUrl: e.target.value })
                    }
                    placeholder="https://github.com/username/project"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Live Demo URL</span>
                  </label>
                  <input
                    type="url"
                    value={activeProject.liveDemoUrl || ''}
                    onChange={(e) =>
                      onUpdateProjectMeta(activeProject.id, { liveDemoUrl: e.target.value })
                    }
                    placeholder="https://your-live-demo.app"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Contextual AI Project Mentor */}
          <aside className="flex flex-col rounded-xl border border-slate-200 bg-white xl:col-span-5 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] dark:border-slate-800 dark:bg-[#11151E]">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  AI Project Mentor
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Aware of {activeProject.title}, your {activeProject.techStack.join(', ')} stack, and {completedCount}/{activeProject.milestones.length} completed milestones.
              </p>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 min-h-[280px]">
              {chatHistory.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-300">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Stuck on a milestone or debugging an error?
                  </p>
                  <p className="mt-1">
                    Ask a question below or pick a quick prompt. Guidance is grounded in your active milestone and tech stack.
                  </p>
                </div>
              ) : (
                chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg p-3.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'ml-6 bg-blue-600 text-white'
                        : 'mr-4 border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-200'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                ))
              )}

              {mentorLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" aria-hidden="true" />
                  <span>Reviewing your milestone context...</span>
                </div>
              )}

              {mentorError && (
                <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {mentorError}
                </p>
              )}
            </div>

            <div className="border-t border-slate-200 p-4 dark:border-slate-800">
              <div className="mb-3 flex flex-wrap gap-1.5">
                {MENTOR_QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={mentorLoading}
                    onClick={() => handleAskMentor(q)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-xs text-slate-700 transition-colors hover:border-blue-500 hover:text-blue-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskMentor(questionInput);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder="Ask about your code, errors, or next milestone..."
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={mentorLoading || !questionInput.trim()}
                  aria-label="Send question to AI Project Mentor"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-blue-600 px-3.5 text-white transition-colors hover:bg-blue-700 disabled:opacity-40"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // PROJECT LAB CATALOG
  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Build &amp; Showcase · Matched to {state.profile.targetRole}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Project Lab
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Three tiered engineering builds selected to close your skill gaps and prove target role readiness.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800/80">
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                levelFilter === lvl
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#11151E] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {filteredProjects.map((project) => {
          const pct = getProjectProgress(project);
          const done = project.milestones.filter((m) => m.completed).length;

          return (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{project.difficulty}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{project.estimatedTime}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">{pct}% built</span>
                </p>

                <h2 className="mt-1.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                  {project.title}
                </h2>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {project.whySuitable}
                </p>

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                  <div>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Technology Stack:
                    </span>{' '}
                    <span className="text-slate-600 dark:text-slate-400">
                      {project.techStack.join(' · ')}
                    </span>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Skills Practiced:
                    </span>{' '}
                    <span className="text-slate-600 dark:text-slate-400">
                      {project.skillsPracticed.join(' · ')}
                    </span>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">
                      Key Features
                    </p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                      {project.features.slice(0, 3).map((feat, idx) => (
                        <li key={idx}>{feat}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">
                      Portfolio Value
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                      {project.portfolioValue}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Milestones ({done}/{project.milestones.length})
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {pct}%
                  </span>
                </div>
                <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Project Workspace</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
