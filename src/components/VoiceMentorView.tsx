import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, PhoneOff, Send, Volume2 } from 'lucide-react';
import type { CareerWorkspaceState } from '../types/career';
import { getDynamicReadinessScore } from '../lib/metrics';

interface VoiceMentorViewProps {
  state: CareerWorkspaceState;
}

interface TranscriptLine {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
}

const VOICES = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'] as const;

function floatTo16BitPcmBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export function VoiceMentorView({ state }: VoiceMentorViewProps) {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [voiceName, setVoiceName] = useState<(typeof VOICES)[number]>('Zephyr');
  const [mode, setMode] = useState<'mentor' | 'interview'>('mentor');
  const [transcripts, setTranscripts] = useState<TranscriptLine[]>([]);
  const [textNudge, setTextNudge] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isLiveRef = useRef<boolean>(false);

  const stopAllPlayback = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  };

  const cleanupSession = () => {
    isLiveRef.current = false;
    stopAllPlayback();

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close();
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }
    setStatus('idle');
  };

  useEffect(() => {
    return () => {
      cleanupSession();
    };
  }, []);

  const appendTranscript = (role: TranscriptLine['role'], text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role) {
        const merged = `${last.text} ${clean}`.trim();
        return [...prev.slice(0, -1), { ...last, text: merged }];
      }
      return [...prev, { id: `tr-${Date.now()}-${Math.random()}`, role, text: clean }];
    });
  };

  const playAudioChunk = (base64Pcm: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const floatData = base64Pcm16ToFloat32(base64Pcm);
    const buffer = ctx.createBuffer(1, floatData.length, 24000);
    buffer.getChannelData(0).set(floatData);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    if (nextStartTimeRef.current < now) {
      nextStartTimeRef.current = now + 0.02;
    }
    const startAt = nextStartTimeRef.current;
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  };

  const handleStartCall = async () => {
    if (status !== 'idle') return;
    setErrorMsg(null);
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProto}//${window.location.host}/ws/live`);
      wsRef.current = ws;

      const readiness = getDynamicReadinessScore(state);
      const studentContext = `Student: ${state.profile.name} (${state.profile.educationYear} ${state.profile.branch}). Target role: ${state.profile.targetRole}. Readiness: ${readiness}%. Skill gaps: ${state.analysis.skillGaps.map((g) => g.skill).join(', ')}. Active project: ${state.projects[0]?.title || 'None'}.`;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            voiceName,
            mode,
            studentContext,
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: { type?: string; data?: string; text?: string; error?: string };
        try {
          msg = JSON.parse(event.data as string);
        } catch {
          return;
        }

        if (msg.type === 'ready') {
          isLiveRef.current = true;
          setStatus('live');
          appendTranscript(
            'system',
            mode === 'interview'
              ? `Mock interview session active (${voiceName}). Introduce yourself when ready.`
              : `Voice mentor active (${voiceName}). Ask anything about your roadmap.`
          );

          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          processor.onaudioprocess = (e) => {
            if (!isLiveRef.current || ws.readyState !== WebSocket.OPEN) return;
            const channelData = e.inputBuffer.getChannelData(0);
            const pcmBase64 = floatTo16BitPcmBase64(channelData);
            ws.send(JSON.stringify({ type: 'audio', data: pcmBase64 }));
          };

          source.connect(processor);
          processor.connect(inputCtx.destination);
        } else if (msg.type === 'audio' && msg.data) {
          playAudioChunk(msg.data);
        } else if (msg.type === 'input_transcript' && msg.text) {
          appendTranscript('user', msg.text);
        } else if (msg.type === 'output_transcript' && msg.text) {
          appendTranscript('assistant', msg.text);
        } else if (msg.type === 'interrupted') {
          stopAllPlayback();
        } else if (msg.type === 'error' && msg.error) {
          setErrorMsg(msg.error);
          cleanupSession();
        } else if (msg.type === 'closed') {
          cleanupSession();
        }
      };

      ws.onerror = () => {
        setErrorMsg('Voice WebSocket connection failed. Please try again.');
        cleanupSession();
      };
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Microphone access or Live Voice initialization failed.'
      );
      cleanupSession();
    }
  };

  const handleSendTextNudge = () => {
    const trimmed = textNudge.trim();
    if (!trimmed || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
    appendTranscript('user', trimmed);
    setTextNudge('');
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Real-Time Bidirectional Audio · {state.profile.targetRole}
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Live Voice Mentor &amp; Mock Interviewer
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Practice live spoken interviews or talk through architecture and skill-gap blockers in real time with Forge over streaming audio.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Session Controls */}
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#11151E]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Conversation Mode
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={status !== 'idle'}
                onClick={() => setMode('mentor')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                  mode === 'mentor'
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Career Mentor
              </button>
              <button
                type="button"
                disabled={status !== 'idle'}
                onClick={() => setMode('interview')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                  mode === 'interview'
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Mock Interview
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="live-voice-select"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Mentor Voice
            </label>
            <select
              id="live-voice-select"
              disabled={status !== 'idle'}
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value as (typeof VOICES)[number])}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
            >
              {VOICES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            {status === 'idle' ? (
              <button
                type="button"
                onClick={() => void handleStartCall()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>Start Live Voice Session</span>
              </button>
            ) : status === 'connecting' ? (
              <button
                type="button"
                onClick={cleanupSession}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
                <span>Connecting Audio Stream...</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={cleanupSession}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
              >
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
                <span>End Voice Session</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {status === 'live' ? (
              <>
                <Volume2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Microphone streaming at 16 kHz · Output at 24 kHz</span>
              </>
            ) : (
              <>
                <MicOff className="h-4 w-4" aria-hidden="true" />
                <span>Microphone inactive until session starts</span>
              </>
            )}
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          )}
        </section>

        {/* Live Transcripts */}
        <section className="flex h-[460px] flex-col rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-[#11151E]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Live Voice Transcript
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {status === 'live' ? 'Connected' : status === 'connecting' ? 'Connecting' : 'Standby'}
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {transcripts.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Start a live voice session to speak directly with Forge. You can interrupt naturally mid-sentence at any time.
              </p>
            ) : (
              transcripts.map((line) => (
                <div
                  key={line.id}
                  className={`rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                    line.role === 'user'
                      ? 'ml-10 bg-blue-600 text-white'
                      : line.role === 'system'
                      ? 'border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-400'
                      : 'mr-8 border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-200'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{line.text}</p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendTextNudge();
            }}
            className="flex gap-2 border-t border-slate-200 p-4 dark:border-slate-800"
          >
            <input
              type="text"
              disabled={status !== 'live'}
              value={textNudge}
              onChange={(e) => setTextNudge(e.target.value)}
              placeholder={
                status === 'live'
                  ? 'Optional: type a quick prompt or paste a snippet during the call...'
                  : 'Start the voice session above to send messages'
              }
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
            />
            <button
              type="submit"
              disabled={status !== 'live' || !textNudge.trim()}
              aria-label="Send text prompt to live voice session"
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-blue-600 px-3.5 text-white hover:bg-blue-700 disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
