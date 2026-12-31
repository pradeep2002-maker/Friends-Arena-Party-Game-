import type { StrokePoint, TeamConfig } from './types';

export const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX_TEAMS = 6;
export const MIN_TEAM_PLAYERS = 1;
export const MAX_TEAM_PLAYERS = 10;
export const DEFAULT_QUESTION_COUNT = 10;
export const DEFAULT_ROUND_TIMER_SEC = 60;

export const TEAM_PALETTE = [
  '#8B5CF6', // Violet
  '#06B6D4', // Cyan
  '#EC4899', // Neon Pink
  '#F97316', // Orange
  '#10B981', // Emerald
  '#FACC15', // Gold
];

export const DEFAULT_TEAM_NAMES = [
  'Team 1',
  'Team 2',
  'Team 3',
  'Team 4',
  'Team 5',
  'Team 6',
];

export function createDefaultTeams(count = 2, playersPerTeam = 5): TeamConfig[] {
  const safeCount = Math.max(1, Math.min(MAX_TEAMS, Math.floor(count)));
  const safeMax = Math.max(MIN_TEAM_PLAYERS, Math.min(MAX_TEAM_PLAYERS, Math.floor(playersPerTeam)));
  return Array.from({ length: safeCount }, (_, idx) => ({
    id: `team_${idx + 1}`,
    name: DEFAULT_TEAM_NAMES[idx] ?? `Team ${idx + 1}`,
    color: TEAM_PALETTE[idx % TEAM_PALETTE.length],
    maxPlayers: safeMax,
    leaderId: null,
    order: idx,
  }));
}

export function sanitizeTeams(raw: TeamConfig[] | undefined, fallbackCount = 2): TeamConfig[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return createDefaultTeams(fallbackCount, 5);
  }
  return raw.slice(0, MAX_TEAMS).map((team, idx) => {
    const parsedMax = Number(team.maxPlayers);
    const safeMax = Number.isFinite(parsedMax) ? parsedMax : 5;
    return {
      id: String(team.id || `team_${idx + 1}`).slice(0, 32),
      name: String(team.name || `Team ${idx + 1}`).trim().slice(0, 22) || `Team ${idx + 1}`,
      color: String(team.color || TEAM_PALETTE[idx % TEAM_PALETTE.length]).slice(0, 16),
      maxPlayers: Math.max(MIN_TEAM_PLAYERS, Math.min(MAX_TEAM_PLAYERS, Math.floor(safeMax))),
      leaderId: team.leaderId ? String(team.leaderId).slice(0, 80) : null,
      order: idx,
    };
  });
}

export interface AvatarDefinition {
  id: string;
  name: string;
  bg: string;
  accent: string;
  secondary: string;
}

export const AVATAR_ROSTER: AvatarDefinition[] = [
  { id: 'tiger', name: 'Puli', bg: '#4C1D95', accent: '#F97316', secondary: '#FDE047' },
  { id: 'elephant', name: 'Yaanai', bg: '#0E4A6B', accent: '#38BDF8', secondary: '#E0F2FE' },
  { id: 'peacock', name: 'Mayil', bg: '#064E3B', accent: '#2DD4BF', secondary: '#F472B6' },
  { id: 'cat', name: 'Poonai', bg: '#581C87', accent: '#F472B6', secondary: '#FBCFE8' },
  { id: 'lion', name: 'Singam', bg: '#7C2D12', accent: '#FBBF24', secondary: '#FEF3C7' },
  { id: 'robot', name: 'Robot', bg: '#1E293B', accent: '#22D3EE', secondary: '#A78BFA' },
  { id: 'chef', name: 'Chef', bg: '#701A75', accent: '#FB7185', secondary: '#FFFFFF' },
  { id: 'rocket', name: 'Rocket', bg: '#1E1B4B', accent: '#EC4899', secondary: '#38BDF8' },
  { id: 'dj', name: 'DJ', bg: '#312E81', accent: '#A855F7', secondary: '#2DD4BF' },
  { id: 'fox', name: 'Fox', bg: '#7C2D12', accent: '#FB923C', secondary: '#FFEDD5' },
  { id: 'ninja', name: 'Pirate', bg: '#172554', accent: '#60A5FA', secondary: '#F43F5E' },
  { id: 'crown', name: 'Thala', bg: '#4A1D96', accent: '#FACC15', secondary: '#F97316' },
];

export const DRAW_COLORS = [
  '#111827',
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#78350F',
];

export const BRUSH_SIZES = [
  { id: 'sm', label: 'Thin', size: 4 },
  { id: 'md', label: 'Normal', size: 8 },
  { id: 'lg', label: 'Thick', size: 15 },
  { id: 'xl', label: 'Marker', size: 24 },
];

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(rng() * ROOM_CODE_CHARS.length) % ROOM_CODE_CHARS.length;
    code += ROOM_CODE_CHARS[idx];
  }
  return code;
}

export function generateGuestId(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `FA-${rand}`;
}

export function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function parseRoomCodeFromInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('room=')) {
      const url = trimmed.startsWith('http')
        ? new URL(trimmed)
        : new URL(`https://example.com/${trimmed.replace(/^\//, '')}`);
      const param = url.searchParams.get('room');
      if (param) {
        return param.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      }
    }
  } catch {
    // Fall through to raw cleanup
  }
  return trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function compressStrokePoints(points: StrokePoint[], minDist = 0.0035): StrokePoint[] {
  if (points.length <= 2) {
    return points.map((p) => ({
      x: roundCoord(p.x),
      y: roundCoord(p.y),
    }));
  }
  const result: StrokePoint[] = [{ x: roundCoord(points[0].x), y: roundCoord(points[0].y) }];
  let last = result[0];
  for (let i = 1; i < points.length - 1; i++) {
    const p = { x: roundCoord(points[i].x), y: roundCoord(points[i].y) };
    const dx = p.x - last.x;
    const dy = p.y - last.y;
    if (dx * dx + dy * dy >= minDist * minDist) {
      result.push(p);
      last = p;
    }
  }
  const end = points[points.length - 1];
  result.push({ x: roundCoord(end.x), y: roundCoord(end.y) });
  return result;
}

function roundCoord(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return Math.round(clamped * 10000) / 10000;
}

export function getInviteLink(roomCode: string): string {
  if (typeof window === 'undefined') {
    return `?room=${roomCode}`;
  }
  const url = new URL(window.location.href);
  url.search = `?room=${encodeURIComponent(roomCode)}`;
  url.hash = '';
  return url.toString();
}
