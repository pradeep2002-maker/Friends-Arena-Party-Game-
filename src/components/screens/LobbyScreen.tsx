import { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Link2,
  LogOut,
  Play,
  Settings2,
  UserPlus,
  Users,
} from 'lucide-react';
import { getInviteLink } from '../../game/roomState';
import { canStartRoom, formatQuestionLabel } from '../../game/scoring';
import type { ConnectionState, RoomPublicState, TeamConfig } from '../../game/types';
import { PlayerAvatar } from '../PlayerAvatar';
import { ConnectionStatus } from '../ArenaChrome';
import { TeamManager } from '../TeamManager';

interface LobbyScreenProps {
  room: RoomPublicState;
  currentPlayerId: string;
  connectionState: ConnectionState;
  rttMs: number | null;
  onToggleReady: (ready: boolean) => void;
  onStartGame: (practiceMode: boolean) => void;
  onUpdateTeams: (teamsEnabled: boolean, teams: TeamConfig[]) => void;
  onSwitchTeam: (teamId: string, targetPlayerId?: string) => void;
  onLeave: () => void;
}

export function LobbyScreen({
  room,
  currentPlayerId,
  connectionState,
  rttMs,
  onToggleReady,
  onStartGame,
  onUpdateTeams,
  onSwitchTeam,
  onLeave,
}: LobbyScreenProps) {
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [showTeamEditor, setShowTeamEditor] = useState(false);

  const me = room.players.find((p) => p.playerId === currentPlayerId);
  const isHost = room.hostId === currentPlayerId;
  const inviteLink = getInviteLink(room.code);
  const startCheck = canStartRoom(room.players, false);
  const sortedTeams = [...room.settings.teams].sort((a, b) => a.order - b.order);
  const emptySlots = Math.max(0, Math.min(8, room.settings.maxPlayers - room.players.length));

  const handleCopy = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedType(type);
    window.setTimeout(() => setCopiedType(null), 1800);
  };

  return (
    <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 flex flex-col gap-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Wait Pannu Lobby
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            {room.settings.gameMode === 'blitz' ? 'Quick Blitz' : 'Drawing Challenge'} ·{' '}
            {room.settings.teamsEnabled ? `${sortedTeams.length} Teams` : 'Solo Mode'} ·{' '}
            {formatQuestionLabel(1, room.settings.totalRounds)} · {room.settings.roundDurationSec}s
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ConnectionStatus state={connectionState} rttMs={rttMs} />
          <button
            type="button"
            onClick={onLeave}
            className="min-h-[44px] px-4 rounded-xl bg-[#271739] hover:bg-[#3A1E47] text-pink-200 text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Share Room Code & Invite Link */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-[#151029] border border-violet-400/25 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">Room Code</p>
            <p
              data-testid="lobby-room-code"
              className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.18em] text-cyan-300 mt-1"
            >
              {room.code}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(room.code, 'code')}
            aria-label="Room code copy pannu"
            className="min-h-[48px] px-4 rounded-2xl bg-[#211A3D] hover:bg-[#2D2452] text-white font-semibold text-sm flex items-center gap-2 cursor-pointer shrink-0"
          >
            {copiedType === 'code' ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copiedType === 'code' ? 'Copied!' : 'Copy Pannu'}</span>
          </button>
        </div>

        <div className="rounded-3xl bg-[#151029] border border-violet-400/25 p-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Friends Invite Link</p>
            <p className="font-mono text-xs text-slate-200 truncate mt-2">{inviteLink}</p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(inviteLink, 'link')}
            aria-label="Invite link share pannu"
            className="min-h-[48px] px-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm flex items-center gap-2 cursor-pointer shrink-0"
          >
            {copiedType === 'link' ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
            <span>{copiedType === 'link' ? 'Copied!' : 'Link Share'}</span>
          </button>
        </div>
      </section>

      {/* Live Team Editor for Host */}
      {isHost && (
        <section className="rounded-3xl bg-[#151029] border border-violet-400/20 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-cyan-400" />
              <h2 className="font-display text-base font-bold text-white">
                Team Settings (Host Control)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowTeamEditor((v) => !v)}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#211A3D] hover:bg-[#2E2554] text-cyan-200 text-xs font-bold cursor-pointer"
            >
              {showTeamEditor ? 'Hide Pannu' : 'Edit Pannu'}
            </button>
          </div>

          {showTeamEditor && (
            <TeamManager
              teamsEnabled={room.settings.teamsEnabled}
              teams={sortedTeams}
              players={room.players}
              canEdit={true}
              onChange={onUpdateTeams}
            />
          )}
        </section>
      )}

      {/* Teams Roster OR Solo Player Roster */}
      <section className="rounded-3xl bg-[#151029] border border-violet-400/20 p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-violet-300" />
            <span>
              Players ({room.players.length}/{room.settings.maxPlayers})
            </span>
          </h2>
          <span className="text-xs text-slate-400">
            Friends ready aanadhum game start pannalam
          </span>
        </div>

        {room.settings.teamsEnabled ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedTeams.map((team) => {
              const members = room.players.filter((p) => p.teamId === team.id);
              const isMyTeam = me?.teamId === team.id;
              const isFull = members.length >= team.maxPlayers;

              return (
                <div
                  key={team.id}
                  style={{ borderColor: `${team.color}66` }}
                  className="rounded-2xl bg-[#1D1638] border p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: team.color }}
                        aria-hidden="true"
                      />
                      <h3 className="font-display text-base font-extrabold text-white truncate">
                        {team.name}
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums shrink-0">
                      {members.length}/{team.maxPlayers}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {members.length === 0 ? (
                      <div className="p-3 rounded-xl border border-dashed border-white/15 text-xs text-slate-400 flex items-center gap-2">
                        <UserPlus className="w-4 h-4 shrink-0" />
                        <span>Yarum illa — join pannunga!</span>
                      </div>
                    ) : (
                      members.map((player) => {
                        const isLeader = team.leaderId === player.playerId;
                        return (
                          <div
                            key={player.playerId}
                            className={`p-2.5 rounded-xl flex items-center gap-2.5 border ${
                              player.isReady || player.isHost
                                ? 'bg-[#17282A] border-emerald-400/35'
                                : 'bg-[#140F27] border-white/10'
                            }`}
                          >
                            <PlayerAvatar avatarId={player.avatarId} size={38} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-sm text-white truncate">
                                  {player.nickname}
                                </p>
                                {player.isHost && (
                                  <span className="text-[10px] font-bold text-amber-300 shrink-0">
                                    HOST
                                  </span>
                                )}
                                {isLeader && (
                                  <Crown
                                    className="w-3.5 h-3.5 text-amber-400 shrink-0"
                                    aria-label="Team Leader"
                                  />
                                )}
                              </div>
                              <p className="text-[11px] font-medium">
                                {!player.connected ? (
                                  <span className="text-rose-300">Connect Aagudhu...</span>
                                ) : player.isHost || player.isReady ? (
                                  <span className="text-emerald-300">Live · Ready</span>
                                ) : (
                                  <span className="text-slate-400">Live · Ready Illa</span>
                                )}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {!isMyTeam && (
                    <button
                      type="button"
                      disabled={isFull}
                      onClick={() => onSwitchTeam(team.id)}
                      className="mt-auto min-h-[38px] px-3 rounded-xl bg-[#271F4A] hover:bg-[#352B62] disabled:opacity-40 disabled:cursor-not-allowed text-cyan-200 text-xs font-bold cursor-pointer transition-colors"
                    >
                      {isFull ? 'Team Full' : 'Indha Team-la Join Pannu'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {room.players.map((player) => (
              <div
                key={player.playerId}
                className={`p-4 rounded-2xl flex items-center gap-3 border transition-colors ${
                  player.isReady || player.isHost
                    ? 'bg-[#17282A] border-emerald-400/35'
                    : 'bg-[#1D1638] border-white/10'
                }`}
              >
                <PlayerAvatar avatarId={player.avatarId} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold text-sm text-white truncate">{player.nickname}</p>
                    {player.isHost && (
                      <Crown className="w-4 h-4 text-amber-400 shrink-0" aria-label="Host" />
                    )}
                  </div>
                  <p className="text-xs mt-0.5 font-medium">
                    {!player.connected ? (
                      <span className="text-rose-300">Connect Aagudhu...</span>
                    ) : player.isHost ? (
                      <span className="text-amber-300">Host · Ready</span>
                    ) : player.isReady ? (
                      <span className="text-emerald-300">Ready</span>
                    ) : (
                      <span className="text-slate-400">Ready Illa</span>
                    )}
                  </p>
                </div>
              </div>
            ))}

            {Array.from({ length: emptySlots }).map((_, idx) => (
              <div
                key={`slot-${idx}`}
                className="p-4 rounded-2xl border border-dashed border-violet-400/25 flex items-center gap-3 text-slate-500"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <span className="text-sm font-medium">Empty slot</span>
              </div>
            ))}
          </div>
        )}

        {/* Action Footer */}
        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {!isHost && me && (
            <button
              type="button"
              onClick={() => onToggleReady(!me.isReady)}
              className={`min-h-[52px] px-7 rounded-2xl font-extrabold text-base transition-colors cursor-pointer ${
                me.isReady
                  ? 'bg-[#251B42] text-slate-200 hover:bg-[#312456]'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {me.isReady ? 'Ready Illa' : 'Naan Ready!'}
            </button>
          )}

          {isHost && (
            <>
              <p className="text-xs text-slate-300">
                {startCheck.ok
                  ? 'Ellarum ready! Game start pannalam.'
                  : startCheck.reason}
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                {room.players.length < 2 && (
                  <button
                    type="button"
                    onClick={() => onStartGame(true)}
                    className="min-h-[52px] px-6 rounded-2xl bg-[#271739] hover:bg-[#341E4C] border border-pink-400/35 text-pink-200 font-bold text-sm cursor-pointer whitespace-nowrap"
                  >
                    Solo Practice
                  </button>
                )}
                <button
                  type="button"
                  disabled={!startCheck.ok}
                  onClick={() => onStartGame(false)}
                  className="min-h-[52px] px-7 rounded-2xl bg-gradient-to-r from-violet-600 to-orange-500 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-white font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer arena-glow-violet whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Game Start Pannu</span>
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
