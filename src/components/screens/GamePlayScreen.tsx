import { useEffect, useRef, useState } from 'react';
import { Clock, Eye, LogOut, SkipForward, Trophy, Users, Volume2, VolumeX, Zap } from 'lucide-react';
import { calculateTimeBasedScore, formatQuestionLabel } from '../../game/scoring';
import type { ConnectionState, DrawStroke, RoomPublicState, StrokePoint } from '../../game/types';
import { DrawingCanvas, type DrawingCanvasHandle } from '../DrawingCanvas';
import { GuessChatPanel } from './GuessChatPanel';
import { PlayerAvatar } from '../PlayerAvatar';
import { ConnectionStatus } from '../ArenaChrome';
import { realtimeClient } from '../../services/realtimeClient';
import { soundFx } from '../../services/sound';

interface GamePlayScreenProps {
  room: RoomPublicState;
  currentPlayerId: string;
  connectionState: ConnectionState;
  rttMs: number | null;
  muted: boolean;
  canvasRef: React.RefObject<DrawingCanvasHandle | null>;
  onToggleMute: () => void;
  onSendGuess: (text: string) => void;
  onFinishPracticeRound: () => void;
  onLeaveRoom: () => void;
  onStrokeStart: (stroke: DrawStroke) => void;
  onStrokePoints: (strokeId: string, points: StrokePoint[]) => void;
  onStrokeEnd: (strokeId: string) => void;
  onUndo: () => void;
  onClear: () => void;
}

