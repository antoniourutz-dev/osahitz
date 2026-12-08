import type { GameType } from '../types/osasun';

interface Props {
  type: GameType;
  className?: string;
}

export function GameMotifIcon({ type, className = 'w-6 h-6' }: Props) {
  const common = {
    viewBox: '0 0 28 28',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };

  switch (type) {
    case 'hitz_korapiloak':
      return <svg {...common}><path d="M5 8c0-6 10-6 10 0v12c0 6-10 6-10 0V8Zm8 0c0-6 10-6 10 0v12c0 6-10 6-10 0V8Z"/><path d="M3 14h22"/></svg>;
    case 'hitz_ezkutua':
      return <svg {...common}>{[0,1,2,3].map(r=>[0,1,2,3,4].map(c=><rect key={r*5+c} x={2+c*5} y={4+r*5} width="4" height="4" fill={r===2 && c%2===0?'currentColor':'none'}/>))}</svg>;
    case 'hitz_loturak':
      return <svg {...common}><rect x="3" y="6" width="11" height="16" rx="2"/><rect x="14" y="6" width="11" height="16" rx="2"/><path d="M3 14h22"/><circle cx="8.5" cy="10" r="1"/><circle cx="19.5" cy="18" r="1"/></svg>;
    case 'kontsulta':
      return <svg {...common}><path d="M4 4h20v14H13l-6 6v-6H4z"/><path d="M8 9h12M8 13h8"/></svg>;
    case 'gurutzegrama':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="22" height="22" />
          <line x1="10.3" y1="3" x2="10.3" y2="25" />
          <line x1="17.7" y1="3" x2="17.7" y2="25" />
          <line x1="3" y1="10.3" x2="25" y2="10.3" />
          <line x1="3" y1="17.7" x2="25" y2="17.7" />
          <rect x="3" y="3" width="7.3" height="7.3" fill="currentColor" opacity="0.2" />
          <rect x="17.7" y="17.7" width="7.3" height="7.3" fill="currentColor" opacity="0.2" />
        </svg>
      );
    case 'hitz_multzoak':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="9.5" height="9.5" />
          <rect x="15.5" y="3" width="9.5" height="9.5" />
          <rect x="3" y="15.5" width="9.5" height="9.5" />
          <rect x="15.5" y="15.5" width="9.5" height="9.5" />
        </svg>
      );
    case 'hexahitz':
      return (
        <svg {...common}>
          <polygon points="14,3 23,8 23,20 14,25 5,20 5,8" />
          <polygon points="14,9 18.5,11.5 18.5,16.5 14,19 9.5,16.5 9.5,11.5" />
        </svg>
      );
    case 'osasunmetro':
      return (
        <svg {...common}>
          <line x1="4" y1="9" x2="24" y2="9" />
          <line x1="4" y1="19" x2="24" y2="19" strokeDasharray="3 2.5" />
          <line x1="14" y1="9" x2="14" y2="19" />
          <circle cx="7" cy="9" r="2" fill="white" />
          <circle cx="14" cy="14" r="2.5" fill="white" />
          <rect x="19" y="17" width="4" height="4" fill="white" />
        </svg>
      );
    case 'hitzkodea':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="6" height="6" />
          <rect x="11" y="5" width="6" height="6" strokeWidth="2.2" />
          <rect x="19" y="5" width="6" height="6" />
          <line x1="14" y1="11" x2="14" y2="17" />
          <rect x="6" y="17" width="16" height="6" />
        </svg>
      );
    case 'hitzsudokua':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="22" height="22" strokeWidth="1.9" />
          <line x1="14" y1="3" x2="14" y2="25" strokeWidth="1.9" />
          <line x1="3" y1="14" x2="25" y2="14" strokeWidth="1.9" />
          <line x1="8.5" y1="3" x2="8.5" y2="25" strokeWidth="0.9" />
          <line x1="19.5" y1="3" x2="19.5" y2="25" strokeWidth="0.9" />
          <line x1="3" y1="8.5" x2="25" y2="8.5" strokeWidth="0.9" />
          <line x1="3" y1="19.5" x2="25" y2="19.5" strokeWidth="0.9" />
        </svg>
      );
    case 'hitzeraikuntza':
      return (
        <svg {...common}>
          <rect x="3" y="6" width="9" height="6" />
          <rect x="16" y="6" width="9" height="6" />
          <rect x="6" y="16" width="16" height="6" />
          <line x1="7.5" y1="12" x2="11" y2="16" />
          <line x1="20.5" y1="12" x2="17" y2="16" />
        </svg>
      );
    case 'aditz_zirkuitua':
      return (
        <svg {...common}>
          <circle cx="6" cy="7" r="2.2" />
          <circle cx="6" cy="21" r="2.2" />
          <circle cx="22" cy="7" r="2.2" />
          <circle cx="22" cy="21" r="2.2" />
          <path d="M8.5 7 C14 7 14 21 19.5 21" />
          <path d="M8.5 21 C14 21 14 7 19.5 7" strokeDasharray="3 2" />
        </svg>
      );
    case 'hitzizarrak':
      return (
        <svg {...common}>
          <circle cx="6" cy="8" r="2" fill="currentColor" />
          <circle cx="15" cy="5" r="2" fill="currentColor" />
          <circle cx="22" cy="13" r="2" fill="currentColor" />
          <circle cx="10" cy="22" r="2" fill="currentColor" />
          <line x1="6" y1="8" x2="15" y2="5" />
          <line x1="15" y1="5" x2="22" y2="13" />
          <line x1="6" y1="8" x2="10" y2="22" />
        </svg>
      );
    case 'hitzlabirintoa':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="22" height="22" />
          <polyline points="3,10 14,10 14,18 25,18" />
          <line x1="19" y1="3" x2="19" y2="12" />
          <line x1="9" y1="15" x2="9" y2="25" />
        </svg>
      );
    case 'osasun_roskoa':
      return (
        <svg {...common}>
          <circle cx="14" cy="14" r="9.5" strokeDasharray="4 3" />
          <circle cx="14" cy="4.5" r="1.6" fill="currentColor" />
          <circle cx="23.5" cy="14" r="1.6" fill="currentColor" />
          <circle cx="14" cy="23.5" r="1.6" fill="currentColor" />
          <circle cx="4.5" cy="14" r="1.6" fill="currentColor" />
        </svg>
      );
    case 'osasun_espedientea':
      return (
        <svg {...common}>
          <path d="M6 3h11l5 5v17H6z" />
          <polyline points="17,3 17,8 22,8" />
          <line x1="9.5" y1="13" x2="18.5" y2="13" />
          <line x1="9.5" y1="17" x2="18.5" y2="17" />
          <line x1="9.5" y1="21" x2="14.5" y2="21" />
        </svg>
      );
  }
}
