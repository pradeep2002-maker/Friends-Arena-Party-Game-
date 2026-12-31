import { useState } from 'react';
import { ArrowLeft, Check, Eye, EyeOff, Minus, Play, Plus, PlusCircle, Shuffle } from 'lucide-react';
import { WORD_CATEGORIES } from '../../game/words';
import {
  DEFAULT_QUESTION_COUNT,
  DEFAULT_ROUND_TIMER_SEC,
  createDefaultTeams,
} from '../../game/roomState';
import { getTotalRoomCapacity } from '../../game/scoring';
import type {
  AppSettings,
  Difficulty,
  DrawerSelectionMode,
  GameModeId,
  RoomSettings,
  TeamConfig,
  WordCategory,
} from '../../game/types';
import { TeamManager } from '../TeamManager';

interface CreateRoomScreenProps {
  defaultSettings: AppSettings;
  initialMode?: GameModeId;
  onBack: () => void;
  onCreate: (settings: RoomSettings, practiceMode: boolean) => void;
}

const QUESTION_PRESETS = [5, 10, 15, 20, 30];
const TIMER_PRESETS = [30, 45, 60, 90, 120];

export function CreateRoomScreen({
  defaultSettings,
  initialMode = 'drawing',
  onBack,
  onCreate,
}: CreateRoomScreenProps) {
  const [gameMode, setGameMode] = useState<GameModeId>(initialMode);
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultSettings.defaultDifficulty);
  const [totalRounds, setTotalRounds] = useState<number>(
    defaultSettings.defaultRounds || DEFAULT_QUESTION_COUNT,
  );
  const [roundDurationSec, setRoundDurationSec] = useState<number>(
    initialMode === 'blitz' ? 35 : defaultSettings.defaultDurationSec || DEFAULT_ROUND_TIMER_SEC,
  );
  const [teamsEnabled, setTeamsEnabled] = useState<boolean>(true);
  const [teams, setTeams] = useState<TeamConfig[]>(() => createDefaultTeams(2, 5));
  const [soloMaxPlayers, setSoloMaxPlayers] = useState<number>(10);
  const [drawerMode, setDrawerMode] = useState<DrawerSelectionMode>('rotate');
  const [randomWords, setRandomWords] = useState<boolean>(true);
  const [showScores, setShowScores] = useState<boolean>(defaultSettings.showScores ?? true);
  const [categories, setCategories] = useState<WordCategory[]>([...WORD_CATEGORIES]);

  const toggleCategory = (cat: WordCategory) => {
    setCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((c) => c !== cat) : prev;
      }
      return [...prev, cat];
    });
  };

  const handleModeChange = (mode: GameModeId) => {
    setGameMode(mode);
    setRoundDurationSec(mode === 'blitz' ? 35 : 60);
  };

  const handleTeamsChange = (nextEnabled: boolean, nextTeams: TeamConfig[]) => {
    setTeamsEnabled(nextEnabled);
    setTeams(nextTeams);
  };

  const effectiveMaxPlayers = getTotalRoomCapacity(teamsEnabled, teams, soloMaxPlayers);

  const buildSettings = (): RoomSettings => ({
    gameMode,
    difficulty,
    totalRounds: Math.max(1, Math.min(30, totalRounds)),
    roundDurationSec: Math.max(20, Math.min(180, roundDurationSec)),
    maxPlayers: effectiveMaxPlayers,
    categories,
    teamsEnabled,
    teams,
    drawerMode,
    selectedDrawerId: null,
    randomWords,
    showScores,
  });

  return (
    <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 pt-6 pb-24 md:pb-12 flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Home-ku po"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#151029] border border-violet-400/20 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Room Create Pannu
          </h1>
          <p className="text-sm text-slate-300">
            Teams, questions, timer set panni 6-letter code share pannu.
          </p>
        </div>
      </div>

      <section className="rounded-3xl bg-[#151029] border border-violet-400/20 p-5 sm:p-6 flex flex-col gap-6">
        {/* Game Mode */}
        <div className="flex flex-col gap-2.5">
          <span className="text-sm font-semibold text-slate-200">Game Mode</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {([
              { id: 'drawing', title: 'Drawing Challenge', sub: '60s classic draw & guess' },
              { id: 'blitz', title: 'Quick Blitz', sub: '35s fast round & speed bonus' },
            ] as const).map((item) => {
              const active = gameMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleModeChange(item.id)}
                  className={`p-4 rounded-2xl text-left border transition-all cursor-pointer ${
                    active
                      ? 'bg-violet-600/25 border-violet-400 text-white'
                      : 'bg-[#1D1638] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <p className="font-display font-bold text-base">{item.title}</p>
                  <p className="text-xs opacity-80 mt-0.5">{item.sub}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Team Customization */}
        <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
          <TeamManager
            teamsEnabled={teamsEnabled}
            teams={teams}
            canEdit={true}
            onChange={handleTeamsChange}
          />

          {!teamsEnabled && (
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#1D1638] border border-white/10">
              <span className="text-xs sm:text-sm font-semibold text-slate-200">
                Total Players (Solo)
              </span>
              <div className="flex items-center gap-1.5 bg-[#0E0A1D] p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  aria-label="Decrease solo players"
                  onClick={() => setSoloMaxPlayers((n) => Math.max(2, n - 1))}
                  className="min-w-[34px] min-h-[34px] rounded-lg bg-[#211A3D] text-white flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-bold text-white tabular-nums">
                  {soloMaxPlayers}
                </span>
                <button
                  type="button"
                  aria-label="Increase solo players"
                  onClick={() => setSoloMaxPlayers((n) => Math.min(60, n + 1))}
                  className="min-w-[34px] min-h-[34px] rounded-lg bg-[#211A3D] text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Questions Count & Timer */}
        <div className="pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-200">Questions Count</span>
              <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums">
                {totalRounds} Questions
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-[#1D1638] p-1 rounded-xl">
              {QUESTION_PRESETS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setTotalRounds(q)}
                  className={`flex-1 min-h-[40px] rounded-lg text-xs sm:text-sm font-bold tabular-nums cursor-pointer ${
                    totalRounds === q ? 'bg-violet-600 text-white' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease question count"
                onClick={() => setTotalRounds((n) => Math.max(1, n - 1))}
                className="min-w-[36px] min-h-[36px] rounded-lg bg-[#1D1638] text-white flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min={1}
                max={30}
                aria-label="Custom question count"
                value={totalRounds}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) setTotalRounds(Math.max(1, Math.min(30, Math.floor(val))));
                }}
                className="w-20 min-h-[36px] rounded-lg bg-[#0E0A1D] border border-violet-400/25 text-center text-white font-mono text-sm font-bold tabular-nums focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                aria-label="Increase question count"
                onClick={() => setTotalRounds((n) => Math.min(30, n + 1))}
                className="min-w-[36px] min-h-[36px] rounded-lg bg-[#1D1638] text-white flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-400">Default: 10 (max 30)</span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-200">Round Timer</span>
              <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums">
                {roundDurationSec}s
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-[#1D1638] p-1 rounded-xl">
              {TIMER_PRESETS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setRoundDurationSec(t)}
                  className={`flex-1 min-h-[40px] rounded-lg text-xs sm:text-sm font-bold tabular-nums cursor-pointer ${
                    roundDurationSec === t ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {t}s
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              First correct: 100 pts · Apram -2 pts per second.
            </p>
          </div>
        </div>

        {/* Drawer Selection & Match Toggles */}
        <div className="pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-semibold text-slate-200">Yaar Draw Pannuvanga?</span>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'rotate', label: 'Rotate' },
                { id: 'host', label: 'Host Only' },
                { id: 'manual', label: 'Manual' },
              ] as const).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDrawerMode(item.id)}
                  className={`min-h-[42px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    drawerMode === item.id
                      ? 'bg-orange-500 text-slate-950'
                      : 'bg-[#1D1638] text-slate-300 hover:bg-[#28204B]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-semibold text-slate-200">Word & Score Options</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRandomWords((v) => !v)}
                className={`min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border transition-colors ${
                  randomWords
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-[#1D1638] border-white/10 text-slate-400'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>{randomWords ? 'Random On' : 'Order Wise'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowScores((v) => !v)}
                className={`min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border transition-colors ${
                  showScores
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                    : 'bg-[#1D1638] border-white/10 text-slate-400'
                }`}
              >
                {showScores ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{showScores ? 'Score Show' : 'Score Hide'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Difficulty */}
        <div className="pt-4 border-t border-white/10 flex flex-col gap-2.5">
          <span className="text-sm font-semibold text-slate-200">Difficulty Level</span>
          <div className="grid grid-cols-3 gap-2.5">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficulty(level)}
                className={`min-h-[44px] rounded-xl font-bold text-sm capitalize transition-colors cursor-pointer ${
                  difficulty === level
                    ? level === 'easy'
                      ? 'bg-emerald-600 text-white'
                      : level === 'medium'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-pink-600 text-white'
                    : 'bg-[#1D1638] text-slate-300 hover:bg-[#28204B]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Categories */}
        <div className="flex flex-col gap-2.5">
          <span className="text-sm font-semibold text-slate-200">
            30 Tanglish Words Pack (Repeat aagadhu!)
          </span>
          <div className="flex flex-wrap gap-2">
            {WORD_CATEGORIES.map((cat) => {
              const selected = categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                      : 'bg-[#1D1638] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" />}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => onCreate(buildSettings(), false)}
            className="min-h-[54px] px-6 rounded-2xl bg-violet-600 hover:bg-violet-500 active:scale-[0.98] text-white font-extrabold flex items-center justify-center gap-2 cursor-pointer arena-glow-violet"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Room Create Pannu</span>
          </button>
          <button
            type="button"
            onClick={() => onCreate(buildSettings(), true)}
            className="min-h-[54px] px-6 rounded-2xl bg-[#271739] hover:bg-[#341E4C] border border-pink-400/30 text-pink-200 font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-5 h-5" />
            <span>Solo Practice Start</span>
          </button>
        </div>
      </section>
    </div>
  );
}
