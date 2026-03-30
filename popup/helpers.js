export const CTBC_URL = 'https://www.ctbcbank.com/content/dam/minisite/long/loan/ctbc-mortgage/index.html';

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function sendToTab(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
}

/** Ping the content script; inject if not responding, then retry. */
export async function ensureContentScript(tabId) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await sendToTab(tabId, { type: 'PING' });
      return true;
    } catch {
      if (attempt === 0) {
        try {
          await chrome.scripting.executeScript({
            target: { tabId },
            files: ['content/content.js'],
          });
        } catch {
          // may already be injected or page not ready — keep retrying
        }
      }
      await sleep(600 * (attempt + 1));
    }
  }
  return false;
}

export function waitForTabLoad(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.onUpdated.addListener(function listener(id, info) {
      if (id === tabId && info.status === 'complete') {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    });
  });
}
