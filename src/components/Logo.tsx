interface LogoProps {
  variant?: 'light' | 'dark' | 'auto';
  compact?: boolean;
  onClick?: () => void;
}

export function Logo({ variant = 'auto', compact = false, onClick }: LogoProps) {
  const isLightText = variant === 'light';
  const titleClass = isLightText
    ? 'text-white'
    : variant === 'dark'
    ? 'text-[#142B50]'
    : 'text-[var(--text-heading)]';
  const subClass = isLightText
    ? 'text-[#CFE3F3]/85'
    : variant === 'dark'
    ? 'text-[#587191]'
    : 'text-[var(--text-muted)]';

  const content = (
    <div className="flex items-center gap-3 select-none">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden bg-white p-1.5"
        style={{
          border: isLightText
            ? '1px solid rgba(255, 255, 255, 0.16)'
            : '1px solid var(--border-subtle)',
          boxShadow: '0 2px 8px rgba(20, 43, 80, 0.08)',
        }}
      >
        <img
          src="/logo-mark.png"
          alt="Logo Dosen AI by DIGINUS"
          className="w-full h-full object-contain"
        />
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight text-left">
          <span className={`font-extrabold text-[1.1rem] tracking-tight ${titleClass}`}>
            Dosen <span className={isLightText ? 'text-[#FFBA49]' : 'text-[var(--accent-brand)]'}>AI</span>
          </span>
          <span className={`text-[0.68rem] font-medium tracking-wide ${subClass}`}>
            by DIGINUS
          </span>
        </div>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 rounded-xl"
      >
        {content}
      </button>
    );
  }

  return content;
}

export function DiginusWordmark({ className = '' }: { className?: string }) {
  return (
    <div
      className={`inline-flex items-center px-3.5 py-2 rounded-xl bg-white border ${className}`}
      style={{ borderColor: 'rgba(20, 43, 80, 0.1)' }}
    >
      <img
        src="/logo-diginus.png"
        alt="DIGINUS: Empowering Skills. Elevating Digital Future."
        className="h-7 sm:h-8 w-auto object-contain"
      />
    </div>
  );
}
