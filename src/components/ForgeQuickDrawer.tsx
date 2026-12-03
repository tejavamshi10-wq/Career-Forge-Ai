import { useState } from 'react';
import { Loader2, Send, Sparkles, X } from 'lucide-react';
import type { CareerWorkspaceState, MentorMessage } from '../types/career';

interface ForgeQuickDrawerProps {
  open: boolean;
  onClose: () => void;
  state: CareerWorkspaceState;
  onSendMessage: (question: string) => Promise<void>;
  onOpenFullAgent: () => void;
}

const QUICK_QS = [
  'What should I do today?',
  'What skill am I missing?',
  'How close am I to my target role?',
];

export function ForgeQuickDrawer({
  open,
  onClose,
  state,
  onSendMessage,
  onOpenFullAgent,
}: ForgeQuickDrawerProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSend = async (q: string) => {
    if (!q.trim() || sending) return;
    setErrorMsg(null);
    setSending(true);
    setInput('');
    try {
      await onSendMessage(q.trim());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Forge.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Forge AI Career Agent"
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#11151E]"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Forge Career Agent
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active Context: {state.profile.name} · {state.profile.targetRole}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullAgent();
              }}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Full View
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Forge Drawer"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {state.forgeHistory.map((msg: MentorMessage) => (
            <div
              key={msg.id}
              className={`rounded-lg p-3.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'ml-8 bg-blue-600 text-white'
                  : 'mr-4 border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-200'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" aria-hidden="true" />
              <span>Thinking with your CareerOS context...</span>
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {QUICK_QS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => handleSend(q)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Forge anything about your roadmap..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message to Forge"
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-blue-600 px-3.5 text-white hover:bg-blue-700 disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
