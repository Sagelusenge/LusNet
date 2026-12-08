export function normalizeNeighborhood(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[\s_-]+/g, ' ');
}
export function matchCoverage(zones, search) {
  const term = normalizeNeighborhood(search);
  return term ? zones.filter(zone => normalizeNeighborhood(zone.name).includes(term)) : [];
}
export function comparePlans(plans, devices, usage) {
  const perDevice = { basic: 2, video: 5, intensive: 10 }[usage];
  const count = Number(devices);
  if (!perDevice || !Number.isInteger(count) || count < 1 || count > 20) return { target: null, recommendation: null, plans: [] };
  const available = plans.filter(plan => plan.name !== 'Autre' && Number(plan.is_active) !== 0 && Number(plan.bandwidth_mbps) > 0 && Number.isFinite(Number(plan.monthly_price_usd)) && Number(plan.monthly_price_usd) >= 0)
    .sort((a,b) => Number(a.monthly_price_usd)-Number(b.monthly_price_usd) || Number(a.bandwidth_mbps)-Number(b.bandwidth_mbps));
  const target = count * perDevice;
  return {target, plans:available, recommendation:available.find(plan => Number(plan.bandwidth_mbps) >= target) || null};
}
