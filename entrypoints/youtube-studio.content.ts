import { browser } from "wxt/browser";
import type {
  VideoBookmark,
  YouTubeStudioConfig,
  YouTubeThemePreset,
} from "../types/extension";
import {
  getExtensionState,
  STORAGE_KEY,
  updateExtensionState,
} from "../utils/storage";
import {
  buildYouTubeFocusCss,
  YOUTUBE_STYLE_ELEMENT_ID,
} from "../utils/youtube-styles";

const BOOKMARK_PANEL_ID = "study-guard-yt-sequence-panel";
const BOOKMARK_PANEL_STYLE_ID = "study-guard-yt-sequence-css";

interface PanelThemeStyle {
  bg: string;
  surface: string;
  surfaceHover: string;
  border: string;
  ink: string;
  muted: string;
  accentBg: string;
  accentInk: string;
  badgeBg: string;
  badgeInk: string;
  dangerInk: string;
  dangerHoverBg: string;
  radius: string;
  itemRadius: string;
  shadow: string;
  font: string;
  headingFont: string;
  extraCss: string;
}

const PANEL_THEMES: Record<YouTubeThemePreset, PanelThemeStyle> = {
  DEFAULT: {
    bg: "#ffffff",
    surface: "#f8f9fa",
    surfaceHover: "#f1f3f5",
    border: "1px solid #e5e7eb",
    ink: "#0f0f0f",
    muted: "#606060",
    accentBg: "#0f0f0f",
    accentInk: "#ffffff",
    badgeBg: "#eef2ff",
    badgeInk: "#1d4ed8",
    dangerInk: "#b91c1c",
    dangerHoverBg: "#fee2e2",
    radius: "14px",
    itemRadius: "10px",
    shadow: "none",
    font: 'Roboto, "Inter", ui-sans-serif, system-ui, sans-serif',
    headingFont: 'Roboto, "Inter", ui-sans-serif, system-ui, sans-serif',
    extraCss: "",
  },
  NIMBLYTE: {
    bg: "var(--nimblyte-surface, #fcfdff)",
    surface: "var(--nimblyte-surface-subtle, #f6f3ff)",
    surfaceHover: "var(--nimblyte-surface-hover, #e1f0fb)",
    border: "1px solid var(--nimblyte-border, #dce5f5)",
    ink: "var(--nimblyte-ink, #1e2b55)",
    muted: "var(--nimblyte-ink-muted, #4a5b87)",
    accentBg: "var(--nimblyte-accent-primary, #326fa7)",
    accentInk: "var(--nimblyte-on-primary, #fcfdff)",
    badgeBg: "var(--nimblyte-accent-soft, #ece7ff)",
    badgeInk: "var(--nimblyte-ink, #1e2b55)",
    dangerInk: "#9f1239",
    dangerHoverBg: "#ffe4e6",
    radius: "var(--nimblyte-radius-md, 16px)",
    itemRadius: "var(--nimblyte-radius-sm, 10px)",
    shadow: "var(--nimblyte-shadow-card, 0 8px 24px rgba(30, 43, 85, 0.08))",
    font: 'var(--nimblyte-font-sans, "Inter", ui-sans-serif, system-ui, sans-serif)',
    headingFont:
      'var(--nimblyte-font-display, "Space Grotesk", ui-sans-serif, system-ui, sans-serif)',
    extraCss: `
      #${BOOKMARK_PANEL_ID} .sg-seq-time,
      #${BOOKMARK_PANEL_ID} .sg-seq-index {
        font-family: var(--nimblyte-font-mono, "JetBrains Mono", ui-monospace, SFMono-Regular, monospace);
      }
      #${BOOKMARK_PANEL_ID} .sg-seq-count {
        box-shadow: inset 0 -2px 0 var(--nimblyte-accent-warm, #ffe66d);
      }
      #${BOOKMARK_PANEL_ID} .sg-seq-item:hover {
        transform: none;
        box-shadow: none;
      }
      #${BOOKMARK_PANEL_ID} :is(button, input):focus-visible {
        outline: 2px solid var(--nimblyte-accent-primary, #326fa7);
        outline-offset: 2px;
      }
    `,
  },
  BENTO: {
    bg: "#ffffff",
    surface: "#f5f7fa",
    surfaceHover: "#e8efff",
    border: "1px solid #dfe5ee",
    ink: "#172033",
    muted: "#596579",
    accentBg: "#2458c6",
    accentInk: "#ffffff",
    badgeBg: "#e8efff",
    badgeInk: "#1d459c",
    dangerInk: "#be123c",
    dangerHoverBg: "#ffe4e6",
    radius: "20px",
    itemRadius: "14px",
    shadow: "0 6px 20px rgba(23, 32, 51, 0.06)",
    font: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    headingFont: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    extraCss: `
      #${BOOKMARK_PANEL_ID} .sg-seq-list {
        display: grid !important;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)) !important;
        gap: 8px !important;
      }
    `,
  },
  OLED_BLACK: {
    bg: "#0b0d12",
    surface: "#12161f",
    surfaceHover: "#1c2230",
    border: "1px solid #262d3d",
    ink: "#f2f4f8",
    muted: "#9aa3b2",
    accentBg: "#ff4757",
    accentInk: "#ffffff",
    badgeBg: "#1d2433",
    badgeInk: "#8ab4ff",
    dangerInk: "#fca5a5",
    dangerHoverBg: "#450a0a",
    radius: "14px",
    itemRadius: "10px",
    shadow: "0 8px 24px rgba(0, 0, 0, 0.45)",
    font: '"Manrope", ui-sans-serif, system-ui, sans-serif',
    headingFont: '"Manrope", ui-sans-serif, system-ui, sans-serif',
    extraCss: "",
  },
  MINIMAL_PAPER: {
    bg: "#fffefa",
    surface: "#f7f5f0",
    surfaceHover: "#eeece5",
    border: "1px solid #e2ddd2",
    ink: "#262821",
    muted: "#686b61",
    accentBg: "#262821",
    accentInk: "#ffffff",
    badgeBg: "#eeece5",
    badgeInk: "#315f8c",
    radius: "12px",
    itemRadius: "8px",
    shadow: "0 2px 10px rgba(38, 40, 33, 0.04)",
    font: '"Nunito Sans", ui-sans-serif, system-ui, sans-serif',
    headingFont: '"Literata", Georgia, serif',
    dangerInk: "#9f1239",
    dangerHoverBg: "#ffe4e6",
    extraCss: `
      #${BOOKMARK_PANEL_ID} .sg-seq-item {
        border-bottom: 1px solid #e7e3da !important;
      }
    `,
  },
};

