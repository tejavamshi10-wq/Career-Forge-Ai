export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type WorkspaceSection =
  | 'dashboard'
  | 'learning'
  | 'projects'
  | 'showcase'
  | 'progress'
  | 'agent'
  | 'research'
  | 'match'
  | 'voice'
  | 'profile';

export interface StudentProfile {
  id: string;
  name: string;
  educationYear: string;
  branch: string;
  careerGoal: string;
  targetRole: string;
  currentSkills: string[];
  skillLevel: SkillLevel;
  interests: string[];
  learningStyle: string;
  weeklyHours: number;
  existingProjects: string;
  githubExperience: string;
  biggestDifficulty: string;
}

export interface ReadinessDimension {
  label:
    | 'Programming'
    | 'Problem Solving'
    | 'Tools'
    | 'Projects'
    | 'Communication'
    | 'Professional Profile';
  score: number;
  rationale: string;
}

export interface SkillGapItem {
  skill: string;
  severity: 'Critical' | 'High' | 'Moderate';
  reason: string;
}

export interface LearnBuildProveChain {
  skillGap: string;
  learningStep: string;
  projectStep: string;
  proofStep: string;
}

export interface CareerAnalysis {
  careerGoal: string;
  currentLevel: SkillLevel;
  readinessScore: number;
  dimensions: ReadinessDimension[];
  strongAreas: string[];
  skillGaps: SkillGapItem[];
  topPriorities: string[];
  summaryVerdict: string;
  learnBuildProve: LearnBuildProveChain;
}

export interface LearningModule {
  id: string;
  bucket: 'Now' | 'Next' | 'Later';
  skillName: string;
  whyItMatters: string;
  currentLevel: string;
  targetLevel: string;
  estimatedHours: number;
  priority: 'High' | 'Medium' | 'Low';
  resources: string[];
  practiceTask: string;
  completed: boolean;
}

export interface DayAction {
  day: number;
  title: string;
  focusSkill: string;
  task: string;
  durationMinutes: number;
  completed: boolean;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  phase: string;
  description: string;
  deliverable: string;
  completed: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  difficulty: SkillLevel;
  whySuitable: string;
  skillsPracticed: string[];
  estimatedTime: string;
  techStack: string[];
  features: string[];
  overview: string;
  problemStatement: string;
  expectedGithubOutcome: string;
  portfolioValue: string;
  milestones: ProjectMilestone[];
  githubUrl?: string;
  liveDemoUrl?: string;
  aiDescription?: string;
  aiReadme?: string;
  inShowcase?: boolean;
}

export interface WeeklyActionItem {
  id: string;
  title: string;
  category: 'Learn' | 'Build' | 'Prove' | 'Interview';
  impact: string;
  completed: boolean;
}

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface NextBestMove {
  title: string;
  reason: string;
  targetView: WorkspaceSection;
  targetId?: string;
}

export interface CareerWorkspaceState {
  profile: StudentProfile;
  analysis: CareerAnalysis;
  learningModules: LearningModule[];
  sevenDayPlan: DayAction[];
  projects: ProjectItem[];
  weeklyActions: WeeklyActionItem[];
  nextBestMove: NextBestMove;
  thisWeekGoal: string;
  todayAction: string;
  forgeHistory: MentorMessage[];
  projectChats: Record<string, MentorMessage[]>;
  isDemo?: boolean;
  lastUpdated: string;
}

export interface ResearchCitation {
  title: string;
  url: string;
}

export interface ResearchStepEvent {
  id: string;
  type: 'thought' | 'search' | 'url' | 'code' | 'output';
  label: string;
  detail?: string;
}

export interface DeepResearchReport {
  id: string;
  interactionId: string;
  query: string;
  status: 'in_progress' | 'completed' | 'failed';
  reportMarkdown: string;
  citations: ResearchCitation[];
  steps: ResearchStepEvent[];
  error?: string;
  updatedAt: string;
}

export interface SemanticMatchCandidate {
  id: string;
  kind: 'Learning Module' | 'Project Blueprint' | 'Skill Gap' | '7-Day Task';
  title: string;
  subtitle: string;
  text: string;
  targetSection: WorkspaceSection;
  targetId?: string;
}

export interface SemanticMatchResult extends SemanticMatchCandidate {
  similarity: number;
  matchPercent: number;
}
