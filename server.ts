import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  TANGLISH_WORDS,
  WORD_CATEGORIES,
  isGuessClose,
  isGuessCorrect,
  maskSecretWord,
  normalizeGuess,
  pickRandomWord,
} from './src/game/words';
import {
  DRAWER_CHAT_BLOCKED_MESSAGE,
  calculateTimeBasedScore,
  canPlayerSubmitChatOrGuess,
  canStartRoom,
  computeRankings,
  computeTeamRankings,
  formatScoreNotification,
  getPlayerRole,
  getTotalRoomCapacity,
  pickBestTeamId,
  validateNickname,
  validateRoomCode,
} from './src/game/scoring';
import {
  DEFAULT_QUESTION_COUNT,
  DEFAULT_ROUND_TIMER_SEC,
  MAX_TEAMS,
  compressStrokePoints,
  createDefaultTeams,
  generateRoomCode,
  sanitizeTeams,
} from './src/game/roomState';
import type {
  ChatMessage,
  CorrectAnswerEntry,
  DrawStroke,
  RoomPhase,
  RoomPlayer,
  RoomPublicState,
  RoomSettings,
  RoundSummary,
  StrokePoint,
  TeamConfig,
  WordEntry,
} from './src/game/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface ConnectedClient {
  ws: WebSocket;
  playerId: string;
  guestId: string;
  nickname: string;
  avatarId: string;
  roomCode: string | null;
  lastGuessAt: number;
  seenMsgIds: Set<string>;
}

interface InternalRoom {
  code: string;
  hostId: string;
  phase: RoomPhase;
  settings: RoomSettings;
  players: Map<string, RoomPlayer>;
  playerOrder: string[];
  currentRound: number;
  currentQuestionId: string | null;
  drawerIndex: number;
  drawerId: string | null;
  currentWord: WordEntry | null;
  usedWords: string[]; // Match-wide non-repeat tracking
  firstCorrectAt: number | null; // Server-authoritative ms timestamp of 1st correct answer
  correctAnswersCurrent: CorrectAnswerEntry[];
  roundStartedAt: number | null;
  roundEndsAt: number | null;
  nextPhaseAt: number | null;
  hintStage: number;
  strokes: DrawStroke[];
  chat: ChatMessage[];
  lastSummary: RoundSummary | null;
  practiceMode: boolean;
  updatedAt: number;
  drawerDisconnectedAt: number | null;
  totalCorrectInMatch: number;
}

const rooms = new Map<string, InternalRoom>();
const clientsByPlayerId = new Map<string, ConnectedClient>();
const clientBySocket = new WeakMap<WebSocket, ConnectedClient>();

function sanitizeSettings(raw: Partial<RoomSettings> | undefined, existing?: RoomSettings): RoomSettings {
  const base: RoomSettings = existing ?? {
    difficulty: 'easy',
    maxPlayers: 10,
    totalRounds: DEFAULT_QUESTION_COUNT,
    roundDurationSec: DEFAULT_ROUND_TIMER_SEC,
    gameMode: 'drawing',
    categories: [...WORD_CATEGORIES],
    teamsEnabled: true,
    teams: createDefaultTeams(2, 5),
    drawerMode: 'rotate',
    selectedDrawerId: null,
    randomWords: true,
    showScores: true,
  };

  const gameMode = raw?.gameMode === 'blitz' ? 'blitz' : raw?.gameMode === 'drawing' ? 'drawing' : base.gameMode;
  const difficulty =
    raw?.difficulty === 'medium' || raw?.difficulty === 'hard' || raw?.difficulty === 'easy'
      ? raw.difficulty
      : base.difficulty;

  const teamsEnabled = typeof raw?.teamsEnabled === 'boolean' ? raw.teamsEnabled : base.teamsEnabled;
  const teams = sanitizeTeams(raw?.teams ?? base.teams, base.teams.length || 2);

  const fallbackMax = Math.max(2, Math.min(60, Number(raw?.maxPlayers ?? base.maxPlayers) || 10));
  const maxPlayers = teamsEnabled ? getTotalRoomCapacity(true, teams, fallbackMax) : fallbackMax;

  // Default 10 questions, configurable up to 30 (exact word pool size)
  const totalRounds = Math.max(1, Math.min(TANGLISH_WORDS.length, Number(raw?.totalRounds ?? base.totalRounds) || DEFAULT_QUESTION_COUNT));
  const defaultDuration = gameMode === 'blitz' ? 35 : DEFAULT_ROUND_TIMER_SEC;
  const rawDuration =
    raw?.roundDurationSec ??
    (raw?.gameMode && raw.gameMode !== base.gameMode ? defaultDuration : base.roundDurationSec);
  const roundDurationSec = Math.max(20, Math.min(180, Number(rawDuration) || defaultDuration));

  const validCategories = Array.isArray(raw?.categories)
    ? raw.categories.filter((c): c is RoomSettings['categories'][number] => WORD_CATEGORIES.includes(c))
    : base.categories;

  const drawerMode =
    raw?.drawerMode === 'host' || raw?.drawerMode === 'manual' || raw?.drawerMode === 'rotate'
      ? raw.drawerMode
      : base.drawerMode;

  return {
    difficulty,
    maxPlayers,
    totalRounds,
    roundDurationSec,
    gameMode,
    categories: validCategories.length > 0 ? validCategories : [...WORD_CATEGORIES],
    teamsEnabled,
    teams,
    drawerMode,
    selectedDrawerId: raw?.selectedDrawerId !== undefined ? raw.selectedDrawerId : base.selectedDrawerId,
    randomWords: typeof raw?.randomWords === 'boolean' ? raw.randomWords : base.randomWords,
    showScores: typeof raw?.showScores === 'boolean' ? raw.showScores : base.showScores,
  };
}

