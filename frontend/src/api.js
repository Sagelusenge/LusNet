const DEFAULT_API_BASE_URL =
  typeof window !== 'undefined' && ['lwasivanet.onrender.com', 'lwasivanet.com', 'www.lwasivanet.com'].includes(window.location.hostname)
    ? 'https://lwasiva-net.onrender.com/api'
    : '/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL;

export function getToken() {
  return localStorage.getItem('lwasiva_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('lwasiva_token', token);
  else localStorage.removeItem('lwasiva_token');
}

export function getCurrentUser() {
  const token = getToken();
  if (!token) return null;

  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  } catch (error) {
    return null;
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || 'Erreur API');
  }

  return payload.data ?? payload;
}

// Share concurrent catalogue requests without caching old prices.
let plansInFlight;
function fetchPlans() {
  if (!plansInFlight) {
    plansInFlight = apiRequest('/plans').then(rows => {
      if (!Array.isArray(rows)) throw new Error('Réponse des bouquets invalide');
      return rows;
    }).finally(() => { plansInFlight = null; });
  }
  return plansInFlight;
}

export const api = {
  trackSiteEvent: (body) => fetch(`${API_BASE_URL}/analytics/events`, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body), credentials:'omit', keepalive:true}),
  siteStatistics: (days) => apiRequest(`/analytics/summary?days=${days}`),
  clientFinancialReports: () => apiRequest('/reports/client-financials'),
  login: (body) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  requestClientAccount: (body) => apiRequest('/account-requests', { method: 'POST', body: JSON.stringify(body) }),
  accountRequests: () => apiRequest('/account-requests'),
  approveAccountRequest: (id, body = {}) => apiRequest(`/account-requests/${id}/approve`, { method: 'POST', body: JSON.stringify(body) }),
  rejectAccountRequest: (id, body = {}) => apiRequest(`/account-requests/${id}/reject`, { method: 'POST', body: JSON.stringify(body) }),
  me: () => apiRequest('/auth/me'),
  budgetSummary: () => apiRequest('/budget/summary'),
  budgetCategories: (type = '') => apiRequest(`/budget/categories${type ? `?type=${encodeURIComponent(type)}` : ''}`),
  createBudgetCategory: (body) => apiRequest('/budget/categories', { method: 'POST', body: JSON.stringify(body) }),
  budgetEntries: () => apiRequest('/budget/entries'),
  createBudgetEntry: (body) => apiRequest('/budget/entries', { method: 'POST', body: JSON.stringify(body) }),
  updateBudgetEntry: (id, body) => apiRequest(`/budget/entries/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteBudgetEntry: (id) => apiRequest(`/budget/entries/${id}`, { method: 'DELETE' }),
  ghislainSummary: () => apiRequest('/ghislain/summary'),
  ghislainCashbookEntries: () => apiRequest('/ghislain/cashbook'),
  createGhislainCashbookEntry: (body) => apiRequest('/ghislain/cashbook', { method: 'POST', body: JSON.stringify(body) }),
  updateGhislainCashbookEntry: (id, body) => apiRequest(`/ghislain/cashbook/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteGhislainCashbookEntry: (id) => apiRequest(`/ghislain/cashbook/${id}`, { method: 'DELETE' }),
  ghislainBudgetEntries: () => apiRequest('/ghislain/budget'),
  createGhislainBudgetEntry: (body) => apiRequest('/ghislain/budget', { method: 'POST', body: JSON.stringify(body) }),
  updateGhislainBudgetEntry: (id, body) => apiRequest(`/ghislain/budget/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteGhislainBudgetEntry: (id) => apiRequest(`/ghislain/budget/${id}`, { method: 'DELETE' }),
  users: () => apiRequest('/users'),
  createUser: (body) => apiRequest('/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUser: (id, body) => apiRequest(`/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteUser: (id) => apiRequest(`/users/${id}`, { method: 'DELETE' }),
  createQuote: (body) => apiRequest('/quotes/public', { method: 'POST', body: JSON.stringify(body) }),
  quotes: () => apiRequest('/quotes'),
  updateQuoteStatus: (id, body) => apiRequest(`/quotes/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),
  updateQuote: (id, body) => apiRequest(`/quotes/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteQuote: (id) => apiRequest(`/quotes/${id}`, { method: 'DELETE' }),
  convertQuoteToClient: (id) => apiRequest(`/quotes/${id}/convert-client`, { method: 'POST' }),
  notificationLogs: () => apiRequest('/notifications/whatsapp'),
  sendWhatsAppReminders: () => apiRequest('/notifications/whatsapp/send-j5', { method: 'POST' }),
  webPushPublicKey: () => apiRequest('/notifications/web-push/public-key'),
  webPushStatus: () => apiRequest('/notifications/web-push/status'),
  subscribeWebPush: (body) => apiRequest('/notifications/web-push/subscribe', { method: 'POST', body: JSON.stringify(body) }),
  unsubscribeWebPush: (body) => apiRequest('/notifications/web-push/subscribe', { method: 'DELETE', body: JSON.stringify(body) }),
  testWebPush: () => apiRequest('/notifications/web-push/test', { method: 'POST' }),
  runDeadlinePushAlerts: () => apiRequest('/notifications/web-push/deadlines/run', { method: 'POST' }),
  appMessages: () => apiRequest('/notifications/app/me'),
  markAppMessageRead: (id) => apiRequest(`/notifications/app/me/${id}/read`, { method: 'PATCH' }),
  adminAppMessages: () => apiRequest('/notifications/app'),
  sendAppMessage: (body) => apiRequest('/notifications/app', { method: 'POST', body: JSON.stringify(body) }),
  contactMessages: () => apiRequest('/public/contact'),
  publicFeedback: () => apiRequest('/public/feedback'),
  allFeedback: () => apiRequest('/public/feedback/all'),
  sendContact: (body) => apiRequest('/public/contact', { method: 'POST', body: JSON.stringify(body) }),
  sendFeedback: (body) => apiRequest('/public/feedback', { method: 'POST', body: JSON.stringify(body) }),
  updateFeedback: (id, body) => apiRequest(`/public/feedback/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  clientSpace: () => apiRequest('/client-space/me'),
  updateClientProfile: (body) => apiRequest('/client-space/me', { method: 'PUT', body: JSON.stringify(body) }),
  signClientContract: (id, body) => apiRequest(`/client-space/contracts/${id}/sign`, { method: 'POST', body: JSON.stringify(body) }),
  correspondences: () => apiRequest('/correspondences'),
  createCorrespondence: (body) => apiRequest('/correspondences', { method: 'POST', body: JSON.stringify(body) }),
  deleteCorrespondence: (id) => apiRequest(`/correspondences/${id}`, { method: 'DELETE' }),
  summary: () => apiRequest('/dashboard/summary'),
  publications: () => apiRequest('/publications'),
  adminPublications: () => apiRequest('/publications/admin/all'),
  publicationPhoto: (item) => `${API_BASE_URL}/publications/${item.id}/photo?v=${encodeURIComponent(item.updated_at || '')}`,
  createPublication: (body) => apiRequest('/publications', { method: 'POST', body: JSON.stringify(body) }),
  updatePublication: (id, body) => apiRequest(`/publications/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deletePublication: (id) => apiRequest(`/publications/${id}`, { method: 'DELETE' }),
  partners: () => apiRequest('/partners'),
  partnerLogo: (item) => `${API_BASE_URL}/partners/${item.id}/logo?v=${encodeURIComponent(item.updated_at || '')}`,
  createPartner: (body) => apiRequest('/partners', { method: 'POST', body: JSON.stringify(body) }),
  updatePartner: (id, body) => apiRequest(`/partners/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deletePartner: (id) => apiRequest(`/partners/${id}`, { method: 'DELETE' }),
  coverageZones: () => apiRequest('/coverage-zones'),
  createCoverageZone: (body) => apiRequest('/coverage-zones', { method: 'POST', body: JSON.stringify(body) }),
  updateCoverageZone: (id, body) => apiRequest(`/coverage-zones/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCoverageZone: (id) => apiRequest(`/coverage-zones/${id}`, { method: 'DELETE' }),
  plans: fetchPlans,
  updatePlan: (id, body) => apiRequest(`/plans/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  correctDeadline: (id, body) => apiRequest(`/contracts/${id}/deadline`, { method: 'PATCH', body: JSON.stringify(body) }),
  clients: (search = '') => apiRequest(`/clients${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createClient: (body) => apiRequest('/clients', { method: 'POST', body: JSON.stringify(body) }),
  updateClient: (id, body) => apiRequest(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteClient: (id) => apiRequest(`/clients/${id}`, { method: 'DELETE' }),
  contracts: () => apiRequest('/contracts'),
  createContract: (body) => apiRequest('/contracts', { method: 'POST', body: JSON.stringify(body) }),
  updateContract: (id, body) => apiRequest(`/contracts/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  suspendContract: (id, body = {}) => apiRequest(`/contracts/${id}/suspend`, { method: 'POST', body: JSON.stringify(body) }),
  restoreContract: (id, body = {}) => apiRequest(`/contracts/${id}/restore`, { method: 'POST', body: JSON.stringify(body) }),
  deleteContract: (id) => apiRequest(`/contracts/${id}`, { method: 'DELETE' }),
  clearClientContractSignature: (id) => apiRequest(`/contracts/${id}/signature`, { method: 'DELETE' }),
  balances: () => apiRequest('/contracts/balances'),
  equipmentStatus: () => apiRequest('/contracts/equipment-status'),
  invoices: () => apiRequest('/invoices'),
  unpaidInvoices: () => apiRequest('/invoices/unpaid'),
  createInvoice: (body) => apiRequest('/invoices/monthly', { method: 'POST', body: JSON.stringify(body) }),
  updateInvoice: (id, body) => apiRequest(`/invoices/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteInvoice: (id) => apiRequest(`/invoices/${id}`, { method: 'DELETE' }),
  payments: () => apiRequest('/payments'),
  registerPayment: (body) => apiRequest('/payments', { method: 'POST', body: JSON.stringify(body) }),
  updatePayment: (id, body) => apiRequest(`/payments/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deletePayment: (id) => apiRequest(`/payments/${id}`, { method: 'DELETE' }),
  kits: () => apiRequest('/equipment/kits'),
  createKit: (body) => apiRequest('/equipment/kits', { method: 'POST', body: JSON.stringify(body) }),
  equipmentAssignments: () => apiRequest('/equipment/assignments'),
  assignEquipment: (body) => apiRequest('/equipment/assignments', { method: 'POST', body: JSON.stringify(body) }),
  updateEquipmentAssignment: (id, body) => apiRequest(`/equipment/assignments/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteEquipmentAssignment: (id) => apiRequest(`/equipment/assignments/${id}`, { method: 'DELETE' }),
  createInstallment: (body) => apiRequest('/equipment/installments', { method: 'POST', body: JSON.stringify(body) }),
  tickets: () => apiRequest('/support/tickets'),
  openTicket: (body) => apiRequest('/support/tickets', { method: 'POST', body: JSON.stringify(body) })
};

export async function downloadGlobalReport() {
  const response = await fetch(`${API_BASE_URL}/reports/global.pdf`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || 'Le rapport global n’a pas pu être généré.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `rapport-global-lwasivanet-${new Date().toISOString().slice(0,10)}.pdf`;
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
