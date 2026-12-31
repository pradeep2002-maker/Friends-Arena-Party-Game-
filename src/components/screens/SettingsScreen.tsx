import { useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Eye,
  EyeOff,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FIREBASE_SETUP_RULES_SNIPPET, getFirebaseStatus } from '../../services/firebaseClient';
import type { AppSettings, Difficulty } from '../../game/types';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onResetSession: () => void;
}

export function SettingsScreen({ settings, onUpdateSettings, onResetSession }: SettingsScreenProps) {
  const [copiedRules, setCopiedRules] = useState(false);
  const firebaseStatus = getFirebaseStatus();

  const copyRules = async () => {
    try {
      await navigator.clipboard.writeText(FIREBASE_SETUP_RULES_SNIPPET);
    } catch {
      // ignore
    }
    setCopiedRules(true);
    window.setTimeout(() => setCopiedRules(false), 1800);
  };

  return (
    <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 pt-6 pb-24 md:pb-12 flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Settings</h1>
        <p className="text-sm text-slate-300 mt-1">
          Sound, default match settings, and Firebase setup.
        </p>
      </div>

      {/* Audio & Defaults */}
      <section className="rounded-3xl bg-[#151029] border border-violet-400/20 p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {settings.soundEnabled ? (
              <Volume2 className="w-5 h-5 text-cyan-400" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" />
            )}
            <div>
              <p className="font-bold text-white text-sm">Game Sound Effects</p>
              <p className="text-xs text-slate-400">
                Join, correct answer, timer tick, winner sounds
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
            className={`min-h-[44px] px-5 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
              settings.soundEnabled
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-[#211A3D] text-slate-300'
            }`}
          >
            {settings.soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {settings.showScores ? (
              <Eye className="w-5 h-5 text-cyan-400" />
            ) : (
              <EyeOff className="w-5 h-5 text-slate-400" />
            )}
            <div>
              <p className="font-bold text-white text-sm">Live Score Display</p>
              <p className="text-xs text-slate-400">
                Vilayadum bodhu live points kaattalama?
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, showScores: !settings.showScores })}
            className={`min-h-[44px] px-5 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
              settings.showScores
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-[#211A3D] text-slate-300'
            }`}
          >
            {settings.showScores ? 'Score Show' : 'Score Hide'}
          </button>
        </div>

        <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-300">Default Questions</span>
            <div className="grid grid-cols-3 gap-1.5 bg-[#1D1638] p-1 rounded-xl">
              {[5, 10, 15].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, defaultRounds: q })}
                  className={`min-h-[38px] rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                    settings.defaultRounds === q
                      ? 'bg-orange-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-300">Default Difficulty</span>
            <div className="grid grid-cols-3 gap-1.5 bg-[#1D1638] p-1 rounded-xl">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, defaultDifficulty: level })}
                  className={`min-h-[38px] rounded-lg text-xs font-bold capitalize cursor-pointer ${
                    settings.defaultDifficulty === level
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-300">Default Round Timer</span>
            <div className="grid grid-cols-3 gap-1.5 bg-[#1D1638] p-1 rounded-xl">
              {[35, 60, 90].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, defaultDurationSec: sec })}
                  className={`min-h-[38px] rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                    settings.defaultDurationSec === sec
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Backend & Firebase Setup Guide */}
      <section className="rounded-3xl bg-[#151029] border border-violet-400/20 p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Multiplayer Backend & Firebase Setup
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {firebaseStatus.configured
                  ? `Firebase project ${firebaseStatus.projectId} connected.`
                  : 'Built-in live WebSocket server running (multi-device rooms work immediately with zero setup).'}
              </p>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-300 leading-relaxed flex flex-col gap-2 pt-2 border-t border-white/10">
          <p className="font-semibold text-white">Sontha Firebase Realtime Database connect panna:</p>
          <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
            <li>Firebase Console-la project create panni Anonymous Authentication ON pannu.</li>
            <li>
              Realtime Database create panni <span className="font-mono text-cyan-300">database.rules.json</span>{' '}
              rules paste pannu.
            </li>
            <li>
              <span className="font-mono text-cyan-300">.env.example</span>-la irukura keys{' '}
              <span className="font-mono text-cyan-300">.env</span>-la add pannu.
            </li>
            <li>
              <span className="font-mono text-cyan-300">firebase.json</span> use panni deploy pannu.
            </li>
          </ol>
        </div>

        <div className="rounded-2xl bg-[#0B0816] border border-white/10 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
            <span className="text-xs font-semibold text-slate-300 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              database.rules.json (Preview)
            </span>
            <button
              type="button"
              onClick={copyRules}
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedRules ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedRules ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-4 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
            {FIREBASE_SETUP_RULES_SNIPPET}
          </pre>
        </div>
      </section>

      {/* Reset Guest Session */}
      <section className="rounded-3xl bg-[#151029] border border-rose-500/20 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-white">Guest Session Reset</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Nickname, avatar, Guest ID, local stats ellam clear aagum.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetSession}
          className="min-h-[44px] px-5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Sign Out Pannu</span>
        </button>
      </section>
    </div>
  );
}
