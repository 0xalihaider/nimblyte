import type {
  YouTubeStudioConfig,
  YouTubeThemePreset,
} from "../types/extension";

export const YOUTUBE_STYLE_ELEMENT_ID = "study-guard-yt-css";

type PresetKey = YouTubeThemePreset;
type ThemedPreset = Exclude<PresetKey, "DEFAULT">;

const DISTRACTION_SELECTORS: Record<
  Exclude<
    keyof YouTubeStudioConfig,
    "enabled" | "themePreset" | "disableAutoplay"
  >,
  string[]
> = {
  hideHomeFeed: [
    'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer',
    'ytd-browse[page-subtype="home"] #contents.ytd-rich-grid-renderer',
  ],
  hideSidebar: [
    "#secondary",
    "#related",
    "ytd-watch-next-secondary-results-renderer",
  ],
  hideRecommended: [
    "#secondary ytd-item-section-renderer",
    "#related ytd-item-section-renderer",
    "ytd-watch-next-secondary-results-renderer #items > ytd-compact-video-renderer",
    "ytd-watch-next-secondary-results-renderer #items > yt-lockup-view-model",
  ],
  hideLiveChat: ["ytd-live-chat-frame", "#chat", "ytd-message-renderer"],
  hidePlaylist: ["#playlist", "ytd-playlist-panel-renderer"],
  hideFundraiser: [
    "ytd-donation-shelf-renderer",
    "ytd-badge-supported-renderer",
    "#donation-shelf",
  ],
  hideEndScreenFeed: [".ytp-endscreen-content"],
  hideEndScreenCards: [".ytp-ce-element", ".ytp-cards-teaser"],
  hideShorts: [
    "ytd-reel-shelf-renderer",
    "ytd-rich-shelf-renderer[is-shorts]",
    "ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])",
    "grid-shelf-view-model",
    "ytm-shorts-lockup-view-model",
    'a[title="Shorts"]',
    'ytd-guide-entry-renderer a[href^="/shorts"]',
    'ytd-mini-guide-entry-renderer[aria-label="Shorts"]',
  ],
  hideComments: ["ytd-comments#comments", "#comments"],
  hideMixes: [
    "ytd-radio-renderer",
    'a[href*="list=RD"]',
    "ytd-compact-radio-renderer",
  ],
  hideMerchOffers: [
    "ytd-merch-shelf-renderer",
    "ytd-ticket-shelf-renderer",
    "ytd-offer-module-renderer",
    "#merch-shelf",
    "#ticket-shelf",
  ],
  hideVideoInfo: [
    "ytd-watch-metadata #above-the-fold #title",
    "ytd-watch-metadata #owner",
    "ytd-watch-metadata #description",
    "ytd-watch-metadata #actions",
  ],
  hideTopHeader: ["#masthead-container", "ytd-masthead"],
  hideNotifications: [
    "ytd-notification-topbar-button-renderer",
    "#notification-count",
  ],
  hideInaptSearch: [
    "ytd-search ytd-shelf-renderer:has(#title:is([aria-label*='People also watched'], [aria-label*='For you']))",
    "ytd-search ytd-horizontal-card-list-renderer",
  ],
  hideExploreTrending: [
    'ytd-guide-entry-renderer a[href="/feed/explore"]',
    'ytd-guide-entry-renderer a[href="/feed/trending"]',
    'ytd-mini-guide-entry-renderer a[href="/feed/explore"]',
    'ytd-mini-guide-entry-renderer a[href="/feed/trending"]',
  ],
  hideMoreFromYouTube: [
    'ytd-guide-section-renderer:has(a[href*="youtubekids.com"])',
    'ytd-guide-entry-renderer a[href*="youtubekids.com"]',
    'ytd-guide-entry-renderer a[href*="tv.youtube.com"]',
    'ytd-guide-entry-renderer a[href*="music.youtube.com"]',
  ],
  hideSubscriptions: [
    'ytd-guide-entry-renderer a[href="/feed/subscriptions"]',
    'ytd-mini-guide-entry-renderer a[href="/feed/subscriptions"]',
  ],
  disableAnnotations: [".ytp-iv-player-content", ".annotation"],
};

const PROTECTED_PLAYER_RESET = `
#movie_player,
#movie_player *,
.html5-video-player,
.html5-video-player *,
.html5-video-container,
video.html5-main-video,
.ytp-caption-window-container,
.ytp-caption-window-container *,
.ytp-caption-window-rollup,
.ytp-caption-window-rollup *,
.caption-window,
.caption-window * {
  border: none !important;
  box-shadow: none !important;
  max-height: none !important;
}

.ytp-caption-segment {
  background-color: rgba(8, 8, 8, 0.78) !important;
  color: #ffffff !important;
}
`;

interface ThemeTokens {
  font: string;
  headingFont: string;
  monoFont: string;
  scheme: "light" | "dark";
  bg: string;
  bgImage: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  link: string;
  logo: string;
  line: string;
  hover: string;
  accent: string;
  accentBlush: string;
  accentWarm: string;
  focusRing: string;
  mastheadBg: string;
  mastheadBorder: string;
  inputBg: string;
  inputBorder: string;
  chipBg: string;
  chipBorder: string;
  chipActiveBg: string;
  chipActiveInk: string;
  navActiveBg: string;
  navActiveInk: string;
  badgeBg: string;
  badgeInk: string;
  radiusCard: string;
  radiusThumb: string;
  radiusPill: string;
  radiusNav: string;
  radiusPlayer: string;
  borderWidth: string;
  shadowCard: string;
  shadowButton: string;
  buttonRadius: string;
  headingWeight: string;
  bodyWeight: string;
  letterSpacing: string;
}

