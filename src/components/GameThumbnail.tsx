import type { GameType } from '../types/osasun';

export type ThumbnailKind = GameType | 'visual' | 'atlas' | 'surprise' | 'marathon';

interface Props {
  kind: ThumbnailKind;
  className?: string;
}

const THUMB_BG_CLASS: Partial<Record<ThumbnailKind, string>> = {
  hitz_ezkutua: 'bg-[#E6F6F0] dark-thumb-emerald',
  gurutzegrama: 'bg-[#E6F5F6] dark-thumb-teal',
  hitz_korapiloak: 'bg-[#F3EFFE] dark-thumb-violet',
  osasun_roskoa: 'bg-[#FDF2F8] dark-thumb-rose',
  hitzkodea: 'bg-[#F3EFFE] dark-thumb-violet',
  hitz_multzoak: 'bg-[#FFF1EE] dark-thumb-coral',
  hitz_loturak: 'bg-[#E6F5F6] dark-thumb-teal',
  hitzeraikuntza: 'bg-[#FFF6E5] dark-thumb-amber',
  kontsulta: 'bg-[#EAF2FF] dark-thumb-cobalt',
  osasun_espedientea: 'bg-[#FFF6E5] dark-thumb-amber',
  visual: 'bg-[#E6F5F6] dark-thumb-teal',
  atlas: 'bg-[#E6F5F6] dark-thumb-teal',
  marathon: 'bg-[#FFF6E5] dark-thumb-amber',
  surprise: 'bg-[#E6F5F6] dark-thumb-teal',
};

/**
 * Bespoke, lightweight inline SVG miniature illustrations representing each Osahitz
 * game mechanic, visual atlas, or quick mode without external image requests.
 */
export function GameThumbnail({ kind, className = 'w-full h-24' }: Props) {
  const bg = THUMB_BG_CLASS[kind] || 'bg-[#E6F5F6] dark-thumb-teal';
  return (
    <div className={`w-full h-full flex items-center justify-center ${bg}`}>
      <GameThumbnailSvg kind={kind} className={className} />
    </div>
  );
}

