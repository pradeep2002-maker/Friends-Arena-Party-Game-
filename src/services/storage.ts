import { generateGuestId, generatePlayerId } from '../game/roomState';
import type { AppSettings, PlayerProfile } from '../game/types';

const PROFILE_KEY = 'friends_arena_profile_v1';
const SETTINGS_KEY = 'friends_arena_settings_v1';
const ACTIVE_ROOM_KEY = 'friends_arena_active_room_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  defaultDifficulty: 'easy',
  defaultDurationSec: 60,
  defaultRounds: 10,
  showScores: true,
  accentTheme: 'violet',
  backendPreference: 'auto',
};

export function loadProfile(): PlayerProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    if (!parsed.playerId || !parsed.nickname) return null;
    return {
      guestId: parsed.guestId || generateGuestId(),
      playerId: parsed.playerId,
      nickname: parsed.nickname,
      avatarId: parsed.avatarId || 'tiger',
      stats: {
        gamesPlayed: Number(parsed.stats?.gamesPlayed || 0),
        wins: Number(parsed.stats?.wins || 0),
        wordsGuessed: Number(parsed.stats?.wordsGuessed || 0),
        bestScore: Number(parsed.stats?.bestScore || 0),
        totalScore: Number(parsed.stats?.totalScore || 0),
      },
    };
  } catch {
    return null;
  }
}

export function createGuestProfile(nickname: string, avatarId: string): PlayerProfile {
  const existing = loadProfile();
  const profile: PlayerProfile = {
    guestId: existing?.guestId || generateGuestId(),
    playerId: existing?.playerId || generatePlayerId(),
    nickname: nickname.trim(),
    avatarId,
    stats: existing?.stats ?? {
      gamesPlayed: 0,
      wins: 0,
      wordsGuessed: 0,
      bestScore: 0,
      totalScore: 0,
    },
  };
  saveProfile(profile);
  return profile;
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}

export function resetGuestProfile(): void {
  try {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(ACTIVE_ROOM_KEY);
  } catch {
    // Ignore
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function saveActiveRoomCode(code: string | null): void {
  try {
    if (code) {
      sessionStorage.setItem(ACTIVE_ROOM_KEY, code);
      localStorage.setItem(ACTIVE_ROOM_KEY, code);
    } else {
      sessionStorage.removeItem(ACTIVE_ROOM_KEY);
      localStorage.removeItem(ACTIVE_ROOM_KEY);
    }
  } catch {
    // Ignore
  }
}

export function loadActiveRoomCode(): string | null {
  try {
    return sessionStorage.getItem(ACTIVE_ROOM_KEY) || localStorage.getItem(ACTIVE_ROOM_KEY) || null;
  } catch {
    return null;
  }
}
