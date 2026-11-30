import type { ExtensionState } from "../types/extension";
import { evaluateFocusSchedule, parseTimeToMinutes } from "./schedule";

export interface TamperLockStatus {
  isLocked: boolean;
  reason: string | null;
}

/**
 * Returns whether destructive edits (removing blocked domains or shortening endTime)
 * are locked because an active focus session is currently in progress.
 */
export function getMidSessionLockStatus(
  state: ExtensionState,
  now: Date = new Date(),
): TamperLockStatus {
  const schedule = evaluateFocusSchedule(state.focusConfig, now);
  if (!schedule.isWithinWindow) {
    return { isLocked: false, reason: null };
  }

  return {
    isLocked: true,
    reason:
      "Focus session is active: you can add new blocked sites or interests, but removing blocked sites or shortening the session is locked until the window ends.",
  };
}

/**
 * Checks whether changing `proposedEndTime` during an active focus window
 * attempts to shorten or end the current session prematurely.
 */
export function isShorteningActiveSession(
  focusConfig: ExtensionState["focusConfig"],
  proposedEndTime: string,
  now: Date = new Date(),
): boolean {
  const schedule = evaluateFocusSchedule(focusConfig, now);
  if (!schedule.isWithinWindow || focusConfig.mode !== "SCHEDULED") {
    return false;
  }

  const currentEndMins = parseTimeToMinutes(focusConfig.endTime);
  const nextEndMins = parseTimeToMinutes(proposedEndTime);
  if (currentEndMins === null || nextEndMins === null) {
    return true;
  }

  const nowMins = now.getHours() * 60 + now.getMinutes();
  const isOvernight =
    (parseTimeToMinutes(focusConfig.startTime) ?? 0) > currentEndMins;

  // Normalize timeline distance relative to `nowMins` so overnight windows compare accurately.
  const currentDistance =
    isOvernight && nowMins > currentEndMins
      ? currentEndMins + 24 * 60 - nowMins
      : currentEndMins - nowMins;

  const nextDistance =
    isOvernight && nowMins > nextEndMins
      ? nextEndMins + 24 * 60 - nowMins
      : nextEndMins - nowMins;

  return nextDistance < currentDistance;
}