interface ThemeDefinition {
  label: string;
  fontImport: string;
  tokens: ThemeTokens;
  overrides: string;
}

const toKebab = (key: string): string =>
  key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

function tokensToCss(tokens: ThemeTokens): string {
  const lines = (Object.keys(tokens) as Array<keyof ThemeTokens>).map(
    (key) => `  --sg-${toKebab(key)}: ${tokens[key]};`,
  );
  return `html {\n${lines.join("\n")}\n}`;
}

const SHARED_LAYERS = `
/* Typography is inherited; text colors are assigned by component role below.
   Avoid a universal * color rule: it breaks YouTube's hover/selected states. */
html, body, ytd-app {
  background-color: var(--sg-bg) !important;
  background-image: var(--sg-bg-image) !important;
  background-attachment: fixed !important;
  color: var(--sg-ink);
  color-scheme: var(--sg-scheme);
  font-family: var(--sg-font) !important;
  font-weight: var(--sg-body-weight);
  letter-spacing: var(--sg-letter-spacing);
}

ytd-app :where(
  #video-title, #video-title-link, #channel-name, #text,
  #video-title yt-formatted-string, #description,
  #owner, #title, #metadata-line, #byline-container,
  #endpoint, yt-formatted-string, yt-attributed-string,
  .yt-core-attributed-string, .yt-spec-button-shape-next__button-text-content
):not(#movie_player *):not(.html5-video-player *):not(.ytp-caption-window-container *):not(.caption-window *) {
  font-family: var(--sg-font) !important;
  color: var(--sg-ink) !important;
}

ytd-app :where(h1, h2, h3, #video-title, #title) {
  font-family: var(--sg-heading-font) !important;
  font-weight: var(--sg-heading-weight) !important;
}

ytd-app :where(#metadata-line, #metadata, #byline, #channel-name, #owner-sub-count) {
  color: var(--sg-muted) !important;
  font-family: var(--sg-mono-font) !important;
}

ytd-app a:where(:not([href*="youtube.com/redirect"])) {
  --yt-endpoint-color: var(--sg-link);
}

ytd-app :where(a, yt-formatted-string[role="link"]) {
  text-decoration-color: transparent;
}

ytd-app :where(a:hover, yt-formatted-string[role="link"]:hover) {
  color: var(--sg-link) !important;
}

#page-manager, ytd-page-manager, ytd-browse, ytd-search, ytd-watch-flexy {
  background: transparent !important;
}

ytd-masthead #background, ytd-masthead #frosted-glass {
  display: none !important;
}

ytd-masthead, #masthead-container.ytd-app {
  background: var(--sg-masthead-bg) !important;
  border-bottom: var(--sg-masthead-border) !important;
  box-shadow: none !important;
}

yt-searchbox .ytSearchboxComponentInputContainer,
ytd-searchbox #container,
#search-form {
  background: var(--sg-input-bg) !important;
  border: var(--sg-input-border) !important;
  border-radius: var(--sg-radius-pill) !important;
}

yt-searchbox input,
#search-input input,
ytd-searchbox input {
  color: var(--sg-ink) !important;
  font-family: var(--sg-font) !important;
}

/* Single-layer chip pills without double inner boxes */
yt-chip-cloud-renderer #chips-wrapper,
yt-chip-cloud-renderer #scroll-container,
yt-chip-cloud-chip-renderer {
  background: transparent !important;
}

yt-chip-cloud-chip-renderer button.ytChipShapeChip,
yt-chip-cloud-chip-renderer [role="tab"] {
  background: var(--sg-chip-bg) !important;
  border: var(--sg-chip-border) !important;
  border-radius: var(--sg-radius-pill) !important;
  color: var(--sg-ink) !important;
  box-shadow: none !important;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}

yt-chip-cloud-chip-renderer button.ytChipShapeChip > div,
yt-chip-cloud-chip-renderer button.ytChipShapeChip > span,
yt-chip-cloud-chip-renderer [role="tab"] > div,
yt-chip-cloud-chip-renderer [role="tab"] > span {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  color: inherit !important;
}

yt-chip-cloud-chip-renderer button.ytChipShapeChip:hover,
yt-chip-cloud-chip-renderer [role="tab"]:hover {
  background: var(--sg-hover) !important;
  color: var(--sg-ink) !important;
}

yt-chip-cloud-chip-renderer button.ytChipShapeActive,
yt-chip-cloud-chip-renderer[selected] button.ytChipShapeChip,
yt-chip-cloud-chip-renderer[aria-selected="true"] button.ytChipShapeChip,
yt-chip-cloud-chip-renderer [aria-selected="true"] {
  background: var(--sg-chip-active-bg) !important;
  color: var(--sg-chip-active-ink) !important;
  border-color: var(--sg-chip-active-bg) !important;
}

yt-chip-cloud-chip-renderer button.ytChipShapeActive,
yt-chip-cloud-chip-renderer button.ytChipShapeActive *,
yt-chip-cloud-chip-renderer[selected] button.ytChipShapeChip,
yt-chip-cloud-chip-renderer[selected] button.ytChipShapeChip *,
yt-chip-cloud-chip-renderer[aria-selected="true"] button.ytChipShapeChip,
yt-chip-cloud-chip-renderer[aria-selected="true"] button.ytChipShapeChip *,
yt-chip-cloud-chip-renderer [aria-selected="true"],
yt-chip-cloud-chip-renderer [aria-selected="true"] * {
  color: var(--sg-chip-active-ink) !important;
}

yt-chip-cloud-renderer #right-arrow-button button,
yt-chip-cloud-renderer #left-arrow-button button {
  background: var(--sg-chip-bg) !important;
  border: var(--sg-chip-border) !important;
  color: var(--sg-ink) !important;
  box-shadow: none !important;
}

ytd-guide-renderer #sections {
  background: var(--sg-surface) !important;
}

ytd-guide-entry-renderer #endpoint,
ytd-guide-entry-renderer a#endpoint {
  border-radius: var(--sg-radius-nav) !important;
  color: var(--sg-ink) !important;
  transition: background-color 140ms ease, color 140ms ease;
}

ytd-guide-entry-renderer #endpoint:hover,
ytd-guide-entry-renderer a#endpoint:hover {
  background: var(--sg-hover) !important;
  color: var(--sg-ink) !important;
}

ytd-guide-entry-renderer[active] #endpoint,
ytd-guide-entry-renderer[active] a#endpoint {
  background: var(--sg-nav-active-bg) !important;
  color: var(--sg-nav-active-ink) !important;
}

ytd-guide-entry-renderer[active] #endpoint *,
ytd-guide-entry-renderer[active] a#endpoint * {
  color: var(--sg-nav-active-ink) !important;
}

yt-thumbnail-badge-view-model .ytThumbnailBadgeViewModelHost,
.ytThumbnailBottomOverlayViewModelBadge,
.ytThumbnailOverlayBadgeViewModelBadge,
ytd-thumbnail-overlay-time-status-renderer {
  background: var(--sg-badge-bg) !important;
  border-radius: 6px !important;
  color: var(--sg-badge-ink) !important;
}

yt-thumbnail-badge-view-model .ytThumbnailBadgeViewModelHost *,
.ytThumbnailBottomOverlayViewModelBadge *,
.ytThumbnailOverlayBadgeViewModelBadge *,
ytd-thumbnail-overlay-time-status-renderer * {
  color: var(--sg-badge-ink) !important;
  font-family: var(--sg-mono-font) !important;
}

yt-thumbnail-view-model img,
ytd-thumbnail img {
  border-radius: var(--sg-radius-thumb) !important;
}

ytd-rich-item-renderer > #content,
ytd-rich-grid-media,
ytd-compact-video-renderer,
yt-lockup-view-model {
  border-radius: var(--sg-radius-card) !important;
}

ytd-rich-item-renderer > #content {
  background: var(--sg-surface) !important;
  border: var(--sg-border-width) solid var(--sg-line) !important;
  box-shadow: var(--sg-shadow-card) !important;
}

ytd-player, #player-container-outer, #ytd-player {
  border-radius: var(--sg-radius-player) !important;
  overflow: hidden !important;
}

ytd-app :where(
  yt-button-shape button,
  yt-button-view-model button,
  ytd-button-renderer button,
  ytd-subscribe-button-renderer button,
  ytd-subscribe-button-view-model button
) {
  font-family: var(--sg-font) !important;
  border-radius: var(--sg-button-radius) !important;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}

ytd-app :where(
  yt-button-shape button:not([aria-label="Create"]),
  yt-button-view-model button,
  ytd-button-renderer button
) {
  color: var(--sg-ink) !important;
}

ytd-app :where(
  yt-button-shape button:not([aria-label="Create"]),
  yt-button-view-model button,
  ytd-button-renderer button
):hover {
  background: var(--sg-hover) !important;
  color: var(--sg-ink) !important;
}

ytd-app :where(
  yt-button-shape button,
  yt-button-view-model button,
  ytd-button-renderer button,
  ytd-subscribe-button-renderer button,
  ytd-subscribe-button-view-model button
):focus-visible {
  outline: 2px solid var(--sg-focus-ring) !important;
  outline-offset: 2px !important;
}

ytd-app :where(
  yt-button-shape button,
  yt-button-view-model button,
  ytd-button-renderer button,
  ytd-subscribe-button-renderer button,
  ytd-subscribe-button-view-model button
):disabled,
ytd-app :where(
  yt-button-shape button,
  yt-button-view-model button,
  ytd-button-renderer button,
  ytd-subscribe-button-renderer button,
  ytd-subscribe-button-view-model button
)[aria-disabled="true"] {
  opacity: 0.48 !important;
  cursor: not-allowed !important;
}

ytd-app :where(
  ytd-notification-topbar-button-renderer,
  ytd-topbar-menu-button-renderer
) {
  color: var(--sg-ink);
}

ytd-app :where(
  yt-icon-button button,
  ytd-topbar-menu-button-renderer button
) {
  color: var(--sg-ink) !important;
}

ytd-app :where(
  yt-icon-button button:hover,
  ytd-topbar-menu-button-renderer button:hover
) {
  background: var(--sg-hover) !important;
  color: var(--sg-ink) !important;
}

ytd-app :where(input, textarea, [contenteditable="true"]) {
  font-family: var(--sg-font) !important;
  color: var(--sg-ink) !important;
  caret-color: var(--sg-accent);
}

ytd-app :where(input, textarea, [contenteditable="true"])::placeholder {
  color: var(--sg-muted) !important;
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  ytd-app *, ytd-app *::before, ytd-app *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;

const THEMES: Record<ThemedPreset, ThemeDefinition> = {
  NIMBLYTE: {
    label: "NIMBLYTE",
    fontImport:
      '@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&family=Space+Grotesk:wght@600;700&display=swap");\n',
    tokens: {
      font: 'var(--nimblyte-font-sans, "Inter", ui-sans-serif, system-ui, sans-serif)',
      headingFont:
        'var(--nimblyte-font-display, "Space Grotesk", ui-sans-serif, system-ui, sans-serif)',
      monoFont:
        'var(--nimblyte-font-mono, "JetBrains Mono", ui-monospace, SFMono-Regular, monospace)',
      scheme: "light",
      bg: "var(--nimblyte-bg, #f0f8ff)",
      bgImage:
        "radial-gradient(circle at 12% 8%, rgba(184, 168, 238, 0.16), transparent 42%), radial-gradient(circle at 88% 12%, rgba(120, 181, 220, 0.16), transparent 45%)",
      surface: "var(--nimblyte-surface, #fcfdff)",
      surfaceAlt: "var(--nimblyte-surface-subtle, #f6f3ff)",
      ink: "var(--nimblyte-ink, #1e2b55)",
      muted: "var(--nimblyte-ink-muted, #4a5b87)",
      link: "var(--nimblyte-accent-primary, #326fa7)",
      logo: "var(--nimblyte-ink, #1e2b55)",
      line: "var(--nimblyte-border, #dce5f5)",
      hover: "var(--nimblyte-surface-hover, #e1f0fb)",
      accent: "var(--nimblyte-accent-primary, #326fa7)",
      accentBlush: "var(--nimblyte-accent-blush, #f2b5df)",
      accentWarm: "var(--nimblyte-accent-warm, #ffe66d)",
      focusRing: "var(--nimblyte-accent-primary, #326fa7)",
      mastheadBg: "var(--nimblyte-surface, #fcfdff)",
      mastheadBorder: "1px solid var(--nimblyte-border, #dce5f5)",
      inputBg: "var(--nimblyte-surface-subtle, #f6f3ff)",
      inputBorder: "1px solid var(--nimblyte-border, #dce5f5)",
      chipBg: "var(--nimblyte-surface, #fcfdff)",
      chipBorder: "1px solid var(--nimblyte-border, #dce5f5)",
      chipActiveBg: "var(--nimblyte-accent-soft, #ece7ff)",
      chipActiveInk: "var(--nimblyte-ink, #1e2b55)",
      navActiveBg: "var(--nimblyte-accent-soft, #ece7ff)",
      navActiveInk: "var(--nimblyte-ink, #1e2b55)",
      badgeBg: "var(--nimblyte-ink, #1e2b55)",
      badgeInk: "var(--nimblyte-on-primary, #fcfdff)",
      radiusCard: "var(--nimblyte-radius-card, 18px)",
      radiusThumb: "var(--nimblyte-radius-sm, 10px)",
      radiusPill: "999px",
      radiusNav: "var(--nimblyte-radius-md, 16px)",
      radiusPlayer: "var(--nimblyte-radius-card, 18px)",
      borderWidth: "1px",
      shadowCard:
        "var(--nimblyte-shadow-card, 0 8px 24px rgba(30, 43, 85, 0.08))",
      shadowButton:
        "var(--nimblyte-shadow-button, inset 0 1px 0 rgba(255, 255, 255, 0.35))",
      buttonRadius: "var(--nimblyte-radius-control, 14px)",
      headingWeight: "700",
      bodyWeight: "500",
      letterSpacing: "-0.01em",
    },
    overrides: `
