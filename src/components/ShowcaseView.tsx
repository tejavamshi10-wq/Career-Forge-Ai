import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderGit2,
  Loader2,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { CareerWorkspaceState, ProjectItem } from '../types/career';
import { getPortfolioStrength, getProjectProgress } from '../lib/metrics';
import { generateShowcaseAsset } from '../lib/api';

interface ShowcaseViewProps {
  state: CareerWorkspaceState;
  onUpdateProjectMeta: (
    projectId: string,
    patch: Partial<{
      githubUrl: string;
      liveDemoUrl: string;
      inShowcase: boolean;
      aiDescription: string;
      aiReadme: string;
    }>
  ) => void;
  onOpenProject: (projectId: string) => void;
}

function isSafeExternalUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ShowcaseView({
  state,
  onUpdateProjectMeta,
  onOpenProject,
}: ShowcaseViewProps) {
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const portfolio = getPortfolioStrength(state);

  const showcaseProjects = state.projects.filter(
    (p) => p.inShowcase || getProjectProgress(p) === 100
  );
  const availableToAdd = state.projects.filter(
    (p) => !p.inShowcase && getProjectProgress(p) < 100
  );

  const handleGenerate = async (project: ProjectItem, type: 'description' | 'readme') => {
    const key = `${project.id}-${type}`;
    setLoadingKey(key);
    setErrorMsg(null);
    try {
      const { content } = await generateShowcaseAsset({
        profile: state.profile,
        project,
        type,
      });
      if (type === 'description') {
        onUpdateProjectMeta(project.id, { aiDescription: content });
      } else {
        onUpdateProjectMeta(project.id, { aiReadme: content });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate showcase content.');
    } finally {
      setLoadingKey(null);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleDownloadReadme = (projectTitle: string, readme: string) => {
    const blob = new Blob([readme], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-README.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const computeCardStrength = (project: ProjectItem): number => {
    const pct = getProjectProgress(project);
    let score = Math.round(pct * 0.45);
    if (isSafeExternalUrl(project.githubUrl)) score += 15;
    if (isSafeExternalUrl(project.liveDemoUrl)) score += 15;
    if (project.aiDescription?.trim()) score += 10;
    if (project.aiReadme?.trim()) score += 15;
    return Math.min(100, score);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Build &amp; Showcase · Grounded Proof Engine
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Portfolio Showcase
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            AI-generated project descriptions and GitHub READMEs are strictly grounded in your actual completed milestones—never invented features.
          </p>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Portfolio Strength</p>
            <p className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {portfolio.score}% · {portfolio.label}
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMsg}
        </div>
      )}

      {/* Showcase Cards */}
      {showcaseProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#11151E]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No projects pinned to Showcase yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Start building a project in Project Lab and pin it to Showcase to generate grounded resume descriptions and GitHub READMEs.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {showcaseProjects.map((project) => {
            const pct = getProjectProgress(project);
            const completedMs = project.milestones.filter((m) => m.completed).length;
            const strength = computeCardStrength(project);
            const descLoading = loadingKey === `${project.id}-description`;
            const readmeLoading = loadingKey === `${project.id}-readme`;

            return (
              <article
                key={project.id}
                className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7 dark:border-slate-800 dark:bg-[#11151E]"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-start dark:border-slate-800">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span>{project.difficulty}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">
                        {pct === 100
                          ? 'Completed (6/6 milestones)'
                          : `In Progress (${completedMs}/${project.milestones.length} milestones)`}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                        Portfolio Strength: {strength}%
                      </span>
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                      {project.title}
                    </h2>
                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {project.overview}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenProject(project.id)}
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      Edit Milestones
                    </button>
                    <button
                      type="button"
                      disabled={descLoading}
                      onClick={() => handleGenerate(project, 'description')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                    >
                      {descLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Generate Project Description</span>
                    </button>
                    <button
                      type="button"
                      disabled={readmeLoading}
                      onClick={() => handleGenerate(project, 'readme')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50 whitespace-nowrap dark:bg-blue-950/40 dark:text-blue-300"
                    >
                      {readmeLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Generate GitHub README</span>
                    </button>
                  </div>
                </div>

                {/* Metadata + Editable Links */}
                <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="space-y-2 text-xs lg:col-span-6">
                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Technologies:
                      </span>{' '}
                      <span className="text-slate-600 dark:text-slate-400">
                        {project.techStack.join(' · ')}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Skills Demonstrated:
                      </span>{' '}
                      <span className="text-slate-600 dark:text-slate-400">
                        {project.skillsPracticed.join(' · ')}
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
                    <div>
                      <label className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          GitHub Link
                        </span>
                        {isSafeExternalUrl(project.githubUrl) && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline dark:text-blue-400"
                          >
                            Open
                          </a>
                        )}
                      </label>
                      <input
                        type="url"
                        value={project.githubUrl || ''}
                        onChange={(e) =>
                          onUpdateProjectMeta(project.id, { githubUrl: e.target.value })
                        }
                        placeholder="https://github.com/..."
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Live Demo Link
                        </span>
                        {isSafeExternalUrl(project.liveDemoUrl) && (
                          <a
                            href={project.liveDemoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline dark:text-blue-400"
                          >
                            Open
                          </a>
                        )}
                      </label>
                      <input
                        type="url"
                        value={project.liveDemoUrl || ''}
                        onChange={(e) =>
                          onUpdateProjectMeta(project.id, { liveDemoUrl: e.target.value })
                        }
                        placeholder="https://..."
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* AI Generated Description Output */}
                {project.aiDescription && (
                  <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0E14]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        AI-Generated Resume &amp; Portfolio Description (Grounded in {completedMs}/{project.milestones.length} completed milestones)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(project.aiDescription || '', `${project.id}-desc`)
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {copiedKey === `${project.id}-desc` ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mt-2.5 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {project.aiDescription}
                    </pre>
                  </div>
                )}

                {/* AI Generated README Output */}
                {project.aiReadme && (
                  <div className="mt-4 rounded-lg border border-slate-200 bg-slate-950 p-4 text-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <p className="font-mono text-xs font-semibold text-slate-200">
                        README.md (Grounded Output)
                      </p>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleCopy(project.aiReadme || '', `${project.id}-readme`)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:underline"
                        >
                          {copiedKey === `${project.id}-readme` ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy Markdown</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadReadme(project.title, project.aiReadme || '')
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Download .md</span>
                        </button>
                      </div>
                    </div>
                    <pre className="mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-300">
                      {project.aiReadme}
                    </pre>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Other Project Lab Projects Available to Pin */}
      {availableToAdd.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Add Another Project from Project Lab
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Pin any active or upcoming project here to track GitHub links and draft portfolio assets as you build.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {availableToAdd.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0E14]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {p.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {p.difficulty} · {getProjectProgress(p)}% built
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateProjectMeta(p.id, { inShowcase: true })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-blue-500 hover:text-blue-600 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pin to Showcase</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
