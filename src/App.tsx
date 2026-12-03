import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Box,
  FileSearch,
  FolderGit2,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Mic,
  Moon,
  Network,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import type {
  CareerWorkspaceState,
  DeepResearchReport,
  MentorMessage,
  StudentProfile,
  WorkspaceSection,
} from './types/career';
import { DEMO_RAHUL_STATE } from './data/demoRahul';
import {
  analyzeStudentProfile,
  askForgeAgent,
  refreshWeeklyPlanWithForge,
} from './lib/api';
import {
  saveWorkspaceToFirestore,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  subscribeResearchReports,
  subscribeWorkspace,
} from './lib/firebase';
import { getDynamicReadinessScore, getInitials } from './lib/metrics';
import { LandingPage } from './components/LandingPage';
import { OnboardingFlow } from './components/OnboardingFlow';
import { DashboardView } from './components/DashboardView';
import { LearningHubView } from './components/LearningHubView';
import { ProjectLabView } from './components/ProjectLabView';
import { ShowcaseView } from './components/ShowcaseView';
import { CareerProgressView } from './components/CareerProgressView';
import { ForgeAgentView } from './components/ForgeAgentView';
import { ProfileView } from './components/ProfileView';
import { ForgeQuickDrawer } from './components/ForgeQuickDrawer';
import { Career3DScene } from './components/Career3DScene';
import { GeminiChatbot } from './components/GeminiChatbot';
import { DeepResearchView } from './components/DeepResearchView';
import { SmartMatchView } from './components/SmartMatchView';
import { VoiceMentorView } from './components/VoiceMentorView';

type AppMode = 'landing' | 'onboarding' | 'workspace';

const STORAGE_DEMO_KEY = 'careerforge_demo_state_v1';
const STORAGE_CUSTOM_KEY = 'careerforge_custom_state_v1';
const STORAGE_ACTIVE_KEY = 'careerforge_active_profile_v1';
const STORAGE_THEME_KEY = 'careerforge_theme_v1';

function loadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

