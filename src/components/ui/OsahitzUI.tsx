import type { ReactNode } from 'react';
import { BookOpenCheck, Brain, Compass, MessageSquareHeart } from 'lucide-react';
import type { UILang } from '../../types/osasun';
import type { LearningSkill } from '../../i18n/translations';
import { LEARNING_SKILLS } from '../../i18n/translations';

const SKILL_ICONS: Record<LearningSkill, typeof Brain> = {
  recognition: Compass,
  comprehension: BookOpenCheck,
  recall: Brain,
  application: MessageSquareHeart,
};

const SKILL_STYLES: Record<LearningSkill, string> = {
  recognition: 'bg-[#FEF3C7] text-[#92400E] border-[#E5C77B]',
  comprehension: 'bg-[#E6F5F6] text-[#095C63] border-[#BCDDE0]',
  recall: 'bg-[#EDE9FE] text-[#5B21B6] border-[#C4B5FD]',
  application: 'bg-[#E6F6F0] text-[#065F46] border-[#A7D7C5]',
};

/**
 * Accessible pedagogical skill badge combining icon + text label (never color alone).
 */
export function SkillBadge({ skill, lang }: { skill: LearningSkill; lang: UILang }) {
  const Icon = SKILL_ICONS[skill];
  const meta = LEARNING_SKILLS[skill];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold leading-tight ${SKILL_STYLES[skill]}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{lang === 'eu' ? meta.label_eu : meta.label_es}</span>
    </span>
  );
}

/**
 * Consistent status feedback banner across loading, info, warning, error, and success states.
 */
export function StatusBanner({
  tone,
  children,
  action,
}: {
  tone: 'loading' | 'info' | 'warning' | 'error' | 'success';
  children: ReactNode;
  action?: ReactNode;
}) {
  const styles: Record<typeof tone, string> = {
    loading: 'border-[#BCDDE0] bg-[#E6F5F6]/75 text-[#1B2A32]',
    info: 'border-[#BCDDE0] bg-[#E6F5F6]/70 text-[#095C63]',
    warning: 'border-[#E8C56E] bg-[#FEF3C7] text-[#78350F]',
    error: 'border-[#F3B0AA] bg-[#FEF2F2] text-[#991B1B]',
    success: 'border-[#A7D7C5] bg-[#E6F6F0] text-[#065F46]',
  };
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={`rounded-xl border px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-3 ${styles[tone]}`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {tone === 'loading' && (
          <span
            aria-hidden="true"
            className="w-5 h-5 shrink-0 rounded-full border-2 border-[#BCDDE0] border-t-[#0D7A82] motion-safe:animate-spin"
          />
        )}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
