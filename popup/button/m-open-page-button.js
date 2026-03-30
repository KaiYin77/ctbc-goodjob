import { CTBC_URL } from '../helpers.js';

export function init() {
  document.getElementById('openPageBtn')?.addEventListener('click', () => {
    chrome.tabs.create({ url: CTBC_URL });
  });
}
