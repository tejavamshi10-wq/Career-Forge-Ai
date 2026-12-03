import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from 'lucide-react';
import type { SkillLevel, StudentProfile } from '../types/career';

interface OnboardingFlowProps {
  onCancel: () => void;
  onExploreDemo: () => void;
  onGenerateComplete: (profile: StudentProfile) => Promise<void>;
}

const STEPS = [
  { id: 1, label: 'Profile' },
  { id: 2, label: 'Career Goal' },
  { id: 3, label: 'Skills' },
  { id: 4, label: 'Experience' },
  { id: 5, label: 'Generate My Career Plan' },
];

const QUICK_ROLES = [
  'Software Developer',
  'Full-Stack Web Developer',
  'Data Scientist / ML Engineer',
  'Frontend Engineer',
  'Cloud / DevOps Engineer',
  'Cybersecurity Analyst',
];

const QUICK_SKILLS = [
  'C',
  'C++',
  'Python',
  'Java',
  'JavaScript',
  'TypeScript',
  'HTML/CSS',
  'React',
  'SQL',
  'Git',
  'Node.js',
  'Data Structures',
];

const QUICK_INTERESTS = [
  'Backend Systems',
  'Web Applications',
  'AI & Machine Learning',
  'Problem Solving / DSA',
  'Developer Tools',
  'Mobile Apps',
  'Cloud & Automation',
  'Data Analytics',
];

const PRESET_PERSONAS: Array<{ label: string; data: Omit<StudentProfile, 'id'> }> = [
  {
    label: 'Sample: Data Science (3rd Yr ECE)',
    data: {
      name: 'Ananya',
      educationYear: 'B.Tech 3rd Year',
      branch: 'Electronics & Communication',
      careerGoal: 'Land a Data Science / ML Summer Internship',
      targetRole: 'Data Scientist / ML Engineer',
      currentSkills: ['Python', 'NumPy', 'SQL'],
      skillLevel: 'Intermediate',
      interests: ['AI & Machine Learning', 'Data Analytics', 'Backend Systems'],
      learningStyle: 'Project-first with math intuition',
      weeklyHours: 16,
      existingProjects: 'Exploratory Titanic & housing dataset notebooks in Jupyter',
      githubExperience: 'Know basic git add/commit/push, never deployed an ML service',
      biggestDifficulty: 'Moving from Jupyter notebooks to production ML pipelines and APIs',
    },
  },
  {
    label: 'Sample: Frontend Dev (2nd Yr BCA)',
    data: {
      name: 'Kabir',
      educationYear: 'BCA 2nd Year',
      branch: 'Computer Applications',
      careerGoal: 'Build a strong frontend portfolio for product startups',
      targetRole: 'Frontend Engineer',
      currentSkills: ['HTML/CSS', 'JavaScript'],
      skillLevel: 'Beginner',
      interests: ['Web Applications', 'Developer Tools'],
      learningStyle: 'Visual UI building and component challenges',
      weeklyHours: 12,
      existingProjects: 'Static landing page clones with HTML/CSS',
      githubExperience: 'Minimal Git usage, no pull requests yet',
      biggestDifficulty: 'Understanding React state management, TypeScript, and connecting real APIs',
    },
  },
];

