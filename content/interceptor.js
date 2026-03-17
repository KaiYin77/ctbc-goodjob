/**
 * interceptor.js — runs in PAGE world
 * 1. Wraps fetch/XHR to capture preLogin responses
 * 2. Handles FILL_FORM by calling the page's own functions directly
 */

(function () {
  console.log('[CTBC] interceptor.js loaded v2 — already loaded:', !!window.__ctbcInterceptorLoaded);
  // Guard against double injection
  if (window.__ctbcInterceptorLoaded) return;
  window.__ctbcInterceptorLoaded = true;

  const PRELOGIN = /preLogin/;

  // ── Try to parse JSON safely ───────────────────────────────────────────────
  function tryJson(v) {
    if (!v || typeof v === 'object') return v;
    try { return JSON.parse(v); } catch { return null; }
  }

  // ── Accumulate partial results from multiple preLogin calls ──────────────────
  // Different API calls return different fields; we merge them all.
  let _accumulated = {};
  let _flushTimer = null;

  function isGoodValue(v) {
    if (!v) return false;
    const s = String(v).trim();
    return s !== '' && s !== '0' && s !== '0%' && !/^最高0/.test(s);
  }

  function flushAccumulated() {
    _flushTimer = null;
    if (!Object.keys(_accumulated).length) return;
    // Don't save if all price values are zero/empty — wait for real data
    const hasPrice = isGoodValue(_accumulated.unitPrice) || isGoodValue(_accumulated.housePrice);
    const hasRatio = isGoodValue(_accumulated.marketLoanRatio) || isGoodValue(_accumulated.ctbcLoanRatio);
    if (!hasPrice && !hasRatio) {
      log('Skipping flush — all values are zero/placeholder, waiting for real data');
      return; // keep _accumulated, will be updated by next API call
    }
    const result = Object.assign({ scrapedAt: new Date().toISOString() }, _accumulated);
    _accumulated = {};
    log('Flushing accumulated API result: ' + JSON.stringify(result));
    window.postMessage({
      type: 'CTBC_RESULT_SCRAPED',
      result,
      formData: window.__ctbcPendingFormData || null,
    }, '*');
    window.__ctbcPendingFormData = null;
  }

  function accumulateResult(fields) {
    Object.assign(_accumulated, fields);
    // Debounce: wait 2s after last API call before flushing (multiple calls expected)
    clearTimeout(_flushTimer);
    _flushTimer = setTimeout(flushAccumulated, 2000);
  }

  // ── Detect & extract estimation fields from one API response ─────────────
  function extractEstimationFields(resBody) {
    if (!resBody) return null;
    // Exclude null, empty string, string "0", and numeric 0
    const fmt = (v) => (v != null && v !== '' && v !== '0' && v !== 0) ? String(v) : null;
    const candidates = [resBody?.rsData, resBody?.data, resBody?.result, resBody?.rqData, resBody];

    for (const raw of candidates) {
      const arr = Array.isArray(tryJson(raw)) ? tryJson(raw) : null;
      const c = arr ? arr[0] : tryJson(raw);
      if (!c || typeof c !== 'object') continue;

      const fields = {};

      // Price fields
      if (fmt(c.final_price))       fields.unitPrice  = fmt(c.final_price);
      if (fmt(c.finalhouseprice))   fields.housePrice = fmt(c.finalhouseprice);
      if (fmt(c.min_GRADE))         fields.grade      = fmt(c.min_GRADE);

      // Market loan ratio
      if (fmt(c.avgPercent))        fields.marketLoanRatio = fmt(c.avgPercent) + '%';
      if (fmt(c.avgRate))           fields.marketRate      = fmt(c.avgRate);

      // CTBC loan ratio
      if (fmt(c.ctbc_loan_ratio))   fields.ctbcLoanRatio = fmt(c.ctbc_loan_ratio);
      if (fmt(c.EstimatedPercent))  fields.ctbcLoanRatio = fmt(c.EstimatedPercent);

      if (Object.keys(fields).length > 0) return fields;
    }
    return null;
  }

  // ── Shared handler: fires whenever a preLogin response arrives ─────────────
  function onPreloginResponse(reqBody, resBody) {
    const fields = extractEstimationFields(resBody);
    if (!fields) return;
    log('Estimation fields from API: ' + JSON.stringify(fields));
    accumulateResult(fields);
  }

  // ── Fetch interceptor ──────────────────────────────────────────────────────
  const originalFetch = window.fetch;
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : input?.url;
    const response = await originalFetch.apply(this, arguments);
    if (!PRELOGIN.test(url)) return response;

    const clone = response.clone();
    let reqBody = null, resBody = null;
    try { reqBody = JSON.parse(init?.body || 'null'); } catch { reqBody = init?.body; }
    try { resBody = await clone.json(); } catch { try { resBody = await clone.text(); } catch { } }

    onPreloginResponse(reqBody, resBody);
    return response;
  };

  // ── XHR interceptor ────────────────────────────────────────────────────────
  const OrigXHR = window.XMLHttpRequest;
  function PatchedXHR() {
    const xhr = new OrigXHR();
    let _url = '', _body = null;
    const origOpen = xhr.open.bind(xhr);
    xhr.open = function (method, url, ...rest) { _url = url; return origOpen(method, url, ...rest); };
    const origSend = xhr.send.bind(xhr);
    xhr.send = function (body) {
      _body = body;
      if (PRELOGIN.test(_url)) {
        xhr.addEventListener('load', function () {
          let reqBody = null, resBody = null;
          try { reqBody = JSON.parse(_body); } catch { reqBody = _body; }
          try { resBody = JSON.parse(xhr.responseText); } catch { resBody = xhr.responseText; }
          onPreloginResponse(reqBody, resBody);
        });
      }
      return origSend(body);
    };
    return xhr;
  }
  PatchedXHR.prototype = OrigXHR.prototype;
  window.XMLHttpRequest = PatchedXHR;

  // ── Form fill handler (called from page world) ─────────────────────────────
  window.addEventListener('message', async (event) => {
    if (event.source !== window) return;
    if (event.data?.type !== 'CTBC_DO_FILL') return;

    try {
      await doFill(event.data.data);
      window.postMessage({ type: 'CTBC_FILL_DONE', ok: true }, '*');
    } catch (err) {
      window.postMessage({ type: 'CTBC_FILL_DONE', ok: false, error: err.message }, '*');
    }
  });

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  function log(msg) { console.log('[CTBC Fill]', msg); }

  /** Normalize city name variants (臺↔台) for matching */
  function normalize(s) {
    return s.trim().replace(/臺/g, '台').replace(/台/g, '台');
  }

  /** Robustly set a <select> value + fire change so inline onchange fires */
  function setSelect(el, value) {
    if (!el) return false;
    log(`setSelect #${el.id} = "${value}" | options: ${Array.from(el.options).map(o => `"${o.text.trim()}"(${o.value})`).join(', ')}`);
    // Only consider non-empty options
    const opts = Array.from(el.options).filter(o => o.value !== '' && o.text.trim() !== '');
    let opt = opts.find(o => o.value === value);
    if (!opt) opt = opts.find(o => o.text.trim() === value.trim());
    if (!opt) opt = opts.find(o => normalize(o.text) === normalize(value));
    if (!opt) opt = opts.find(o => o.text.includes(value) || (value.length > 1 && value.includes(o.text.trim())));
    if (!opt) { log(`  ✗ no match found`); return false; }
    log(`  ✓ matched option value="${opt.value}" text="${opt.text.trim()}"`);
    const nativeSetter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
    if (nativeSetter) nativeSetter.call(el, opt.value);
    else el.value = opt.value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  /** Set text input value + fire input/change */
  function setInput(el, value) {
    if (!el) return;
    log(`setInput #${el.id} = "${value}"`);
    const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (nativeSetter) nativeSetter.call(el, String(value));
    else el.value = String(value);
    el.dispatchEvent(new Event('input',  { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Wait for a select to have real (non-empty) options */
  async function waitForOptions(id, timeout = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const el = document.querySelector(id);
      const realOpts = el ? Array.from(el.options).filter(o => o.value !== '' && o.text.trim() !== '') : [];
      if (realOpts.length > 0) return el;
      await sleep(200);
    }
    log(`waitForOptions timeout: ${id}`);
    return document.querySelector(id);
  }

  /** Wait for an element to exist and be visible */
  async function waitForEl(selector, timeout = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const el = document.querySelector(selector);
      if (el) return el;
      await sleep(150);
    }
    return null;
  }

  /** Wait for Bootstrap modal to fully open (shown.bs.modal event) */
  function waitForModalShown(modalId, timeout = 5000) {
    return new Promise((resolve) => {
      const el = document.querySelector(modalId);
      if (!el) return resolve(null);
      if (el.classList.contains('show')) return resolve(el);
      const handler = () => { el.removeEventListener('shown.bs.modal', handler); resolve(el); };
      el.addEventListener('shown.bs.modal', handler);
      setTimeout(() => { el.removeEventListener('shown.bs.modal', handler); resolve(el); }, timeout);
    });
  }

  const PARKING_MAP = { '': 'no', '無車位': 'no', '平面': 'flat', '機械': 'mechanical' };

  /** Call updateFormBasic safely with a fake event so event.target.value works */
  function callUpdateFormBasic(key, value, type) {
    if (typeof window.updateFormBasic !== 'function') return;
    // Some overloads use event.target inside; provide a fake target
    const fakeEvent = { target: { value: String(value) } };
    // Temporarily override window.event so any internal event access works
    try {
      window.updateFormBasic(key, String(value), type);
    } catch {
      // If it still crashes internally, ignore — DOM value is already set
    }
  }

  async function doFill(data) {
    // ── 1. Open modal directly on 智慧估價 tab ──────────────────────────────
    // Click the button that has onclick="switchFilterTab('estimated')"
    const btn = Array.from(document.querySelectorAll('[data-bs-target="#dialog-basicFilter"]'))
      .find(el => el.getAttribute('onclick')?.includes("'estimated'"));
    if (!btn) throw new Error('找不到智慧估價按鈕');
    log('Clicking 智慧估價 button...');
    btn.click();

    // Wait for modal to fully open (Bootstrap fires shown.bs.modal after animation)
    await waitForModalShown('#dialog-basicFilter', 4000);
    log('Modal shown');
    await sleep(300);

    // Ensure the estimated tab pane is active
    const estimatedTab = document.querySelector('#filter-estimated-tab');
    if (estimatedTab && !estimatedTab.classList.contains('active')) {
      log('Clicking estimated tab...');
      estimatedTab.click();
      await sleep(500);
    }
    log('On estimated tab');

    // ── 2. 縣市 ────────────────────────────────────────────────────────────
    if (data.city) {
      const cityEl = await waitForOptions('#selectEstimatedCity');
      if (!cityEl) throw new Error('找不到縣市欄位');
      const ok = setSelect(cityEl, data.city);
      if (!ok) throw new Error(`縣市找不到選項: ${data.city} | 可用: ${Array.from(cityEl.options).map(o=>o.text.trim()).join('/')}`);
      callUpdateFormBasic('city', cityEl.value, 'estimate');
      log(`縣市 set to: ${cityEl.value}`);
      await sleep(800);
    }

    // ── 3. 區域 ────────────────────────────────────────────────────────────
    if (data.district) {
      const districtEl = await waitForOptions('#selectEstimatedDistrict');
      if (districtEl) {
        setSelect(districtEl, data.district);
        callUpdateFormBasic('district', districtEl.value, 'estimate');
        log(`區域 set to: ${districtEl.value}`);
        await sleep(500);
      }
    }

    // ── 4. 地址 / 社區 ─────────────────────────────────────────────────────
    const searchText = data.address || data.community;
    if (searchText) {
      const textEl = document.querySelector('#EstimatedTextSearch');
      if (textEl) {
        setInput(textEl, searchText);
        callUpdateFormBasic('textSearch', searchText, 'estimate');
        log(`地址 set to: ${searchText}`);
        await sleep(400);
      }
    }

    // ── 5. Wait for detail fields to auto-expand ───────────────────────────
    // Page shows 屋齡/坪數/樓層 after location is filled
    let ageEl = await waitForEl('#EstimatedAge', 6000);
    if (!ageEl) {
      // Try clicking 帶入資訊 button if present
      const withBtn = document.querySelector('button[onclick*="showEstimatedForm"]');
      if (withBtn) { log('Clicking 帶入資訊...'); withBtn.click(); await sleep(500); }
      ageEl = await waitForEl('#EstimatedAge', 4000);
    }
    log(`屋齡 field visible: ${!!ageEl}`);
    await sleep(200);

    // ── 6. 建物類型 ────────────────────────────────────────────────────────
    if (data.buildingType) {
      const typeEl = await waitForOptions('#selectEstimatedType');
      if (typeEl) {
        setSelect(typeEl, data.buildingType);
        callUpdateFormBasic('itemType', typeEl.value, 'estimate');
        log(`建物類型 set to: ${typeEl.value}`);
        await sleep(200);
      }
    }

    // ── 7. 屋齡 ───────────────────────────────────────────────────────────
    if (data.age) {
      const el = document.querySelector('#EstimatedAge');
      if (el) {
        setInput(el, data.age);
        callUpdateFormBasic('itemAge', data.age);
        log(`屋齡 set to: ${data.age}`);
        await sleep(100);
      }
    }

    // ── 8. 總樓層 ─────────────────────────────────────────────────────────
    if (data.totalFloor) {
      const el = document.querySelector('#EstimatedTotalFloor');
      if (el) {
        setInput(el, data.totalFloor);
        callUpdateFormBasic('itemTotalFloor', data.totalFloor);
        await sleep(100);
      }
    }

    // ── 9. 所在樓層 ───────────────────────────────────────────────────────
    if (data.floor) {
      const el = document.querySelector('#EstimatedFloor');
      if (el) {
        setInput(el, data.floor);
        callUpdateFormBasic('itemFloor', data.floor);
        await sleep(100);
      }
    }

    // ── 10. 坪數 ──────────────────────────────────────────────────────────
    if (data.area) {
      const el = document.querySelector('#EstimatedArea');
      if (el) {
        setInput(el, data.area);
        callUpdateFormBasic('itemArea', data.area);
        await sleep(100);
      }
    }

    // ── 11. 車位 ──────────────────────────────────────────────────────────
    const parkingVal = PARKING_MAP[data.parking ?? ''] ?? 'no';
    const parkingRadio = document.querySelector(`input[name="itemParking"][value="${parkingVal}"]`);
    if (parkingRadio) {
      parkingRadio.checked = true;
      parkingRadio.dispatchEvent(new Event('change', { bubbles: true }));
      callUpdateFormBasic('itemParking', parkingVal);
    }
    await sleep(200);

    // ── 12. Store formData so API interceptor can attach it to the result ─────
    window.__ctbcPendingFormData = data;

    // ── 13. 立即估算 ──────────────────────────────────────────────────────
    log('Clicking 立即估算...');
    if (typeof window.submitEstimatedForm === 'function') {
      window.submitEstimatedForm();
    } else {
      const submitBtn = document.querySelector(
        '#filter-estimated-tab-pane button[onclick*="submitEstimatedForm"],' +
        '#filter-estimated-tab-pane .ctbc-button.button-primary'
      );
      if (!submitBtn) throw new Error('找不到「立即估算」按鈕');
      submitBtn.click();
    }

    // Result is captured asynchronously by the fetch/XHR interceptor when
    // the estimation API response arrives (even after page navigation).
    log('Form submitted — result will be captured from API response');
  }

  console.log('[CTBC Extension] 攔截器已啟動');
})();
