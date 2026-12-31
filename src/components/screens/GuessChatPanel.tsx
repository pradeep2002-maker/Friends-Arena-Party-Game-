import { useEffect, useRef, useState } from 'react';
import { Lock, Send } from 'lucide-react';
import { DRAWER_CHAT_BLOCKED_MESSAGE } from '../../game/scoring';
import type { ChatMessage } from '../../game/types';

interface GuessChatPanelProps {
  messages: ChatMessage[];
  isDrawer: boolean;
  hasGuessed: boolean;
  roundActive: boolean;
  questionId?: string | null;
  onSendGuess: (text: string) => void;
}

export function GuessChatPanel({
  messages,
  isDrawer,
  hasGuessed,
  roundActive,
  questionId,
  onSendGuess,
}: GuessChatPanelProps) {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const drawerSendLocked = roundActive && isDrawer;

  // Clear typed text cleanly when switching roles/questions so draft text never leaks
  useEffect(() => {
    setText('');
  }, [isDrawer, questionId]);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (drawerSendLocked) return;
    const cleaned = text.trim();
    if (!cleaned) return;
    onSendGuess(cleaned);
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!drawerSendLocked) return;
    // Block Enter and any shortcut combinations from submitting messages for the drawer
    if (e.key === 'Enter' || e.key === 'Return' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'enter')) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const placeholder = !roundActive
    ? 'Friends kooda chat pannu...'
    : isDrawer
      ? 'Type pannalam, aana send aagadhu...'
      : hasGuessed
        ? 'Correct! Mathavangala cheer pannu...'
        : 'Tanglish answer type pannu...';

  return (
    <section
      aria-label="Live guessing chat"
      className="flex flex-col rounded-2xl bg-[#151029] border border-violet-400/20 overflow-hidden h-[320px] lg:h-full lg:min-h-[380px]"
    >
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-display text-sm font-bold text-white truncate">Live Guess Chat</h2>
          {roundActive && (
            <span
              data-testid="chat-role-badge"
              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider shrink-0 ${
                drawerSendLocked
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
              }`}
            >
              {drawerSendLocked ? 'DRAWER' : 'GUESSER'}
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">{messages.length} msgs</span>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-2">
        {messages.length === 0 ? (
          <p className="text-xs text-slate-500 text-center my-auto px-4">
            Inga answer type pannu — correct-aa sonna points kedaikum!
          </p>
        ) : (
          messages.map((msg) => {
            if (msg.type === 'correct') {
              return (
                <div
                  key={msg.id}
                  className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs font-bold"
                >
                  {msg.text}
                </div>
              );
            }
            if (msg.type === 'wrong') {
              return (
                <div
                  key={msg.id}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs font-semibold"
                >
                  {msg.nickname ? `${msg.nickname}: ` : ''}
                  {msg.text}
                </div>
              );
            }
            if (msg.type === 'close') {
              return (
                <div
                  key={msg.id}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-200 text-xs font-semibold"
                >
                  {msg.text}
                </div>
              );
            }
            if (msg.type === 'system' || msg.type === 'join' || msg.type === 'leave') {
              return (
                <p key={msg.id} className="text-[11px] text-cyan-300/90 px-1 font-medium">
                  {msg.text}
                </p>
              );
            }
            return (
              <div key={msg.id} className="text-xs leading-snug px-2 py-1 rounded-lg bg-white/[0.04]">
                <span className="font-bold text-violet-300 mr-1.5">{msg.nickname}:</span>
                <span className="text-slate-100 break-words">{msg.text}</span>
              </div>
            );
          })
        )}
      </div>

      {/* Required drawer restriction notice */}
      {drawerSendLocked && (
        <div
          data-testid="drawer-chat-lock-banner"
          role="status"
          className="mx-2.5 mt-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[11px] font-bold flex items-center gap-2 shrink-0"
        >
          <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{DRAWER_CHAT_BLOCKED_MESSAGE}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-2.5 border-t border-white/10 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={text}
          maxLength={64}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Guess input"
          data-testid="guess-input"
          enterKeyHint={drawerSendLocked ? 'done' : 'send'}
          className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-[#0B0816] border border-violet-400/25 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
        />
        <button
          type="submit"
          disabled={drawerSendLocked}
          aria-disabled={drawerSendLocked}
          aria-label={drawerSendLocked ? 'Send disabled for drawer' : 'Send guess'}
          data-testid="guess-send-btn"
          className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            drawerSendLocked
              ? 'bg-slate-700/60 text-slate-400 cursor-not-allowed opacity-60'
              : 'bg-violet-600 hover:bg-violet-500 text-white cursor-pointer'
          }`}
        >
          {drawerSendLocked ? <Lock className="w-4 h-4" /> : <Send className="w-4 h-4" />}
        </button>
      </form>
    </section>
  );
}