html {
  --nimblyte-bg: #f0f8ff;
  --nimblyte-surface: #fcfdff;
  --nimblyte-surface-subtle: #f6f3ff;
  --nimblyte-surface-hover: #e1f0fb;
  --nimblyte-ink: #1e2b55;
  --nimblyte-ink-muted: #4a5b87;
  --nimblyte-accent-primary: #326fa7;
  --nimblyte-accent-primary-hover: #275886;
  --nimblyte-on-primary: #fcfdff;
  --nimblyte-accent-lavender: #9685e7;
  --nimblyte-accent-soft: #ece7ff;
  --nimblyte-accent-warm: #ffe66d;
  --nimblyte-accent-blush: #f2b5df;
  --nimblyte-border: #dce5f5;
  --nimblyte-focus-ring: rgba(50, 111, 167, 0.35);
  --nimblyte-shadow-card: 0 8px 24px rgba(30, 43, 85, 0.08);
  --nimblyte-shadow-floating: 0 12px 28px rgba(30, 43, 85, 0.12);
  --nimblyte-shadow-button: inset 0 1px 0 rgba(255, 255, 255, 0.35);
  --nimblyte-radius-sm: 10px;
  --nimblyte-radius-control: 14px;
  --nimblyte-radius-md: 16px;
  --nimblyte-radius-card: 18px;
  --nimblyte-radius-pill: 999px;
  --nimblyte-motion-quick: 120ms;
  --nimblyte-motion-standard: 180ms;
  --nimblyte-ease: cubic-bezier(0.2, 0.75, 0.25, 1);
  --nimblyte-font-display: "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
  --nimblyte-font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --nimblyte-font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
}

