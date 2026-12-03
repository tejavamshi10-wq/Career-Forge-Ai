import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, type WebSocket } from 'ws';
import { GoogleGenAI, Modality, ThinkingLevel, Type } from '@google/genai';
import type {
  GenerateContentParameters,
  GenerateContentResponse,
  LiveServerMessage,
} from '@google/genai';
import type {
  CareerWorkspaceState,
  ProjectItem,
  ResearchCitation,
  ResearchStepEvent,
  SemanticMatchCandidate,
  StudentProfile,
  MentorMessage,
} from './src/types/career.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('ECONNRESET') ||
    raw.includes('ETIMEDOUT') ||
    raw.includes('fetch failed')
  );
}

function isQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateContentResilient(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, 'model'>
): Promise<GenerateContentResponse> {
  const baseConfig = params.config ?? {};
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent({
        ...params,
        model: PRIMARY_MODEL,
        config: {
          ...baseConfig,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch (err) {
      lastError = err;
      if (isQuotaError(err)) {
        // Immediately switch to fallback model without retrying primary quota-exhausted model
        break;
      }
      if (!isTransientError(err)) {
        throw err;
      }
      if (attempt === 0) {
        await sleep(800);
      }
    }
  }

  // Secondary fallback on transient high-demand or per-model quota limits
  try {
    return await ai.models.generateContent({
      ...params,
      model: FALLBACK_MODEL,
      config: baseConfig,
    });
  } catch (fallbackErr) {
    throw fallbackErr ?? lastError;
  }
}

function getApiErrorStatus(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: 'Invalid Gemini API key. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API permission denied. Please verify your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Free-tier Gemini API quota has been reached for today. To continue generating custom plans, select a billing-enabled API key in Settings > Secrets, or explore Demo Mode (Rahul) right away.',
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message:
        'AI models are experiencing a temporary spike in demand. Please click Retry in a few seconds.',
    };
  }
  return { status: 502, message: 'Unable to complete AI analysis right now. Please try again.' };
}

function parseSafeJson<T>(text: string | undefined, context: string): T {
  if (!text) {
    throw new Error(`Empty response from Gemini while ${context}.`);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    const cleaned = text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  }
}

function summarizeWorkspaceForPrompt(state: CareerWorkspaceState): string {
  const completedModules = state.learningModules.filter((m) => m.completed).map((m) => m.skillName);
  const pendingModules = state.learningModules
    .filter((m) => !m.completed)
    .map((m) => `${m.skillName} (${m.bucket}, priority: ${m.priority})`);

  const completedDays = state.sevenDayPlan.filter((d) => d.completed).length;
  const projectSummaries = state.projects.map((p) => {
    const done = p.milestones.filter((m) => m.completed).length;
    const total = p.milestones.length;
    const nextMilestone = p.milestones.find((m) => !m.completed)?.title ?? 'All milestones completed';
    return `- "${p.title}" (${p.difficulty}, ${done}/${total} milestones done, next: ${nextMilestone}, stack: ${p.techStack.join(', ')}, inShowcase: ${Boolean(p.inShowcase)}, githubUrl: ${p.githubUrl || 'none'})`;
  });

  const weeklyDone = state.weeklyActions.filter((w) => w.completed).map((w) => w.title);
  const weeklyPending = state.weeklyActions.filter((w) => !w.completed).map((w) => w.title);

  return `
STUDENT PROFILE:
- Name: ${state.profile.name}
- Education: ${state.profile.educationYear} — ${state.profile.branch}
- Target Role: ${state.profile.targetRole}
- Goal: ${state.profile.careerGoal}
- Current Level: ${state.analysis.currentLevel}
- Career Readiness Score: ${state.analysis.readinessScore}%
- Existing Skills: ${state.profile.currentSkills.join(', ') || 'None specified'}
- Weekly Hours Available: ${state.profile.weeklyHours} hrs/week
- Biggest Difficulty: ${state.profile.biggestDifficulty}
- Strong Areas: ${state.analysis.strongAreas.join(', ')}
- Skill Gaps: ${state.analysis.skillGaps.map((g) => `${g.skill} (${g.severity})`).join(', ')}
- Top 3 Priorities: ${state.analysis.topPriorities.join(' | ')}

LEARNING PROGRESS:
- Completed Modules: ${completedModules.join(', ') || 'None yet'}
- Remaining Modules: ${pendingModules.join(', ') || 'All completed'}
- 7-Day Action Plan Progress: ${completedDays}/${state.sevenDayPlan.length} days complete

PROJECTS & MILESTONES:
${projectSummaries.join('\n')}

WEEKLY ACTIONS (MY NEXT 7 DAYS):
- Completed this week: ${weeklyDone.join(', ') || 'None yet'}
- Remaining this week: ${weeklyPending.join(', ') || 'All complete'}

CURRENT NEXT BEST MOVE:
- ${state.nextBestMove.title} (${state.nextBestMove.reason})
`.trim();
}

const app = express();
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, model: PRIMARY_MODEL, fallbackModel: FALLBACK_MODEL });
});

