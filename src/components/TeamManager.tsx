import { ArrowDown, ArrowUp, Crown, Minus, Plus, Trash2, Users } from 'lucide-react';
import { MAX_TEAMS, MAX_TEAM_PLAYERS, MIN_TEAM_PLAYERS, TEAM_PALETTE } from '../game/roomState';
import type { RoomPlayer, TeamConfig } from '../game/types';

interface TeamManagerProps {
  teamsEnabled: boolean;
  teams: TeamConfig[];
  players?: RoomPlayer[];
  canEdit: boolean;
  onChange: (teamsEnabled: boolean, teams: TeamConfig[]) => void;
}

export function TeamManager({
  teamsEnabled,
  teams,
  players = [],
  canEdit,
  onChange,
}: TeamManagerProps) {
  const addTeam = () => {
    if (!canEdit || teams.length >= MAX_TEAMS) return;
    const nextIdx = teams.length;
    const newTeam: TeamConfig = {
      id: `team_${Date.now().toString(36)}_${nextIdx + 1}`,
      name: `Team ${nextIdx + 1}`,
      color: TEAM_PALETTE[nextIdx % TEAM_PALETTE.length],
      maxPlayers: 5,
      leaderId: null,
      order: nextIdx,
    };
    onChange(teamsEnabled, [...teams, newTeam]);
  };

  const removeTeam = (teamId: string) => {
    if (!canEdit || teams.length <= 2) return;
    const filtered = teams
      .filter((t) => t.id !== teamId)
      .map((t, idx) => ({ ...t, order: idx }));
    onChange(teamsEnabled, filtered);
  };

  const updateTeam = (teamId: string, patch: Partial<TeamConfig>) => {
    if (!canEdit) return;
    const next = teams.map((t) => (t.id === teamId ? { ...t, ...patch } : t));
    onChange(teamsEnabled, next);
  };

  const moveTeam = (index: number, delta: -1 | 1) => {
    if (!canEdit) return;
    const target = index + delta;
    if (target < 0 || target >= teams.length) return;
    const next = [...teams];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(
      teamsEnabled,
      next.map((t, idx) => ({ ...t, order: idx })),
    );
  };

  const totalCapacity = teams.reduce((sum, t) => sum + t.maxPlayers, 0);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            <span>Team System</span>
          </span>
          <p className="text-xs text-slate-400 mt-0.5">
            {teamsEnabled
              ? `${teams.length} Teams · Total ${totalCapacity} player slots (1–10 per team)`
              : 'Solo player mode — ellarum thaniya vilayaduvanga'}
          </p>
        </div>

        {canEdit && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange(!teamsEnabled, teams)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                teamsEnabled
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-[#211A3D] text-slate-300 hover:text-white'
              }`}
            >
              {teamsEnabled ? 'Teams On' : 'Teams Off'}
            </button>

            {teamsEnabled && teams.length < MAX_TEAMS && (
              <button
                type="button"
                onClick={addTeam}
                aria-label="Add Team"
                className="min-h-[40px] px-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Team Add Pannu</span>
              </button>
            )}
          </div>
        )}
      </div>

      {teamsEnabled && (
        <div className="flex flex-col gap-2.5">
          {teams.map((team, idx) => {
            const members = players.filter((p) => p.teamId === team.id);
            return (
              <div
                key={team.id}
                className="p-3.5 rounded-2xl bg-[#1D1638] border border-white/10 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: team.color }}
                    aria-hidden="true"
                  />

                  {canEdit ? (
                    <input
                      type="text"
                      value={team.name}
                      maxLength={22}
                      aria-label={`Team ${idx + 1} name`}
                      onChange={(e) => updateTeam(team.id, { name: e.target.value })}
                      className="flex-1 min-w-[120px] min-h-[40px] px-3 rounded-xl bg-[#0E0A1D] border border-violet-400/25 text-white text-sm font-bold focus:outline-none focus:border-cyan-400"
                    />
                  ) : (
                    <span className="flex-1 text-sm font-bold text-white">{team.name}</span>
                  )}

                  {/* Players per team control (1-10) */}
                  <div className="flex items-center gap-1 bg-[#0E0A1D] rounded-xl p-1 border border-white/10 shrink-0">
                    <button
                      type="button"
                      disabled={!canEdit || team.maxPlayers <= MIN_TEAM_PLAYERS}
                      aria-label={`Decrease players for ${team.name}`}
                      onClick={() =>
                        updateTeam(team.id, {
                          maxPlayers: Math.max(MIN_TEAM_PLAYERS, team.maxPlayers - 1),
                        })
                      }
                      className="min-w-[32px] min-h-[32px] rounded-lg bg-[#211A3D] text-white disabled:opacity-35 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={MIN_TEAM_PLAYERS}
                      max={MAX_TEAM_PLAYERS}
                      disabled={!canEdit}
                      aria-label={`Max players for ${team.name}`}
                      value={team.maxPlayers}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isFinite(val)) return;
                        updateTeam(team.id, {
                          maxPlayers: Math.max(MIN_TEAM_PLAYERS, Math.min(MAX_TEAM_PLAYERS, Math.floor(val))),
                        });
                      }}
                      className="w-10 text-center bg-transparent text-white font-mono text-sm font-bold tabular-nums focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!canEdit || team.maxPlayers >= MAX_TEAM_PLAYERS}
                      aria-label={`Increase players for ${team.name}`}
                      onClick={() =>
                        updateTeam(team.id, {
                          maxPlayers: Math.min(MAX_TEAM_PLAYERS, team.maxPlayers + 1),
                        })
                      }
                      className="min-w-[32px] min-h-[32px] rounded-lg bg-[#211A3D] text-white disabled:opacity-35 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Order & Remove buttons */}
                  {canEdit && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        aria-label={`Move ${team.name} up`}
                        onClick={() => moveTeam(idx, -1)}
                        className="min-w-[34px] min-h-[34px] rounded-lg bg-[#251D44] text-slate-300 hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === teams.length - 1}
                        aria-label={`Move ${team.name} down`}
                        onClick={() => moveTeam(idx, 1)}
                        className="min-w-[34px] min-h-[34px] rounded-lg bg-[#251D44] text-slate-300 hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={teams.length <= 2}
                        aria-label={`Remove ${team.name}`}
                        onClick={() => removeTeam(team.id)}
                        className="min-w-[34px] min-h-[34px] rounded-lg bg-[#2F1733] text-pink-300 hover:text-pink-200 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Team Leader selector when members exist */}
                {members.length > 0 && canEdit && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 pt-2 border-t border-white/10">
                    <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                      <Crown className="w-3.5 h-3.5" />
                      Leader:
                    </span>
                    <select
                      aria-label={`Select leader for ${team.name}`}
                      value={team.leaderId || members[0].playerId}
                      onChange={(e) => updateTeam(team.id, { leaderId: e.target.value })}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#0E0A1D] border border-white/15 text-white text-xs font-semibold focus:outline-none focus:border-cyan-400"
                    >
                      {members.map((m) => (
                        <option key={m.playerId} value={m.playerId}>
                          {m.nickname}
                        </option>
                      ))}
                    </select>
                    <span className="text-slate-400 ml-auto tabular-nums">
                      {members.length}/{team.maxPlayers} players
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