html[dark],
ytd-app[dark],
body:has([dark]) {
  --nimblyte-bg: #12182b;
  --nimblyte-surface: #19213a;
  --nimblyte-surface-subtle: #212b4a;
  --nimblyte-surface-hover: #283459;
  --nimblyte-ink: #f2f6ff;
  --nimblyte-ink-muted: #a3b3d9;
  --nimblyte-accent-primary: #78b5dc;
  --nimblyte-accent-primary-hover: #97c7e6;
  --nimblyte-on-primary: #12182b;
  --nimblyte-accent-lavender: #b8a8ee;
  --nimblyte-accent-soft: #29254a;
  --nimblyte-border: #2c3961;
  --nimblyte-focus-ring: rgba(120, 181, 220, 0.42);
  --nimblyte-shadow-card: 0 12px 32px rgba(7, 11, 24, 0.42);
  --nimblyte-shadow-floating: 0 14px 36px rgba(7, 11, 24, 0.52);
  --nimblyte-shadow-button: inset 0 1px 0 rgba(255, 255, 255, 0.25);

  --sg-scheme: dark;
  --sg-bg: var(--nimblyte-bg);
  --sg-bg-image: radial-gradient(circle at 15% 10%, rgba(184, 168, 238, 0.10), transparent 40%);
  --sg-surface: var(--nimblyte-surface);
  --sg-surface-alt: var(--nimblyte-surface-subtle);
  --sg-ink: var(--nimblyte-ink);
  --sg-muted: var(--nimblyte-ink-muted);
  --sg-link: var(--nimblyte-accent-primary);
  --sg-logo: var(--nimblyte-ink);
  --sg-line: var(--nimblyte-border);
  --sg-hover: var(--nimblyte-surface-hover);
  --sg-accent: var(--nimblyte-accent-lavender);
  --sg-focus-ring: var(--nimblyte-accent-primary);
  --sg-masthead-bg: var(--nimblyte-surface);
  --sg-masthead-border: 1px solid var(--nimblyte-border);
  --sg-input-bg: var(--nimblyte-surface-subtle);
  --sg-input-border: 1px solid var(--nimblyte-border);
  --sg-chip-bg: var(--nimblyte-surface);
  --sg-chip-border: 1px solid var(--nimblyte-border);
  --sg-chip-active-bg: var(--nimblyte-accent-soft);
  --sg-chip-active-ink: var(--nimblyte-ink);
  --sg-nav-active-bg: var(--nimblyte-accent-soft);
  --sg-nav-active-ink: var(--nimblyte-ink);
  --sg-badge-bg: var(--nimblyte-surface-subtle);
  --sg-badge-ink: var(--nimblyte-ink);
  --sg-shadow-card: var(--nimblyte-shadow-card);
}

