import type { ExtensionState, PopupTab } from "../types/extension";
import { browser } from "wxt/browser";

export const STORAGE_KEY = "ai_study_guard_state";

const VALID_POPUP_TABS: PopupTab[] = ["BLOCK", "YOUTUBE", "BOOKMARKS", "AI"];

function normalizePopupTab(tab: unknown): PopupTab {
  if (typeof tab === "string" && VALID_POPUP_TABS.includes(tab as PopupTab)) {
    return tab as PopupTab;
  }
  return "BLOCK";
}

export const DEFAULT_EXTENSION_STATE: ExtensionState = {
  activeTab: "BLOCK",
  profile: {
    username: "",
    fieldOfStudy: "",
    interests: [],
    onboardingCompleted: false,
  },
  focusConfig: {
    isActive: false,
    mode: "SCHEDULED",
    startTime: "19:00",
    endTime: "22:00",
    activeDays: [0, 1, 2, 3, 4, 5, 6],
    sessionStartedAt: null,
  },
  blocking: {
    manualBlocklist: [],
    temporaryUnlocks: {},
    lastEmergencyUnlockAt: null,
    lastBlockTriggeredAt: null,
  },
  youtubeStudio: {
    enabled: true,
    hideHomeFeed: true,
    hideSidebar: false,
    hideRecommended: true,
    hideLiveChat: true,
    hidePlaylist: false,
    hideFundraiser: true,
    hideEndScreenFeed: true,
    hideEndScreenCards: true,
    hideShorts: true,
    hideComments: true,
    hideMixes: true,
    hideMerchOffers: true,
    hideVideoInfo: false,
    hideTopHeader: false,
    hideNotifications: true,
    hideInaptSearch: true,
    hideExploreTrending: false,
    hideMoreFromYouTube: true,
    hideSubscriptions: false,
    disableAutoplay: true,
    disableAnnotations: true,
    themePreset: "DEFAULT",
  },
  bookmarks: [],
  aiConfig: {
    apiKey: "",
    decisionCache: {},
  },
};

function mergeWithDefaults(
  partial: Partial<ExtensionState> | undefined,
): ExtensionState {
  if (!partial) {
    return structuredClone(DEFAULT_EXTENSION_STATE);
  }

  return {
    activeTab: normalizePopupTab(partial.activeTab),
    profile: {
      ...DEFAULT_EXTENSION_STATE.profile,
      ...partial.profile,
      interests: Array.isArray(partial.profile?.interests)
        ? [...partial.profile.interests]
        : [],
    },
    focusConfig: {
      ...DEFAULT_EXTENSION_STATE.focusConfig,
      ...partial.focusConfig,
      activeDays: Array.isArray(partial.focusConfig?.activeDays)
        ? [...partial.focusConfig.activeDays]
        : [...DEFAULT_EXTENSION_STATE.focusConfig.activeDays],
      sessionStartedAt:
        typeof partial.focusConfig?.sessionStartedAt === "number"
          ? partial.focusConfig.sessionStartedAt
          : null,
    },
    blocking: {
      ...DEFAULT_EXTENSION_STATE.blocking,
      ...partial.blocking,
      manualBlocklist: Array.isArray(partial.blocking?.manualBlocklist)
        ? [...partial.blocking.manualBlocklist]
        : [],
      temporaryUnlocks: {
        ...(partial.blocking?.temporaryUnlocks ?? {}),
      },
    },
    youtubeStudio: {
      ...DEFAULT_EXTENSION_STATE.youtubeStudio,
      ...partial.youtubeStudio,
    },
    bookmarks: Array.isArray(partial.bookmarks)
      ? partial.bookmarks.map((item) => ({ ...item }))
      : [],
    aiConfig: {
      ...DEFAULT_EXTENSION_STATE.aiConfig,
      ...partial.aiConfig,
      decisionCache: {
        ...(partial.aiConfig?.decisionCache ?? {}),
      },
    },
  };
}

export async function getExtensionState(): Promise<ExtensionState> {
  try {
    const result = await browser.storage.local.get(STORAGE_KEY);
    const rawState = result[STORAGE_KEY] as Partial<ExtensionState> | undefined;
    return mergeWithDefaults(rawState);
  } catch (error) {
    console.error(
      "[AI Study Guard] Failed to read state from storage.local:",
      error,
    );
    return structuredClone(DEFAULT_EXTENSION_STATE);
  }
}

export async function setExtensionState(
  nextState: ExtensionState,
): Promise<void> {
  const sanitized = mergeWithDefaults(nextState);
  await browser.storage.local.set({ [STORAGE_KEY]: sanitized });
}

export async function updateExtensionState(
  updater: (current: ExtensionState) => ExtensionState,
): Promise<ExtensionState> {
  const current = await getExtensionState();
  const updated = updater(current);
  await setExtensionState(updated);
  return updated;
}
