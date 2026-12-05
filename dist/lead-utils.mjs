// Shared attribution and conversion state; never treat a demo or an opened chat as a sent lead.
const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];
const params = new URLSearchParams(location.search);
for (const key of keys) {
  if (params.get(key)) { try { sessionStorage.setItem(key, params.get(key)); } catch { /* blocked storage */ } }
}
export function track(event, extra = {}) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...extra });
}
export function attribution() {
  const result = {};
  for (const key of keys) {
    let value = params.get(key);
    try { value = value || sessionStorage.getItem(key); } catch { /* use current URL */ }
    if (value) result[key] = value;
  }
  return result;
}
export function markLeadSent() {
  try { sessionStorage.setItem('ghge-lead-sent', '1'); } catch { /* blocked storage */ }
  try { localStorage.setItem('ghge-lead-sent-at', String(Date.now())); } catch { /* blocked storage */ }
  document.dispatchEvent(new CustomEvent('ghge:lead-sent'));
}