ytd-app ::selection {
  background: var(--nimblyte-accent-blush);
  color: var(--nimblyte-ink);
}

/* Option B atmosphere: top-weighted sky wash only on home and subscriptions */
ytd-browse[page-subtype="home"]::before,
ytd-browse[page-subtype="subscriptions"]::before {
  content: "";
  position: fixed;
  inset: 0 0 auto 0;
  height: 40vh;
  pointer-events: none;
  z-index: 0;
  opacity: 0.14;
  background-image:
    radial-gradient(circle at 22% 28%, var(--nimblyte-accent-lavender) 0%, transparent 45%),
    radial-gradient(circle at 78% 22%, var(--nimblyte-accent-primary) 0%, transparent 48%),
    radial-gradient(var(--nimblyte-border) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 24px 24px;
  -webkit-mask-image: linear-gradient(180deg, #000000 0%, transparent 100%);
  mask-image: linear-gradient(180deg, #000000 0%, transparent 100%);
}

ytd-masthead #start::after {
  content: "NIMBLYTE";
  display: inline-flex;
  align-items: center;
  margin-inline-start: 10px;
  padding: 3px 10px;
  border-radius: var(--nimblyte-radius-pill);
  background: var(--nimblyte-accent-soft);
  border: 1px solid var(--nimblyte-border);
  color: var(--nimblyte-ink);
  font-family: var(--nimblyte-font-display);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
}

/* Type scale roles */
ytd-rich-item-renderer #video-title,
ytd-rich-item-renderer #video-title-link,
yt-lockup-view-model h3 {
  font-family: var(--nimblyte-font-display) !important;
  font-size: 15px !important;
  line-height: 1.35 !important;
  font-weight: 600 !important;
  letter-spacing: -0.015em !important;
}

ytd-watch-metadata #above-the-fold #title h1,
ytd-watch-metadata #above-the-fold #title yt-formatted-string {
  font-family: var(--nimblyte-font-display) !important;
  font-size: 20px !important;
  line-height: 1.3 !important;
  font-weight: 700 !important;
  letter-spacing: -0.02em !important;
}

ytd-app :where(#channel-name, #byline, #owner-name) {
  font-family: var(--nimblyte-font-sans) !important;
  font-size: 13px !important;
  line-height: 1.4 !important;
  font-weight: 500 !important;
}

ytd-app :where(#metadata-line, #metadata, #byline, #owner-sub-count) {
  font-family: var(--nimblyte-font-mono) !important;
  font-size: 12px !important;
  line-height: 1.4 !important;
  font-weight: 500 !important;
  font-variant-numeric: tabular-nums;
}

yt-chip-cloud-chip-renderer button.ytChipShapeChip,
yt-chip-cloud-chip-renderer [role="tab"] {
  min-height: 34px !important;
  padding-inline: 14px !important;
  font-family: var(--nimblyte-font-sans) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
}

yt-chip-cloud-chip-renderer button.ytChipShapeActive,
yt-chip-cloud-chip-renderer[selected] button.ytChipShapeChip,
yt-chip-cloud-chip-renderer[aria-selected="true"] button.ytChipShapeChip,
yt-chip-cloud-chip-renderer [aria-selected="true"] {
  background: var(--nimblyte-accent-soft) !important;
  border-color: var(--nimblyte-accent-primary) !important;
  color: var(--nimblyte-ink) !important;
  font-weight: 700 !important;
  box-shadow: inset 0 -2px 0 var(--nimblyte-accent-blush) !important;
}

yt-chip-cloud-chip-renderer button.ytChipShapeActive,
yt-chip-cloud-chip-renderer button.ytChipShapeActive *,
yt-chip-cloud-chip-renderer[selected] button.ytChipShapeChip,
yt-chip-cloud-chip-renderer[selected] button.ytChipShapeChip *,
yt-chip-cloud-chip-renderer[aria-selected="true"] button.ytChipShapeChip,
yt-chip-cloud-chip-renderer[aria-selected="true"] button.ytChipShapeChip *,
yt-chip-cloud-chip-renderer [aria-selected="true"],
yt-chip-cloud-chip-renderer [aria-selected="true"] * {
  color: var(--nimblyte-ink) !important;
}

ytd-guide-renderer #sections {
  background: var(--nimblyte-surface) !important;
  border: 1px solid var(--nimblyte-border) !important;
  border-radius: var(--nimblyte-radius-md) !important;
  box-shadow: none !important;
  margin: 8px 8px 14px 10px !important;
  padding: 6px !important;
}