app.post('/api/career/analyze', async (req, res) => {
  try {
    const profile = req.body?.profile as StudentProfile | undefined;
    if (!profile || !profile.name?.trim() || !profile.targetRole?.trim()) {
      return res.status(400).json({ error: 'Student name and target role are required.' });
    }

    const ai = getGeminiClient();

    const prompt = `
Analyze this college student's profile and build a complete, deeply personalized CareerOS plan for them.

Student Profile:
- Name: ${profile.name}
- Education / Year: ${profile.educationYear}
- Degree / Branch: ${profile.branch}
- Career Goal: ${profile.careerGoal}
- Target Role: ${profile.targetRole}
- Current Technical Skills: ${profile.currentSkills.join(', ') || 'Beginner / none listed'}
- Current Skill Level: ${profile.skillLevel}
- Interests: ${profile.interests.join(', ') || 'General technology'}
- Preferred Learning Style: ${profile.learningStyle}
- Weekly Time Available: ${profile.weeklyHours} hours/week
- Existing Projects: ${profile.existingProjects || 'None yet'}
- GitHub Experience: ${profile.githubExperience}
- Biggest Career Difficulty: ${profile.biggestDifficulty}

CRITICAL RULES:
1. Personalize EVERY single recommendation to ${profile.name}'s exact target role (${profile.targetRole}), current skills (${profile.currentSkills.join(', ')}), branch (${profile.branch}), and biggest difficulty (${profile.biggestDifficulty}).
2. NEVER give generic advice like "learn coding" or "build a portfolio". Give concrete, specific reasoning, e.g., "Your next priority should be DSA fundamentals because your target Software Developer role requires stronger problem-solving ability."
3. Do NOT fabricate real-world job openings, company names, fake course URLs, fake certificates, or fake statistics. For resources, list concrete topic guides, official documentation names, or practice formats (labeled as AI-suggested study topics).
4. Create exactly 6 readiness dimensions: Programming, Problem Solving, Tools, Projects, Communication, Professional Profile.
5. Create 6-8 Learning Modules distributed across "Now", "Next", and "Later" buckets.
6. Create a 7-Day Action Plan (Day 1 to Day 7) tailored to their weekly time (${profile.weeklyHours} hrs/week).
7. Recommend 3 portfolio-grade projects: 1 Beginner, 1 Intermediate, 1 Advanced — directly demonstrating skills required for ${profile.targetRole}. Each project MUST have 6 concrete milestones in this exact phase progression: Setup, Core functionality, Database/API (or Core Architecture/Model if non-DB), Testing, Deployment, Documentation.
8. Create a clear "learnBuildProve" chain connecting their #1 skill gap -> exact learning focus -> flagship project -> concrete GitHub/portfolio proof artifact.
9. Create 4 prioritized weekly actions for "MY NEXT 7 DAYS" and ONE crystal-clear "nextBestMove" that identifies the highest-impact single action right now.
`;

    const response = await generateContentResilient(ai, {
      contents: prompt,
      config: {
        systemInstruction:
          'You are CareerForge AI, an expert technical career architect for college students. Return strictly valid JSON matching the requested schema. Every recommendation must be hyper-specific to the student profile.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: {
              type: Type.OBJECT,
              properties: {
                careerGoal: { type: Type.STRING },
                currentLevel: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
                readinessScore: { type: Type.INTEGER },
                dimensions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: {
                        type: Type.STRING,
                        enum: [
                          'Programming',
                          'Problem Solving',
                          'Tools',
                          'Projects',
                          'Communication',
                          'Professional Profile',
                        ],
                      },
                      score: { type: Type.INTEGER },
                      rationale: { type: Type.STRING },
                    },
                    required: ['label', 'score', 'rationale'],
                  },
                },
                strongAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
                skillGaps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      skill: { type: Type.STRING },
                      severity: { type: Type.STRING, enum: ['Critical', 'High', 'Moderate'] },
                      reason: { type: Type.STRING },
                    },
                    required: ['skill', 'severity', 'reason'],
                  },
                },
                topPriorities: { type: Type.ARRAY, items: { type: Type.STRING } },
                summaryVerdict: { type: Type.STRING },
                learnBuildProve: {
                  type: Type.OBJECT,
                  properties: {
                    skillGap: { type: Type.STRING },
                    learningStep: { type: Type.STRING },
                    projectStep: { type: Type.STRING },
                    proofStep: { type: Type.STRING },
                  },
                  required: ['skillGap', 'learningStep', 'projectStep', 'proofStep'],
                },
              },
              required: [
                'careerGoal',
                'currentLevel',
                'readinessScore',
                'dimensions',
                'strongAreas',
                'skillGaps',
                'topPriorities',
                'summaryVerdict',
                'learnBuildProve',
              ],
            },
            learningModules: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  bucket: { type: Type.STRING, enum: ['Now', 'Next', 'Later'] },
                  skillName: { type: Type.STRING },
                  whyItMatters: { type: Type.STRING },
                  currentLevel: { type: Type.STRING },
                  targetLevel: { type: Type.STRING },
                  estimatedHours: { type: Type.INTEGER },
                  priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
                  resources: { type: Type.ARRAY, items: { type: Type.STRING } },
                  practiceTask: { type: Type.STRING },
                },
                required: [
                  'id',
                  'bucket',
                  'skillName',
                  'whyItMatters',
                  'currentLevel',
                  'targetLevel',
                  'estimatedHours',
                  'priority',
                  'resources',
                  'practiceTask',
                ],
              },
            },
            sevenDayPlan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  focusSkill: { type: Type.STRING },
                  task: { type: Type.STRING },
                  durationMinutes: { type: Type.INTEGER },
                },
                required: ['day', 'title', 'focusSkill', 'task', 'durationMinutes'],
              },
            },
            projects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  difficulty: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
                  whySuitable: { type: Type.STRING },
                  skillsPracticed: { type: Type.ARRAY, items: { type: Type.STRING } },
                  estimatedTime: { type: Type.STRING },
                  techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
                  features: { type: Type.ARRAY, items: { type: Type.STRING } },
                  overview: { type: Type.STRING },
                  problemStatement: { type: Type.STRING },
                  expectedGithubOutcome: { type: Type.STRING },
                  portfolioValue: { type: Type.STRING },
                  milestones: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING },
                        phase: { type: Type.STRING },
                        description: { type: Type.STRING },
                        deliverable: { type: Type.STRING },
                      },
                      required: ['id', 'title', 'phase', 'description', 'deliverable'],
                    },
                  },
                },
                required: [
                  'id',
                  'title',
                  'difficulty',
                  'whySuitable',
                  'skillsPracticed',
                  'estimatedTime',
                  'techStack',
                  'features',
                  'overview',
                  'problemStatement',
                  'expectedGithubOutcome',
                  'portfolioValue',
                  'milestones',
                ],
              },
            },
            weeklyActions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  category: { type: Type.STRING, enum: ['Learn', 'Build', 'Prove', 'Interview'] },
                  impact: { type: Type.STRING },
                },
                required: ['id', 'title', 'category', 'impact'],
              },
            },
            nextBestMove: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                reason: { type: Type.STRING },
                targetView: { type: Type.STRING, enum: ['learning', 'projects', 'showcase', 'agent'] },
              },
              required: ['title', 'reason', 'targetView'],
            },
            thisWeekGoal: { type: Type.STRING },
            todayAction: { type: Type.STRING },
          },
          required: [
            'analysis',
            'learningModules',
            'sevenDayPlan',
            'projects',
            'weeklyActions',
            'nextBestMove',
            'thisWeekGoal',
            'todayAction',
          ],
        },
      },
    });

    const parsed = parseSafeJson<Omit<CareerWorkspaceState, 'profile' | 'forgeHistory' | 'projectChats' | 'lastUpdated'>>(
      response.text,
      'analyzing student career profile'
    );

    const normalizedState: CareerWorkspaceState = {
      profile,
      analysis: {
        careerGoal: parsed.analysis?.careerGoal || profile.targetRole,
        currentLevel: parsed.analysis?.currentLevel || profile.skillLevel,
        readinessScore: Number(parsed.analysis?.readinessScore) || 35,
        dimensions: parsed.analysis?.dimensions || [],
        strongAreas: parsed.analysis?.strongAreas || [],
        skillGaps: parsed.analysis?.skillGaps || [],
        topPriorities: parsed.analysis?.topPriorities || [],
        summaryVerdict: parsed.analysis?.summaryVerdict || '',
        learnBuildProve: parsed.analysis?.learnBuildProve || {
          skillGap: 'Core Foundations',
          learningStep: 'Focused Skill Practice',
          projectStep: 'Portfolio Project Build',
          proofStep: 'GitHub Repository & README',
        },
      },
      learningModules: (parsed.learningModules || []).map((m, idx) => ({
        ...m,
        id: m.id || `mod-${idx + 1}`,
        resources: Array.isArray(m.resources) ? m.resources : [],
        completed: false,
      })),
      sevenDayPlan: (parsed.sevenDayPlan || []).map((d, idx) => ({
        ...d,
        day: d.day || idx + 1,
        completed: false,
      })),
      projects: (parsed.projects || []).map((p, idx) => ({
        ...p,
        id: p.id || `proj-${idx + 1}`,
        skillsPracticed: Array.isArray(p.skillsPracticed) ? p.skillsPracticed : [],
        techStack: Array.isArray(p.techStack) ? p.techStack : [],
        features: Array.isArray(p.features) ? p.features : [],
        milestones: (p.milestones || []).map((ms, mIdx) => ({
          ...ms,
          id: ms.id || `ms-${idx + 1}-${mIdx + 1}`,
          completed: false,
        })),
        inShowcase: idx === 0,
      })),
      weeklyActions: (parsed.weeklyActions || []).map((w, idx) => ({
        ...w,
        id: w.id || `wa-${idx + 1}`,
        completed: false,
      })),
      nextBestMove: {
        title: parsed.nextBestMove?.title || 'Start your first Now learning module',
        reason: parsed.nextBestMove?.reason || 'Builds momentum toward your target role.',
        targetView: parsed.nextBestMove?.targetView || 'learning',
        targetId:
          parsed.nextBestMove?.targetView === 'projects'
            ? parsed.projects?.[0]?.id || 'proj-1'
            : undefined,
      },
      thisWeekGoal: parsed.thisWeekGoal || `Build core momentum toward ${profile.targetRole}.`,
      todayAction: parsed.todayAction || 'Complete Day 1 of your 7-Day Action Plan.',
      forgeHistory: [
        {
          id: 'forge-welcome',
          role: 'assistant',
          content: `Welcome to CareerForge AI, ${profile.name}. I analyzed your ${profile.educationYear} ${profile.branch} background against ${profile.targetRole} requirements. Your current readiness is ${Number(parsed.analysis?.readinessScore) || 35}%, and your highest-leverage next move is: ${parsed.nextBestMove?.title || 'your Day 1 Action Plan'}. Ask me anytime what to do today, what skill to prioritize, or which milestone to tackle next.`,
          timestamp: new Date().toISOString(),
        },
      ],
      projectChats: {},
      isDemo: false,
      lastUpdated: new Date().toISOString(),
    };

    return res.json(normalizedState);
  } catch (err) {
    const { status, message } = getApiErrorStatus(err);
    return res.status(status).json({ error: message });
  }
});

