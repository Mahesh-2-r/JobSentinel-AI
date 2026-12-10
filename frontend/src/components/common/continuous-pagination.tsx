import { useState, type FC, type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface ContinuousPaginationProps {
  totalPages?: number;
  defaultPage?: number;
  page?: number;
  onPageChange?: (page: number) => void;
}

interface PageButtonProps {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  ariaLabel?: string;
}

const PageButton: FC<PageButtonProps> = ({ children, onClick, disabled, ariaLabel }) => {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className="h-9 w-9 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground border border-border bg-card disabled:opacity-40 disabled:pointer-events-none"
      whileHover={disabled ? {} : { scale: 1.06, y: -1 }}
      whileTap={disabled ? {} : { scale: 0.94 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
    >
      {children}
    </motion.button>
  );
};

export const ContinuousPagination: FC<ContinuousPaginationProps> = ({
  totalPages = 1,
  defaultPage = 1,
  page: controlledPage,
  onPageChange,
}) => {
  const [internalActive, setInternalActive] = useState<number>(defaultPage);
  const active = controlledPage ?? internalActive;

  const paginate = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setInternalActive(nextPage);
    onPageChange?.(nextPage);
  };

  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-1.5 text-xs">
      <PageButton
        onClick={() => paginate(active - 1)}
        disabled={active <= 1}
        ariaLabel="Previous page"
      >
        <ChevronLeft className="w-4 h-4" />
      </PageButton>

      <div className="relative flex gap-1.5">
        {Array.from({ length: totalPages }).map((_, i) => {
          const pageNum = i + 1;
          const isActive = pageNum === active;

          return (
            <motion.button
              key={pageNum}
              type="button"
              onClick={() => paginate(pageNum)}
              className={`relative z-10 h-9 w-9 rounded-md flex items-center justify-center text-xs font-medium transition-colors border ${
                isActive
                  ? "text-[var(--brand-primary-ink)] border-[var(--brand-primary)]"
                  : "text-muted-foreground hover:text-foreground bg-card border-border"
              }`}
              whileHover={!isActive ? { y: -1 } : {}}
              whileTap={{ scale: 0.94 }}
              transition={{ type: "spring", stiffness: 280, damping: 20 }}
            >
              <AnimatePresence>
                {isActive && (
                  <motion.div
                    layoutId="scamshield-active-page"
                    className="absolute inset-0 rounded-md overflow-hidden bg-[var(--brand-primary)]"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                  />
                )}
              </AnimatePresence>

              <span className="relative z-10 font-mono font-bold">{pageNum}</span>
            </motion.button>
          );
        })}
      </div>

      <PageButton
        onClick={() => paginate(active + 1)}
        disabled={active >= totalPages}
        ariaLabel="Next page"
      >
        <ChevronRight className="w-4 h-4" />
      </PageButton>
    </div>
  );
};