function rebalancePlayerTeams(room: InternalRoom): void {
  if (!room.settings.teamsEnabled) return;
  const teams = room.settings.teams;
  if (teams.length === 0) return;

  const validTeamIds = new Set(teams.map((t) => t.id));
  const allPlayers = Array.from(room.players.values());

  // Reassign players whose team was removed or exceeds capacity
  for (const player of allPlayers) {
    if (!player.teamId || !validTeamIds.has(player.teamId)) {
      player.teamId = pickBestTeamId(teams, allPlayers) ?? teams[0].id;
    }
  }

  // Clear stale leaderIds who are no longer on that team
  for (const team of teams) {
    if (team.leaderId) {
      const leader = room.players.get(team.leaderId);
      if (!leader || leader.teamId !== team.id) {
        const firstMember = allPlayers.find((p) => p.teamId === team.id);
        team.leaderId = firstMember?.playerId ?? null;
      }
    } else {
      const firstMember = allPlayers.find((p) => p.teamId === team.id);
      if (firstMember) team.leaderId = firstMember.playerId;
    }
  }

  room.settings.maxPlayers = getTotalRoomCapacity(true, teams, room.settings.maxPlayers);
}

function makeChatMsg(partial: Omit<ChatMessage, 'id' | 'timestamp'>): ChatMessage {
  return {
    id: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    ...partial,
  };
}

function pushChat(room: InternalRoom, msg: ChatMessage): void {
  room.chat.push(msg);
  if (room.chat.length > 140) {
    room.chat = room.chat.slice(-140);
  }
}

function getRevealRatio(room: InternalRoom, now: number): number {
  if (!room.roundStartedAt || !room.roundEndsAt || !room.currentWord) return 0;
  const total = Math.max(1, room.roundEndsAt - room.roundStartedAt);
  const elapsed = Math.max(0, now - room.roundStartedAt);
  const pct = elapsed / total;
  if (room.settings.gameMode === 'blitz') {
    if (pct >= 0.7) return 0.5;
    if (pct >= 0.42) return 0.3;
    return 0;
  }
  if (pct >= 0.78) return 0.4;
  if (pct >= 0.52) return 0.2;
  return 0;
}

/**
 * SECURITY: Secret word is NEVER sent to guessing players during active gameplay.
 */
function buildRoomStateForPlayer(room: InternalRoom, viewerId: string): RoomPublicState {
  const now = Date.now();
  const isDrawer = viewerId === room.drawerId;
  const isRevealed = room.phase === 'round_summary' || room.phase === 'finished';
  const revealWord = isRevealed || (room.phase === 'playing' && isDrawer);

  const ratio = getRevealRatio(room, now);
  const players = computeRankings(Array.from(room.players.values())).map((p) => ({
    ...p,
    role: getPlayerRole(p.playerId, room.drawerId, room.phase),
  }));
  const teamRankings = room.settings.teamsEnabled ? computeTeamRankings(room.settings.teams, players) : [];
  const winner = room.phase === 'finished' && players.length > 0 ? players[0] : null;
  const winningTeam = room.phase === 'finished' && teamRankings.length > 0 ? teamRankings[0] : null;

  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    settings: room.settings,
    players,
    teamRankings,
    currentRound: room.currentRound,
    currentQuestionId: room.currentQuestionId,
    drawerId: room.drawerId,
    category: room.currentWord?.category ?? null,
    wordLength: room.currentWord?.word.replace(/\s+/g, '').length ?? 0,
    maskedWord: room.currentWord ? maskSecretWord(room.currentWord.word, isRevealed ? 1 : ratio) : '',
    firstCorrectAt: room.firstCorrectAt,
    roundEndsAt: room.roundEndsAt,
    serverNow: now,
    nextPhaseAt: room.nextPhaseAt,
    secretWord: revealWord && room.currentWord ? room.currentWord.word : null,
    strokes: room.strokes,
    chat: room.chat,
    correctAnswersCurrent: room.correctAnswersCurrent,
    lastSummary: room.lastSummary,
    winner,
    winningTeam,
    practiceMode: room.practiceMode,
    usedWordsCount: room.usedWords.length,
    totalCorrectInMatch: room.totalCorrectInMatch,
  };
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoomState(room: InternalRoom): void {
  room.updatedAt = Date.now();
  for (const playerId of room.players.keys()) {
    const client = clientsByPlayerId.get(playerId);
    if (client && client.roomCode === room.code) {
      sendJson(client.ws, {
        type: 'room:state',
        state: buildRoomStateForPlayer(room, playerId),
      });
    }
  }
}