app.post('/api/project/mentor', async (req, res) => {
  try {
    const {
      profile,
      project,
      messages,
      question,
    } = req.body as {
      profile?: StudentProfile;
      project?: ProjectItem;
      messages?: MentorMessage[];
      question?: string;
    };

    if (!profile || !project || !question?.trim()) {
      return res.status(400).json({ error: 'Profile, project context, and question are required.' });
    }

    const ai = getGeminiClient();

    const completedMilestones = project.milestones.filter((m) => m.completed).map((m) => m.title);
    const pendingMilestones = project.milestones.filter((m) => !m.completed);
    const nextMilestone = pendingMilestones[0];

    const systemInstruction = `You are the CareerForge AI Project Mentor inside the student's active project workspace.
Student: ${profile.name} (${profile.educationYear}, ${profile.branch}, Level: ${profile.skillLevel}, Target Role: ${profile.targetRole}).
Current Project: "${project.title}" (${project.difficulty})
Overview: ${project.overview}
Problem Statement: ${project.problemStatement}
Tech Stack: ${project.techStack.join(', ')}
Planned Features: ${project.features.join('; ')}
Completed Milestones (${completedMilestones.length}/${project.milestones.length}): ${completedMilestones.join(', ') || 'None yet'}
Next Milestone: ${nextMilestone ? `${nextMilestone.title} — ${nextMilestone.description} (Deliverable: ${nextMilestone.deliverable})` : 'All milestones completed! Focus on polish, tests, and Showcase README.'}

Give practical, concrete, step-by-step engineering guidance grounded strictly in this project's stack and current milestone state. Keep answers structured with crisp steps and actionable code/architecture tips when helpful. Never fabricate external URLs or courses.`;

    const recentHistory = (messages || [])
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Student' : 'Mentor'}: ${m.content}`)
      .join('\n\n');

    const prompt = recentHistory
      ? `Previous conversation:\n${recentHistory}\n\nStudent's new question:\n${question}`
      : question;

    const response = await generateContentResilient(ai, {
      contents: prompt,
      config: { systemInstruction },
    });

    return res.json({ reply: response.text || 'I could not generate a response. Please try again.' });
  } catch (err) {
    const { status, message } = getApiErrorStatus(err);
    return res.status(status).json({ error: message });
  }
});

