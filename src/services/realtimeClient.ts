import type {
  ChatMessage,
  ConnectionState,
  DrawStroke,
  PlayerProfile,
  RoomPublicState,
  RoomSettings,
  StrokePoint,
} from '../game/types';

export interface RealtimeListeners {
  onConnectionChange?: (state: ConnectionState, rttMs: number | null) => void;
  onRoomState?: (state: RoomPublicState) => void;
  onRoomLeft?: () => void;
  onError?: (message: string, code?: string) => void;
  onChatMessage?: (message: ChatMessage) => void;
  onGuessCorrect?: (payload: {
    playerId: string;
    nickname: string;
    points: number;
    rank: number;
    elapsedSeconds?: number;
    message?: string;
  }) => void;
  onStrokeStart?: (stroke: DrawStroke) => void;
  onStrokePoints?: (strokeId: string, points: StrokePoint[]) => void;
  onStrokeEnd?: (strokeId: string) => void;
  onStrokeUndo?: () => void;
  onStrokeClear?: () => void;
}

class ArenaRealtimeClient {
  private ws: WebSocket | null = null;
  private listeners: RealtimeListeners = {};
  private profile: PlayerProfile | null = null;
  private pendingQueue: Array<Record<string, unknown>> = [];
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private activeRoomCode: string | null = null;
  private closedManually = false;
  public clockOffsetMs = 0;

  setListeners(listeners: RealtimeListeners): void {
    this.listeners = listeners;
  }

  connect(profile: PlayerProfile, resumeRoomCode?: string | null): void {
    this.profile = profile;
    if (resumeRoomCode) this.activeRoomCode = resumeRoomCode;
    this.closedManually = false;
    this.openSocket();
  }

