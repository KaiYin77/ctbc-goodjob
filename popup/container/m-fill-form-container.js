import { CTBC_URL, sleep, sendToTab, ensureContentScript, waitForTabLoad } from '../helpers.js';
import { loadDistricts } from '../section/m-location-form-section.js';

const FORM_FIELDS = [
  'city', 'district', 'community', 'address',
  'buildingType', 'age', 'area', 'floor', 'totalFloor', 'parking',
];

const state = { isLoading: false };
const statusEl = document.getElementById('status');
const fillBtn = document.getElementById('fillBtn');

function setStatus(msg, type = 'info') {
  if (!statusEl) return;
  statusEl.textContent = msg;
  statusEl.className = `status ${type}`;
}

function setLoading(loading) {
  state.isLoading = loading;
  if (!fillBtn) return;
  fillBtn.disabled = loading;
  fillBtn.textContent = loading ? '處理中...' : '自動估價';
}

export function readFormValues() {
  return Object.fromEntries(
    FORM_FIELDS.map((id) => [id, document.getElementById(id)?.value || ''])
  );
}

export async function saveFormState() {
  await chrome.storage.local.set({ lastFormState: readFormValues() });
}

async function initForm() {
  const { lastFormState } = await chrome.storage.local.get('lastFormState');
  if (!lastFormState) return;

  const { city, district, ...rest } = lastFormState;

  if (city) {
    const cityEl = document.getElementById('city');
    if (cityEl) {
      cityEl.value = city;
      await loadDistricts(city);
      const distEl = document.getElementById('district');
      if (distEl && district) distEl.value = district;
    }
  }

  for (const [id, value] of Object.entries(rest)) {
    const el = document.getElementById(id);
    if (el && value) el.value = value;
  }
}

function validateForm(data) {
  if (!data.city || !data.district) {
    setStatus('請至少填寫縣市和區域', 'error');
    return false;
  }
  return true;
}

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
      setStatus('估價完成，已存入記錄！', 'ok');
      const resultsTab = document.querySelector('[data-tab="results"]');
      if (resultsTab) resultsTab.click();
      return;
    }
  }
  setStatus('估價已送出（若有結果將自動儲存）', 'info');
}

async function submitForm() {
  const data = readFormValues();

  if (!validateForm(data)) return;

  setLoading(true);

  try {
    setStatus('尋找估價頁面...', 'info');

    const [existingTab] = await chrome.tabs.query({ url: `${CTBC_URL}*` });
    let tab;

    if (existingTab) {
      tab = existingTab;
      await chrome.tabs.update(tab.id, { active: true });
    } else {
      tab = await chrome.tabs.create({ url: CTBC_URL });
      await waitForTabLoad(tab.id);
      await sleep(2000);
    }

    setStatus('等待頁面就緒...', 'info');

    const ready = await ensureContentScript(tab.id);
    if (!ready) {
      setStatus('無法連接頁面，請確認已開啟估價頁面並重試', 'error');
      return;
    }

    setStatus('正在填寫表單...', 'info');

    await sendToTab(tab.id, { type: 'FILL_FORM', data });
    setStatus('已送出，估價完成後自動存入記錄...', 'ok');

    const beforeCount = await getResultCount();
    pollForNewResult(beforeCount, 60000);
  } catch (err) {
    setStatus(`錯誤：${err.message}`, 'error');
  } finally {
    setLoading(false);
  }
}

export function init() {
  if (fillBtn) fillBtn.addEventListener('click', submitForm);

  // Auto-save on any field change
  const tabFill = document.getElementById('tab-fill');
  if (tabFill) {
    tabFill.addEventListener('change', (e) => { if (FORM_FIELDS.includes(e.target.id)) saveFormState(); });
    tabFill.addEventListener('input',  (e) => { if (FORM_FIELDS.includes(e.target.id)) saveFormState(); });
  }

  initForm();
}