ytd-guide-entry-renderer #endpoint,
ytd-guide-entry-renderer a#endpoint {
  min-height: 40px !important;
}

ytd-guide-entry-renderer[active] #endpoint,
ytd-guide-entry-renderer[active] a#endpoint {
  border: 1px solid var(--nimblyte-border) !important;
  border-left: 3px solid var(--nimblyte-accent-lavender) !important;
  font-weight: 700 !important;
}

ytd-rich-item-renderer > #content {
  padding: 10px !important;
  transition:
    background-color var(--nimblyte-motion-standard) var(--nimblyte-ease),
    box-shadow var(--nimblyte-motion-standard) var(--nimblyte-ease) !important;
}

ytd-rich-item-renderer:hover > #content {
  background: var(--nimblyte-surface-hover) !important;
  box-shadow: var(--nimblyte-shadow-floating) !important;
}

/* FLAG: Verify watch metadata, comments, playlist, and subscription selectors in saved YouTube HTML */
ytd-watch-metadata #description,
ytd-comments#comments,
ytd-playlist-panel-renderer {
  background: var(--nimblyte-surface) !important;
  border: 1px solid var(--nimblyte-border) !important;
  border-radius: var(--nimblyte-radius-md) !important;
}

ytd-app :where(
  ytd-subscribe-button-renderer button,
  ytd-subscribe-button-view-model button
) {
  min-height: 38px !important;
  padding-inline: 16px !important;
  background: var(--nimblyte-accent-primary) !important;
  color: var(--nimblyte-on-primary) !important;
  border: 1px solid var(--nimblyte-accent-primary) !important;
  border-radius: var(--nimblyte-radius-control) !important;
  box-shadow: var(--nimblyte-shadow-button) !important;
  font-weight: 700 !important;
}

ytd-app :where(
  ytd-subscribe-button-renderer button,
  ytd-subscribe-button-view-model button
):hover {
  background: var(--nimblyte-accent-primary-hover) !important;
  border-color: var(--nimblyte-accent-primary-hover) !important;
  color: var(--nimblyte-on-primary) !important;
}

ytd-app :where(
  ytd-subscribe-button-renderer button *,
  ytd-subscribe-button-view-model button *
) {
  color: var(--nimblyte-on-primary) !important;
}

ytd-watch-metadata #actions yt-button-shape button,
ytd-watch-metadata #actions yt-button-view-model button,
ytd-comments yt-button-shape button,
ytd-comments yt-button-view-model button,
ytd-comments ytd-button-renderer button,
ytd-comments #reply-button-end button,
ytd-comments #action-buttons button {
  min-height: 32px !important;
  padding-inline: 10px !important;
  border: 1px solid transparent !important;
  border-radius: var(--nimblyte-radius-sm) !important;
  background: transparent !important;
  color: var(--nimblyte-ink-muted) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
}

ytd-watch-metadata #actions yt-button-shape button:hover,
ytd-watch-metadata #actions yt-button-view-model button:hover,
ytd-comments yt-button-shape button:hover,
ytd-comments yt-button-view-model button:hover,
ytd-comments ytd-button-renderer button:hover,
ytd-comments #reply-button-end button:hover,
ytd-comments #action-buttons button:hover {
  background: var(--nimblyte-surface-hover) !important;
  border-color: var(--nimblyte-border) !important;
  color: var(--nimblyte-ink) !important;
}

ytd-comment-thread-renderer {
  border-bottom: 1px solid var(--nimblyte-border) !important;
  padding-block: 12px !important;
}

ytd-comment-view-model #content-text,
ytd-comment-renderer #content-text {
  line-height: 1.55 !important;
  font-size: 14px !important;
  color: var(--nimblyte-ink) !important;
}