function createIconSvg(paths: string[]): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  for (const d of paths) {
    const pathEl = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path",
    );
    pathEl.setAttribute("d", d);
    svg.appendChild(pathEl);
  }
  return svg;
}

function createEditIcon(): SVGSVGElement {
  return createIconSvg([
    "M12 20h9",
    "M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z",
  ]);
}

function createDeleteIcon(): SVGSVGElement {
  return createIconSvg([
    "M3 6h18",
    "M8 6V4h8v2",
    "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6",
    "M10 11v6",
    "M14 11v6",
  ]);
}

function createChevronIcon(collapsed: boolean): SVGSVGElement {
  return createIconSvg(collapsed ? ["M9 18l6-6-6-6"] : ["M6 9l6 6 6-6"]);
}

function syncStyleTag(config: YouTubeStudioConfig): void {
  const css = buildYouTubeFocusCss(config);
  let styleEl = document.getElementById(
    YOUTUBE_STYLE_ELEMENT_ID,
  ) as HTMLStyleElement | null;

  if (!css.trim()) {
    styleEl?.remove();
    return;
  }

  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = YOUTUBE_STYLE_ELEMENT_ID;
    (document.head || document.documentElement).appendChild(styleEl);
  }

  if (styleEl.textContent !== css) {
    styleEl.textContent = css;
  }

  if (config.disableAutoplay) {
    const autoplayBtn = document.querySelector<HTMLElement>(
      ".ytp-autonav-toggle-button[aria-checked='true']",
    );
    autoplayBtn?.click();
  }
}

