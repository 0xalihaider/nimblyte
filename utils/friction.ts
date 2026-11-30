import {
  EMERGENCY_UNLOCK_COOLDOWN_MS,
  TEMPORARY_UNLOCK_DURATION_MS,
  getEmergencyUnlockEligibility,
  grantTemporaryUnlock,
} from "./blocking";
import { getExtensionState } from "./storage";
import { validateGenuineEnglishReason } from "./validator";

export const EARNED_BREAK_REQUIRED_MS = 50 * 60 * 1000; // 50 uninterrupted minutes
export const EARNED_BREAK_DURATION_MS = 10 * 60 * 1000; // 10-minute break window
export const REQUIRED_REFLECTION_LENGTH = 150;
export const MIN_UNIQUE_CHAR_RATIO = 0.12;

export interface EarnedBreakStatus {
  eligible: boolean;
  elapsedUninterruptedMs: number;
  remainingToEarnMs: number;
}

export interface FiftyTenCycleStatus {
  phase: "FOCUS_50M" | "BREAK_10M";
  remainingMs: number;
  elapsedInCycleMs: number;
}

export interface ReflectionValidationResult {
  valid: boolean;
  charCount: number;
  uniqueRatio: number;
  errorMessage?: string;
}

export function evaluateFiftyTenCycle(
  sessionStartedAt: number | null,
  nowMs: number = Date.now(),
): FiftyTenCycleStatus {
  const cycleLengthMs = EARNED_BREAK_REQUIRED_MS + EARNED_BREAK_DURATION_MS;
  if (!sessionStartedAt || nowMs <= sessionStartedAt) {
    return {
      phase: "FOCUS_50M",
      remainingMs: EARNED_BREAK_REQUIRED_MS,
      elapsedInCycleMs: 0,
    };
  }

  const elapsedTotal = nowMs - sessionStartedAt;
  const posInCycle = elapsedTotal % cycleLengthMs;

  if (posInCycle < EARNED_BREAK_REQUIRED_MS) {
    return {
      phase: "FOCUS_50M",
      remainingMs: EARNED_BREAK_REQUIRED_MS - posInCycle,
      elapsedInCycleMs: posInCycle,
    };
  }

  return {
    phase: "BREAK_10M",
    remainingMs: cycleLengthMs - posInCycle,
    elapsedInCycleMs: posInCycle,
  };
}

export function evaluateEarnedBreakStatus(
  isFocusActive: boolean,
  lastBlockTriggeredAt: number | null,
  nowMs: number = Date.now(),
  sessionStartedAt: number | null = null,
): EarnedBreakStatus {
  if (!isFocusActive) {
    return {
      eligible: false,
      elapsedUninterruptedMs: 0,
      remainingToEarnMs: EARNED_BREAK_REQUIRED_MS,
    };
  }

  const baselineMs = sessionStartedAt ?? lastBlockTriggeredAt ?? nowMs;
  const elapsedMs = Math.max(0, nowMs - baselineMs);
  const eligible = elapsedMs >= EARNED_BREAK_REQUIRED_MS;

  return {
    eligible,
    elapsedUninterruptedMs: elapsedMs,
    remainingToEarnMs: eligible ? 0 : EARNED_BREAK_REQUIRED_MS - elapsedMs,
  };
}

export function validateReflectionParagraph(
  rawText: string,
): ReflectionValidationResult {
  const normalized = rawText.replace(/\s+/g, " ").trim();
  const lower = normalized.toLowerCase();
  const uniqueChars = new Set(lower.replace(/\s/g, "")).size;
  const nonSpaceLength = Math.max(1, lower.replace(/\s/g, "").length);
  const uniqueRatio = uniqueChars / nonSpaceLength;

  const englishCheck = validateGenuineEnglishReason(
    rawText,
    REQUIRED_REFLECTION_LENGTH,
    15,
  );

  if (!englishCheck.valid) {
    return {
      valid: false,
      charCount: englishCheck.charCount,
      uniqueRatio,
      errorMessage: englishCheck.message,
    };
  }

  if (uniqueRatio < MIN_UNIQUE_CHAR_RATIO || uniqueChars < 12) {
    return {
      valid: false,
      charCount: englishCheck.charCount,
      uniqueRatio,
      errorMessage:
        "Please write a genuine reflection with varied words instead of repeated characters.",
    };
  }

  return {
    valid: true,
    charCount: englishCheck.charCount,
    uniqueRatio,
  };
}

export async function claimEarnedFocusBreak(
  hostname: string,
  nowMs: number = Date.now(),
): Promise<{ unlocked: boolean; message: string }> {
  const state = await getExtensionState();
  const breakStatus = evaluateEarnedBreakStatus(
    state.focusConfig.isActive,
    state.blocking.lastBlockTriggeredAt,
    nowMs,
    state.focusConfig.sessionStartedAt,
  );

  if (!breakStatus.eligible) {
    const minsLeft = Math.ceil(breakStatus.remainingToEarnMs / 60000);
    return {
      unlocked: false,
      message: `Complete ${minsLeft} more minute(s) of focus to unlock a 10-minute break.`,
    };
  }

  const result = await grantTemporaryUnlock(hostname, {
    isEmergency: false,
    durationMs: EARNED_BREAK_DURATION_MS,
    nowMs,
  });

  if (!result.granted) {
    return {
      unlocked: false,
      message: "Could not activate break for this site right now.",
    };
  }

  return {
    unlocked: true,
    message: "10-minute earned break activated.",
  };
}

export async function submitEmergencyReflectionUnlock(
  hostname: string,
  reflectionText: string,
  nowMs: number = Date.now(),
): Promise<{ unlocked: boolean; message: string }> {
  const state = await getExtensionState();
  const cooldown = getEmergencyUnlockEligibility(
    state.blocking.lastEmergencyUnlockAt,
    nowMs,
  );

  if (!cooldown.allowed) {
    const minsLeft = Math.ceil(cooldown.remainingCooldownMs / 60000);
    const cooldownMins = Math.round(EMERGENCY_UNLOCK_COOLDOWN_MS / 60000);
    return {
      unlocked: false,
      message: `Emergency unlock cooldown active (${cooldownMins}m rule). Try again in ${minsLeft} minute(s).`,
    };
  }

  const validation = validateReflectionParagraph(reflectionText);
  if (!validation.valid) {
    return {
      unlocked: false,
      message:
        validation.errorMessage ??
        `Write at least ${REQUIRED_REFLECTION_LENGTH} characters to continue.`,
    };
  }

  const result = await grantTemporaryUnlock(hostname, {
    isEmergency: true,
    durationMs: TEMPORARY_UNLOCK_DURATION_MS,
    nowMs,
  });

  if (!result.granted) {
    return {
      unlocked: false,
      message: "Emergency unlock is currently unavailable.",
    };
  }

  const unlockMins = Math.round(TEMPORARY_UNLOCK_DURATION_MS / 60000);
  return {
    unlocked: true,
    message: `Unlocked ${hostname} for ${unlockMins} minutes.`,
  };
}
