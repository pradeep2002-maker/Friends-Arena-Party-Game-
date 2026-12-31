import { Play, Users, Zap } from 'lucide-react';
import type { GameModeId } from '../../game/types';
import { WORD_CATEGORIES } from '../../game/words';

interface GameSelectionScreenProps {
  onHostMode: (mode: GameModeId) => void;
  onPracticeMode: (mode: GameModeId) => void;
}

export function GameSelectionScreen({ onHostMode, onPracticeMode }: GameSelectionScreenProps) {
  return (
    <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 pt-6 pb-24 md:pb-12 flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Game Modes</h1>
        <p className="text-sm text-slate-300 mt-1">
          30 Tanglish Words · 10 Questions · First correct answer-ku 100 Points!
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Drawing Challenge */}
        <article className="rounded-3xl overflow-hidden bg-[#151029] border border-violet-400/25 flex flex-col">
          <div className="aspect-[4/3] w-full overflow-hidden bg-[#1D1638]">
            <img
              src="/src/assets/images/mode_drawing_art_1798692979238.jpg"
              alt="Drawing Challenge mode illustration"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex flex-col flex-1 gap-4">
            <div>
              <p className="text-xs font-semibold text-cyan-300">
                Up to 6 Teams · 60s Timer · 10 Questions
              </p>
              <h2 className="font-display text-2xl font-extrabold text-white mt-1">
                Drawing Challenge
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Oru player Tanglish word draw pannuvanga, mathavanga chat-la guess pannanum. First
                correct answer 100 pts, apram ovvoru second-kum -2 pts (98, 96, 94...).
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 mt-auto">
              <button
                type="button"
                onClick={() => onHostMode('drawing')}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span>Room Create Pannu</span>
              </button>
              <button
                type="button"
                onClick={() => onPracticeMode('drawing')}
                className="min-h-[48px] px-4 rounded-xl bg-[#211A3D] hover:bg-[#2E2554] text-slate-100 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Practice</span>
              </button>
            </div>
          </div>
        </article>

        {/* Quick Blitz */}
        <article className="rounded-3xl overflow-hidden bg-[#151029] border border-orange-400/25 flex flex-col">
          <div className="aspect-[4/3] w-full overflow-hidden bg-[#1D1638]">
            <img
              src="/src/assets/images/mode_blitz_art_1798692979421.jpg"
              alt="Quick Blitz mode illustration"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex flex-col flex-1 gap-4">
            <div>
              <p className="text-xs font-semibold text-orange-300">
                Up to 6 Teams · 35s Timer · Fast Rounds
              </p>
              <h2 className="font-display text-2xl font-extrabold text-white mt-1">Quick Blitz</h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Speed-aa draw pannu, super fast-aa guess pannu! Ovvoru round-um 35 seconds dhaan,
                fast team jeikum.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 mt-auto">
              <button
                type="button"
                onClick={() => onHostMode('blitz')}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Blitz Start Pannu</span>
              </button>
              <button
                type="button"
                onClick={() => onPracticeMode('blitz')}
                className="min-h-[48px] px-4 rounded-xl bg-[#211A3D] hover:bg-[#2E2554] text-slate-100 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Practice</span>
              </button>
            </div>
          </div>
        </article>
      </div>

      <div className="rounded-2xl bg-[#151029] border border-violet-400/15 p-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span className="font-semibold text-white">Tanglish Words Pack (30 Words)</span>
        <span>{WORD_CATEGORIES.join(' · ')}</span>
      </div>
    </div>
  );
}
