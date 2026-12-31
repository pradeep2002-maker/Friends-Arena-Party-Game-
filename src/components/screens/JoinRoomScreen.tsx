import { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Search, Users } from 'lucide-react';
import { parseRoomCodeFromInput } from '../../game/roomState';
import { validateRoomCode } from '../../game/scoring';

interface RoomPreview {
  code: string;
  phase: string;
  playerCount: number;
  maxPlayers: number;
  difficulty: string;
  gameMode: string;
  totalRounds: number;
  hostNickname: string;
  teamsEnabled?: boolean;
  teamCount?: number;
}

interface JoinRoomScreenProps {
  initialInput?: string;
  errorMessage?: string | null;
  onBack: () => void;
  onJoin: (code: string) => void;
}

export function JoinRoomScreen({
  initialInput = '',
  errorMessage,
  onBack,
  onJoin,
}: JoinRoomScreenProps) {
  const [rawInput, setRawInput] = useState(initialInput);
  const [preview, setPreview] = useState<RoomPreview | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const parsedCode = parseRoomCodeFromInput(rawInput);

  useEffect(() => {
    if (parsedCode.length !== 6) {
      setPreview(null);
      setLookupError(null);
      return;
    }
    let cancelled = false;
    setChecking(true);
    setLookupError(null);
    fetch(`/api/rooms/${encodeURIComponent(parsedCode)}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setPreview(null);
          setLookupError(data.error || 'Indha room kedaikala.');
        } else {
          setPreview(data as RoomPreview);
        }
      })
      .catch(() => {
        if (!cancelled) setLookupError('Server connect aagala. Thirumba try pannu.');
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [parsedCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateRoomCode(parsedCode);
    if (!check.valid) {
      setLookupError(check.error || 'Correct 6-letter code podu.');
      return;
    }
    onJoin(check.code);
  };

  return (
    <div className="max-w-xl mx-auto w-full px-4 sm:px-6 pt-6 pb-24 md:pb-12 flex flex-col gap-6">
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
            Room Join Pannu
          </h1>
          <p className="text-sm text-slate-300">
            6-letter room code podu, illana friend anupuna invite link paste pannu.
          </p>
        </div>
      </div>

      <section className="rounded-3xl bg-[#151029] border border-violet-400/20 p-6 flex flex-col gap-5">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="room-code-input" className="text-sm font-semibold text-slate-200">
              Room Code illana Invite Link
            </label>
            <div className="relative">
              <KeyRound className="w-5 h-5 text-cyan-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="room-code-input"
                type="text"
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="e.g. ARENA9 illana https://.../?room=ARENA9"
                autoComplete="off"
                className="w-full min-h-[54px] pl-12 pr-4 rounded-2xl bg-[#0E0A1D] border border-violet-400/30 text-white font-mono text-base tracking-wide placeholder:font-sans placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25"
              />
            </div>
          </div>

          {checking && (
            <p className="text-xs text-slate-400 inline-flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              Room {parsedCode} check aagudhu...
            </p>
          )}

          {preview && (
            <div className="p-4 rounded-2xl bg-[#1C2A45] border border-cyan-400/30 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-base font-bold text-cyan-300">{preview.code}</span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-white tabular-nums">
                  <Users className="w-3.5 h-3.5 text-cyan-300" />
                  {preview.playerCount}/{preview.maxPlayers}
                </span>
              </div>
              <p className="text-xs text-slate-200">
                Host: {preview.hostNickname} ·{' '}
                {preview.teamsEnabled && preview.teamCount ? `${preview.teamCount} Teams · ` : 'Solo · '}
                {preview.gameMode === 'blitz' ? 'Quick Blitz' : 'Drawing Challenge'} ·{' '}
                {preview.totalRounds} Questions
              </p>
            </div>
          )}

          {(lookupError || errorMessage) && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {lookupError || errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={parsedCode.length !== 6}
            className="w-full min-h-[54px] rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-extrabold text-base transition-colors cursor-pointer arena-glow-cyan"
          >
            Room Join Pannu
          </button>
        </form>
      </section>
    </div>
  );
}