function broadcastToRoom(room: InternalRoom, payload: Record<string, unknown>, excludePlayerId?: string): void {
  for (const playerId of room.players.keys()) {
    if (excludePlayerId && playerId === excludePlayerId) continue;
    const client = clientsByPlayerId.get(playerId);
    if (client && client.roomCode === room.code) {
      sendJson(client.ws, payload);
    }
  }
}

function createUniqueCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = generateRoomCode();
    if (!rooms.has(code)) return code;
  }
  return `${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

function assignNextHost(room: InternalRoom): void {
  const currentHost = room.players.get(room.hostId);
  if (currentHost && currentHost.connected) return;
  const replacement =
    Array.from(room.players.values()).find((p) => p.connected) ?? Array.from(room.players.values())[0];
  if (!replacement) return;
  for (const p of room.players.values()) {
    p.isHost = p.playerId === replacement.playerId;
  }
  room.hostId = replacement.playerId;
  pushChat(room, makeChatMsg({ type: 'system', text: `${replacement.nickname} ippo Room Host!` }));
}

function selectDrawerId(room: InternalRoom, connectedOrder: string[]): string {
  if (room.settings.drawerMode === 'host' && connectedOrder.includes(room.hostId)) {
    return room.hostId;
  }
  if (
    room.settings.drawerMode === 'manual' &&
    room.settings.selectedDrawerId &&
    connectedOrder.includes(room.settings.selectedDrawerId)
  ) {
    return room.settings.selectedDrawerId;
  }
  const drawerId = connectedOrder[room.drawerIndex % connectedOrder.length];
  room.drawerIndex = (room.drawerIndex + 1) % connectedOrder.length;
  return drawerId;
}

function startRound(room: InternalRoom): void {
  // Hard stop after totalRounds (default 10 questions)
  if (room.currentRound >= room.settings.totalRounds) {
    room.phase = 'finished';
    room.nextPhaseAt = null;
    room.roundEndsAt = null;
    broadcastRoomState(room);
    return;
  }

  const connectedOrder = room.playerOrder.filter((id) => room.players.get(id)?.connected);
  if (connectedOrder.length === 0) {
    room.phase = 'finished';
    return;
  }

  room.drawerId = selectDrawerId(room, connectedOrder);
  room.currentRound += 1;

  const word = pickRandomWord(
    room.settings.difficulty,
    room.usedWords,
    room.settings.categories,
    Math.random,
    room.settings.randomWords,
  );
  room.currentWord = word;
  room.usedWords.push(word.word);

  const now = Date.now();
  room.currentQuestionId = `${room.code}_Q${String(room.currentRound).padStart(2, '0')}_${now.toString(36)}`;
  room.phase = 'playing';
  room.firstCorrectAt = null;
  room.correctAnswersCurrent = [];
  room.roundStartedAt = now;
  room.roundEndsAt = now + room.settings.roundDurationSec * 1000;
  room.nextPhaseAt = null;
  room.hintStage = 0;
  room.strokes = [];
  room.drawerDisconnectedAt = null;

  for (const p of room.players.values()) {
    p.hasGuessedCurrent = false;
    p.guessRank = null;
    p.roundPoints = 0;
    if (p.connected) {
      p.questionsPlayed += 1;
    }
  }

  const drawer = room.players.get(room.drawerId);
  const qNum = String(room.currentRound).padStart(2, '0');
  const qTotal = String(room.settings.totalRounds).padStart(2, '0');
  pushChat(
    room,
    makeChatMsg({
      type: 'system',
      text: `QUESTION ${qNum} / ${qTotal}: ${drawer?.nickname ?? 'Player'} draw panranga!`,
    }),
  );
  broadcastRoomState(room);
}

function finishRound(room: InternalRoom, reason: 'timeout' | 'all_guessed' | 'drawer_left'): void {
  if (room.phase !== 'playing') return;

  const drawer = room.drawerId ? room.players.get(room.drawerId) : undefined;
  const revealedWord = room.currentWord?.word ?? '';
  const revealedCategory = room.currentWord?.category ?? 'Objects';
  const rankedPlayers = computeRankings(Array.from(room.players.values()));
  const rankedTeams = room.settings.teamsEnabled ? computeTeamRankings(room.settings.teams, rankedPlayers) : [];

  room.lastSummary = {
    round: room.currentRound,
    drawerId: drawer?.playerId ?? '',
    drawerNickname: drawer?.nickname ?? 'Player',
    word: revealedWord,
    category: revealedCategory,
    guessersCount: room.correctAnswersCurrent.length,
    correctAnswers: [...room.correctAnswersCurrent],
    standings: rankedPlayers,
    teamRankings: rankedTeams,
  };

  room.phase = 'round_summary';
  room.roundEndsAt = null;
  room.nextPhaseAt = Date.now() + 5500;

  const reasonText =
    reason === 'all_guessed'
      ? `Ellaarum Correct! Word: "${revealedWord}"`
      : reason === 'drawer_left'
        ? `Drawer veliya poitanga. Word: "${revealedWord}"`
        : `Time Mudinjiduchu! Correct word: "${revealedWord}"`;

  pushChat(room, makeChatMsg({ type: 'system', text: reasonText }));
  broadcastRoomState(room);
}

function advanceAfterSummary(room: InternalRoom): void {
  if (room.phase !== 'round_summary') return;
  if (room.currentRound >= room.settings.totalRounds) {
    room.phase = 'finished';
    room.nextPhaseAt = null;
    room.roundEndsAt = null;
    const ranked = computeRankings(Array.from(room.players.values()));
    const rankedTeams = room.settings.teamsEnabled ? computeTeamRankings(room.settings.teams, ranked) : [];
    const championLabel = rankedTeams[0]
      ? `${rankedTeams[0].name} (${rankedTeams[0].score} pts)`
      : ranked[0]
        ? `${ranked[0].nickname} (${ranked[0].score} pts)`
        : '';
    pushChat(
      room,
      makeChatMsg({
        type: 'system',
        text: `Game Mudinjiduchu! Winner: ${championLabel}`,
      }),
    );
    broadcastRoomState(room);
    return;
  }
  startRound(room);
}

function detachClientFromRoom(client: ConnectedClient, explicitLeave: boolean): void {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  if (!room) return;

  const player = room.players.get(client.playerId);
  if (!player) return;

  if (explicitLeave) {
    room.players.delete(client.playerId);
    room.playerOrder = room.playerOrder.filter((id) => id !== client.playerId);
    pushChat(room, makeChatMsg({ type: 'leave', text: `${player.nickname} room-la irundhu poitanga.` }));
    if (room.players.size === 0) {
      rooms.delete(room.code);
      return;
    }
    if (room.hostId === client.playerId) {
      assignNextHost(room);
    }
    rebalancePlayerTeams(room);
    if (room.phase === 'playing' && room.drawerId === client.playerId) {
      finishRound(room, 'drawer_left');
      return;
    }
    broadcastRoomState(room);
  } else {
    player.connected = false;
    if (room.phase === 'playing' && room.drawerId === client.playerId) {
      room.drawerDisconnectedAt = Date.now();
    }
    if (room.hostId === client.playerId) {
      assignNextHost(room);
    }
    broadcastRoomState(room);
  }
}

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
    if (
      now - room.updatedAt > 2 * 60 * 60 * 1000 ||
      (connectedCount === 0 && now - room.updatedAt > 15 * 60 * 1000)
    ) {
      rooms.delete(code);
      continue;
    }

    if (room.phase === 'playing') {
      if (room.drawerDisconnectedAt && now - room.drawerDisconnectedAt > 15000) {
        finishRound(room, 'drawer_left');
        continue;
      }

      const ratio = getRevealRatio(room, now);
      const nextHintStage = ratio >= 0.4 ? 2 : ratio >= 0.18 ? 1 : 0;
      if (nextHintStage > room.hintStage) {
        room.hintStage = nextHintStage;
        broadcastRoomState(room);
      }

      if (room.roundEndsAt && now >= room.roundEndsAt) {
        finishRound(room, 'timeout');
      }
    } else if (room.phase === 'round_summary') {
      if (room.nextPhaseAt && now >= room.nextPhaseAt) {
        advanceAfterSummary(room);
      }
    }
  }
}, 500);

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      activeRooms: rooms.size,
      totalWords: TANGLISH_WORDS.length,
      firebaseConfigured: Boolean(process.env.VITE_FIREBASE_DATABASE_URL && process.env.VITE_FIREBASE_API_KEY),
    });
  });

  app.get('/api/words/summary', (_req, res) => {
    const byCategory: Record<string, number> = {};
    for (const w of TANGLISH_WORDS) {
      byCategory[w.category] = (byCategory[w.category] ?? 0) + 1;
    }
    res.json({ total: TANGLISH_WORDS.length, byCategory, words: TANGLISH_WORDS.map((w) => w.word) });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const checked = validateRoomCode(req.params.code);
    if (!checked.valid) {
      res.status(400).json({ error: checked.error });
      return;
    }
    const room = rooms.get(checked.code);
    if (!room) {
      res.status(404).json({ error: 'Indha room illa illana expire aayiduchu.' });
      return;
    }
    const host = room.players.get(room.hostId);
    res.json({
      code: room.code,
      phase: room.phase,
      playerCount: room.players.size,
      maxPlayers: room.settings.maxPlayers,
      teamsEnabled: room.settings.teamsEnabled,
      teamCount: room.settings.teams.length,
      difficulty: room.settings.difficulty,
      gameMode: room.settings.gameMode,
      totalRounds: room.settings.totalRounds,
      hostNickname: host?.nickname ?? 'Host',
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    ws.on('message', (rawBuffer) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawBuffer.toString());
      } catch {
        sendJson(ws, { type: 'room:error', message: 'Thappu! Invalid message.' });
        return;
      }

      const type = String(msg.type || '');
      if (type === 'ping') {
        sendJson(ws, { type: 'pong', t: msg.t, serverNow: Date.now() });
        return;
      }

      if (type === 'auth:hello') {
        const nickCheck = validateNickname(String(msg.nickname ?? ''));
        if (!nickCheck.valid) {
          sendJson(ws, { type: 'room:error', message: nickCheck.error || 'Nickname podu.' });
          return;
        }
        const playerId = String(msg.playerId || '').slice(0, 80);
        const guestId = String(msg.guestId || 'FA-GUEST').slice(0, 24);
        const avatarId = String(msg.avatarId || 'tiger').slice(0, 24);
        if (!playerId) {
          sendJson(ws, { type: 'room:error', message: 'Player ID missing.' });
          return;
        }

        const existing = clientsByPlayerId.get(playerId);
        const client: ConnectedClient = {
          ws,
          playerId,
          guestId,
          nickname: nickCheck.value,
          avatarId,
          roomCode: existing?.roomCode ?? null,
          lastGuessAt: 0,
          seenMsgIds: new Set<string>(),
        };
        clientsByPlayerId.set(playerId, client);
        clientBySocket.set(ws, client);

        if (client.roomCode) {
          const room = rooms.get(client.roomCode);
          const rp = room?.players.get(playerId);
          if (room && rp) {
            rp.nickname = client.nickname;
            rp.avatarId = client.avatarId;
            rp.connected = true;
            if (room.drawerId === playerId) room.drawerDisconnectedAt = null;
            sendJson(ws, { type: 'auth:ok', playerId, roomCode: room.code });
            broadcastRoomState(room);
            return;
          }
          client.roomCode = null;
        }

        sendJson(ws, { type: 'auth:ok', playerId, roomCode: null });
        return;
      }

      const client = clientBySocket.get(ws);
      if (!client) {
        sendJson(ws, { type: 'room:error', message: 'Modhalla nickname enter pannu.' });
        return;
      }

      if (type === 'room:create') {
        if (client.roomCode) detachClientFromRoom(client, true);
        const code = createUniqueCode();
        const settings = sanitizeSettings(msg.settings as Partial<RoomSettings> | undefined);
        const practiceMode = Boolean(msg.practiceMode);

        const room: InternalRoom = {
          code,
          hostId: client.playerId,
          phase: 'lobby',
          settings,
          players: new Map(),
          playerOrder: [client.playerId],
          currentRound: 0,
          currentQuestionId: null,
          drawerIndex: 0,
          drawerId: null,
          currentWord: null,
          usedWords: [],
          firstCorrectAt: null,
          correctAnswersCurrent: [],
          roundStartedAt: null,
          roundEndsAt: null,
          nextPhaseAt: null,
          hintStage: 0,
          strokes: [],
          chat: [],
          lastSummary: null,
          practiceMode,
          updatedAt: Date.now(),
          drawerDisconnectedAt: null,
          totalCorrectInMatch: 0,
        };

        const hostTeamId = settings.teamsEnabled ? settings.teams[0]?.id ?? null : null;
        if (hostTeamId && settings.teams[0]) {
          settings.teams[0].leaderId = client.playerId;
        }

        const hostPlayer: RoomPlayer = {
          playerId: client.playerId,
          guestId: client.guestId,
          nickname: client.nickname,
          avatarId: client.avatarId,
          teamId: hostTeamId,
          isHost: true,
          isReady: true,
          connected: true,
          score: 0,
          roundPoints: 0,
          correctAnswers: 0,
          questionsPlayed: 0,
          hasGuessedCurrent: false,
          guessRank: null,
          streak: 0,
        };
        room.players.set(client.playerId, hostPlayer);
        pushChat(room, makeChatMsg({ type: 'join', text: `${client.nickname} Room ${code} create pannanga!` }));

        rooms.set(code, room);
        client.roomCode = code;

        if (practiceMode) {
          startRound(room);
        } else {
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'room:join' || type === 'room:rejoin') {
        const checked = validateRoomCode(String(msg.code ?? ''));
        if (!checked.valid) {
          sendJson(ws, { type: 'room:error', message: checked.error });
          return;
        }
        const room = rooms.get(checked.code);
        if (!room) {
          sendJson(ws, {
            type: 'room:error',
            code: 'ROOM_NOT_FOUND',
            message: `Room ${checked.code} illa illana expire aayiduchu.`,
          });
          return;
        }

        const existingPlayer = room.players.get(client.playerId);
        if (existingPlayer) {
          if (client.roomCode && client.roomCode !== room.code) {
            detachClientFromRoom(client, true);
          }
          existingPlayer.connected = true;
          existingPlayer.nickname = client.nickname;
          existingPlayer.avatarId = client.avatarId;
          client.roomCode = room.code;
          if (room.drawerId === client.playerId) room.drawerDisconnectedAt = null;
          broadcastRoomState(room);
          return;
        }

        if (room.players.size >= room.settings.maxPlayers) {
          sendJson(ws, {
            type: 'room:error',
            code: 'ROOM_FULL',
            message: `Room ${checked.code} full aayiduchu (${room.settings.maxPlayers}/${room.settings.maxPlayers}).`,
          });
          return;
        }

        if (client.roomCode && client.roomCode !== room.code) {
          detachClientFromRoom(client, true);
        }

        const requestedTeamId = typeof msg.teamId === 'string' ? msg.teamId : null;
        let assignedTeamId: string | null = null;
        if (room.settings.teamsEnabled) {
          const allPlayers = Array.from(room.players.values());
          const reqTeam = room.settings.teams.find((t) => t.id === requestedTeamId);
          if (reqTeam && allPlayers.filter((p) => p.teamId === reqTeam.id).length < reqTeam.maxPlayers) {
            assignedTeamId = reqTeam.id;
          } else {
            assignedTeamId = pickBestTeamId(room.settings.teams, allPlayers) ?? room.settings.teams[0]?.id ?? null;
          }
        }

        const newPlayer: RoomPlayer = {
          playerId: client.playerId,
          guestId: client.guestId,
          nickname: client.nickname,
          avatarId: client.avatarId,
          teamId: assignedTeamId,
          isHost: false,
          isReady: room.phase !== 'lobby',
          connected: true,
          score: 0,
          roundPoints: 0,
          correctAnswers: 0,
          questionsPlayed: 0,
          hasGuessedCurrent: false,
          guessRank: null,
          streak: 0,
        };
        room.players.set(client.playerId, newPlayer);
        if (!room.playerOrder.includes(client.playerId)) {
          room.playerOrder.push(client.playerId);
        }
        client.roomCode = room.code;

        if (assignedTeamId) {
          const team = room.settings.teams.find((t) => t.id === assignedTeamId);
          if (team && !team.leaderId) team.leaderId = client.playerId;
        }

        pushChat(room, makeChatMsg({ type: 'join', text: `${client.nickname} join pannanga!` }));
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:leave') {
        detachClientFromRoom(client, true);
        sendJson(ws, { type: 'room:left' });
        return;
      }

      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room) {
        sendJson(ws, { type: 'room:error', message: 'Nee ippo endha room-layum illa.' });
        return;
      }

      if (type === 'room:toggle_ready') {
        const player = room.players.get(client.playerId);
        if (!player) return;
        player.isReady = Boolean(msg.ready);
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:switch_team') {
        if (!room.settings.teamsEnabled) return;
        const targetTeamId = String(msg.teamId || '');
        const targetTeam = room.settings.teams.find((t) => t.id === targetTeamId);
        const targetPlayerId =
          room.hostId === client.playerId && typeof msg.playerId === 'string'
            ? msg.playerId
            : client.playerId;
        const targetPlayer = room.players.get(targetPlayerId);
        if (!targetTeam || !targetPlayer) return;

        const currentCount = Array.from(room.players.values()).filter(
          (p) => p.teamId === targetTeam.id && p.playerId !== targetPlayer.playerId,
        ).length;
        if (currentCount >= targetTeam.maxPlayers) {
          sendJson(ws, { type: 'room:error', message: `${targetTeam.name} full aayiduchu!` });
          return;
        }

        targetPlayer.teamId = targetTeam.id;
        rebalancePlayerTeams(room);
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:update_teams') {
        if (room.hostId !== client.playerId) {
          sendJson(ws, { type: 'room:error', message: 'Host mattum thaan team settings maatha mudiyum.' });
          return;
        }
        const teamsEnabled =
          typeof msg.teamsEnabled === 'boolean' ? msg.teamsEnabled : room.settings.teamsEnabled;
        const incomingTeams = sanitizeTeams(msg.teams as TeamConfig[] | undefined, room.settings.teams.length);
        room.settings.teamsEnabled = teamsEnabled;
        room.settings.teams = incomingTeams.slice(0, MAX_TEAMS);
        rebalancePlayerTeams(room);
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:update_settings') {
        if (room.hostId !== client.playerId) {
          sendJson(ws, { type: 'room:error', message: 'Host mattum thaan settings maatha mudiyum.' });
          return;
        }
        room.settings = sanitizeSettings(msg.settings as Partial<RoomSettings> | undefined, room.settings);
        rebalancePlayerTeams(room);
        broadcastRoomState(room);
        return;
      }

      if (type === 'game:start') {
        if (room.hostId !== client.playerId) {
          sendJson(ws, { type: 'room:error', message: 'Host mattum thaan game start panna mudiyum.' });
          return;
        }
        const allowPractice = Boolean(msg.practiceMode) || room.players.size === 1;
        const check = canStartRoom(Array.from(room.players.values()), allowPractice);
        if (!check.ok) {
          sendJson(ws, { type: 'room:error', message: check.reason });
          return;
        }
        room.practiceMode = room.players.size === 1 && allowPractice;
        room.currentRound = 0;
        room.drawerIndex = 0;
        room.usedWords = [];
        room.firstCorrectAt = null;
        room.correctAnswersCurrent = [];
        room.totalCorrectInMatch = 0;
        room.lastSummary = null;
        for (const p of room.players.values()) {
          p.score = 0;
          p.roundPoints = 0;
          p.correctAnswers = 0;
          p.questionsPlayed = 0;
          p.streak = 0;
          p.hasGuessedCurrent = false;
          p.guessRank = null;
        }
        startRound(room);
        return;
      }

      if (type === 'game:play_again') {
        if (room.hostId !== client.playerId) {
          sendJson(ws, { type: 'room:error', message: 'Host mattum thaan rematch start panna mudiyum.' });
          return;
        }
        room.phase = 'lobby';
        room.currentRound = 0;
        room.currentQuestionId = null;
        room.drawerIndex = 0;
        room.drawerId = null;
        room.currentWord = null;
        room.usedWords = [];
        room.firstCorrectAt = null;
        room.correctAnswersCurrent = [];
        room.totalCorrectInMatch = 0;
        room.lastSummary = null;
        room.strokes = [];
        room.nextPhaseAt = null;
        room.roundEndsAt = null;
        for (const p of room.players.values()) {
          p.score = 0;
          p.roundPoints = 0;
          p.correctAnswers = 0;
          p.questionsPlayed = 0;
          p.streak = 0;
          p.hasGuessedCurrent = false;
          p.guessRank = null;
          p.isReady = p.isHost;
        }
        pushChat(room, makeChatMsg({ type: 'system', text: 'Lobby-ku vandhaachu! Rematch ready.' }));
        broadcastRoomState(room);
        return;
      }

      if (type === 'game:next_round') {
        if (room.hostId !== client.playerId && !room.practiceMode) return;
        if (room.phase === 'round_summary') {
          advanceAfterSummary(room);
        } else if (room.phase === 'playing' && room.practiceMode) {
          finishRound(room, 'timeout');
        }
        return;
      }

      // Drawing stroke events (STRICTLY drawer only)
      if (type.startsWith('draw:')) {
        if (room.phase !== 'playing' || room.drawerId !== client.playerId) return;

        if (type === 'draw:stroke_start') {
          const strokeId = String(msg.strokeId || '').slice(0, 48);
          const tool = msg.tool === 'eraser' ? 'eraser' : 'pencil';
          const color = String(msg.color || '#111827').slice(0, 16);
          const size = Math.max(2, Math.min(40, Number(msg.size) || 8));
          const point = msg.point as StrokePoint | undefined;
          if (!strokeId || !point) return;
          const cleanPoint = compressStrokePoints([point])[0];
          const stroke: DrawStroke = { id: strokeId, tool, color, size, points: [cleanPoint] };
          room.strokes.push(stroke);
          if (room.strokes.length > 400) room.strokes = room.strokes.slice(-400);
          broadcastToRoom(room, { type: 'draw:stroke_start', stroke }, client.playerId);
          return;
        }

        if (type === 'draw:stroke_points') {
          const strokeId = String(msg.strokeId || '').slice(0, 48);
          const rawPoints = Array.isArray(msg.points) ? (msg.points as StrokePoint[]) : [];
          if (!strokeId || rawPoints.length === 0) return;
          const stroke = room.strokes.find((s) => s.id === strokeId);
          if (!stroke) return;
          const cleanPoints = compressStrokePoints(rawPoints.slice(0, 60));
          stroke.points.push(...cleanPoints);
          if (stroke.points.length > 800) stroke.points = stroke.points.slice(-800);
          broadcastToRoom(room, { type: 'draw:stroke_points', strokeId, points: cleanPoints }, client.playerId);
          return;
        }

        if (type === 'draw:stroke_end') {
          const strokeId = String(msg.strokeId || '').slice(0, 48);
          if (!strokeId) return;
          broadcastToRoom(room, { type: 'draw:stroke_end', strokeId }, client.playerId);
          return;
        }

        if (type === 'draw:undo') {
          if (room.strokes.length > 0) {
            room.strokes.pop();
            broadcastToRoom(room, { type: 'draw:undo' }, client.playerId);
          }
          return;
        }

        if (type === 'draw:clear') {
          room.strokes = [];
          broadcastToRoom(room, { type: 'draw:clear' }, client.playerId);
          return;
        }
      }

      if (type === 'chat:guess') {
        const providedRoomCode = typeof msg.roomCode === 'string' ? msg.roomCode.trim().toUpperCase() : undefined;
        const providedQuestionId = typeof msg.questionId === 'string' ? msg.questionId.trim() : undefined;

        const player = room.players.get(client.playerId);
        if (!player) {
          sendJson(ws, { type: 'room:error', code: 'NOT_IN_ROOM', message: 'Indha room-la nee illa.' });
          return;
        }

        // Strict server-side authorization & DRAWER restriction check
        const access = canPlayerSubmitChatOrGuess({
          expectedRoomCode: room.code,
          providedRoomCode,
          expectedQuestionId: room.currentQuestionId,
          providedQuestionId,
          playerId: client.playerId,
          drawerId: room.drawerId,
          phase: room.phase,
        });
        if (!access.allowed) {
          sendJson(ws, {
            type: 'room:error',
            code: access.code || 'CHAT_BLOCKED',
            message: access.reason || DRAWER_CHAT_BLOCKED_MESSAGE,
          });
          return;
        }

        const text = String(msg.text || '').trim().slice(0, 64);
        const msgId = String(msg.msgId || '').slice(0, 64);
        if (!text) return;

        // Idempotency & rate-limit guards
        if (msgId && client.seenMsgIds.has(msgId)) return;
        const submittedAt = Date.now(); // Server-authoritative millisecond timestamp!
        if (submittedAt - client.lastGuessAt < 200) return;
        client.lastGuessAt = submittedAt;
        if (msgId) {
          client.seenMsgIds.add(msgId);
          if (client.seenMsgIds.size > 120) {
            const first = client.seenMsgIds.values().next().value;
            if (first) client.seenMsgIds.delete(first);
          }
        }

        // Server-verified guess scoring during active round (GUESSER role only)
        if (room.phase === 'playing' && room.currentWord && client.playerId !== room.drawerId && access.role === 'GUESSER') {
          if (player.hasGuessedCurrent) {
            if (isGuessCorrect(text, room.currentWord.word)) {
              sendJson(ws, { type: 'room:error', message: 'Nee already correct answer sollita!' });
              return;
            }
          } else {
            if (isGuessCorrect(text, room.currentWord.word)) {
              // Time-based first-correct-answer scoring using receipt order & server ms timestamps
              const { points, elapsedSeconds } = calculateTimeBasedScore(room.firstCorrectAt, submittedAt);
              if (room.firstCorrectAt === null) {
                room.firstCorrectAt = submittedAt;
              }

              const rank = room.correctAnswersCurrent.length + 1;
              player.hasGuessedCurrent = true;
              player.guessRank = rank;
              player.streak += 1;
              player.correctAnswers += 1;
              player.roundPoints = points;
              player.score += points;
              room.totalCorrectInMatch += 1;

              const teamName = room.settings.teamsEnabled
                ? room.settings.teams.find((t) => t.id === player.teamId)?.name ?? null
                : null;

              const entry: CorrectAnswerEntry = {
                playerId: player.playerId,
                nickname: player.nickname,
                teamId: player.teamId,
                teamName,
                points,
                rank,
                elapsedSeconds,
                submittedAt,
              };
              room.correctAnswersCurrent.push(entry);

              const notifText = formatScoreNotification(rank, points);
              const correctMsg = makeChatMsg({
                type: 'correct',
                playerId: player.playerId,
                nickname: player.nickname,
                avatarId: player.avatarId,
                text: `${player.nickname}: ${notifText}`,
                pointsAwarded: points,
                rank,
              });
              pushChat(room, correctMsg);
              broadcastToRoom(room, { type: 'chat:message', message: correctMsg });
              broadcastToRoom(room, {
                type: 'guess:correct',
                playerId: player.playerId,
                nickname: player.nickname,
                points,
                rank,
                elapsedSeconds,
                message: notifText,
              });

              const activeGuessers = Array.from(room.players.values()).filter(
                (p) => p.playerId !== room.drawerId && p.connected,
              );
              const remainingGuessers = activeGuessers.filter((p) => !p.hasGuessedCurrent);
              if (remainingGuessers.length === 0) {
                finishRound(room, 'all_guessed');
              } else {
                broadcastRoomState(room);
              }
              return;
            }

            // Wrong answer receives 0 points & shows clear Tanglish feedback
            if (isGuessClose(text, room.currentWord.word)) {
              const closeMsg = makeChatMsg({
                type: 'close',
                playerId: player.playerId,
                nickname: player.nickname,
                avatarId: player.avatarId,
                text: `Kitta vandhuta! "${text}" romba close!`,
              });
              sendJson(ws, { type: 'chat:message', message: closeMsg });
            } else {
              const wrongMsg = makeChatMsg({
                type: 'wrong',
                playerId: player.playerId,
                nickname: player.nickname,
                avatarId: player.avatarId,
                text: `Thappu! "${text}" — 0 pts`,
              });
              sendJson(ws, { type: 'chat:message', message: wrongMsg });
            }

            // Also broadcast the plain guess text to others (without spamming wrong badge)
            const publicGuess = makeChatMsg({
              type: 'guess',
              playerId: player.playerId,
              nickname: player.nickname,
              avatarId: player.avatarId,
              text,
            });
            pushChat(room, publicGuess);
            broadcastToRoom(room, { type: 'chat:message', message: publicGuess }, client.playerId);
            return;
          }
        }

        const msgOut = makeChatMsg({
          type: 'guess',
          playerId: player.playerId,
          nickname: player.nickname,
          avatarId: player.avatarId,
          text,
        });
        pushChat(room, msgOut);
        broadcastToRoom(room, { type: 'chat:message', message: msgOut });
      }
    });

    ws.on('close', () => {
      const client = clientBySocket.get(ws);
      if (client) {
        detachClientFromRoom(client, false);
      }
    });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Friends Pirate Arena server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Friends Pirate Arena server:', err);
  process.exit(1);
});
