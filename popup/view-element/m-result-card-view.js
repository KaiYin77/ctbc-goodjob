/** Extract structured price fields from saved rawHtml using DOMParser. */
export function extractFromHtml(rawHtml) {
  if (!rawHtml) return {};
  const doc   = new DOMParser().parseFromString(`<div>${rawHtml}</div>`, 'text/html');
  const txt   = (name) => doc.querySelector(`span[name="${name}"]`)?.textContent?.trim() || null;
  const txtId = (id)   => doc.querySelector(`#${id}`)?.textContent?.trim() || null;
  return {
    unitPrice:       txt('EstimatedUnitPrice'),
    housePrice:      txt('EstimatedHousePrice'),
    carPrice:        txt('EstimatedCarPrice'),
    totalPrice:      txt('EstimatedTotalPrice'),
    ctbcLoanRatio:   txtId('EstimatedPercent')       || txtId('EstimatedPercentPhone'),
    marketLoanRatio: txtId('EstimatedMarketPercent') || txtId('EstimatedMarketPercentPhone'),
  };
}

export function renderResult(r) {
  const form    = r.formData || r.request || {};
  const scraped = r.result || {};

  const location = [form.city, form.district, form.community || form.address]
    .filter(Boolean).join(' ') || '未知地點';

  const savedAt = new Date(r.savedAt).toLocaleString('zh-TW', {
    month: '2-digit', day: '2-digit',
    hour: '2-digit',  minute: '2-digit',
  });

  const details = [
    form.buildingType,
    form.area  && `${form.area}坪`,
    form.floor && form.totalFloor
      ? `${form.floor}/${form.totalFloor}樓`
      : (form.floor ? `${form.floor}樓` : null),
    form.age     && `屋齡${form.age}年`,
    form.parking || null,
  ].filter(Boolean);

  const fromHtml = extractFromHtml(scraped.rawHtml);
  const good = (v) => v && v !== '0' && v !== '0%' && !v.match(/^最高0/);

  const unitPrice   = good(scraped.unitPrice)       ? scraped.unitPrice       : fromHtml.unitPrice       || null;
  const housePrice  = good(scraped.housePrice)      ? scraped.housePrice      : fromHtml.housePrice      || null;
  const ctbcRatio   = good(scraped.ctbcLoanRatio)   ? scraped.ctbcLoanRatio   : fromHtml.ctbcLoanRatio   || null;
  const marketRatio = good(scraped.marketLoanRatio) ? scraped.marketLoanRatio : fromHtml.marketLoanRatio || null;

  const priceRows = [
    unitPrice   && `<div class="result-row"><span class="result-label">每坪單價</span><span class="result-val ${unitPrice === '無法報價' ? 'no-price' : ''}">${unitPrice} <small>萬/坪</small></span></div>`,
    housePrice  && `<div class="result-row"><span class="result-label">房屋價值</span><span class="result-val ${housePrice === '無法報價' ? 'no-price' : ''}">${housePrice} <small>萬元</small></span></div>`,
    ctbcRatio   && `<div class="result-row"><span class="result-label">本行貸款成數</span><span class="result-val">${ctbcRatio}</span></div>`,
    marketRatio && `<div class="result-row"><span class="result-label">市場平均核貸</span><span class="result-val">${marketRatio}</span></div>`,
  ].filter(Boolean).join('');

  const hasResult  = priceRows.length > 0;
  const rawDisplay = scraped.rawHtml
    ? scraped.rawHtml.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    : JSON.stringify(scraped, null, 2);

  return `
    <div class="result-card">
      <button class="del-btn" data-id="${r.id}" title="刪除">×</button>
      <div class="meta">${savedAt}</div>
      <div class="location">${location}</div>
      <div class="details">${details.map((d) => `<span>${d}</span>`).join('')}</div>
      ${hasResult
        ? `<div class="result-grid">${priceRows}</div>`
        : '<div class="price" style="color:#aaa;font-size:12px;margin-top:6px">等待估價結果...</div>'
      }
      <span class="raw-toggle">查看原始資料</span>
      <div class="raw"><pre>${rawDisplay}</pre></div>
    </div>
  `;
}
