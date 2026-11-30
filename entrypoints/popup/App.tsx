// entrypoints/popup/App.tsx
import * as Switch from "@radix-ui/react-switch";
import * as Tabs from "@radix-ui/react-tabs";
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  KeyRound,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Tv,
  X,
} from "lucide-react";
import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import extensionIconSmall from "../../assets/extensionIconSmall.png";
import pixelCloud from "../../assets/pixel-cloud.png";
import sparkle2 from "../../assets/sparkle2.png";
import type {
  ExtensionState,
  FocusMode,
  PopupTab,
  VideoBookmark,
  YouTubeStudioConfig,
  YouTubeThemePreset,
} from "../../types/extension";
import { addBlockedDomain, removeBlockedDomain } from "../../utils/blocking";
import { cn } from "../../utils/cn";
import {
  evaluateFocusSchedule,
  parseTimeToMinutes,
} from "../../utils/schedule";
import {
  DEFAULT_EXTENSION_STATE,
  STORAGE_KEY,
  getExtensionState,
  updateExtensionState,
} from "../../utils/storage";
import {
  getMidSessionLockStatus,
  isShorteningActiveSession,
} from "../../utils/tamper-guard";

const DAY_LABELS: Array<{ day: number; label: string }> = [
  { day: 1, label: "M" },
  { day: 2, label: "T" },
  { day: 3, label: "W" },
  { day: 4, label: "T" },
  { day: 5, label: "F" },
  { day: 6, label: "S" },
  { day: 0, label: "S" },
];

const THEME_OPTIONS: Array<{
  value: YouTubeThemePreset;
  label: string;
  tag: string;
}> = [
  { value: "DEFAULT", label: "Standard", tag: "Base" },
  { value: "NIMBLYTE", label: "NIMBLYTE", tag: "Calm" },
  { value: "BENTO", label: "Bento Light", tag: "Grid" },
  { value: "OLED_BLACK", label: "OLED Black", tag: "Dark" },
  { value: "MINIMAL_PAPER", label: "Minimal Paper", tag: "Light" },
];

function formatRemainingWindow(
  focusConfig: ExtensionState["focusConfig"],
  now: Date,
): string {
  if (!focusConfig.isActive) return "Paused";
  const schedule = evaluateFocusSchedule(focusConfig, now);
  if (!schedule.isWithinWindow) return "Outside schedule";
  if (focusConfig.mode === "FULL_TIME") return "Always on";

  const endMins = parseTimeToMinutes(focusConfig.endTime);
  if (endMins === null) return "Scheduled";

  const nowMins = now.getHours() * 60 + now.getMinutes();
  let diffMins = endMins - nowMins;
  if (diffMins < 0) diffMins += 24 * 60;

  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return hrs > 0 ? `${hrs}h ${mins}m left` : `${mins}m left`;
}

function getFocusedMinutesToday(
  focusConfig: ExtensionState["focusConfig"],
  nowMs: number,
): number {
  if (!focusConfig.isActive || !focusConfig.sessionStartedAt) return 0;
  const elapsedMins = Math.max(
    0,
    Math.floor((nowMs - focusConfig.sessionStartedAt) / 60000),
  );
  return Math.min(elapsedMins, 480);
}

// Reason: Radix Switch gives keyboard support and smooth state transitions with a soft lavender track.
function NimblyteSwitch({
  checked,
  onCheckedChange,
  ariaLabel,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <Switch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      style={{ transitionDuration: "var(--nimblyte-motion-quick)" }}
      className="w-10 h-5.5 rounded-full bg-border data-[state=checked]:bg-lavender transition-colors relative cursor-pointer p-0.5 shrink-0"
    >
      <Switch.Thumb
        style={{ transitionDuration: "var(--nimblyte-motion-quick)" }}
        className="block w-4.5 h-4.5 rounded-full bg-surface transition-transform translate-x-0 data-[state=checked]:translate-x-4.5"
      />
    </Switch.Root>
  );
}

