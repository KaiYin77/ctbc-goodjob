import { renderResult } from '../view-element/m-result-card-view.js';

export async function loadResults() {
  const { valuationResults: results = [] } = await chrome.storage.local.get('valuationResults');
  const listEl  = document.getElementById('resultsList');
  const countEl = document.getElementById('resultCount');

  if (countEl) countEl.textContent = `共 ${results.length} 筆記錄`;

  if (!listEl) return;

  if (!results.length) {
    listEl.innerHTML = '<div class="empty">尚無估價記錄<br>填表送出後結果會自動儲存</div>';
    return;
  }

  listEl.innerHTML = results.map((r) => renderResult(r)).join('');

  listEl.querySelectorAll('.del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const { valuationResults = [] } = await chrome.storage.local.get('valuationResults');
      await chrome.storage.local.set({
        valuationResults: valuationResults.filter((r) => r.id !== btn.dataset.id),
      });
      loadResults();
    });
  });

  listEl.querySelectorAll('.raw-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.nextElementSibling.classList.toggle('open');
      btn.textContent = btn.nextElementSibling.classList.contains('open')
        ? '收起原始資料'
        : '查看原始資料';
    });
  });
}

export function init() {
  document.getElementById('clearBtn')?.addEventListener('click', async () => {
    if (!confirm('確定清除所有估價記錄？')) return;
    await chrome.storage.local.set({ valuationResults: [] });
    loadResults();
  });
}
