import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { AVATAR_ROSTER, generateGuestId } from '../../game/roomState';
import { validateNickname } from '../../game/scoring';
import { PlayerAvatar } from '../PlayerAvatar';
import { FriendsArenaLogo } from '../ArenaChrome';

interface LoginScreenProps {
  initialNickname?: string;
  initialAvatarId?: string;
  existingGuestId?: string;
  pendingRoomCode?: string | null;
  onSubmit: (nickname: string, avatarId: string) => void;
}

export function LoginScreen({
  initialNickname = '',
  initialAvatarId = 'tiger',
  existingGuestId,
  pendingRoomCode,
  onSubmit,
}: LoginScreenProps) {
  const [nickname, setNickname] = useState(initialNickname);
  const [avatarId, setAvatarId] = useState(initialAvatarId);
  const [guestIdPreview, setGuestIdPreview] = useState(existingGuestId || generateGuestId());
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateNickname(nickname);
    if (!check.valid) {
      setError(check.error || 'Correct nickname podu.');
      return;
    }
    setError(null);
    onSubmit(check.value, avatarId);
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden flex items-center justify-center px-4 py-10 bg-[#0B0816]">
      <img
        src="/src/assets/images/splash_arena_bg_1798692978724.jpg"
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-[#0B0816]/65 pointer-events-none" aria-hidden="true" />

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-lg rounded-3xl bg-[#151029]/95 border border-violet-400/25 p-6 sm:p-8 shadow-2xl"
      >
        <div className="flex flex-col items-center text-center gap-3 mb-7">
          <FriendsArenaLogo size="md" />
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-2">
            Guest Login
          </h1>
          <p className="text-sm text-slate-300">
            Email, password edhuvum venda. Nickname podu, avatar select pannu!
          </p>
          {pendingRoomCode && (
            <p className="text-xs font-semibold text-cyan-300 mt-1">
              Room {pendingRoomCode}-kulla direct-ah join aagum
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#1E173A]">
            <PlayerAvatar avatarId={avatarId} size={64} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">
                {nickname.trim() || 'Un Arena Peru'}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="font-mono text-xs text-cyan-300 tabular-nums">
                  Guest ID: {guestIdPreview}
                </span>
                {!existingGuestId && (
                  <button
                    type="button"
                    aria-label="New guest ID"
                    onClick={() => setGuestIdPreview(generateGuestId())}
                    className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="nickname-input" className="text-sm font-semibold text-slate-200">
              Nickname Podu
            </label>
            <input
              id="nickname-input"
              type="text"
              maxLength={18}
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Karthik, Priya, Arjun"
              autoComplete="off"
              className="w-full min-h-[50px] px-4 rounded-xl bg-[#0E0A1D] border border-violet-400/30 text-white placeholder:text-slate-500 text-base font-medium focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25"
            />
            {error && (
              <p role="alert" className="text-xs font-medium text-rose-400">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-semibold text-slate-200">Avatar Select Pannu</span>
            <div className="grid grid-cols-6 gap-2.5" role="radiogroup" aria-label="Avatar select pannu">
              {AVATAR_ROSTER.map((avatar) => {
                const selected = avatarId === avatar.id;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={avatar.name}
                    onClick={() => setAvatarId(avatar.id)}
                    className={`rounded-2xl p-1 transition-all cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      selected
                        ? 'ring-2 ring-cyan-400 bg-cyan-500/20 scale-105'
                        : 'hover:bg-white/10'
                    }`}
                  >
                    <PlayerAvatar avatarId={avatar.id} size={44} />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 active:scale-[0.98] text-white text-base font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer arena-glow-violet"
          >
            <span>Arena-kulla Po</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </motion.section>
    </main>
  );
}
