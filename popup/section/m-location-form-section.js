export async function loadDistricts(city, forceRefresh = false) {
  const districtEl     = document.getElementById('district');
  const districtStatus = document.getElementById('districtStatus');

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
      districtStatus.textContent = result.stale ? `(舊快取 ${age}h)` : `(快取 ${age}h前)`;
      districtStatus.style.color = result.stale ? '#e67e22' : '#aaa';
    } else {
      districtStatus.textContent = '(已更新)';
      districtStatus.style.color = '#27ae60';
    }
  } else {
    districtEl.innerHTML = '<option value="">無區域資料，請手動輸入</option>';
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'district';
    input.placeholder = '例：東區';
    districtEl.replaceWith(input);
    districtStatus.textContent = result.error ? `(${result.error})` : '(API無資料)';
    districtStatus.style.color = '#e74c3c';
  }
}