export function GamePlayScreen({
  room,
  currentPlayerId,
  connectionState,
  rttMs,
  muted,
  canvasRef,
  onToggleMute,
  onSendGuess,
  onFinishPracticeRound,
  onLeaveRoom,
  onStrokeStart,
  onStrokePoints,
  onStrokeEnd,
  onUndo,
  onClear,
}: GamePlayScreenProps) {
  const me = room.players.find((p) => p.playerId === currentPlayerId);
  const drawer = room.players.find((p) => p.playerId === room.drawerId);
  const isDrawer = room.drawerId === currentPlayerId;
  const lastTickRef = useRef<number>(-1);

  const [secondsLeft, setSecondsLeft] = useState<number>(room.settings.roundDurationSec);
  const [liveAvailablePoints, setLiveAvailablePoints] = useState<number>(100);
  const [leaderboardTab, setLeaderboardTab] = useState<'teams' | 'players'>(
    room.settings.teamsEnabled ? 'teams' : 'players',
  );

  useEffect(() => {
    setLeaderboardTab(room.settings.teamsEnabled ? 'teams' : 'players');
  }, [room.settings.teamsEnabled]);

  useEffect(() => {
    const updateTimer = () => {
      const syncedNow = Date.now() + realtimeClient.clockOffsetMs;
      if (!room.roundEndsAt) {
        setSecondsLeft(0);
      } else {
        const sec = Math.max(0, Math.ceil((room.roundEndsAt - syncedNow) / 1000));
        setSecondsLeft(sec);
        if (sec > 0 && sec <= 5 && sec !== lastTickRef.current) {
          lastTickRef.current = sec;
          soundFx.tick();
        }
      }
      if (room.firstCorrectAt) {
        setLiveAvailablePoints(calculateTimeBasedScore(room.firstCorrectAt, syncedNow).points);
      } else {
        setLiveAvailablePoints(100);
      }
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 250);
    return () => window.clearInterval(id);
  }, [room.roundEndsAt, room.firstCorrectAt]);

  const urgent = secondsLeft <= 10 && secondsLeft > 0;
  const questionLabel = formatQuestionLabel(room.currentRound, room.settings.totalRounds);

  return (
    <div className="min-h-screen w-full flex flex-col max-w-[1440px] mx-auto px-3 sm:px-5 py-3 gap-3">
      {/* Compact Game Top HUD */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl bg-[#151029] border border-violet-400/20">
        <div className="flex items-center justify-between md:justify-start gap-3 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`min-w-[54px] h-11 rounded-xl flex items-center justify-center gap-1 font-mono font-bold text-base sm:text-lg tabular-nums shrink-0 ${
                urgent ? 'bg-pink-600 text-white' : 'bg-[#211A3D] text-cyan-300'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span data-testid="round-timer">{secondsLeft}</span>
            </div>

            <div className="min-w-0">
              <p
                data-testid="question-counter"
                className="text-[11px] font-bold text-cyan-300 tracking-wide whitespace-nowrap"
              >
                {questionLabel}
                <span className="hidden sm:inline text-slate-400 font-semibold">
                  {' '}
                  · {room.category ?? 'Tanglish'} · {room.code}
                </span>
              </p>
              {/* Desktop inline word (strictly Tanglish, NO English translation) */}
              <div className="hidden md:flex items-center gap-2 mt-0.5 min-w-0">
                {isDrawer ? (
                  <>
                    <Eye className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs text-amber-200 font-semibold shrink-0">
                      Draw pannu:
                    </span>
                    <span
                      data-testid="secret-word"
                      className="font-display text-xl font-extrabold text-amber-300"
                    >
                      {room.secretWord}
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      data-testid="masked-word"
                      className="font-mono text-lg font-bold tracking-[0.18em] text-white"
                    >
                      {room.maskedWord}
                    </span>
                    <span className="text-xs text-slate-300 shrink-0">
                      ({room.wordLength} letters)
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            {room.practiceMode && (
              <button
                type="button"
                onClick={onFinishPracticeRound}
                aria-label="Next round"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-amber-500/20 text-amber-200 flex items-center justify-center cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Sound on pannu' : 'Mute pannu'}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[#211A3D] text-slate-200 flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              aria-label="Room exit pannu"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[#271739] text-pink-200 flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile full-width word bar (never truncated, strictly Tanglish) */}
        <div className="flex md:hidden items-center justify-center gap-2 pt-2 border-t border-white/10">
          {isDrawer ? (
            <>
              <Eye className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs text-amber-200 font-semibold">Draw pannu:</span>
              <span className="font-display text-lg font-extrabold text-amber-300">
                {room.secretWord}
              </span>
            </>
          ) : (
            <>
              <span className="font-mono text-base font-bold tracking-[0.18em] text-white">
                {room.maskedWord}
              </span>
              <span className="text-xs text-slate-300">({room.wordLength})</span>
            </>
          )}
        </div>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          <div className="mr-2">
            <ConnectionStatus state={connectionState} rttMs={rttMs} />
          </div>
          {room.practiceMode && (
            <button
              type="button"
              onClick={onFinishPracticeRound}
              aria-label="Next round"
              className="min-h-[40px] px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>Next</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Sound on pannu' : 'Mute pannu'}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#211A3D] text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onLeaveRoom}
            aria-label="Room exit pannu"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#271739] text-pink-200 hover:bg-[#3A1E47] flex items-center justify-center cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Time-Based Scoring Status Strip */}
      <div className="px-4 py-2 rounded-xl bg-[#191331] border border-violet-400/20 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
          <Zap className="w-3.5 h-3.5" />
          {room.firstCorrectAt ? (
            <span>
              Ippo correct-aa sonna:{' '}
              <strong className="font-mono text-white tabular-nums">{liveAvailablePoints} pts</strong>
            </span>
          ) : (
            <span>First correct answer: 100 Points! (-2 pts / sec apram)</span>
          )}
        </span>
        <div className="flex items-center gap-2.5 text-slate-300">
          <span
            data-testid="hud-role-badge"
            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider ${
              isDrawer
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
            }`}
          >
            {isDrawer ? 'ROLE: DRAWER' : 'ROLE: GUESSER'}
          </span>
          <span>
            Draw panravanga: <strong className="text-white">{drawer?.nickname ?? '—'}</strong>
          </span>
        </div>
      </div>

      {/* Main Arena Grid: Canvas + Right Chat/Scores */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 items-start">
        {/* Left: Canvas */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <DrawingCanvas
            ref={canvasRef}
            canDraw={isDrawer}
            initialStrokes={room.strokes}
            onStrokeStart={onStrokeStart}
            onStrokePoints={onStrokePoints}
            onStrokeEnd={onStrokeEnd}
            onUndo={onUndo}
            onClear={onClear}
          />
        </div>

        {/* Right: Live Mini Leaderboard + Chat */}
        <div className="lg:col-span-4 flex flex-col gap-3 lg:h-full">
          <div className="rounded-2xl bg-[#151029] border border-violet-400/20 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>Live Leaderboard</span>
              </span>
              {room.settings.teamsEnabled && (
                <div className="flex items-center gap-1 bg-[#0E0A1D] p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setLeaderboardTab('teams')}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      leaderboardTab === 'teams'
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Teams
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaderboardTab('players')}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      leaderboardTab === 'players'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Players
                  </button>
                </div>
              )}
            </div>

            {leaderboardTab === 'teams' && room.settings.teamsEnabled ? (
              <div className="flex flex-col gap-1.5">
                <div className="grid grid-cols-12 px-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <span className="col-span-2">Rank</span>
                  <span className="col-span-7">Team</span>
                  <span className="col-span-3 text-right">Score</span>
                </div>
                {room.teamRankings.map((team, idx) => (
                  <div
                    key={team.teamId}
                    className={`grid grid-cols-12 items-center px-2.5 py-2 rounded-xl text-xs ${
                      idx === 0
                        ? 'bg-amber-500/15 border border-amber-400/35'
                        : 'bg-[#1D1638]'
                    }`}
                  >
                    <span className="col-span-2 font-mono font-bold text-slate-300 tabular-nums">
                      #{idx + 1}
                    </span>
                    <div className="col-span-7 flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: team.color }}
                      />
                      <span className="font-bold text-white truncate">{team.name}</span>
                      <span className="text-[10px] text-slate-400 shrink-0 inline-flex items-center gap-0.5 tabular-nums">
                        <Users className="w-2.5 h-2.5" />
                        {team.memberCount}
                      </span>
                    </div>
                    <span className="col-span-3 text-right font-mono font-bold text-cyan-300 tabular-nums">
                      {room.settings.showScores ? team.score : '—'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex lg:flex-col gap-2 overflow-x-auto pb-0.5 lg:pb-0">
                {room.players.map((p, idx) => (
                  <div
                    key={p.playerId}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl shrink-0 min-w-[140px] lg:min-w-0 ${
                      p.hasGuessedCurrent
                        ? 'bg-emerald-500/15 border border-emerald-400/30'
                        : p.playerId === room.drawerId
                          ? 'bg-violet-500/20 border border-violet-400/35'
                          : 'bg-[#1D1638]'
                    }`}
                  >
                    <span className="font-mono text-xs font-bold text-slate-400 w-4 tabular-nums">
                      {idx + 1}
                    </span>
                    <PlayerAvatar avatarId={p.avatarId} size={30} />
                    <span className="text-xs font-bold text-white truncate flex-1">
                      {p.nickname}
                    </span>
                    <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums">
                      {room.settings.showScores ? p.score : '—'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Chat Panel */}
          <div className="flex-1 min-h-0">
            <GuessChatPanel
              messages={room.chat}
              isDrawer={isDrawer}
              hasGuessed={Boolean(me?.hasGuessedCurrent)}
              roundActive={room.phase === 'playing'}
              questionId={room.currentQuestionId}
              onSendGuess={onSendGuess}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
