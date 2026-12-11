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
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center rounded-xl shrink-0 shadow-xs',
          dimensions,
          inverted
            ? 'bg-white/10 border border-white/15'
            : 'bg-[#101B36] border border-[#1E2E54]'
        )}
      >
        <svg
          width={svgPx}
          height={svgPx}
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="w-[70%] h-[70%]"
        >
          <path
            d="M18 3.5L6.5 8.5V17.5C6.5 24.8 11.4 31.3 18 33.2C24.6 31.3 29.5 24.8 29.5 17.5V8.5L18 3.5Z"
            fill="#315EF5"
            fillOpacity="0.22"
            stroke="#315EF5"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 18.2L16.2 21.8L23.8 14"
            stroke="#16A36A"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#16A36A] ring-2 ring-[#F6F8FC] dark:ring-[#0F1930]"
        />
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display font-bold tracking-tight',
            titleSize,
            inverted ? 'text-white' : 'text-[#101B36]'
          )}
        >
          JobSentinel <span className="text-[#315EF5]">AI</span>
        </span>
        {showTagline && (
          <span
            className={cn(
              'text-[10px] font-medium tracking-wide mt-1',
              inverted ? 'text-slate-300' : 'text-[#64748B]'
            )}
          >
            Detect Fake Jobs. Protect Your Future.
          </span>
        )}
      </div>
    </div>
  );
}
