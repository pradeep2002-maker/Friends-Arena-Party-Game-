import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Trophy, Zap } from 'lucide-react';
import { formatQuestionLabel } from '../../game/scoring';
import type { RoomPublicState } from '../../game/types';
import { PlayerAvatar } from '../PlayerAvatar';
import { realtimeClient } from '../../services/realtimeClient';

interface ScoreboardScreenProps {
  room: RoomPublicState;
  currentPlayerId: string;
  onNextRound: () => void;
}

export function ScoreboardScreen({ room, currentPlayerId, onNextRound }: ScoreboardScreenProps) {
  const [countdown, setCountdown] = useState(5);
  const [tab, setTab] = useState<'teams' | 'players'>(
    room.settings.teamsEnabled ? 'teams' : 'players',
  );

  const summary = room.lastSummary;
  const isHost = room.hostId === currentPlayerId || room.practiceMode;
  const isFinal = room.currentRound >= room.settings.totalRounds;
  const teamRankings = summary?.teamRankings ?? room.teamRankings;
  const standings = summary?.standings ?? room.players;
  const answers = summary?.correctAnswers ?? room.correctAnswersCurrent;

  useEffect(() => {
    const update = () => {
      if (!room.nextPhaseAt) {
        setCountdown(0);
        return;
      }
      const syncedNow = Date.now() + realtimeClient.clockOffsetMs;
      setCountdown(Math.max(0, Math.ceil((room.nextPhaseAt - syncedNow) / 1000)));
    };
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [room.nextPhaseAt]);

  return (
    <main className="min-h-screen w-full flex items-center justify-center px-4 py-10 bg-[#0B0816]">
      <motion.section
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-2xl rounded-3xl bg-[#151029] border border-violet-400/25 p-6 sm:p-8 flex flex-col gap-5 shadow-2xl"
      >
        <div className="text-center flex flex-col items-center gap-2">
          <p className="text-xs font-bold text-cyan-300 tracking-wide">
            {formatQuestionLabel(summary?.round ?? room.currentRound, room.settings.totalRounds)}{' '}
            Mudinjiduchu
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Word:{' '}
            <span className="text-amber-300">{summary?.word ?? room.secretWord}</span>
          </h1>
          <p className="text-xs text-slate-300">
            Category: {summary?.category ?? room.category} · Correct Answers: {answers.length}
          </p>
        </div>

        {/* Fast Correct Answer Breakdown */}
        {answers.length > 0 && (
          <div className="rounded-2xl bg-[#1D1638] border border-emerald-400/25 p-4 flex flex-col gap-2">
            <p className="text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span>Indha Round-oda Correct Answers</span>
            </p>
            <div className="flex flex-col gap-1.5">
              {answers.map((entry) => (
                <div
                  key={entry.playerId}
                  className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-[#140F27]"
                >
                  <span className="text-white font-semibold truncate">
                    #{entry.rank} {entry.nickname}
                    {entry.teamName ? ` (${entry.teamName})` : ''}
                  </span>
                  <span className="font-mono font-bold text-emerald-300 tabular-nums shrink-0 ml-2">
                    +{entry.points} pts · +{entry.elapsedSeconds}s
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Leaderboard Switcher */}
        {room.settings.teamsEnabled && (
          <div className="grid grid-cols-2 gap-1.5 bg-[#0E0A1D] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('teams')}
              className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'teams' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Team Ranking
            </button>
            <button
              type="button"
              onClick={() => setTab('players')}
              className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'players' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Player Ranking
            </button>
          </div>
        )}

        {tab === 'teams' && room.settings.teamsEnabled ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-12 px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <span className="col-span-2">Rank</span>
              <span className="col-span-7">Team</span>
              <span className="col-span-3 text-right">Score</span>
            </div>
            {teamRankings.map((team, idx) => (
              <div
                key={team.teamId}
                className={`grid grid-cols-12 items-center p-3.5 rounded-2xl border ${
                  idx === 0
                    ? 'bg-amber-500/15 border-amber-400/40'
                    : 'bg-[#1D1638] border-white/10'
                }`}
              >
                <div className="col-span-2 font-mono text-sm font-bold text-slate-300 tabular-nums">
                  {idx === 0 ? <Trophy className="w-5 h-5 text-amber-400" /> : `#${idx + 1}`}
                </div>
                <div className="col-span-7 flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: team.color }}
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{team.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {team.correctAnswers} correct · {team.memberCount} players
                    </p>
                  </div>
                </div>
                <span className="col-span-3 text-right font-mono text-xl font-bold text-cyan-300 tabular-nums">
                  {room.settings.showScores ? team.score : '—'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {standings.map((player, idx) => (
              <div
                key={player.playerId}
                className={`p-3.5 rounded-2xl flex items-center gap-3.5 border ${
                  idx === 0
                    ? 'bg-amber-500/15 border-amber-400/40'
                    : 'bg-[#1D1638] border-white/10'
                }`}
              >
                <div className="w-8 font-mono text-base font-bold text-center text-slate-300 tabular-nums shrink-0">
                  {idx === 0 ? <Trophy className="w-5 h-5 text-amber-400 mx-auto" /> : `#${idx + 1}`}
                </div>
                <PlayerAvatar avatarId={player.avatarId} size={42} />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-white truncate">{player.nickname}</p>
                  <p className="text-xs text-slate-400">
                    {player.roundPoints > 0
                      ? `+${player.roundPoints} pts indha round`
                      : 'Indha round points illa'}
                  </p>
                </div>
                <span className="font-mono text-xl font-bold text-cyan-300 tabular-nums">
                  {room.settings.showScores ? player.score : '—'}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-white/10">
          <p className="text-sm text-slate-300 tabular-nums">
            {isFinal
              ? `Final Winner screen ${countdown}s-la varum...`
              : `Next Round ${countdown}s-la start aagum...`}
          </p>
          {isHost && (
            <button
              type="button"
              onClick={onNextRound}
              className="min-h-[48px] px-6 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
            >
              <span>{isFinal ? 'Winner Paarunga' : 'Next Round'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </motion.section>
    </main>
  );
}
