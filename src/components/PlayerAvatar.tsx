import { AVATAR_ROSTER } from '../game/roomState';

interface PlayerAvatarProps {
  avatarId: string;
  size?: number;
  className?: string;
}

export function PlayerAvatar({ avatarId, size = 44, className = '' }: PlayerAvatarProps) {
  const def = AVATAR_ROSTER.find((a) => a.id === avatarId) ?? AVATAR_ROSTER[0];

  return (
    <div
      style={{ width: size, height: size, backgroundColor: def.bg }}
      className={`relative shrink-0 rounded-2xl overflow-hidden flex items-center justify-center ring-1 ring-white/15 select-none ${className}`}
      aria-label={`${def.name} avatar`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        {/* Soft inner backdrop highlight */}
        <circle cx="32" cy="24" r="22" fill={def.accent} fillOpacity="0.18" />

        {def.id === 'tiger' && (
          <g>
            <circle cx="17" cy="20" r="8" fill={def.accent} />
            <circle cx="47" cy="20" r="8" fill={def.accent} />
            <circle cx="32" cy="34" r="19" fill={def.accent} />
            <path d="M27 17l5 7 5-7M15 31h7M42 31h7" stroke="#1E1B4B" strokeWidth="3" strokeLinecap="round" fill="none" />
            <ellipse cx="32" cy="40" rx="9" ry="7" fill={def.secondary} />
            <circle cx="24" cy="32" r="3" fill="#0F172A" />
            <circle cx="40" cy="32" r="3" fill="#0F172A" />
            <path d="M29 37h6l-3 4z" fill="#1E1B4B" />
          </g>
        )}
        {def.id === 'elephant' && (
          <g>
            <ellipse cx="14" cy="34" rx="10" ry="14" fill={def.accent} />
            <ellipse cx="50" cy="34" rx="10" ry="14" fill={def.accent} />
            <circle cx="32" cy="32" r="17" fill={def.secondary} fillOpacity="0.92" />
            <path d="M32 34c0 11 4 16 10 14" stroke={def.accent} strokeWidth="8" strokeLinecap="round" fill="none" />
            <circle cx="25" cy="29" r="2.8" fill="#0F172A" />
            <circle cx="39" cy="29" r="2.8" fill="#0F172A" />
            <path d="M22 39l-5 4M42 39l5 4" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
        {def.id === 'peacock' && (
          <g>
            <circle cx="32" cy="18" r="7" fill={def.secondary} />
            <circle cx="19" cy="23" r="7" fill={def.accent} />
            <circle cx="45" cy="23" r="7" fill={def.accent} />
            <circle cx="32" cy="37" r="15" fill="#0EA5E9" />
            <circle cx="27" cy="34" r="2.6" fill="#0F172A" />
            <circle cx="37" cy="34" r="2.6" fill="#0F172A" />
            <path d="M29 39h6l-3 6z" fill="#FACC15" />
          </g>
        )}
        {def.id === 'cat' && (
          <g>
            <path d="M16 29l4-16 12 9 12-9 4 16" fill={def.accent} />
            <circle cx="32" cy="37" r="17" fill={def.accent} />
            <circle cx="25" cy="34" r="3" fill="#0F172A" />
            <circle cx="39" cy="34" r="3" fill="#0F172A" />
            <path d="M29 39l3 3 3-3z" fill={def.secondary} />
            <path d="M15 39h9M40 39h9" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {def.id === 'lion' && (
          <g>
            <circle cx="32" cy="34" r="23" fill="#EA580C" />
            <circle cx="32" cy="34" r="15" fill={def.accent} />
            <circle cx="26" cy="31" r="2.7" fill="#0F172A" />
            <circle cx="38" cy="31" r="2.7" fill="#0F172A" />
            <ellipse cx="32" cy="39" rx="7" ry="5" fill={def.secondary} />
            <path d="M29 37h6l-3 3.5z" fill="#451A03" />
          </g>
        )}
        {def.id === 'robot' && (
          <g>
            <line x1="32" y1="10" x2="32" y2="20" stroke={def.accent} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="32" cy="10" r="4" fill={def.secondary} />
            <rect x="14" y="20" width="36" height="30" rx="9" fill="#334155" stroke={def.accent} strokeWidth="2.5" />
            <rect x="20" y="28" width="24" height="10" rx="5" fill="#0F172A" />
            <circle cx="27" cy="33" r="3" fill={def.accent} />
            <circle cx="37" cy="33" r="3" fill={def.accent} />
            <path d="M24 43h16" stroke={def.secondary} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
        {def.id === 'chef' && (
          <g>
            <circle cx="23" cy="21" r="9" fill="#FFFFFF" />
            <circle cx="32" cy="16" r="10" fill="#FFFFFF" />
            <circle cx="41" cy="21" r="9" fill="#FFFFFF" />
            <rect x="19" y="23" width="26" height="10" rx="3" fill="#F1F5F9" />
            <circle cx="32" cy="40" r="13" fill="#FDBA74" />
            <circle cx="27" cy="38" r="2.5" fill="#0F172A" />
            <circle cx="37" cy="38" r="2.5" fill="#0F172A" />
            <path d="M25 45c3 2.5 11 2.5 14 0" stroke="#7C2D12" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </g>
        )}
        {def.id === 'rocket' && (
          <g>
            <path d="M32 10c9 8 11 19 11 28H21c0-9 2-20 11-28z" fill={def.secondary} />
            <path d="M21 31l-7 10 7 2zM43 31l7 10-7 2z" fill={def.accent} />
            <circle cx="32" cy="28" r="6" fill="#0F172A" stroke={def.accent} strokeWidth="2.5" />
            <path d="M27 38l5 14 5-14z" fill="#FACC15" />
          </g>
        )}
        {def.id === 'dj' && (
          <g>
            <path d="M16 33c0-11 7-19 16-19s16 8 16 19" stroke={def.secondary} strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <circle cx="32" cy="36" r="14" fill={def.accent} />
            <rect x="11" y="29" width="7" height="15" rx="3.5" fill={def.secondary} />
            <rect x="46" y="29" width="7" height="15" rx="3.5" fill={def.secondary} />
            <rect x="20" y="31" width="24" height="7" rx="3" fill="#0F172A" />
            <path d="M26 43c3 2 9 2 12 0" stroke="#FFF" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        )}
        {def.id === 'fox' && (
          <g>
            <path d="M15 30l4-16 13 11 13-11 4 16" fill={def.accent} />
            <path d="M16 32l16 20 16-20-16-8z" fill={def.accent} />
            <path d="M22 39l10 13 10-13c-6 3-14 3-20 0z" fill={def.secondary} />
            <circle cx="25" cy="32" r="2.6" fill="#0F172A" />
            <circle cx="39" cy="32" r="2.6" fill="#0F172A" />
            <circle cx="32" cy="49" r="3" fill="#0F172A" />
          </g>
        )}
        {def.id === 'ninja' && (
          <g>
            <circle cx="32" cy="34" r="18" fill="#1E293B" />
            <rect x="14" y="25" width="36" height="9" rx="4" fill={def.secondary} />
            <rect x="19" y="30" width="26" height="10" rx="5" fill="#FDBA74" />
            <circle cx="26" cy="35" r="2.6" fill="#0F172A" />
            <circle cx="38" cy="35" r="2.6" fill="#0F172A" />
          </g>
        )}
        {def.id === 'crown' && (
          <g>
            <path d="M14 44l4-24 14 11 14-11 4 24z" fill={def.accent} />
            <rect x="14" y="42" width="36" height="8" rx="3" fill={def.secondary} />
            <circle cx="18" cy="18" r="3.5" fill="#EC4899" />
            <circle cx="32" cy="16" r="4" fill="#06B6D4" />
            <circle cx="46" cy="18" r="3.5" fill="#EC4899" />
          </g>
        )}
      </svg>
    </div>
  );
}
