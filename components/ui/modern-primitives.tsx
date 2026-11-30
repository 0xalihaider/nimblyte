import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "../../utils/cn";

export interface TabOption<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

/**
 * Magic UI / shadcn-inspired segmented pill tabs with a shared layoutId spring indicator.
 */
export function AnimatedPillTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  layoutGroupId = "popup-nav-pill",
}: {
  tabs: Array<TabOption<T>>;
  activeTab: T;
  onChange: (id: T) => void;
  layoutGroupId?: string;
}) {
  return (
    <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-zinc-100 border border-zinc-200/80">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-medium rounded-full transition-colors cursor-pointer z-10",
              isActive ? "text-white" : "text-zinc-600 hover:text-zinc-900",
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-indigo-600 -z-10"
              />
            )}
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Clean flat surface card inspired by modern task and dashboard UIs (no heavy drop shadows).
 */
export function SurfaceCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white border border-zinc-200/90 p-3",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Magic UI style live status pill with subtle pulsing dot.
 */
export function LiveStatusPill({
  active,
  label,
}: {
  active: boolean;
  label: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border",
        active
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-zinc-100 text-zinc-600 border-zinc-200",
      )}
    >
      <span className="relative flex h-2 w-2">
        {active && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={cn(
            "relative inline-flex rounded-full h-2 w-2",
            active ? "bg-emerald-500" : "bg-zinc-400",
          )}
        />
      </span>
      {label}
    </span>
  );
}