export function OnboardingFlow({
  onCancel,
  onExploreDemo,
  onGenerateComplete,
}: OnboardingFlowProps) {
  const [step, setStep] = useState(1);
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStage, setGenerationStage] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const statusBannerRef = useRef<HTMLDivElement | null>(null);
  const submittingRef = useRef(false);

  const GENERATION_STAGES = [
    'Analyzing profile & diagnosing skill gaps...',
    'Sequencing Now / Next / Later learning modules...',
    'Architecting Beginner, Intermediate & Advanced projects...',
    'Configuring Forge AI Career Agent & weekly sprint...',
  ];

  useEffect(() => {
    if (!isGenerating) {
      setGenerationStage(0);
      return;
    }
    const timer = setInterval(() => {
      setGenerationStage((prev) => (prev + 1) % GENERATION_STAGES.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [isGenerating]);

  useEffect(() => {
    if ((errorMsg || isGenerating) && statusBannerRef.current) {
      statusBannerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [errorMsg, isGenerating]);

  const [form, setForm] = useState<Omit<StudentProfile, 'id'>>({
    name: '',
    educationYear: 'B.Tech 2nd Year',
    branch: 'Computer Science',
    careerGoal: '',
    targetRole: 'Software Developer',
    currentSkills: ['C', 'Python'],
    skillLevel: 'Beginner',
    interests: ['Backend Systems', 'Problem Solving / DSA'],
    learningStyle: 'Hands-on building + daily problem practice',
    weeklyHours: 12,
    existingProjects: '',
    githubExperience: 'Created account, minimal repositories',
    biggestDifficulty: '',
  });

  const toggleItem = (field: 'currentSkills' | 'interests', value: string) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((i) => i !== value) : [...prev[field], value],
      };
    });
  };

  const addCustomSkill = () => {
    const trimmed = customSkillInput.trim();
    if (!trimmed) return;
    if (!form.currentSkills.includes(trimmed)) {
      setForm((prev) => ({ ...prev, currentSkills: [...prev.currentSkills, trimmed] }));
    }
    setCustomSkillInput('');
  };

  const canAdvance = () => {
    if (step === 1) return form.name.trim().length > 0 && form.educationYear.trim().length > 0 && form.branch.trim().length > 0;
    if (step === 2) return form.targetRole.trim().length > 0 && form.careerGoal.trim().length > 0;
    if (step === 3) return form.currentSkills.length > 0;
    if (step === 4) return form.biggestDifficulty.trim().length > 0;
    return true;
  };

  const handleGenerate = async () => {
    if (submittingRef.current || isGenerating) return;
    submittingRef.current = true;
    setErrorMsg(null);
    setGenerationStage(0);
    setIsGenerating(true);
    try {
      await onGenerateComplete({
        id: `student-${Date.now()}`,
        ...form,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate your career plan.');
    } finally {
      submittingRef.current = false;
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0E14] dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#11151E]">
        <div className="mx-auto flex max-w-[960px] items-center justify-between gap-6 px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Overview</span>
          </button>

          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            CareerForge AI
          </span>

          <button
            type="button"
            onClick={onExploreDemo}
            className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400 whitespace-nowrap shrink-0"
          >
            Try Demo Student (Rahul)
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[820px] px-6 py-10">
        {/* 5-Step Progress Indicator */}
        <nav aria-label="Onboarding progress" className="mb-8">
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {STEPS.map((s) => {
              const active = step === s.id;
              const done = step > s.id;
              return (
                <li key={s.id} className="flex flex-col gap-1.5">
                  <div
                    className={`h-1.5 w-full rounded-full transition-colors ${
                      done
                        ? 'bg-emerald-600'
                        : active
                        ? 'bg-blue-600'
                        : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                  <div className="flex items-center gap-1.5 text-xs">
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        active
                          ? 'text-blue-600 dark:text-blue-400'
                          : done
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      0{s.id}
                    </span>
                    <span
                      className={`truncate font-medium ${
                        active || done
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Quick Persona Switcher for testing Smart Personalization */}
        {step === 1 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-[#11151E]">
            <span className="text-xs text-slate-600 dark:text-slate-400">
              Testing personalization? Pre-fill a sample student or enter your own:
            </span>
            <div className="flex flex-wrap gap-2">
              {PRESET_PERSONAS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setForm(preset.data)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#11151E]">
          {/* Step 1: Profile */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                  Step 1 of 5 · Student Profile
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Tell us where you are starting from
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Your degree year and branch calibrate how fast and deep your roadmap starts.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Aarav Sharma"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                      Current Education / Year
                    </label>
                    <input
                      type="text"
                      value={form.educationYear}
                      onChange={(e) => setForm({ ...form, educationYear: e.target.value })}
                      placeholder="e.g., B.Tech 2nd Year, BCA 1st Year"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                      Degree / Branch
                    </label>
                    <input
                      type="text"
                      value={form.branch}
                      onChange={(e) => setForm({ ...form, branch: e.target.value })}
                      placeholder="e.g., Computer Science, ECE, IT"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Career Goal */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                  Step 2 of 5 · Career Goal
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Where are you aiming?
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Your target role determines which skills count as critical gaps versus optional extras.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                    Target Role
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {QUICK_ROLES.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setForm({ ...form, targetRole: role })}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          form.targetRole === role
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={form.targetRole}
                    onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                    placeholder="Or type a custom target role"
                    className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                    Current Career Goal &amp; Timeline
                  </label>
                  <input
                    type="text"
                    value={form.careerGoal}
                    onChange={(e) => setForm({ ...form, careerGoal: e.target.value })}
                    placeholder="e.g., Become internship-ready within 6 months"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      Weekly Time Available
                    </label>
                    <span className="font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                      {form.weeklyHours} hrs / week
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={35}
                    value={form.weeklyHours}
                    onChange={(e) => setForm({ ...form, weeklyHours: Number(e.target.value) })}
                    className="mt-2 w-full accent-blue-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Skills */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                  Step 3 of 5 · Skills &amp; Style
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  What do you already know?
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  We build directly on your existing strengths rather than repeating basics you already mastered.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                  Current Technical Skills
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUICK_SKILLS.map((skill) => {
                    const selected = form.currentSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleItem('currentSkills', skill)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          selected
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {skill}
                      </button>
                    );
                  })}
                  {form.currentSkills
                    .filter((s) => !QUICK_SKILLS.includes(s))
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        onClick={() => toggleItem('currentSkills', custom)}
                        className="rounded-md border border-blue-600 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                      >
                        {custom} ×
                      </button>
                    ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customSkillInput}
                    onChange={(e) => setCustomSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomSkill();
                      }
                    }}
                    placeholder="Add another skill (e.g., Figma, Docker, Pandas)"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={addCustomSkill}
                    className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Add Skill
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                  Current Skill Level
                </label>
                <div className="mt-2 grid grid-cols-3 gap-3">
                  {(['Beginner', 'Intermediate', 'Advanced'] as SkillLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setForm({ ...form, skillLevel: lvl })}
                      className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
                        form.skillLevel === lvl
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                  Technical Interests
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUICK_INTERESTS.map((interest) => {
                    const selected = form.interests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => toggleItem('interests', interest)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          selected
                            ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                  Preferred Learning Style
                </label>
                <input
                  type="text"
                  value={form.learningStyle}
                  onChange={(e) => setForm({ ...form, learningStyle: e.target.value })}
                  placeholder="e.g., Project-first, structured documentation, short daily challenges"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                />
              </div>
            </div>
          )}

          {/* Step 4: Experience */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                  Step 4 of 5 · Experience &amp; Friction
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  What have you built, and where do you get stuck?
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Be honest—this helps Forge pinpoint your exact bottleneck instead of giving generic tips.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                    Existing Projects
                  </label>
                  <textarea
                    rows={2}
                    value={form.existingProjects}
                    onChange={(e) => setForm({ ...form, existingProjects: e.target.value })}
                    placeholder="e.g., Only semester lab assignments, or a basic weather app"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                    GitHub Experience
                  </label>
                  <select
                    value={form.githubExperience}
                    onChange={(e) => setForm({ ...form, githubExperience: e.target.value })}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  >
                    <option value="No GitHub account yet">No GitHub account yet</option>
                    <option value="Created account, minimal repositories">
                      Created account, minimal repositories
                    </option>
                    <option value="Push code occasionally without branches/PRs">
                      Push code occasionally without branches/PRs
                    </option>
                    <option value="Comfortable with commits, branches, and READMEs">
                      Comfortable with commits, branches, and READMEs
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                    Biggest Career Difficulty Right Now
                  </label>
                  <textarea
                    rows={3}
                    value={form.biggestDifficulty}
                    onChange={(e) => setForm({ ...form, biggestDifficulty: e.target.value })}
                    placeholder="e.g., I know basic Python syntax, but I don't know what projects to build or how to prove my skills for internships."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Generate My Career Plan */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                  Step 5 of 5 · Ready to Forge
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Review your profile &amp; generate your CareerOS
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Gemini AI will analyze your profile, compute your 6-axis readiness score, map your Learn → Build → Prove pipeline, and build your tailored Learning Hub &amp; Project Lab.
                </p>
              </div>

              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 text-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0B0E14]">
                <div className="flex flex-wrap justify-between gap-2 px-4 py-3">
                  <span className="text-slate-500 dark:text-slate-400">Student</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {form.name} · {form.educationYear} ({form.branch})
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 px-4 py-3">
                  <span className="text-slate-500 dark:text-slate-400">Target Role &amp; Goal</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {form.targetRole} · {form.careerGoal}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 px-4 py-3">
                  <span className="text-slate-500 dark:text-slate-400">Skills &amp; Level</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {form.skillLevel} · {form.currentSkills.join(', ')}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 px-4 py-3">
                  <span className="text-slate-500 dark:text-slate-400">Weekly Capacity</span>
                  <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-white">
                    {form.weeklyHours} hrs/week
                  </span>
                </div>
                <div className="px-4 py-3">
                  <span className="block text-slate-500 dark:text-slate-400">Primary Friction</span>
                  <span className="mt-1 block font-medium text-slate-900 dark:text-white">
                    {form.biggestDifficulty}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div
                  ref={statusBannerRef}
                  role="alert"
                  className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
                >
                  <p className="font-semibold">Could not complete AI analysis</p>
                  <p className="mt-1 text-xs leading-relaxed">{errorMsg}</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={handleGenerate}
                      className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Retry Generation
                    </button>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={onExploreDemo}
                      className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-800 dark:bg-slate-900 dark:text-red-200"
                    >
                      Open Demo Student (Rahul)
                    </button>
                  </div>
                </div>
              )}

              {isGenerating && (
                <div
                  ref={statusBannerRef}
                  role="status"
                  aria-live="polite"
                  className="rounded-lg border border-blue-200 bg-blue-50 p-5 text-sm text-blue-950 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100"
                >
                  <div className="flex items-start gap-3">
                    <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">
                        Building your personalized CareerOS for {form.targetRole}...
                      </p>
                      <p className="mt-1 text-xs font-medium text-blue-800 dark:text-blue-300">
                        {GENERATION_STAGES[generationStage]}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation Controls */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6 dark:border-slate-800">
            <button
              type="button"
              disabled={step === 1 || isGenerating}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            {step < 5 ? (
              <button
                type="button"
                disabled={!canAdvance()}
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isGenerating}
                aria-busy={isGenerating}
                onClick={handleGenerate}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Generating Career Plan...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Generate My Career Plan</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-slate-500 dark:text-slate-400">
          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span>Recommendations adapt automatically as you complete skills and project milestones.</span>
        </p>
      </main>
    </div>
  );
}
