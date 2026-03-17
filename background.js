/**
 * background.js — service worker
 * Handles storage of valuation results and district/area data caching.
 */

const PRELOGIN_ENDPOINT = 'https://www.ctbcbank.com/IB/api/adapters/IB_Adapter/resource/preLogin';
const DISTRICT_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// ── Message router ────────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  // Fire-and-forget save — no return true, no sendResponse
  if (message.type === 'SAVE_SCRAPED_RESULT') {
    saveScrapedResult(message.result, message.formData);
    return;
  }
  // GET_DISTRICTS needs async response
  if (message.type === 'GET_DISTRICTS') {
    getDistricts(message.city)
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ districts: [] }));
    return true;
  }
});

// ── District fetching & caching ───────────────────────────────────────────────

async function getDistricts(city) {
  if (!city) return { districts: [], fromCache: false };

  const cacheKey = `districtCache_${city}`;
  const stored = await chrome.storage.local.get(cacheKey);
  const cached = stored[cacheKey];

  // Return from cache if still fresh
  if (cached && Date.now() - cached.fetchedAt < DISTRICT_CACHE_TTL_MS) {
    return { districts: cached.districts, fromCache: true, fetchedAt: cached.fetchedAt };
  }

  // Fetch from CTBC API
  try {
    const districts = await fetchDistrictsFromAPI(city);
    if (districts.length > 0) {
      await chrome.storage.local.set({
        [cacheKey]: { districts, fetchedAt: Date.now() },
      });
      return { districts, fromCache: false };
    }
  } catch (err) {
    console.warn(`[CTBC] district fetch failed for ${city}:`, err.message);
  }

  // Fall back to cached data even if stale, rather than returning empty
  if (cached?.districts?.length > 0) {
    return { districts: cached.districts, fromCache: true, stale: true, fetchedAt: cached.fetchedAt };
  }

  return { districts: [], fromCache: false, error: '無法取得區域資料' };
}

async function fetchDistrictsFromAPI(city) {
  const now = Date.now();
  const body = {
    deviceIxd: 'none',
    trackingIxd: crypto.randomUUID(),
    txnIxd: crypto.randomUUID(),
    model: 'chrome',
    platform: 'windows10',
    version: '10.0',
    runtime: 'chrome',
    runtimeVer: 145,
    network: 'unknown',
    appVer: '1.0.0',
    clientNo: String(now),
    clientTime: now,
    token: 'mfpInit',
    locale: 'zh_TW',
    fromSys: '3',
    deviceToken: 'none',
    resource: '/twrbo-invest/qu050/010',
    rqData: {
      service: 'getPlace',
      funcName: 'BindAreaName',
      data: JSON.stringify({ city }),
    },
    seed: makeSeed(),
  };

  const res = await fetch(PRELOGIN_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Origin: 'https://www.ctbcbank.com',
      Referer: 'https://www.ctbcbank.com/content/dam/minisite/long/loan/ctbc-mortgage/index.html',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const json = await res.json();
  return parseDistricts(json);
}

function parseDistricts(json) {
  // Try common response shapes CTBC might return
  const candidates = [
    json?.rsData,
    json?.data,
    json?.result,
    json?.rqData,
    json,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;

    // Array of strings
    if (Array.isArray(candidate) && typeof candidate[0] === 'string') {
      return candidate;
    }

    // Array of objects with name/value
    if (Array.isArray(candidate) && candidate[0]?.name) {
      return candidate.map((d) => d.name || d.value || d.label);
    }

    // Object with areaList or districtList
    const list = candidate.areaList || candidate.districtList || candidate.list || candidate.districts;
    if (Array.isArray(list)) {
      return list.map((d) => (typeof d === 'string' ? d : d.name || d.value || d.label)).filter(Boolean);
    }
  }

  return [];
}

async function clearDistrictCache() {
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all).filter((k) => k.startsWith('districtCache_'));
  if (keys.length > 0) await chrome.storage.local.remove(keys);
}

// ── Seed / helpers ────────────────────────────────────────────────────────────

function makeSeed() {
  const d = new Date();
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const datePart =
    d.getFullYear() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds());
  const randPart = Array.from({ length: 20 }, () => Math.floor(Math.random() * 10)).join('');
  return datePart + randPart;
}

// ── Valuation result storage ──────────────────────────────────────────────────

async function saveScrapedResult(result, formData) {
  const { valuationResults = [] } = await chrome.storage.local.get('valuationResults');
  const entry = {
    id: crypto.randomUUID(),
    savedAt: new Date().toISOString(),
    formData,
    result,
  };
  valuationResults.unshift(entry);
  if (valuationResults.length > 100) valuationResults.splice(100);
  await chrome.storage.local.set({ valuationResults });
}

