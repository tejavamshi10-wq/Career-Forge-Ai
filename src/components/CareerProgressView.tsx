import { Box } from 'lucide-react';
import type { CareerWorkspaceState } from '../types/career';
import {
  getDynamicReadinessScore,
  getLearningProgress,
  getOverallProjectProgress,
  getPortfolioStrength,
} from '../lib/metrics';

interface CareerProgressViewProps {
  state: CareerWorkspaceState;
  onOpen3DAtlas?: () => void;
}

export function CareerProgressView({ state, onOpen3DAtlas }: CareerProgressViewProps) {
  const readiness = getDynamicReadinessScore(state);
  const learning = getLearningProgress(state);
  const projects = getOverallProjectProgress(state);
  const portfolio = getPortfolioStrength(state);

  // Build clean 6-axis SVG radar polygon
  const dims = state.analysis.dimensions;
  const center = 140;
  const maxR = 96;
  const count = dims.length || 6;

  const polygonPoints = dims
    .map((d, i) => {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      const r = (Math.max(10, Math.min(100, d.score)) / 100) * maxR;
      return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
    })
    .join(' ');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            AI Career Analysis · {state.profile.name}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Career Progress &amp; Readiness Diagnostics
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {state.analysis.summaryVerdict}
          </p>
        </div>

        {onOpen3DAtlas && (
          <button
            type="button"
            onClick={onOpen3DAtlas}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Box className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>Open 3D Career Atlas</span>
          </button>
        )}
      </div>

      {/* Top Metrics Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Target Role</p>
          <p className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
            {state.analysis.careerGoal}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Level: {state.analysis.currentLevel}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Live Career Readiness</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
            {readiness}%
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            Baseline: {state.analysis.readinessScore}%
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Learning Completion</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {learning.percentage}%
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {learning.completedCount} of {learning.totalCount} skills
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Milestones &amp; Portfolio</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {projects.completedMilestones}/{projects.totalMilestones}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Portfolio Strength: {portfolio.score}%
          </p>
        </div>
      </div>

      {/* 6-Axis Readiness Breakdown + Radar Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#11151E]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            6-Dimension Readiness Profile
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Balanced view across technical, tooling, and proof dimensions.
          </p>

          <div className="mt-4 flex justify-center">
            <svg
              viewBox="0 0 280 280"
              className="h-64 w-64"
              role="img"
              aria-label="6-axis career readiness radar chart"
            >
              {[25, 50, 75, 100].map((ring) => {
                const pts = dims
                  .map((_, i) => {
                    const a = (Math.PI * 2 * i) / count - Math.PI / 2;
                    const r = (ring / 100) * maxR;
                    return `${center + r * Math.cos(a)},${center + r * Math.sin(a)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={ring}
                    points={pts}
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeWidth="1"
                  />
                );
              })}

              {dims.map((d, i) => {
                const a = (Math.PI * 2 * i) / count - Math.PI / 2;
                const x2 = center + maxR * Math.cos(a);
                const y2 = center + maxR * Math.sin(a);
                const lx = center + (maxR + 22) * Math.cos(a);
                const ly = center + (maxR + 18) * Math.sin(a);
                return (
                  <g key={d.label}>
                    <line
                      x1={center}
                      y1={center}
                      x2={x2}
                      y2={y2}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeWidth="1"
                    />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-600 text-[9px] font-medium dark:fill-slate-400"
                    >
                      {d.label === 'Professional Profile' ? 'Profile' : d.label}
                    </text>
                  </g>
                );
              })}

              <polygon
                points={polygonPoints}
                fill="rgba(37, 99, 235, 0.18)"
                stroke="#2563EB"
                strokeWidth="2"
              />
            </svg>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#11151E]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Dimension Score Breakdown
          </h2>
          <div className="mt-5 space-y-4">
            {dims.map((dim) => (
              <div key={dim.label}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {dim.label}
                  </span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                    {dim.score}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${dim.score}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{dim.rationale}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Strong Areas + Skill Gaps + Priority */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#11151E]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Strong Areas
          </h2>
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {state.analysis.strongAreas.map((area, i) => (
              <li key={i} className="py-3 text-sm font-medium text-emerald-700 first:pt-0 last:pb-0 dark:text-emerald-400">
                {area}
              </li>
            ))}
          </ul>

          <h3 className="mt-6 border-t border-slate-100 pt-5 font-display text-base font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
            Top 3 Priorities First
          </h3>
          <ol className="mt-3 space-y-3">
            {state.analysis.topPriorities.map((p, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                  0{i + 1}.
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#11151E]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Identified Skill Gaps for {state.profile.targetRole}
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {state.analysis.skillGaps.map((gap, i) => (
              <div key={i} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {gap.skill}
                  </h3>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      gap.severity === 'Critical'
                        ? 'text-red-600 dark:text-red-400'
                        : gap.severity === 'High'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Severity: {gap.severity}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{gap.reason}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
