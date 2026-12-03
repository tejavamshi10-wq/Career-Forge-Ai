import { useState } from 'react';
import { ArrowRight, BookOpen, Code2, Cpu, FileCheck2, Layers, Sparkles } from 'lucide-react';

interface LandingPageProps {
  onStartOnboarding: () => void;
  onExploreDemo: () => void;
  hasSavedProfile: boolean;
  onResumeWorkspace: () => void;
}

export function LandingPage({
  onStartOnboarding,
  onExploreDemo,
  hasSavedProfile,
  onResumeWorkspace,
}: LandingPageProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0E14] dark:text-slate-100">
      {/* Top Bar Contract: 3 exact zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-slate-50/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B0E14]/90">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
          >
            CareerForge AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#architecture"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Learn &amp; Build
            </a>
            <a
              href="#pipeline"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              How It Works
            </a>
            <a
              href="#personalization"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Personalization
            </a>
            <a
              href="#showcase-preview"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Proof Engine
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={hasSavedProfile ? onResumeWorkspace : onStartOnboarding}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              {hasSavedProfile ? 'Open Workspace' : 'Build My Career Roadmap'}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto max-w-[1200px] px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
                Personal Career Operating System · College Students
              </p>

              <h1
                className="mt-4 font-display font-bold tracking-tight text-slate-900 dark:text-white"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: 1.08, textWrap: 'balance' }}
              >
                Turn your career goal into skills, projects and proof.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
                Know what to learn. Know what to build. Know what to do next.
              </p>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                CareerForge AI diagnoses your skill gaps, sequences a tailored learning sprint, pairs it with milestone-tracked projects, and connects everything through Forge—your persistent AI career agent.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onStartOnboarding}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                >
                  <span>Build My Career Roadmap</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onExploreDemo}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <span>Explore Demo</span>
                </button>

                {hasSavedProfile && (
                  <button
                    type="button"
                    onClick={onResumeWorkspace}
                    className="text-sm font-medium text-blue-600 underline-offset-4 hover:underline whitespace-nowrap shrink-0 dark:text-blue-400"
                  >
                    Resume Saved Plan
                  </button>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>AI Readiness Scoring</span>
                <span aria-hidden="true">·</span>
                <span>Milestone Project Lab</span>
                <span aria-hidden="true">·</span>
                <span>GitHub README &amp; Portfolio Proof</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 bg-slate-900 dark:border-slate-800">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_career_studio_1796308988043.jpg"
                    alt="Modern student software engineering desk displaying system architecture graphs"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover lg:h-full"
                  />
                ) : (
                  <div className="flex h-full min-h-[320px] flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-8 text-white">
                    <Cpu className="h-8 w-8 text-blue-400" aria-hidden="true" />
                    <div>
                      <p className="font-display text-xl font-semibold">CareerForge Operating System</p>
                      <p className="mt-2 text-sm text-slate-300">
                        Diagnose skill gaps, ship real milestones, and verify readiness.
                      </p>
                    </div>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
                <div className="absolute right-0 bottom-0 left-0 p-6 text-white">
                  <p className="text-xs font-medium text-blue-300">
                    Demo Student Snapshot · B.Tech 1st Year CS
                  </p>
                  <p className="mt-1 font-display text-base font-semibold">
                    Rahul: C &amp; Python Basics → Smart Expense Analyzer → GitHub Proof
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Metric Strip below Hero Split */}
          <div className="mt-10 grid grid-cols-1 gap-4 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                01. Diagnose
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                6-axis readiness breakdown across coding, tools, and projects.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                02. Learn
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Now, Next, Later skill roadmap paired with a 7-Day Action Plan.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                03. Build
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                6-milestone project workspace with a context-aware AI mentor.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                04. Prove
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Grounded GitHub READMEs and resume-ready project narratives.
              </p>
            </div>
          </div>
        </section>

        {/* Signature Differentiator: Learn -> Build -> Prove */}
        <section
          id="pipeline"
          className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-[#11151E]"
        >
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                Core Product Differentiator
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Learn → Build → Prove
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                Students fail not from lack of effort, but from disconnected tutorials. Every skill gap in CareerForge maps directly into a focused study sprint, a real project milestone, and a tangible portfolio artifact.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#0B0E14]">
                <p className="font-mono text-xs font-medium text-red-600 dark:text-red-400">
                  01 · Skill Gap Identified
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  DSA &amp; Structured State
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Target Software Developer roles demand hash-map efficiency and persistent data modeling.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#0B0E14]">
                <p className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                  02 · Learn &amp; Upskill
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Arrays + Searching + Sorting
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Targeted Now-bucket modules and a 7-Day Action Plan matched to your weekly hours.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#0B0E14]">
                <p className="font-mono text-xs font-medium text-amber-600 dark:text-amber-400">
                  03 · Build &amp; Milestone
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Smart Expense Analyzer
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  6 structured engineering milestones with an embedded AI Project Mentor unblocking errors.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#0B0E14]">
                <p className="font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  04 · Prove &amp; Showcase
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  GitHub + README + Case Study
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Grounded portfolio descriptions and technical READMEs reflecting only verified completed work.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Three CareerOS Building Blocks (Asymmetric Bento) */}
        <section id="architecture" className="mx-auto max-w-[1200px] px-6 py-16">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Two CareerOS engines, connected by one persistent agent
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Built as a stateful career workspace rather than a one-off chat prompt.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-[#11151E]">
              <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                01. Learn &amp; Upskill Hub
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Prioritizes skills into Now, Next, and Later horizons with estimated hours, concrete practice tasks, and an interactive 7-Day Action Plan.
              </p>
              <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Now / Next / Later sequencing · Daily Sprint Tracking
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-[#11151E]">
              <Code2 className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                02. Build &amp; Showcase Lab
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Recommends Beginner, Intermediate, and Advanced projects matched to your skill gaps. Each workspace tracks 6 milestones and hosts an AI Project Mentor.
              </p>
              <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                6-Milestone Builder · Resume &amp; README Generator
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-[#11151E]">
              <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                03. Forge Personal Career Agent
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Remembers your goals, completed tasks, milestone velocity, and weaknesses across every screen—surfacing Your Next Best Move and weekly actions.
              </p>
              <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Memory Across Sessions · My Next 7 Days Planner
              </div>
            </div>
          </div>
        </section>

        {/* Smart Personalization Proof */}
        <section
          id="personalization"
          className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-[#11151E]"
        >
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                  Smart Personalization
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  Different students get fundamentally different roadmaps
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  CareerForge AI never outputs a static template. Skills, experience, weekly hours, and target roles reshape your entire roadmap, project stack, and weekly priorities.
                </p>
              </div>
              <button
                type="button"
                onClick={onExploreDemo}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
              >
                <span>Inspect Rahul&apos;s Demo Plan</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-10 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Student Profile</th>
                    <th className="px-5 py-3.5">Target Role</th>
                    <th className="px-5 py-3.5">Primary Skill Gap</th>
                    <th className="px-5 py-3.5">First Learning Sprint</th>
                    <th className="px-5 py-3.5">Recommended Project</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-[#11151E]">
                  <tr>
                    <td className="px-5 py-4 font-medium text-slate-900 dark:text-white">
                      Rahul · B.Tech 1st Yr CS
                      <div className="mt-0.5 text-xs font-normal text-slate-500">
                        Skills: C, Basic Python
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      Software Developer
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      DSA, Git &amp; SQL Persistence
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      Arrays + Hash Maps + Git Basics
                    </td>
                    <td className="px-5 py-4 font-medium text-blue-600 dark:text-blue-400">
                      Smart Expense &amp; Anomaly Analyzer
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-4 font-medium text-slate-900 dark:text-white">
                      Ananya · B.Tech 3rd Yr ECE
                      <div className="mt-0.5 text-xs font-normal text-slate-500">
                        Skills: Python, NumPy, Statistics
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      Data / ML Engineer
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      Feature Pipelines &amp; Model Eval
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      Scikit-Learn Pipelines + SQL Joins
                    </td>
                    <td className="px-5 py-4 font-medium text-blue-600 dark:text-blue-400">
                      Campus Placement Risk Predictor API
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-4 font-medium text-slate-900 dark:text-white">
                      Kabir · 2nd Yr BCA
                      <div className="mt-0.5 text-xs font-normal text-slate-500">
                        Skills: HTML, CSS, JavaScript
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      Frontend Engineer
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      TypeScript, State &amp; Accessibility
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      React Hooks + Async API Patterns
                    </td>
                    <td className="px-5 py-4 font-medium text-blue-600 dark:text-blue-400">
                      Interactive Design System &amp; Task Board
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Showcase / Proof Preview */}
        <section id="showcase-preview" className="mx-auto max-w-[1200px] px-6 py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                <Layers className="h-4 w-4" aria-hidden="true" />
                <span>Grounded Proof Engine</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Turn finished milestones into recruiter-grade proof
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Unlike generic resume writers that hallucinate fake achievements, CareerForge AI generates project descriptions and GitHub READMEs strictly from your actual tech stack and completed milestones.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onStartOnboarding}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  <span>Build My Career Roadmap</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#11151E]">
                <div className="aspect-video w-full overflow-hidden bg-slate-900">
                  <img
                    src="/src/assets/images/project_architecture_cover_1796308988982.jpg"
                    alt="Modular software architecture nodes and pipeline visualization"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                  <div>
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Milestone-Verified Showcase Cards
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Exportable Markdown README · Resume Bullet Summary · Live &amp; Repo Links
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                    <span>Zero Fabricated Claims</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 dark:border-slate-800 dark:bg-[#0B0E14]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              CareerForge AI
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Personal Career Operating System for College Students.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={onExploreDemo}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Try Demo Student (Rahul)
            </button>
            <button
              type="button"
              onClick={onStartOnboarding}
              className="text-blue-600 hover:underline dark:text-blue-400"
            >
              Build My Career Roadmap
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
