import { useState, useEffect, type FC } from "react";
import { motion, LayoutGroup } from "motion/react";

interface TabItem {
  id: string;
  label: string;
}

interface ContinuousTabsProps {
  tabs?: TabItem[];
  defaultActiveId?: string;
  activeId?: string;
  onChange?: (id: string) => void;
  tone?: "light" | "dark";
}

const DEFAULT_TABS: TabItem[] = [
  { id: "home", label: "Home" },
  { id: "interactions", label: "Interactions" },
  { id: "resources", label: "Resources" },
  { id: "docs", label: "Docs" },
];

export const ContinuousTabs: FC<ContinuousTabsProps> = ({
  tabs = DEFAULT_TABS,
  defaultActiveId = "home",
  activeId,
  onChange,
  tone = "dark",
}) => {
  const [internalActive, setInternalActive] = useState<string>(defaultActiveId);
  const active = activeId ?? internalActive;
  const isLight = tone === "light";

  useEffect(() => {
    if (activeId !== undefined) setInternalActive(activeId);
  }, [activeId]);

  const handleChange = (id: string) => {
    setInternalActive(id);
    onChange?.(id);
  };

  return (
    <LayoutGroup id={`continuous-tabs-${tone}`}>
      <nav
        className={`relative inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border ${
          isLight
            ? "border-border bg-secondary"
            : "border-border bg-background"
        }`}
      >
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleChange(tab.id)}
              className="relative px-3 py-1.5 rounded-md outline-none"
            >
              {isActive && (
                <motion.div
                  layoutId={`continuous-active-pill-${tone}`}
                  transition={{
                    type: "spring",
                    stiffness: 380,
                    damping: 30,
                    mass: 0.9,
                  }}
                  className={`absolute inset-0 rounded-md ${
                    isLight
                      ? "bg-card border border-[var(--border-strong)]"
                      : "bg-secondary border border-[var(--brand-primary-border)]"
                  }`}
                />
              )}
              <span
                className={`relative z-10 text-xs font-medium transition-colors duration-200 ${
                  isActive
                    ? isLight
                      ? "text-foreground"
                      : "text-[var(--brand-primary)]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </LayoutGroup>
  );
};
