import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import type {
  AppSettings,
  ConnectionState,
  DrawStroke,
  GameModeId,
  PlayerProfile,
  RoomPublicState,
  RoomSettings,
  ScreenId,
  StrokePoint,
} from './game/types';
import { createDefaultTeams, parseRoomCodeFromInput } from './game/roomState';
import { WORD_CATEGORIES } from './game/words';
import {
  createGuestProfile,
  loadActiveRoomCode,
  loadProfile,
  loadSettings,
  resetGuestProfile,
  saveActiveRoomCode,
  saveProfile,
  saveSettings,
} from './services/storage';
import { realtimeClient } from './services/realtimeClient';
import { setSoundMuted, soundFx } from './services/sound';
import { signInGuestWithFirebase } from './services/firebaseClient';
import type { DrawingCanvasHandle } from './components/DrawingCanvas';
import { BottomTabBar, DesktopHubHeader } from './components/ArenaChrome';
import { SplashScreen } from './components/screens/SplashScreen';
import { LoginScreen } from './components/screens/LoginScreen';
import { HomeScreen } from './components/screens/HomeScreen';
import { CreateRoomScreen } from './components/screens/CreateRoomScreen';
import { JoinRoomScreen } from './components/screens/JoinRoomScreen';
import { LobbyScreen } from './components/screens/LobbyScreen';
import { GameSelectionScreen } from './components/screens/GameSelectionScreen';
import { GamePlayScreen } from './components/screens/GamePlayScreen';
import { ScoreboardScreen } from './components/screens/ScoreboardScreen';
import { WinnerScreen } from './components/screens/WinnerScreen';
import { ProfileScreen } from './components/screens/ProfileScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';

interface ToastBanner {
  id: number;
  tone: 'success' | 'error' | 'info';
  text: string;
}

const HUB_SCREENS = new Set<ScreenId>(['home', 'create', 'join', 'games', 'profile', 'settings']);

function getUrlRoomCode(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('room');
  if (!raw) return null;
  const parsed = parseRoomCodeFromInput(raw);
  return parsed.length === 6 ? parsed : null;
}

function getAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const initialProfile = useRef<PlayerProfile | null>(loadProfile());
  const initialSettings = useRef<AppSettings>(loadSettings());
  const initialUrlRoom = useRef<string | null>(getUrlRoomCode());

  const [profile, setProfile] = useState<PlayerProfile | null>(initialProfile.current);
  const [settings, setSettings] = useState<AppSettings>(initialSettings.current);
  const [screen, setScreen] = useState<ScreenId>(() => {
    if (getAutostart()) {
      return initialProfile.current ? 'home' : 'login';
    }
    if (initialUrlRoom.current) {
      return initialProfile.current ? 'join' : 'login';
    }
    return 'splash';
  });

  const [connectionState, setConnectionState] = useState<ConnectionState>('offline');
  const [rttMs, setRttMs] = useState<number | null>(null);
  const [room, setRoom] = useState<RoomPublicState | null>(null);
  const [pendingRoomCode, setPendingRoomCode] = useState<string | null>(initialUrlRoom.current);
  const [resumeRoomCode, setResumeRoomCode] = useState<string | null>(() => {
    const saved = loadActiveRoomCode();
    return saved && saved !== initialUrlRoom.current ? saved : null;
  });
  const [createInitialMode, setCreateInitialMode] = useState<GameModeId>('drawing');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastBanner | null>(null);

  const canvasRef = useRef<DrawingCanvasHandle | null>(null);
  const lastPhaseRef = useRef<string | null>(null);
  const statsRecordedRoomRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastBanner['tone'] = 'info') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), tone, text });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Keep sound engine synced with settings
  useEffect(() => {
    setSoundMuted(!settings.soundEnabled);
  }, [settings.soundEnabled]);

  // Mirror screen/phase state to document.body.dataset.state for crisp shell hygiene
  useEffect(() => {
    const mapped =
      screen === 'splash' || screen === 'login'
        ? 'title'
        : screen === 'play'
          ? 'playing'
          : screen === 'winner'
            ? 'gameover'
            : screen === 'lobby'
              ? 'lobby'
              : 'menu';
    document.body.dataset.state = mapped;
  }, [screen]);

  // Record player stats cleanly once when match ends
  const recordMatchStats = useCallback((finishedRoom: RoomPublicState, myPlayerId: string) => {
    const key = `${finishedRoom.code}_${finishedRoom.currentRound}`;
    if (statsRecordedRoomRef.current === key) return;
    statsRecordedRoomRef.current = key;
    const me = finishedRoom.players.find((p) => p.playerId === myPlayerId);
    if (!me) return;
    const won = finishedRoom.winner?.playerId === myPlayerId;
    setProfile((prev) => {
      if (!prev) return prev;
      const updated: PlayerProfile = {
        ...prev,
        stats: {
          gamesPlayed: prev.stats.gamesPlayed + 1,
          wins: prev.stats.wins + (won ? 1 : 0),
          wordsGuessed: prev.stats.wordsGuessed + (me.correctAnswers || 0),
          bestScore: Math.max(prev.stats.bestScore, me.score),
          totalScore: prev.stats.totalScore + me.score,
        },
      };
      saveProfile(updated);
      return updated;
    });
  }, []);

  // Bind WebSocket realtime event listeners
  useEffect(() => {
    realtimeClient.setListeners({
      onConnectionChange: (state, rtt) => {
        setConnectionState(state);
        if (rtt !== null) setRttMs(rtt);
      },
      onRoomState: (nextRoom) => {
        setRoom(nextRoom);
        setJoinError(null);
        saveActiveRoomCode(nextRoom.code);
        setResumeRoomCode(null);

        const prevPhase = lastPhaseRef.current;
        lastPhaseRef.current = nextRoom.phase;

        if (nextRoom.phase === 'lobby') {
          if (prevPhase !== 'lobby') soundFx.join();
          setScreen('lobby');
        } else if (nextRoom.phase === 'playing') {
          if (prevPhase !== 'playing') {
            soundFx.roundStart();
            statsRecordedRoomRef.current = null;
          }
          setScreen('play');
        } else if (nextRoom.phase === 'round_summary') {
          if (prevPhase !== 'round_summary') soundFx.roundEnd();
          setScreen('scoreboard');
        } else if (nextRoom.phase === 'finished') {
          if (prevPhase !== 'finished') {
            soundFx.victory();
            if (profile) recordMatchStats(nextRoom, profile.playerId);
          }
          setScreen('winner');
        }
      },
      onRoomLeft: () => {
        setRoom(null);
        lastPhaseRef.current = null;
        saveActiveRoomCode(null);
        setScreen('home');
      },
      onError: (message, code) => {
        if (code === 'ROOM_NOT_FOUND' || code === 'ROOM_FULL') {
          setJoinError(message);
          saveActiveRoomCode(null);
          setResumeRoomCode(null);
        }
        showToast(message, 'error');
      },
      onChatMessage: (msg) => {
        if (msg.type === 'close') soundFx.close();
        setRoom((prev) => {
          if (!prev) return prev;
          if (prev.chat.some((m) => m.id === msg.id)) return prev;
          return { ...prev, chat: [...prev.chat.slice(-119), msg] };
        });
      },
      onGuessCorrect: ({ nickname, points, rank, message }) => {
        soundFx.correct();
        showToast(message || `${nickname}: Super! +${points} Points! (#${rank})`, 'success');
      },
      onStrokeStart: (stroke) => {
        canvasRef.current?.appendRemoteStrokeStart(stroke);
      },
      onStrokePoints: (strokeId, points) => {
        canvasRef.current?.appendRemoteStrokePoints(strokeId, points);
      },
      onStrokeUndo: () => {
        canvasRef.current?.undoRemote();
      },
      onStrokeClear: () => {
        canvasRef.current?.clearRemote();
      },
    });
  }, [profile, recordMatchStats, showToast]);

  // Connect socket once profile exists
  useEffect(() => {
    if (!profile) return;
    realtimeClient.connect(profile);
    return () => {
      // keep connection alive across screen swaps
    };
  }, [profile?.playerId]);

  // Auto-join invited room after returning player already has profile on `?room=`
  useEffect(() => {
    if (profile && pendingRoomCode && screen === 'join' && !room) {
      // Let JoinRoomScreen show preview so user can confirm joining cleanly
    }
  }, [profile, pendingRoomCode, screen, room]);

  const handleSplashEnter = () => {
    soundFx.click();
    if (profile) {
      setScreen(pendingRoomCode ? 'join' : 'home');
    } else {
      setScreen('login');
    }
  };

  const handleGuestLogin = async (nickname: string, avatarId: string) => {
    soundFx.join();
    const created = createGuestProfile(nickname, avatarId);
    setProfile(created);
    // Optional Firebase Anonymous Auth when VITE_FIREBASE_* env vars are supplied
    signInGuestWithFirebase().catch(() => undefined);
    realtimeClient.connect(created);

    if (pendingRoomCode) {
      realtimeClient.joinRoom(pendingRoomCode);
      setPendingRoomCode(null);
      window.history.replaceState({}, '', window.location.pathname);
    } else {
      setScreen('home');
    }
  };

  const handleCreateRoom = (roomSettings: RoomSettings, practiceMode: boolean) => {
    soundFx.click();
    realtimeClient.createRoom(roomSettings, practiceMode);
  };

  const handleQuickPractice = (mode: GameModeId) => {
    soundFx.click();
    realtimeClient.createRoom(
      {
        gameMode: mode,
        difficulty: settings.defaultDifficulty,
        totalRounds: settings.defaultRounds || 10,
        roundDurationSec: mode === 'blitz' ? 35 : settings.defaultDurationSec,
        maxPlayers: 10,
        categories: [...WORD_CATEGORIES],
        teamsEnabled: false,
        teams: createDefaultTeams(2, 5),
        drawerMode: 'rotate',
        selectedDrawerId: null,
        randomWords: true,
        showScores: settings.showScores,
      },
      true,
    );
  };

  const handleJoinRoom = (code: string) => {
    soundFx.click();
    setJoinError(null);
    realtimeClient.joinRoom(code);
    window.history.replaceState({}, '', window.location.pathname);
  };

  const handleResumeRoom = () => {
    if (!resumeRoomCode) return;
    soundFx.click();
    realtimeClient.joinRoom(resumeRoomCode);
  };

  const handleLeaveRoom = () => {
    soundFx.click();
    realtimeClient.leaveRoom();
    setRoom(null);
    lastPhaseRef.current = null;
    saveActiveRoomCode(null);
    setScreen('home');
  };

  const handleUpdateProfile = (nickname: string, avatarId: string) => {
    if (!profile) return;
    soundFx.click();
    const next: PlayerProfile = { ...profile, nickname, avatarId };
    saveProfile(next);
    setProfile(next);
    realtimeClient.updateProfile(next);
    showToast('Profile updated', 'success');
  };

  const handleUpdateSettings = (next: AppSettings) => {
    saveSettings(next);
    setSettings(next);
    setSoundMuted(!next.soundEnabled);
  };

  const handleResetSession = () => {
    realtimeClient.leaveRoom();
    realtimeClient.disconnect();
    resetGuestProfile();
    setProfile(null);
    setRoom(null);
    setResumeRoomCode(null);
    setScreen('login');
  };

  const handleStrokeStart = useCallback((stroke: DrawStroke) => {
    realtimeClient.emitStrokeStart(stroke);
  }, []);

  const handleStrokePoints = useCallback((strokeId: string, points: StrokePoint[]) => {
    realtimeClient.emitStrokePoints(strokeId, points);
  }, []);

  const handleStrokeEnd = useCallback((strokeId: string) => {
    realtimeClient.emitStrokeEnd(strokeId);
  }, []);

  const handleUndo = useCallback(() => {
    realtimeClient.emitUndo();
  }, []);

  const handleClear = useCallback(() => {
    realtimeClient.emitClear();
  }, []);

  const handleNavigate = (target: ScreenId) => {
    soundFx.click();
    if (target === 'create') setCreateInitialMode('drawing');
    setScreen(target);
  };

  const showHubChrome = Boolean(profile) && HUB_SCREENS.has(screen);

  return (
    <div className="min-h-screen w-full bg-[#0B0816] text-slate-100 flex flex-col">
      {/* Transient Notification Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.2 }}
            role="status"
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw]"
          >
            <div
              className={`px-4 py-2.5 rounded-2xl shadow-2xl border flex items-center gap-2.5 text-sm font-semibold ${
                toast.tone === 'success'
                  ? 'bg-[#0E2B24] border-emerald-400/50 text-emerald-100'
                  : toast.tone === 'error'
                    ? 'bg-[#2E1320] border-rose-400/50 text-rose-100'
                    : 'bg-[#1D1638] border-violet-400/40 text-white'
              }`}
            >
              {toast.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{toast.text}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setToast(null)}
                className="ml-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hub Top Navigation (Desktop only) */}
      {showHubChrome && (
        <DesktopHubHeader
          currentScreen={screen}
          onNavigate={handleNavigate}
          connectionState={connectionState}
          rttMs={rttMs}
          onQuickCreate={() => {
            setCreateInitialMode('drawing');
            setScreen('create');
          }}
        />
      )}

      {/* Active Screen Router */}
      <AnimatePresence mode="wait">
        <motion.div
          key={screen}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="flex-1 flex flex-col"
        >
          {screen === 'splash' && (
            <SplashScreen
              onEnter={handleSplashEnter}
              hasExistingProfile={Boolean(profile)}
            />
          )}

          {screen === 'login' && (
            <LoginScreen
              initialNickname={profile?.nickname || ''}
              initialAvatarId={profile?.avatarId || 'tiger'}
              existingGuestId={profile?.guestId}
              pendingRoomCode={pendingRoomCode}
              onSubmit={handleGuestLogin}
            />
          )}

          {screen === 'home' && profile && (
            <HomeScreen
              profile={profile}
              connectionState={connectionState}
              rttMs={rttMs}
              resumeRoomCode={resumeRoomCode}
              onNavigate={handleNavigate}
              onQuickPractice={handleQuickPractice}
              onResumeRoom={handleResumeRoom}
              onDismissResume={() => {
                saveActiveRoomCode(null);
                setResumeRoomCode(null);
              }}
            />
          )}

          {screen === 'create' && profile && (
            <CreateRoomScreen
              defaultSettings={settings}
              initialMode={createInitialMode}
              onBack={() => setScreen('home')}
              onCreate={handleCreateRoom}
            />
          )}

          {screen === 'join' && profile && (
            <JoinRoomScreen
              initialInput={pendingRoomCode || ''}
              errorMessage={joinError}
              onBack={() => {
                setPendingRoomCode(null);
                setScreen('home');
              }}
              onJoin={handleJoinRoom}
            />
          )}

          {screen === 'games' && profile && (
            <GameSelectionScreen
              onHostMode={(mode) => {
                setCreateInitialMode(mode);
                setScreen('create');
              }}
              onPracticeMode={handleQuickPractice}
            />
          )}

          {screen === 'lobby' && room && profile && (
            <LobbyScreen
              room={room}
              currentPlayerId={profile.playerId}
              connectionState={connectionState}
              rttMs={rttMs}
              onToggleReady={(ready) => {
                soundFx.ready();
                realtimeClient.toggleReady(ready);
              }}
              onStartGame={(practice) => {
                soundFx.click();
                realtimeClient.startGame(practice);
              }}
              onUpdateTeams={(teamsEnabled, teams) => {
                realtimeClient.updateTeams(teamsEnabled, teams);
              }}
              onSwitchTeam={(teamId, targetPlayerId) => {
                soundFx.click();
                realtimeClient.switchTeam(teamId, targetPlayerId);
              }}
              onLeave={handleLeaveRoom}
            />
          )}

          {screen === 'play' && room && profile && (
            <GamePlayScreen
              room={room}
              currentPlayerId={profile.playerId}
              connectionState={connectionState}
              rttMs={rttMs}
              muted={!settings.soundEnabled}
              canvasRef={canvasRef}
              onToggleMute={() => handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
              onSendGuess={(text) => {
                if (room.phase === 'playing' && room.drawerId === profile.playerId) return;
                realtimeClient.sendGuess(text, room.currentQuestionId);
              }}
              onFinishPracticeRound={() => realtimeClient.nextRound()}
              onLeaveRoom={handleLeaveRoom}
              onStrokeStart={handleStrokeStart}
              onStrokePoints={handleStrokePoints}
              onStrokeEnd={handleStrokeEnd}
              onUndo={handleUndo}
              onClear={handleClear}
            />
          )}

          {screen === 'scoreboard' && room && profile && (
            <ScoreboardScreen
              room={room}
              currentPlayerId={profile.playerId}
              onNextRound={() => realtimeClient.nextRound()}
            />
          )}

          {screen === 'winner' && room && profile && (
            <WinnerScreen
              room={room}
              currentPlayerId={profile.playerId}
              onPlayAgain={() => realtimeClient.playAgain()}
              onBackToLobby={() => realtimeClient.playAgain()}
              onExitRoom={handleLeaveRoom}
            />
          )}

          {screen === 'profile' && profile && (
            <ProfileScreen
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
            />
          )}

          {screen === 'settings' && profile && (
            <SettingsScreen
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onResetSession={handleResetSession}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Mobile Bottom Navigation (Hub screens only) */}
      {showHubChrome && (
        <BottomTabBar currentScreen={screen} onNavigate={handleNavigate} />
      )}
    </div>
  );
}
