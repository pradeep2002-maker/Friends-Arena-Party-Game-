import { Gamepad2, Home, Settings, User, Wifi, WifiOff } from 'lucide-react';
import type { ConnectionState, ScreenId } from '../game/types';

export function FriendsArenaLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  if (size === 'lg') {
    return (
      <svg viewBox="0 0 490 120" className="w-full max-w-[440px] h-auto select-none" role="img" aria-label="Friends Pirate Arena">
        <defs>
          <linearGradient id="faTitleGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#E9D5FF" />
            <stop offset="100%" stopColor="#67E8F9" />
          </linearGradient>
          <linearGradient id="faBadgeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="55%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
        </defs>
        <g transform="translate(0,18)">
          <rect x="0" y="0" width="84" height="84" rx="24" fill="url(#faBadgeGrad)" />
          <path d="M22 57L34 25l12 18 14-12-6 26z" fill="#FFFDF7" />
          <circle cx="34" cy="22" r="4" fill="#FDE047" />
          <circle cx="60" cy="27" r="4" fill="#67E8F9" />
          <path d="M25 65h34" stroke="#FFFDF7" strokeWidth="5" strokeLinecap="round" />
        </g>
        <text
          x="104"
          y="56"
          fill="url(#faTitleGrad)"
          style={{
            fontFamily: '"Bricolage Grotesque", sans-serif',
            fontWeight: 800,
            fontSize: '42px',
            letterSpacing: '-0.02em',
          }}
        >
          FRIENDS PIRATE
        </text>
        <text
          x="106"
          y="102"
          fill="#F97316"
          style={{
            fontFamily: '"Bricolage Grotesque", sans-serif',
            fontWeight: 800,
            fontSize: '44px',
            letterSpacing: '0.1em',
          }}
        >
          ARENA
        </text>
      </svg>
    );
  }

  const iconDim = size === 'sm' ? 'w-9 h-9 rounded-xl' : 'w-11 h-11 rounded-2xl';
  const textSize = size === 'sm' ? 'text-base sm:text-lg' : 'text-xl';

  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      <div className={`${iconDim} bg-gradient-to-br from-violet-500 via-pink-500 to-orange-500 flex items-center justify-center shadow-lg shrink-0`}>
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <path d="M8 25l5-14 6 8 7-6-3 12z" fill="#FFFDF7" />
          <circle cx="13" cy="9" r="2.2" fill="#FDE047" />
          <circle cx="26" cy="11" r="2.2" fill="#67E8F9" />
          <path d="M10 29h16" stroke="#FFFDF7" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      </div>
      <span className={`font-display font-extrabold tracking-tight text-white whitespace-nowrap ${textSize}`}>
        Friends Pirate <span className="text-orange-400">Arena</span>
      </span>
    </div>
  );
}

export function ConnectionStatus({
  state,
  rttMs,
}: {
  state: ConnectionState;
  rttMs: number | null;
}) {
  const label =
    state === 'connected'
      ? rttMs !== null
        ? `Live · ${rttMs}ms`
        : 'Live'
      : state === 'reconnecting'
        ? 'Connect Aagudhu'
        : state === 'connecting'
          ? 'Wait Pannu'
          : 'Offline';

  const tone =
    state === 'connected'
      ? 'text-emerald-300'
      : state === 'offline'
        ? 'text-rose-300'
        : 'text-amber-300';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${tone}`}>
      {state === 'offline' ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
      <span className="tabular-nums">{label}</span>
    </span>
  );
}

interface HubNavProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

const NAV_ITEMS: Array<{ id: ScreenId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'games', label: 'Modes', icon: Gamepad2 },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function BottomTabBar({ currentScreen, onNavigate }: HubNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0F0A1F] border-t border-violet-400/25 grid grid-cols-4 items-center px-2 shadow-[0_-8px_24px_rgba(0,0,0,0.45)]"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = currentScreen === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors cursor-pointer ${
              active ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[11px] font-semibold whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function DesktopHubHeader({
  currentScreen,
  onNavigate,
  connectionState,
  rttMs,
  onQuickCreate,
}: {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  connectionState: ConnectionState;
  rttMs: number | null;
  onQuickCreate: () => void;
}) {
  return (
    <header className="hidden md:flex items-center justify-between gap-8 max-w-6xl mx-auto w-full px-6 py-4 border-b border-violet-400/15">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl"
      >
        <FriendsArenaLogo size="sm" />
      </button>

      <nav aria-label="Main navigation" className="flex items-center gap-6">
        {NAV_ITEMS.map((item) => {
          const active = currentScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-sm font-semibold py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                active
                  ? 'text-white border-cyan-400'
                  : 'text-slate-300 border-transparent hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-4 shrink-0">
        <ConnectionStatus state={connectionState} rttMs={rttMs} />
        <button
          type="button"
          onClick={onQuickCreate}
          className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer arena-glow-violet"
        >
          Room Create Pannu
        </button>
      </div>
    </header>
  );
}
