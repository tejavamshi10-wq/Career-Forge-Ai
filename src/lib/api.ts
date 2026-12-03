import type {
  CareerWorkspaceState,
  MentorMessage,
  ProjectItem,
  StudentProfile,
  WeeklyActionItem,
  NextBestMove,
} from '../types/career';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    let data: Partial<T & { error?: string }> = {};
    try {
      data = text ? (JSON.parse(text) as T & { error?: string }) : {};
    } catch {
      data = {};
    }
    if (!res.ok) {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }
    return data as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timed out while waiting for AI response. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function analyzeStudentProfile(
  profile: StudentProfile
): Promise<CareerWorkspaceState> {
  return postJson<CareerWorkspaceState>('/api/career/analyze', { profile });
}

export async function askProjectMentor(params: {
  profile: StudentProfile;
  project: ProjectItem;
  messages: MentorMessage[];
  question: string;
}): Promise<{ reply: string }> {
  return postJson<{ reply: string }>('/api/project/mentor', params);
}

export async function generateShowcaseAsset(params: {
  profile: StudentProfile;
  project: ProjectItem;
  type: 'description' | 'readme';
}): Promise<{ content: string }> {
  return postJson<{ content: string }>('/api/showcase/generate', params);
}

export async function askForgeAgent(params: {
  state: CareerWorkspaceState;
  question: string;
}): Promise<{ reply: string }> {
  return postJson<{ reply: string }>('/api/agent/forge', {
    ...params,
    mode: 'chat',
  });
}

export async function refreshWeeklyPlanWithForge(state: CareerWorkspaceState): Promise<{
  weeklyActions: Array<Omit<WeeklyActionItem, 'completed'>>;
  nextBestMove: NextBestMove;
  thisWeekGoal: string;
  todayAction: string;
  adjustedReadinessScore: number;
  agentNote: string;
}> {
  return postJson('/api/agent/forge', {
    state,
    mode: 'refresh_week',
  });
}

export async function sendChatbotMessage(params: {
  message: string;
  history: MentorMessage[];
  workspaceState?: CareerWorkspaceState | null;
}): Promise<{ reply: string }> {
  return postJson<{ reply: string }>('/api/chat', params);
}

export async function startDeepResearch(params: {
  query: string;
  targetRole?: string;
  skillGaps?: string[];
  previousInteractionId?: string;
}): Promise<{ interactionId: string; status: string }> {
  return postJson<{ interactionId: string; status: string }>('/api/research/start', params);
}

export async function getDeepResearchStatus(interactionId: string): Promise<{
  interactionId: string;
  status: 'in_progress' | 'completed' | 'failed';
  fullReport: string;
  citations: Array<{ title: string; url: string }>;
  steps: Array<{
    id: string;
    type: 'thought' | 'search' | 'url' | 'code' | 'output';
    label: string;
    detail?: string;
  }>;
  error?: string;
}> {
  const res = await fetch(`/api/research/${encodeURIComponent(interactionId)}`);
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : `Research request failed (${res.status})`
    );
  }
  return data as {
    interactionId: string;
    status: 'in_progress' | 'completed' | 'failed';
    fullReport: string;
    citations: Array<{ title: string; url: string }>;
    steps: Array<{
      id: string;
      type: 'thought' | 'search' | 'url' | 'code' | 'output';
      label: string;
      detail?: string;
    }>;
    error?: string;
  };
}

export async function searchSemanticMatches(params: {
  queryText?: string;
  imageBase64?: string;
  imageMimeType?: string;
  audioBase64?: string;
  audioMimeType?: string;
  candidates: Array<{
    id: string;
    kind: 'Learning Module' | 'Project Blueprint' | 'Skill Gap' | '7-Day Task';
    title: string;
    subtitle: string;
    text: string;
    targetSection: string;
    targetId?: string;
  }>;
}): Promise<{
  results: Array<{
    id: string;
    kind: 'Learning Module' | 'Project Blueprint' | 'Skill Gap' | '7-Day Task';
    title: string;
    subtitle: string;
    text: string;
    targetSection: string;
    targetId?: string;
    similarity: number;
    matchPercent: number;
  }>;
}> {
  return postJson('/api/match/search', params);
}
