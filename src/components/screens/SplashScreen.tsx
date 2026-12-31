import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { ArenaTrophy3D } from '../ArenaTrophy3D';
import { FriendsArenaLogo } from '../ArenaChrome';

interface SplashScreenProps {
  onEnter: () => void;
  hasExistingProfile: boolean;
}

export function SplashScreen({ onEnter, hasExistingProfile }: SplashScreenProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEnter]);

  return (
    <main className="relative min-h-screen w-full overflow-hidden flex items-center bg-[#0B0816]">
      <img
        src="/src/assets/images/splash_arena_bg_1798692978724.jpg"
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none select-none"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#0B0816]/90 via-[#0B0816]/55 to-[#0B0816]/75 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-6xl mx-auto w-full px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left gap-6"
        >
          <FriendsArenaLogo size="lg" />

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100 max-w-xl leading-snug text-balance">
            Draw pannu, Tanglish word guess pannu, friends kooda live-ah vilayadu!
          </h1>

          <button
            type="button"
            data-start="true"
            onClick={onEnter}
            className="min-h-[56px] px-9 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-orange-500 hover:brightness-110 active:scale-[0.98] text-white text-lg font-extrabold flex items-center gap-3 transition-all cursor-pointer arena-glow-violet focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{hasExistingProfile ? 'Arena-kulla Po' : 'Game Start Pannu'}</span>
          </button>

          <p className="text-sm text-slate-300/90 font-medium tracking-wide">
            Up to 6 Teams · 30 Tanglish Words · 10 Questions · Live Scoreboard
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 h-[280px] sm:h-[360px] lg:h-[440px] w-full flex items-center justify-center"
        >
          <ArenaTrophy3D variant="splash" />
        </motion.div>
      </div>
    </main>
  );
}