app.post('/api/showcase/generate', async (req, res) => {
  try {
    const { profile, project, type } = req.body as {
      profile?: StudentProfile;
      project?: ProjectItem;
      type?: 'description' | 'readme';
    };

    if (!profile || !project || (type !== 'description' && type !== 'readme')) {
      return res.status(400).json({ error: 'Profile, project, and generation type are required.' });
    }

    const ai = getGeminiClient();
    const completedMilestones = project.milestones.filter((m) => m.completed);
    const pendingMilestones = project.milestones.filter((m) => !m.completed);

    const groundingContext = `
Project Title: ${project.title}
Target Role Context: ${profile.targetRole} (built by ${profile.name}, ${profile.educationYear} ${profile.branch})
Difficulty: ${project.difficulty}
Overview: ${project.overview}
Problem Statement: ${project.problemStatement}
Technology Stack: ${project.techStack.join(', ')}
Planned Features: ${project.features.join(' | ')}
Skills Demonstrated: ${project.skillsPracticed.join(', ')}
Completed Milestones (${completedMilestones.length}/${project.milestones.length}):
${completedMilestones.map((m) => `- ${m.title}: ${m.deliverable}`).join('\n') || '- None marked complete yet (project in initial planning/setup stage)'}
Remaining/Planned Milestones:
${pendingMilestones.map((m) => `- ${m.title}: ${m.deliverable}`).join('\n') || '- None (all milestones complete)'}
GitHub URL: ${project.githubUrl || 'Not linked yet'}
Live Demo URL: ${project.liveDemoUrl || 'Not deployed yet'}
`;

    const instruction =
      type === 'description'
        ? `Write a sharp, recruiter-ready Resume & Portfolio Project Description (3 concise bullet points + 2-sentence summary) strictly based ONLY on the provided project details and COMPLETED milestones. If some milestones are still pending, describe completed work as implemented and remaining scope accurately as in-progress/planned without fabricating metrics or pretending unbuilt features are finished.`
        : `Write a clean, structured, competition-grade GitHub README.md strictly grounded in the provided project details and actual milestone completion status. Include: Title & concise tagline, Problem Statement, Tech Stack, Features (clearly distinguishing Implemented vs Planned if milestones remain incomplete), Architecture/Setup instructions matching the tech stack, and Milestones Checklist. Do NOT invent fake metrics, fake contributors, or features not listed.`;

    const response = await generateContentResilient(ai, {
      contents: `${instruction}\n\nPROJECT DATA:\n${groundingContext}`,
      config: {
        systemInstruction:
          'You are a technical portfolio editor. Never invent uncompleted features, fake percentages, or fake URLs. Base every sentence strictly on the supplied project state.',
      },
    });

    return res.json({ content: response.text || '' });
  } catch (err) {
    const { status, message } = getApiErrorStatus(err);
    return res.status(status).json({ error: message });
  }
});

