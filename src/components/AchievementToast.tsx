import { Award, X } from 'lucide-react';
import type { PlayerAchievement } from '../storage/playerProgress';
import type { UILang } from '../types/osasun';

interface Props {
  achievements: PlayerAchievement[];
  lang: UILang;
  onDismiss: () => void;
}

/**
 * Tactile live toast celebrating newly unlocked player achievements.
 */
export function AchievementToast({ achievements, lang, onDismiss }: Props) {
  if (!achievements.length) return null;
  const lead = achievements[0];
  const extraCount = achievements.length - 1;

  return (
    <aside
      role="status"
      aria-live="polite"
      data-testid="achievement-toast"
      className="no-print fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] animate-pop-in"
    >
      <div className="tile-card bg-white p-4 flex items-start gap-3.5 border-[#1B2A32]">
        <div
          className="w-11 h-11 rounded-xl border-2 border-[#1B2A32] flex items-center justify-center shrink-0 text-white"
          style={{ backgroundColor: lead.accentHex }}
        >
          <Award className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-[#0D7A82]">
            {lang === 'eu' ? 'Lorpen berria desblokeatuta!' : '¡Nuevo logro desbloqueado!'}
          </p>
          <p className="font-display text-base font-extrabold text-[#1B2A32] leading-tight">
            {lang === 'eu' ? lead.title_eu : lead.title_es}
            {extraCount > 0 && (
              <span className="ml-1.5 text-xs font-mono text-[#7C3AED]">
                +{extraCount}
              </span>
            )}
          </p>
          <p className="text-xs text-[#51646F] leading-snug">
            {lang === 'eu' ? lead.desc_eu : lead.desc_es}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={lang === 'eu' ? 'Itxi jakinarazpena' : 'Cerrar aviso de logro'}
          className="p-1 rounded-lg text-[#51646F] hover:text-[#1B2A32] hover:bg-[#FBF7F0] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
