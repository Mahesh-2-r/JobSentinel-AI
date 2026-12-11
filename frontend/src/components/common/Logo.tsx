import { cn } from '@/utils/cn';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function Logo({
  size = 'md',
  inverted = false,
  showTagline = false,
  className,
}: LogoProps) {
  const dimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const svgPx = size === 'sm' ? 22 : size === 'lg' ? 31 : 25;
  const titleSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none whitespace-nowrap', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center rounded-xl shrink-0 shadow-xs transition-colors',
          dimensions,
          inverted
            ? 'bg-[var(--emerald)]/20 border border-[#66D1B6]/30'
            : 'bg-[var(--emerald-soft)] border border-[var(--status-low-border)]'
        )}
      >
        <svg
          width={svgPx}
          height={svgPx}
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="w-[72%] h-[72%]"
        >
          <path
            d="M18 3.5L6.5 8.5V17.5C6.5 24.8 11.4 31.3 18 33.2C24.6 31.3 29.5 24.8 29.5 17.5V8.5L18 3.5Z"
            fill={inverted ? '#1F7A63' : '#1F7A63'}
            fillOpacity={inverted ? '0.32' : '0.16'}
            stroke={inverted ? '#66D1B6' : '#1F7A63'}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 18.2L16.2 21.8L23.8 14"
            stroke={inverted ? '#66D1B6' : '#081C2D'}
            className={inverted ? '' : 'dark:stroke-[#66D1B6]'}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display font-bold tracking-tight',
            titleSize,
            inverted ? 'text-white' : 'text-[var(--text-primary)]'
          )}
        >
          JobSentinel{' '}
          <span className={inverted ? 'text-[#66D1B6]' : 'text-[var(--emerald)] dark:text-[#66D1B6]'}>
            AI
          </span>
        </span>
        {showTagline && (
          <span
            className={cn(
              'text-[11px] font-medium tracking-wide mt-1',
              inverted ? 'text-[var(--cool-gray)]' : 'text-[var(--text-muted)]'
            )}
          >
            Every opportunity deserves a closer look.
          </span>
        )}
      </div>
    </div>
  );
}