ytd-comment-view-model #author-text,
ytd-comment-renderer #author-text {
  font-weight: 650 !important;
}

ytd-app :where(
  yt-button-shape button,
  yt-button-view-model button,
  ytd-button-renderer button,
  ytd-subscribe-button-renderer button,
  ytd-subscribe-button-view-model button,
  yt-searchbox input
):focus-visible {
  outline: 2px solid var(--nimblyte-accent-primary) !important;
  outline-offset: 2px !important;
  box-shadow: 0 0 0 4px var(--nimblyte-focus-ring) !important;
}

@media (prefers-reduced-motion: reduce) {
  ytd-app *, ytd-app *::before, ytd-app *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`,
  },
  BENTO: {
    label: "Bento Light",
    fontImport:
      '@import url("https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap");\n',
    tokens: {
      font: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
      headingFont: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
      monoFont: "ui-monospace, SFMono-Regular, monospace",
      scheme: "light",
      bg: "#eef1f5",
      bgImage: "linear-gradient(180deg, #f4f6f9 0%, #e9edf3 100%)",
      surface: "#ffffff",
      surfaceAlt: "#f5f7fa",
      ink: "#172033",
      muted: "#596579",
      link: "#2458c6",
      logo: "#172033",
      line: "#dfe5ee",
      hover: "#e8edf5",
      accent: "#e11d48",
      accentBlush: "#f2b5df",
      accentWarm: "#ffe66d",
      focusRing: "#2458c6",
      mastheadBg: "rgba(255,255,255,0.96)",
      mastheadBorder: "1px solid #dfe5ee",
      inputBg: "#f5f7fa",
      inputBorder: "1px solid #dfe5ee",
      chipBg: "#ffffff",
      chipBorder: "1px solid #dfe5ee",
      chipActiveBg: "#172033",
      chipActiveInk: "#ffffff",
      navActiveBg: "#e8efff",
      navActiveInk: "#1d459c",
      badgeBg: "rgba(23,32,51,0.94)",
      badgeInk: "#ffffff",
      radiusCard: "20px",
      radiusThumb: "14px",
      radiusPill: "999px",
      radiusNav: "14px",
      radiusPlayer: "20px",
      borderWidth: "1px",
      shadowCard: "0 4px 18px rgba(23,32,51,0.055)",
      shadowButton: "0 2px 8px rgba(23,32,51,0.10)",
      buttonRadius: "12px",
      headingWeight: "700",
      bodyWeight: "500",
      letterSpacing: "-0.01em",
    },
    overrides: `
ytd-guide-renderer #sections {
  border: 1px solid var(--sg-line) !important;
  border-radius: 20px !important;
  margin: 8px 10px 14px 12px !important;
  padding: 10px !important;
}
ytd-rich-item-renderer > #content {
  padding: 10px !important;
}
ytd-app :where(ytd-subscribe-button-renderer button, yt-subscribe-button-view-model button) {
  background: var(--sg-accent) !important;
  color: #ffffff !important;
  border: 1px solid var(--sg-accent) !important;
  box-shadow: var(--sg-shadow-button) !important;
}
ytd-app :where(ytd-subscribe-button-renderer button, yt-subscribe-button-view-model button):hover {
  background: #be123c !important;
  border-color: #be123c !important;
  color: #ffffff !important;
}
ytd-app :where(ytd-subscribe-button-renderer button *, yt-subscribe-button-view-model button *) {
  color: #ffffff !important;
}
`,
  },
  OLED_BLACK: {
    label: "OLED Black",
    fontImport:
      '@import url("https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap");\n',
    tokens: {
      font: '"Manrope", ui-sans-serif, system-ui, sans-serif',
      headingFont: '"Manrope", ui-sans-serif, system-ui, sans-serif',
      monoFont: "ui-monospace, SFMono-Regular, monospace",
      scheme: "dark",
      bg: "#050608",
      bgImage: "none",
      surface: "#101319",
      surfaceAlt: "#181d26",
      ink: "#f2f4f8",
      muted: "#a5adbb",
      link: "#8ab4ff",
      logo: "#ffffff",
      line: "#292f3a",
      hover: "#252c38",
      accent: "#ff4757",
      accentBlush: "#f2b5df",
      accentWarm: "#ffe66d",
      focusRing: "#8ab4ff",
      mastheadBg: "#050608",
      mastheadBorder: "1px solid #242a34",
      inputBg: "#101319",
      inputBorder: "1px solid #303744",
      chipBg: "#101319",
      chipBorder: "1px solid #303744",
      chipActiveBg: "#f2f4f8",
      chipActiveInk: "#101319",
      navActiveBg: "#242b37",
      navActiveInk: "#ffffff",
      badgeBg: "rgba(0,0,0,0.94)",
      badgeInk: "#ffffff",
      radiusCard: "14px",
      radiusThumb: "10px",
      radiusPill: "999px",
      radiusNav: "10px",
      radiusPlayer: "14px",
      borderWidth: "1px",
      shadowCard: "0 8px 26px rgba(0,0,0,0.28)",
      shadowButton: "none",
      buttonRadius: "10px",
      headingWeight: "800",
      bodyWeight: "500",
      letterSpacing: "-0.02em",
    },
    overrides: `
