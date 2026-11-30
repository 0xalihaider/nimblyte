import type { ExtensionState } from "../types/extension";
import { getExtensionState, updateExtensionState } from "./storage";
import { getMidSessionLockStatus } from "./tamper-guard";

export const TEMPORARY_UNLOCK_DURATION_MS = 10 * 60 * 1000; // 10 minutes max per 120m window
export const EMERGENCY_UNLOCK_COOLDOWN_MS = 120 * 60 * 1000; // 120 minutes cooldown

export interface TemporaryUnlockEligibility {
  allowed: boolean;
  remainingCooldownMs: number;
  reason: "READY" | "COOLDOWN_ACTIVE";
}

export function normalizeHostname(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) {
    return null;
  }

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    const hostname = parsed.hostname.replace(/^www\./, "").replace(/\.+$/, "");
    if (!hostname || !hostname.includes(".")) {
      return null;
    }
    return hostname;
  } catch {
    return null;
  }
}

export function isHostnameBlocked(
  candidateHostname: string,
  manualBlocklist: string[],
): boolean {
  const normalizedCandidate = normalizeHostname(candidateHostname);
  if (!normalizedCandidate) {
    return false;
  }

  return manualBlocklist.some((entry) => {
    const blocked = normalizeHostname(entry);
    if (!blocked) {
      return false;
    }
    return (
      normalizedCandidate === blocked ||
      normalizedCandidate.endsWith(`.${blocked}`)
    );
  });
}

export function pruneExpiredUnlocks(
  temporaryUnlocks: Record<string, number>,
  nowMs: number = Date.now(),
): Record<string, number> {
  const activeUnlocks: Record<string, number> = {};

  for (const [rawHost, expiryMs] of Object.entries(temporaryUnlocks)) {
    const host = normalizeHostname(rawHost);
    if (host && typeof expiryMs === "number" && expiryMs > nowMs) {
      activeUnlocks[host] = expiryMs;
    }
  }

  return activeUnlocks;
}

export function hasActiveTemporaryUnlock(
  candidateHostname: string,
  temporaryUnlocks: Record<string, number>,
  nowMs: number = Date.now(),
): boolean {
  const normalizedCandidate = normalizeHostname(candidateHostname);
  if (!normalizedCandidate) {
    return false;
  }

  const active = pruneExpiredUnlocks(temporaryUnlocks, nowMs);
  for (const [unlockedHost, expiryMs] of Object.entries(active)) {
    if (
      expiryMs > nowMs &&
      (normalizedCandidate === unlockedHost ||
        normalizedCandidate.endsWith(`.${unlockedHost}`))
    ) {
      return true;
    }
  }

  return false;
}

export function getEmergencyUnlockEligibility(
  lastEmergencyUnlockAt: number | null,
  nowMs: number = Date.now(),
): TemporaryUnlockEligibility {
  if (lastEmergencyUnlockAt === null) {
    return { allowed: true, remainingCooldownMs: 0, reason: "READY" };
  }

  const elapsedMs = nowMs - lastEmergencyUnlockAt;
  if (elapsedMs >= EMERGENCY_UNLOCK_COOLDOWN_MS) {
    return { allowed: true, remainingCooldownMs: 0, reason: "READY" };
  }

  return {
    allowed: false,
    remainingCooldownMs: EMERGENCY_UNLOCK_COOLDOWN_MS - elapsedMs,
    reason: "COOLDOWN_ACTIVE",
  };
}

export async function addBlockedDomain(
  rawInput: string,
): Promise<ExtensionState> {
  const hostname = normalizeHostname(rawInput);
  if (!hostname) {
    return getExtensionState();
  }

  return updateExtensionState((current) => {
    const cleanedList = current.blocking.manualBlocklist
      .map((item) => normalizeHostname(item))
      .filter((item): item is string => Boolean(item));

    if (cleanedList.includes(hostname)) {
      return {
        ...current,
        blocking: {
          ...current.blocking,
          manualBlocklist: cleanedList,
        },
      };
    }

    return {
      ...current,
      blocking: {
        ...current.blocking,
        manualBlocklist: [...cleanedList, hostname],
      },
    };
  });
}

export async function removeBlockedDomain(
  rawInput: string,
  now: Date = new Date(),
): Promise<{ removed: boolean; state: ExtensionState; reason?: string }> {
  const currentState = await getExtensionState();
  const lockStatus = getMidSessionLockStatus(currentState, now);

  if (lockStatus.isLocked) {
    return {
      removed: false,
      state: currentState,
      reason:
        lockStatus.reason ??
        "Removing blocked sites is locked during an active focus session.",
    };
  }

  const target = normalizeHostname(rawInput) ?? rawInput.trim().toLowerCase();
  const updatedState = await updateExtensionState((current) => ({
    ...current,
    blocking: {
      ...current.blocking,
      manualBlocklist: current.blocking.manualBlocklist.filter((item) => {
        const normalizedItem =
          normalizeHostname(item) ?? item.trim().toLowerCase();
        return normalizedItem !== target;
      }),
    },
  }));

  return { removed: true, state: updatedState };
}

export async function grantTemporaryUnlock(
  rawInput: string,
  options: { isEmergency?: boolean; durationMs?: number; nowMs?: number } = {},
): Promise<{ granted: boolean; state: ExtensionState; reason?: string }> {
  const hostname = normalizeHostname(rawInput);
  if (!hostname) {
    return {
      granted: false,
      state: await getExtensionState(),
      reason: "INVALID_HOSTNAME",
    };
  }

  const nowMs = options.nowMs ?? Date.now();
  const durationMs = options.durationMs ?? TEMPORARY_UNLOCK_DURATION_MS;
  const isEmergency = options.isEmergency ?? false;

  const currentState = await getExtensionState();
  if (isEmergency) {
    const eligibility = getEmergencyUnlockEligibility(
      currentState.blocking.lastEmergencyUnlockAt,
      nowMs,
    );
    if (!eligibility.allowed) {
      return {
        granted: false,
        state: currentState,
        reason: "COOLDOWN_ACTIVE",
      };
    }
  }

  const updatedState = await updateExtensionState((current) => {
    const pruned = pruneExpiredUnlocks(
      current.blocking.temporaryUnlocks,
      nowMs,
    );
    pruned[hostname] = nowMs + durationMs;

    return {
      ...current,
      blocking: {
        ...current.blocking,
        temporaryUnlocks: pruned,
        lastEmergencyUnlockAt: isEmergency
          ? nowMs
          : current.blocking.lastEmergencyUnlockAt,
      },
    };
  });

  return { granted: true, state: updatedState };
}
