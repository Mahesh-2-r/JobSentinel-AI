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
            ? 'bg-white/10 border border-white/15'
            : 'bg-[#EFF6FF] border border-[#BFDBFE] dark:bg-[#2563EB]/15 dark:border-[#3B82F6]/35'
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
            fill={inverted ? '#3B82F6' : '#2563EB'}
            fillOpacity={inverted ? '0.28' : '0.16'}
            stroke={inverted ? '#60A5FA' : '#2563EB'}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 18.2L16.2 21.8L23.8 14"
            stroke={inverted ? '#2DD4BF' : '#0F766E'}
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
            inverted ? 'text-white' : 'text-[#111827] dark:text-[#F8FAFC]'
          )}
        >
          JobSentinel{' '}
          <span className={inverted ? 'text-[#60A5FA]' : 'text-[#2563EB] dark:text-[#60A5FA]'}>
            AI
          </span>
        </span>
        {showTagline && (
          <span
            className={cn(
              'text-[11px] font-medium tracking-wide mt-1',
              inverted ? 'text-slate-300' : 'text-[#64748B] dark:text-[#94A3B8]'
            )}
          >
            Every opportunity deserves a closer look.
          </span>
        )}
      </div>
    </div>
  );
}
