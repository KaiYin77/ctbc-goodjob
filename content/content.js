/**
 * content.js — isolated world content script
 * 1. Injects interceptor.js into page world (for form filling)
 * 2. On result page: directly reads DOM and saves to storage
 * 3. Handles FILL_FORM from popup
 */

// ── Inject page-world script (needed for form filling) ────────────────────────
(function injectInterceptor() {
  console.log('[CTBC] content.js running, injecting interceptor.js...');
  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('content/interceptor.js');
  script.onload = () => { console.log('[CTBC] interceptor.js injected OK'); script.remove(); };
  script.onerror = (e) => console.error('[CTBC] interceptor.js injection FAILED', e);
  (document.head || document.documentElement).appendChild(script);
})();

// ── Save result when API interceptor posts it ─────────────────────────────────
window.addEventListener('message', async (event) => {
  if (event.source !== window) return;
  if (event.data?.type !== 'CTBC_RESULT_SCRAPED') return;
  let formData = event.data.formData;
  if (!formData) {
    const stored = await chrome.storage.local.get('pendingFormData');
    formData = stored.pendingFormData || null;
  }
  await chrome.storage.local.remove('pendingFormData');
  console.log('[CTBC] CTBC_RESULT_SCRAPED received', event.data.result);
  await saveResult(formData, event.data.result);
});

// ── DOM polling fallback (values set by jQuery after API calls) ───────────────
(function autoScrapeResult() {
  async function pollAndSave() {
    const { pendingFormData } = await chrome.storage.local.get('pendingFormData');
    console.log('[CTBC] pollAndSave — pendingFormData:', !!pendingFormData, 'url:', location.href);
    if (!pendingFormData) return;

    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      // Check if API interception already saved it
      const { pendingFormData: still } = await chrome.storage.local.get('pendingFormData');
      if (!still) { console.log('[CTBC] pendingFormData cleared (API path saved it)'); return; }

      const unitPrice   = document.getElementById('EstimatedUnitPrice')?.textContent?.trim()     || null;
      const housePrice  = document.getElementById('EstimatedHousePrice')?.textContent?.trim()    || null;
      const ctbcRatio   = document.getElementById('EstimatedPercent')?.textContent?.trim()       || null;
      const marketRatio = document.getElementById('EstimatedMarketPercent')?.textContent?.trim() || null;
      console.log('[CTBC] poll:', { unitPrice, housePrice, ctbcRatio, marketRatio });

      const nonZero = (v) => v && v !== '0' && v !== '0%' && !v.match(/^最高0/);
      if (nonZero(unitPrice) || nonZero(housePrice)) {
        await chrome.storage.local.remove('pendingFormData');
        const result = { unitPrice, housePrice, ctbcLoanRatio: ctbcRatio, marketLoanRatio: marketRatio, scrapedAt: new Date().toISOString() };
        await saveResult(pendingFormData, result);
        return;
      }
      await new Promise(r => setTimeout(r, 500));
    }
    console.log('[CTBC] poll timed out — no result found');
  }

  // Only poll on the result page (estimated-map.html), not on the form page
  if (location.href.includes('estimated-map')) {
    if (document.readyState !== 'loading') {
      pollAndSave();
    } else {
      document.addEventListener('DOMContentLoaded', pollAndSave);
    }
  }
})();

async function saveResult(formData, result) {
  const { valuationResults = [] } = await chrome.storage.local.get('valuationResults');
  valuationResults.unshift({ id: crypto.randomUUID(), savedAt: new Date().toISOString(), formData, result });
  if (valuationResults.length > 100) valuationResults.splice(100);
  await chrome.storage.local.set({ valuationResults });
  console.log('[CTBC] Result saved:', result);
}

// ── Handle messages from popup ─────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'FILL_FORM') {
    // Save formData to storage so it survives page navigation to the result page
    chrome.storage.local.set({ pendingFormData: message.data });
    sendResponse({ ok: true, status: 'started' });
    window.postMessage({ type: 'CTBC_DO_FILL', data: message.data }, '*');
    return false;
  }
  if (message.type === 'PING') {
    sendResponse({ ok: true });
    return false;
  }
});
