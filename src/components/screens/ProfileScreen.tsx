import { useState } from 'react';
import { Check, Copy, Save } from 'lucide-react';
import { AVATAR_ROSTER } from '../../game/roomState';
import { validateNickname } from '../../game/scoring';
import type { PlayerProfile } from '../../game/types';
import { PlayerAvatar } from '../PlayerAvatar';

interface ProfileScreenProps {
  profile: PlayerProfile;
  onUpdateProfile: (nickname: string, avatarId: string) => void;
}

export function ProfileScreen({ profile, onUpdateProfile }: ProfileScreenProps) {
  const [nickname, setNickname] = useState(profile.nickname);
  const [avatarId, setAvatarId] = useState(profile.avatarId);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateNickname(nickname);
    if (!check.valid) {
      setError(check.error || 'Correct nickname podu.');
      return;
    }
    setError(null);
    onUpdateProfile(check.value, avatarId);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const copyGuestId = async () => {
    try {
      await navigator.clipboard.writeText(profile.guestId);
    } catch {
      // ignore
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 pt-6 pb-24 md:pb-12 flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
          Un Profile
        </h1>
        <p className="text-sm text-slate-300 mt-1">
          Un nickname, avatar, and match stats inga iruku.
        </p>
      </div>

      {/* Identity & Stats */}
      <section className="rounded-3xl bg-[#151029] border border-violet-400/20 p-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <PlayerAvatar avatarId={avatarId} size={72} />
            <div>
              <p className="font-display text-2xl font-extrabold text-white">
                {nickname || profile.nickname}
              </p>
              <button
                type="button"
                onClick={copyGuestId}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300 hover:text-cyan-200 mt-1 cursor-pointer"
              >
                <span>Guest ID: {profile.guestId}</span>
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 border-t border-white/10">
          {[
            { label: 'Games', value: profile.stats.gamesPlayed, color: 'text-white' },
            { label: 'Wins', value: profile.stats.wins, color: 'text-amber-400' },
            { label: 'Correct', value: profile.stats.wordsGuessed, color: 'text-emerald-400' },
            { label: 'Best', value: profile.stats.bestScore, color: 'text-cyan-300' },
            { label: 'Total Pts', value: profile.stats.totalScore, color: 'text-violet-300' },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="text-xs text-slate-400">{stat.label}</p>
              <p className={`font-display text-2xl font-extrabold tabular-nums mt-0.5 ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Edit Form */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-[#151029] border border-violet-400/20 p-6 flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="profile-nickname" className="text-sm font-semibold text-slate-200">
            Nickname Maathu
          </label>
          <input
            id="profile-nickname"
            type="text"
            maxLength={18}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="w-full min-h-[50px] px-4 rounded-xl bg-[#0E0A1D] border border-violet-400/30 text-white text-base font-medium focus:outline-none focus:border-cyan-400"
          />
          {error && <p className="text-xs font-medium text-rose-400">{error}</p>}
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-sm font-semibold text-slate-200">Avatar Select Pannu</span>
          <div className="grid grid-cols-6 gap-2.5">
            {AVATAR_ROSTER.map((av) => {
              const active = avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  aria-label={`Select ${av.name}`}
                  onClick={() => setAvatarId(av.id)}
                  className={`p-1 rounded-2xl flex items-center justify-center transition-all cursor-pointer ${
                    active ? 'ring-2 ring-cyan-400 bg-cyan-500/20 scale-105' : 'hover:bg-white/10'
                  }`}
                >
                  <PlayerAvatar avatarId={av.id} size={46} />
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="min-h-[50px] px-6 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-bold flex items-center justify-center gap-2 self-start cursor-pointer"
        >
          {saved ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
          <span>{saved ? 'Save Aayiduchu!' : 'Save Pannu'}</span>
        </button>
      </form>
    </div>
  );
}
