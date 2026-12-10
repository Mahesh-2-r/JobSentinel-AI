'use client';

import {
  useState,
  useMemo,
  useEffect,
  useRef,
  type KeyboardEvent,
  type FC,
  type ReactNode,
} from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search } from 'lucide-react';

export interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  section: string;
  icon: ReactNode;
  shortcut?: string;
  action: () => void;
}

interface Props {
  items?: CommandItem[];
  placeholder?: string;
}

export const CommandSearch: FC<Props> = ({
  items = [],
  placeholder = 'Jump to page or report...',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const timeout = setTimeout(() => {
        inputRef.current?.focus();
      }, 90);
      return () => clearTimeout(timeout);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleGlobalKey = (e: globalThis.KeyboardEvent) => {
      const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      const isSlash =
        e.key === '/' &&
        !isOpen &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA';

      if (isCmdK || isSlash) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKey, true);
    return () => window.removeEventListener('keydown', handleGlobalKey, true);
  }, [isOpen]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        item.section.toLowerCase().includes(q),
    );
  }, [query, items]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const sections = useMemo(() => {
    const groups: { [key: string]: CommandItem[] } = {};
    filteredItems.forEach((item) => {
      if (!groups[item.section]) groups[item.section] = [];
      groups[item.section].push(item);
    });
    return Object.entries(groups).map(([name, groupItems]) => ({
      name,
      items: groupItems,
    }));
  }, [filteredItems]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (filteredItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      const selectedItem = filteredItems[activeIndex];
      if (selectedItem) {
        selectedItem.action();
        setIsOpen(false);
        setQuery('');
      }
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="group flex h-9 w-full max-w-[230px] items-center justify-between gap-2 rounded-md border border-border bg-background px-3 text-xs text-muted-foreground hover:border-[var(--brand-primary)]/55 hover:text-foreground transition-colors"
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="w-3.5 h-3.5 text-muted-foreground group-hover:text-[var(--brand-primary)] shrink-0" />
          <span className="truncate">Quick command...</span>
        </span>
        <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
          ⌘K
        </kbd>
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -10 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="relative z-10 flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[var(--border-strong)] bg-card shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center border-b border-border px-4 py-3">
                <Search className="w-4 h-4 mr-3 text-[var(--brand-primary)] shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder={placeholder}
                  className="w-full bg-transparent text-sm text-foreground placeholder:text-[var(--text-subtle)] outline-none"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <kbd className="ml-2 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                  ESC
                </kbd>
              </div>

              <div className="max-h-80 overflow-y-auto p-2">
                {filteredItems.length === 0 ? (
                  <div className="py-10 text-center text-xs text-muted-foreground">
                    No matching commands or reports for &ldquo;{query}&rdquo;
                  </div>
                ) : (
                  <div className="space-y-3 py-1">
                    {sections.map((section) => (
                      <div key={section.name} className="space-y-1">
                        <h3 className="px-2.5 py-1 text-[10px] font-mono font-semibold tracking-wider text-[var(--text-subtle)] uppercase">
                          {section.name}
                        </h3>
                        <div className="space-y-0.5">
                          {section.items.map((item) => {
                            const globalIndex = filteredItems.findIndex(
                              (fi) => fi.id === item.id,
                            );
                            const isActive = globalIndex === activeIndex;

                            return (
                              <button
                                key={item.id}
                                type="button"
                                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition-colors ${
                                  isActive
                                    ? 'bg-secondary text-foreground border border-[var(--brand-primary)]/40'
                                    : 'text-muted-foreground hover:bg-secondary/60 border border-transparent'
                                }`}
                                onMouseEnter={() => setActiveIndex(globalIndex)}
                                onClick={() => {
                                  item.action();
                                  setIsOpen(false);
                                  setQuery('');
                                }}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className={isActive ? 'text-[var(--brand-primary)]' : 'text-muted-foreground'}>
                                    {item.icon}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-xs font-medium truncate">{item.title}</p>
                                    {item.subtitle && (
                                      <p className="text-[11px] text-muted-foreground/75 truncate">
                                        {item.subtitle}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                {item.shortcut && (
                                  <kbd className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground shrink-0">
                                    {item.shortcut}
                                  </kbd>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