ytd-rich-item-renderer > #content {
  padding: 9px !important;
}
ytd-app :where(ytd-subscribe-button-renderer button, yt-subscribe-button-view-model button) {
  background: var(--sg-accent) !important;
  color: #ffffff !important;
  border: 1px solid var(--sg-accent) !important;
}
ytd-app :where(ytd-subscribe-button-renderer button, yt-subscribe-button-view-model button):hover {
  background: #e12d40 !important;
  border-color: #e12d40 !important;
  color: #ffffff !important;
}
ytd-app :where(ytd-subscribe-button-renderer button *, yt-subscribe-button-view-model button *) {
  color: #ffffff !important;
}
`,
  },
  MINIMAL_PAPER: {
    label: "Minimal Paper",
    fontImport:
      '@import url("https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,500;7..72,600;7..72,700&family=Nunito+Sans:wght@400;500;600;700&display=swap");\n',
    tokens: {
      font: '"Nunito Sans", ui-sans-serif, system-ui, sans-serif',
      headingFont: '"Literata", Georgia, serif',
      monoFont: "ui-monospace, SFMono-Regular, monospace",
      scheme: "light",
      bg: "#f2f0eb",
      bgImage: "none",
      surface: "#fffefa",
      surfaceAlt: "#f7f5f0",
      ink: "#262821",
      muted: "#686b61",
      link: "#315f8c",
      logo: "#262821",
      line: "#e7e3da",
      hover: "#eeece5",
      accent: "#b7473e",
      accentBlush: "#f2b5df",
      accentWarm: "#ffe66d",
      focusRing: "#315f8c",
      mastheadBg: "#fffefa",
      mastheadBorder: "1px solid #e7e3da",
      inputBg: "#f7f5f0",
      inputBorder: "1px solid #e7e3da",
      chipBg: "#fffefa",
      chipBorder: "1px solid #e7e3da",
      chipActiveBg: "#262821",
      chipActiveInk: "#ffffff",
      navActiveBg: "#eeece5",
      navActiveInk: "#262821",
      badgeBg: "rgba(38,40,33,0.92)",
      badgeInk: "#ffffff",
      radiusCard: "10px",
      radiusThumb: "8px",
      radiusPill: "999px",
      radiusNav: "8px",
      radiusPlayer: "12px",
      borderWidth: "1px",
      shadowCard: "0 2px 10px rgba(38,40,33,0.035)",
      shadowButton: "none",
      buttonRadius: "8px",
      headingWeight: "600",
      bodyWeight: "500",
      letterSpacing: "0",
    },
    overrides: `
ytd-rich-item-renderer > #content {
  padding: 10px !important;
}
ytd-app :where(ytd-subscribe-button-renderer button, yt-subscribe-button-view-model button) {
  background: var(--sg-ink) !important;
  color: #ffffff !important;
  border: 1px solid var(--sg-ink) !important;
}
ytd-app :where(ytd-subscribe-button-renderer button, yt-subscribe-button-view-model button):hover {
  background: #44483d !important;
  border-color: #44483d !important;
  color: #ffffff !important;
}
ytd-app :where(ytd-subscribe-button-renderer button *, yt-subscribe-button-view-model button *) {
  color: #ffffff !important;
}
`,
  },
};

export const YOUTUBE_THEME_LABELS: Record<ThemedPreset, string> = {
  NIMBLYTE: THEMES.NIMBLYTE.label,
  BENTO: THEMES.BENTO.label,
  OLED_BLACK: THEMES.OLED_BLACK.label,
  MINIMAL_PAPER: THEMES.MINIMAL_PAPER.label,
};

function buildDistractionCss(studio: YouTubeStudioConfig): string {
  const selectorsToHide: string[] = [];
  (
    Object.keys(DISTRACTION_SELECTORS) as Array<
      keyof typeof DISTRACTION_SELECTORS
    >
  ).forEach((key) => {
    if (studio[key]) {
      selectorsToHide.push(...DISTRACTION_SELECTORS[key]);
    }
  });

  const blocks: string[] = [];

  if (studio.hideTopHeader) {
    blocks.push(`
#page-manager,
ytd-page-manager,
ytd-app[masthead-hidden] #page-manager {
  margin-top: 0 !important;
  padding-top: 0 !important;
  --ytd-toolbar-height: 0px !important;
}

ytd-watch-flexy #player-theater-container,
ytd-watch-flexy #player-container-outer,
ytd-watch-flexy #ytd-player {
  margin-top: 0 !important;
  padding-top: 0 !important;
}

ytd-watch-flexy:not([theater]) #player-container-outer #movie_player,
ytd-watch-flexy:not([theater]) #ytd-player {
  min-height: 440px !important;
}
`);
  }

  if (selectorsToHide.length > 0) {
    blocks.push(
      `${selectorsToHide.join(",\n")} {\n  display: none !important;\n}\n`,
    );
  }

  return blocks.join("\n");
}

export function buildYouTubeStudioCss(studio: YouTubeStudioConfig): string {
  const distractionCss = buildDistractionCss(studio);
  const preset = studio.themePreset as PresetKey;
  const theme =
    preset === "DEFAULT" ? undefined : THEMES[preset as ThemedPreset];

  if (!theme) {
    return distractionCss.trim();
  }

  return [
    theme.fontImport,
    tokensToCss(theme.tokens),
    distractionCss,
    SHARED_LAYERS,
    theme.overrides,
    PROTECTED_PLAYER_RESET,
  ]
    .join("\n")
    .trim();
}

export const buildYouTubeFocusCss = buildYouTubeStudioCss;
