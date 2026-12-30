import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { api } from './api';
import { subscriptionCountdownForContract } from './lib/subscriptions.mjs';

function recordVersion(item) {
  return item.updated_at || item.created_at || item.opened_at || item.paid_at || item.signed_at || item.id || item.contract_id || 'new';
}

function recordEvents(items, type, title, route, summary) {
  return (Array.isArray(items) ? items : []).map(item => ({
    id: `${type}:${item.id ?? item.contract_id ?? item.quote_number ?? item.invoice_number}:${recordVersion(item)}`,
    kind: type,
    title: typeof title === 'function' ? title(item) : title,
    body: summary(item),
    createdAt: item.updated_at || item.created_at || item.opened_at || item.paid_at || item.signed_at || null,
    route
  }));
}

function buildEvents(data, isClient, countdown) {
  if (isClient) {
    const client = data.clientSpace || {};
    const messages = (data.appMessages || []).filter(item => !item.read_at).map(item => ({
      id: `app-message:${item.recipient_id}`,
      kind: 'app-message',
      recipientId: item.recipient_id,
      title: item.title || 'Message de LWASIVA_NET',
      body: item.body || 'Vous avez reçu un nouveau message.',
      createdAt: item.created_at,
      route: 'client-space'
    }));
    const contracts = recordEvents(client.contracts, 'client-contract', item => item.client_signed_at ? 'Contrat signé' : 'Mise à jour du contrat', 'client-contracts', item =>
      `${item.contract_number || 'Contrat'} · statut ${item.status || 'mis à jour'}`);
    const invoices = recordEvents(client.invoices, 'client-invoice', 'Facture mise à jour', 'client-invoices', item =>
      `${item.invoice_number || 'Facture'} · ${item.status || 'nouvelle facture'}`);
    const payments = recordEvents(client.payments, 'client-payment', 'Paiement enregistré', 'client-payments', item =>
      `${item.payment_reference || item.reference || 'Paiement'} · ${Number(item.amount_usd || 0).toLocaleString('fr-FR')} USD`);
    const tickets = recordEvents(client.tickets, 'client-ticket', 'Suivi de réclamation', 'client-complaints', item =>
      `${item.title || 'Réclamation'} · ${item.status || 'mise à jour'}`);
    const deadline = countdown && !countdown.isPaused && countdown.remainingMs > 0 && countdown.days <= 5
      ? [{ id: `deadline:${countdown.expiresAt?.toISOString?.() || countdown.days}`, kind: 'deadline', title: 'Échéance d’abonnement proche', body: `Il reste ${countdown.days} jour(s) avant la date de fin estimée.`, createdAt: null, route: 'client-deadline' }]
      : [];
    return [...messages, ...invoices, ...payments, ...contracts, ...tickets, ...deadline];
  }

  const pendingRequests = (data.accountRequests || []).filter(item => item.status === 'en_attente');
  const newContracts = (data.contracts || []).map(item => ({ ...item, id: item.contract_id || item.id }));
  const appMessages = (data.appMessages || []).filter(item => !item.read_at).map(item => ({
    id: `app-message:${item.recipient_id}`,
    kind: 'app-message',
    recipientId: item.recipient_id,
    title: item.title || 'Message dans l’application',
    body: item.body || 'Vous avez reçu un nouveau message.',
    createdAt: item.created_at,
    route: 'notifications'
  }));
  return [
    ...appMessages,
    ...recordEvents(pendingRequests, 'account-request', 'Nouvelle demande de compte', 'users', item => item.full_name || item.email || 'Une demande attend votre examen.'),
    ...recordEvents(data.quotes, 'quote', 'Nouveau devis demandé', 'quotes', item => `${item.full_name || 'Client'} · ${item.plan_name || item.phone || 'demande reçue'}`),
    ...recordEvents(data.contactMessages, 'contact', 'Nouveau message de contact', 'coverage-requests', item => `${item.full_name || 'Visiteur'} · ${item.subject || 'demande reçue'}`),
    ...recordEvents(data.allFeedback, 'feedback', 'Nouvelle appréciation', 'feedback', item => `${item.full_name || 'Client'} · ${item.rating || '-'} / 5`),
    ...recordEvents(data.tickets, 'support-ticket', 'Nouvelle activité support', 'support', item => `${item.client_name || 'Client'} · ${item.title || item.status || 'ticket mis à jour'}`),
    ...recordEvents(data.payments, 'payment', 'Nouveau paiement', 'payments', item => `${item.client_name || 'Client'} · ${Number(item.amount_usd || 0).toLocaleString('fr-FR')} USD`),
    ...recordEvents(data.invoices, 'invoice', 'Facture créée ou mise à jour', 'invoices', item => `${item.invoice_number || 'Facture'} · ${item.client_name || item.status || 'mise à jour'}`),
    ...recordEvents(data.clients, 'client', 'Nouveau client', 'clients', item => item.full_name || item.client_code || 'Fiche client créée'),
    ...recordEvents(newContracts, 'contract', item => item.client_signed_at ? 'Contrat signé par le client' : 'Contrat créé ou mis à jour', 'contracts', item => `${item.contract_number || 'Contrat'} · ${item.client_name || item.status || ''}`),
    ...recordEvents(data.equipmentAssignments, 'equipment', 'Mouvement de matériel', 'equipment', item => `${item.client_name || item.equipment_name || 'Matériel'} · ${item.condition_status || 'affectation mise à jour'}`),
    ...recordEvents(data.budgetEntries, 'budget', 'Mouvement budgétaire', 'budget', item => `${item.title || item.category || 'Budget'} · ${item.entry_type || ''}`),
    ...recordEvents(data.ghislainCashbookEntries, 'cashbook', 'Mouvement du livre de caisse', 'ghislain-cashbook', item => `${item.title || 'Caisse'} · ${item.movement_type || ''}`),
    ...recordEvents(data.ghislainBudgetEntries, 'ghislain-budget', 'Fiche budgétaire ajoutée', 'ghislain-budget', item => `${item.category || 'Budget'} · ${item.title || item.entry_type || ''}`),
    ...(data.unpaidInvoices || []).filter(item => {
      const due = item.due_date ? new Date(item.due_date) : null;
      return due && !Number.isNaN(due.getTime()) && due.getTime() < Date.now() && Number(item.remaining_amount_usd ?? item.total_amount_usd ?? 0) > 0;
    }).map(item => ({
      id: `overdue-invoice:${item.id}:${item.due_date}`,
      kind: 'overdue-invoice',
      title: 'Facture en retard',
      body: `${item.client_name || 'Client'} · ${item.invoice_number || 'Facture'} · échéance ${item.due_date}`,
      createdAt: item.due_date,
      route: 'invoices'
    })),
    ...(data.contracts || []).flatMap(contract => {
      const countdown = subscriptionCountdownForContract(contract, data.invoices || []);
      if (!countdown || countdown.isPaused || countdown.remainingMs <= 0 || countdown.days > 5) return [];
      const expiresAt = countdown.expiresAt?.toISOString?.() || String(countdown.days);
      return [{
        id: `admin-deadline:${contract.id}:${expiresAt}`,
        kind: 'admin-deadline',
        title: 'Échéance d’abonnement proche',
        body: `${contract.client_name || 'Client'} · ${contract.contract_number || 'Contrat'} · ${countdown.days} jour(s) restant(s)`,
        createdAt: null,
        route: 'countdowns'
      }];
    })
  ];
}

function displayDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}

export default function NotificationBell({ data, userKey, isClient, countdown, ready, setActive }) {
  const storageKey = `lwasivanet-notifications-read:${userKey}`;
  const baselineKey = `${storageKey}:baseline`;
  const [readIds, setReadIds] = useState(() => {
    try { const stored = JSON.parse(localStorage.getItem(storageKey) || '[]'); return Array.isArray(stored) ? stored : []; } catch { return []; }
  });
  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const rootRef = useRef(null);
  const events = useMemo(() => buildEvents(data, isClient, countdown), [data, isClient, countdown]);

  useEffect(() => {
    if (!ready || localStorage.getItem(baselineKey)) return;
    const initialRead = events.filter(item => item.kind !== 'app-message' && !item.kind.endsWith('deadline')).map(item => item.id);
    const next = [...new Set([...readIds, ...initialRead])].slice(-1200);
    localStorage.setItem(storageKey, JSON.stringify(next));
    localStorage.setItem(baselineKey, '1');
    setReadIds(next);
  }, [ready, events, baselineKey, storageKey, readIds]);

  useEffect(() => {
    if (!open) return undefined;
    const close = event => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const escape = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, [open]);

  const unread = events.filter(item => !readIds.includes(item.id)).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  function markRead(ids) {
    const next = [...new Set([...readIds, ...ids])].slice(-1200);
    setReadIds(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  }

  async function openNotification(item) {
    markRead([item.id]);
    if (item.kind === 'app-message' && item.recipientId) {
      api.markAppMessageRead(item.recipientId).catch(() => {});
    }
    setOpen(false);
    setActive(item.route);
  }

  async function markAllRead() {
    setMarkingAll(true);
    const ids = unread.map(item => item.id);
    markRead(ids);
    await Promise.all(unread.filter(item => item.kind === 'app-message' && item.recipientId).map(item => api.markAppMessageRead(item.recipientId).catch(() => {})));
    setMarkingAll(false);
  }

  return <div className="notification-bell" ref={rootRef}>
    <button className={`icon-button notification-bell-toggle ${open ? 'active' : ''}`} type="button" title="Notifications" aria-label={`Notifications${unread.length ? `, ${unread.length} non lue(s)` : ''}`} aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <Bell size={19}/>{unread.length > 0 && <span className="notification-bell-count">{unread.length > 99 ? '99+' : unread.length}</span>}
    </button>
    {open && <section className="notification-popover" aria-label="Centre de notifications">
      <header><div><strong>Notifications</strong><span>{unread.length ? `${unread.length} non lue(s)` : 'Tout est à jour'}</span></div>{unread.length > 0 && <button className="notification-mark-all" type="button" disabled={markingAll} onClick={markAllRead}><CheckCheck size={15}/>Tout lire</button>}</header>
      <div className="notification-list">
        {unread.length === 0 ? <p className="notification-empty">Aucune nouvelle notification.</p> : unread.slice(0, 30).map(item => <button className="notification-item" key={item.id} type="button" onClick={() => openNotification(item)}>
          <span className="notification-unread-dot" aria-hidden="true"/><span className="notification-item-copy"><strong>{item.title}</strong><span>{item.body}</span>{displayDate(item.createdAt) && <small>{displayDate(item.createdAt)}</small>}</span><X size={15} className="notification-dismiss-icon" aria-hidden="true"/>
        </button>)}
      </div>
    </section>}
  </div>;
}