function syncPanelStyleTag(preset: YouTubeThemePreset): void {
  const t = PANEL_THEMES[preset] ?? PANEL_THEMES.DEFAULT;
  const css = `
    #${BOOKMARK_PANEL_ID} {
      margin: 14px 0 16px 0;
      padding: 14px 16px;
      background: ${t.bg};
      color: ${t.ink};
      border: ${t.border};
      border-radius: ${t.radius};
      box-shadow: ${t.shadow};
      font-family: ${t.font};
      box-sizing: border-box;
      width: 100%;
    }
    #${BOOKMARK_PANEL_ID} * {
      box-sizing: border-box;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: ${t.border};
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-title-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-title {
      margin: 0;
      font-family: ${t.headingFont};
      font-size: 14px;
      font-weight: 700;
      color: ${t.ink};
      line-height: 1.3;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-count {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: ${t.badgeBg};
      color: ${t.badgeInk};
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-toggle-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 26px;
      padding: 0 9px;
      border-radius: 8px;
      border: ${t.border};
      background: ${t.surface};
      color: ${t.ink};
      font-family: ${t.font};
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-toggle-btn:hover {
      background: ${t.surfaceHover};
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-add-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
    }
    #${BOOKMARK_PANEL_ID}.is-collapsed .sg-seq-add-row {
      margin-bottom: 0;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-note-input {
      flex: 1;
      min-width: 0;
      height: 34px;
      padding: 0 10px;
      border-radius: ${t.itemRadius};
      border: ${t.border};
      background: ${t.surface};
      color: ${t.ink};
      font-family: ${t.font};
      font-size: 12px;
      outline: none;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-note-input::placeholder {
      color: ${t.muted};
      opacity: 1;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-add-btn {
      height: 34px;
      padding: 0 12px;
      border-radius: ${t.itemRadius};
      border: ${t.border};
      background: ${t.accentBg};
      color: ${t.accentInk};
      font-family: ${t.font};
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-add-btn:hover {
      opacity: 0.92;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-item {
      position: relative;
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 8px 10px;
      background: ${t.surface};
      color: ${t.ink};
      border: ${t.border};
      border-radius: ${t.itemRadius};
      text-align: left;
      cursor: pointer;
      transition: background-color 140ms ease, transform 140ms ease, box-shadow 140ms ease;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-item:hover {
      background: ${t.surfaceHover};
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-index {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 24px;
      height: 24px;
      padding: 0 6px;
      border-radius: 999px;
      background: ${t.accentBg};
      color: ${t.accentInk};
      font-size: 11px;
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      flex-shrink: 0;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-time {
      display: inline-flex;
      align-items: center;
      padding: 2px 7px;
      border-radius: 6px;
      background: ${t.badgeBg};
      color: ${t.badgeInk};
      font-size: 11px;
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      flex-shrink: 0;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-note {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 500;
      color: ${t.ink};
      line-height: 1.4;
      word-break: break-word;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-actions {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 120ms ease;
      flex-shrink: 0;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-item:hover .sg-seq-actions,
    #${BOOKMARK_PANEL_ID} .sg-seq-item:focus-within .sg-seq-actions,
    #${BOOKMARK_PANEL_ID} .sg-seq-item.is-editing .sg-seq-actions {
      opacity: 1;
      pointer-events: auto;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border-radius: 7px;
      border: ${t.border};
      background: ${t.bg};
      color: ${t.ink};
      cursor: pointer;
      font-family: ${t.font};
      font-size: 11px;
      font-weight: 700;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-icon-btn:hover {
      background: ${t.surfaceHover};
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-icon-btn.is-delete {
      color: ${t.dangerInk};
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-icon-btn.is-delete:hover {
      background: ${t.dangerHoverBg};
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-edit-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: 1;
      min-width: 0;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-edit-input {
      flex: 1;
      min-width: 0;
      height: 28px;
      padding: 0 8px;
      border-radius: 7px;
      border: ${t.border};
      background: ${t.bg};
      color: ${t.ink};
      font-family: ${t.font};
      font-size: 12px;
      outline: none;
    }
    #${BOOKMARK_PANEL_ID} .sg-seq-empty {
      margin: 0;
      font-size: 12px;
      color: ${t.muted};
      padding: 4px 2px;
    }
    ${t.extraCss}
  `;

  let styleEl = document.getElementById(
    BOOKMARK_PANEL_STYLE_ID,
  ) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = BOOKMARK_PANEL_STYLE_ID;
    (document.head || document.documentElement).appendChild(styleEl);
  }
  if (styleEl.textContent !== css) {
    styleEl.textContent = css;
  }
}

