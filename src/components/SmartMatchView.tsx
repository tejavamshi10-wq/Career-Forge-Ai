import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  AudioLines,
  ImagePlus,
  Loader2,
  Network,
  Search,
  X,
} from 'lucide-react';
import type {
  CareerWorkspaceState,
  SemanticMatchCandidate,
  SemanticMatchResult,
  WorkspaceSection,
} from '../types/career';
import { searchSemanticMatches } from '../lib/api';

interface SmartMatchViewProps {
  state: CareerWorkspaceState;
  onNavigate: (section: WorkspaceSection, projectId?: string) => void;
}

const PRESET_QUERIES = [
  'What should I learn next to fix my biggest technical weakness?',
  'Hands-on backend or data project I can finish in 2 weeks for interviews',
  'System architecture, API design, and database schema skills',
  'Git workflow, testing, and deployment proof for my resume',
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function SmartMatchView({ state, onNavigate }: SmartMatchViewProps) {
  const [queryText, setQueryText] = useState(PRESET_QUERIES[0]);
  const [imageFile, setImageFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
    previewUrl: string;
  } | null>(null);
  const [audioFile, setAudioFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
  } | null>(null);

  const [results, setResults] = useState<SemanticMatchResult[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const candidates: SemanticMatchCandidate[] = useMemo(() => {
    const list: SemanticMatchCandidate[] = [];

    for (const m of state.learningModules) {
      list.push({
        id: `mod-${m.id}`,
        kind: 'Learning Module',
        title: m.skillName,
        subtitle: `${m.bucket} · ${m.priority} Priority · ${m.estimatedHours}h`,
        text: `${m.skillName}. Why it matters: ${m.whyItMatters}. Practice task: ${m.practiceTask}. Resources: ${m.resources.join(', ')}`,
        targetSection: 'learning',
      });
    }

    for (const p of state.projects) {
      list.push({
        id: `proj-${p.id}`,
        kind: 'Project Blueprint',
        title: p.title,
        subtitle: `${p.difficulty} · ${p.techStack.join(', ')}`,
        text: `${p.title}. ${p.overview}. Problem statement: ${p.problemStatement}. Skills practiced: ${p.skillsPracticed.join(', ')}. Tech stack: ${p.techStack.join(', ')}. Expected GitHub outcome: ${p.expectedGithubOutcome}`,
        targetSection: 'projects',
        targetId: p.id,
      });
    }

    state.analysis.skillGaps.forEach((g, idx) => {
      list.push({
        id: `gap-${idx}`,
        kind: 'Skill Gap',
        title: g.skill,
        subtitle: `${g.severity} Gap · Target: ${state.profile.targetRole}`,
        text: `Skill gap: ${g.skill} (${g.severity}). Reason: ${g.reason}`,
        targetSection: 'progress',
      });
    });

    for (const d of state.sevenDayPlan) {
      list.push({
        id: `day-${d.day}`,
        kind: '7-Day Task',
        title: `Day ${d.day}: ${d.title}`,
        subtitle: `${d.focusSkill} · ${d.durationMinutes} min`,
        text: `Day ${d.day} (${d.focusSkill}): ${d.title}. Task: ${d.task}`,
        targetSection: 'learning',
      });
    }

    return list;
  }, [state]);

  const handleImagePick = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please select a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('Please choose an image smaller than 4 MB.');
      return;
    }
    setErrorMsg(null);
    const base64 = await fileToBase64(file);
    const previewUrl = URL.createObjectURL(file);
    setImageFile({ name: file.name, mimeType: file.type, base64, previewUrl });
  };

  const handleAudioPick = async (file: File | undefined) => {
    if (!file) return;
    const allowed = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Please choose an MP3, WAV, WebM, MP4, or OGG audio file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('Please choose an audio clip smaller than 4 MB.');
      return;
    }
    setErrorMsg(null);
    const base64 = await fileToBase64(file);
    setAudioFile({ name: file.name, mimeType: file.type, base64 });
  };

  const handleSearch = async () => {
    if (isSearching) return;
    if (!queryText.trim() && !imageFile && !audioFile) {
      setErrorMsg('Enter a search query, attach an image, or attach an audio clip.');
      return;
    }

    setErrorMsg(null);
    setIsSearching(true);
    try {
      const res = await searchSemanticMatches({
        queryText: queryText.trim() || undefined,
        imageBase64: imageFile?.base64,
        imageMimeType: imageFile?.mimeType,
        audioBase64: audioFile?.base64,
        audioMimeType: audioFile?.mimeType,
        candidates,
      });
      setResults(res.results as SemanticMatchResult[]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Semantic matching failed.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Multimodal Vector Similarity · {candidates.length} Indexed Roadmap Items
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Smart Search &amp; Semantic Match
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Rank your learning modules, project blueprints, skill gaps, and 7-day tasks by cosine similarity using text, architecture screenshots, or audio notes.
        </p>
      </div>

      {/* Multimodal Query Panel */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#11151E]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSearch();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Describe a skill, project idea, bug, or interview goal..."
                aria-label="Semantic search query"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Network className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isSearching ? 'Matching...' : 'Rank Matches'}</span>
            </button>
          </div>

          {/* Optional Multimodal Attachments */}
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                void handleImagePick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ImagePlus className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Attach Diagram / Screenshot</span>
            </button>

            <input
              ref={audioInputRef}
              type="file"
              accept="audio/mpeg,audio/mp3,audio/wav,audio/webm,audio/mp4,audio/ogg"
              className="hidden"
              onChange={(e) => {
                void handleAudioPick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <AudioLines className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Attach Audio Note</span>
            </button>

            {imageFile && (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <img
                  src={imageFile.previewUrl}
                  alt={imageFile.name}
                  className="h-5 w-5 rounded object-cover"
                />
                <span className="max-w-[140px] truncate">{imageFile.name}</span>
                <button
                  type="button"
                  aria-label="Remove image"
                  onClick={() => setImageFile(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {audioFile && (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <AudioLines className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                <span className="max-w-[140px] truncate">{audioFile.name}</span>
                <button
                  type="button"
                  aria-label="Remove audio"
                  onClick={() => setAudioFile(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            {PRESET_QUERIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQueryText(q)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                {q}
              </button>
            ))}
          </div>
        </form>

        {errorMsg && (
          <p role="alert" className="mt-4 text-sm font-medium text-red-600 dark:text-red-400">
            {errorMsg}
          </p>
        )}
      </section>

      {/* Ranked Results */}
      {results && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Ranked Matches by Cosine Similarity
          </h2>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#11151E]">
            {results.slice(0, 12).map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                      #{idx + 1} · {item.kind}
                    </span>
                    <span className="text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">{item.subtitle}</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                    {item.text}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <div className="text-right">
                    <p className="font-mono text-lg font-bold tabular-nums text-blue-600 dark:text-blue-400">
                      {item.matchPercent}%
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-slate-400">
                      cos {item.similarity.toFixed(3)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(item.targetSection, item.targetId)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