function GameThumbnailSvg({ kind, className }: Props) {
  switch (kind) {
    case 'hitz_ezkutua':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-emerald" />
          {[
            ['#64748B', '#C58B24', '#64748B', '#15805E', '#64748B'],
            ['#15805E', '#64748B', '#C58B24', '#15805E', '#64748B'],
            ['#15805E', '#15805E', '#15805E', '#15805E', '#15805E'],
          ].map((row, r) =>
            row.map((fill, c) => (
              <g key={`${r}-${c}`}>
                <rect x={38 + c * 22} y={14 + r * 24} width="18" height="18" rx="4" fill={fill} />
                {r === 2 && (
                  <text
                    x={47 + c * 22}
                    y={27 + r * 24}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="10"
                    fontWeight="800"
                    fontFamily="var(--font-display, sans-serif)"
                  >
                    {'ODOLA'[c]}
                  </text>
                )}
              </g>
            ))
          )}
        </svg>
      );

    case 'gurutzegrama':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-teal" />
          {/* Horizontal word */}
          {['B', 'I', 'H', 'O', 'T', 'Z'].map((ch, i) => (
            <g key={`h-${i}`}>
              <rect
                x={26 + i * 21}
                y={36}
                width="19"
                height="19"
                rx="4"
                fill={i === 2 ? '#0D7A82' : '#FFFFFF'}
                stroke="#0D7A82"
                strokeWidth="1.5"
              />
              <text
                x={35.5 + i * 21}
                y={49.5}
                textAnchor="middle"
                fill={i === 2 ? '#FFFFFF' : '#1B2A32'}
                fontSize="10"
                fontWeight="800"
              >
                {ch}
              </text>
            </g>
          ))}
          {/* Vertical crossing word */}
          {[
            { ch: 'A', y: 15 },
            { ch: 'E', y: 57 },
            { ch: 'R', y: 76, hidden: true },
          ]
            .filter((x) => !x.hidden)
            .map((cell) => (
              <g key={`v-${cell.y}`}>
                <rect x={68} y={cell.y} width="19" height="19" rx="4" fill="#FFFFFF" stroke="#0D7A82" strokeWidth="1.5" />
                <text x={77.5} y={cell.y + 13.5} textAnchor="middle" fill="#1B2A32" fontSize="10" fontWeight="800">
                  {cell.ch}
                </text>
              </g>
            ))}
          <text x="30" y="43" fill="#0D7A82" fontSize="6" fontWeight="800">1</text>
          <text x="71" y="22" fill="#0D7A82" fontSize="6" fontWeight="800">2</text>
        </svg>
      );

    case 'hitz_korapiloak':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-violet" />
          <path d="M52 48H128M90 18V78" stroke="#7C3AED" strokeWidth="2.5" strokeDasharray="4 3" opacity="0.55" />
          {[
            { x: 42, y: 38, ch: 'S', fixed: true },
            { x: 64, y: 38, ch: 'U' },
            { x: 86, y: 38, ch: 'K', knot: true },
            { x: 108, y: 38, ch: 'A' },
            { x: 130, y: 38, ch: 'R' },
            { x: 86, y: 16, ch: 'E', fixed: true },
            { x: 86, y: 60, ch: 'I' },
          ].map((c, idx) => (
            <g key={idx}>
              <rect
                x={c.x - 9}
                y={c.y}
                width="19"
                height="19"
                rx="5"
                fill={c.knot ? '#6D28D9' : c.fixed ? '#EDE9FE' : '#FFFFFF'}
                stroke="#6D28D9"
                strokeWidth={c.knot ? '2' : '1.4'}
              />
              <text
                x={c.x + 0.5}
                y={c.y + 13}
                textAnchor="middle"
                fill={c.knot ? '#FFFFFF' : '#4C1D95'}
                fontSize="10"
                fontWeight="800"
              >
                {c.ch}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'osasun_roskoa':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-rose" />
          {Array.from({ length: 12 }, (_, i) => {
            const angle = ((i * 30 - 90) * Math.PI) / 180;
            const cx = 90 + Math.cos(angle) * 32;
            const cy = 48 + Math.sin(angle) * 32;
            const fill = i < 3 ? '#15805E' : i === 3 ? '#F2A922' : i === 5 ? '#E85D4A' : '#FFFFFF';
            const textFill = fill === '#FFFFFF' ? '#831843' : fill === '#F2A922' ? '#1B2A32' : '#FFFFFF';
            return (
              <g key={i}>
                <circle cx={cx} cy={cy} r="7.5" fill={fill} stroke="#DB2777" strokeWidth="1.2" />
                <text x={cx} y={cy + 3} textAnchor="middle" fill={textFill} fontSize="7.5" fontWeight="800">
                  {'ABDEFGHIKLMN'[i]}
                </text>
              </g>
            );
          })}
          <circle cx="90" cy="48" r="13" fill="#DB2777" />
          <text x="90" y="52" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">A–Z</text>
        </svg>
      );

    case 'hitzkodea':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-violet" />
          {[
            { n: '1', ch: 'G' },
            { n: '2', ch: 'I' },
            { n: '3', ch: 'L' },
            { n: '4', ch: 'T' },
            { n: '5', ch: 'Z' },
          ].map((item, i) => (
            <g key={item.n}>
              <rect x={28 + i * 26} y={24} width="22" height="24" rx="5" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="1.5" />
              <text x={39 + i * 26} y={40} textAnchor="middle" fill="#4C1D95" fontSize="11" fontWeight="800">
                {item.ch}
              </text>
              <rect x={28 + i * 26} y={54} width="22" height="16" rx="4" fill="#7C3AED" />
              <text x={39 + i * 26} y={65} textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">
                {item.n}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'hitz_multzoak':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-coral" />
          {/* Solved top bar */}
          <rect x="24" y="14" width="132" height="18" rx="5" fill="#0D7A82" />
          <rect x="44" y="21" width="92" height="4" rx="2" fill="#E6F5F6" />
          {/* 3 rows of 4 cards */}
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const selected = r === 0 && (c === 1 || c === 2);
              return (
                <rect
                  key={`${r}-${c}`}
                  x={24 + c * 34}
                  y={37 + r * 17}
                  width="30"
                  height="13"
                  rx="3.5"
                  fill={selected ? '#E85D4A' : '#FFFFFF'}
                  stroke={selected ? '#B91C1C' : '#F3B0AA'}
                  strokeWidth="1.2"
                />
              );
            })
          )}
        </svg>
      );

    case 'hitz_loturak':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-teal" />
          {/* Domino tile 1 */}
          <rect x="18" y="20" width="68" height="24" rx="6" fill="#FFFFFF" stroke="#0D7A82" strokeWidth="1.6" />
          <rect x="18" y="20" width="30" height="24" rx="6" fill="#0D7A82" />
          <rect x="24" y="30" width="18" height="4" rx="2" fill="#FFFFFF" />
          <rect x="54" y="30" width="24" height="4" rx="2" fill="#94A3B8" />
          {/* Connector */}
          <path d="M86 32H96V64H102" stroke="#0D7A82" strokeWidth="2" strokeLinecap="round" />
          {/* Domino tile 2 */}
          <rect x="94" y="52" width="68" height="24" rx="6" fill="#FFFFFF" stroke="#15805E" strokeWidth="1.6" />
          <rect x="94" y="52" width="30" height="24" rx="6" fill="#15805E" />
          <rect x="100" y="62" width="18" height="4" rx="2" fill="#FFFFFF" />
          <rect x="130" y="62" width="24" height="4" rx="2" fill="#94A3B8" />
        </svg>
      );

    case 'hitzeraikuntza':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-amber" />
          {/* Assembled word bar */}
          <rect x="30" y="20" width="54" height="22" rx="6" fill="#EA580C" />
          <text x="57" y="34" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800">ODOL</text>
          <text x="90" y="35" textAnchor="middle" fill="#EA580C" fontSize="13" fontWeight="800">+</text>
          <rect x="96" y="20" width="54" height="22" rx="6" fill="#F2A922" />
          <text x="123" y="34" textAnchor="middle" fill="#1B2A32" fontSize="9.5" fontWeight="800">HODI</text>
          {/* Loose syllable tiles */}
          <rect x="26" y="56" width="38" height="18" rx="5" fill="#FFFFFF" stroke="#EA580C" strokeWidth="1.4" />
          <rect x="71" y="56" width="38" height="18" rx="5" fill="#FFFFFF" stroke="#EA580C" strokeWidth="1.4" />
          <rect x="116" y="56" width="38" height="18" rx="5" fill="#FFFFFF" stroke="#EA580C" strokeWidth="1.4" />
          <rect x="34" y="63" width="22" height="4" rx="2" fill="#FDBA74" />
          <rect x="79" y="63" width="22" height="4" rx="2" fill="#FDBA74" />
          <rect x="124" y="63" width="22" height="4" rx="2" fill="#FDBA74" />
        </svg>
      );

    case 'kontsulta':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-cobalt" />
          {/* Patient bubble (left) */}
          <circle cx="30" cy="30" r="10" fill="#F2A922" />
          <text x="30" y="33.5" textAnchor="middle" fill="#1B2A32" fontSize="9" fontWeight="800">P</text>
          <rect x="46" y="18" width="90" height="24" rx="8" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.4" />
          <rect x="54" y="26" width="54" height="4" rx="2" fill="#1B2A32" opacity="0.7" />
          <rect x="54" y="33" width="38" height="3.5" rx="1.8" fill="#94A3B8" />
          {/* Professional bubble (right) */}
          <circle cx="150" cy="64" r="10" fill="#2563EB" />
          <text x="150" y="67.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="800">+</text>
          <rect x="44" y="52" width="90" height="24" rx="8" fill="#2563EB" />
          <rect x="54" y="60" width="60" height="4" rx="2" fill="#FFFFFF" />
          <rect x="54" y="67" width="42" height="3.5" rx="1.8" fill="#BFDBFE" />
        </svg>
      );

    case 'osasun_espedientea':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-amber" />
          {/* Case folder */}
          <rect x="34" y="16" width="84" height="64" rx="8" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.6" />
          <rect x="46" y="28" width="42" height="5" rx="2.5" fill="#B45309" />
          <rect x="46" y="39" width="58" height="4" rx="2" fill="#CBD5E1" />
          <rect x="46" y="48" width="48" height="4" rx="2" fill="#CBD5E1" />
          <rect x="46" y="58" width="32" height="10" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />
          {/* Magnifying glass */}
          <circle cx="122" cy="52" r="16" fill="#FFFBEB" stroke="#B45309" strokeWidth="3" />
          <path d="M134 64L146 76" stroke="#B45309" strokeWidth="4" strokeLinecap="round" />
          <path d="M117 52H127M122 47V57" stroke="#15805E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'visual':
    case 'atlas':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-teal" />
          <rect x="22" y="16" width="56" height="64" rx="10" fill="#FFFFFF" stroke="#0D7A82" strokeWidth="1.6" />
          {/* Stylized anatomical heart silhouette */}
          <path
            d="M50 64C50 64 33 53 33 41C33 35 37.5 31 43 31C46.5 31 49 33 50 35.5C51 33 53.5 31 57 31C62.5 31 67 35 67 41C67 53 50 64 50 64Z"
            fill="#E85D4A"
          />
          <circle cx="62" cy="36" r="5" fill="#0D7A82" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="62" y="38.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="800">1</text>
          {/* Labels on right */}
          {[
            { y: 22, w: 66, accent: true },
            { y: 42, w: 54, accent: false },
            { y: 62, w: 60, accent: false },
          ].map((row, idx) => (
            <g key={idx}>
              <circle cx="96" cy={row.y + 6} r="6" fill={row.accent ? '#0D7A82' : '#FFFFFF'} stroke="#0D7A82" strokeWidth="1.3" />
              <text x="96" y={row.y + 8.5} textAnchor="middle" fill={row.accent ? '#FFFFFF' : '#0D7A82'} fontSize="7" fontWeight="800">
                {idx + 1}
              </text>
              <rect x="108" y={row.y + 2} width={row.w - 16} height="8" rx="4" fill={row.accent ? '#0D7A82' : '#BCDDE0'} />
            </g>
          ))}
        </svg>
      );

    case 'marathon':
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-amber" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={24 + i * 48} y={24} width="38" height="48" rx="8" fill={i === 1 ? '#F2A922' : '#FFFFFF'} stroke="#D97706" strokeWidth="1.6" />
              <text x={43 + i * 48} y={53} textAnchor="middle" fill={i === 1 ? '#1B2A32' : '#B45309'} fontSize="14" fontWeight="800">
                {i + 1}
              </text>
            </g>
          ))}
          <path d="M62 48H72M110 48H120" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'surprise':
    default:
      return (
        <svg viewBox="0 0 180 96" fill="none" aria-hidden="true" className={className}>
          <rect width="180" height="96" rx="14" className="thumb-bg-teal" />
          <rect x="64" y="22" width="52" height="52" rx="12" fill="#FFFFFF" stroke="#0D7A82" strokeWidth="2" />
          <circle cx="78" cy="36" r="4" fill="#0D7A82" />
          <circle cx="102" cy="36" r="4" fill="#E85D4A" />
          <circle cx="90" cy="48" r="4.5" fill="#F2A922" />
          <circle cx="78" cy="60" r="4" fill="#15805E" />
          <circle cx="102" cy="60" r="4" fill="#7C3AED" />
        </svg>
      );
  }
}