function formatSeconds(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function normalizeComparableUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const v = parsed.searchParams.get("v");
    if (host.includes("youtube.com") && v) {
      return `https://www.youtube.com/watch?v=${v}`;
    }
    parsed.searchParams.delete("t");
    return `${host}${parsed.pathname}${parsed.search}`.toLowerCase();
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

function getCurrentVideoId(): string {
  try {
    return new URL(window.location.href).searchParams.get("v") || "";
  } catch {
    return "";
  }
}

function getSequenceBookmarksForCurrentPage(
  allBookmarks: VideoBookmark[],
): VideoBookmark[] {
  const currentVideoId = getCurrentVideoId();
  const currentComparableUrl = normalizeComparableUrl(window.location.href);

  const matched = allBookmarks.filter((bm) => {
    if (currentVideoId && bm.videoId) {
      return bm.videoId === currentVideoId;
    }
    return normalizeComparableUrl(bm.url) === currentComparableUrl;
  });

  return [...matched].sort((a, b) => {
    if (a.timestampSeconds !== b.timestampSeconds) {
      return a.timestampSeconds - b.timestampSeconds;
    }
    return a.createdAt - b.createdAt;
  });
}

function seekToBookmarkSeconds(seconds: number): void {
  const targetSec = Math.max(0, seconds);
  const video = document.querySelector<HTMLVideoElement>("video");
  if (video) {
    video.currentTime = targetSec;
    void video.play().catch(() => {
      // Ignore autoplay restrictions if already paused by user.
    });
    return;
  }

  try {
    const urlObj = new URL(window.location.href);
    urlObj.searchParams.set("t", `${targetSec}s`);
    window.location.href = urlObj.toString();
  } catch {
    // Ignore invalid URL.
  }
}

function findBelowVideoContainer(): HTMLElement | null {
  if (!window.location.pathname.startsWith("/watch")) {
    return null;
  }
  return (
    document.querySelector<HTMLElement>("ytd-watch-flexy #primary #below") ||
    document.querySelector<HTMLElement>("ytd-watch-flexy #below") ||
    document.querySelector<HTMLElement>("ytd-watch-flexy #primary")
  );
}

async function addBookmarkAtCurrentVideoTime(
  noteInputValue: string,
): Promise<void> {
  const video = document.querySelector<HTMLVideoElement>("video");
  const currentSec =
    video && Number.isFinite(video.currentTime)
      ? Math.max(0, Math.floor(video.currentTime))
      : 0;

  const urlObj = new URL(window.location.href);
  const videoId = urlObj.searchParams.get("v") || "";
  const rawTitle =
    document.querySelector("h1.ytd-watch-metadata yt-formatted-string")
      ?.textContent || document.title.replace(/\s*-\s*YouTube$/i, "");

  const newBookmark: VideoBookmark = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    videoId,
    title: rawTitle.trim() || window.location.href,
    url: window.location.href,
    thumbnailUrl: videoId
      ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
      : "",
    timestampLabel: formatSeconds(currentSec),
    timestampSeconds: currentSec,
    note: noteInputValue.trim(),
    favorite: false,
    createdAt: Date.now(),
  };

  await updateExtensionState((current) => ({
    ...current,
    bookmarks: [newBookmark, ...current.bookmarks],
  }));
}

async function updateBookmarkNote(id: string, nextNote: string): Promise<void> {
  const cleaned = nextNote.trim();
  await updateExtensionState((current) => ({
    ...current,
    bookmarks: current.bookmarks.map((bm) =>
      bm.id === id ? { ...bm, note: cleaned } : bm,
    ),
  }));
}

async function deleteBookmarkById(id: string): Promise<void> {
  await updateExtensionState((current) => ({
    ...current,
    bookmarks: current.bookmarks.filter((bm) => bm.id !== id),
  }));
}

