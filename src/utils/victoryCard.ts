import type { UILang } from '../types/osasun';
import { formatElapsedTime } from '../storage/playerProgress';

export interface VictoryCardSpec {
  gameName: string;
  accentHex: string;
  scorePct: number;
  elapsedSec: number;
  hintsUsed: number;
  pointsAwarded: number;
  streakDays: number;
  maxCombo: number;
  lang: UILang;
  isNewBestTime?: boolean;
  beatRival?: boolean;
}

/**
 * Pure helper computing structured copy lines for the shareable visual Victory Card.
 */
export function buildVictoryCardLines(spec: VictoryCardSpec): {
  eyebrow: string;
  headline: string;
  stats: { label: string; value: string }[];
  footer: string;
} {
  const eyebrow =
    spec.lang === 'eu' ? 'OSASUN JOKOAK · PARTIDA OSATUA' : 'OSASUN JOKOAK · PARTIDA COMPLETADA';
  const headline = spec.gameName;
  const stats = [
    {
      label: spec.lang === 'eu' ? 'DENBORA' : 'TIEMPO',
      value: formatElapsedTime(spec.elapsedSec),
    },
    {
      label: spec.lang === 'eu' ? 'PUNTUAK' : 'PUNTOS',
      value: `+${spec.pointsAwarded}`,
    },
    {
      label: spec.lang === 'eu' ? 'BOLADA' : 'RACHA',
      value: `${spec.streakDays} d`,
    },
    {
      label: spec.lang === 'eu' ? 'PISTAK' : 'PISTAS',
      value: String(spec.hintsUsed),
    },
  ];
  const badges: string[] = [];
  if (spec.maxCombo >= 2) badges.push(`Combo ×${spec.maxCombo}`);
  if (spec.isNewBestTime)
    badges.push(spec.lang === 'eu' ? 'Marka berria' : 'Nuevo récord');
  if (spec.beatRival)
    badges.push(spec.lang === 'eu' ? 'Erronka gainditua' : 'Reto superado');

  const footer =
    badges.length > 0
      ? badges.join('  ·  ')
      : spec.lang === 'eu'
        ? 'Euskara eta osasun-hiztegia jolastuz'
        : 'Pasatiempos lingüísticos sanitarios';

  return { eyebrow, headline, stats, footer };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Generates and downloads a crisp 960x540 tactile arcade PNG victory card using Canvas 2D.
 */
export function downloadVictoryCardPng(spec: VictoryCardSpec): boolean {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const lines = buildVictoryCardLines(spec);

  // Warm ivory arcade background
  ctx.fillStyle = '#FBF7F0';
  ctx.fillRect(0, 0, 960, 540);

  // Subtle dot grid
  ctx.fillStyle = 'rgba(27,42,50,0.06)';
  for (let x = 24; x < 960; x += 28) {
    for (let y = 24; y < 540; y += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hard tactile drop shadow
  drawRoundedRect(ctx, 48, 48, 868, 448, 28);
  ctx.fillStyle = '#1B2A32';
  ctx.fill();

  // Main white card
  drawRoundedRect(ctx, 40, 40, 868, 448, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1B2A32';
  ctx.stroke();

  // Top color ribbon
  ctx.save();
  drawRoundedRect(ctx, 40, 40, 868, 448, 28);
  ctx.clip();
  ctx.fillStyle = spec.accentHex || '#15805E';
  ctx.fillRect(40, 40, 868, 18);
  ctx.restore();

  // Eyebrow
  ctx.fillStyle = '#0D7A82';
  ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(lines.eyebrow, 84, 108);

  // Score badge on top right
  drawRoundedRect(ctx, 738, 80, 128, 56, 16);
  ctx.fillStyle = '#15805E';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1B2A32';
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${spec.scorePct}%`, 802, 118);
  ctx.textAlign = 'left';

  // Main Headline
  ctx.fillStyle = '#1B2A32';
  ctx.font = '800 50px system-ui, -apple-system, sans-serif';
  ctx.fillText(lines.headline.slice(0, 26), 84, 182);

  // 4 Stat Tiles
  const tileW = 184;
  const tileGap = 18;
  lines.stats.forEach((st, idx) => {
    const x = 84 + idx * (tileW + tileGap);
    const y = 230;
    drawRoundedRect(ctx, x, y, tileW, 126, 18);
    ctx.fillStyle = idx === 1 ? '#FEF3C7' : '#FBF7F0';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1B2A32';
    ctx.stroke();

    ctx.fillStyle = '#51646F';
    ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(st.label, x + 20, y + 36);

    ctx.fillStyle = idx === 1 ? '#B45309' : '#1B2A32';
    ctx.font = '800 36px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(st.value, x + 20, y + 92);
  });

  // Footer strip
  ctx.strokeStyle = '#E2D9C8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, 404);
  ctx.lineTo(866, 404);
  ctx.stroke();

  ctx.fillStyle = '#51646F';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(lines.footer, 84, 446);

  ctx.fillStyle = '#0D7A82';
  ctx.textAlign = 'right';
  ctx.font = '800 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Osasun Jokoak Studio', 866, 446);

  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `osasun-jokoak-${spec.gameName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}