const SIDEBAR_ITEMS: Array<{
  id: WorkspaceSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'learning', label: 'Learning Hub', icon: BookOpen },
  { id: 'projects', label: 'Project Lab', icon: FolderGit2 },
  { id: 'showcase', label: 'Showcase', icon: Award },
  { id: 'progress', label: 'Career Progress', icon: BarChart3 },
  { id: 'agent', label: 'AI Career Agent', icon: Sparkles },
  { id: 'research', label: 'Deep Research', icon: FileSearch },
  { id: 'match', label: 'Smart Match', icon: Network },
  { id: 'voice', label: 'Voice Mentor', icon: Mic },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    return saved === 'dark';
  });

  const [demoState, setDemoState] = useState<CareerWorkspaceState>(
    () => loadJson<CareerWorkspaceState>(STORAGE_DEMO_KEY) || DEMO_RAHUL_STATE
  );
  const [customState, setCustomState] = useState<CareerWorkspaceState | null>(() =>
    loadJson<CareerWorkspaceState>(STORAGE_CUSTOM_KEY)
  );
  const [activeType, setActiveType] = useState<'demo' | 'custom'>(() => {
    const saved = localStorage.getItem(STORAGE_ACTIVE_KEY);
    if (saved === 'custom' && loadJson<CareerWorkspaceState>(STORAGE_CUSTOM_KEY)) {
      return 'custom';
    }
    return 'demo';
  });

  const [appMode, setAppMode] = useState<AppMode>('landing');
  const [section, setSection] = useState<WorkspaceSection>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [forgeDrawerOpen, setForgeDrawerOpen] = useState(false);
  const [show3DAtlas, setShow3DAtlas] = useState(false);

  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'saving' | 'synced' | 'error'>('idle');
  const [savedResearchReports, setSavedResearchReports] = useState<DeepResearchReport[]>([]);

  const customStateRef = useRef<CareerWorkspaceState | null>(customState);
  customStateRef.current = customState;

  useEffect(() => {
    const unsub = subscribeAuth((user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !authUser) {
      setSavedResearchReports([]);
      setCloudSyncStatus('idle');
      return;
    }

    const unsubWs = subscribeWorkspace(
      authUser.uid,
      (cloudState) => {
        if (cloudState) {
          setCustomState(cloudState);
          setActiveType('custom');
          setCloudSyncStatus('synced');
        } else if (customStateRef.current) {
          setCloudSyncStatus('saving');
          void saveWorkspaceToFirestore(authUser.uid, customStateRef.current)
            .then(() => setCloudSyncStatus('synced'))
            .catch(() => setCloudSyncStatus('error'));
        }
      },
      () => setCloudSyncStatus('error')
    );

    const unsubRes = subscribeResearchReports(
      authUser.uid,
      (reports) => setSavedResearchReports(reports),
      () => undefined
    );

    return () => {
      unsubWs();
      unsubRes();
    };
  }, [authReady, authUser]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem(STORAGE_THEME_KEY, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_DEMO_KEY, JSON.stringify(demoState));
  }, [demoState]);

  useEffect(() => {
    if (customState) {
      localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(customState));
    }
  }, [customState]);

  useEffect(() => {
    localStorage.setItem(STORAGE_ACTIVE_KEY, activeType);
  }, [activeType]);

  const activeState: CareerWorkspaceState =
    activeType === 'custom' && customState ? customState : demoState;

  const persistCustomCloud = (nextState: CareerWorkspaceState) => {
    if (!authUser) return;
    setCloudSyncStatus('saving');
    void saveWorkspaceToFirestore(authUser.uid, nextState)
      .then(() => setCloudSyncStatus('synced'))
      .catch(() => setCloudSyncStatus('error'));
  };

  const updateActiveState = (updater: (prev: CareerWorkspaceState) => CareerWorkspaceState) => {
    if (activeType === 'custom' && customState) {
      setCustomState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        persistCustomCloud(next);
        return next;
      });
    } else {
      setDemoState((prev) => updater(prev));
    }
  };

  const handleSignInGoogle = async () => {
    if (authBusy) return;
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOutGoogle = async () => {
    if (authBusy) return;
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOutUser();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign out failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleExploreDemo = () => {
    setActiveType('demo');
    setSection('dashboard');
    setSelectedProjectId(null);
    setAppMode('workspace');
  };

  const handleOnboardingComplete = async (profile: StudentProfile) => {
    const generated = await analyzeStudentProfile(profile);
    setCustomState(generated);
    setActiveType('custom');
    setSection('dashboard');
    setSelectedProjectId(null);
    setAppMode('workspace');
    persistCustomCloud(generated);
  };

  const handleReanalyzeProfile = async (updated: StudentProfile) => {
    const generated = await analyzeStudentProfile(updated);
    setCustomState(generated);
    setActiveType('custom');
    persistCustomCloud(generated);
  };

  const handleNavigate = (target: WorkspaceSection, projectId?: string) => {
    setSection(target);
    if (target === 'projects') {
      setSelectedProjectId(projectId || null);
    } else {
      setSelectedProjectId(null);
    }
    setMobileNavOpen(false);
  };

  const handleToggleModule = (moduleId: string) => {
    updateActiveState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      learningModules: prev.learningModules.map((m) =>
        m.id === moduleId ? { ...m, completed: !m.completed } : m
      ),
    }));
  };

  const handleToggleDayAction = (day: number) => {
    updateActiveState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      sevenDayPlan: prev.sevenDayPlan.map((d) =>
        d.day === day ? { ...d, completed: !d.completed } : d
      ),
    }));
  };

  const handleToggleMilestone = (projectId: string, milestoneId: string) => {
    updateActiveState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const nextMilestones = p.milestones.map((ms) =>
          ms.id === milestoneId ? { ...ms, completed: !ms.completed } : ms
        );
        const allDone = nextMilestones.every((ms) => ms.completed);
        return {
          ...p,
          milestones: nextMilestones,
          inShowcase: p.inShowcase || allDone,
        };
      }),
    }));
  };

  const handleUpdateProjectMeta = (
    projectId: string,
    patch: Partial<{
      githubUrl: string;
      liveDemoUrl: string;
      inShowcase: boolean;
      aiDescription: string;
      aiReadme: string;
    }>
  ) => {
    updateActiveState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, ...patch } : p)),
    }));
  };

  const handleAppendProjectMessage = (projectId: string, messages: MentorMessage[]) => {
    updateActiveState((prev) => ({
      ...prev,
      projectChats: {
        ...prev.projectChats,
        [projectId]: [...(prev.projectChats[projectId] || []), ...messages],
      },
    }));
  };

  const handleToggleWeeklyAction = (id: string) => {
    updateActiveState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      weeklyActions: prev.weeklyActions.map((w) =>
        w.id === id ? { ...w, completed: !w.completed } : w
      ),
    }));
  };

  const handleSendForgeMessage = async (question: string) => {
    const userMsg: MentorMessage = {
      id: `fg-${Date.now()}-u`,
      role: 'user',
      content: question,
      timestamp: new Date().toISOString(),
    };

    const nextStateSnapshot: CareerWorkspaceState = {
      ...activeState,
      forgeHistory: [...activeState.forgeHistory, userMsg],
    };
    updateActiveState(() => nextStateSnapshot);

    const { reply } = await askForgeAgent({
      state: nextStateSnapshot,
      question,
    });

    const assistantMsg: MentorMessage = {
      id: `fg-${Date.now()}-a`,
      role: 'assistant',
      content: reply,
      timestamp: new Date().toISOString(),
    };

    updateActiveState((prev) => ({
      ...prev,
      forgeHistory: [...prev.forgeHistory, assistantMsg],
    }));
  };

  const handleRefreshWeeklyPlan = async () => {
    const result = await refreshWeeklyPlanWithForge(activeState);
    const agentMsg: MentorMessage = {
      id: `fg-${Date.now()}-refresh`,
      role: 'assistant',
      content: `Updated My Next 7 Days & Next Best Move: ${result.agentNote}`,
      timestamp: new Date().toISOString(),
    };
    updateActiveState((prev) => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      weeklyActions: result.weeklyActions.map((w, idx) => ({
        ...w,
        id: w.id || `wa-${Date.now()}-${idx}`,
        completed: false,
      })),
      nextBestMove: result.nextBestMove,
      thisWeekGoal: result.thisWeekGoal,
      todayAction: result.todayAction,
      analysis: {
        ...prev.analysis,
        readinessScore: Math.max(prev.analysis.readinessScore, result.adjustedReadinessScore),
      },
      forgeHistory: [...prev.forgeHistory, agentMsg],
    }));
  };

  const readiness = getDynamicReadinessScore(activeState);
  const currentTitle = SIDEBAR_ITEMS.find((i) => i.id === section)?.label || 'Dashboard';

  let activeScreen: ReactNode;

  if (appMode === 'landing') {
    activeScreen = (
      <LandingPage
        onStartOnboarding={() => setAppMode('onboarding')}
        onExploreDemo={handleExploreDemo}
        hasSavedProfile={Boolean(customState)}
        onResumeWorkspace={() => {
          setActiveType(customState ? 'custom' : 'demo');
          setSection('dashboard');
          setAppMode('workspace');
        }}
      />
    );
  } else if (appMode === 'onboarding') {
    activeScreen = (
      <OnboardingFlow
        onCancel={() => setAppMode('landing')}
        onExploreDemo={handleExploreDemo}
        onGenerateComplete={handleOnboardingComplete}
      />
    );
  } else {
    activeScreen = (
      <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0E14] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-[#11151E]">
        <div>
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setAppMode('landing')}
              className="font-display text-base font-bold tracking-tight text-slate-900 hover:text-blue-600 dark:text-white"
            >
              CareerForge AI
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {darkMode ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Student Summary Strip */}
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-display text-xs font-bold text-white">
                {getInitials(activeState.profile.name)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {activeState.profile.name}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {activeState.profile.targetRole} ·{' '}
                  <span className="font-mono tabular-nums">{readiness}%</span>
                </p>
              </div>
            </div>
            {activeState.isDemo && (
              <p className="mt-2.5 text-xs font-medium text-blue-600 dark:text-blue-400">
                Demo Mode ·{' '}
                <button
                  type="button"
                  onClick={() => setAppMode('onboarding')}
                  className="underline hover:no-underline"
                >
                  Build Your Own
                </button>
              </p>
            )}
          </div>

          <nav aria-label="CareerOS Navigation" className="space-y-1 p-3">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-200 p-4 dark:border-slate-800">
          {authUser ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#0B0E14]">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {authUser.displayName || 'Signed In'}
                </p>
                <p className="truncate text-[11px] text-emerald-600 dark:text-emerald-400">
                  {cloudSyncStatus === 'saving' ? 'Syncing...' : 'Cloud Synced'}
                </p>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleSignOutGoogle()}
                aria-label="Sign out of Google account"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleSignInGoogle()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <LogIn className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Sign in with Google</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAppMode('landing')}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Landing Overview</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col justify-between bg-white p-4 dark:bg-[#11151E]">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                  CareerForge AI
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-slate-500"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                        active
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => setAppMode('landing')}
              className="flex items-center gap-2 border-t border-slate-200 pt-3 text-xs font-medium text-slate-600 dark:border-slate-800 dark:text-slate-400"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Landing Overview</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Contextual Workspace Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-5 py-3.5 backdrop-blur-sm lg:px-8 dark:border-slate-800 dark:bg-[#11151E]/95">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="truncate text-sm text-slate-500 dark:text-slate-400">
              <span>CareerOS</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 dark:text-white">{currentTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle color theme"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300"
            >
              {darkMode ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShow3DAtlas(true)}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Box className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>3D Atlas</span>
            </button>

            {section !== 'agent' && (
              <button
                type="button"
                onClick={() => setForgeDrawerOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ask Forge</span>
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-7 lg:px-8">
          {section === 'dashboard' && (
            <DashboardView
              state={activeState}
              onNavigate={handleNavigate}
              onToggleWeeklyAction={handleToggleWeeklyAction}
              onRefreshWeeklyPlan={handleRefreshWeeklyPlan}
            />
          )}

          {section === 'learning' && (
            <LearningHubView
              state={activeState}
              onToggleModule={handleToggleModule}
              onToggleDayAction={handleToggleDayAction}
            />
          )}

          {section === 'projects' && (
            <ProjectLabView
              state={activeState}
              selectedProjectId={selectedProjectId}
              onSelectProject={setSelectedProjectId}
              onToggleMilestone={handleToggleMilestone}
              onUpdateProjectMeta={handleUpdateProjectMeta}
              onAppendProjectMessage={handleAppendProjectMessage}
              onOpenShowcase={() => handleNavigate('showcase')}
            />
          )}

          {section === 'showcase' && (
            <ShowcaseView
              state={activeState}
              onUpdateProjectMeta={handleUpdateProjectMeta}
              onOpenProject={(id) => handleNavigate('projects', id)}
            />
          )}

          {section === 'progress' && (
            <CareerProgressView
              state={activeState}
              onOpen3DAtlas={() => setShow3DAtlas(true)}
            />
          )}

          {section === 'agent' && (
            <ForgeAgentView
              state={activeState}
              onSendMessage={handleSendForgeMessage}
              onToggleWeeklyAction={handleToggleWeeklyAction}
              onRefreshWeeklyPlan={handleRefreshWeeklyPlan}
            />
          )}

          {section === 'research' && (
            <DeepResearchView
              state={activeState}
              userUid={authUser?.uid || null}
              savedReports={savedResearchReports}
            />
          )}

          {section === 'match' && (
            <SmartMatchView
              state={activeState}
              onNavigate={handleNavigate}
            />
          )}

          {section === 'voice' && <VoiceMentorView state={activeState} />}

          {section === 'profile' && (
            <ProfileView
              state={activeState}
              hasCustomProfile={Boolean(customState)}
              onStartNewOnboarding={() => setAppMode('onboarding')}
              onSwitchToDemo={() => {
                setActiveType('demo');
                setSection('dashboard');
              }}
              onSwitchToCustom={() => {
                if (customState) {
                  setActiveType('custom');
                  setSection('dashboard');
                }
              }}
              onReanalyzeProfile={handleReanalyzeProfile}
              authUser={authUser}
              authBusy={authBusy}
              authError={authError}
              cloudSyncStatus={cloudSyncStatus}
              onSignInGoogle={handleSignInGoogle}
              onSignOutGoogle={handleSignOutGoogle}
            />
          )}
        </main>
      </div>

      {/* Persistent Forge Quick Drawer */}
      <ForgeQuickDrawer
        open={forgeDrawerOpen}
        onClose={() => setForgeDrawerOpen(false)}
        state={activeState}
        onSendMessage={handleSendForgeMessage}
        onOpenFullAgent={() => handleNavigate('agent')}
      />
    </div>
    );
  }

  return (
    <>
      {activeScreen}

      <GeminiChatbot
        workspaceState={appMode === 'workspace' ? activeState : null}
        hidden={show3DAtlas || forgeDrawerOpen}
      />

      {show3DAtlas && (
        <Career3DScene state={activeState} onClose={() => setShow3DAtlas(false)} />
      )}
    </>
  );
}
