/** The supplied brand mark with a responsive, accessible wordmark. */
export function OsahitzLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2" aria-hidden="true">
      <img src="/brand/osahitz-symbol.webp" alt="" width="40" height="40"
        className={compact ? 'h-7 w-7 object-contain' : 'h-7 w-7 sm:h-10 sm:w-10 object-contain'} />
      <span className={compact
        ? 'font-sans text-lg font-extrabold tracking-tight text-[#06434A]'
        : 'font-sans text-[22px] min-[375px]:text-2xl sm:text-4xl font-extrabold tracking-tight text-[#06434A]'}>osahitz</span>
    </span>
  );
}
