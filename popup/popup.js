const CTBC_URL = 'https://www.ctbcbank.com/content/dam/minisite/long/loan/ctbc-mortgage/index.html';

// ── Tab switching ─────────────────────────────────────────────────────────────
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
    if (tab.dataset.tab === 'results') loadResults();
  });
});

// ── Status helper ─────────────────────────────────────────────────────────────
const statusEl = document.getElementById('status');
function setStatus(msg, type = 'info') {
  statusEl.textContent = msg;
  statusEl.className = `status ${type}`;
}
function clearStatus() {
  statusEl.className = 'status';
}

// ── Open page button ──────────────────────────────────────────────────────────
document.getElementById('openPageBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: CTBC_URL });
});

// ── District dropdown (dynamic, cached) ──────────────────────────────────────
const cityEl     = document.getElementById('city');
const districtEl = document.getElementById('district');
const districtStatus = document.getElementById('districtStatus');

cityEl.addEventListener('change', () => loadDistricts(cityEl.value));

async function loadDistricts(city, forceRefresh = false) {
  if (!city) {
    districtEl.innerHTML = '<option value="">請先選擇縣市</option>';
    districtEl.disabled = true;
    districtStatus.textContent = '';
    return;
  }

  districtEl.disabled = true;
  districtEl.innerHTML = '<option value="">載入中...</option>';
  districtStatus.textContent = '⏳';

  if (forceRefresh) {
    // Clear this city's cache entry so background re-fetches
    await chrome.storage.local.remove(`districtCache_${city}`);
  }

  const result = await chrome.runtime.sendMessage({ type: 'GET_DISTRICTS', city });

  districtEl.innerHTML = '<option value="">請選擇區域</option>';

  if (result.districts?.length > 0) {
    result.districts.forEach((name) => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      districtEl.appendChild(opt);
    });
    districtEl.disabled = false;

    if (result.fromCache) {
      const age = result.fetchedAt
        ? Math.round((Date.now() - result.fetchedAt) / 3600000)
        : '?';
      districtStatus.textContent = result.stale
        ? `(舊快取 ${age}h)`
        : `(快取 ${age}h前)`;
      districtStatus.style.color = result.stale ? '#e67e22' : '#aaa';
    } else {
      districtStatus.textContent = '(已更新)';
      districtStatus.style.color = '#27ae60';
    }
  } else {
    districtEl.innerHTML = '<option value="">無區域資料，請手動輸入</option>';
    // Fall back to a free-text input
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'district';
    input.placeholder = '例：東區';
    districtEl.replaceWith(input);
    districtStatus.textContent = result.error ? `(${result.error})` : '(API無資料)';
    districtStatus.style.color = '#e74c3c';
  }
}

// Cache refresh button
document.getElementById('refreshCacheBtn').addEventListener('click', async () => {
  const city = cityEl.value;
  if (!city) { setStatus('請先選擇縣市', 'error'); return; }
  await loadDistricts(city, true);
});

// ── Form state persistence ────────────────────────────────────────────────────
const FORM_FIELDS = ['city', 'district', 'community', 'address', 'buildingType', 'age', 'area', 'floor', 'totalFloor', 'parking'];

function readFormValues() {
  return Object.fromEntries(
    FORM_FIELDS.map((id) => [id, document.getElementById(id)?.value || ''])
  );
}

async function saveFormState() {
  await chrome.storage.local.set({ lastFormState: readFormValues() });
}

async function restoreFormState() {
  const { lastFormState } = await chrome.storage.local.get('lastFormState');
  if (!lastFormState) return;

  // Restore city first, then load districts, then restore district
  const { city, district, ...rest } = lastFormState;

  if (city) {
    cityEl.value = city;
    await loadDistricts(city);
    // After districts loaded, select the saved district
    const distEl = document.getElementById('district');
    if (distEl && district) distEl.value = district;
  }

  // Restore remaining fields
  for (const [id, value] of Object.entries(rest)) {
    const el = document.getElementById(id);
    if (el && value) el.value = value;
  }
}

// Auto-save on any field change (event delegation handles dynamic district el)
document.getElementById('tab-fill').addEventListener('change', (e) => {
  if (FORM_FIELDS.includes(e.target.id)) saveFormState();
});
document.getElementById('tab-fill').addEventListener('input', (e) => {
  if (FORM_FIELDS.includes(e.target.id)) saveFormState();
});

// Restore on popup open
restoreFormState();

