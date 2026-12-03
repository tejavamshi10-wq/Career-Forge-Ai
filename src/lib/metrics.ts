import type { CareerWorkspaceState, ProjectItem } from '../types/career';

export function getProjectProgress(project: ProjectItem): number {
  if (!project.milestones.length) return 0;
  const completed = project.milestones.filter((m) => m.completed).length;
  return Math.round((completed / project.milestones.length) * 100);
}

export function getLearningProgress(state: CareerWorkspaceState): {
  completedCount: number;
  totalCount: number;
  percentage: number;
} {
  const totalCount = state.learningModules.length;
  const completedCount = state.learningModules.filter((m) => m.completed).length;
  const percentage = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, percentage };
}

export function getSevenDayProgress(state: CareerWorkspaceState): {
  completedCount: number;
  totalCount: number;
  percentage: number;
} {
  const totalCount = state.sevenDayPlan.length;
  const completedCount = state.sevenDayPlan.filter((d) => d.completed).length;
  const percentage = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, percentage };
}

export function getOverallProjectProgress(state: CareerWorkspaceState): {
  completedMilestones: number;
  totalMilestones: number;
  percentage: number;
} {
  const totalMilestones = state.projects.reduce((acc, p) => acc + p.milestones.length, 0);
  const completedMilestones = state.projects.reduce(
    (acc, p) => acc + p.milestones.filter((m) => m.completed).length,
    0
  );
  const percentage = totalMilestones
    ? Math.round((completedMilestones / totalMilestones) * 100)
    : 0;
  return { completedMilestones, totalMilestones, percentage };
}

export function getPortfolioStrength(state: CareerWorkspaceState): {
  score: number;
  label: 'Building' | 'Emerging' | 'Strong' | 'Recruiter Ready';
  showcaseCount: number;
} {
  const showcaseProjects = state.projects.filter(
    (p) => p.inShowcase || getProjectProgress(p) === 100
  );
  if (!showcaseProjects.length) {
    return { score: 10, label: 'Building', showcaseCount: 0 };
  }

  let points = 0;
  for (const p of showcaseProjects) {
    const pct = getProjectProgress(p);
    points += Math.round(pct * 0.45);
    if (p.githubUrl?.trim()) points += 15;
    if (p.liveDemoUrl?.trim()) points += 15;
    if (p.aiDescription?.trim()) points += 10;
    if (p.aiReadme?.trim()) points += 15;
  }
  const score = Math.min(100, Math.round(points / Math.max(1, showcaseProjects.length)));
  const label =
    score >= 80
      ? 'Recruiter Ready'
      : score >= 55
      ? 'Strong'
      : score >= 30
      ? 'Emerging'
      : 'Building';
  return { score, label, showcaseCount: showcaseProjects.length };
}

export function getDynamicReadinessScore(state: CareerWorkspaceState): number {
  const base = state.analysis.readinessScore;
  const learning = getLearningProgress(state);
  const proj = getOverallProjectProgress(state);
  const sprint = getSevenDayProgress(state);

  const bonus = Math.round(
    learning.percentage * 0.14 + proj.percentage * 0.16 + sprint.percentage * 0.06
  );
  return Math.min(98, Math.max(base, base + Math.max(0, bonus - 3)));
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}
