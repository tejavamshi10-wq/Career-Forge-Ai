import { useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquare, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import type { CareerWorkspaceState, MentorMessage } from '../types/career';
import { sendChatbotMessage } from '../lib/api';

interface GeminiChatbotProps {
  workspaceState?: CareerWorkspaceState | null;
  hidden?: boolean;
}

const SESSION_CHAT_KEY = 'careerforge_gemini_chatbot_v1';

const GENERAL_STARTERS = [
  'How do I use CareerForge AI?',
  'Explain Arrays vs Hash Maps',
  'What project fits a 1st-year CS student?',
  'Give me a 30-min study plan today',
];

const WORKSPACE_STARTERS = [
  'Explain my biggest skill gap',
  'Quiz me on my target role',
  'How should I structure my next project?',
  'Give me a 30-min study plan today',
];

function createWelcomeMessage(workspaceState?: CareerWorkspaceState | null): MentorMessage {
  return {
    id: 'gemini-welcome',
    role: 'assistant',
    content: workspaceState
      ? `Hi ${workspaceState.profile.name}! I'm your CareerForge Gemini Chatbot. Ask me anything about ${workspaceState.profile.targetRole} prep, coding concepts, debugging, or your next project milestone.`
      : `Hi! I'm the CareerForge Gemini Chatbot. Ask me about software & tech career paths, DSA fundamentals, starter project ideas, or how CareerForge AI builds your roadmap.`,
    timestamp: new Date().toISOString(),
  };
}

function loadSessionHistory(workspaceState?: CareerWorkspaceState | null): MentorMessage[] {
  try {
    const raw = sessionStorage.getItem(SESSION_CHAT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MentorMessage[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [createWelcomeMessage(workspaceState)];
}

export function GeminiChatbot({ workspaceState = null, hidden = false }: GeminiChatbotProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<MentorMessage[]>(() =>
    loadSessionHistory(workspaceState)
  );
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);

  const sendingRef = useRef(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_CHAT_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, isSending]);

  if (hidden) return null;

  const starters = workspaceState ? WORKSPACE_STARTERS : GENERAL_STARTERS;

  const sendPrompt = async (rawText: string, skipAppendUser = false) => {
    const trimmed = rawText.trim();
    if (!trimmed || sendingRef.current) return;

    sendingRef.current = true;
    setIsSending(true);
    setErrorMsg(null);
    setFailedPrompt(null);

    const historySnapshot = messages.filter((m) => m.id !== 'gemini-welcome');

    if (!skipAppendUser) {
      const userMsg: MentorMessage = {
        id: `gc-${Date.now()}-u`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }

    try {
      const { reply } = await sendChatbotMessage({
        message: trimmed,
        history: historySnapshot,
        workspaceState,
      });

      const assistantMsg: MentorMessage = {
        id: `gc-${Date.now()}-a`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Gemini right now.');
      setFailedPrompt(trimmed);
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  const handleClearChat = () => {
    if (sendingRef.current) return;
    setErrorMsg(null);
    setFailedPrompt(null);
    setMessages([createWelcomeMessage(workspaceState)]);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Gemini Career Chatbot"
        className="fixed right-5 bottom-5 z-40 inline-flex min-h-[44px] items-center gap-2.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap"
      >
        <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Gemini Chat</span>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="CareerForge Gemini Chatbot"
      className="fixed right-4 bottom-4 z-40 flex h-[min(560px,calc(100vh-2rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl sm:right-5 sm:bottom-5 dark:border-slate-800 dark:bg-[#11151E]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
              Gemini Career Chatbot
            </h2>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {workspaceState
                ? `${workspaceState.profile.name} · ${workspaceState.profile.targetRole}`
                : 'Career, DSA & Project Assistant'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleClearChat}
            disabled={isSending}
            aria-label="Reset conversation"
            title="Reset conversation"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Minimize Gemini Chatbot"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'ml-8 bg-blue-600 text-white'
                : 'mr-4 border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-200'
            }`}
          >
            <p className="whitespace-pre-wrap break-words">{msg.content}</p>
          </div>
        ))}

        {isSending && (
          <div
            aria-live="polite"
            className="mr-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-300"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" aria-hidden="true" />
            <span>Gemini is thinking...</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <p className="font-medium">{errorMsg}</p>
            {failedPrompt && (
              <button
                type="button"
                disabled={isSending}
                onClick={() => sendPrompt(failedPrompt, true)}
                className="mt-2 font-semibold text-red-700 underline hover:no-underline dark:text-red-300"
              >
                Retry message
              </button>
            )}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Starter Prompts & Input */}
      <div className="border-t border-slate-200 p-3.5 dark:border-slate-800">
        {messages.length <= 2 && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {starters.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => sendPrompt(q)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-xs font-medium text-slate-700 transition-colors hover:border-blue-500 hover:text-blue-600 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Gemini about coding, skills, or projects..."
            aria-label="Message Gemini Career Chatbot"
            disabled={isSending}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message to Gemini Chatbot"
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg bg-blue-600 px-3.5 text-white transition-colors hover:bg-blue-700 disabled:opacity-40"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
