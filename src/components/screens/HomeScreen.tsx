import { motion } from 'framer-motion';
import { ArrowRight, KeyRound, Play, PlusCircle, Sparkles, Trophy, Users } from 'lucide-react';
import { TANGLISH_WORDS, WORD_CATEGORIES } from '../../game/words';
import type { ConnectionState, GameModeId, PlayerProfile, ScreenId } from '../../game/types';
import { PlayerAvatar } from '../PlayerAvatar';
import { ConnectionStatus, FriendsArenaLogo } from '../ArenaChrome';

interface HomeScreenProps {
  profile: PlayerProfile;
  connectionState: ConnectionState;
  rttMs: number | null;
  resumeRoomCode: string | null;
  onNavigate: (screen: ScreenId) => void;
  onQuickPractice: (mode: GameModeId) => void;
  onResumeRoom: () => void;
  onDismissResume: () => void;
}

export function HomeScreen({
  profile,
  connectionState,
  rttMs,
  resumeRoomCode,
  onNavigate,
  onQuickPractice,
  onResumeRoom,
  onDismissResume,
}: HomeScreenProps) {
  const sampleWords = TANGLISH_WORDS.slice(0, 10).map((w) => w.word).join(' · ');

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-5 pb-24 md:pb-12 flex flex-col gap-6">
      <div className="flex md:hidden items-center justify-between">
        <FriendsArenaLogo size="sm" />
        <ConnectionStatus state={connectionState} rttMs={rttMs} />
      </div>

      {resumeRoomCode && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#1C2A45] border border-cyan-400/35">
          <div>
            <p className="text-sm font-bold text-white">Pazhaya Game Irukku!</p>
            <p className="text-xs text-cyan-200 mt-0.5">
              Room <span className="font-mono font-bold">{resumeRoomCode}</span>-kulla thirumba join pannu
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDismissResume}
              className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              Venaam
            </button>
            <button
              type="button"
              onClick={onResumeRoom}
              className="min-h-[44px] px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              Reconnect Pannu
            </button>
          </div>
        </div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
      >
        <div className="lg:col-span-8 rounded-3xl bg-[#151029] border border-violet-400/20 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex items-center gap-4">
            <PlayerAvatar avatarId={profile.avatarId} size={60} />
            <div className="min-w-0">
              <p className="text-xs font-medium text-cyan-300">
                Vanakkam · {profile.guestId}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white truncate">
                {profile.nickname}
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="min-h-[58px] px-5 rounded-2xl bg-violet-600 hover:bg-violet-500 active:scale-[0.98] text-white font-bold flex items-center justify-center gap-2 transition-all cursor-pointer arena-glow-violet whitespace-nowrap"
            >
              <PlusCircle className="w-5 h-5" />
              <span>Room Create Pannu</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('join')}
              className="min-h-[58px] px-5 rounded-2xl bg-[#1E2B4A] hover:bg-[#253760] active:scale-[0.98] text-cyan-200 border border-cyan-400/30 font-bold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              <KeyRound className="w-5 h-5" />
              <span>Room Join Pannu</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickPractice('drawing')}
              className="min-h-[58px] px-5 rounded-2xl bg-[#271739] hover:bg-[#341E4C] active:scale-[0.98] text-pink-200 border border-pink-400/30 font-bold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5" />
              <span>Solo Practice</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-3xl bg-[#151029] border border-violet-400/20 p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Un Score Stats</h2>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
            >
              Profile
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 py-1">
            <div>
              <p className="text-xs text-slate-400">Matches</p>
              <p className="font-display text-2xl font-extrabold text-white tabular-nums mt-0.5">
                {profile.stats.gamesPlayed}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Winner</p>
              <p className="font-display text-2xl font-extrabold text-amber-400 tabular-nums mt-0.5">
                {profile.stats.wins}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Correct</p>
              <p className="font-display text-2xl font-extrabold text-emerald-400 tabular-nums mt-0.5">
                {profile.stats.wordsGuessed}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Best Score</p>
              <p className="font-display text-2xl font-extrabold text-cyan-300 tabular-nums mt-0.5">
                {profile.stats.bestScore}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-violet-300" />
              Up to 6 Teams
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              30 Tanglish words
            </span>
          </div>
        </div>
      </motion.section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold text-white">Game Modes</h2>
          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="text-sm font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Ella Modes</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="group text-left rounded-3xl overflow-hidden bg-[#151029] border border-violet-400/20 hover:border-violet-400/50 transition-all cursor-pointer flex flex-col"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#1C1436]">
              <img
                src="/src/assets/images/mode_drawing_art_1798692979238.jpg"
                alt="Drawing Challenge illustration"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-5 flex flex-col gap-1.5">
              <p className="text-xs font-medium text-cyan-300">10 Questions · 60s Timer · 100 pts First Answer</p>
              <h3 className="font-display text-xl font-extrabold text-white">Drawing Challenge</h3>
              <p className="text-sm text-slate-300">
                Tanglish word-ah draw pannu! First correct answer-ku 100 points, apram second-ku -2 pts.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onQuickPractice('blitz')}
            className="group text-left rounded-3xl overflow-hidden bg-[#151029] border border-violet-400/20 hover:border-orange-400/50 transition-all cursor-pointer flex flex-col"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#1C1436]">
              <img
                src="/src/assets/images/mode_blitz_art_1798692979421.jpg"
                alt="Quick Blitz illustration"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-5 flex flex-col gap-1.5">
              <p className="text-xs font-medium text-orange-300">Fast Mode · 35s Timer · Quick Hints</p>
              <h3 className="font-display text-xl font-extrabold text-white">Quick Blitz</h3>
              <p className="text-sm text-slate-300">
                Vegamaa draw pannu, vegamaa guess pannu! 10 questions fast-ah mudikkalaam.
              </p>
            </div>
          </button>
        </div>
      </section>

      <section className="rounded-3xl bg-[#151029] border border-violet-400/15 p-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-400" />
            <span>30 Tanglish Words Pack</span>
          </h2>
          <span className="text-xs text-slate-400">
            {WORD_CATEGORIES.join(' · ')}
          </span>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          {sampleWords} · innum 20 words! Oru match-la oru word kooda repeat aagadhu.
        </p>
      </section>
    </div>
  );
}