// ── Fill form button ──────────────────────────────────────────────────────────
document.getElementById('fillBtn').addEventListener('click', async () => {
  const data = {
    city:         document.getElementById('city').value,
    district:     (document.getElementById('district')?.value || '').trim(),
    community:    document.getElementById('community').value.trim(),
    address:      document.getElementById('address').value.trim(),
    buildingType: document.getElementById('buildingType').value,
    age:          document.getElementById('age').value,
    area:         document.getElementById('area').value,
    floor:        document.getElementById('floor').value,
    totalFloor:   document.getElementById('totalFloor').value,
    parking:      document.getElementById('parking').value,
  };

  if (!data.city || !data.district) {
    setStatus('請至少填寫縣市和區域', 'error');
    return;
  }

  setStatus('尋找估價頁面...', 'info');

  // Find existing CTBC tab or open one
  const [existingTab] = await chrome.tabs.query({ url: `${CTBC_URL}*` });
  let tab;

  if (existingTab) {
    tab = existingTab;
    await chrome.tabs.update(tab.id, { active: true });
  } else {
    tab = await chrome.tabs.create({ url: CTBC_URL });
    // Wait for page to load
    await waitForTabLoad(tab.id);
    await sleep(2000);
  }

  setStatus('等待頁面就緒...', 'info');

  // Ensure content script is alive, injecting it if needed
  const ready = await ensureContentScript(tab.id);
  if (!ready) {
    setStatus('無法連接頁面，請確認已開啟估價頁面並重試', 'error');
    return;
  }

  setStatus('正在填寫表單...', 'info');

  try {
    // Content script responds immediately; actual fill + scrape runs in background
    await sendToTab(tab.id, { type: 'FILL_FORM', data });
    setStatus('已送出，估價完成後自動存入記錄...', 'ok');

    // Poll results tab until a new record appears (up to 30s)
    const beforeCount = await getResultCount();
    pollForNewResult(beforeCount, 30000);
  } catch (err) {
    setStatus(`錯誤：${err.message}`, 'error');
  }
});

async function getResultCount() {
  const { valuationResults = [] } = await chrome.storage.local.get('valuationResults');
  return valuationResults.length;
}

async function pollForNewResult(beforeCount, timeout) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    await sleep(1500);
    const count = await getResultCount();
    if (count > beforeCount) {
      setStatus(`估價完成，已存入記錄！`, 'ok');
      document.querySelector('[data-tab="results"]').click();
      return;
    }
  }
  setStatus('估價已送出（若有結果將自動儲存）', 'info');
}

// ── Results ───────────────────────────────────────────────────────────────────
async function loadResults() {
  const { valuationResults: results = [] } = await chrome.storage.local.get('valuationResults');
  const listEl = document.getElementById('resultsList');
  const countEl = document.getElementById('resultCount');

  countEl.textContent = `共 ${results.length} 筆記錄`;

  if (!results.length) {
    listEl.innerHTML = '<div class="empty">尚無估價記錄<br>填表送出後結果會自動儲存</div>';
    return;
  }

  listEl.innerHTML = results.map((r) => renderResult(r)).join('');

  listEl.querySelectorAll('.del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const { valuationResults = [] } = await chrome.storage.local.get('valuationResults');
      await chrome.storage.local.set({
        valuationResults: valuationResults.filter(r => r.id !== btn.dataset.id)
      });
      loadResults();
    });
  });

  listEl.querySelectorAll('.raw-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.nextElementSibling.classList.toggle('open');
      btn.textContent = btn.nextElementSibling.classList.contains('open') ? '收起原始資料' : '查看原始資料';
    });
  });
}

/** Extract structured fields from saved rawHtml using DOMParser */
function extractFromHtml(rawHtml) {
  if (!rawHtml) return {};
  const doc = new DOMParser().parseFromString(`<div>${rawHtml}</div>`, 'text/html');
  const txt = (name) => doc.querySelector(`span[name="${name}"]`)?.textContent?.trim() || null;
  const txtId = (id) => doc.querySelector(`#${id}`)?.textContent?.trim() || null;
  return {
    unitPrice:       txt('EstimatedUnitPrice'),
    housePrice:      txt('EstimatedHousePrice'),
    carPrice:        txt('EstimatedCarPrice'),
    totalPrice:      txt('EstimatedTotalPrice'),
    ctbcLoanRatio:   txtId('EstimatedPercent') || txtId('EstimatedPercentPhone'),
    marketLoanRatio: txtId('EstimatedMarketPercent') || txtId('EstimatedMarketPercentPhone'),
  };
}