export default defineContentScript({
  matches: ["*://*.youtube.com/*"],
  runAt: "document_start",
  main() {
    let latestConfig: YouTubeStudioConfig | null = null;
    let latestBookmarks: VideoBookmark[] = [];
    let isBookmarksListCollapsed = false;
    let editingBookmarkId: string | null = null;
    let editingDraftNote = "";

    const renderSequencePanel = (
      bookmarks: VideoBookmark[],
      preset: YouTubeThemePreset,
    ): void => {
      const existingPanel = document.getElementById(BOOKMARK_PANEL_ID);

      if (!window.location.pathname.startsWith("/watch")) {
        existingPanel?.remove();
        return;
      }

      const container = findBelowVideoContainer();
      if (!container) {
        existingPanel?.remove();
        return;
      }

      syncPanelStyleTag(preset);

      const matchedBookmarks = getSequenceBookmarksForCurrentPage(bookmarks);

      let panel = existingPanel as HTMLElement | null;
      if (!panel) {
        panel = document.createElement("section");
        panel.id = BOOKMARK_PANEL_ID;
        panel.setAttribute("aria-label", "Video Bookmark Sequence");
      }

      panel.classList.toggle("is-collapsed", isBookmarksListCollapsed);

      if (
        panel.parentElement !== container ||
        container.firstElementChild !== panel
      ) {
        container.prepend(panel);
      }

      panel.replaceChildren();

      const header = document.createElement("div");
      header.className = "sg-seq-header";

      const titleWrap = document.createElement("div");
      titleWrap.className = "sg-seq-title-wrap";

      const heading = document.createElement("h3");
      heading.className = "sg-seq-title";
      heading.textContent = "Video Sequence";

      const countBadge = document.createElement("span");
      countBadge.className = "sg-seq-count";
      countBadge.textContent = `${matchedBookmarks.length}`;

      titleWrap.append(heading, countBadge);

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "sg-seq-toggle-btn";
      toggleBtn.setAttribute(
        "aria-expanded",
        String(!isBookmarksListCollapsed),
      );
      toggleBtn.title = isBookmarksListCollapsed
        ? "Expand bookmarks"
        : "Collapse bookmarks";

      const toggleLabel = document.createElement("span");
      toggleLabel.textContent = isBookmarksListCollapsed ? "Expand" : "Close";

      toggleBtn.append(
        createChevronIcon(isBookmarksListCollapsed),
        toggleLabel,
      );
      toggleBtn.addEventListener("click", () => {
        isBookmarksListCollapsed = !isBookmarksListCollapsed;
        if (isBookmarksListCollapsed) {
          editingBookmarkId = null;
          editingDraftNote = "";
        }
        if (latestConfig) {
          renderSequencePanel(latestBookmarks, latestConfig.themePreset);
        }
      });

      header.append(titleWrap, toggleBtn);
      panel.appendChild(header);

      const addRow = document.createElement("div");
      addRow.className = "sg-seq-add-row";

      const noteInput = document.createElement("input");
      noteInput.type = "text";
      noteInput.className = "sg-seq-note-input";
      noteInput.placeholder = "Add a note for this moment...";

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "sg-seq-add-btn";
      addBtn.textContent = "Add Bookmark";

      const triggerAdd = () => {
        const noteValue = noteInput.value;
        noteInput.value = "";
        void addBookmarkAtCurrentVideoTime(noteValue);
      };

      noteInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          triggerAdd();
        }
      });

      addBtn.addEventListener("click", triggerAdd);

      addRow.append(noteInput, addBtn);
      panel.appendChild(addRow);

      if (isBookmarksListCollapsed) {
        return;
      }

      if (matchedBookmarks.length === 0) {
        const emptyMsg = document.createElement("p");
        emptyMsg.className = "sg-seq-empty";
        emptyMsg.textContent =
          "No bookmarks saved for this video yet. Click Add Bookmark above to save this moment.";
        panel.appendChild(emptyMsg);
        return;
      }

      const list = document.createElement("div");
      list.className = "sg-seq-list";

      matchedBookmarks.forEach((bm, idx) => {
        const isEditing = editingBookmarkId === bm.id;

        const rowDiv = document.createElement("div");
        rowDiv.className = isEditing ? "sg-seq-item is-editing" : "sg-seq-item";
        if (!isEditing) {
          rowDiv.title = `Jump to ${bm.timestampLabel}`;
          rowDiv.addEventListener("click", () => {
            seekToBookmarkSeconds(bm.timestampSeconds);
          });
        }

        const seqNum = document.createElement("span");
        seqNum.className = "sg-seq-index";
        seqNum.textContent = `#${idx + 1}`;

        const timePill = document.createElement("span");
        timePill.className = "sg-seq-time";
        timePill.textContent =
          bm.timestampLabel || formatSeconds(bm.timestampSeconds);

        rowDiv.append(seqNum, timePill);

        if (isEditing) {
          const editWrap = document.createElement("div");
          editWrap.className = "sg-seq-edit-wrap";
          editWrap.addEventListener("click", (event) =>
            event.stopPropagation(),
          );

          const editInput = document.createElement("input");
          editInput.type = "text";
          editInput.className = "sg-seq-edit-input";
          editInput.value = editingDraftNote;
          editInput.placeholder = "Edit bookmark note...";
          editInput.addEventListener("input", () => {
            editingDraftNote = editInput.value;
          });

          const commitEdit = () => {
            const targetId = bm.id;
            const nextVal = editingDraftNote;
            editingBookmarkId = null;
            editingDraftNote = "";
            void updateBookmarkNote(targetId, nextVal);
          };

          const cancelEdit = () => {
            editingBookmarkId = null;
            editingDraftNote = "";
            if (latestConfig) {
              renderSequencePanel(latestBookmarks, latestConfig.themePreset);
            }
          };

          editInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitEdit();
            } else if (event.key === "Escape") {
              event.preventDefault();
              cancelEdit();
            }
          });

          const saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "sg-seq-icon-btn";
          saveBtn.textContent = "Save";
          saveBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            commitEdit();
          });

          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "sg-seq-icon-btn";
          cancelBtn.textContent = "×";
          cancelBtn.title = "Cancel edit";
          cancelBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            cancelEdit();
          });

          editWrap.append(editInput, saveBtn, cancelBtn);
          rowDiv.appendChild(editWrap);

          requestAnimationFrame(() => {
            editInput.focus();
          });
        } else {
          const noteText = document.createElement("span");
          noteText.className = "sg-seq-note";
          noteText.textContent = bm.note || bm.title || "Saved moment";

          const actionsWrap = document.createElement("div");
          actionsWrap.className = "sg-seq-actions";
          actionsWrap.addEventListener("click", (event) =>
            event.stopPropagation(),
          );

          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "sg-seq-icon-btn";
          editBtn.title = "Edit note";
          editBtn.setAttribute("aria-label", "Edit note");
          editBtn.appendChild(createEditIcon());
          editBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            editingBookmarkId = bm.id;
            editingDraftNote = bm.note;
            if (latestConfig) {
              renderSequencePanel(latestBookmarks, latestConfig.themePreset);
            }
          });

          const deleteBtn = document.createElement("button");
          deleteBtn.type = "button";
          deleteBtn.className = "sg-seq-icon-btn is-delete";
          deleteBtn.title = "Delete bookmark";
          deleteBtn.setAttribute("aria-label", "Delete bookmark");
          deleteBtn.appendChild(createDeleteIcon());
          deleteBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            if (editingBookmarkId === bm.id) {
              editingBookmarkId = null;
              editingDraftNote = "";
            }
            void deleteBookmarkById(bm.id);
          });

          actionsWrap.append(editBtn, deleteBtn);
          rowDiv.append(noteText, actionsWrap);
        }

        list.appendChild(rowDiv);
      });

      panel.appendChild(list);
    };

    const applyLatest = async () => {
      const state = await getExtensionState();
      latestConfig = state.youtubeStudio;
      latestBookmarks = state.bookmarks;
      syncStyleTag(latestConfig);
      renderSequencePanel(latestBookmarks, latestConfig.themePreset);
    };

    void applyLatest();

    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local" || !changes[STORAGE_KEY]) return;
      void applyLatest();
    });

    window.addEventListener("yt-navigate-finish", () => {
      if (latestConfig) {
        syncStyleTag(latestConfig);
        renderSequencePanel(latestBookmarks, latestConfig.themePreset);
      } else {
        void applyLatest();
      }
    });

    const observer = new MutationObserver(() => {
      if (!latestConfig) return;
      syncStyleTag(latestConfig);
      if (
        window.location.pathname.startsWith("/watch") &&
        !document.getElementById(BOOKMARK_PANEL_ID)
      ) {
        renderSequencePanel(latestBookmarks, latestConfig.themePreset);
      }
    });

    const startObserver = () => {
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
    };

    if (document.documentElement) {
      startObserver();
    } else {
      window.addEventListener("DOMContentLoaded", startObserver, {
        once: true,
      });
    }

    browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type !== "GET_YT_BOOKMARK_SNAPSHOT") return;

      const video = document.querySelector<HTMLVideoElement>("video");
      const currentSec =
        video && Number.isFinite(video.currentTime) ? video.currentTime : 0;
      const urlObj = new URL(window.location.href);
      const videoId = urlObj.searchParams.get("v") || "";
      const rawTitle =
        document.querySelector("h1.ytd-watch-metadata yt-formatted-string")
          ?.textContent || document.title.replace(/\s*-\s*YouTube$/i, "");

      sendResponse({
        title: rawTitle.trim(),
        url: window.location.href,
        thumbnailUrl: videoId
          ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
          : "",
        timestampLabel: formatSeconds(currentSec),
      });
      return true;
    });
  },
});
