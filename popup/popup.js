import { loadDistricts } from './section/m-location-form-section.js';
import { init as initPropertyInfo } from './section/m-property-info-form-section.js';
import { init as initFillContainer } from './container/m-fill-form-container.js';
import { init as initResultsContainer, loadResults } from './container/m-results-view-container.js';
import { init as initOpenPageBtn } from './button/m-open-page-button.js';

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

// ── Bootstrap ─────────────────────────────────────────────────────────────────
document.getElementById('city')?.addEventListener('change', (e) => loadDistricts(e.target.value));

document.getElementById('refreshCacheBtn')?.addEventListener('click', async () => {
  const city = document.getElementById('city').value;
  if (!city) { 
    const statusEl = document.getElementById('status');
    if (statusEl) {
      statusEl.textContent = '請先選擇縣市';
      statusEl.className = 'status error';
    }
    return; 
  }
  await loadDistricts(city, true);
});

initPropertyInfo();
initFillContainer();
initResultsContainer();
initOpenPageBtn();
