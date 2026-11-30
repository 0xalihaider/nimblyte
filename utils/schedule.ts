import type { ExtensionState } from "../types/extension";

export interface ScheduleEvaluationResult {
  isWithinWindow: boolean;
  reason:
    | "INACTIVE_TOGGLE"
    | "FULL_TIME"
    | "IN_SCHEDULED_WINDOW"
    | "OUTSIDE_DAYS"
    | "OUTSIDE_TIME_WINDOW"
    | "INVALID_TIME_FORMAT";
}

/**
 * Converts "HH:mm" (24-hour format, e.g., "19:00" or "02:30") into minutes from 00:00.
 * Returns null if the string format or range is invalid.
 */
export function parseTimeToMinutes(timeStr: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeStr.trim());
  if (!match) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}

/**
 * Checks whether `currentMinutes` falls inside `[startMinutes, endMinutes]`.
 * Handles overnight ranges where `startMinutes > endMinutes` (e.g., 22:00 to 02:00).
 */
export function isMinutesInRange(
  currentMinutes: number,
  startMinutes: number,
  endMinutes: number,
): boolean {
  if (startMinutes === endMinutes) {
    // Identical start and end means a full 24-hour window once matched.
    return true;
  }

  if (startMinutes < endMinutes) {
    // Same-day window, e.g., 19:00 (1140) to 22:00 (1320)
    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  }

  // Overnight wrap-around window, e.g., 22:00 (1320) to 02:00 (120)
  return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
}

/**
 * Evaluates whether the focus session is currently active for `now`.
 */
export function evaluateFocusSchedule(
  focusConfig: ExtensionState["focusConfig"],
  now: Date = new Date(),
): ScheduleEvaluationResult {
  if (!focusConfig.isActive) {
    return { isWithinWindow: false, reason: "INACTIVE_TOGGLE" };
  }

  if (focusConfig.mode === "FULL_TIME") {
    return { isWithinWindow: true, reason: "FULL_TIME" };
  }

  const startMinutes = parseTimeToMinutes(focusConfig.startTime);
  const endMinutes = parseTimeToMinutes(focusConfig.endTime);

  if (startMinutes === null || endMinutes === null) {
    return { isWithinWindow: false, reason: "INVALID_TIME_FORMAT" };
  }

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const currentDay = now.getDay(); // 0 (Sunday) through 6 (Saturday)
  const isOvernight = startMinutes > endMinutes;

  // For an overnight window (e.g., 22:00 to 02:00), after midnight (currentMinutes <= endMinutes)
  // we are still inside the session that started yesterday.
  const effectiveDay =
    isOvernight && currentMinutes <= endMinutes
      ? (currentDay + 6) % 7
      : currentDay;

  if (!focusConfig.activeDays.includes(effectiveDay)) {
    return { isWithinWindow: false, reason: "OUTSIDE_DAYS" };
  }

  const inRange = isMinutesInRange(currentMinutes, startMinutes, endMinutes);
  if (!inRange) {
    return { isWithinWindow: false, reason: "OUTSIDE_TIME_WINDOW" };
  }

  return { isWithinWindow: true, reason: "IN_SCHEDULED_WINDOW" };
}