app.post('/api/agent/forge', async (req, res) => {
  try {
    const { state, question, mode } = req.body as {
      state?: CareerWorkspaceState;
      question?: string;
      mode?: 'chat' | 'refresh_week';
    };

    if (!state || !state.profile) {
      return res.status(400).json({ error: 'Workspace state is required.' });
    }

    const ai = getGeminiClient();
    const snapshot = summarizeWorkspaceForPrompt(state);

    if (mode === 'refresh_week') {
      const response = await generateContentResilient(ai, {
        contents: `Based on this student's LIVE progress snapshot, generate an updated "MY NEXT 7 DAYS" list (4 high-value actions), updated "nextBestMove", updated "thisWeekGoal", and updated "todayAction", plus a recalibrated readiness score if they completed tasks/milestones.\n\n${snapshot}`,
        config: {
          systemInstruction:
            'You are Forge, the persistent Personal AI Career Agent in CareerForge AI. Prioritize actions directly from the student’s incomplete learning modules, next uncompleted project milestones, and showcase gaps.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              weeklyActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    category: { type: Type.STRING, enum: ['Learn', 'Build', 'Prove', 'Interview'] },
                    impact: { type: Type.STRING },
                  },
                  required: ['id', 'title', 'category', 'impact'],
                },
              },
              nextBestMove: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  targetView: { type: Type.STRING, enum: ['learning', 'projects', 'showcase', 'agent'] },
                },
                required: ['title', 'reason', 'targetView'],
              },
              thisWeekGoal: { type: Type.STRING },
              todayAction: { type: Type.STRING },
              adjustedReadinessScore: { type: Type.INTEGER },
              agentNote: { type: Type.STRING },
            },
            required: [
              'weeklyActions',
              'nextBestMove',
              'thisWeekGoal',
              'todayAction',
              'adjustedReadinessScore',
              'agentNote',
            ],
          },
        },
      });

      const parsed = parseSafeJson<{
        weeklyActions: Array<{ id: string; title: string; category: 'Learn' | 'Build' | 'Prove' | 'Interview'; impact: string }>;
        nextBestMove: CareerWorkspaceState['nextBestMove'];
        thisWeekGoal: string;
        todayAction: string;
        adjustedReadinessScore: number;
        agentNote: string;
      }>(response.text, 'refreshing weekly plan');

      return res.json(parsed);
    }

    if (!question?.trim()) {
      return res.status(400).json({ error: 'Question is required for Forge chat.' });
    }

    const recentChat = (state.forgeHistory || [])
      .slice(-8)
      .map((m) => `${m.role === 'user' ? state.profile.name : 'Forge'}: ${m.content}`)
      .join('\n\n');

    const response = await generateContentResilient(ai, {
      contents: `${snapshot}\n\nRECENT CONVERSATION:\n${recentChat || 'None'}\n\nSTUDENT QUESTION:\n${question}`,
      config: {
        systemInstruction: `You are Forge, ${state.profile.name}'s persistent Personal AI Career Agent inside CareerForge AI.
You remember their exact goal (${state.profile.targetRole}), current skills, skill gaps, learning module completion, 7-day plan progress, project milestones, and portfolio status.
Always reference their REAL live progress from the snapshot above (name specific incomplete modules, specific next milestones, or specific skill gaps). Be concise, decisive, encouraging, and action-oriented—never generic. Never fabricate real-world companies, internships, or external URLs.`,
      },
    });

    return res.json({ reply: response.text || 'Unable to generate guidance right now.' });
  } catch (err) {
    const { status, message } = getApiErrorStatus(err);
    return res.status(status).json({ error: message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history, workspaceState } = req.body as {
      message?: string;
      history?: MentorMessage[];
      workspaceState?: CareerWorkspaceState | null;
    };

    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const ai = getGeminiClient();

    const contextBlock = workspaceState
      ? `ACTIVE STUDENT CAREER CONTEXT:\n${summarizeWorkspaceForPrompt(workspaceState)}`
      : 'No active student roadmap loaded yet (visitor is browsing landing/onboarding).';

    const recentChat = (history || [])
      .slice(-10)
      .map((m) => `${m.role === 'user' ? 'Student' : 'Gemini Assistant'}: ${m.content}`)
      .join('\n\n');

    const response = await generateContentResilient(ai, {
      contents: `${contextBlock}\n\nCONVERSATION HISTORY:\n${recentChat || 'None'}\n\nUSER MESSAGE:\n${message.trim()}`,
      config: {
        systemInstruction:
          'You are the CareerForge AI Gemini Assistant. Help college students with career planning, DSA concepts, coding debugging, project architecture, interview prep, and navigating CareerForge AI (Learn -> Build -> Prove). Be clear, practical, structured, and concise. Never invent fake job listings, fake companies, or fake URLs.',
      },
    });

    return res.json({ reply: response.text || 'I could not generate a response. Please try again.' });
  } catch (err) {
    const { status, message } = getApiErrorStatus(err);
    return res.status(status).json({ error: message });
  }
});

