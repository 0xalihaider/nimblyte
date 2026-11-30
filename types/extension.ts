export type FocusMode = "FULL_TIME" | "SCHEDULED";

export type PopupTab = "BLOCK" | "YOUTUBE" | "BOOKMARKS" | "AI";

export type YouTubeThemePreset =
  | "DEFAULT"
  | "NIMBLYTE"
  | "BENTO"
  | "OLED_BLACK"
  | "MINIMAL_PAPER";

export type AIDecision = "ALLOW" | "BLOCK";

export interface CachedDecision {
  decision: AIDecision;
  reason: string;
  cachedAt: number;
}

export interface VideoBookmark {
  id: string;
  videoId: string;
  title: string;
  url: string;
  thumbnailUrl: string;
  timestampLabel: string;
  timestampSeconds: number;
  note: string;
  favorite: boolean;
  createdAt: number;
}

export interface YouTubeStudioConfig {
  enabled: boolean;
  hideHomeFeed: boolean;
  hideSidebar: boolean;
  hideRecommended: boolean;
  hideLiveChat: boolean;
  hidePlaylist: boolean;
  hideFundraiser: boolean;
  hideEndScreenFeed: boolean;
  hideEndScreenCards: boolean;
  hideShorts: boolean;
  hideComments: boolean;
  hideMixes: boolean;
  hideMerchOffers: boolean;
  hideVideoInfo: boolean;
  hideTopHeader: boolean;
  hideNotifications: boolean;
  hideInaptSearch: boolean;
  hideExploreTrending: boolean;
  hideMoreFromYouTube: boolean;
  hideSubscriptions: boolean;
  disableAutoplay: boolean;
  disableAnnotations: boolean;
  themePreset: YouTubeThemePreset;
}

export interface ExtensionState {
  activeTab: PopupTab;
  profile: {
    username: string;
    fieldOfStudy: string;
    interests: string[];
    onboardingCompleted: boolean;
  };
  focusConfig: {
    isActive: boolean;
    mode: FocusMode;
    startTime: string;
    endTime: string;
    activeDays: number[];
    sessionStartedAt: number | null;
  };
  blocking: {
    manualBlocklist: string[];
    temporaryUnlocks: Record<string, number>;
    lastEmergencyUnlockAt: number | null;
    lastBlockTriggeredAt: number | null;
  };
  youtubeStudio: YouTubeStudioConfig;
  bookmarks: VideoBookmark[];
  aiConfig: {
    apiKey: string;
    decisionCache: Record<string, CachedDecision>;
  };
}
