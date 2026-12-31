import { motion } from 'framer-motion';
import { Award, Home, LogOut, RotateCcw, Trophy } from 'lucide-react';
import type { RoomPublicState } from '../../game/types';
import { PlayerAvatar } from '../PlayerAvatar';
import { ArenaTrophy3D } from '../ArenaTrophy3D';
import { ConfettiBurst } from '../ConfettiBurst';

interface WinnerScreenProps {
  room: RoomPublicState;
  currentPlayerId: string;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onExitRoom: () => void;
}

export function WinnerScreen({
  room,
  currentPlayerId,
  onPlayAgain,
  onBackToLobby,
  onExitRoom,
}: WinnerScreenProps) {
  const winner = room.winner ?? room.players[0];
  const winningTeam = room.winningTeam ?? room.teamRankings[0] ?? null;
  const isHost = room.hostId === currentPlayerId;
  const podium = room.players.slice(0, 3);

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden flex items-center justify-center px-4 py-8 bg-[#0B0816]">
      <img
        src="/src/assets/images/splash_arena_bg_1798692978724.jpg"
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-60 pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-[#0B0816]/70 pointer-events-none" aria-hidden="true" />
      <ConfettiBurst />

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-30 w-full max-w-5xl rounded-3xl bg-[#151029]/95 border border-amber-400/35 p-5 sm:p-8 shadow-2xl flex flex-col gap-6"
      >
        {/* Top Trophy + Winner Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex flex-col items-center gap-3">
            <div className="h-[210px] sm:h-[250px] w-full">
              <ArenaTrophy3D variant="winner" />
            </div>
            <div className="text-center flex flex-col items-center gap-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
                Game Mudinjiduchu!
              </p>
              {room.settings.teamsEnabled && winningTeam ? (
                <>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-full inline-block"
                      style={{ backgroundColor: winningTeam.color }}
                    />
                    <span>Winner: {winningTeam.name}!</span>
                  </h1>
                  <p className="font-mono text-2xl font-bold text-amber-400 tabular-nums">
                    {winningTeam.score} pts
                  </p>
                </>
              ) : (
                winner && (
                  <>
                    <PlayerAvatar avatarId={winner.avatarId} size={58} />
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                      Winner: {winner.nickname}!
                    </h1>
                    <p className="font-mono text-2xl font-bold text-amber-400 tabular-nums">
                      {winner.score} pts
                    </p>
                  </>
                )
              )}
              <p className="text-xs text-slate-300 mt-1">
                {room.settings.totalRounds} Questions · Total Correct Answers:{' '}
                <strong className="text-emerald-300 tabular-nums">
                  {room.totalCorrectInMatch}
                </strong>
              </p>
            </div>
          </div>

          {/* 1st / 2nd / 3rd Podium + Team Rankings */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Top 3 Player Podium */}
            <div>
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2 mb-3">
                <Award className="w-5 h-5 text-amber-400" />
                <span>Top Players Podium</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {podium.map((player, idx) => (
                  <div
                    key={player.playerId}
                    className={`p-3.5 rounded-2xl flex flex-col items-center text-center gap-1.5 border ${
                      idx === 0
                        ? 'bg-amber-500/20 border-amber-400/50'
                        : idx === 1
                          ? 'bg-cyan-500/15 border-cyan-400/35'
                          : 'bg-pink-500/15 border-pink-400/30'
                    }`}
                  >
                    <span className="text-xs font-extrabold text-amber-300">
                      {idx === 0 ? '1st Place' : idx === 1 ? '2nd Place' : '3rd Place'}
                    </span>
                    <PlayerAvatar avatarId={player.avatarId} size={46} />
                    <p className="font-bold text-sm text-white truncate max-w-full">
                      {player.nickname}
                    </p>
                    <p className="font-mono text-base font-bold text-cyan-300 tabular-nums">
                      {player.score} pts
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Final Team Rankings */}
            {room.settings.teamsEnabled && room.teamRankings.length > 0 && (
              <div className="flex flex-col gap-2">
                <h2 className="font-display text-lg font-bold text-white">Team Rankings</h2>
                <div className="grid grid-cols-12 px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <span className="col-span-2">Rank</span>
                  <span className="col-span-6">Team</span>
                  <span className="col-span-2 text-center">Correct</span>
                  <span className="col-span-2 text-right">Score</span>
                </div>
                {room.teamRankings.map((team, idx) => (
                  <div
                    key={team.teamId}
                    className={`grid grid-cols-12 items-center px-3 py-2.5 rounded-2xl border ${
                      idx === 0
                        ? 'bg-amber-500/15 border-amber-400/45'
                        : 'bg-[#1D1638] border-white/10'
                    }`}
                  >
                    <span className="col-span-2 font-mono text-sm font-bold text-slate-300 tabular-nums">
                      {idx === 0 ? <Trophy className="w-4 h-4 text-amber-400" /> : `#${idx + 1}`}
                    </span>
                    <div className="col-span-6 flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: team.color }}
                      />
                      <span className="font-bold text-sm text-white truncate">{team.name}</span>
                    </div>
                    <span className="col-span-2 text-center font-mono text-xs text-emerald-300 tabular-nums">
                      {team.correctAnswers}
                    </span>
                    <span className="col-span-2 text-right font-mono text-base font-bold text-white tabular-nums">
                      {team.score}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Full Individual Scoreboard */}
        <div className="flex flex-col gap-2 pt-4 border-t border-white/10">
          <h2 className="font-display text-base font-bold text-white">Ellaroda Individual Score</h2>
          <div className="overflow-x-auto">
            <div className="min-w-[440px] flex flex-col gap-1.5">
              <div className="grid grid-cols-12 px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <span className="col-span-1">#</span>
                <span className="col-span-5">Player</span>
                <span className="col-span-2 text-center">Correct</span>
                <span className="col-span-2 text-center">Played</span>
                <span className="col-span-2 text-right">Points</span>
              </div>
              {room.players.map((p, idx) => (
                <div
                  key={p.playerId}
                  className="grid grid-cols-12 items-center px-3 py-2 rounded-xl bg-[#1D1638] border border-white/5 text-sm"
                >
                  <span className="col-span-1 font-mono text-xs font-bold text-slate-400 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="col-span-5 flex items-center gap-2 min-w-0">
                    <PlayerAvatar avatarId={p.avatarId} size={30} />
                    <span className="font-bold text-white truncate">{p.nickname}</span>
                  </div>
                  <span className="col-span-2 text-center font-mono text-xs text-emerald-300 tabular-nums">
                    {p.correctAnswers}
                  </span>
                  <span className="col-span-2 text-center font-mono text-xs text-slate-300 tabular-nums">
                    {p.questionsPlayed}
                  </span>
                  <span className="col-span-2 text-right font-mono font-bold text-cyan-300 tabular-nums">
                    {p.score}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Manual Actions (Never Auto-Starts New Match) */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-white/10">
          {isHost ? (
            <>
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex-1 min-h-[52px] px-6 rounded-2xl bg-gradient-to-r from-violet-600 to-orange-500 hover:brightness-110 text-white font-extrabold flex items-center justify-center gap-2 cursor-pointer arena-glow-violet"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onBackToLobby}
                className="min-h-[52px] px-6 rounded-2xl bg-[#211A3D] hover:bg-[#2F2557] text-cyan-200 font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Back to Lobby</span>
              </button>
            </>
          ) : (
            <p className="flex-1 text-sm text-slate-300 self-center">
              Host rematch start panra varaikum Wait Pannu...
            </p>
          )}
          <button
            type="button"
            onClick={onExitRoom}
            className="min-h-[52px] px-6 rounded-2xl bg-[#271739] hover:bg-[#3A1E47] text-pink-200 font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Exit Room</span>
          </button>
        </div>
      </motion.section>
    </main>
  );
}