export function App() {
  const [state, setState] = useState<ExtensionState>(DEFAULT_EXTENSION_STATE);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [onboardingStep, setOnboardingStep] = useState<1 | 2>(1);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [showSparkle, setShowSparkle] = useState<boolean>(false);

  const [interestInput, setInterestInput] = useState<string>("");
  const [domainInput, setDomainInput] = useState<string>("");
  const [formError, setFormError] = useState<string>("");
  const [notice, setNotice] = useState<string>("");
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  const [openSidebarTree, setOpenSidebarTree] = useState<boolean>(true);
  const [openHeaderTree, setOpenHeaderTree] = useState<boolean>(true);
  const [bookmarkFilter, setBookmarkFilter] = useState<"ALL" | "FAVORITES">(
    "ALL",
  );
  const [bookmarkSearch, setBookmarkSearch] = useState<string>("");
  const [expandedDrawer, setExpandedDrawer] = useState<boolean>(false);

  const [editingBookmarkId, setEditingBookmarkId] = useState<string | null>(
    null,
  );
  const [editingNoteText, setEditingNoteText] = useState<string>("");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    let mounted = true;
    void getExtensionState().then((loaded) => {
      if (!mounted) return;
      setState(loaded);
      setIsLoading(false);
    });

    const onStorageChange = (
      changes: Record<string, { newValue?: unknown }>,
      areaName: string,
    ) => {
      if (areaName !== "local" || !changes[STORAGE_KEY]) return;
      void getExtensionState().then((latest) => {
        if (mounted) setState(latest);
      });
    };

    browser.storage.onChanged.addListener(onStorageChange);
    const intervalId = window.setInterval(() => setNowTick(new Date()), 30000);

    return () => {
      mounted = false;
      browser.storage.onChanged.removeListener(onStorageChange);
      window.clearInterval(intervalId);
    };
  }, []);

  const triggerGentleSparkle = () => {
    setShowSparkle(false);
    requestAnimationFrame(() => {
      setShowSparkle(true);
      window.setTimeout(() => setShowSparkle(false), 280);
    });
  };

  const lockStatus = getMidSessionLockStatus(state, nowTick);
  const hasApiKey = state.aiConfig.apiKey.trim().length > 0;
  const activeTab = state.activeTab;

  const handleSelectTab = (nextTab: string) => {
    const typedTab = nextTab as PopupTab;
    setState((prev) => ({ ...prev, activeTab: typedTab }));
    void updateExtensionState((c) => ({
      ...c,
      activeTab: typedTab,
    })).then(setState);
  };

  const setYtField = (
    key: keyof YouTubeStudioConfig,
    value: YouTubeStudioConfig[keyof YouTubeStudioConfig],
  ) => {
    void updateExtensionState((c) => ({
      ...c,
      youtubeStudio: {
        ...c.youtubeStudio,
        enabled: true,
        [key]: value,
      },
    })).then(setState);
  };

  const addInterestTags = (raw: string) => {
    const tokens = raw
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    if (tokens.length === 0) return;

    void updateExtensionState((current) => {
      const existingLower = new Set(
        current.profile.interests.map((i) => i.toLowerCase()),
      );
      const merged = [...current.profile.interests];
      for (const token of tokens) {
        if (!existingLower.has(token.toLowerCase())) {
          merged.push(token);
          existingLower.add(token.toLowerCase());
        }
      }
      return {
        ...current,
        profile: { ...current.profile, interests: merged },
      };
    }).then(setState);
    setFormError("");
  };

  const handleInterestKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addInterestTags(interestInput);
      setInterestInput("");
    }
  };

  const handleRemoveInterest = (target: string) => {
    void updateExtensionState((current) => ({
      ...current,
      profile: {
        ...current.profile,
        interests: current.profile.interests.filter((item) => item !== target),
      },
    })).then(setState);
  };

  const handleStep1Next = (e: FormEvent) => {
    e.preventDefault();
    if (!state.profile.username.trim()) {
      setFormError("Please enter your name so NIMBLYTE can greet you.");
      return;
    }
    if (state.profile.interests.length === 0) {
      setFormError("Add at least one study topic to guide your focus.");
      return;
    }
    setFormError("");
    setOnboardingStep(2);
  };

  const handleFinishOnboarding = async () => {
    if (state.profile.interests.length === 0) {
      setFormError("Add at least one study topic to guide your focus.");
      setOnboardingStep(1);
      return;
    }
    const now = Date.now();
    const updated = await updateExtensionState((current) => ({
      ...current,
      activeTab: current.activeTab || "BLOCK",
      profile: { ...current.profile, onboardingCompleted: true },
      focusConfig: {
        ...current.focusConfig,
        isActive: true,
        sessionStartedAt: current.focusConfig.sessionStartedAt ?? now,
      },
    }));
    setState(updated);
    triggerGentleSparkle();
  };

  const handleModeChange = async (mode: FocusMode) => {
    const updated = await updateExtensionState((current) => ({
      ...current,
      focusConfig: { ...current.focusConfig, mode },
    }));
    setState(updated);
  };

  const handleEndTimeChange = async (nextEndTime: string) => {
    if (isShorteningActiveSession(state.focusConfig, nextEndTime, nowTick)) {
      setNotice("End time stays locked while your focus session is running.");
      return;
    }
    setNotice("");
    const updated = await updateExtensionState((current) => ({
      ...current,
      focusConfig: { ...current.focusConfig, endTime: nextEndTime },
    }));
    setState(updated);
  };

  const handleDayToggle = async (day: number) => {
    const updated = await updateExtensionState((current) => {
      const exists = current.focusConfig.activeDays.includes(day);
      const nextDays = exists
        ? current.focusConfig.activeDays.filter((d) => d !== day)
        : [...current.focusConfig.activeDays, day].sort();
      return {
        ...current,
        focusConfig: { ...current.focusConfig, activeDays: nextDays },
      };
    });
    setState(updated);
  };

  const handleAddBlockDomain = async (e: FormEvent) => {
    e.preventDefault();
    if (!domainInput.trim()) return;
    const updated = await addBlockedDomain(domainInput);
    setState(updated);
    setDomainInput("");
    setNotice("");
    triggerGentleSparkle();
  };

  const handleRemoveBlockDomain = async (domain: string) => {
    const result = await removeBlockedDomain(domain, nowTick);
    setState(result.state);
    setNotice(!result.removed && result.reason ? result.reason : "");
  };

  const handleStartEditBookmarkNote = (item: VideoBookmark) => {
    setEditingBookmarkId(item.id);
    setEditingNoteText(item.note);
  };

  const handleCancelEditBookmarkNote = () => {
    setEditingBookmarkId(null);
    setEditingNoteText("");
  };

  const handleSaveEditedNote = (id: string) => {
    const nextNote = editingNoteText.trim();
    void updateExtensionState((c) => ({
      ...c,
      bookmarks: c.bookmarks.map((b) =>
        b.id === id ? { ...b, note: nextNote } : b,
      ),
    })).then((updated) => {
      setState(updated);
      setEditingBookmarkId(null);
      setEditingNoteText("");
    });
  };

  const handleDeleteBookmark = (id: string) => {
    if (editingBookmarkId === id) {
      setEditingBookmarkId(null);
      setEditingNoteText("");
    }
    void updateExtensionState((c) => ({
      ...c,
      bookmarks: c.bookmarks.filter((b) => b.id !== id),
    })).then(setState);
  };

  const handleToggleFavorite = (id: string) => {
    void updateExtensionState((c) => ({
      ...c,
      bookmarks: c.bookmarks.map((b) =>
        b.id === id ? { ...b, favorite: !b.favorite } : b,
      ),
    })).then(setState);
  };

  const handleOpenBookmark = (item: VideoBookmark) => {
    try {
      const urlObj = new URL(item.url);
      if (
        item.timestampSeconds > 0 &&
        urlObj.hostname.includes("youtube.com")
      ) {
        urlObj.searchParams.set("t", `${item.timestampSeconds}s`);
      }
      void browser.tabs.create({ url: urlObj.toString() });
    } catch {
      void browser.tabs.create({ url: item.url });
    }
  };

  const primaryButtonClass =
    "bg-primary hover:bg-primary-hover text-on-primary font-semibold rounded-md shadow-[var(--nimblyte-shadow-button)] active:scale-[0.985] transition-[background-color,transform] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed";

  const secondaryButtonClass =
    "bg-surface-subtle hover:bg-surface-hover text-ink border border-border font-semibold rounded-md active:scale-[0.985] transition-[background-color,transform] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed";

  if (isLoading) {
    return (
      <div className="w-96 p-5 bg-bg text-ink text-xs font-medium">
        Opening your NIMBLYTE space...
      </div>
    );
  }

  if (!state.profile.onboardingCompleted) {
    return (
      <div className="w-96 p-4 bg-bg text-ink space-y-3 text-xs">
        <header className="flex items-center justify-between pb-2.5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <img
              src={extensionIconSmall}
              alt="NIMBLYTE pixel computer mascot"
              className="w-8 h-8 object-contain pixel-art shrink-0"
            />
            <div>
              <h1 className="text-sm font-bold tracking-tight font-display">
                NIMBLYTE
              </h1>
              <p className="text-[11px] text-ink-muted">
                A calm space for deep study
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold font-mono tabular-nums bg-surface border border-border text-ink">
              {onboardingStep}/2
            </span>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={
                darkMode ? "Switch to light theme" : "Switch to dark theme"
              }
              className="w-8 h-8 flex items-center justify-center rounded-full bg-surface border border-border text-ink hover:bg-surface-subtle cursor-pointer"
            >
              {darkMode ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </header>

        <section
          style={{ boxShadow: "var(--nimblyte-shadow-card)" }}
          className="rounded-lg bg-surface border border-border p-4"
        >
          {onboardingStep === 1 ? (
            <form onSubmit={handleStep1Next} className="space-y-3">
              <div>
                <label
                  htmlFor="nb-student-name"
                  className="block font-semibold text-ink mb-1"
                >
                  Your Name
                </label>
                <input
                  id="nb-student-name"
                  type="text"
                  value={state.profile.username}
                  onChange={(e) => {
                    const username = e.target.value;
                    void updateExtensionState((c) => ({
                      ...c,
                      profile: { ...c.profile, username },
                    })).then(setState);
                  }}
                  placeholder="Ali Haider"
                  className="w-full h-10 px-3 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink placeholder:text-ink-muted"
                />
              </div>

              <div>
                <label
                  htmlFor="nb-field-study"
                  className="block font-semibold text-ink mb-1"
                >
                  Field of Study
                </label>
                <input
                  id="nb-field-study"
                  type="text"
                  value={state.profile.fieldOfStudy}
                  onChange={(e) => {
                    const fieldOfStudy = e.target.value;
                    void updateExtensionState((c) => ({
                      ...c,
                      profile: { ...c.profile, fieldOfStudy },
                    })).then(setState);
                  }}
                  placeholder="Computer Science"
                  className="w-full h-10 px-3 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink placeholder:text-ink-muted"
                />
              </div>

              <div>
                <label
                  htmlFor="nb-study-topics"
                  className="block font-semibold text-ink mb-1"
                >
                  Study Topics (Press Enter or comma)
                </label>
                <input
                  id="nb-study-topics"
                  type="text"
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  onKeyDown={handleInterestKeyDown}
                  placeholder="React, TypeScript, Algorithms"
                  className="w-full h-10 px-3 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink placeholder:text-ink-muted"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {state.profile.interests.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-full bg-soft text-ink border border-border"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveInterest(tag)}
                        aria-label={`Remove ${tag}`}
                        className="text-ink-muted hover:text-ink cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-ink">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className={cn("w-full h-10 text-xs", primaryButtonClass)}
              >
                Continue to Focus Schedule
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border">
                <button
                  type="button"
                  onClick={() => void handleModeChange("FULL_TIME")}
                  className={cn(
                    "h-8 rounded-lg font-semibold cursor-pointer transition-colors",
                    state.focusConfig.mode === "FULL_TIME"
                      ? "bg-primary text-on-primary"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  Full-Time
                </button>
                <button
                  type="button"
                  onClick={() => void handleModeChange("SCHEDULED")}
                  className={cn(
                    "h-8 rounded-lg font-semibold cursor-pointer transition-colors",
                    state.focusConfig.mode === "SCHEDULED"
                      ? "bg-primary text-on-primary"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  Scheduled
                </button>
              </div>

              {state.focusConfig.mode === "SCHEDULED" && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="nb-start-time"
                        className="block text-[11px] font-medium text-ink-muted mb-1"
                      >
                        Session Start
                      </label>
                      <input
                        id="nb-start-time"
                        type="time"
                        value={state.focusConfig.startTime}
                        onChange={(e) => {
                          const startTime = e.target.value;
                          void updateExtensionState((c) => ({
                            ...c,
                            focusConfig: { ...c.focusConfig, startTime },
                          })).then(setState);
                        }}
                        className="w-full h-9 px-2.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="nb-end-time"
                        className="block text-[11px] font-medium text-ink-muted mb-1"
                      >
                        Session End
                      </label>
                      <input
                        id="nb-end-time"
                        type="time"
                        value={state.focusConfig.endTime}
                        disabled={lockStatus.isLocked}
                        onChange={(e) =>
                          void handleEndTimeChange(e.target.value)
                        }
                        className="w-full h-9 px-2.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink font-mono tabular-nums disabled:opacity-45"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between gap-1">
                    {DAY_LABELS.map(({ day, label }, idx) => {
                      const active = state.focusConfig.activeDays.includes(day);
                      return (
                        <button
                          key={`${day}-${idx}`}
                          type="button"
                          onClick={() => void handleDayToggle(day)}
                          className={cn(
                            "w-8 h-8 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors",
                            active
                              ? "bg-primary border-primary text-on-primary"
                              : "bg-surface-subtle border-border text-ink-muted hover:text-ink",
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="p-2.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-[11px] text-ink-muted">
                Tip: Allow NIMBLYTE in private windows if you also study in
                Incognito mode.
              </p>

              {formError && (
                <p role="alert" className="text-xs font-medium text-ink">
                  {formError}
                </p>
              )}
              {notice && (
                <p role="status" className="text-xs font-medium text-ink-muted">
                  {notice}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOnboardingStep(1)}
                  className={cn("w-1/3 h-10 text-xs", secondaryButtonClass)}
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => void handleFinishOnboarding()}
                  className={cn("w-2/3 h-10 text-xs", primaryButtonClass)}
                >
                  Start Focus Session
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  const scheduleEval = evaluateFocusSchedule(state.focusConfig, nowTick);
  const focusedMinutesToday = getFocusedMinutesToday(
    state.focusConfig,
    nowTick.getTime(),
  );
  const filteredBookmarks = state.bookmarks.filter((item) => {
    if (bookmarkFilter === "FAVORITES" && !item.favorite) return false;
    const q = bookmarkSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.note.toLowerCase().includes(q) ||
      item.timestampLabel.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className={cn(
        "p-3.5 bg-bg text-ink space-y-2.5 text-xs relative",
        expandedDrawer ? "w-120" : "w-96",
      )}
    >
      {showSparkle && (
        <img
          src={sparkle2}
          alt=""
          aria-hidden="true"
          className="w-5 h-5 object-contain pixel-art pointer-events-none absolute top-3 right-12 animate-nimblyte-glint z-20"
        />
      )}

      <header className="flex items-center justify-between px-1 py-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={extensionIconSmall}
            alt="NIMBLYTE mascot"
            className="w-7 h-7 object-contain pixel-art shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-tight font-display leading-tight truncate">
                NIMBLYTE
              </span>
              <span className="font-pixel text-[9px] px-1.5 py-0.5 rounded bg-soft text-ink border border-border">
                FOCUS
              </span>
            </div>
            <div className="text-[11px] text-ink-muted truncate font-mono tabular-nums">
              {state.profile.username || "Student"} · Today:{" "}
              {focusedMinutesToday}m
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={cn(
              "h-6 inline-flex items-center gap-1.5 px-2.5 rounded-full text-[10px] font-semibold border",
              scheduleEval.isWithinWindow
                ? "bg-soft text-ink border-lavender"
                : "bg-surface text-ink-muted border-border",
            )}
          >
            <span
              className={cn(
                "w-1.5 h-1.5 rounded-full",
                scheduleEval.isWithinWindow ? "bg-lavender" : "bg-ink-muted",
              )}
            />
            {scheduleEval.isWithinWindow ? "Focus active" : "Rest window"}
          </span>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={
              darkMode ? "Switch to light theme" : "Switch to dark theme"
            }
            className="w-7 h-7 flex items-center justify-center rounded-full bg-surface border border-border text-ink hover:bg-surface-subtle cursor-pointer"
          >
            {darkMode ? (
              <Sun className="w-3.5 h-3.5" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
          </button>

          <NimblyteSwitch
            checked={state.focusConfig.isActive}
            onCheckedChange={(checked) => {
              const now = Date.now();
              void updateExtensionState((c) => ({
                ...c,
                focusConfig: {
                  ...c.focusConfig,
                  isActive: checked,
                  sessionStartedAt: checked ? now : null,
                },
                blocking: {
                  ...c.blocking,
                  lastBlockTriggeredAt: checked
                    ? c.blocking.lastBlockTriggeredAt
                    : null,
                },
              })).then((next) => {
                setState(next);
                if (checked) triggerGentleSparkle();
              });
            }}
            ariaLabel="Toggle Focus Mode"
          />
        </div>
      </header>

      <section
        style={{ boxShadow: "var(--nimblyte-shadow-card)" }}
        className="rounded-lg bg-surface border border-border p-3 space-y-2"
      >
        <div className="h-7 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink font-mono tabular-nums">
            <Clock className="w-3.5 h-3.5 text-lavender" />
            {formatRemainingWindow(state.focusConfig, nowTick)}
          </span>
          <div className="inline-flex p-0.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border">
            <button
              type="button"
              onClick={() => void handleModeChange("FULL_TIME")}
              className={cn(
                "h-6 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors",
                state.focusConfig.mode === "FULL_TIME"
                  ? "bg-primary text-on-primary"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              Full-Time
            </button>
            <button
              type="button"
              onClick={() => void handleModeChange("SCHEDULED")}
              className={cn(
                "h-6 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors",
                state.focusConfig.mode === "SCHEDULED"
                  ? "bg-primary text-on-primary"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              Scheduled
            </button>
          </div>
        </div>

        {state.focusConfig.mode === "SCHEDULED" && (
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <div>
              <label
                htmlFor="popup-start-time"
                className="block text-[10px] font-medium text-ink-muted mb-0.5"
              >
                Start Time
              </label>
              <input
                id="popup-start-time"
                type="time"
                value={state.focusConfig.startTime}
                onChange={(e) => {
                  const startTime = e.target.value;
                  void updateExtensionState((c) => ({
                    ...c,
                    focusConfig: { ...c.focusConfig, startTime },
                  })).then(setState);
                }}
                className="w-full h-8 px-2.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink text-[11px] font-mono tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="popup-end-time"
                className="block text-[10px] font-medium text-ink-muted mb-0.5"
              >
                End Time
              </label>
              <input
                id="popup-end-time"
                type="time"
                value={state.focusConfig.endTime}
                disabled={lockStatus.isLocked}
                onChange={(e) => void handleEndTimeChange(e.target.value)}
                className="w-full h-8 px-2.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink text-[11px] font-mono tabular-nums disabled:opacity-45"
              />
            </div>
          </div>
        )}
      </section>

      {notice && (
        <div
          role="status"
          className="px-3 py-2 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-lavender text-[11px] text-ink"
        >
          {notice}
        </div>
      )}

      <Tabs.Root value={activeTab} onValueChange={handleSelectTab}>
        <Tabs.List className="grid grid-cols-4 gap-1 p-1 rounded-md bg-surface-subtle border border-border">
          {(
            [
              ["BLOCK", "Sites", ShieldCheck],
              ["YOUTUBE", "YouTube", Tv],
              ["BOOKMARKS", "Notes", Bookmark],
              ["AI", "AI Guard", KeyRound],
            ] as const
          ).map(([id, label, Icon]) => (
            <Tabs.Trigger
              key={id}
              value={id}
              className="h-8 flex items-center justify-center gap-1 px-1.5 rounded-(--nimblyte-radius-sm) text-[11px] font-semibold text-ink-muted hover:text-ink data-[state=active]:bg-surface data-[state=active]:text-ink data-[state=active]:border data-[state=active]:border-border cursor-pointer transition-colors"
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="BLOCK" className="pt-2.5">
          <section
            style={{ boxShadow: "var(--nimblyte-shadow-card)" }}
            className="rounded-lg bg-surface border border-border p-3 space-y-2.5"
          >
            <form onSubmit={handleAddBlockDomain} className="flex gap-1.5">
              <label htmlFor="nb-block-domain" className="sr-only">
                Website domain to pause during focus
              </label>
              <input
                id="nb-block-domain"
                type="text"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                placeholder="Pause a site (e.g. reddit.com)"
                className="flex-1 h-9 px-3 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink placeholder:text-ink-muted"
              />
              <button
                type="submit"
                className={cn(
                  "h-9 inline-flex items-center gap-1 px-3 text-xs",
                  primaryButtonClass,
                )}
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            <div className="max-h-44 overflow-y-auto space-y-1.5">
              {state.blocking.manualBlocklist.length === 0 ? (
                <div className="text-center py-5 px-3 space-y-1.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle/60">
                  <img
                    src={pixelCloud}
                    alt=""
                    aria-hidden="true"
                    className="w-10 h-6 object-contain pixel-art mx-auto opacity-90"
                  />
                  <p className="text-ink-muted text-[11px]">
                    No sites on your pause list yet. Add a site above when you
                    want extra calm.
                  </p>
                </div>
              ) : (
                state.blocking.manualBlocklist.map((domain) => (
                  <div
                    key={domain}
                    className="h-9 flex items-center justify-between px-3 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border"
                  >
                    <span className="font-medium text-ink truncate">
                      {domain}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-soft text-ink border border-border">
                        Paused
                      </span>
                      <button
                        type="button"
                        disabled={lockStatus.isLocked}
                        onClick={() => void handleRemoveBlockDomain(domain)}
                        aria-label={`Remove ${domain}`}
                        title={
                          lockStatus.isLocked
                            ? "Locked during active session"
                            : "Remove domain"
                        }
                        className="text-ink-muted hover:text-ink disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {lockStatus.isLocked ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </Tabs.Content>

        <Tabs.Content value="YOUTUBE" className="pt-2.5">
          <section
            style={{ boxShadow: "var(--nimblyte-shadow-card)" }}
            className="rounded-lg bg-surface border border-border p-3 space-y-2 max-h-96 overflow-y-auto"
          >
            <div className="h-9 flex items-center justify-between px-2.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border">
              <span className="font-medium text-ink">Hide Home Feed</span>
              <NimblyteSwitch
                checked={state.youtubeStudio.hideHomeFeed}
                onCheckedChange={(v) => setYtField("hideHomeFeed", v)}
                ariaLabel="Hide Home Feed"
              />
            </div>

            <div className="rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border p-2 space-y-1.5">
              <div className="h-7 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setOpenSidebarTree((prev) => !prev)}
                  className="inline-flex items-center gap-1 font-semibold text-ink cursor-pointer"
                >
                  {openSidebarTree ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                  <span>Hide Video Sidebar</span>
                </button>
                <NimblyteSwitch
                  checked={state.youtubeStudio.hideSidebar}
                  onCheckedChange={(v) => setYtField("hideSidebar", v)}
                  ariaLabel="Hide Video Sidebar"
                />
              </div>

              {openSidebarTree && (
                <div className="pl-3 border-l border-border space-y-1">
                  {(
                    [
                      ["hideRecommended", "Hide Recommended Videos"],
                      ["hideLiveChat", "Hide Live Chat Panel"],
                      ["hidePlaylist", "Hide Active Playlist"],
                      ["hideFundraiser", "Hide Fundraiser Cards"],
                    ] as const
                  ).map(([key, label]) => (
                    <div
                      key={key}
                      className="h-7 flex items-center justify-between"
                    >
                      <span className="text-ink-muted">{label}</span>
                      <NimblyteSwitch
                        checked={state.youtubeStudio[key]}
                        onCheckedChange={(v) => setYtField(key, v)}
                        ariaLabel={label}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {(
              [
                ["hideEndScreenFeed", "Hide End Screen Feed"],
                ["hideEndScreenCards", "Hide End Screen Cards"],
                ["hideShorts", "Hide Shorts Shelves & Tab"],
                ["hideComments", "Hide Video Comments"],
                ["hideMixes", "Hide Auto Mix Playlists"],
                ["hideMerchOffers", "Hide Merch, Tickets & Offers"],
                ["hideVideoInfo", "Hide Video Info & Metadata"],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="h-9 flex items-center justify-between px-2.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border"
              >
                <span className="font-medium text-ink">{label}</span>
                <NimblyteSwitch
                  checked={state.youtubeStudio[key]}
                  onCheckedChange={(v) => setYtField(key, v)}
                  ariaLabel={label}
                />
              </div>
            ))}

            <div className="rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border p-2 space-y-1.5">
              <div className="h-7 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setOpenHeaderTree((prev) => !prev)}
                  className="inline-flex items-center gap-1 font-semibold text-ink cursor-pointer"
                >
                  {openHeaderTree ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                  <span>Hide Top Header Bar</span>
                </button>
                <NimblyteSwitch
                  checked={state.youtubeStudio.hideTopHeader}
                  onCheckedChange={(v) => setYtField("hideTopHeader", v)}
                  ariaLabel="Hide Top Header Bar"
                />
              </div>

              {openHeaderTree && (
                <div className="pl-3 border-l border-border space-y-1">
                  <div className="h-7 flex items-center justify-between">
                    <span className="text-ink-muted">
                      Hide Notifications Bell
                    </span>
                    <NimblyteSwitch
                      checked={state.youtubeStudio.hideNotifications}
                      onCheckedChange={(v) =>
                        setYtField("hideNotifications", v)
                      }
                      ariaLabel="Hide Notifications Bell"
                    />
                  </div>
                </div>
              )}
            </div>

            {(
              [
                ["hideInaptSearch", "Hide Off-Topic Search Shelves"],
                ["hideExploreTrending", "Hide Explore & Trending"],
                ["hideMoreFromYouTube", "Hide More From YouTube"],
                ["hideSubscriptions", "Hide Subscriptions Feed Link"],
                ["disableAutoplay", "Disable Next-Video Autoplay"],
                ["disableAnnotations", "Disable Video Annotations"],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="h-9 flex items-center justify-between px-2.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border"
              >
                <span className="font-medium text-ink">{label}</span>
                <NimblyteSwitch
                  checked={state.youtubeStudio[key]}
                  onCheckedChange={(v) => setYtField(key, v)}
                  ariaLabel={label}
                />
              </div>
            ))}

            <div className="pt-1">
              <div className="text-[11px] font-semibold text-ink mb-1.5">
                YouTube Visual Theme Preset
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {THEME_OPTIONS.map((opt) => {
                  const selected =
                    state.youtubeStudio.themePreset === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setYtField("themePreset", opt.value)}
                      className={cn(
                        "h-9 flex items-center justify-between px-2.5 rounded-(--nimblyte-radius-sm) border text-left cursor-pointer transition-colors",
                        selected
                          ? "bg-primary border-primary text-on-primary"
                          : "bg-surface-subtle border-border text-ink hover:bg-surface-hover",
                      )}
                    >
                      <span className="font-medium text-[11px]">
                        {opt.label}
                      </span>
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded-md text-[9px] font-semibold",
                          selected
                            ? "bg-on-primary/15 text-on-primary"
                            : "bg-soft text-ink",
                        )}
                      >
                        {opt.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </Tabs.Content>

        <Tabs.Content value="BOOKMARKS" className="pt-2.5">
          <section
            style={{ boxShadow: "var(--nimblyte-shadow-card)" }}
            className="rounded-lg bg-surface border border-border p-3 space-y-2.5 max-h-96 overflow-y-auto"
          >
            <div className="h-8 flex items-center justify-between gap-2">
              <div className="inline-flex p-0.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border">
                <button
                  type="button"
                  onClick={() => setBookmarkFilter("ALL")}
                  className={cn(
                    "h-7 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer font-mono tabular-nums",
                    bookmarkFilter === "ALL"
                      ? "bg-primary text-on-primary"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  All ({state.bookmarks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBookmarkFilter("FAVORITES")}
                  className={cn(
                    "h-7 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer",
                    bookmarkFilter === "FAVORITES"
                      ? "bg-primary text-on-primary"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  Starred
                </button>
              </div>

              <button
                type="button"
                onClick={() => setExpandedDrawer((v) => !v)}
                aria-label={expandedDrawer ? "Compact drawer" : "Expand drawer"}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-surface-subtle hover:bg-surface-hover border border-border text-ink cursor-pointer"
              >
                {expandedDrawer ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-2.5" />
              <label htmlFor="nb-bookmark-search" className="sr-only">
                Search saved study notes
              </label>
              <input
                id="nb-bookmark-search"
                type="text"
                value={bookmarkSearch}
                onChange={(e) => setBookmarkSearch(e.target.value)}
                placeholder="Search titles, timestamps, or notes..."
                className="w-full h-8 pl-8 pr-3 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink placeholder:text-ink-muted"
              />
            </div>

            <div className="space-y-2">
              {filteredBookmarks.length === 0 ? (
                <div className="text-center py-5 px-3 space-y-1.5 rounded-(--nimblyte-radius-sm) bg-surface-subtle/60">
                  <img
                    src={pixelCloud}
                    alt=""
                    aria-hidden="true"
                    className="w-10 h-6 object-contain pixel-art mx-auto opacity-90"
                  />
                  <p className="text-ink-muted text-[11px]">
                    No saved moments yet. Save a timestamp right below a video
                    while you study.
                  </p>
                </div>
              ) : (
                filteredBookmarks.map((item) => {
                  const isEditing = editingBookmarkId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="min-h-14 flex items-start gap-2.5 p-2 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border"
                    >
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          onClick={() => handleOpenBookmark(item)}
                          className="w-20 h-12 object-cover rounded-lg border border-border shrink-0 cursor-pointer"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenBookmark(item)}
                          className="w-20 h-12 rounded-lg bg-soft flex items-center justify-center text-[10px] font-semibold text-ink shrink-0 cursor-pointer"
                        >
                          Open Link
                        </button>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => handleOpenBookmark(item)}
                          className="block font-semibold text-ink text-left truncate w-full hover:underline cursor-pointer"
                        >
                          {item.title}
                        </button>

                        <div className="flex items-center gap-1.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleOpenBookmark(item)}
                            className="font-mono tabular-nums font-semibold text-primary hover:underline cursor-pointer shrink-0"
                          >
                            {item.timestampLabel}
                          </button>
                          {!isEditing && item.note && (
                            <span className="text-ink-muted wrap-break-word">
                              {item.note}
                            </span>
                          )}
                        </div>

                        {isEditing && (
                          <div className="flex items-center gap-1 pt-0.5">
                            <input
                              type="text"
                              value={editingNoteText}
                              onChange={(e) =>
                                setEditingNoteText(e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleSaveEditedNote(item.id);
                                } else if (e.key === "Escape") {
                                  handleCancelEditBookmarkNote();
                                }
                              }}
                              placeholder="Update study note..."
                              className="flex-1 h-7 px-2 rounded-lg bg-surface border border-lavender text-ink text-[11px]"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveEditedNote(item.id)}
                              aria-label="Save note"
                              className="w-7 h-7 flex items-center justify-center rounded-lg bg-primary text-on-primary cursor-pointer shrink-0"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEditBookmarkNote}
                              aria-label="Cancel edit"
                              className="w-7 h-7 flex items-center justify-center rounded-lg bg-surface border border-border text-ink cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(item.id)}
                          aria-label="Toggle favorite"
                          className="w-6 h-6 flex items-center justify-center rounded-md text-ink-muted hover:text-ink cursor-pointer"
                        >
                          <Star
                            className={cn(
                              "w-3.5 h-3.5",
                              item.favorite && "fill-warm text-ink",
                            )}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditBookmarkNote(item)}
                          aria-label="Edit note"
                          title="Edit note"
                          className="w-6 h-6 flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBookmark(item.id)}
                          aria-label="Delete bookmark"
                          title="Delete bookmark"
                          className="w-6 h-6 flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </Tabs.Content>

        <Tabs.Content value="AI" className="pt-2.5">
          <section
            style={{ boxShadow: "var(--nimblyte-shadow-card)" }}
            className="rounded-lg bg-surface border border-border p-3 space-y-2.5"
          >
            <div className="h-7 flex items-center justify-between">
              <label
                htmlFor="gemini-key-input"
                className="font-semibold text-ink"
              >
                Gemini API Key
              </label>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-soft text-ink border border-border">
                {hasApiKey ? "Connected" : "Optional"}
              </span>
            </div>

            <input
              id="gemini-key-input"
              type="password"
              value={state.aiConfig.apiKey}
              onChange={(e) => {
                const apiKey = e.target.value.trim();
                void updateExtensionState((c) => ({
                  ...c,
                  aiConfig: { ...c.aiConfig, apiKey },
                })).then(setState);
              }}
              placeholder="Paste Gemini API key"
              className="w-full h-9 px-3 rounded-(--nimblyte-radius-sm) bg-surface-subtle border border-border text-ink placeholder:text-ink-muted"
            />

            <p className="text-[11px] text-ink-muted leading-relaxed">
              {hasApiKey
                ? "Active: NIMBLYTE checks pages and videos against your study topics during focus windows."
                : "Optional: manual site pauses and YouTube focus rules work right away without a key."}
            </p>
          </section>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}

export default App;
