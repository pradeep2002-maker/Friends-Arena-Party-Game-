import type { PlayerRole, RoomPhase, RoomPlayer, TeamConfig, TeamRanking } from './types';

export const BASE_CORRECT_SCORE = 100;
export const SCORE_DECAY_PER_SECOND = 2;
export const DRAWER_CHAT_BLOCKED_MESSAGE = 'Nee Drawing Mattum Pannu! Message Send Panna Mudiyathu.';

export function getPlayerRole(
  playerId: string | null | undefined,
  drawerId: string | null | undefined,
  phase: RoomPhase,
): PlayerRole {
  if (phase === 'playing' && playerId && drawerId && playerId === drawerId) {
    return 'DRAWER';
  }
  return 'GUESSER';
}

export function canPlayerSubmitChatOrGuess(params: {
  expectedRoomCode: string;
  providedRoomCode?: string | null;
  expectedQuestionId: string | null;
  providedQuestionId?: string | null;
  playerId: string | null | undefined;
  drawerId: string | null | undefined;
  phase: RoomPhase;
}): { allowed: boolean; role: PlayerRole; code?: string; reason?: string } {
  const {
    expectedRoomCode,
    providedRoomCode,
    expectedQuestionId,
    providedQuestionId,
    playerId,
    drawerId,
    phase,
  } = params;

  const role = getPlayerRole(playerId, drawerId, phase);

  if (!playerId) {
    return { allowed: false, role, code: 'UNAUTHENTICATED', reason: 'Modhalla login pannu.' };
  }
  if (providedRoomCode && providedRoomCode !== expectedRoomCode) {
    return { allowed: false, role, code: 'ROOM_MISMATCH', reason: 'Room ID thappu.' };
  }
  if (phase === 'finished') {
    return {
      allowed: false,
      role,
      code: 'MATCH_FINISHED',
      reason: 'Game Mudinjiduchu! Extra answers accept aagadhu.',
    };
  }
  if (phase === 'playing') {
    if (providedQuestionId && expectedQuestionId && providedQuestionId !== expectedQuestionId) {
      return {
        allowed: false,
        role,
        code: 'QUESTION_MISMATCH',
        reason: 'Indha question mudinjiduchu. Next question-la try pannu.',
      };
    }
    if (role === 'DRAWER' || (drawerId && playerId === drawerId)) {
      return {
        allowed: false,
        role: 'DRAWER',
        code: 'DRAWER_CHAT_BLOCKED',
        reason: DRAWER_CHAT_BLOCKED_MESSAGE,
      };
    }
  }
  return { allowed: true, role };
}

/**
 * Time-based first-correct-answer scoring formula (server-authoritative millisecond timestamps):
 * First correct answer: 100 points.
 * Subsequent correct answers: MAX(0, 100 - (2 * elapsedSecondsAfterFirstCorrectAnswer))
 */
export function calculateTimeBasedScore(
  firstCorrectAtMs: number | null,
  submittedAtMs: number,
): { points: number; elapsedSeconds: number } {
  if (firstCorrectAtMs === null) {
    return { points: BASE_CORRECT_SCORE, elapsedSeconds: 0 };
  }
  const elapsedMs = Math.max(0, submittedAtMs - firstCorrectAtMs);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const points = Math.max(0, BASE_CORRECT_SCORE - SCORE_DECAY_PER_SECOND * elapsedSeconds);
  return { points, elapsedSeconds };
}

export function formatScoreNotification(rank: number, points: number): string {
  if (rank === 1) return `Super! Unakku ${points} Points!`;
  if (rank === 2) return `Correct! Unakku ${points} Points!`;
  return `Nice! Unakku ${points} Points!`;
}

export function formatQuestionLabel(current: number, total: number): string {
  const c = String(Math.max(1, current)).padStart(2, '0');
  const t = String(Math.max(1, total)).padStart(2, '0');
  return `QUESTION ${c} / ${t}`;
}

export function computeRankings(players: RoomPlayer[]): RoomPlayer[] {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctAnswers !== a.correctAnswers) return b.correctAnswers - a.correctAnswers;
    if (b.streak !== a.streak) return b.streak - a.streak;
    return a.nickname.localeCompare(b.nickname);
  });
}

export function computeTeamRankings(teams: TeamConfig[], players: RoomPlayer[]): TeamRanking[] {
  const sortedTeams = [...teams].sort((a, b) => a.order - b.order);
  const rankings: TeamRanking[] = sortedTeams.map((team) => {
    const members = players.filter((p) => p.teamId === team.id);
    return {
      teamId: team.id,
      name: team.name,
      color: team.color,
      maxPlayers: team.maxPlayers,
      leaderId: team.leaderId,
      memberCount: members.length,
      connectedCount: members.filter((m) => m.connected).length,
      score: members.reduce((sum, m) => sum + m.score, 0),
      correctAnswers: members.reduce((sum, m) => sum + m.correctAnswers, 0),
      questionsPlayed: members.reduce((max, m) => Math.max(max, m.questionsPlayed), 0),
    };
  });

  return rankings.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctAnswers !== a.correctAnswers) return b.correctAnswers - a.correctAnswers;
    return a.name.localeCompare(b.name);
  });
}

export function getTotalRoomCapacity(teamsEnabled: boolean, teams: TeamConfig[], fallbackMax = 10): number {
  if (!teamsEnabled || teams.length === 0) {
    return Math.max(2, Math.min(60, fallbackMax));
  }
  return teams.reduce((sum, t) => sum + Math.max(1, Math.min(10, t.maxPlayers)), 0);
}

export function pickBestTeamId(teams: TeamConfig[], players: RoomPlayer[]): string | null {
  if (teams.length === 0) return null;
  const sorted = [...teams].sort((a, b) => a.order - b.order);
  let bestTeam: TeamConfig | null = null;
  let lowestCount = Infinity;
  for (const team of sorted) {
    const count = players.filter((p) => p.teamId === team.id).length;
    if (count < team.maxPlayers && count < lowestCount) {
      lowestCount = count;
      bestTeam = team;
    }
  }
  return bestTeam?.id ?? null;
}

export function validateNickname(raw: string): { valid: boolean; value: string; error?: string } {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2) {
    return { valid: false, value: trimmed, error: 'Minimum 2 letters nickname podu!' };
  }
  if (trimmed.length > 18) {
    return { valid: false, value: trimmed.slice(0, 18), error: 'Nickname 18 letters kulla irukanum.' };
  }
  return { valid: true, value: trimmed };
}

export function validateRoomCode(raw: string): { valid: boolean; code: string; error?: string } {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length !== 6) {
    return { valid: false, code: cleaned, error: 'Room code correct-aa 6 letters irukanum.' };
  }
  return { valid: true, code: cleaned };
}

export function canStartRoom(players: RoomPlayer[], practiceMode = false): { ok: boolean; reason?: string } {
  const connected = players.filter((p) => p.connected);
  if (practiceMode) {
    return connected.length >= 1 ? { ok: true } : { ok: false, reason: 'Minimum 1 player venum.' };
  }
  if (connected.length < 2) {
    return { ok: false, reason: 'Minimum 2 friends join aaganum (illana Solo Practice pannu).' };
  }
  const notReady = connected.filter((p) => !p.isHost && !p.isReady);
  if (notReady.length > 0) {
    return { ok: false, reason: `${notReady[0].nickname} innum ready illa.` };
  }
  return { ok: true };
}
