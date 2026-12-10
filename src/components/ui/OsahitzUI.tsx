import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { BookOpenCheck, Brain, Compass, MessageSquareHeart, Monitor, Moon, Sun } from 'lucide-react';
import type { UILang } from '../../types/osasun';
import type { LearningSkill } from '../../i18n/translations';
import { LEARNING_SKILLS } from '../../i18n/translations';
import { nextThemePreference, type ThemePreference } from '../../storage/themePreference';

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
      data-skill-badge={skill}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold leading-tight ${SKILL_STYLES[skill]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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
      data-status-tone={tone}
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

export function OsahitzButton({
  variant = 'primary',
  className = '',
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}) {
  const styles: Record<typeof variant, string> = {
    primary: 'bg-[#0D7A82] text-white hover:bg-[#095C63] border border-transparent',
    secondary: 'bg-white text-[#1B2A32] border border-[#D6DDE0] hover:border-[#0D7A82]',
    ghost: 'bg-transparent text-[#0D7A82] border border-transparent hover:underline',
    danger: 'bg-[#C83E2B] text-white hover:bg-[#A83121] border border-transparent',
  };
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
      {...rest}
    />
  );
}

export function OsahitzCard({
  tone = 'default',
  className = '',
  children,
}: {
  tone?: 'default' | 'arcade' | 'accent' | 'warm';
  className?: string;
  children: ReactNode;
}) {
  const styles: Record<typeof tone, string> = {
    default: 'rounded-2xl border border-[#D6DDE0] bg-white',
    arcade: 'tile-card',
    accent: 'rounded-2xl border border-[#BCDDE0] bg-[#E6F5F6]',
    warm: 'rounded-2xl border border-[#E5C77B] bg-[#FFFBEB]',
  };
  return <div className={`${styles[tone]} ${className}`}>{children}</div>;
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1 min-w-0 flex-1">
        {eyebrow && (
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#0D7A82]">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1B2A32]">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-[#51646F]">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#D6DDE0] bg-white p-4">
      <p className="text-xs font-semibold text-[#51646F]">{label}</p>
      <p className="font-display text-2xl font-extrabold text-[#1B2A32] tabular-nums mt-0.5">
        {value}
      </p>
      {hint && <p className="text-xs text-[#51646F] mt-0.5">{hint}</p>}
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label: string;
}) {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(safeMax, value));
  const pct = Math.round((clamped / safeMax) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2D9C8]"
    >
      <div
        className="h-full rounded-full bg-[#0D7A82] transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/**
 * Compact 3-state theme control (Light / Dark / Auto) that stays zero-overflow on 320px phones
 * via a single accessible cycle button on narrow screens and an explicit 3-option bar on sm+.
 */
export function ThemeToggle({
  preference,
  lang,
  onChange,
}: {
  preference: ThemePreference;
  lang: UILang;
  onChange: (next: ThemePreference) => void;
}) {
  const eu = lang === 'eu';
  const labels: Record<ThemePreference, string> = {
    light: eu ? 'Argia' : 'Claro',
    dark: eu ? 'Iluna' : 'Oscuro',
    auto: eu ? 'Auto' : 'Auto',
  };
  const icons: Record<ThemePreference, typeof Sun> = {
    light: Sun,
    dark: Moon,
    auto: Monitor,
  };
  const CurrentIcon = icons[preference];
  const next = nextThemePreference(preference);

  return (
    <div className="shrink-0">
      {/* Narrow mobile (<640px): single compact touch target cycling Auto -> Dark -> Light */}
      <button
        type="button"
        data-testid="theme-toggle-compact"
        onClick={() => onChange(next)}
        aria-label={
          eu
            ? `Gaia: ${labels[preference]}. Aldatu (${labels[next]})`
            : `Tema: ${labels[preference]}. Cambiar a ${labels[next]}`
        }
        title={labels[preference]}
        className="sm:hidden min-h-11 min-w-11 rounded-lg bg-[#EFE6D6] text-[#1B2A32] inline-flex items-center justify-center cursor-pointer"
      >
        <CurrentIcon className="w-4 h-4" aria-hidden="true" />
      </button>

      {/* Tablet & desktop (sm+): explicit 3-option segmented selector */}
      <div
        role="group"
        data-testid="theme-toggle"
        aria-label={eu ? 'Kolore-gaia' : 'Tema de color'}
        className="hidden sm:flex items-center gap-0.5 bg-[#EFE6D6] p-0.5 rounded-lg"
      >
        {(['light', 'dark', 'auto'] as const).map((opt) => {
          const Icon = icons[opt];
          const active = preference === opt;
          return (
            <button
              key={opt}
              type="button"
              data-testid={`theme-option-${opt}`}
              aria-pressed={active}
              aria-label={labels[opt]}
              title={labels[opt]}
              onClick={() => onChange(opt)}
              className={`min-h-11 px-2.5 rounded-md text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                active ? 'bg-white text-[#0D7A82] shadow-xs' : 'text-[#51646F] hover:text-[#1B2A32]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">{labels[opt]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Content-shaped skeleton loader that preserves section geometry during lazy chunk
 * or corpus transitions, avoiding abrupt layout shifts.
 */
export function SectionSkeleton({
  variant = 'catalog',
  label,
}: {
  variant?: 'catalog' | 'board' | 'dictionary' | 'progress' | 'visual';
  label: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid={`skeleton-${variant}`}
      className="max-w-5xl mx-auto space-y-5 py-2 pb-12"
    >
      <span className="sr-only">{label}</span>
      <div className="space-y-2">
        <div className="osahitz-skeleton h-4 w-32 rounded-lg" />
        <div className="osahitz-skeleton h-9 w-64 max-w-full rounded-xl" />
        <div className="osahitz-skeleton h-4 w-96 max-w-full rounded-lg" />
      </div>
      {variant === 'board' ? (
        <div className="rounded-3xl border border-[#D6DDE0] bg-white p-5 space-y-4">
          <div className="flex justify-between gap-3">
            <div className="osahitz-skeleton h-6 w-40 rounded-lg" />
            <div className="osahitz-skeleton h-6 w-20 rounded-lg" />
          </div>
          <div className="osahitz-skeleton h-64 w-full rounded-2xl" />
          <div className="grid grid-cols-3 gap-2">
            <div className="osahitz-skeleton h-11 rounded-xl" />
            <div className="osahitz-skeleton h-11 rounded-xl" />
            <div className="osahitz-skeleton h-11 rounded-xl" />
          </div>
        </div>
      ) : variant === 'dictionary' ? (
        <div className="space-y-3">
          <div className="osahitz-skeleton h-12 w-full rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="rounded-2xl border border-[#D6DDE0] bg-white p-4 space-y-2">
                <div className="osahitz-skeleton h-5 w-40 rounded-md" />
                <div className="osahitz-skeleton h-4 w-28 rounded-md" />
                <div className="osahitz-skeleton h-3 w-full rounded-md" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-2xl border border-[#D6DDE0] bg-white p-4 space-y-3">
              <div className="osahitz-skeleton h-28 w-full rounded-xl" />
              <div className="osahitz-skeleton h-5 w-36 rounded-md" />
              <div className="osahitz-skeleton h-3.5 w-full rounded-md" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

