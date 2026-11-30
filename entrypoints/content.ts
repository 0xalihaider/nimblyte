import { browser } from "wxt/browser";
import {
  hasActiveTemporaryUnlock,
  isHostnameBlocked,
  normalizeHostname,
} from "../utils/blocking";
import { evaluateFocusSchedule } from "../utils/schedule";
import { STORAGE_KEY, getExtensionState } from "../utils/storage";

function pauseAllMediaElements(): void {
  const mediaElements =
    document.querySelectorAll<HTMLMediaElement>("video, audio");
  for (const media of mediaElements) {
    try {
      if (!media.paused) {
        media.pause();
      }
      media.muted = true;
    } catch {
      // Ignore media blocked by browser rules.
    }
  }
}

async function checkAndPauseBlockedPage(): Promise<void> {
  const hostname = normalizeHostname(window.location.href);
  if (!hostname) {
    return;
  }

  const state = await getExtensionState();
  const schedule = evaluateFocusSchedule(state.focusConfig);
  if (!schedule.isWithinWindow) {
    return;
  }

  if (hasActiveTemporaryUnlock(hostname, state.blocking.temporaryUnlocks)) {
    return;
  }

  if (isHostnameBlocked(hostname, state.blocking.manualBlocklist)) {
    pauseAllMediaElements();
  }
}

export default defineContentScript({
  matches: ["http://*/*", "https://*/*"],
  runAt: "document_idle",
  main() {
    void checkAndPauseBlockedPage();

    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local" && changes[STORAGE_KEY]) {
        void checkAndPauseBlockedPage();
      }
    });
  },
});