function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function extractCitationsAndSteps(rawSteps: unknown[]): {
  fullReport: string;
  citations: ResearchCitation[];
  steps: ResearchStepEvent[];
} {
  let fullReport = '';
  const citationMap = new Map<string, ResearchCitation>();
  const steps: ResearchStepEvent[] = [];

  for (let idx = 0; idx < rawSteps.length; idx++) {
    const step = rawSteps[idx] as Record<string, unknown>;
    const type = typeof step?.type === 'string' ? step.type : '';

    if (type === 'model_output') {
      const contentArr = Array.isArray(step.content)
        ? (step.content as Array<Record<string, unknown>>)
        : [];
      let stepText = '';
      for (const item of contentArr) {
        if (item?.type === 'text' && typeof item.text === 'string') {
          stepText += item.text;
        }
      }
      if (stepText) {
        fullReport += stepText;
        steps.push({
          id: `step-${idx}`,
          type: 'output',
          label: 'Synthesized findings section',
          detail: stepText.slice(0, 180).trim(),
        });
      }
    } else if (type === 'thought') {
      const summaryArr = Array.isArray(step.summary)
        ? (step.summary as Array<Record<string, unknown>>)
        : [];
      const summaryText = summaryArr
        .map((c) => (typeof c?.text === 'string' ? c.text : ''))
        .join('')
        .trim();
      if (summaryText) {
        steps.push({
          id: `step-${idx}`,
          type: 'thought',
          label: 'Research reasoning',
          detail: summaryText.slice(0, 260),
        });
      }
    } else if (type === 'google_search_call') {
      const queries = Array.isArray(step.queries)
        ? (step.queries as unknown[]).filter((q): q is string => typeof q === 'string')
        : [];
      steps.push({
        id: `step-${idx}`,
        type: 'search',
        label: 'Web search query',
        detail: queries.join(' · ') || 'Searching web sources',
      });
    } else if (type === 'google_search_result' || type === 'url_context_result') {
      const candidates: Array<Record<string, unknown>> = [];
      if (Array.isArray(step.results)) {
        candidates.push(...(step.results as Array<Record<string, unknown>>));
      }
      if (Array.isArray(step.urls)) {
        for (const u of step.urls as unknown[]) {
          if (typeof u === 'string') candidates.push({ url: u, title: u });
          else if (u && typeof u === 'object') candidates.push(u as Record<string, unknown>);
        }
      }
      for (const item of candidates) {
        const safeUrl = sanitizeHttpUrl(item.url || item.uri);
        if (safeUrl && !citationMap.has(safeUrl)) {
          const title =
            typeof item.title === 'string' && item.title.trim()
              ? item.title.trim()
              : safeUrl;
          citationMap.set(safeUrl, { title: title.slice(0, 180), url: safeUrl });
        }
      }
      steps.push({
        id: `step-${idx}`,
        type: 'url',
        label: type === 'google_search_result' ? 'Reviewed search sources' : 'Read external source',
        detail: `${candidates.length || 1} reference source(s)`,
      });
    } else if (type === 'url_context_call') {
      const urls = Array.isArray(step.urls)
        ? (step.urls as unknown[]).filter((u): u is string => typeof u === 'string')
        : [];
      steps.push({
        id: `step-${idx}`,
        type: 'url',
        label: 'Inspecting reference URL',
        detail: urls.slice(0, 2).join(', '),
      });
    } else if (type === 'code_execution_call' || type === 'code_execution_result') {
      steps.push({
        id: `step-${idx}`,
        type: 'code',
        label: 'Executed analytical check',
      });
    }
  }

  // Also parse markdown links in the final report for clean clickable references
  const linkRegex = /\[([^\]]{1,140})\]\((https?:\/\/[^\s)]+)\)/g;
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(fullReport)) !== null) {
    const safeUrl = sanitizeHttpUrl(match[2]);
    if (safeUrl && !citationMap.has(safeUrl)) {
      citationMap.set(safeUrl, { title: match[1].trim(), url: safeUrl });
    }
  }

  return {
    fullReport,
    citations: Array.from(citationMap.values()).slice(0, 40),
    steps,
  };
}