  updateProfile(profile: PlayerProfile): void {
    this.profile = profile;
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.rawSend({
        type: 'auth:hello',
        playerId: profile.playerId,
        guestId: profile.guestId,
        nickname: profile.nickname,
        avatarId: profile.avatarId,
      });
    }
  }

  private openSocket(): void {
    if (typeof window === 'undefined' || !this.profile) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.listeners.onConnectionChange?.(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting', null);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.listeners.onConnectionChange?.('connected', null);
        if (this.profile) {
          this.rawSend({
            type: 'auth:hello',
            playerId: this.profile.playerId,
            guestId: this.profile.guestId,
            nickname: this.profile.nickname,
            avatarId: this.profile.avatarId,
          });
        }
        if (this.activeRoomCode) {
          this.rawSend({ type: 'room:rejoin', code: this.activeRoomCode });
        }
        const queued = [...this.pendingQueue];
        this.pendingQueue = [];
        for (const payload of queued) {
          this.rawSend(payload);
        }
        this.startPingLoop();
      };

      ws.onmessage = (event) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(String(event.data));
        } catch {
          return;
        }
        const type = String(data.type || '');
        if (type === 'pong') {
          const sentAt = Number(data.t || 0);
          const serverNow = Number(data.serverNow || Date.now());
          if (sentAt > 0) {
            const now = Date.now();
            const rtt = Math.max(0, now - sentAt);
            this.clockOffsetMs = serverNow - (sentAt + rtt / 2);
            this.listeners.onConnectionChange?.('connected', rtt);
          }
          return;
        }
        if (type === 'room:state') {
          const state = data.state as RoomPublicState;
          this.activeRoomCode = state.code;
          this.clockOffsetMs = state.serverNow - Date.now();
          this.listeners.onRoomState?.(state);
          return;
        }
        if (type === 'room:left') {
          this.activeRoomCode = null;
          this.listeners.onRoomLeft?.();
          return;
        }
        if (type === 'room:error') {
          const code = typeof data.code === 'string' ? data.code : undefined;
          if (code === 'ROOM_NOT_FOUND') {
            this.activeRoomCode = null;
          }
          this.listeners.onError?.(String(data.message || 'Thappu aayiduchu.'), code);
          return;
        }
        if (type === 'chat:message') {
          this.listeners.onChatMessage?.(data.message as ChatMessage);
          return;
        }
        if (type === 'guess:correct') {
          this.listeners.onGuessCorrect?.({
            playerId: String(data.playerId),
            nickname: String(data.nickname),
            points: Number(data.points || 0),
            rank: Number(data.rank || 1),
            elapsedSeconds: Number(data.elapsedSeconds || 0),
            message: typeof data.message === 'string' ? data.message : undefined,
          });
          return;
        }
        if (type === 'draw:stroke_start') {
          this.listeners.onStrokeStart?.(data.stroke as DrawStroke);
          return;
        }
        if (type === 'draw:stroke_points') {
          this.listeners.onStrokePoints?.(String(data.strokeId), (data.points as StrokePoint[]) || []);
          return;
        }
        if (type === 'draw:stroke_end') {
          this.listeners.onStrokeEnd?.(String(data.strokeId));
          return;
        }
        if (type === 'draw:undo') {
          this.listeners.onStrokeUndo?.();
          return;
        }
        if (type === 'draw:clear') {
          this.listeners.onStrokeClear?.();
        }
      };

      ws.onclose = () => {
        this.ws = null;
        this.stopPingLoop();
        if (this.closedManually) {
          this.listeners.onConnectionChange?.('offline', null);
          return;
        }
        this.scheduleReconnect();
      };

      ws.onerror = () => {};
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null) return;
    this.reconnectAttempts += 1;
    const delay = Math.min(8000, 600 * Math.pow(1.6, Math.min(this.reconnectAttempts, 5)));
    this.listeners.onConnectionChange?.('reconnecting', null);
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket();
    }, delay);
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    this.pingTimer = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.rawSend({ type: 'ping', t: Date.now() });
      }
    }, 6000);
  }

  private stopPingLoop(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private rawSend(payload: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private send(payload: Record<string, unknown>, queueIfClosed = true): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.rawSend(payload);
    } else if (queueIfClosed) {
      this.pendingQueue.push(payload);
      if (this.pendingQueue.length > 20) this.pendingQueue.shift();
      this.openSocket();
    }
  }

  disconnect(): void {
    this.closedManually = true;
    this.stopPingLoop();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }

  createRoom(settings: Partial<RoomSettings>, practiceMode = false): void {
    this.send({ type: 'room:create', settings, practiceMode });
  }

  joinRoom(code: string, teamId?: string): void {
    this.activeRoomCode = code;
    this.send({ type: 'room:join', code, teamId });
  }

  leaveRoom(): void {
    this.activeRoomCode = null;
    this.send({ type: 'room:leave' }, false);
  }

  toggleReady(ready: boolean): void {
    this.send({ type: 'room:toggle_ready', ready });
  }

  switchTeam(teamId: string, playerId?: string): void {
    this.send({ type: 'room:switch_team', teamId, playerId });
  }

  updateTeams(teamsEnabled: boolean, teams: RoomSettings['teams']): void {
    this.send({ type: 'room:update_teams', teamsEnabled, teams });
  }

  updateRoomSettings(settings: Partial<RoomSettings>): void {
    this.send({ type: 'room:update_settings', settings });
  }

  startGame(practiceMode = false): void {
    this.send({ type: 'game:start', practiceMode });
  }

  playAgain(): void {
    this.send({ type: 'game:play_again' });
  }

  nextRound(): void {
    this.send({ type: 'game:next_round' });
  }

  sendGuess(text: string, questionId?: string | null): void {
    const msgId = `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    this.send({
      type: 'chat:guess',
      text,
      msgId,
      roomCode: this.activeRoomCode ?? undefined,
      questionId: questionId ?? undefined,
    });
  }

  emitStrokeStart(stroke: DrawStroke): void {
    if (stroke.points.length === 0) return;
    this.send(
      {
        type: 'draw:stroke_start',
        strokeId: stroke.id,
        tool: stroke.tool,
        color: stroke.color,
        size: stroke.size,
        point: stroke.points[0],
      },
      false,
    );
  }

  emitStrokePoints(strokeId: string, points: StrokePoint[]): void {
    if (points.length === 0) return;
    this.send({ type: 'draw:stroke_points', strokeId, points }, false);
  }

  emitStrokeEnd(strokeId: string): void {
    this.send({ type: 'draw:stroke_end', strokeId }, false);
  }

  emitUndo(): void {
    this.send({ type: 'draw:undo' }, false);
  }

  emitClear(): void {
    this.send({ type: 'draw:clear' }, false);
  }
}

export const realtimeClient = new ArenaRealtimeClient();