function renderResult(r) {
  const form = r.formData || r.request || {};
  const scraped = r.result || {};

  const location = [form.city, form.district, form.community || form.address]
    .filter(Boolean).join(' ') || '未知地點';

  const savedAt = new Date(r.savedAt).toLocaleString('zh-TW', {
    month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });

  const details = [
    form.buildingType,
    form.area && `${form.area}坪`,
    form.floor && form.totalFloor ? `${form.floor}/${form.totalFloor}樓` : (form.floor ? `${form.floor}樓` : null),
    form.age && `屋齡${form.age}年`,
    form.parking || null,
  ].filter(Boolean);

  // Use direct fields saved by interceptor; fall back to parsing rawHtml for old records
  const fromHtml = extractFromHtml(scraped.rawHtml);
  const good = (v) => v && v !== '0' && v !== '0%' && !v.match(/^最高0/);
  const unitPrice   = good(scraped.unitPrice)        ? scraped.unitPrice        : fromHtml.unitPrice   || null;
  const housePrice  = good(scraped.housePrice)       ? scraped.housePrice       : fromHtml.housePrice  || null;
  const ctbcRatio   = good(scraped.ctbcLoanRatio)    ? scraped.ctbcLoanRatio    : fromHtml.ctbcLoanRatio   || null;
  const marketRatio = good(scraped.marketLoanRatio)  ? scraped.marketLoanRatio  : fromHtml.marketLoanRatio || null;

  const priceRows = [
    unitPrice  && `<div class="result-row"><span class="result-label">每坪單價</span><span class="result-val ${unitPrice === '無法報價' ? 'no-price' : ''}">${unitPrice} <small>萬/坪</small></span></div>`,
    housePrice && `<div class="result-row"><span class="result-label">房屋價值</span><span class="result-val ${housePrice === '無法報價' ? 'no-price' : ''}">${housePrice} <small>萬元</small></span></div>`,
    ctbcRatio  && `<div class="result-row"><span class="result-label">本行貸款成數</span><span class="result-val">${ctbcRatio}</span></div>`,
    marketRatio && `<div class="result-row"><span class="result-label">市場平均核貸</span><span class="result-val">${marketRatio}</span></div>`,
  ].filter(Boolean).join('');

  const hasResult = priceRows.length > 0;

  // Escape HTML for safe display in <pre>
  const rawDisplay = scraped.rawHtml
    ? scraped.rawHtml.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    : JSON.stringify(scraped, null, 2);

  return `
    <div class="result-card">
      <button class="del-btn" data-id="${r.id}" title="刪除">×</button>
      <div class="meta">${savedAt}</div>
      <div class="location">${location}</div>
      <div class="details">${details.map(d => `<span>${d}</span>`).join('')}</div>
      ${hasResult
        ? `<div class="result-grid">${priceRows}</div>`
        : '<div class="price" style="color:#aaa;font-size:12px;margin-top:6px">等待估價結果...</div>'
      }
      <span class="raw-toggle">查看原始資料</span>
      <div class="raw"><pre>${rawDisplay}</pre></div>
    </div>
  `;
}

function extractPrice(body) {
  if (!body) return null;
  const str = JSON.stringify(body);
  // Try common keys that CTBC might use for estimated price
  const keys = ['estimatePrice', 'price', 'avgPrice', 'housePrice', 'totalPrice',
                 'unitPrice', 'valuation', 'result', 'data'];
  for (const key of keys) {
    const match = str.match(new RegExp(`"${key}"\\s*:\\s*([\\d.]+)`));
    if (match) {
      const val = parseFloat(match[1]);
      if (val > 10000) return `約 ${(val / 10000).toFixed(0)} 萬元`;
      if (val > 0) return `${val.toLocaleString()} 元`;
    }
  }
  return null;
}

function tryExtractLocation(rqData) {
  try {
    const data = JSON.parse(rqData.data || '{}');
    return [data.city, data.district, data.community].filter(Boolean).join(' ');
  } catch { return null; }
}

// ── Clear button ──────────────────────────────────────────────────────────────
document.getElementById('clearBtn').addEventListener('click', async () => {
  if (!confirm('確定清除所有估價記錄？')) return;
  await chrome.storage.local.set({ valuationResults: [] });
  loadResults();
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function sendToTab(tabId, message) {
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

/** Ping the content script; if not responding, inject it, then retry. */
async function ensureContentScript(tabId) {
  // Try up to 3 times with increasing delay
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await sendToTab(tabId, { type: 'PING' });
      return true; // content script is alive
    } catch {
      if (attempt === 0) {
        // First failure: inject content script programmatically
        try {
          await chrome.scripting.executeScript({
            target: { tabId },
            files: ['content/content.js'],
          });
        } catch {
          // May already be injected or page not ready — keep retrying
        }
      }
      await sleep(600 * (attempt + 1));
    }
  }
  return false;
}

function waitForTabLoad(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.onUpdated.addListener(function listener(id, info) {
      if (id === tabId && info.status === 'complete') {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    });
  });
}

// Auto-listen for new results saved while popup is open
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'RESULT_SAVED') {
    const activeTab = document.querySelector('.tab.active');
    if (activeTab?.dataset.tab === 'results') loadResults();
  }
});
