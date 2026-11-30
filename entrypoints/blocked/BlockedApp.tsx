// entrypoints/blocked/BlockedApp.tsx
import {
  ArrowLeft,
  Award,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Flame,
  LockOpen,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import extensionIconSmall from "../../assets/extensionIconSmall.png";
import patternGrid from "../../assets/pattern-grid.svg";
import sparkle2 from "../../assets/sparkle2.png";
import type { ExtensionState } from "../../types/extension";
import { getEmergencyUnlockEligibility } from "../../utils/blocking";
import { cn } from "../../utils/cn";
import {
  EARNED_BREAK_REQUIRED_MS,
  REQUIRED_REFLECTION_LENGTH,
  claimEarnedFocusBreak,
  evaluateEarnedBreakStatus,
  evaluateFiftyTenCycle,
  submitEmergencyReflectionUnlock,
  validateReflectionParagraph,
} from "../../utils/friction";
import {
  DEFAULT_EXTENSION_STATE,
  getExtensionState,
} from "../../utils/storage";

export function BlockedApp() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const targetUrl = params.get("url") || "";
  const hostname = params.get("host") || "this site";
  const reason =
    params.get("reason") ||
    "This page is paused while you protect your study block.";

  const [state, setState] = useState<ExtensionState>(DEFAULT_EXTENSION_STATE);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [showBreakDrawer, setShowBreakDrawer] = useState<boolean>(false);
  const [reflection, setReflection] = useState("");
  const [statusMessage, setStatusMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    void getExtensionState().then(setState);
    const timer = window.setInterval(() => setNowMs(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  const breakStatus = evaluateEarnedBreakStatus(
    state.focusConfig.isActive,
    state.blocking.lastBlockTriggeredAt,
    nowMs,
    state.focusConfig.sessionStartedAt,
  );
  const cycleStatus = evaluateFiftyTenCycle(
    state.focusConfig.sessionStartedAt,
    nowMs,
  );
  const cycleMinsLeft = Math.max(1, Math.ceil(cycleStatus.remainingMs / 60000));
  const focusedMinutesToday = state.focusConfig.sessionStartedAt
    ? Math.max(
        1,
        Math.floor((nowMs - state.focusConfig.sessionStartedAt) / 60000),
      )
    : 0;

  const earnedProgressPct = Math.min(
    100,
    Math.round(
      (breakStatus.elapsedUninterruptedMs / EARNED_BREAK_REQUIRED_MS) * 100,
    ),
  );
  const minsRemainingToEarn = Math.ceil(breakStatus.remainingToEarnMs / 60000);

  const cooldown = getEmergencyUnlockEligibility(
    state.blocking.lastEmergencyUnlockAt,
    nowMs,
  );
  const cooldownMinsLeft = Math.ceil(cooldown.remainingCooldownMs / 60000);
  const reflectionCheck = validateReflectionParagraph(reflection);

  const handleBackToFocus = () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    window.close();
  };

  const redirectBackToTarget = () => {
    if (targetUrl && /^https?:\/\//i.test(targetUrl)) {
      window.location.replace(targetUrl);
    }
  };

  const handleClaimEarnedBreak = async () => {
    setSubmitting(true);
    setStatusMessage(null);
    const res = await claimEarnedFocusBreak(hostname, Date.now());
    setSubmitting(false);

    if (!res.unlocked) {
      setStatusMessage({ type: "error", text: res.message });
      return;
    }

    setStatusMessage({ type: "success", text: res.message });
    setTimeout(redirectBackToTarget, 600);
  };

  const handleEmergencySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage(null);
    const res = await submitEmergencyReflectionUnlock(
      hostname,
      reflection,
      Date.now(),
    );
    setSubmitting(false);

    if (!res.unlocked) {
      setStatusMessage({ type: "error", text: res.message });
      return;
    }

    setStatusMessage({ type: "success", text: res.message });
    setTimeout(redirectBackToTarget, 600);
  };

  return (
    <div className="min-h-dvh bg-bg text-ink flex flex-col justify-between p-6 md:p-10 relative overflow-hidden">
      <div
        aria-hidden="true"
        style={{
          backgroundImage: `url(${patternGrid})`,
          backgroundSize: "160px 160px",
        }}
        className="pointer-events-none fixed inset-0 opacity-[0.06] dark:opacity-[0.04]"
      />

      <header className="relative z-10 max-w-2xl w-full mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src={extensionIconSmall}
            alt="NIMBLYTE mascot"
            className="w-8 h-8 object-contain pixel-art shrink-0"
          />
          <div>
            <span className="font-bold text-base tracking-tight font-display block leading-none">
              NIMBLYTE
            </span>
            <span className="text-xs text-ink-muted">
              A little less distraction. A little more you.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-surface text-ink border border-border font-mono tabular-nums">
            {cycleStatus.phase === "FOCUS_50M"
              ? `50m focus · ${cycleMinsLeft}m left`
              : `10m break · ${cycleMinsLeft}m left`}
          </span>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={
              darkMode ? "Switch to light theme" : "Switch to dark theme"
            }
            className="w-9 h-9 flex items-center justify-center rounded-full bg-surface border border-border text-ink hover:bg-surface-subtle cursor-pointer"
          >
            {darkMode ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-2xl w-full mx-auto my-8 space-y-4">
        <section
          style={{ boxShadow: "var(--nimblyte-shadow-card)" }}
          className="rounded-(--nimblyte-radius-hero) bg-surface border border-border p-7 md:p-9 space-y-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-surface-subtle text-ink-muted border border-border">
                <Sparkles className="w-3.5 h-3.5 text-lavender" />
                <span>Paused site:</span>
                <span className="font-mono text-ink font-semibold">
                  {hostname}
                </span>
              </div>

              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-ink">
                Take a breath, {state.profile.username || "friend"}.
              </h1>
              <p className="text-sm md:text-base text-ink-muted leading-relaxed">
                {reason} You have already put{" "}
                <span className="font-mono tabular-nums font-semibold text-ink">
                  {focusedMinutesToday} minutes
                </span>{" "}
                into your focus window today—keep your momentum going.
              </p>
            </div>

            <div className="relative hidden sm:flex items-center justify-center w-16 h-16 rounded-2xl bg-surface-subtle border border-border shrink-0">
              <img
                src={extensionIconSmall}
                alt=""
                aria-hidden="true"
                className="w-11 h-11 object-contain pixel-art"
              />
              <img
                src={sparkle2}
                alt=""
                aria-hidden="true"
                className="w-4 h-4 object-contain pixel-art -top-1.5 -right-1.5 absolute"
              />
            </div>
          </div>

          {state.profile.interests.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {state.profile.interests.map((topic) => (
                <span
                  key={topic}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-soft text-ink border border-border"
                >
                  {topic}
                </span>
              ))}
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="rounded-(--nimblyte-radius-sm) px-4 py-3 text-xs font-semibold bg-surface-subtle text-ink border border-lavender"
            >
              {statusMessage.text}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleBackToFocus}
              style={{ boxShadow: "var(--nimblyte-shadow-button)" }}
              className="min-h-11 px-5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.985] transition-[background-color,transform] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to focus
            </button>

            <button
              type="button"
              onClick={() => setShowBreakDrawer((prev) => !prev)}
              aria-expanded={showBreakDrawer}
              className="min-h-11 px-4 rounded-md bg-surface-subtle hover:bg-surface-hover text-ink border border-border text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>Break or temporary pass</span>
              {showBreakDrawer ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          {showBreakDrawer && (
            <div className="pt-4 border-t border-border grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg bg-surface-subtle border border-border p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-soft text-ink border border-border">
                      <Award className="w-3.5 h-3.5 text-lavender" />
                      Earned break
                    </span>
                    <span className="text-xs font-bold font-mono tabular-nums text-ink">
                      {earnedProgressPct}%
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-ink">
                    10-Minute Study Reward
                  </h2>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Complete 50 uninterrupted focus minutes to unlock a
                    10-minute break on{" "}
                    <span className="font-mono font-semibold text-ink">
                      {hostname}
                    </span>
                    .
                  </p>

                  <div className="space-y-1.5 pt-1">
                    <div className="w-full h-2 rounded-full bg-bg overflow-hidden border border-border">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-300"
                        style={{ width: `${earnedProgressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-lavender" />
                        {breakStatus.eligible
                          ? "50m ready"
                          : `${minsRemainingToEarn}m left`}
                      </span>
                      <span>+10m</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!breakStatus.eligible || submitting}
                  onClick={() => void handleClaimEarnedBreak()}
                  className="w-full min-h-10 px-4 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <LockOpen className="w-3.5 h-3.5" />
                  {breakStatus.eligible
                    ? "Claim 10-Minute Break"
                    : `Locked (${minsRemainingToEarn}m left)`}
                </button>
              </div>

              <div className="rounded-lg bg-surface-subtle border border-border p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-soft text-ink border border-border">
                      <Clock className="w-3.5 h-3.5 text-lavender" />
                      10m / 120m pass
                    </span>
                    <span className="text-[11px] font-semibold font-mono tabular-nums text-ink-muted">
                      {cooldown.allowed ? "Ready" : `In ${cooldownMinsLeft}m`}
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-ink">
                    Temporary 10-Minute Pass
                  </h2>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Available once every 120 minutes. Share why you need{" "}
                    <span className="font-mono font-semibold text-ink">
                      {hostname}
                    </span>{" "}
                    now (
                    <span className="font-mono tabular-nums">
                      {reflectionCheck.charCount}/{REQUIRED_REFLECTION_LENGTH}
                    </span>{" "}
                    chars).
                  </p>

                  <form
                    onSubmit={handleEmergencySubmit}
                    className="space-y-2.5"
                  >
                    <label htmlFor="nb-reflection-input" className="sr-only">
                      Reason for temporary access
                    </label>
                    <textarea
                      id="nb-reflection-input"
                      rows={3}
                      disabled={!cooldown.allowed || submitting}
                      value={reflection}
                      onChange={(e) => setReflection(e.target.value)}
                      placeholder="Write a genuine 150-character reason for opening this site..."
                      className="w-full rounded-(--nimblyte-radius-sm) bg-surface border border-border p-2.5 text-xs text-ink placeholder:text-ink-muted disabled:opacity-50"
                    />

                    {reflection.trim().length > 0 && !reflectionCheck.valid && (
                      <p className="text-[11px] text-ink-muted">
                        {reflectionCheck.errorMessage}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={
                        !cooldown.allowed ||
                        !reflectionCheck.valid ||
                        submitting
                      }
                      className="w-full min-h-10 px-4 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {cooldown.allowed
                        ? "Unlock for 10 Minutes"
                        : `Cooldown (${cooldownMinsLeft}m)`}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="relative z-10 max-w-2xl w-full mx-auto text-center text-xs text-ink-muted">
        Temporary passes lock again automatically after 10 minutes so your study
        flow stays protected.
      </footer>
    </div>
  );
}