app.post('/api/research/start', async (req, res) => {
  try {
    const { query, targetRole, skillGaps, previousInteractionId } = req.body as {
      query?: string;
      targetRole?: string;
      skillGaps?: string[];
      previousInteractionId?: string;
    };

    if (!query || typeof query !== 'string' || !query.trim() || query.length > 1000) {
      return res.status(400).json({ error: 'A valid research question (1-1000 chars) is required.' });
    }

    const ai = getGeminiClient();

    const contextHeader = targetRole
      ? `Student Target Role: ${targetRole}${skillGaps?.length ? ` | Current Skill Gaps: ${skillGaps.slice(0, 5).join(', ')}` : ''}\n\n`
      : '';

    const fullInput = `${contextHeader}Research Task: ${query.trim()}

Format the output as an actionable, well-structured career & technical intelligence brief with:
1. Executive Summary
2. Key Industry Benchmarks & Concrete Findings (cite real, verified public sources)
3. Practical Action Checklist tailored for a college student`;

    const interaction = await ai.interactions.create({
      agent: 'deep-research-preview-04-2026',
      input: fullInput,
      background: true,
      agent_config: {
        type: 'deep-research',
        thinking_summaries: 'auto',
      },
      ...(previousInteractionId && /^[a-zA-Z0-9_\-]{1,200}$/.test(previousInteractionId)
        ? { previous_interaction_id: previousInteractionId }
        : {}),
    });

    return res.json({
      interactionId: interaction.id,
      status: interaction.status,
    });
  } catch (err) {
    const { status, message } = getApiErrorStatus(err);
    return res.status(status).json({ error: message });
  }
});

app.get('/api/research/:id', async (req, res) => {
  try {
    const interactionId = req.params.id;
    if (!interactionId || !/^[a-zA-Z0-9_\-]{1,200}$/.test(interactionId)) {
      return res.status(400).json({ error: 'Invalid interaction ID.' });
    }

    const ai = getGeminiClient();
    const result = await ai.interactions.get(interactionId);
    const rawSteps = Array.isArray(result.steps) ? result.steps : [];
    const { fullReport, citations, steps } = extractCitationsAndSteps(rawSteps);

    const rawErr =
      (result as unknown as { errors?: unknown; error?: unknown }).errors ??
      (result as unknown as { error?: unknown }).error;
    const errorMessage = Array.isArray(rawErr)
      ? rawErr.map((e) => (typeof e === 'string' ? e : JSON.stringify(e))).join('; ')
      : rawErr
      ? String(rawErr)
      : undefined;

    return res.json({
      interactionId: result.id,
      status: result.status,
      fullReport,
      citations,
      steps,
      error: errorMessage,
    });
  } catch (err) {
    const { status, message } = getApiErrorStatus(err);
    return res.status(status).json({ error: message });
  }
});

const embeddingCache = new Map<string, number[]>();

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
]);

