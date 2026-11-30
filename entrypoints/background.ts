import { browser } from "wxt/browser";
import type { ExtensionState } from "../types/extension";
import { judgePageContext } from "../utils/ai-judge";
import {
  hasActiveTemporaryUnlock,
  isHostnameBlocked,
  normalizeHostname,
  pruneExpiredUnlocks,
} from "../utils/blocking";
import { evaluateFocusSchedule } from "../utils/schedule";
import { getExtensionState, updateExtensionState } from "../utils/storage";

const allowedTabSignatures = new Map<number, string>();
const recentBlockRedirects = new Map<string, number>();
const BLOCK_LOOP_GUARD_MS = 4000;

function isHttpOrHttpsUrl(rawUrl: string | undefined): rawUrl is string {
  if (!rawUrl) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isSearchEngineHost(hostname: string): boolean {
  return (
    hostname === "google.com" ||
    hostname.startsWith("google.") ||
    hostname.endsWith(".google.com") ||
    hostname === "duckduckgo.com" ||
    hostname.endsWith(".duckduckgo.com") ||
    hostname === "bing.com" ||
    hostname.endsWith(".bing.com")
  );
}

function isYouTubeHost(hostname: string): boolean {
  return hostname === "youtube.com" || hostname.endsWith(".youtube.com");
}

function isYouTubeSpecificVideoUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (!isYouTubeHost(host)) {
      return false;
    }
    if (parsed.pathname === "/watch" && Boolean(parsed.searchParams.get("v"))) {
      return true;
    }
    if (parsed.pathname.startsWith("/shorts/")) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function normalizeFocusSessionStart(
  state: ExtensionState,
  nowMs: number = Date.now(),
): Promise<ExtensionState> {
  const scheduleResult = evaluateFocusSchedule(state.focusConfig);
  if (state.focusConfig.isActive && scheduleResult.isWithinWindow) {
    if (!state.focusConfig.sessionStartedAt) {
      return updateExtensionState((current) => ({
        ...current,
        focusConfig: {
          ...current.focusConfig,
          sessionStartedAt: current.focusConfig.sessionStartedAt ?? nowMs,
        },
      }));
    }
  }
  return state;
}

async function redirectToCustomBlockedPage(
  tabId: number,
  params: {
    url: string;
    hostname: string;
    reason: string;
    isManualBlock: boolean;
  },
): Promise<void> {
  const now = Date.now();
  const guardKey = `${tabId}::${params.url}`;
  const lastRedirectAt = recentBlockRedirects.get(guardKey) ?? 0;

  if (now - lastRedirectAt < BLOCK_LOOP_GUARD_MS) {
    return;
  }

  recentBlockRedirects.set(guardKey, now);
  allowedTabSignatures.delete(tabId);

  const blockedBase = browser.runtime.getURL("/blocked.html");
  const query = new URLSearchParams({
    url: params.url,
    host: params.hostname,
    reason: params.reason,
    manual: params.isManualBlock ? "1" : "0",
  });

  await browser.tabs.update(tabId, {
    url: `${blockedBase}?${query.toString()}`,
  });
}

async function evaluateTabForFocus(
  tabId: number,
  url: string | undefined,
  title: string | undefined,
  state: ExtensionState,
  options: { isTabActivation?: boolean } = {},
): Promise<void> {
  if (!isHttpOrHttpsUrl(url)) {
    return;
  }

  const blockedPagePrefix = browser.runtime.getURL("/blocked.html");
  if (url.startsWith(blockedPagePrefix)) {
    return;
  }

  const hostname = normalizeHostname(url);
  if (!hostname) {
    return;
  }

  if (isSearchEngineHost(hostname)) {
    return;
  }

  const pageTitle = (title ?? "").trim() || hostname;
  state = await normalizeFocusSessionStart(state);
  const scheduleResult = evaluateFocusSchedule(state.focusConfig);
  if (!scheduleResult.isWithinWindow) {
    allowedTabSignatures.delete(tabId);
    return;
  }

  const prunedUnlocks = pruneExpiredUnlocks(state.blocking.temporaryUnlocks);
  if (
    Object.keys(prunedUnlocks).length !==
    Object.keys(state.blocking.temporaryUnlocks).length
  ) {
    state = await updateExtensionState((current) => ({
      ...current,
      blocking: {
        ...current.blocking,
        temporaryUnlocks: prunedUnlocks,
      },
    }));
  }

  if (hasActiveTemporaryUnlock(hostname, state.blocking.temporaryUnlocks)) {
    return;
  }

  if (isHostnameBlocked(hostname, state.blocking.manualBlocklist)) {
    await updateExtensionState((current) => ({
      ...current,
      blocking: {
        ...current.blocking,
        lastBlockTriggeredAt:
          current.blocking.lastBlockTriggeredAt ?? Date.now(),
      },
    }));

    await redirectToCustomBlockedPage(tabId, {
      url,
      hostname,
      reason: `${hostname} is on your blocked list during your active focus window.`,
      isManualBlock: true,
    });
    return;
  }

  if (isYouTubeHost(hostname) && !isYouTubeSpecificVideoUrl(url)) {
    return;
  }

  const signature = `${url}||${pageTitle}||${state.profile.fieldOfStudy}||${state.profile.interests.join(",")}`;
  if (
    options.isTabActivation &&
    allowedTabSignatures.get(tabId) === signature
  ) {
    return;
  }

  const { outcome } = await judgePageContext({
    url,
    title: pageTitle,
    interests: state.profile.interests,
    fieldOfStudy: state.profile.fieldOfStudy,
    apiKey: state.aiConfig.apiKey,
  });

  if (outcome.decision === "ALLOW") {
    allowedTabSignatures.set(tabId, signature);
    return;
  }

  await updateExtensionState((current) => ({
    ...current,
    blocking: {
      ...current.blocking,
      lastBlockTriggeredAt: current.blocking.lastBlockTriggeredAt ?? Date.now(),
    },
  }));

  await redirectToCustomBlockedPage(tabId, {
    url,
    hostname,
    reason: outcome.reason,
    isManualBlock: false,
  });
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(async () => {
    await getExtensionState();
  });

  browser.tabs.onRemoved.addListener((tabId) => {
    allowedTabSignatures.delete(tabId);
    for (const key of recentBlockRedirects.keys()) {
      if (key.startsWith(`${tabId}::`)) {
        recentBlockRedirects.delete(key);
      }
    }
  });

  browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    const hasRelevantChange =
      typeof changeInfo.url === "string" ||
      typeof changeInfo.title === "string" ||
      changeInfo.status === "complete";

    if (!hasRelevantChange) {
      return;
    }

    const targetUrl = changeInfo.url ?? tab.url;
    const targetTitle = changeInfo.title ?? tab.title;
    if (!isHttpOrHttpsUrl(targetUrl)) {
      return;
    }

    const state = await getExtensionState();
    await evaluateTabForFocus(tabId, targetUrl, targetTitle, state, {
      isTabActivation: false,
    });
  });

  browser.tabs.onActivated.addListener(async ({ tabId }) => {
    try {
      const tab = await browser.tabs.get(tabId);
      if (!isHttpOrHttpsUrl(tab.url)) {
        return;
      }

      const state = await getExtensionState();
      await evaluateTabForFocus(tabId, tab.url, tab.title, state, {
        isTabActivation: true,
      });
    } catch {
      // Ignore closed tabs.
    }
  });
});