app.post('/api/match/search', async (req, res) => {
  try {
    const { queryText, imageBase64, imageMimeType, audioBase64, audioMimeType, candidates } =
      req.body as {
        queryText?: string;
        imageBase64?: string;
        imageMimeType?: string;
        audioBase64?: string;
        audioMimeType?: string;
        candidates?: SemanticMatchCandidate[];
      };

    if (!Array.isArray(candidates) || candidates.length === 0 || candidates.length > 60) {
      return res.status(400).json({ error: 'Provide between 1 and 60 candidate items to rank.' });
    }

    const hasText = typeof queryText === 'string' && queryText.trim().length > 0;
    const hasImage =
      typeof imageBase64 === 'string' &&
      imageBase64.length > 0 &&
      typeof imageMimeType === 'string' &&
      ALLOWED_IMAGE_MIMES.has(imageMimeType);
    const hasAudio =
      typeof audioBase64 === 'string' &&
      audioBase64.length > 0 &&
      typeof audioMimeType === 'string' &&
      ALLOWED_AUDIO_MIMES.has(audioMimeType);

    if (!hasText && !hasImage && !hasAudio) {
      return res.status(400).json({
        error: 'Provide a search query, a supported PNG/JPEG/WebP image, or an audio clip.',
      });
    }

    const ai = getGeminiClient();

    const queryParts: Array<{ text?: string; inlineData?: { data: string; mimeType: string } }> = [];
    if (hasText && queryText) {
      queryParts.push({ text: queryText.trim().slice(0, 1500) });
    }
    if (hasImage && imageBase64 && imageMimeType) {
      queryParts.push({ inlineData: { data: imageBase64, mimeType: imageMimeType } });
    }
    if (hasAudio && audioBase64 && audioMimeType) {
      queryParts.push({ inlineData: { data: audioBase64, mimeType: audioMimeType } });
    }

    const queryEmbedRes = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: [{ role: 'user', parts: queryParts }],
    });

    const queryVec = queryEmbedRes.embeddings?.[0]?.values;
    if (!queryVec || queryVec.length === 0) {
      throw new Error('Failed to generate query embedding.');
    }

    const uncached = candidates.filter((c) => !embeddingCache.has(`${c.id}:${c.text}`));
    if (uncached.length > 0) {
      const batchTexts = uncached.map((c) => c.text.slice(0, 2000));
      const batchRes = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: batchTexts,
      });

      if (batchRes.embeddings && batchRes.embeddings.length === uncached.length) {
        uncached.forEach((c, idx) => {
          const vec = batchRes.embeddings?.[idx]?.values;
          if (vec && vec.length > 0) {
            if (embeddingCache.size > 300) {
              embeddingCache.clear();
            }
            embeddingCache.set(`${c.id}:${c.text}`, vec);
          }
        });
      } else {
        for (const c of uncached) {
          const singleRes = await ai.models.embedContent({
            model: 'gemini-embedding-2',
            contents: c.text.slice(0, 2000),
          });
          const vec = singleRes.embeddings?.[0]?.values;
          if (vec && vec.length > 0) {
            embeddingCache.set(`${c.id}:${c.text}`, vec);
          }
        }
      }
    }

    const ranked = candidates
      .map((candidate) => {
        const vec = embeddingCache.get(`${candidate.id}:${candidate.text}`) || [];
        const sim = cosineSimilarity(queryVec, vec);
        const matchPercent = Math.max(0, Math.min(100, Math.round(sim * 100)));
        return {
          ...candidate,
          similarity: Number(sim.toFixed(4)),
          matchPercent,
        };
      })
      .sort((a, b) => b.similarity - a.similarity);

    return res.json({ results: ranked });
  } catch (err) {
    const { status, message } = getApiErrorStatus(err);
    return res.status(status).json({ error: message });
  }
});

const ALLOWED_VOICES = new Set(['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir']);

function attachLiveVoiceBridge(server: http.Server) {
  const wss = new WebSocketServer({ server, path: '/ws/live' });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isClosing = false;

    const sendJson = (payload: unknown) => {
      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on('message', async (rawData) => {
      try {
        const parsed = JSON.parse(rawData.toString()) as {
          type?: string;
          voiceName?: string;
          mode?: 'mentor' | 'interview';
          studentContext?: string;
          data?: string;
          text?: string;
        };

        if (parsed.type === 'start') {
          if (liveSession) {
            liveSession.close();
            liveSession = null;
          }

          const ai = getGeminiClient();
          const voiceName =
            parsed.voiceName && ALLOWED_VOICES.has(parsed.voiceName)
              ? parsed.voiceName
              : 'Zephyr';

          const modeInstruction =
            parsed.mode === 'interview'
              ? 'Conduct a realistic, supportive technical & behavioral mock interview for their target role. Ask one crisp question at a time, listen carefully, and give concrete feedback on their answer.'
              : 'Act as Forge, an encouraging real-time career coach. Answer concisely in natural spoken cadence, reference their skill gaps and active project milestones, and always suggest a clear next step.';

          const systemInstruction = `You are Forge, the live voice career mentor inside CareerForge AI.
${modeInstruction}
${parsed.studentContext ? `\nSTUDENT CONTEXT:\n${parsed.studentContext.slice(0, 2000)}` : ''}`;

          liveSession = await ai.live.connect({
            model: 'gemini-3.8-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName } },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                sendJson({ type: 'ready' });
              },
              onmessage: (message: LiveServerMessage) => {
                const content = message.serverContent;
                if (content?.inputTranscription?.text) {
                  sendJson({ type: 'input_transcript', text: content.inputTranscription.text });
                }
                if (content?.outputTranscription?.text) {
                  sendJson({ type: 'output_transcript', text: content.outputTranscription.text });
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendJson({ type: 'audio', data: part.inlineData.data });
                  }
                }
                if (content?.interrupted) {
                  sendJson({ type: 'interrupted' });
                }
                if (content?.turnComplete) {
                  sendJson({ type: 'turn_complete' });
                }
              },
              onerror: (err: unknown) => {
                const { message } = getApiErrorStatus(err);
                sendJson({ type: 'error', error: message });
              },
              onclose: () => {
                if (!isClosing) {
                  sendJson({ type: 'closed' });
                }
              },
            },
          });
          return;
        }

        if (parsed.type === 'audio' && typeof parsed.data === 'string' && liveSession) {
          liveSession.sendRealtimeInput({
            audio: { data: parsed.data, mimeType: 'audio/pcm;rate=16000' },
          });
          return;
        }

        if (parsed.type === 'text' && typeof parsed.text === 'string' && liveSession) {
          liveSession.sendRealtimeInput({ text: parsed.text.slice(0, 1000) });
        }
      } catch (err) {
        const { message } = getApiErrorStatus(err);
        sendJson({ type: 'error', error: message });
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore close errors
        }
        liveSession = null;
      }
    });
  });
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  attachLiveVoiceBridge(server);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerForge AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
