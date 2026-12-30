import { useEffect, useMemo, useRef, useState } from 'react';
import { safePrintDocument } from './lib/print-security.mjs';
import {
  Eye,
  EyeOff,
  LoaderCircle,
  BadgeDollarSign,
  BarChart3,
  BellRing,
  Boxes,
  Building2,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Download,
  FileText,
  Gauge,
  Home,
  Moon,
  LogIn,
  Mail,
  LogOut,
  Menu,
  Pencil,
  Phone,
  Plus,
  Printer,
  Receipt,
  RefreshCcw,
  Send,
  MapPin,
  MessageSquare,
  Router,
  ShieldCheck,
  Sun,
  Timer,
  Ticket,
  Trash2,
  UserPlus,
  Users,
  Wrench,
  Wifi,
  X,
  AlertCircle,
  ArrowRight,
  Globe2,
  Zap
} from 'lucide-react';
import { api, getCurrentUser, setToken, downloadGlobalReport } from './api';
import CoverageZones from './CoverageZones';
import Partners from './Partners';
import Publications from './Publications';
import SiteExperience from './SiteExperience';
import SiteStatistics from './SiteStatistics';
import Correspondences from './Correspondences';
import Backup from './Backup';
import NotificationBell from './NotificationBell';
import { PlanComparator, CoverageRequests } from './HomeTools';
import { subscriptionCountdownForContract } from './lib/subscriptions.mjs';

const COMPANY_LOGO = '/lwasivanet-logo.jpeg';

function CompanyLogo({ className = '' }) {
  return <span className={`company-logo ${className}`}><img src={COMPANY_LOGO} alt="LwasivaNet — Votre fournisseur d’accès Internet" width="1448" height="1086" /></span>;
}

function documentBrand() {
  return `<div class="document-logo"><img src="${new URL(COMPANY_LOGO, window.location.origin).href}" alt="LwasivaNet — Votre fournisseur d’accès Internet" width="1448" height="1086" /></div>`;
}

const adminNav = [
  { id: 'admin-dashboard', label: 'Dashboard', icon: Home },
  { id: 'quotes', label: 'Devis', icon: ClipboardList },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'correspondences', label: 'Correspondance', icon: Mail },
  { id: 'contracts', label: 'Contrats', icon: FileText },
  { id: 'countdowns', label: 'Echeances', icon: Timer },
  { id: 'plans', label: 'Bouquets', icon: Gauge },
  { id: 'publications', label: 'Actualités et conseils', icon: BookOpen },
  { id: 'coverage-requests', label: 'Demandes de couverture', icon: MapPin },
  { id: 'site-statistics', label: 'Statistiques du site', icon: BarChart3 },
  { id: 'partners', label: 'Partenaires', icon: Building2 },
  { id: 'coverage-zones', label: 'Zones de couverture', icon: MapPin },
  { id: 'invoices', label: 'Factures', icon: Receipt },
  { id: 'payments', label: 'Paiements', icon: BadgeDollarSign },
  { id: 'budget', label: 'Budget', icon: Building2 },
  {
    id: 'ghislain',
    label: 'Ghislain',
    icon: BadgeDollarSign,
    children: [
      { id: 'ghislain-cashbook', label: 'Livre de caisse', icon: BookOpen },
      { id: 'ghislain-budget', label: 'Fiche budgetaire', icon: Building2 }
    ]
  },
  { id: 'equipment', label: 'Materiel', icon: Router },
  { id: 'reports', label: 'Rapports', icon: BarChart3 },
  { id: 'backup', label: 'Sauvegarde Excel', icon: Download },
  { id: 'support', label: 'Support', icon: Ticket },
  { id: 'feedback', label: 'Appreciations', icon: MessageSquare },
  { id: 'notifications', label: 'Notifications', icon: Send },
  { id: 'users', label: 'Utilisateurs', icon: UserPlus }
];

const clientNav = [
  { id: 'client-space', label: 'Mon espace', icon: Home },
  { id: 'client-deadline', label: 'Échéance', icon: Timer },
  { id: 'client-contracts', label: 'Mes contrats', icon: FileText },
  { id: 'client-invoices', label: 'Mes factures', icon: Receipt },
  { id: 'client-payments', label: 'Mes reçus', icon: BadgeDollarSign },
  { id: 'client-profile', label: 'Mon profil', icon: Users },
  { id: 'client-complaints', label: 'Reclamations', icon: Ticket }
];

const emptySummary = {
  total_clients: 0,
  active_contracts: 0,
  suspended_contracts: 0,
  unpaid_invoices: 0,
  payments_today_usd: 0,
  open_tickets: 0
};

function money(value) {
  return `${Number(value || 0).toFixed(2)} USD`;
}

function text(value) {
  return value || '.........................................';
}

function todayInputDate() {
  return new Date().toISOString().slice(0, 10);
}

function todayDisplayDate() {
  return new Date().toLocaleDateString('fr-FR');
}

function currentDateTimeInput() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 16);
}

function dateText(value) {
  return value || '..... / ..... / 202...';
}

function isOtherPlanName(name) {
  return name === 'Autre';
}

function clampDueDay(value) {
  const dueDay = Number(value);
  if (!Number.isFinite(dueDay)) return '';
  return String(Math.min(31, Math.max(1, Math.trunc(dueDay))));
}

function bandwidthText(item) {
  return isOtherPlanName(item?.plan_name || item?.name) ? 'Selon accord' : `${item?.bandwidth_mbps || 0} Mbps`;
}

function invoiceTypeLabel(value) {
  const labels = {
    facture: 'Facture',
    proforma: 'Proforma',
    avoir: 'Avoir'
  };
  return labels[value] || text(value);
}

function invoiceStatusLabel(value) {
  const labels = {
    brouillon: 'Brouillon',
    non_reglee: 'Non reglee',
    emise: 'Emise',
    partielle: 'Partielle',
    payee: 'Reglee',
    en_retard: 'En retard',
    annulee: 'Annulee'
  };
  return labels[value] || text(value);
}

async function printHtml(title, html) {
  const win = window.open('', '_blank');
  if (!win) {
    window.alert('Autorisez les fenêtres contextuelles pour imprimer ce document.');
    return;
  }
  win.opener = null;
  win.document.write(safePrintDocument(html));
  win.document.close();
  win.document.title = title;
  await Promise.all(Array.from(win.document.images, (image) => image.decode().catch(() => {})));
  await win.document.fonts.ready;
  if (!win.closed) { win.focus(); win.print(); }
}

function documentStamp() {
  return `<div class="stamp">
                <div class="stamp-inner">
                  <strong>LWASIVA</strong>
                  <span>NET</span>
                  <em>Goma - RDC</em>
                  <em>Votre FAI</em>
                </div>
              </div>`;
}

function documentStyles() {
  return `
    <style>
      @page{size:A4;margin:14mm}
      *{box-sizing:border-box}
      body{font-family:Arial,sans-serif;color:#111;line-height:1.45;font-size:12.5px;margin:0}
      .doc{max-width:820px;margin:0 auto}
      .compact-doc{max-width:680px}
      .doc-header{display:flex;justify-content:space-between;gap:18px;border-bottom:3px solid #08765d;padding-bottom:12px;margin-bottom:14px}
      .compact-header{padding-bottom:8px;margin-bottom:8px}
      .document-logo{width:260px;height:65px;overflow:hidden;background:white;border-radius:4px}
      .document-logo img{display:block;width:100%;height:100%;object-fit:cover;object-position:center}
      .compact-doc .document-logo{width:220px;height:55px}
      .brand-title{font-size:24px;font-weight:800;color:#044a3c;letter-spacing:0}
      .compact-doc .brand-title{font-size:20px}
      .brand-sub{color:#555;margin-top:3px}
      .doc-title{text-align:right}
      .doc-title h1{font-size:18px;margin:0 0 6px;text-transform:uppercase}
      .badge{display:inline-block;padding:5px 9px;border-radius:999px;background:#fff3d1;color:#5c3d00;font-weight:700}
      .report-meta{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 16px}
      .report-meta div{border:1px solid #d7e2de;border-radius:7px;padding:9px 10px;background:#f6faf8}
      .report-meta span{display:block;color:#687770;font-size:9px;text-transform:uppercase;letter-spacing:.06em}
      .report-meta strong{display:block;margin-top:3px;color:#14211d;font-size:12px}
      .box{border:1px solid #cfd8d4;border-radius:8px;padding:10px 12px;margin:10px 0;background:#fbfdfc}
      .compact-box,.compact-doc .box{padding:8px 10px;margin:7px 0}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
      .compact-grid{gap:8px}
      .field-line{display:flex;gap:6px;margin:4px 0}.field-line strong{min-width:130px;color:#044a3c}
      .compact-doc .field-line strong{min-width:78px}
      h2{font-size:13px;color:#044a3c;margin:14px 0 6px;text-transform:uppercase}
      .compact-doc h2{font-size:12px;margin:6px 0 4px}
      p{margin:6px 0}
      table{width:100%;border-collapse:collapse;margin:8px 0 12px}
      .compact-doc table{margin:4px 0}
      thead{display:table-header-group}
      th{background:#08765d;color:#fff;text-transform:uppercase;font-size:10px;letter-spacing:.035em}
      th,td{border:1px solid #bfcac5;padding:6px;text-align:left;vertical-align:top}
      tbody tr:nth-child(even){background:#f4f8f7}
      tbody tr:last-child td{font-weight:700}
      .compact-doc th,.compact-doc td{padding:4px 6px}
      .selected{background:#e8f7f2;font-weight:700}
      .signature{display:grid;grid-template-columns:1fr 1fr;gap:38px;margin-top:24px}
      .compact-signature{gap:24px;margin-top:12px}
      .signature-box{min-height:150px;border-top:1px solid #111;padding-top:8px}
      .compact-signature .signature-box{min-height:76px}
      .compact-signature .operator-signature{min-height:150px}
      .operator-signature{position:relative;min-height:150px;overflow:hidden}
      .operator-signature>*:not(.stamp){position:relative;z-index:2}
      .signature-line{height:28px;border-bottom:1px solid #111;margin:8px 0 4px;width:74%}
      .stamp{position:absolute;left:58px;top:34px;z-index:1;width:106px;height:106px;border:3px solid rgba(0,0,0,.22);border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;color:rgba(0,0,0,.28);font-weight:800;text-transform:uppercase;transform:rotate(-10deg);opacity:.58}
      .stamp:before{content:"";position:absolute;inset:8px;border:1.5px solid rgba(0,0,0,.22);border-radius:50%}
      .stamp-inner{position:relative;z-index:1;display:grid;gap:1px;font-size:8.5px;line-height:1.08}
      .stamp-inner strong{font-size:11.5px;letter-spacing:0}
      .stamp-inner em{font-style:normal;font-size:7.5px}
      .small{font-size:11px;color:#555}
      .report-signatures{display:grid;grid-template-columns:1fr 1fr;gap:70px;margin-top:36px}
      .report-signatures div{min-height:74px;border-top:1px solid #71817b;padding-top:7px;color:#555;font-size:10px}
      .report-signatures strong{display:block;color:#14211d;font-size:11px}
      .footer{border-top:1px solid #cfd8d4;margin-top:18px;padding-top:8px;color:#555;font-size:10px;text-align:center}
      @media print{.doc{max-width:none}.box,.report-meta{break-inside:avoid}tr{break-inside:avoid}.report-signatures,.signature{break-inside:avoid}}
    </style>`;
}

function selectedMark(name, current) {
  return name === current ? '[X]' : '[ ]';
}

function dateInputValue(value) {
  return value ? String(value).slice(0, 10) : '';
}

function dateTimeInputValue(value) {
  return value ? String(value).replace(' ', 'T').slice(0, 16) : '';
}

function positiveAmount(value) {
  const amount = Number(value || 0);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

function invoiceRemaining(item) {
  return Math.max(0, Number(item?.total_amount_usd || 0) - Number(item?.paid_amount_usd || 0));
}

function App() {
  const [active, setActive] = useState(() => {
    const section = new URLSearchParams(window.location.search).get('section');
    if (localStorage.getItem('lwasiva_token')) return section || 'admin-dashboard';
    return section === 'register' ? 'register' : 'home';
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useEffect(() => {
    if (!sidebarOpen) return;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setSidebarOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [sidebarOpen]);
  const [expandedNavGroups, setExpandedNavGroups] = useState({ ghislain: false });
  const [tokenState, setTokenState] = useState(localStorage.getItem('lwasiva_token') || '');
  const [currentUser, setCurrentUser] = useState(getCurrentUser());
  const [theme, setTheme] = useState(localStorage.getItem('lwasiva_theme') || 'light');
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState('');
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState({
    summary: emptySummary,
    plans: [],
    clients: [],
    contracts: [],
    balances: [],
    equipmentStatus: [],
    invoices: [],
    unpaidInvoices: [],
    payments: [],
    kits: [],
    equipmentAssignments: [],
    tickets: [],
    quotes: [],
    users: [],
    accountRequests: [],
  notificationLogs: [],
    appMessages: [],
    adminAppMessages: [],
    publicFeedback: [],
    contactMessages: [],
    allFeedback: [],
    budgetSummary: { summary: { total_recettes_usd: 0, total_depenses_usd: 0, solde_usd: 0 }, byCategory: [] },
    budgetCategories: [],
    budgetEntries: [],
    ghislainSummary: {
      cashbook: { total_entrees_usd: 0, total_sorties_usd: 0, solde_usd: 0 },
      budget: { total_prevu_usd: 0, total_realise_usd: 0, ecart_usd: 0 }
    },
    ghislainCashbookEntries: [],
    ghislainBudgetEntries: [],
    clientSpace: { client: null, contracts: [], invoices: [], payments: [], tickets: [], equipmentStatus: [] }
  });

  const isLoggedIn = Boolean(tokenState);
  const isClient = currentUser?.role === 'client';
  const profileName = isClient ? data.clientSpace.client?.full_name || currentUser?.fullName : currentUser?.fullName;
  const clientActiveContract = data.clientSpace.contracts.find(contract => contract.status === 'actif') || data.clientSpace.contracts[0];
  const clientCountdown = clientActiveContract ? subscriptionCountdownForContract(clientActiveContract, data.clientSpace.invoices) : null;
  const navItems = isClient
    ? clientNav.map(item => item.id === 'client-deadline' && clientCountdown ? { ...item, label: `Échéance · ${clientCountdown.isPaused ? 'pause' : `${Math.max(0, clientCountdown.days)} j`}` } : item)
    : adminNav.filter(item => (item.id !== 'correspondences' || ['admin', 'manager'].includes(currentUser?.role)) && (item.id !== 'backup' || currentUser?.role === 'admin'));
  const flatNavItems = useMemo(() => navItems.flatMap((item) => item.children || [item]), [navItems]);

  useEffect(() => {
    const activeGroup = navItems.find((item) => item.children?.some((child) => child.id === active));
    if (activeGroup) {
      setExpandedNavGroups((previous) => ({ ...previous, [activeGroup.id]: true }));
    }
  }, [active, navItems]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('lwasiva_theme', theme);
  }, [theme]);

  async function loadAll({ quiet = false } = {}) {
    if (!quiet) setLoading(true);
    try {
      const plansRequest = api.plans().then(plans => {
        setData(previous => ({ ...previous, plans }));
        setPlansError('');
        return plans;
      }).catch(() => {
        setPlansError('Les bouquets sont momentanément indisponibles. Réessayez dans un instant.');
        return data.plans;
      }).finally(() => setPlansLoading(false));
      const feedbackRequest = api.publicFeedback().then(publicFeedback => {
        setData(previous => ({ ...previous, publicFeedback }));
        return publicFeedback;
      }).catch(() => data.publicFeedback);
      const [publicPlans, publicFeedback] = await Promise.all([plansRequest, feedbackRequest]);
      if (!isLoggedIn) {
        setData((previous) => ({ ...previous, plans: publicPlans, publicFeedback }));
        return;
      }

      if (isClient) {
        const [clientSpace, appMessages] = await Promise.all([
          api.clientSpace().catch(() => ({ client: null, contracts: [], invoices: [], payments: [], tickets: [], equipmentStatus: [] })),
          api.appMessages().catch(() => [])
        ]);
        setData((previous) => ({ ...previous, plans: publicPlans, clientSpace, appMessages }));
        return;
      }

      const [summary, clients, contracts, balances, equipmentStatus, invoices, unpaidInvoices, payments, kits, equipmentAssignments, tickets, quotes, users, accountRequests, notificationLogs, appMessages, adminAppMessages, contactMessages, allFeedback, budgetSummary, budgetCategories, budgetEntries, ghislainSummary, ghislainCashbookEntries, ghislainBudgetEntries] =
        await Promise.all([
          api.summary().catch(() => emptySummary),
          api.clients().catch(() => []),
          api.contracts().catch(() => []),
          api.balances().catch(() => []),
          api.equipmentStatus().catch(() => []),
          api.invoices().catch(() => []),
          api.unpaidInvoices().catch(() => []),
          api.payments().catch(() => []),
          api.kits().catch(() => []),
          api.equipmentAssignments().catch(() => []),
          api.tickets().catch(() => []),
          api.quotes().catch(() => []),
          api.users().catch(() => []),
          api.accountRequests().catch(() => []),
          api.notificationLogs().catch(() => []),
          api.appMessages().catch(() => []),
          api.adminAppMessages().catch(() => []),
          api.contactMessages().catch(() => []),
          api.allFeedback().catch(() => []),
          api.budgetSummary().catch(() => ({ summary: { total_recettes_usd: 0, total_depenses_usd: 0, solde_usd: 0 }, byCategory: [] })),
          api.budgetCategories().catch(() => []),
          api.budgetEntries().catch(() => []),
          api.ghislainSummary().catch(() => ({
            cashbook: { total_entrees_usd: 0, total_sorties_usd: 0, solde_usd: 0 },
            budget: { total_prevu_usd: 0, total_realise_usd: 0, ecart_usd: 0 }
          })),
          api.ghislainCashbookEntries().catch(() => []),
          api.ghislainBudgetEntries().catch(() => [])
        ]);

      setData({
        summary,
        plans: publicPlans,
        clients,
        contracts,
        balances,
        equipmentStatus,
        invoices,
        unpaidInvoices,
        payments,
        kits,
        equipmentAssignments,
        tickets,
        quotes,
        users,
        accountRequests,
        notificationLogs,
        appMessages,
        adminAppMessages,
        publicFeedback,
        contactMessages,
        allFeedback,
        budgetSummary,
        budgetCategories,
        budgetEntries,
        ghislainSummary,
        ghislainCashbookEntries,
        ghislainBudgetEntries,
        clientSpace: { client: null, contracts: [], invoices: [], payments: [], tickets: [], equipmentStatus: [] }
      });
    } finally {
      setHasLoadedData(true);
      if (!quiet) setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [tokenState]);

  useEffect(() => {
    if (isLoggedIn) return;
    const refresh = () => { if (!document.hidden) loadAll(); };
    window.addEventListener('focus', refresh);
    const interval = window.setInterval(refresh, 60000);
    return () => { window.removeEventListener('focus', refresh); window.clearInterval(interval); };
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) return undefined;
    let refreshing = false;
    const refresh = async () => {
      if (document.hidden || refreshing) return;
      refreshing = true;
      try { await loadAll({ quiet: true }); } catch { /* Keep the current view if the connection is temporarily unavailable. */ } finally { refreshing = false; }
    };
    window.addEventListener('focus', refresh);
    const interval = window.setInterval(refresh, 60000);
    return () => { window.removeEventListener('focus', refresh); window.clearInterval(interval); };
  }, [isLoggedIn]);

  function notify(message, type = 'success') {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3600);
  }

  async function submit(handler, successMessage) {
    setBusy(true);
    try {
      await handler();
      notify(successMessage);
      await loadAll();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    setToken('');
    setTokenState('');
    setCurrentUser(null);
    setActive('home');
    // Drop in-memory private records as well as the session token.
    window.location.hash = 'home';
    window.location.reload();
  }

  function onLoggedIn(token) {
    setToken(token);
    setTokenState(token);
    setHasLoadedData(false);
    const user = getCurrentUser();
    setCurrentUser(user);
    setActive(user?.role === 'client' ? 'client-space' : 'admin-dashboard');
    notify('Connexion reussie');
  }

  const activeTitle = useMemo(() => {
    if (!isLoggedIn) return active === 'login' ? 'Connexion' : 'Accueil';
    return flatNavItems.find((item) => item.id === active)?.label || 'Dashboard';
  }, [active, isLoggedIn, flatNavItems]);

  if (!isLoggedIn) {
    return (
      <PublicShell active={active} setActive={setActive} toast={toast} theme={theme} setTheme={setTheme}>
        {active === 'login' ? (
          <LoginPanel onLoggedIn={onLoggedIn} notify={notify} />
        ) : active === 'register' ? (
          <ClientRegistrationPanel submit={submit} busy={busy} setActive={setActive} />
        ) : (
          <PublicHome plansLoading={plansLoading} plansError={plansError} retryPlans={loadAll} plans={data.plans} feedback={data.publicFeedback} submit={submit} setActive={setActive} busy={busy} />
        )}
      </PublicShell>
    );
  }

  return (
    <div className={`app-shell ${isClient ? 'client-shell' : 'admin-shell'}`}>
      <aside id="workspace-navigation" className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand">
          <CompanyLogo />
          <div>
            <strong>LWASIVA_NET</strong>
            <span>{isClient ? 'Espace client' : 'NOC · Opérations Goma'}</span>
          </div>
        </div>

        <span className="sidebar-section-label">Menu principal</span>
        <nav className="nav-list">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const hasChildren = Boolean(item.children?.length);
            const groupActive = hasChildren && item.children.some((child) => child.id === active);

            if (hasChildren) {
              const isOpen = expandedNavGroups[item.id] || groupActive;

              return (
                <div className={`nav-group ${isOpen ? 'open' : ''}`} style={{ '--nav-index': index }} key={item.id}>
                  <button
                    type="button"
                    className={`nav-parent ${groupActive ? 'active' : ''}`}
                    onClick={() => setExpandedNavGroups((previous) => ({ ...previous, [item.id]: !isOpen }))}
                    title={item.label}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                    <ChevronDown size={14} className="nav-chevron" />
                  </button>
                  <div className="nav-sublist">
                    {item.children.map((child) => {
                      const ChildIcon = child.icon;
                      return (
                        <button
                          type="button"
                          key={child.id}
                          className={`nav-child ${active === child.id ? 'active' : ''}`}
                          onClick={() => {
                            setActive(child.id);
                            setSidebarOpen(false);
                          }}
                          title={child.label}
                        >
                          <ChildIcon size={16} />
                          <span>{child.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            }

            return (
              <button
                key={item.id}
                style={{ '--nav-index': index }}
                className={active === item.id ? 'active' : ''}
                onClick={() => {
                  setActive(item.id);
                  setSidebarOpen(false);
                }}
                title={item.label}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-status">
          <span><ShieldCheck size={14} /> Espace de gestion</span>
          <small>Goma, Nord-Kivu</small>
        </div>
      </aside>

      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Fermer le menu" onClick={() => setSidebarOpen(false)} />}
      <main className="main">
        <header className="topbar">
          <button className="icon-button mobile-only" onClick={() => setSidebarOpen((value) => !value)} title="Menu" aria-expanded={sidebarOpen} aria-controls="workspace-navigation">
            <Menu size={20} />
          </button>
          <CompanyLogo className="mobile-header-logo" />
          <div className="topbar-title">
            <span>{isClient ? 'Espace client' : 'Administration'}</span>
            <h1>{activeTitle}</h1>
          </div>
          <div className="topbar-actions">
            <NotificationBell data={data} userKey={currentUser?.id || currentUser?.email || currentUser?.role || 'user'} isClient={isClient} countdown={clientCountdown} ready={hasLoadedData} setActive={setActive} />
            <div className="topbar-profile">
              <span>{String(profileName || 'LW').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
              <div><strong>{profileName || 'LWASIVA_NET'}</strong><small>{isClient ? 'Client' : 'Administrateur'}</small></div>
            </div>
            <button className="icon-button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} title="Changer le theme">
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button className="icon-button" onClick={loadAll} title="Actualiser">
              <RefreshCcw size={18} className={loading ? 'spin' : ''} />
            </button>
            <button className="text-button" onClick={logout}>
              <LogOut size={17} />
              Session
            </button>
          </div>
        </header>

        {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
        {busy && <LoadingOverlay />}

        <section className="content">
          {!isClient && active === 'admin-dashboard' && <Dashboard data={data} currentUser={currentUser} />}
          {!isClient && active === 'quotes' && <Quotes data={data} submit={submit} />}
          {!isClient && active === 'clients' && <Clients data={data} submit={submit} />}
          {!isClient && active === 'contracts' && <Contracts data={data} submit={submit} canClearSignature={currentUser?.role === 'admin'} />}
          {!isClient && active === 'countdowns' && <Countdowns data={data} submit={submit} canEdit={['admin', 'manager'].includes(currentUser?.role)} />}
          {!isClient && active === 'plans' && <Plans data={data} submit={submit} canEdit={['admin', 'manager'].includes(currentUser?.role)} />}
          {!isClient && active === 'publications' && <Publications admin canEdit={['admin', 'manager'].includes(currentUser?.role)} />}
          {!isClient && active === 'coverage-requests' && <CoverageRequests messages={data.contactMessages} />}
          {!isClient && active === 'site-statistics' && <SiteStatistics />}
          {!isClient && active === 'partners' && <Partners admin canEdit={['admin', 'manager'].includes(currentUser?.role)} />}
          {!isClient && active === 'coverage-zones' && <CoverageZones admin canEdit={['admin', 'manager'].includes(currentUser?.role)} />}
          {!isClient && active === 'invoices' && <Invoices data={data} submit={submit} />}
          {!isClient && active === 'payments' && <Payments data={data} submit={submit} />}
          {!isClient && active === 'budget' && <Budget data={data} submit={submit} />}
          {!isClient && active === 'ghislain-cashbook' && <GhislainWorkspace data={data} submit={submit} mode="cashbook" />}
          {!isClient && active === 'ghislain-budget' && <GhislainWorkspace data={data} submit={submit} mode="budget" />}
          {!isClient && active === 'equipment' && <Equipment data={data} submit={submit} />}
          {!isClient && active === 'reports' && <Reports data={data} canExportGlobal={currentUser?.role === 'admin'} />}
          {!isClient && active === 'backup' && currentUser?.role === 'admin' && <Backup data={data} />}
          {!isClient && active === 'support' && <Support data={data} submit={submit} />}
          {!isClient && active === 'feedback' && <FeedbackAdmin data={data} submit={submit} />}
          {!isClient && active === 'notifications' && <Notifications data={data} submit={submit} />}
          {!isClient && active === 'users' && <UsersAdmin data={data} submit={submit} />}
          {isClient && active === 'client-space' && <ClientSpace data={data.clientSpace} messages={data.appMessages} setActive={setActive} />}
          {isClient && active === 'client-deadline' && <ClientDeadline contract={clientActiveContract} countdown={clientCountdown} />}
          {isClient && active === 'client-profile' && <ClientProfile data={data.clientSpace} submit={submit} />}
          {isClient && active === 'client-payments' && <ClientPayments data={data.clientSpace} />}
          {isClient && active === 'client-contracts' && <ClientContracts data={data.clientSpace} submit={submit} busy={busy} />}
          {!isClient && active === 'correspondences' && <Correspondences data={data} submit={submit} />}
          {isClient && active === 'client-invoices' && <ClientInvoices data={data.clientSpace} />}
          {isClient && active === 'client-complaints' && <ClientComplaints data={data.clientSpace} submit={submit} />}
        </section>
      </main>
    </div>
  );
}

function Toast({ toast, onClose }) {
  const isError = toast.type === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div className={`toast ${isError ? 'error' : 'success'}`}>
      <span className="toast-icon"><Icon size={20} /></span>
      <span>{toast.message}</span>
      {onClose && (
        <button className="toast-close" onClick={onClose} title="Fermer">
          <X size={16} />
        </button>
      )}
    </div>
  );
}

function LoadingOverlay() {
  return (
    <div className="loading-overlay">
      <div className="loading-box">
        <span className="loader" />
        <strong>Traitement en cours...</strong>
      </div>
    </div>
  );
}

function PublicShell({ active, setActive, toast, theme, setTheme, children }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  function navigate(page) {
    setActive(page);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openSection(sectionId) {
    setActive('home');
    setMobileNavOpen(false);
    window.setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }

  return (
    <div className="public-shell">
      <SiteExperience active={active} />
      <header className="public-header">
        <div className="public-header-inner">
          <div className="brand public-brand">
            <CompanyLogo />
            <div className="public-brand-copy">
              <strong>LWASIVA_NET</strong>
              <span>Internet haut debit a Goma</span>
            </div>
          </div>
          <button className="public-menu-toggle" onClick={() => setMobileNavOpen((open) => !open)} aria-expanded={mobileNavOpen} aria-controls="public-navigation" aria-label={mobileNavOpen ? 'Fermer le menu' : 'Ouvrir le menu'}>
            {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <nav id="public-navigation" className={`public-nav ${mobileNavOpen ? 'open' : ''}`} aria-label="Navigation publique">
            <button className={`nav-pill ${active === 'home' ? 'active' : ''}`} onClick={() => navigate('home')} title="Accueil" aria-label="Accueil">
              <span>Accueil</span>
            </button>
            <button data-track="offers" onClick={() => openSection('offres')} className="nav-pill optional-nav" title="Nos offres">
              <span>Offres</span>
            </button>
            <button onClick={() => openSection('installation')} className="nav-pill optional-nav" title="Installation et suivi">
              <span>Installation</span>
            </button>
            <button onClick={() => openSection('avis')} className="nav-pill optional-nav" title="Avis clients">
              <span>Avis clients</span>
            </button>
            <button onClick={() => openSection('contact')} className="nav-pill optional-nav" title="Nous contacter">
              <span>Contact</span>
            </button>
            <button onClick={() => openSection('faq')} className="nav-pill optional-nav">FAQ</button>
            <button className="public-icon-button theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} title="Changer le theme" aria-label="Changer le theme">
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button className={`nav-pill login-nav ${active === 'login' ? 'active' : ''}`} data-track="login" onClick={() => navigate('login')} title="Connexion" aria-label="Connexion">
              <span>Connexion</span>
            </button>
            <button className={`nav-pill register-nav ${active === 'register' ? 'active' : ''}`} data-track="register" onClick={() => navigate('register')} title="Creer un compte" aria-label="Creer un compte">
              <span>Creer un compte</span>
            </button>
          </nav>
        </div>
      </header>
      {toast && <Toast toast={toast} />}
      {children}
      <footer className="public-footer">
        <div className="public-footer__main">
          <div className="public-footer__brand">
            <CompanyLogo />
            <div className="footer-brand-description"><p>Internet local, fiable et suivi pour les foyers et entreprises de Goma.</p><span>Votre satisfaction, notre priorité.</span></div>
          </div>
          <div><strong>Navigation</strong><button onClick={() => navigate('home')}>Accueil</button><button data-track="offers" onClick={() => openSection('offres')}>Nos offres</button><button onClick={() => openSection('installation')}>Installation</button></div>
          <div><strong>Votre espace</strong><button data-track="login" onClick={() => navigate('login')}>Connexion</button><button data-track="register" onClick={() => navigate('register')}>Creer un compte</button><button onClick={() => openSection('contact')}>Contact</button></div>
          <div><strong>Nous contacter</strong><a href="tel:+243980208012">+243 980 208 012</a><a href="mailto:sagelusenge@lwasivanet.com">sagelusenge@lwasivanet.com</a><span>Goma, Nord-Kivu</span></div>
        </div>
        <p className="site-measurement-note">Nous mesurons les pages vues et les clics sur les actions principales, sans cookie analytique ni identifiant de visiteur. Les préférences de non-suivi de votre navigateur sont respectées.</p>
        <div className="public-footer__bottom"><span>© {new Date().getFullYear()} LWASIVA_NET</span><a href="https://www.tiktok.com/@lwasivanet" target="_blank" rel="noopener noreferrer" aria-label="TikTok @lwasivanet (nouvel onglet)">TikTok · @lwasivanet</a><span>Connexion locale. Impact reel.</span></div>
      </footer>
      <a className="mobile-whatsapp" href="https://wa.me/243980208012?text=Bonjour%20LwasivaNet%2C%20je%20souhaite%20des%20informations." target="_blank" rel="noopener noreferrer" aria-label="Contacter LwasivaNet sur WhatsApp (nouvel onglet)"><MessageSquare size={20} />WhatsApp</a>
    </div>
  );
}

function PublicHome({ plans, feedback, submit, setActive, busy, plansLoading, plansError, retryPlans }) {
  const publicPlans = plans.filter((plan) => !isOtherPlanName(plan.name) && Number(plan.is_active) !== 0);
  const [form, setForm] = useState({
    fullName: '',
    clientType: 'particulier',
    phone: '',
    email: '',
    address: '',
    planId: '',
    intendedUsage: '',
    message: ''
  });
  const [contactForm, setContactForm] = useState({ fullName: '', phone: '', email: '', subject: '', message: '' });
  const [feedbackForm, setFeedbackForm] = useState({ fullName: '', neighborhood: '', rating: 5, comment: '' });

  return (
    <>
      <section className="hero">
        <div className="hero-ambient" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="hero-content">
          <span className="hero-kicker"><Globe2 size={15} /> Internet haut débit · Goma, Nord-Kivu</span>
          <h1><span>LwasivaNet, Internet à Goma.</span><span>Construire ensemble.</span></h1>
          <p>LWASIVA_NET fournit une connexion Internet sans fil fiable aux foyers et entreprises de Goma, avec une installation suivie et un support de proximite.</p>
          <div className="hero-actions">
            <a href="#devis" className="primary-link">Demander un devis</a>
            <button className="secondary-link" onClick={() => setActive('login')}>Acceder a mon espace</button>
          </div>
          <div className="hero-stats">
            <div><ShieldCheck size={17} /><span><strong>Contrat clair</strong>Suivi transparent</span></div>
            <div><Wifi size={17} /><span><strong>5 a 30 Mbps</strong>Selon votre besoin</span></div>
            <div><Wrench size={17} /><span><strong>Equipe locale</strong>Installation a Goma</span></div>
          </div>
        </div>
        <div className="hero-network">
          <div className="coverage-card">
            <header><span><i /> Votre connexion locale</span><Wifi size={20} /></header>
            <div className="coverage-card__signal" aria-hidden="true">
              <span className="coverage-orbit coverage-orbit--one" />
              <span className="coverage-orbit coverage-orbit--two" />
              <span className="coverage-router"><Router size={32} /></span>
            </div>
            <div className="coverage-card__rows">
              <div><Globe2 /><span><small>Zone desservie</small><strong>Goma, Nord-Kivu</strong></span></div>
              <div><Zap /><span><small>Debit disponible</small><strong>Jusqu'a 30 Mbps</strong></span></div>
              <div><ShieldCheck /><span><small>Accompagnement</small><strong>Installation et support</strong></span></div>
            </div>
            <footer><span>LWASIVA_NET</span><b>Connexion locale. Impact reel.</b></footer>
          </div>
        </div>
      </section>

      <section className="public-contact-strip">
        <div className="reveal-card">
          <Phone size={18} />
          <span>Contact officiel</span>
          <strong><a href="tel:+243980208012">+243 980 208 012</a></strong>
        </div>
        <div className="reveal-card">
          <Send size={18} />
          <span>E-mail professionnel</span>
          <strong><a href="mailto:sagelusenge@lwasivanet.com">sagelusenge@lwasivanet.com</a></strong>
        </div>
        <div className="reveal-card">
          <ShieldCheck size={18} />
          <span>Zone</span>
          <strong>Goma, Nord-Kivu</strong>
        </div>
        <div className="reveal-card">
          <Wifi size={18} />
          <span>Technologie</span>
          <strong>Liaison sans fil</strong>
        </div>
      </section>

      <section className="public-section pricing-section" id="offres">
        <div className="pricing-heading"><div><span className="section-eyebrow"><Wifi size={16} /> TARIFICATION FORFAITAIRE TRANSPARENTE</span><h2>Nos offres Internet</h2><p>Des formules conçues pour chaque besoin à Goma.<br />Assistance locale et activation sous contrat clair.</p></div><aside><ShieldCheck size={22} /><p><strong>Un abonnement en toute clarté.</strong>Les conditions du service et de l’installation sont précisées dans votre contrat.</p></aside></div>
        <div className="stitch-pricing-grid">
          {plansLoading && <p role="status">Chargement des bouquets…</p>}
          {plansError && <div role="alert"><p>{plansError}</p><button type="button" className="small-button" onClick={retryPlans}>Réessayer</button></div>}
          {!plansLoading && !plansError && !publicPlans.length && <p>Les offres seront disponibles prochainement.</p>}
          {publicPlans.map((plan, index) => {
            const featured = plan.name === 'Stream Plus';
            const premium = plan.name === 'Pro Ultra';
            const Icon = premium ? Building2 : featured ? Zap : Home;
            return <article className={`offer-card ${featured ? 'offer-card--featured' : ''} ${premium ? 'offer-card--premium' : ''}`} key={plan.id}>
              {featured && <span className="offer-ribbon">LE CHOIX POLYVALENT</span>}
              <div className="offer-top"><span>{premium ? 'HAUTE PERFORMANCE' : featured ? 'TÉLÉTRAVAIL & FAMILLE' : 'POUR VOTRE QUOTIDIEN'}</span><Icon size={23} /></div>
              <h3>{plan.name}</h3><p className="offer-description">{plan.recommended_usage}</p>
              <div className="offer-speed"><strong>{plan.bandwidth_mbps}</strong><span>Mbps</span></div>
              <div className="offer-price"><strong>{money(plan.monthly_price_usd)}</strong><span>/ mois</span></div>
              <ul className="offer-benefits"><li><CheckCircle2 size={16} />{premium ? 'Pour les usages intensifs et plusieurs utilisateurs' : featured ? 'Streaming HD et appels vidéo' : 'Navigation et réseaux sociaux'}</li><li><CheckCircle2 size={16} />Kit antenne CPE et routeur Wi-Fi</li><li><CheckCircle2 size={16} />Installation et configuration accompagnées</li><li><CheckCircle2 size={16} />Assistance technique à Goma</li></ul>
              <a className="offer-cta" href="#devis" onClick={() => setForm((current) => ({ ...current, planId: String(plan.id) }))}>Choisir {plan.name}</a>
            </article>;
          })}
        </div>
        {!plansLoading && plansError && publicPlans.length === 0 && <div className="offers-unavailable"><Wifi size={24} /><div><strong>Les offres sont momentanément indisponibles.</strong><p>Contactez notre équipe pour connaître les bouquets et tarifs disponibles.</p></div><a href="#devis">Demander un devis</a></div>}
        <p className="pricing-footnote">Kit et frais d’installation précisés sur devis. Faisabilité technique vérifiée à votre adresse.</p>
      </section>

      <PlanComparator plans={plans} loading={plansLoading} error={plansError} onChoose={plan => setForm(current => ({...current, planId:String(plan.id)}))} />

      <section className="technology-section" id="technologie"><div className="section-intro"><span>LA TECHNOLOGIE AU SERVICE DE VOTRE QUOTIDIEN</span><h2>La technologie sans fil<br />au service de Goma.</h2><p>À Goma, nous vous accompagnons de l’installation à votre utilisation quotidienne.</p></div><div className="public-section info-grid">
        <InfoCard icon={Building2} title="Entreprise" text="LWASIVA_NET fournit un acces Internet haut debit par liaison sans fil dans la ville de Goma." />
        <InfoCard icon={ShieldCheck} title="Contrat clair" text="Chaque abonnement est encadre par un contrat, une periode d essai et une interdiction de revente." />
        <InfoCard icon={Boxes} title="Kit installation" text="Antenne CPE, routeur Wi-Fi, cablage et accessoires, avec paiement possible par tranches." />
        <InfoCard icon={Phone} title="Support" text="Une equipe technique suit les pannes, interventions et demandes des abonnes." />
      </div></section>

      <section className="enterprise-band" id="entreprises"><div className="enterprise-inner">
        <div className="enterprise-copy"><span className="section-eyebrow">B2B & ORGANISATIONS NON GOUVERNEMENTALES</span><h2>Une connectivité taillée pour l’exigence de votre entreprise</h2><p>Hôtels, bureaux, commerces et organisations : construisons une solution adaptée à vos équipes, à vos usages et à vos sites à Goma.</p><div className="enterprise-benefits"><div><ShieldCheck size={24} /><h3>Liaison dédiée</h3><p>Une étude de faisabilité pour vos besoins de connexion point-à-point.</p></div><div><Phone size={24} /><h3>Accompagnement local</h3><p>Un interlocuteur pour l’installation et le suivi de votre connexion.</p></div></div><a href="#devis" className="primary-link" onClick={() => setForm((current) => ({ ...current, clientType: 'entreprise' }))}>Demander une étude personnalisée</a></div>
        <figure className="enterprise-image"><img src="/network-equipment.jpg" alt="Équipements réseau pour la connexion Internet" loading="lazy" /><figcaption><span>INFRASTRUCTURE & ACCOMPAGNEMENT</span><strong>Votre activité mérite une connexion bien pensée.</strong></figcaption></figure>
      </div></section>

      <section className="public-section deployment-section" id="installation">
        <div className="section-intro"><span>DÉPLOIEMENT TRANSPARENT</span><h2>Installation et suivi pas à pas</h2><p>Du premier test de faisabilité jusqu’à l’activation complète,<br />notre équipe locale vous accompagne.</p></div>
        <div className="deployment-grid">
          {[
            ['01', ClipboardList, 'Demande', 'Remplissez le formulaire ou contactez-nous avec votre adresse exacte à Goma.', 'VOTRE PREMIER CONTACT'],
            ['02', ShieldCheck, 'Validation', 'Notre équipe vérifie la visibilité radio et la faisabilité de l’installation.', 'ÉTUDE TECHNIQUE'],
            ['03', FileText, 'Contrat & kit', 'Les conditions sont précisées dans le contrat. Nous installons l’antenne CPE et le routeur.', 'INSTALLATION ACCOMPAGNÉE'],
            ['04', Wifi, 'Activation', 'Votre bouquet est activé après configuration et vérification de votre connexion.', 'BIENVENUE SUR LE RÉSEAU']
          ].map(([number, Icon, title, description, label]) => <article key={number} className={`deployment-card ${number === '04' ? 'deployment-card--active' : ''}`}><span className="deployment-number" aria-hidden="true">{number}</span><h3><Icon size={20} />{title}</h3><p>{description}</p><small>{label}</small></article>)}
        </div>
      </section>

      <section className="public-section coverage-section" id="couverture">
        <div><span className="section-eyebrow">ZONE D’INTERVENTION · GOMA, NORD-KIVU</span><h2>Votre adresse, notre point de départ.</h2><p>La réception dépend de votre emplacement et de la visibilité vers un relais. Indiquez votre quartier et votre avenue : notre équipe vérifiera la faisabilité avant de confirmer l’installation.</p><a href="#devis" className="primary-link" onClick={() => setForm((current) => ({ ...current, message: current.message || 'Je souhaite vérifier la couverture à mon adresse.' }))}>Demander une vérification de couverture</a></div>
        <div className="coverage-explainer"><MapPin size={40} /><h3>Vérification sur votre site</h3><ul><li>Adresse et emplacement du bâtiment</li><li>Visibilité et qualité du signal</li><li>Choix et positionnement du kit</li><li>Proposition et conditions d’installation</li></ul><span>Éligibilité confirmée après étude technique.</span></div>
      </section>

      <CoverageZones />
      <Partners />
      <Publications />

      <section className="public-section testimonials-section" id="avis">
        <div className="section-heading">
          <MessageSquare size={22} />
          <h2>Appreciations clients approuvees</h2>
        </div>
        <div className="testimonial-grid">
          {feedback.length === 0 ? (
            <div className="testimonial-card"><strong>LWASIVA_NET</strong><p>Les appreciations validees par l'administration seront affichees ici.</p></div>
          ) : feedback.slice(0, 4).map((item) => (
            <div className="testimonial-card" key={item.id}>
              <div className="stars">{'★'.repeat(Number(item.rating || 5))}</div>
              <p>{item.comment}</p>
              <strong>{item.full_name}</strong>
              <span>{item.neighborhood || 'Goma'}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="public-section" id="devis">
        <div className="panel">
          <PanelHeader icon={ClipboardList} title="Demande de devis" />
          <form
            className="form-grid"
            onSubmit={(event) => {
              event.preventDefault();
              submit(() => api.createQuote(form), 'Votre demande a ete envoyee a l administration');
              setForm({ fullName: '', clientType: 'particulier', phone: '', email: '', address: '', planId: '', intendedUsage: '', message: '' });
            }}
          >
            <TextInput label="Nom complet" value={form.fullName} onChange={(fullName) => setForm({ ...form, fullName })} />
            <SelectInput label="Type" value={form.clientType} onChange={(clientType) => setForm({ ...form, clientType })} options={['particulier', 'entreprise']} />
            <TextInput label="Telephone" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
            <TextInput label="Email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
            <SelectInput label="Bouquet souhaite" value={form.planId} onChange={(planId) => setForm({ ...form, planId })} options={publicPlans.map((plan) => ({ value: plan.id, label: `${plan.name} - ${money(plan.monthly_price_usd)}` }))} />
            <TextInput label="Adresse installation" value={form.address} onChange={(address) => setForm({ ...form, address })} />
            <TextInput label="Usage prevu" value={form.intendedUsage} onChange={(intendedUsage) => setForm({ ...form, intendedUsage })} />
            <TextInput label="Message" value={form.message} onChange={(message) => setForm({ ...form, message })} />
            <button className="primary-button" disabled={busy}><Plus size={17} /> {busy ? 'Envoi...' : 'Envoyer'}</button>
          </form>
        </div>
      </section>

      <section className="public-section faq-section" id="faq">
        <div className="section-intro"><span>QUESTIONS FRÉQUENTES</span><h2>Comprendre notre service</h2><p>Les informations utiles avant de vous abonner.</p></div>
        {[
          ["Quels équipements composent le kit d’installation ?", "Le kit comprend une antenne CPE, un routeur Wi-Fi, le câblage et les accessoires nécessaires. Les éléments et leur coût sont précisés dans votre devis et votre contrat."],
          ["Comment payer le kit et l’abonnement ?", "Le montant de l’abonnement dépend du bouquet choisi. Un paiement du kit par tranches peut être convenu avec l’administration ; les montants et échéances figurent dans votre contrat."],
          ["Quand ma connexion sera-t-elle activée ?", "Après vérification de votre adresse et du signal, l’équipe convient avec vous d’un rendez-vous. Le délai est confirmé selon la faisabilité et la disponibilité du matériel."],
          ["Pourquoi un contrat est-il nécessaire ?", "Le contrat précise le service souscrit, les conditions d’installation, les paiements et les responsabilités de chacun. La revente non autorisée de la connexion est interdite."],
          ["Comment signaler un problème ?", "Depuis votre espace client, ouvrez une réclamation pour permettre son suivi. Vous pouvez aussi joindre notre équipe par téléphone ou WhatsApp au +243 980 208 012."]
        ].map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={18} /></summary><p>{answer}</p></details>)}
      </section>

      <section className="public-section contact-feedback-grid" id="contact">
        <div className="panel">
          <PanelHeader icon={Phone} title="Contact" />
          <form
            className="form-grid two"
            onSubmit={(event) => {
              event.preventDefault();
              submit(() => api.sendContact(contactForm), 'Votre message a ete envoye');
              setContactForm({ fullName: '', phone: '', email: '', subject: '', message: '' });
            }}
          >
            <TextInput label="Nom complet" value={contactForm.fullName} onChange={(fullName) => setContactForm({ ...contactForm, fullName })} />
            <TextInput label="Telephone" value={contactForm.phone} onChange={(phone) => setContactForm({ ...contactForm, phone })} />
            <TextInput label="Email" value={contactForm.email} onChange={(email) => setContactForm({ ...contactForm, email })} />
            <TextInput label="Sujet" value={contactForm.subject} onChange={(subject) => setContactForm({ ...contactForm, subject })} />
            <TextInput label="Message" value={contactForm.message} onChange={(message) => setContactForm({ ...contactForm, message })} />
            <button className="primary-button" disabled={busy}><Send size={17} /> {busy ? 'Envoi...' : 'Envoyer'}</button>
          </form>
        </div>

        <div className="panel">
          <PanelHeader icon={MessageSquare} title="Laisser une appreciation" />
          <form
            className="form-grid two"
            onSubmit={(event) => {
              event.preventDefault();
              submit(() => api.sendFeedback(feedbackForm), 'Merci pour votre appreciation');
              setFeedbackForm({ fullName: '', neighborhood: '', rating: 5, comment: '' });
            }}
          >
            <TextInput label="Nom complet" value={feedbackForm.fullName} onChange={(fullName) => setFeedbackForm({ ...feedbackForm, fullName })} />
            <TextInput label="Quartier" value={feedbackForm.neighborhood} onChange={(neighborhood) => setFeedbackForm({ ...feedbackForm, neighborhood })} />
            <SelectInput label="Note" value={feedbackForm.rating} onChange={(rating) => setFeedbackForm({ ...feedbackForm, rating })} options={[1, 2, 3, 4, 5].map((value) => ({ value, label: `${value}/5` }))} />
            <TextInput label="Commentaire" value={feedbackForm.comment} onChange={(comment) => setFeedbackForm({ ...feedbackForm, comment })} />
            <button className="primary-button" disabled={busy}><MessageSquare size={17} /> {busy ? 'Envoi...' : 'Envoyer'}</button>
          </form>
        </div>
      </section>
    </>
  );
}

function InfoCard({ icon: Icon, title, text }) {
  return (
    <div className="info-card reveal-card">
      <Icon size={22} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

function LoginPanel({ onLoggedIn, notify }) {
  const [form, setForm] = useState({ email: '', password: '' });

  const [loggingIn, setLoggingIn] = useState(false);

  async function login(event) {
    event.preventDefault();
    if (loggingIn) return;
    setLoggingIn(true);
    try {
      const result = await api.login(form);
      onLoggedIn(result.token);
    } catch (error) {
      notify(error.message, 'error');
    } finally { setLoggingIn(false); }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-visual">
          <CompanyLogo className="login-company-logo" />
          <span className="login-eyebrow">LWASIVANET · PORTAIL SÉCURISÉ</span><h1><span>Votre réseau.</span><span>Sous contrôle.</span></h1>
          <p>Espace reserve aux agents et aux clients ayant deja un compte.</p>
          <div className="login-points">
            <span><ShieldCheck size={17} /> Acces securise</span>
            <span><Users size={17} /> Admin et client</span>
            <span><Wifi size={17} /> Suivi abonnement</span>
          </div>
        </div>

        <div className="login-form-panel">
          <div className="login-heading">
            <LogIn size={22} />
            <div>
              <h2>Connexion</h2>
              <p>Entrez vos identifiants pour continuer.</p>
            </div>
          </div>
          <form className="login-form" onSubmit={login} aria-busy={loggingIn}>
            <TextInput label="Email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
            <TextInput label="Mot de passe" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
            <button className="primary-button login-submit" disabled={loggingIn}>{loggingIn && <LoaderCircle size={18} className="spin" />}{loggingIn ? 'Connexion en cours…' : 'Se connecter'}</button><span className="login-progress" role="status">{loggingIn ? 'Vérification de vos identifiants…' : ''}</span>
          </form>
          <div className="login-help">
            <strong>Besoin d'un compte ?</strong>
            <span>Faites votre demande depuis l'accueil. Un administrateur devra l'approuver.</span>
          </div>
        </div>
      </div>
    </main>
  );
}

function Dashboard({ data, currentUser }) {
  const subscriptionStats = getSubscriptionStats(data.contracts, data.invoices);
  const cards = [
    ['Clients', data.summary.total_clients, 'Tous les comptes', Users, 'blue'],
    ['Contrats actifs', data.summary.active_contracts, 'Services operationnels', ClipboardList, 'green'],
    ['Abonnements expires', subscriptionStats.expired, 'A traiter', AlertCircle, 'amber'],
    ['Abonnements a jour', subscriptionStats.upToDate, 'Paiements valides', CheckCircle2, 'purple'],
    ['Suspendus', data.summary.suspended_contracts, 'Contrats interrompus', FileText, 'red']
  ];

  return (
    <>
      <section className="dashboard-welcome">
        <div>
          <span>Vue d'ensemble</span>
          <h2>Bonjour, {currentUser?.fullName || 'Administration LWASIVA_NET'}</h2>
          <p>Voici l'activite recente de votre reseau et les elements qui demandent votre attention.</p>
        </div>
        <div className="dashboard-live"><Globe2 size={16} /><span>Goma · Nord-Kivu</span></div>
      </section>
      <div className="metric-grid admin-metric-grid">
        {cards.map(([label, value, detail, Icon, tone], index) => (
          <article className={`metric admin-metric-card admin-metric-card--${tone}`} style={{ '--metric-index': index }} key={label}>
            <span className="admin-metric-icon"><Icon size={21} /></span>
            <div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
          </article>
        ))}
      </div>
      <section className="panel noc-overview">
        <div className="section-intro"><span>VUE OPÉRATIONNELLE</span><h2>Votre réseau, en un coup d’œil</h2><p>État des contrats et de la facturation enregistrés dans votre espace.</p></div>
        <div className="noc-flow">
          {[['Abonnés', data.summary.total_clients, Users], ['Contrats actifs', data.summary.active_contracts, Wifi], ['Équipements affectés', data.equipmentAssignments.length, Router], ['Tickets ouverts', data.summary.open_tickets, Ticket]].map(([label, value, Icon]) => <div className="noc-node" key={label}><span><Icon size={22} /></span><strong>{value}</strong><small>{label}</small></div>)}
        </div>
        <div className="noc-finances"><div><span>Encaissements du jour</span><strong>{money(data.summary.payments_today_usd)}</strong></div><div><span>Factures impayées</span><strong>{data.summary.unpaid_invoices}</strong></div><div><span>Contrats suspendus</span><strong>{data.summary.suspended_contracts}</strong></div></div>
      </section>
      <PushNotificationPanel />
      <TablePanel title="Messages de LWASIVA_NET" icon={MessageSquare} columns={['Titre', 'Message', 'Date']} rows={(data.appMessages || []).slice(0, 6).map((item) => [item.title, item.body, item.created_at])} />
      <div className="two-columns">
        <TablePanel title="Derniers devis" icon={ClipboardList} columns={['Numero', 'Client', 'Telephone', 'Statut']} rows={data.quotes.slice(0, 8).map((item) => [item.quote_number, item.full_name, item.phone, item.status])} />
        <TablePanel title="Factures a suivre" icon={Receipt} columns={['Client', 'Telephone', 'Type', 'Reste', 'Date limite']} rows={data.unpaidInvoices.slice(0, 8).map((item) => [item.client_name, item.client_phone, invoiceTypeLabel(item.invoice_type), money(item.remaining_amount_usd), item.due_date])} />
      </div>
      <div className="two-columns">
        <TablePanel title="Messages contact" icon={Phone} columns={['Nom', 'Telephone', 'Sujet', 'Statut']} rows={data.contactMessages.slice(0, 8).map((item) => [item.full_name, item.phone, item.subject, item.status])} />
        <TablePanel title="Appreciations recues" icon={MessageSquare} columns={['Nom', 'Quartier', 'Note', 'Statut']} rows={data.allFeedback.slice(0, 8).map((item) => [item.full_name, item.neighborhood || '-', `${item.rating}/5`, item.status])} />
      </div>
    </>
  );
}

function ClientRegistrationPanel({ submit, busy, setActive }) {
  const emptyForm = {
    fullName: '',
    clientType: 'particulier',
    phone: '',
    email: '',
    address: '',
    city: 'Goma',
    password: '',
    confirmPassword: ''
  };
  const [form, setForm] = useState(emptyForm);

  function requestAccount(event) {
    event.preventDefault();
    if (form.password !== form.confirmPassword) return;
    const { confirmPassword, ...body } = form;
    submit(() => api.requestClientAccount(body), 'Demande envoyee. Vous recevrez un email apres la validation de l administrateur.');
    setForm(emptyForm);
  }

  return (
    <main className="login-page registration-page">
      <div className="login-card registration-card">
        <div className="login-visual">
          <CompanyLogo className="login-company-logo" />
          <h1>Demande de compte</h1>
          <p>Votre compte restera bloque jusqu'a la verification par un administrateur LWASIVA_NET.</p>
          <div className="login-points">
            <span><ShieldCheck size={17} /> Validation obligatoire</span>
            <span><Send size={17} /> Reponse par e-mail</span>
            <span><BellRing size={17} /> Notifications PWA apres connexion</span>
          </div>
        </div>
        <div className="login-form-panel">
          <div className="login-heading">
            <UserPlus size={22} />
            <div><h2>Creer mon compte client</h2><p>Remplissez tous les champs obligatoires.</p></div>
          </div>
          <form className="form-grid two" onSubmit={requestAccount}>
            <TextInput label="Nom complet" value={form.fullName} onChange={(fullName) => setForm({ ...form, fullName })} />
            <SelectInput label="Type de client" value={form.clientType} onChange={(clientType) => setForm({ ...form, clientType })} options={['particulier', 'entreprise']} />
            <TextInput label="Telephone" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
            <TextInput label="E-mail" type="email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
            <TextInput label="Adresse" value={form.address} onChange={(address) => setForm({ ...form, address })} />
            <TextInput label="Ville" value={form.city} onChange={(city) => setForm({ ...form, city })} />
            <TextInput label="Mot de passe (8 caracteres min.)" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
            <TextInput label="Confirmer le mot de passe" type="password" value={form.confirmPassword} onChange={(confirmPassword) => setForm({ ...form, confirmPassword })} />
            {form.confirmPassword && form.password !== form.confirmPassword && <p className="form-error">Les mots de passe ne correspondent pas.</p>}
            <button className="primary-button" disabled={busy || form.password !== form.confirmPassword}><UserPlus size={17} /> {busy ? 'Envoi...' : 'Envoyer la demande'}</button>
            <button className="small-button" type="button" onClick={() => setActive('login')}>J'ai deja un compte</button>
          </form>
        </div>
      </div>
    </main>
  );
}

function getSubscriptionStats(contracts, invoices = [], now = new Date()) {
  const eligibleContracts = contracts.filter((item) => item.activated_at && item.status !== 'brouillon' && item.status !== 'resilie');
  const countdowns = eligibleContracts
    .map((contract) => subscriptionCountdownForContract(contract, invoices, now))
    .filter(Boolean);
  const expired = countdowns.filter((item) => item.remainingMs <= 0).length;

  return {
    expired,
    upToDate: Math.max(0, countdowns.length - expired)
  };
}

function Countdowns({ data, submit, canEdit }) {
  const [correction, setCorrection] = useState({ contractId: '', expiresOn: '', reason: '' });
  const [now, setNow] = useState(new Date());
  const eligibleContracts = data.contracts.filter((item) => item.activated_at && item.status !== 'brouillon' && item.status !== 'resilie');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const countdowns = eligibleContracts
    .map((contract) => ({ contract, countdown: subscriptionCountdownForContract(contract, data.invoices, now) }))
    .filter((item) => item.countdown)
    .sort((a, b) => a.countdown.remainingMs - b.countdown.remainingMs);
  const expired = countdowns.filter((item) => item.countdown.remainingMs <= 0).length;
  const urgent = countdowns.filter((item) => item.countdown.remainingMs > 0 && item.countdown.remainingMs <= 3 * 24 * 60 * 60 * 1000).length;

  return (
    <>
      <div className="metric-grid countdown-metrics">
        <div className="metric"><Timer size={20} /><span>Compteurs actifs</span><strong>{countdowns.length}</strong></div>
        <div className="metric"><AlertCircle size={20} /><span>Echeance sous 3 jours</span><strong>{urgent}</strong></div>
        <div className="metric"><X size={20} /><span>Periodes expirees</span><strong>{expired}</strong></div>
      </div>

      <div className="panel">
        <PanelHeader icon={Timer} title="Compte à rebours des abonnements" />
        <p className="muted">Barres comparables : durée restante sur une échelle de 30 jours (plafond à 100 %). Les périodes expirées sont à zéro.</p>
        {canEdit && <form className="form-grid deadline-correction-form" onSubmit={event => { event.preventDefault(); submit(() => api.correctDeadline(correction.contractId, correction), 'Échéance corrigée'); }}>
          <SelectInput label="Contrat à corriger" value={correction.contractId} onChange={contractId => setCorrection({ ...correction, contractId })} options={eligibleContracts.map(c => ({ value:c.contract_id, label:`${c.client_name} — ${c.contract_number}` }))} />
          <label className="field"><span>Dernier jour de service</span><input required type="date" value={correction.expiresOn} onChange={e => setCorrection({ ...correction, expiresOn:e.target.value })} /></label>
          <label className="field"><span>Motif de correction</span><input required maxLength={500} value={correction.reason} onChange={e => setCorrection({ ...correction, reason:e.target.value })} /></label>
          <button className="primary-button" disabled={!correction.contractId}>Corriger l’échéance</button>
        </form>}
        <div className="countdown-list">
          {countdowns.length === 0 ? <p className="muted">Aucun contrat avec une date de mise en service.</p> : countdowns.map(({ contract, countdown }) => {
            const isExpired = countdown.remainingMs <= 0;
            const isUrgent = !isExpired && countdown.remainingMs <= 3 * 24 * 60 * 60 * 1000;
            const stateClass = countdown.isPaused ? 'paused' : isExpired ? 'expired' : isUrgent ? 'urgent' : countdown.remainingMs <= 7 * 24 * 60 * 60 * 1000 ? 'warning' : 'active';

            return (
              <div className={`countdown-item ${stateClass}`} key={contract.contract_id}>
                <div className="countdown-client">
                  <span className="countdown-icon"><Timer size={20} /></span>
                  <div>
                    <strong>{contract.client_name}</strong>
                    <span>{contract.contract_number} - {contract.plan_name}</span>
                  </div>
                </div>
                <div className="countdown-dates">
                  <span>Mise en service: {dateText(contract.activated_at)}</span><small>{countdown.source}</small>
                  <strong>{countdown.isPaused ? `Echeance conservee: ${countdown.expiresAt.toLocaleDateString('fr-FR', { timeZone: 'Africa/Lubumbashi' })}` : `Echeance: ${countdown.expiresAt.toLocaleDateString('fr-FR', { timeZone: 'Africa/Lubumbashi' })}`}</strong>
                  {countdown.isPaused && <span>Suspendu le {countdown.suspendedAt.toLocaleDateString('fr-FR')}</span>}
                </div>
                <div className="countdown-value">
                  {countdown.isPaused ? (
                    <>
                      <strong>En pause</strong>
                      <span>{countdown.days} j {countdown.hours} h {countdown.minutes} min figes</span>
                    </>
                  ) : isExpired ? (
                    <>
                      <strong>Expire</strong>
                      <span>depuis {countdown.days} j {countdown.hours} h</span>
                    </>
                  ) : (
                    <>
                      <strong>{countdown.days} j {countdown.hours} h</strong>
                      <span>{countdown.minutes} min restantes</span>
                    </>
                  )}
                </div>
                <div className="countdown-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(countdown.progress)} aria-label="Durée restante sur 30 jours">
                  <span style={{ width: `${countdown.progress}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function Quotes({ data, submit }) {
  function printQuote(item) {
    const html = `
      <html>
        <head><title>${item.quote_number}</title>${documentStyles()}</head>
        <body>
          <main class="doc">
            <header class="doc-header">
              <div>
                ${documentBrand()}
                <div class="brand-sub">Internet haut debit sans fil - Goma, Nord-Kivu, RDC</div>
                <div class="brand-sub">Contact officiel : +243 980 208 012</div>
              </div>
              <div class="doc-title">
                <h1>Devis Internet</h1>
                <span class="badge">${item.quote_number}</span>
              </div>
            </header>
            <section class="grid">
              <div class="box">
                <h2>Client</h2>
                <div class="field-line"><strong>Nom</strong><span>${text(item.full_name)}</span></div>
                <div class="field-line"><strong>Type</strong><span>${text(item.client_type)}</span></div>
                <div class="field-line"><strong>Telephone</strong><span>${text(item.phone)}</span></div>
                <div class="field-line"><strong>Email</strong><span>${item.email || '-'}</span></div>
                <div class="field-line"><strong>Adresse</strong><span>${text(item.address)}</span></div>
              </div>
              <div class="box">
                <h2>Offre demandee</h2>
                <div class="field-line"><strong>Bouquet</strong><span>${item.plan_name || '-'}</span></div>
                <div class="field-line"><strong>Debit</strong><span>${item.bandwidth_mbps ? `${item.bandwidth_mbps} Mbps` : '-'}</span></div>
                <div class="field-line"><strong>Prix mensuel</strong><span>${money(item.monthly_price_usd)}</span></div>
                <div class="field-line"><strong>Usage</strong><span>${item.intended_usage || '-'}</span></div>
                <div class="field-line"><strong>Statut</strong><span>${item.status}</span></div>
              </div>
            </section>
            <section class="box">
              <h2>Details commerciaux</h2>
              <table>
                <thead><tr><th>Element</th><th>Description</th><th>Montant</th></tr></thead>
                <tbody>
                  <tr><td>Abonnement mensuel</td><td>${item.plan_name || 'Bouquet a confirmer'}</td><td>${money(item.monthly_price_usd)}</td></tr>
                  <tr><td>Kit installation standard</td><td>Antenne CPE, routeur Wi-Fi, cablage et accessoires</td><td>100.00 USD</td></tr>
                  <tr><td>Tranche initiale</td><td>A payer a l'installation</td><td>20.00 USD</td></tr>
                </tbody>
              </table>
              <p class="small">Ce devis est transmis a l'administration LWASIVA_NET. Le contrat final est imprime uniquement depuis l'espace admin.</p>
            </section>
            <section class="signature">
              <div class="signature-box operator-signature"><strong>Pour LWASIVA_NET</strong><p>Nom : KITSA LUSENGE LWASIVA Sage</p><p>Date : ..... / ..... / 202...</p>${documentStamp()}</div>
              <div class="signature-box"><strong>Pour le demandeur</strong><p>Nom : ${text(item.full_name)}</p><p>Date : ..... / ..... / 202...</p></div>
            </section>
            <footer class="footer">LWASIVA_NET - Devis imprime par l'administration</footer>
          </main>
        </body>
      </html>`;
    printHtml(item.quote_number, html);
  }

  return (
    <div className="panel table-panel">
      <PanelHeader icon={ClipboardList} title="Devis recus depuis l accueil" />
      <div className="quote-list">
        {data.quotes.length === 0 ? <p className="muted">Aucun devis recu</p> : data.quotes.map((item) => (
          <div className="quote-item" key={item.id}>
            <div>
              <strong>{item.quote_number} - {item.full_name}</strong>
              <span>{item.phone} - {item.address} - {item.plan_name || 'Bouquet non precise'}</span>
            </div>
            <div className="quote-actions">
              <button className="icon-button" title="Imprimer" onClick={() => printQuote(item)}><Printer size={17} /></button>
              <button className="icon-button" title="Valider" onClick={() => submit(() => api.updateQuoteStatus(item.id, { status: 'valide', adminNotes: item.admin_notes || '' }), 'Devis valide')}><CheckCircle2 size={17} /></button>
              <button className="icon-button" title="Rejeter" onClick={() => submit(() => api.updateQuoteStatus(item.id, { status: 'rejete', adminNotes: item.admin_notes || '' }), 'Devis rejete')}><X size={17} /></button>
              <button className="small-button" onClick={() => submit(() => api.convertQuoteToClient(item.id), 'Client cree depuis le devis')}>Creer client</button>
              <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deleteQuote(item.id), 'Devis supprime')}><Trash2 size={17} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function printContractDocument(item) {
  const selectedPlan = item.plan_name || '.........................................';
  const isOtherPlan = selectedPlan === 'Autre';
  const selectedBandwidth = isOtherPlan ? 'Offre spéciale' : text(item.bandwidth_mbps ? `${item.bandwidth_mbps} Mbps` : '');
  const selectedPrice = money(item.monthly_price_usd);
  const equipmentTotal = Number(item.equipment_total_price_usd || 100);
  const equipmentInitial = Number(item.equipment_initial_payment_usd || 20);
  const equipmentMonthly = item.equipment_monthly_payment_usd;
  const equipmentPaidInFull = Boolean(item.equipment_paid_in_full);
  const clientSignature = typeof item.client_signature_data === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(item.client_signature_data) ? item.client_signature_data : '';
  const clientSignedAt = item.client_signed_at ? dateText(item.client_signed_at) : '..... / ..... / 202...';
  const html = `
    <html>
      <head><title>${item.contract_number}</title>${documentStyles()}</head>
      <body>
        <main class="doc">
          <header class="doc-header">
            <div>
              ${documentBrand()}
              <div class="brand-sub">Fournisseur d'Acces Internet - Goma, Nord-Kivu, RDC</div>
              <div class="brand-sub">Representant : KITSA LUSENGE LWASIVA Sage - +243 980 208 012</div>
            </div>
            <div class="doc-title">
              <h1>Contrat d'Abonnement</h1>
              <span class="badge">Num : ${text(item.contract_number)}</span>
            </div>
          </header>

          <section class="box">
            <div class="field-line"><strong>Fait a</strong><span>Goma, Province du Nord-Kivu, RDC</span></div>
            <div class="field-line"><strong>Client</strong><span>${text(item.client_name)}</span></div>
            <div class="field-line"><strong>Adresse</strong><span>${text(item.installation_address || item.client_address)}</span></div>
            <div class="field-line"><strong>Telephone</strong><span>${text(item.client_phone)}</span></div>
            <div class="field-line"><strong>Mise en service</strong><span>${dateText(item.activated_at)}</span></div>
          </section>

          <h2>Article 1 : Objet du Contrat</h2>
          <p>Le present contrat definit les conditions techniques, juridiques et financieres dans lesquelles LWASIVA_NET fournit au Client un acces Internet haut debit par liaison sans fil, ainsi que les equipements necessaires a la reception du signal.</p>

          <h2>Article 2 : Offre choisie</h2>
          <table>
            <thead><tr><th>Choix</th><th>Bouquet</th><th>Debit</th><th>Usage recommande</th><th>Prix mensuel</th></tr></thead>
            <tbody>
              <tr class="${selectedPlan === 'Basic Home' ? 'selected' : ''}"><td>${selectedMark('Basic Home', selectedPlan)}</td><td>Basic Home</td><td>Jusqu'a 5 Mbps</td><td>Navigation, reseaux sociaux, video SD</td><td>15 USD</td></tr>
              ${isOtherPlan ? `<tr class="selected"><td>[X]</td><td>Autre</td><td>Selon accord</td><td>Offre speciale</td><td>${selectedPrice}</td></tr>` : ''}
              <tr class="${selectedPlan === 'Stream Plus' ? 'selected' : ''}"><td>${selectedMark('Stream Plus', selectedPlan)}</td><td>Stream Plus</td><td>Jusqu'a 10 Mbps</td><td>Streaming HD, teletravail</td><td>20 USD</td></tr>
              <tr class="${selectedPlan === 'Pro Ultra' ? 'selected' : ''}"><td>${selectedMark('Pro Ultra', selectedPlan)}</td><td>Pro Ultra</td><td>Jusqu'a 30 Mbps</td><td>Streaming 4K, gaming, multi-utilisateurs</td><td>50 USD</td></tr>
            </tbody>
          </table>
          <p>Le Client souscrit au bouquet <strong>${selectedPlan}</strong>, avec un debit de <strong>${selectedBandwidth}</strong> et un tarif mensuel de <strong>${selectedPrice}</strong>.</p>
          <p>LWASIVA_NET configure le service pour une connexion stable, une faible latence, le streaming video, les appels video et les telechargements rapides, dans la limite du bouquet choisi.</p>

          <h2>Article 3 : Equipements et paiement par tranches</h2>
          <p>L'installation du kit de connexion est indispensable : antenne receptrice/CPE, routeur Wi-Fi, cablage et accessoires. La valeur totale du kit est fixee a <strong>${money(equipmentTotal)}</strong>.</p>
          <table>
            <tbody>
              <tr><td>Tranche 1 a l'installation</td><td><strong>${money(equipmentInitial)}</strong></td></tr>
              <tr><td>Tranche mensuelle</td><td>${equipmentPaidInFull ? 'Kit paye en totalite' : `${equipmentMonthly ? money(equipmentMonthly) : '................ USD'}, a payer avec l'abonnement`}</td></tr>
            </tbody>
          </table>
          <p><strong>Reserve de propriete :</strong> le materiel demeure la propriete de LWASIVA_NET jusqu'au paiement complet. En cas de non-paiement, LWASIVA_NET peut suspendre la connexion et recuperer le materiel.</p>
          <p><strong>Perte ou destruction du materiel :</strong> le Client est responsable du materiel qui lui est confie. En cas de perte, de disparition ou de destruction du materiel, notamment par brulure ou incendie, son cout de remplacement est a la charge du Client. Avec l'accord du Client, LWASIVA_NET peut lui fournir un autre materiel. Le cout convenu pour ce remplacement pourra etre regle progressivement, selon des tranches convenues entre les parties, et sera inscrit au dossier du Client.</p>

          <h2>Article 4 : Interdiction de revente</h2>
          <p>La connexion est personnelle et limitee au Client, a son foyer ou a son entreprise locale. Il est interdit de revendre la bande passante, de vendre des tickets Wi-Fi, de distribuer le service vers d'autres parcelles ou de sous-louer l'acces Internet.</p>
          <p>Tout abus peut entrainer la resiliation immediate, la coupure du signal, la confiscation du materiel non paye et des poursuites judiciaires.</p>
<br><br><br>
          <h2>Article 5 : Paiement</h2>
          <p>L'abonnement mensuel est payable d'avance. Le Client doit payer deux (2) jours avant le <strong>jour du mois choisi pour payer : ${text(item.billing_due_day)}</strong>. Les paiements peuvent etre faits en especes ou via Mobile Money.<br>En cas de retard de paiement de l’abonnement après un délai de 15 jours, le fournisseur se réserve le droit de rompre le contrat et de récupérer le matériel. </p>

          <h2>Article 6 : Service et support</h2>
          <p>LWASIVA_NET fournit le service 24h/24 et 7j/7, sauf force majeure ou maintenance programmee. Une equipe technique intervient en cas de panne signalee.</p>

          <h2>Article 7 : Duree et resiliation</h2>
          <p>Le contrat est conclu pour une duree indeterminee. La date officielle de mise en service est le <strong>${dateText(item.activated_at)}</strong>. Une periode d'essai de sept (7) jours est accordee a compter de cette date. Apres cette periode, la resiliation se fait avec un preavis de quinze (15) jours. Si le materiel n'est pas totalement paye, le solde devient immediatement exigible.</p>

          <h2>Article 8 : Litiges</h2>
          <p>En cas de litige, les parties cherchent d'abord une solution amiable. A defaut, les tribunaux competents de la ville de Goma sont seuls habilites a trancher.</p>

          <section class="signature">
            <div class="signature-box operator-signature">
              <strong>Pour l'Operateur</strong>
              <p>Nom : KITSA LUSENGE LWASIVA Sage</p>
              <p>Tel : +243 980 208 012</p>
              <p>Email : sagelusenge@lwasivanet.com</p>
              <img src="${new URL('/signature-operator.png', window.location.origin).href}" alt="Signature du représentant" style="display:block;position:relative;z-index:2;width:125px;height:55px;object-fit:contain;object-position:left center;margin:0 0 2px" />
              <div class="signature-line"></div>
              <p class="small">Signature manuscrite</p>
              ${documentStamp()}
            </div>
            <div class="signature-box"><strong>Pour le Client</strong><p>Nom : ${text(item.client_name)}</p><p>Date : ${clientSignedAt}</p><p>Signature precedee de la mention "Lu et approuve"</p>${clientSignature ? `<img src="${clientSignature}" alt="Signature du client" style="display:block;width:300px;max-width:100%;height:105px;object-fit:contain;object-position:left center;filter:drop-shadow(0 0 0.35px #1247c5)" />` : '<div class="signature-line"></div>'}</div>
          </section>
          <footer class="footer">LWASIVA_NET - Contrat imprime par l'administration</footer>
        </main>
      </body>
    </html>`;

  printHtml(item.contract_number, html);
}

function UsersAdmin({ data, submit }) {
  const emptyForm = { id: '', fullName: '', email: '', phone: '', password: '', role: 'manager', clientId: '' };
  const [form, setForm] = useState(emptyForm);
  const [requestClients, setRequestClients] = useState({});
  const isEditing = Boolean(form.id);

  function editUser(item) {
    setForm({
      id: item.id,
      fullName: item.full_name,
      email: item.email,
      phone: item.phone || '',
      password: '',
      role: item.role,
      clientId: item.client_id || ''
    });
  }

  return (
    <>
      <div className="panel table-panel">
        <PanelHeader icon={ShieldCheck} title={`Demandes de comptes (${data.accountRequests.filter((item) => item.status === 'en_attente').length} en attente)`} />
        <div className="quote-list">
          {data.accountRequests.length === 0 ? <p className="muted">Aucune demande de compte</p> : data.accountRequests.map((item) => (
            <div className="quote-item" key={item.id}>
              <div>
                <strong>{item.full_name} - {item.client_type}</strong>
                <span>{item.email} - {item.phone} - {item.address}, {item.city}</span>
                <span>Statut : {item.status}{item.reviewed_by_name ? ` par ${item.reviewed_by_name}` : ''}{item.admin_notes ? ` - ${item.admin_notes}` : ''}</span>
                {item.client_name && <span>Fiche client liee : {item.client_name}{item.client_code ? ` (${item.client_code})` : ''}</span>}
              </div>
              {item.status === 'en_attente' && (
                <div className="quote-actions">
                  <SelectInput
                    label="Affecter a la fiche client"
                    value={requestClients[item.id] || ''}
                    onChange={(clientId) => setRequestClients((previous) => ({ ...previous, [item.id]: clientId }))}
                    options={data.clients.map((client) => ({
                      value: client.id,
                      label: `${client.full_name} - ${client.client_code}${client.phone ? ` - ${client.phone}` : ''}`
                    }))}
                  />
                  <button className="primary-button" onClick={() => {
                    const adminNotes = window.prompt('Note interne facultative pour cette approbation :', '') || '';
                    submit(
                      () => api.approveAccountRequest(item.id, { clientId: requestClients[item.id], adminNotes }),
                      'Compte client approuve, lie et active'
                    );
                  }} disabled={!requestClients[item.id]}><CheckCircle2 size={17} /> Affecter et accepter</button>
                  <button className="small-button danger" onClick={() => {
                    const adminNotes = window.prompt('Motif du rejet (il sera envoye au client) :', '') || '';
                    submit(() => api.rejectAccountRequest(item.id, { adminNotes }), 'Demande rejetee');
                  }}><X size={17} /> Rejeter</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <QuickForm title={isEditing ? 'Modifier utilisateur' : 'Creer un utilisateur'} icon={UserPlus} onSubmit={() => submit(() => isEditing ? api.updateUser(form.id, form) : api.createUser(form), isEditing ? 'Utilisateur modifie' : 'Utilisateur cree')}>
        <TextInput label="Nom complet" value={form.fullName} onChange={(fullName) => setForm({ ...form, fullName })} />
        <TextInput label="Email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
        <TextInput label="Telephone" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
        {!isEditing && <TextInput label="Mot de passe" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} />}
        <SelectInput label="Role" value={form.role} onChange={(role) => setForm({ ...form, role })} options={['admin', 'manager', 'technician', 'cashier', 'client']} />
        <SelectInput label="Client lie" value={form.clientId} onChange={(clientId) => setForm({ ...form, clientId })} options={data.clients.map((client) => ({ value: client.id, label: client.full_name }))} />
        {isEditing && <button className="small-button" type="button" onClick={() => setForm(emptyForm)}>Annuler</button>}
      </QuickForm>
      <div className="panel table-panel">
        <PanelHeader icon={Users} title="Utilisateurs" />
        <div className="quote-list">
          {data.users.length === 0 ? <p className="muted">Aucun utilisateur</p> : data.users.map((item) => (
            <div className="quote-item" key={item.id}>
              <div>
                <strong>{item.full_name} - {item.role}</strong>
                <span>{item.email} - {item.client_name || 'Aucun client lie'} - {item.is_active ? 'Actif' : 'Bloque'}</span>
              </div>
              <div className="quote-actions">
                <button className="icon-button" title="Modifier" onClick={() => editUser(item)}><Pencil size={17} /></button>
                <button className="small-button" onClick={() => submit(() => api.updateUser(item.id, { isActive: !item.is_active }), item.is_active ? 'Utilisateur bloque' : 'Utilisateur active')}>{item.is_active ? 'Bloquer' : 'Activer'}</button>
                <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deleteUser(item.id), 'Utilisateur supprime')}><Trash2 size={17} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function urlBase64ToUint8Array(value) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((character) => character.charCodeAt(0)));
}

function PushNotificationPanel() {
  const [state, setState] = useState('loading');
  const [message, setMessage] = useState('');
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadStatus() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        if (mounted) setState('unsupported');
        return;
      }
      if (Notification.permission === 'denied') {
        if (mounted) setState('blocked');
        return;
      }

      try {
        const status = await api.webPushStatus();
        if (mounted) setState(status.enabled ? 'active' : 'inactive');
      } catch (error) {
        if (mounted) {
          setState('inactive');
          setMessage(error.message);
        }
      }
    }

    loadStatus();
    return () => { mounted = false; };
  }, []);

  async function enablePush() {
    setPushBusy(true);
    setMessage('');
    try {
      if (!window.isSecureContext) throw new Error('Les notifications exigent une connexion HTTPS');
      const key = await api.webPushPublicKey();
      if (!key.configured || !key.publicKey) throw new Error('Web Push n est pas configure sur le serveur');

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'blocked' : 'inactive');
        throw new Error('Permission de notification non accordee');
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key.publicKey)
        });
      }

      await api.subscribeWebPush({
        subscription: subscription.toJSON(),
        userAgent: navigator.userAgent
      });
      setState('active');
      setMessage('Notifications activees sur cet appareil.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setPushBusy(false);
    }
  }

  async function disablePush() {
    setPushBusy(true);
    setMessage('');
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await api.unsubscribeWebPush({ endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
      setState('inactive');
      setMessage('Notifications desactivees sur cet appareil.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setPushBusy(false);
    }
  }

  async function testPush() {
    setPushBusy(true);
    setMessage('');
    try {
      await api.testWebPush();
      setMessage('Notification test envoyee.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setPushBusy(false);
    }
  }

  const labels = {
    loading: 'Verification...',
    active: 'Activees',
    inactive: 'Desactivees',
    blocked: 'Bloquees par le navigateur',
    unsupported: 'Non prises en charge'
  };

  return (
    <div className="panel push-panel">
      <PanelHeader icon={BellRing} title="Notifications telephone / navigateur" />
      <div className="push-panel-content">
        <div className={`push-status ${state}`}>
          <span className="push-status-dot" />
          <div>
            <span>Etat sur cet appareil</span>
            <strong>{labels[state]}</strong>
          </div>
        </div>
        <div className="push-actions">
          {state !== 'active' && state !== 'unsupported' && (
            <button className="primary-button" disabled={pushBusy || state === 'loading'} onClick={enablePush}>
              <BellRing size={17} /> Activer
            </button>
          )}
          {state === 'active' && (
            <>
              <button className="primary-button" disabled={pushBusy} onClick={testPush}><Send size={17} /> Tester</button>
              <button className="small-button" disabled={pushBusy} onClick={disablePush}><X size={17} /> Desactiver</button>
            </>
          )}
        </div>
      </div>
      {message && <p className="push-message">{message}</p>}
    </div>
  );
}

function Notifications({ data, submit }) {
  const [form, setForm] = useState({ title: '', body: '', targetRole: 'all' });
  return (
    <>
      <PushNotificationPanel />
      <div className="panel">
        <PanelHeader icon={Timer} title="Alertes push des echeances" />
        <div className="action-row">
          <p className="muted">Alertes automatiques J-5, J-3, J-1 et le jour de l echeance.</p>
          <button className="primary-button" onClick={() => submit(() => api.runDeadlinePushAlerts(), 'Alertes push verifiees')}>
            <BellRing size={17} />
            Verifier maintenant
          </button>
        </div>
      </div>
      <div className="panel">
        <PanelHeader icon={MessageSquare} title="Message dans l'application" />
        <form className="form-grid" onSubmit={(event) => { event.preventDefault(); submit(() => api.sendAppMessage(form), 'Message envoye aux utilisateurs'); }}>
          <TextInput label="Titre" value={form.title} onChange={(title) => setForm({ ...form, title })} />
          <TextInput label="Message" value={form.body} onChange={(body) => setForm({ ...form, body })} />
          <SelectInput label="Recepteurs" value={form.targetRole} onChange={(targetRole) => setForm({ ...form, targetRole })} options={[
            { value: 'all', label: 'Tout le monde' },
            { value: 'client', label: 'Clients' },
            { value: 'manager', label: 'Managers' },
            { value: 'technician', label: 'Techniciens' },
            { value: 'cashier', label: 'Caisse' },
            { value: 'admin', label: 'Admins' }
          ]} />
          <button className="primary-button"><Send size={17} /> Envoyer dans l app</button>
        </form>
      </div>
      <TablePanel
        title="Messages envoyes dans l app"
        icon={MessageSquare}
        columns={['Titre', 'Pour', 'Destinataires', 'Lus']}
        rows={data.adminAppMessages.map((item) => [item.title, item.target_role, item.recipients_count, item.read_count])}
      />
      <div className="panel">
        <PanelHeader icon={Send} title="Rappels WhatsApp a J-5" />
        <div className="action-row">
          <p className="muted">
            Envoie aux clients un rappel WhatsApp cinq jours avant la fin de leur abonnement, a partir des factures dont la periode se termine dans 5 jours.
          </p>
          <button className="primary-button" onClick={() => submit(() => api.sendWhatsAppReminders(), 'Rappels WhatsApp traites')}>
            <Send size={17} />
            Envoyer maintenant
          </button>
        </div>
      </div>
      <TablePanel
        title="Historique WhatsApp"
        icon={Send}
        columns={['Client', 'Telephone', 'Contrat', 'Facture', 'Statut', 'Date']}
        rows={data.notificationLogs.map((item) => [
          item.client_name,
          item.phone,
          item.contract_number,
          item.invoice_number,
          item.status,
          item.sent_at || item.created_at
        ])}
      />
    </>
  );
}

function FeedbackAdmin({ data, submit }) {
  const publicCount = data.allFeedback.filter((item) => item.is_public && item.status === 'approuve').length;
  return (
    <div className="panel table-panel">
      <PanelHeader icon={MessageSquare} title={`Appreciations publiques (${publicCount}/4)`} />
      <div className="quote-list">
        {data.allFeedback.length === 0 ? <p className="muted">Aucune appreciation recue</p> : data.allFeedback.map((item) => (
          <div className="quote-item" key={item.id}>
            <div>
              <strong>{item.full_name} - {item.rating}/5</strong>
              <span>{item.neighborhood || 'Goma'} - {item.comment} - {item.status}{item.is_public ? ' - visible sur le site' : ''}</span>
            </div>
            <div className="quote-actions">
              <button className="icon-button" title="Approuver" onClick={() => submit(() => api.updateFeedback(item.id, { status: 'approuve', isPublic: true }), 'Appreciation approuvee')}><CheckCircle2 size={17} /></button>
              <button className="icon-button" title="Retirer" onClick={() => submit(() => api.updateFeedback(item.id, { isPublic: false }), 'Appreciation retiree')}><X size={17} /></button>
              <button className="icon-button danger" title="Rejeter" onClick={() => submit(() => api.updateFeedback(item.id, { status: 'rejete', isPublic: false }), 'Appreciation rejetee')}><Trash2 size={17} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ClientDeadline({ contract, countdown }) {
  if (!contract || !countdown) return <section className="panel"><PanelHeader icon={Timer} title="Échéance de mon abonnement"/><p className="muted">Aucune échéance n’est définie pour le moment. Contactez l’administration si vous pensez qu’il s’agit d’une erreur.</p></section>;
  const value = countdown.isPaused ? 'En pause' : countdown.remainingMs <= 0 ? `Échéance dépassée de ${countdown.days} jour(s)` : `${countdown.days} jour(s) restants`;
  return <section className="panel deadline-detail"><PanelHeader icon={Timer} title="Échéance de mon abonnement"/><div className="deadline-count"><strong>{value}</strong><span>{countdown.isPaused ? 'Le compteur est suspendu temporairement.' : `Date de fin estimée : ${countdown.expiresAt.toLocaleDateString('fr-FR', { timeZone: 'Africa/Lubumbashi', day: 'numeric', month: 'long', year: 'numeric' })}`}</span></div><div className="client-status-list"><div><span>Contrat</span><strong>{contract.contract_number}</strong></div><div><span>Bouquet</span><strong>{contract.plan_name}</strong></div><div><span>Statut</span><strong>{contract.status}</strong></div></div></section>;
}

function ClientSpace({ data, messages = [], setActive }) {
  const activeContract = data.contracts.find(c => c.status === 'actif') || data.contracts[0];
  const countdown = activeContract ? subscriptionCountdownForContract(activeContract, data.invoices) : null;
  const unpaid = data.invoices.filter(i => (i.invoice_type || 'facture') === 'facture' && !['brouillon','annulee'].includes(i.status) && invoiceRemaining(i) > 0);
  const balance = unpaid.reduce((total,i) => total + invoiceRemaining(i),0);
  const tickets = data.tickets.filter(t => !['resolu','ferme'].includes(t.status));
  const equipment = (data.equipmentStatus || []).find(item => String(item.contract_id) === String(activeContract?.id || activeContract?.contract_id));
  const nextInvoice = [...unpaid].sort((a,b) => String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')))[0];
  const recentPayments = [...(data.payments || [])].sort((a,b) => String(b.paid_at).localeCompare(String(a.paid_at))).slice(0,5);
  const recentTickets = [...(data.tickets || [])].sort((a,b) => String(b.opened_at).localeCompare(String(a.opened_at))).slice(0,5);
  const cards = [
    ['Mon bouquet', activeContract?.plan_name || 'Aucun abonnement', Wifi],
    ['Échéance', countdown ? countdown.isPaused ? 'En pause' : countdown.remainingMs <= 0 ? 'Expiré' : countdown.expiresAt.toLocaleDateString('fr-FR', {timeZone:'Africa/Lubumbashi'}) : 'Non définie', Timer],
    ['Reste à payer', money(balance), Receipt],
    ['Demandes en cours', tickets.length, Ticket]
  ];
  return <>
    <section className="dashboard-welcome"><div><span>Votre espace personnel</span><h2>Bonjour, {data.client?.full_name || 'bienvenue'}</h2><p>Votre connexion, vos documents et votre assistance au même endroit.</p></div></section>
    <div className="client-essential-grid">{cards.map(([label,value,Icon]) => <article className="metric" key={label}><Icon size={22} /><span>{label}</span><strong>{value}</strong></article>)}</div>
    <div className="client-shortcuts">{[['client-contracts','Mes contrats',FileText],['client-invoices','Mes factures',Receipt],['client-payments','Mes reçus',Printer],['client-complaints','Contacter le support',Ticket]].map(([id,label,Icon]) => <button className="small-button" key={id} onClick={() => setActive(id)}><Icon size={17} />{label}</button>)}</div>
    <div className="two-columns"><section className="panel client-summary-panel"><PanelHeader icon={Wifi} title="Ma connexion" /><div className="client-status-list"><div><span>Contrat</span><strong>{activeContract?.contract_number || 'Aucun contrat'}</strong></div><div><span>Statut</span><strong>{activeContract?.status || 'Non activé'}</strong></div><div><span>Adresse</span><strong>{activeContract?.installation_address || data.client?.address || 'À renseigner'}</strong></div>{countdown && <div><span>Abonnement</span><strong>{countdown.isPaused ? 'Compteur en pause' : countdown.remainingMs <= 0 ? `Expiré depuis ${countdown.days} jours` : `${countdown.days} jours restants`}</strong></div>}</div></section>
    <section className="panel client-summary-panel"><PanelHeader icon={MessageSquare} title="Dernière information" />{messages[0] ? <div className="client-message-card"><strong>{messages[0].title}</strong><p>{messages[0].body}</p><small>{dateText(messages[0].created_at)}</small></div> : <p className="muted">Aucun nouveau message. Notre équipe reste disponible depuis la rubrique Réclamations.</p>}<p className="muted">{unpaid.length} facture(s) avec un solde à régler.</p></section></div>
    <div className="two-columns">
      <section className="panel client-summary-panel">
        <PanelHeader icon={Boxes} title="Mon kit Internet" />
        {equipment ? <div className="client-status-list">
          <div><span>Kit installé</span><strong>{equipment.equipment_kit || 'Matériel du contrat'}</strong></div>
          <div><span>Prix total du kit</span><strong>{money(equipment.equipment_total_usd)}</strong></div>
          <div><span>Déjà payé</span><strong>{money(equipment.equipment_paid_usd)}</strong></div>
          <div><span>Reste à payer sur le kit</span><strong>{money(Math.max(0, Number(equipment.equipment_remaining_usd || 0)))}</strong></div>
          <div><span>Situation</span><strong>{Number(equipment.equipment_remaining_usd || 0) > 0 ? 'Paiement en cours' : 'Kit entièrement réglé'}</strong></div>
        </div> : <p className="muted">Aucun kit renseigné pour ce contrat.</p>}
        <p className="muted">Le solde du kit peut déjà figurer dans vos factures : il ne s’ajoute pas automatiquement au reste à payer affiché en haut.</p>
      </section>
      <section className="panel client-summary-panel">
        <PanelHeader icon={Receipt} title="Prochaine facture à régler" />
        {nextInvoice ? <><div className="client-status-list">
          <div><span>Numéro</span><strong>{nextInvoice.invoice_number}</strong></div>
          <div><span>Période</span><strong>{dateText(nextInvoice.period_start)} – {dateText(nextInvoice.period_end)}</strong></div>
          <div><span>Total de la facture</span><strong>{money(nextInvoice.total_amount_usd)}</strong></div>
          <div><span>Déjà payé</span><strong>{money(nextInvoice.paid_amount_usd)}</strong></div>
          <div><span>Reste à payer</span><strong>{money(invoiceRemaining(nextInvoice))}</strong></div>
          <div><span>Date limite</span><strong>{dateText(nextInvoice.due_date)}</strong></div>
        </div><button className="small-button" onClick={() => printInvoice(clientDocumentRecord(nextInvoice,data))}><Printer size={16} />Imprimer la facture</button></> : <p className="muted">Aucune facture avec un solde à régler.</p>}
      </section>
    </div>
    <div className="two-columns">
      <TablePanel title="Mes derniers paiements" icon={BadgeDollarSign} columns={['Date','Référence','Montant','Reçu']} rows={recentPayments.map(item => [dateText(item.paid_at),item.payment_reference,money(item.amount_usd),<button className="small-button" onClick={() => printPaymentStatement(clientDocumentRecord(item,data),{invoices:data.invoices.map(invoice => clientDocumentRecord(invoice,data))})}><Printer size={16} />Imprimer</button>])} />
      <TablePanel title="Mes réclamations récentes" icon={Ticket} columns={['Sujet','Date','Priorité','Statut']} rows={recentTickets.map(item => [item.title,dateText(item.opened_at),item.priority,item.status])} />
    </div>
  </>;
}

function ClientProfile({ data, submit }) {
  const [form,setForm] = useState({fullName:'',phone:'',email:'',address:''});
  useEffect(() => { setForm({fullName:data.client?.full_name || '',phone:data.client?.phone || '',email:data.client?.email || '',address:data.client?.address || ''}); }, [data.client]);
  return <><QuickForm title="Mon profil" icon={Users} onSubmit={() => submit(() => api.updateClientProfile(form), 'Profil mis à jour')}>
    <TextInput label="Nom affiché" value={form.fullName} onChange={fullName => setForm({...form,fullName})} />
    <TextInput label="Téléphone" value={form.phone} onChange={phone => setForm({...form,phone})} />
    <TextInput label="E-mail" type="email" value={form.email} onChange={email => setForm({...form,email})} />
    <TextInput label="Adresse" value={form.address} onChange={address => setForm({...form,address})} />
  </QuickForm><PushNotificationPanel /></>;
}

function clientDocumentRecord(item, data) {
  const contract = data.contracts.find(c => String(c.id) === String(item.contract_id || item.id));
  return Object.fromEntries(Object.entries({ ...item, client_name:data.client?.full_name || '', client_phone:data.client?.phone || '', client_address:data.client?.address || '', contract_number:item.contract_number || contract?.contract_number || '' }).map(([key,value]) => [key,typeof value === 'string' ? escapeReportCell(value) : value]));
}

function SignaturePad({ onChange, disabled = false }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 2.9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1247c5';
  }, []);
  function point(event) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
  }
  function start(event) {
    if (disabled) return;
    event.preventDefault(); drawing.current = true; event.currentTarget.setPointerCapture(event.pointerId);
    const ctx = canvasRef.current.getContext('2d'); const p = point(event); ctx.beginPath(); ctx.moveTo(p.x,p.y);
  }
  function move(event) {
    if (!drawing.current || disabled) return;
    const ctx = canvasRef.current.getContext('2d'); const p = point(event); ctx.lineTo(p.x,p.y); ctx.stroke();
    onChange(canvasRef.current.toDataURL('image/png'));
  }
  function clear() { if (disabled) return; const canvas=canvasRef.current; canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height); onChange(''); }
  return <div className="signature-pad-wrap"><canvas ref={canvasRef} className={`signature-pad ${disabled ? 'signature-pad-disabled' : ''}`} width="720" height="180" aria-label="Zone pour signer avec le doigt ou la souris" aria-disabled={disabled} onPointerDown={start} onPointerMove={move} onPointerUp={()=>{drawing.current=false;}} onPointerCancel={()=>{drawing.current=false;}}/><div><small>{disabled ? 'Envoi de la signature en cours…' : 'Signez ici avec votre doigt, un stylet ou la souris. Vous pouvez effacer et recommencer avant l’envoi.'}</small><button type="button" className="small-button" disabled={disabled} onClick={clear}>Effacer</button></div></div>;
}

function ClientContracts({ data, submit, busy = false }) {
  const [signatures, setSignatures] = useState({});
  const [accepted, setAccepted] = useState({});
  return <div className="client-contracts-list"><div className="panel"><PanelHeader icon={FileText} title="Mes contrats" />
    {data.contracts.length === 0 ? <p className="muted">Aucun contrat enregistré pour le moment.</p> : data.contracts.map(item => <article className="client-contract-card" key={item.id}>
      <div className="client-contract-heading"><div><strong>{item.contract_number}</strong><span>{item.plan_name} · {item.status}</span></div><button className="small-button" onClick={() => printContractDocument(clientDocumentRecord(item,data))}><Printer size={16} />Lire / imprimer le contrat</button></div>
      <details className="contract-clauses"><summary>Lire les clauses principales du contrat</summary><p><b>Service :</b> accès Internet selon le bouquet choisi et l’adresse renseignée au contrat.</p><p><b>Équipement :</b> le matériel reste propriété de LWASIVA_NET jusqu’au paiement complet.</p><p><b>Perte ou destruction :</b> le Client est responsable du matériel confié. En cas de perte ou de destruction, notamment par brûlure ou incendie, le coût de remplacement est à sa charge. Avec son accord, un autre matériel peut être fourni et payé progressivement selon des tranches convenues avec LWASIVA_NET.</p><p><b>Usage :</b> la revente ou le partage commercial de la connexion est interdit.</p><p><b>Paiement :</b> l’abonnement est payable d’avance à l’échéance indiquée au contrat. Un retard prolongé peut entraîner la suspension du service.</p><p><b>Durée et résiliation :</b> contrat à durée indéterminée, avec les modalités et délais prévus dans le document complet.</p><p>Veuillez lire le document complet avant de signer.</p></details>
      {item.client_signed_at ? <p className="signed-notice"><CheckCircle2 size={17}/>Contrat signé le {dateText(item.client_signed_at)}. Votre signature est jointe au document.</p> : <div className="contract-sign-box"><strong>Après lecture de toutes les clauses, vous pouvez signer ici depuis votre téléphone.</strong><SignaturePad disabled={busy} onChange={value=>setSignatures(previous=>({...previous,[item.id]:value}))}/><label className="contract-consent"><input type="checkbox" disabled={busy} checked={Boolean(accepted[item.id])} onChange={event=>setAccepted(previous=>({...previous,[item.id]:event.target.checked}))}/><span>Je confirme avoir lu et compris toutes les clauses du contrat, et je l’accepte.</span></label><button className="primary-button" disabled={busy || !signatures[item.id] || !accepted[item.id]} onClick={()=>submit(()=>api.signClientContract(item.id,{signatureData:signatures[item.id],acceptedClauses:true}),'Contrat signé avec succès.')}>{busy ? 'Envoi en cours…' : 'Signer le contrat'}</button></div>}
    </article>)}</div></div>;
}

function ClientInvoices({ data }) {
  return <TablePanel title="Mes factures" icon={Receipt} columns={['Numéro','Type','Période','Total','Reste','Statut','Document']} rows={data.invoices.filter(i => i.status !== 'brouillon').map(item => [item.invoice_number,invoiceTypeLabel(item.invoice_type),`${item.period_start} - ${item.period_end}`,money(item.total_amount_usd),money(invoiceRemaining(item)),invoiceStatusLabel(item.status),<button className="small-button" onClick={() => printInvoice(clientDocumentRecord(item,data))}><Printer size={16} />Imprimer</button>])} />;
}

function ClientPayments({ data }) {
  const safeData = { invoices:data.invoices.map(i => clientDocumentRecord(i,data)) };
  return <TablePanel title="Mes reçus de paiement" icon={BadgeDollarSign} columns={['Référence','Date','Montant','Mode','Reçu']} rows={data.payments.map(item => [item.payment_reference,dateText(item.paid_at),money(item.amount_usd),item.method,<button className="small-button" onClick={() => printPaymentStatement(clientDocumentRecord(item,data),safeData)}><Printer size={16} />Imprimer</button>])} />;
}

function ClientComplaintForm({ data, submit }) {
  const emptyForm = { contractId: '', title: '', priority: 'normale', description: '' };
  const [form, setForm] = useState(emptyForm);

  function saveComplaint() {
    const body = {
      clientId: data.client?.id,
      contractId: form.contractId || undefined,
      title: form.title,
      priority: form.priority,
      description: form.description
    };
    submit(() => api.openTicket(body), 'Reclamation envoyee au support');
    setForm(emptyForm);
  }

  return (
    <QuickForm title="Nouvelle reclamation" icon={Ticket} onSubmit={saveComplaint}>
      <SelectInput label="Contrat concerne" value={form.contractId} onChange={(contractId) => setForm({ ...form, contractId })} options={data.contracts.map((contract) => ({ value: contract.id, label: `${contract.contract_number} - ${contract.plan_name}` }))} />
      <TextInput label="Sujet" value={form.title} onChange={(title) => setForm({ ...form, title })} />
      <SelectInput label="Priorite" value={form.priority} onChange={(priority) => setForm({ ...form, priority })} options={[
        { value: 'basse', label: 'Basse' },
        { value: 'normale', label: 'Normale' },
        { value: 'haute', label: 'Haute' },
        { value: 'urgente', label: 'Urgente' }
      ]} />
      <TextAreaInput label="Description" value={form.description} onChange={(description) => setForm({ ...form, description })} />
    </QuickForm>
  );
}

function ClientComplaints({ data, submit }) {
  return (
    <>
      <ClientComplaintForm data={data} submit={submit} />
      <div className="panel table-panel">
        <PanelHeader icon={Ticket} title="Suivi de mes reclamations" />
        <div className="quote-list">
          {(data.tickets || []).length === 0 ? <p className="muted">Aucune reclamation envoyee.</p> : (data.tickets || []).map((item) => (
            <div className="quote-item" key={item.id}>
              <div>
                <strong>{item.title}</strong>
                <span>{item.contract_number || 'Sans contrat'} - Priorite {item.priority} - Statut {item.status}</span>
              </div>
              <span className="status-chip">{item.opened_at || '-'}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Clients({ data, submit }) {
  const emptyForm = { id: '', fullName: '', phone: '', address: '', clientType: 'particulier', email: '' };
  const [form, setForm] = useState(emptyForm);
  const isEditing = Boolean(form.id);

  function editClient(item) {
    setForm({
      id: item.id,
      fullName: item.full_name,
      phone: item.phone,
      address: item.address,
      clientType: item.client_type,
      email: item.email || ''
    });
  }

  return (
    <>
      <QuickForm title={isEditing ? 'Modifier client' : 'Nouveau client'} icon={Users} onSubmit={() => submit(() => isEditing ? api.updateClient(form.id, form) : api.createClient(form), isEditing ? 'Client modifie' : 'Client enregistre')}>
        <TextInput label="Nom complet" value={form.fullName} onChange={(fullName) => setForm({ ...form, fullName })} />
        <TextInput label="Telephone" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
        <TextInput label="Email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
        <SelectInput label="Type" value={form.clientType} onChange={(clientType) => setForm({ ...form, clientType })} options={['particulier', 'entreprise']} />
        <TextInput label="Adresse" value={form.address} onChange={(address) => setForm({ ...form, address })} />
        {isEditing && <button className="small-button" type="button" onClick={() => setForm(emptyForm)}>Annuler</button>}
      </QuickForm>
      <div className="panel table-panel">
        <PanelHeader icon={Phone} title="Clients" />
        <div className="quote-list">
          {data.clients.length === 0 ? <p className="muted">Aucun client</p> : data.clients.map((item) => (
            <div className="quote-item" key={item.id}>
              <div>
                <strong>{item.client_code} - {item.full_name}</strong>
                <span>{item.phone} - {item.address}</span>
              </div>
              <div className="quote-actions">
                <button className="icon-button" title="Modifier" onClick={() => editClient(item)}><Pencil size={17} /></button>
                <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deleteClient(item.id), 'Client supprime')}><Trash2 size={17} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Contracts({ data, submit, canClearSignature = false }) {
  const emptyForm = { id: '', clientId: '', planId: '', installationAddress: '', status: 'essai', activatedAt: todayInputDate(), billingDueDay: 5, otherPriceUsd: 10, equipmentTotalPriceUsd: 100, equipmentInitialPaymentUsd: 20, equipmentMonthlyPaymentUsd: '', equipmentPaidInFull: false };
  const [form, setForm] = useState(emptyForm);
  const isEditing = Boolean(form.id);
  const selectedPlan = data.plans.find((plan) => String(plan.id) === String(form.planId));
  const isOtherPlan = selectedPlan?.name === 'Autre';

  function editContract(item) {
    setForm({
      id: item.contract_id,
      clientId: item.client_id,
      planId: item.plan_id,
      installationAddress: item.installation_address,
      status: item.status,
      activatedAt: item.activated_at || todayInputDate(),
      billingDueDay: item.billing_due_day || 5,
      otherPriceUsd: isOtherPlanName(item.plan_name) ? item.monthly_price_usd : 10,
      equipmentTotalPriceUsd: item.equipment_total_price_usd || 100,
      equipmentInitialPaymentUsd: item.equipment_initial_payment_usd || 20,
      equipmentMonthlyPaymentUsd: item.equipment_monthly_payment_usd || '',
      equipmentPaidInFull: Boolean(item.equipment_paid_in_full)
    });
  }

  return (
    <>
      <QuickForm title={isEditing ? 'Modifier contrat' : 'Nouveau contrat'} icon={FileText} onSubmit={() => submit(() => isEditing ? api.updateContract(form.id, form) : api.createContract(form), isEditing ? 'Contrat modifie' : 'Contrat cree')}>
        <SelectInput label="Client" value={form.clientId} onChange={(clientId) => setForm({ ...form, clientId })} options={data.clients.map((client) => ({ value: client.id, label: client.full_name }))} />
        <SelectInput label="Bouquet" value={form.planId} onChange={(planId) => setForm({ ...form, planId })} options={data.plans.map((plan) => ({ value: plan.id, label: `${plan.name} - ${money(plan.monthly_price_usd)}` }))} />
        <SelectInput label="Statut" value={form.status} onChange={(status) => setForm({ ...form, status })} options={['brouillon', 'essai', 'actif', 'suspendu']} />
        {isOtherPlan && <TextInput label="Prix autre (USD)" type="number" value={form.otherPriceUsd} onChange={(otherPriceUsd) => setForm({ ...form, otherPriceUsd })} />}
        <TextInput label="Date de mise en service" type="date" value={form.activatedAt} onChange={(activatedAt) => setForm({ ...form, activatedAt })} />
        <TextInput label="Jour du mois pour payer" type="number" value={form.billingDueDay} onChange={(billingDueDay) => setForm({ ...form, billingDueDay: clampDueDay(billingDueDay) })} />
        <TextInput label="Prix total du materiel (USD)" type="number" value={form.equipmentTotalPriceUsd} onChange={(equipmentTotalPriceUsd) => setForm({ ...form, equipmentTotalPriceUsd, equipmentInitialPaymentUsd: form.equipmentPaidInFull ? equipmentTotalPriceUsd : form.equipmentInitialPaymentUsd })} />
        <SelectInput label="Paiement du kit" value={form.equipmentPaidInFull ? 'total' : 'tranches'} onChange={(value) => setForm({ ...form, equipmentPaidInFull: value === 'total', equipmentInitialPaymentUsd: value === 'total' ? form.equipmentTotalPriceUsd : form.equipmentInitialPaymentUsd })} options={[
          { value: 'tranches', label: 'Paiement par tranches' },
          { value: 'total', label: 'Kit paye totalement' }
        ]} />
        <TextInput label="Tranche initiale kit (USD)" type="number" value={form.equipmentInitialPaymentUsd} onChange={(equipmentInitialPaymentUsd) => setForm({ ...form, equipmentInitialPaymentUsd })} />
        {!form.equipmentPaidInFull && <TextInput label="Tranche mensuelle kit (USD)" type="number" value={form.equipmentMonthlyPaymentUsd} onChange={(equipmentMonthlyPaymentUsd) => setForm({ ...form, equipmentMonthlyPaymentUsd })} />}
        <TextInput label="Adresse installation" value={form.installationAddress} onChange={(installationAddress) => setForm({ ...form, installationAddress })} />
        {isEditing && <button className="small-button" type="button" onClick={() => setForm({ ...emptyForm, activatedAt: todayInputDate() })}>Annuler</button>}
      </QuickForm>
      <div className="panel table-panel">
        <PanelHeader icon={ClipboardList} title="Contrats en cours" />
        <div className="quote-list">
          {data.contracts.length === 0 ? <p className="muted">Aucun contrat</p> : data.contracts.map((item) => (
            <div className="quote-item" key={item.contract_id}>
              <div>
                <strong>{item.contract_number} - {item.client_name}</strong>
                <span>{item.plan_name} - {item.status} - {bandwidthText(item)} - Mise en service: {dateText(item.activated_at)}</span>
              </div>
              <div className="quote-actions">
                <button className="icon-button" title="Imprimer contrat" onClick={() => printContractDocument(item)}><Printer size={17} /></button>
                {canClearSignature && item.client_signed_at && <button className="small-button danger" title="Supprimer la signature client — il devra signer à nouveau" onClick={() => {
                  if (window.confirm(`Supprimer la signature client du contrat ${item.contract_number} ? Le client devra signer à nouveau.`)) {
                    submit(() => api.clearClientContractSignature(item.contract_id), 'Signature supprimée. Le client devra signer à nouveau.');
                  }
                }}><Trash2 size={16} />Retirer signature</button>}
                <button className="icon-button" title="Modifier" onClick={() => editContract(item)}><Pencil size={17} /></button>
                <button className="icon-button" title={item.status === 'suspendu' ? 'Reactiver et reprendre le compteur' : 'Activer'} onClick={() => submit(() => item.status === 'suspendu' ? api.restoreContract(item.contract_id) : api.updateContract(item.contract_id, { status: 'actif' }), item.status === 'suspendu' ? 'Contrat reactive, echeance reprise' : 'Contrat active')}><CheckCircle2 size={17} /></button>
                {item.status !== 'suspendu' && <button className="icon-button" title="Suspendre et figer le compteur" onClick={() => submit(() => api.suspendContract(item.contract_id), 'Contrat suspendu, echeance figee')}><X size={17} /></button>}
                <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deleteContract(item.contract_id), 'Contrat supprime')}><Trash2 size={17} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <TablePanel title="Soldes contrats" icon={BadgeDollarSign} columns={['Contrat', 'Client', 'Facture', 'Paye', 'Solde']} rows={data.balances.map((item) => [item.contract_number, item.client_name, money(item.total_invoiced_usd), money(item.total_paid_usd), money(item.balance_usd)])} />
    </>
  );
}

function Plans({ data, submit, canEdit }) {
  const [form, setForm] = useState(null);
  function edit(plan) {
    setForm({ id:plan.id, name:plan.name, bandwidthMbps:plan.bandwidth_mbps, recommendedUsage:plan.recommended_usage, monthlyPriceUsd:plan.monthly_price_usd, isActive:Boolean(Number(plan.is_active)) });
  }
  return <>
    {form && <section className="panel"><PanelHeader icon={Gauge} title="Modifier le bouquet" /><p className="muted">Les changements sont publiés sur l’accueil après enregistrement. Les factures déjà émises conservent leurs montants.</p>
      <form className="form-grid" onSubmit={event => { event.preventDefault(); submit(async () => { await api.updatePlan(form.id, form); setForm(null); }, 'Bouquet mis à jour sur le site'); }}>
        <label className="field"><span>Nom</span><input required maxLength={120} value={form.name} onChange={e => setForm({ ...form, name:e.target.value })} /></label>
        <label className="field"><span>Débit (Mbps)</span><input required type="number" min="0" step="1" value={form.bandwidthMbps} onChange={e => setForm({ ...form, bandwidthMbps:e.target.value })} /></label>
        <label className="field"><span>Prix mensuel (USD)</span><input required type="number" min="0" max="99999999.99" step="0.01" value={form.monthlyPriceUsd} onChange={e => setForm({ ...form, monthlyPriceUsd:e.target.value })} /></label>
        <label className="field"><span>Usages recommandés</span><input required maxLength={255} value={form.recommendedUsage} onChange={e => setForm({ ...form, recommendedUsage:e.target.value })} /></label>
        <label className="field checkbox-field"><input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive:e.target.checked })} /><span>Bouquet disponible</span></label>
        <div className="action-row"><button className="primary-button">Enregistrer</button><button className="secondary-button" type="button" onClick={() => setForm(null)}>Annuler</button></div>
      </form>
    </section>}
    <div className="plan-grid">{data.plans.map(plan => <div className="plan" key={plan.id}><div><Router size={22} /><strong>{plan.name}</strong></div><span>{plan.recommended_usage}</span><p>{bandwidthText(plan)}</p><b>{money(plan.monthly_price_usd)} / mois</b><small>{Number(plan.is_active) ? 'Disponible' : 'Masqué de l’accueil'}</small>{canEdit && <button className="small-button" onClick={() => edit(plan)}><Pencil size={16} /> Modifier</button>}</div>)}</div>
  </>;
}

function printInvoice(item) {
    const rows = [
      ['Installation', item.installation_amount_usd],
      ['Abonnement Internet', item.subscription_amount_usd],
      ['Paiement acompte materiel', item.equipment_installment_amount_usd],
      ['Penalite', item.penalty_amount_usd],
      ['Remise', positiveAmount(item.discount_amount_usd) ? -Number(item.discount_amount_usd) : 0]
    ].filter(([, amount]) => positiveAmount(Math.abs(Number(amount || 0))) > 0);
    const paidAmount = Number(item.paid_amount_usd || 0);
    const remainingAmount = Number(item.total_amount_usd || 0) - paidAmount;
    const html = `
      <html>
        <head><title>${text(item.invoice_number)}</title>${documentStyles()}</head>
        <body>
          <main class="doc compact-doc">
            <header class="doc-header compact-header">
              <div>
                ${documentBrand()}
                <div class="brand-sub">Contact officiel : +243 980 208 012</div>
              </div>
              <div class="doc-title">
                <h1>${invoiceTypeLabel(item.invoice_type)}</h1>
                <span class="badge">${text(item.invoice_number)}</span>
              </div>
            </header>
            <section class="grid compact-grid">
              <div class="box">
                <h2>Client</h2>
                <div class="field-line"><strong>Nom</strong><span>${text(item.client_name)}</span></div>
                <div class="field-line"><strong>Telephone</strong><span>${text(item.client_phone)}</span></div>
                <div class="field-line"><strong>Contrat</strong><span>${text(item.contract_number)}</span></div>
              </div>
              <div class="box">
                <h2>Periode</h2>
                <div class="field-line"><strong>Du</strong><span>${dateText(item.period_start)}</span></div>
                <div class="field-line"><strong>Au</strong><span>${dateText(item.period_end)}</span></div>
                <div class="field-line"><strong>Echeance</strong><span>${dateText(item.due_date)}</span></div>
                <div class="field-line"><strong>Statut</strong><span>${invoiceStatusLabel(item.status)}</span></div>
              </div>
            </section>
            <section class="box compact-box">
              <h2>Details</h2>
              <table>
                <tbody>
                  ${rows.map(([label, amount]) => `<tr><td>${text(label)}</td><td><strong>${money(amount)}</strong></td></tr>`).join('')}
                  <tr><td>Total</td><td><strong>${money(item.total_amount_usd)}</strong></td></tr>
                  ${paidAmount > 0 ? `<tr><td>Deja paye</td><td><strong>${money(paidAmount)}</strong></td></tr>` : ''}
                  ${paidAmount > 0 ? `<tr><td>Reste</td><td><strong>${money(remainingAmount)}</strong></td></tr>` : ''}
                </tbody>
              </table>
            </section>
            <section class="signature compact-signature">
              <div class="signature-box operator-signature"><strong>LWASIVA_NET</strong><p>Nom : KITSA LUSENGE LWASIVA Sage</p>${documentStamp()}</div>
              <div class="signature-box"><strong>Client</strong><p>Nom : ${text(item.client_name)}</p></div>
            </section>
          </main>
        </body>
      </html>`;
    printHtml(item.invoice_number, html);
  }

function printPaymentStatement(item, data) {
    const invoice = data.invoices.find((value) => String(value.id) === String(item.invoice_id)) || {};
    const invoiceNumber = item.invoice_number || invoice.invoice_number;
    const invoiceType = item.invoice_type || invoice.invoice_type;
    const periodStart = item.period_start || invoice.period_start;
    const periodEnd = item.period_end || invoice.period_end;
    const dueDate = item.due_date || invoice.due_date;
    const invoiceStatus = item.invoice_status || invoice.status;
    const contractNumber = item.contract_number || invoice.contract_number;
    const html = `
      <html>
        <head><title>${item.payment_reference}</title>${documentStyles()}</head>
        <body>
          <main class="doc">
            <header class="doc-header">
              <div>
                ${documentBrand()}
                <div class="brand-sub">Etat de paiement de facture</div>
                <div class="brand-sub">Contact officiel : +243 980 208 012</div>
              </div>
              <div class="doc-title">
                <h1>Recu de paiement</h1>
                <span class="badge">${text(item.payment_reference)}</span>
              </div>
            </header>

            <section class="grid">
              <div class="box">
                <h2>Client</h2>
                <div class="field-line"><strong>Nom</strong><span>${text(item.client_name)}</span></div>
                <div class="field-line"><strong>Telephone</strong><span>${text(item.client_phone)}</span></div>
                <div class="field-line"><strong>Contrat</strong><span>${text(contractNumber)}</span></div>
              </div>
              <div class="box">
                <h2>Facture</h2>
                <div class="field-line"><strong>Numero</strong><span>${text(invoiceNumber)}</span></div>
                <div class="field-line"><strong>Type</strong><span>${invoiceTypeLabel(invoiceType)}</span></div>
                <div class="field-line"><strong>Periode</strong><span>${text(periodStart)} - ${text(periodEnd)}</span></div>
                <div class="field-line"><strong>Date limite</strong><span>${dateText(dueDate)}</span></div>
                <div class="field-line"><strong>Statut</strong><span>${invoiceStatusLabel(invoiceStatus)}</span></div>
              </div>
            </section>

            <section class="box">
              <h2>Paiement recu</h2>
              <table>
                <tbody>
                  <tr><td>Montant paye</td><td><strong>${money(item.amount_usd)}</strong></td></tr>
                  <tr><td>Methode</td><td>${text(item.method)}</td></tr>
                  <tr><td>Transaction</td><td>${item.transaction_number || '-'}</td></tr>
                  <tr><td>Date paiement</td><td>${dateText(item.paid_at)}</td></tr>
                </tbody>
              </table>
              <p class="small">Ce document confirme uniquement le paiement reference ci-dessus. Le solde exact depend des paiements deja enregistres sur la facture.</p>
            </section>

            <section class="signature">
              <div class="signature-box operator-signature"><strong>Pour LWASIVA_NET</strong><p>Nom : KITSA LUSENGE LWASIVA Sage</p><p>Date : ${todayDisplayDate()}</p>${documentStamp()}</div>
              <div class="signature-box"><strong>Client</strong><p>Nom : ${text(item.client_name)}</p><p>Signature : ................................</p></div>
            </section>
            <footer class="footer">LWASIVA_NET - Reçu de paiement</footer>
          </main>
        </body>
      </html>`;
    printHtml(item.payment_reference, html);
  }

function Invoices({ data, submit }) {
  const emptyForm = { id: '', contractId: '', invoiceType: 'facture', status: 'non_reglee', periodStart: '', periodEnd: '', dueDate: '', installationAmountUsd: '', subscriptionAmountUsd: '', equipmentInstallmentAmountUsd: '', penaltyAmountUsd: '', discountAmountUsd: '' };
  const [form, setForm] = useState(emptyForm);
  const isEditing = Boolean(form.id);

  function setContract(contractId) {
    const contract = data.contracts.find((item) => String(item.contract_id) === String(contractId));
    const hasExistingInvoice = data.invoices.some((item) => String(item.contract_id) === String(contractId));
    setForm({
      ...form,
      contractId,
      subscriptionAmountUsd: contract?.monthly_price_usd || '',
      installationAmountUsd: !hasExistingInvoice ? contract?.equipment_initial_payment_usd || '' : ''
    });
  }

  function editInvoice(item) {
    setForm({
      id: item.id,
      contractId: item.contract_id,
      invoiceType: item.invoice_type || 'facture',
      status: item.status || 'non_reglee',
      periodStart: dateInputValue(item.period_start),
      periodEnd: dateInputValue(item.period_end),
      dueDate: dateInputValue(item.due_date),
      installationAmountUsd: item.installation_amount_usd || '',
      subscriptionAmountUsd: item.subscription_amount_usd || '',
      equipmentInstallmentAmountUsd: item.equipment_installment_amount_usd || '',
      penaltyAmountUsd: item.penalty_amount_usd || '',
      discountAmountUsd: item.discount_amount_usd || ''
    });
  }

  function saveInvoice() {
    const body = {
      ...form,
      contractId: form.contractId,
      installationAmountUsd: form.installationAmountUsd || 0,
      subscriptionAmountUsd: form.subscriptionAmountUsd || undefined,
      equipmentInstallmentAmountUsd: form.equipmentInstallmentAmountUsd || 0,
      penaltyAmountUsd: form.penaltyAmountUsd || 0,
      discountAmountUsd: form.discountAmountUsd || 0
    };

    const action = isEditing ? () => api.updateInvoice(form.id, body) : () => api.createInvoice(body);
    submit(action, isEditing ? 'Facture modifiee' : 'Facture creee');
    setForm(emptyForm);
  }


  return (
    <>
      <QuickForm title={isEditing ? 'Modifier facture' : 'Facture mensuelle'} icon={Receipt} onSubmit={saveInvoice}>
        <SelectInput label="Contrat" value={form.contractId} onChange={setContract} options={data.contracts.map((contract) => ({ value: contract.contract_id, label: `${contract.contract_number} - ${contract.client_name}` }))} />
        <SelectInput label="Type" value={form.invoiceType} onChange={(invoiceType) => setForm({ ...form, invoiceType })} options={[
          { value: 'facture', label: 'Facture' },
          { value: 'proforma', label: 'Proforma' },
          { value: 'avoir', label: 'Avoir' }
        ]} />
        <SelectInput label="Statut" value={form.status} onChange={(status) => setForm({ ...form, status })} options={[
          { value: 'brouillon', label: 'Brouillon' },
          { value: 'non_reglee', label: 'Non reglee' },
          { value: 'partielle', label: 'Partielle' },
          { value: 'payee', label: 'Payee' }
        ]} />
        <TextInput label="Debut" type="date" value={form.periodStart} onChange={(periodStart) => setForm({ ...form, periodStart })} />
        <TextInput label="Fin" type="date" value={form.periodEnd} onChange={(periodEnd) => setForm({ ...form, periodEnd })} />
        <TextInput label="Date limite de paiement" type="date" value={form.dueDate} onChange={(dueDate) => setForm({ ...form, dueDate })} />
        <TextInput label="Installation / equipement initial" type="number" value={form.installationAmountUsd} onChange={(installationAmountUsd) => setForm({ ...form, installationAmountUsd })} />
        <TextInput label="Abonnement USD" type="number" value={form.subscriptionAmountUsd} onChange={(subscriptionAmountUsd) => setForm({ ...form, subscriptionAmountUsd })} />
        <TextInput label="Paiement materiel USD" type="number" value={form.equipmentInstallmentAmountUsd} onChange={(equipmentInstallmentAmountUsd) => setForm({ ...form, equipmentInstallmentAmountUsd })} />
        <TextInput label="Penalite USD" type="number" value={form.penaltyAmountUsd} onChange={(penaltyAmountUsd) => setForm({ ...form, penaltyAmountUsd })} />
        <TextInput label="Remise USD" type="number" value={form.discountAmountUsd} onChange={(discountAmountUsd) => setForm({ ...form, discountAmountUsd })} />
        {isEditing && <button type="button" className="secondary-button" onClick={() => setForm(emptyForm)}><X size={17} /> Annuler</button>}
      </QuickForm>
      <div className="panel table-panel">
        <PanelHeader icon={Receipt} title="Factures" />
        <div className="quote-list">
          {data.invoices.length === 0 ? <p className="muted">Aucune facture</p> : data.invoices.map((item) => (
            <div className="quote-item" key={item.id}>
              <div>
                <strong>{item.invoice_number} - {item.client_name}</strong>
                <span>{invoiceTypeLabel(item.invoice_type)} - {invoiceStatusLabel(item.status)} - Total {money(item.total_amount_usd)} - Reste {money(Number(item.total_amount_usd || 0) - Number(item.paid_amount_usd || 0))}</span>
              </div>
              <div className="quote-actions">
                <button className="icon-button" title="Imprimer facture" onClick={() => printInvoice(item)}><Printer size={17} /></button>
                <button className="icon-button" title="Modifier" onClick={() => editInvoice(item)}><Pencil size={17} /></button>
                <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deleteInvoice(item.id), 'Facture supprimee')}><Trash2 size={17} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Payments({ data, submit }) {
  const emptyForm = { id: '', invoiceId: '', amountUsd: '', method: 'especes', transactionNumber: '', paidAt: currentDateTimeInput(), notes: '', isEquipmentPayment: false };
  const [form, setForm] = useState(emptyForm);
  const isEditing = Boolean(form.id);

  function editPayment(item) {
    setForm({
      id: item.id,
      invoiceId: item.invoice_id || '',
      amountUsd: item.amount_usd || '',
      method: item.method || 'especes',
      transactionNumber: item.transaction_number || '',
      paidAt: dateTimeInputValue(item.paid_at),
      notes: item.notes || '',
      isEquipmentPayment: Boolean(item.is_equipment_payment)
    });
  }

  function savePayment() {
    const body = {
      invoiceId: form.invoiceId,
      amountUsd: form.amountUsd,
      method: form.method,
      transactionNumber: form.transactionNumber,
      paidAt: form.paidAt || undefined,
      notes: form.notes || undefined,
      isEquipmentPayment: form.isEquipmentPayment
    };
    const action = isEditing ? () => api.updatePayment(form.id, body) : () => api.registerPayment(body);
    submit(action, isEditing ? 'Paiement modifie' : 'Paiement enregistre');
    setForm(emptyForm);
  }


  return (
    <>
      <QuickForm title={isEditing ? 'Modifier paiement' : 'Nouveau paiement'} icon={BadgeDollarSign} onSubmit={savePayment}>
        <SelectInput label="Facture" value={form.invoiceId} onChange={(invoiceId) => setForm({ ...form, invoiceId })} options={data.invoices.map((invoice) => ({ value: invoice.id, label: `${invoice.invoice_number} - ${money(invoice.total_amount_usd)}` }))} />
        <TextInput label="Montant USD" type="number" value={form.amountUsd} onChange={(amountUsd) => setForm({ ...form, amountUsd })} />
        <SelectInput label="Methode" value={form.method} onChange={(method) => setForm({ ...form, method })} options={['especes', 'airtel_money', 'mpesa', 'orange_money', 'banque', 'autre']} />
        <TextInput label="Transaction" value={form.transactionNumber} onChange={(transactionNumber) => setForm({ ...form, transactionNumber })} />
        <TextInput label="Date paiement" type="datetime-local" value={form.paidAt} onChange={(paidAt) => setForm({ ...form, paidAt })} />
        <TextInput label="Note" value={form.notes} onChange={(notes) => setForm({ ...form, notes })} />
        <label className="field checkbox-field">
          <span>Paiement materiel</span>
          <input type="checkbox" checked={form.isEquipmentPayment} onChange={(event) => setForm({ ...form, isEquipmentPayment: event.target.checked })} />
        </label>
        {isEditing && <button type="button" className="secondary-button" onClick={() => setForm(emptyForm)}><X size={17} /> Annuler</button>}
      </QuickForm>
      <div className="panel table-panel">
        <PanelHeader icon={BadgeDollarSign} title="Paiements" />
        <div className="quote-list">
          {data.payments.length === 0 ? <p className="muted">Aucun paiement</p> : data.payments.map((item) => (
            <div className="quote-item" key={item.id}>
              <div>
                <strong>{item.payment_reference} - {item.client_name}</strong>
                <span>{item.invoice_number || '-'} - {invoiceTypeLabel(item.invoice_type)} - {money(item.amount_usd)} - {item.method} - {item.paid_at}</span>
              </div>
              <div className="quote-actions">
                <button className="icon-button" title="Imprimer l'etat de paiement" onClick={() => printPaymentStatement(item, data)}><Printer size={17} /></button>
                <button className="icon-button" title="Modifier" onClick={() => editPayment(item)}><Pencil size={17} /></button>
                <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deletePayment(item.id), 'Paiement supprime')}><Trash2 size={17} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Budget({ data, submit }) {
  const emptyForm = {
    id: '',
    entryType: 'depense',
    categoryId: '',
    title: '',
    amountUsd: '',
    entryDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'especes',
    reference: '',
    notes: ''
  };
  const [form, setForm] = useState(emptyForm);
  const [categoryForm, setCategoryForm] = useState({ name: '', type: 'depense', description: '' });
  const isEditing = Boolean(form.id);
  const summary = data.budgetSummary?.summary || {};
  const categories = data.budgetCategories.filter((item) => item.type === form.entryType);
  const selectedCategory = categories.find((category) => String(category.id) === String(form.categoryId));
  const materialExpense = form.entryType === 'depense' && /matériel|materiel/i.test(selectedCategory?.name || '');

  function edit(item) {
    setForm({
      id: item.id,
      entryType: item.entry_type,
      categoryId: item.category_id,
      title: item.title,
      amountUsd: item.amount_usd,
      entryDate: item.entry_date,
      paymentMethod: item.payment_method,
      reference: item.reference || '',
      notes: item.notes || ''
    });
  }

  return (
    <>
      <div className="metric-grid">
        <div className="metric"><BadgeDollarSign size={20} /><span>Recettes</span><strong>{money(summary.total_recettes_usd)}</strong></div>
        <div className="metric"><Trash2 size={20} /><span>Depenses</span><strong>{money(summary.total_depenses_usd)}</strong></div>
        <div className="metric"><Building2 size={20} /><span>Solde</span><strong>{money(summary.solde_usd)}</strong></div>
      </div>

      <QuickForm title={isEditing ? 'Modifier une ligne budget' : 'Nouvelle ligne budget'} icon={BadgeDollarSign} onSubmit={() => submit(() => isEditing ? api.updateBudgetEntry(form.id, form) : api.createBudgetEntry(form), isEditing ? 'Ligne budget modifiee' : 'Ligne budget ajoutee')}>
        <SelectInput label="Type" value={form.entryType} onChange={(entryType) => setForm({ ...form, entryType, categoryId: '' })} options={[
          { value: 'recette', label: 'Recette / argent entre' },
          { value: 'depense', label: 'Depense / argent sorti' }
        ]} />
        <SelectInput label="Categorie" value={form.categoryId} onChange={(categoryId) => setForm({ ...form, categoryId })} options={categories.map((category) => ({ value: category.id, label: category.name }))} />
        <TextInput label={materialExpense ? 'Type de matériel' : 'Libellé'} placeholder={materialExpense ? 'Ex. Point d’accès, routeur, antenne…' : ''} value={form.title} onChange={(title) => setForm({ ...form, title })} />
        <TextInput label="Montant USD" type="number" value={form.amountUsd} onChange={(amountUsd) => setForm({ ...form, amountUsd })} />
        <TextInput label="Date" type="date" value={form.entryDate} onChange={(entryDate) => setForm({ ...form, entryDate })} />
        <SelectInput label="Methode" value={form.paymentMethod} onChange={(paymentMethod) => setForm({ ...form, paymentMethod })} options={['especes', 'airtel_money', 'mpesa', 'orange_money', 'banque', 'autre']} />
        <TextInput label="Reference" value={form.reference} onChange={(reference) => setForm({ ...form, reference })} />
        <TextInput label="Note" value={form.notes} onChange={(notes) => setForm({ ...form, notes })} />
        {isEditing && <button className="small-button" type="button" onClick={() => setForm(emptyForm)}>Annuler</button>}
      </QuickForm>

      <QuickForm title="Nouvelle categorie budget" icon={Plus} onSubmit={() => submit(() => api.createBudgetCategory(categoryForm), 'Categorie budget ajoutee')}>
        <TextInput label="Nom categorie" value={categoryForm.name} onChange={(name) => setCategoryForm({ ...categoryForm, name })} />
        <SelectInput label="Type" value={categoryForm.type} onChange={(type) => setCategoryForm({ ...categoryForm, type })} options={[
          { value: 'recette', label: 'Recette' },
          { value: 'depense', label: 'Depense' }
        ]} />
        <TextInput label="Description" value={categoryForm.description} onChange={(description) => setCategoryForm({ ...categoryForm, description })} />
      </QuickForm>

      <div className="panel table-panel">
        <PanelHeader icon={BadgeDollarSign} title="Recettes et depenses" />
        <div className="quote-list">
          {data.budgetEntries.length === 0 ? <p className="muted">Aucune ligne budget</p> : data.budgetEntries.map((item) => (
            <div className="quote-item" key={item.id}>
              <div>
                <strong>{item.entry_type === 'recette' ? 'Recette' : 'Depense'} - {item.title}</strong>
                <span>{item.category_name} - {money(item.amount_usd)} - {item.entry_date}</span>
              </div>
              <div className="quote-actions">
                <button className="icon-button" title="Modifier" onClick={() => edit(item)}><Pencil size={17} /></button>
                <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deleteBudgetEntry(item.id), 'Ligne budget supprimee')}><Trash2 size={17} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <TablePanel title="Totaux par categorie" icon={Building2} columns={['Type', 'Categorie', 'Total']} rows={(data.budgetSummary?.byCategory || []).map((item) => [item.entry_type, item.category_name, money(item.total_usd)])} />
    </>
  );
}

function emptyGhislainCashbookForm() {
  return {
    id: '',
    movementType: 'sortie',
    title: '',
    amountUsd: '',
    entryDate: todayInputDate(),
    paymentMethod: 'especes',
    reference: '',
    thirdParty: '',
    notes: ''
  };
}

function emptyGhislainBudgetForm() {
  return {
    id: '',
    entryType: 'depense',
    category: '',
    title: '',
    plannedAmountUsd: '',
    actualAmountUsd: '',
    entryDate: todayInputDate(),
    budgetPeriod: '',
    status: 'prevu',
    reference: '',
    notes: ''
  };
}

function ghislainTypeLabel(value) {
  const labels = {
    entree: 'Entree',
    sortie: 'Sortie',
    recette: 'Recette',
    depense: 'Depense',
    prevu: 'Prevu',
    engage: 'Engage',
    termine: 'Termine'
  };
  return labels[value] || value || '-';
}

function printGhislainCashbook(entries, summary) {
  const rows = entries.length === 0
    ? '<tr><td colspan="8">Aucune donnee</td></tr>'
    : entries.map((item) => `
      <tr>
        <td>${escapeReportCell(dateText(item.entry_date))}</td>
        <td>${escapeReportCell(ghislainTypeLabel(item.movement_type))}</td>
        <td>${escapeReportCell(item.title)}</td>
        <td>${escapeReportCell(item.third_party || '-')}</td>
        <td>${escapeReportCell(item.reference || '-')}</td>
        <td>${escapeReportCell(item.payment_method || '-')}</td>
        <td>${item.movement_type === 'entree' ? escapeReportCell(money(item.amount_usd)) : '-'}</td>
        <td>${item.movement_type === 'sortie' ? escapeReportCell(money(item.amount_usd)) : '-'}</td>
      </tr>`).join('');
  const html = `
    <html>
      <head><title>Livre de caisse Ghislain</title>${documentStyles()}</head>
      <body>
        <main class="doc">
          <header class="doc-header">
            <div>
              ${documentBrand()}
              <div class="brand-sub">Espace prive Ghislain</div>
              <div class="brand-sub">Imprime le ${todayDisplayDate()}</div>
            </div>
            <div class="doc-title">
              <h1>Livre de caisse</h1>
              <span class="badge">${entries.length} ligne(s)</span>
            </div>
          </header>
          <section class="report-meta">
            <div><span>Total entrees</span><strong>${money(summary.total_entrees_usd)}</strong></div>
            <div><span>Total sorties</span><strong>${money(summary.total_sorties_usd)}</strong></div>
            <div><span>Solde caisse</span><strong>${money(summary.solde_usd)}</strong></div>
          </section>
          <table>
            <thead><tr><th>Date</th><th>Type</th><th>Libelle</th><th>Personne</th><th>Reference</th><th>Methode</th><th>Entree</th><th>Sortie</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <section class="report-signatures">
            <div><strong>Etabli par Ghislain</strong>Nom, date et signature</div>
            <div><strong>Controle administratif</strong>Nom, date et signature</div>
          </section>
          <footer class="footer">LWASIVA_NET - Livre de caisse prive Ghislain</footer>
        </main>
      </body>
    </html>`;
  printHtml('Livre de caisse Ghislain', html);
}

function printGhislainCashbookSheet(item) {
  const html = `
    <html>
      <head><title>Fiche caisse - ${escapeReportCell(item.title)}</title>${documentStyles()}</head>
      <body>
        <main class="doc compact-doc">
          <header class="doc-header compact-header">
            <div>
              ${documentBrand()}
              <div class="brand-sub">Fiche livre de caisse - Ghislain</div>
            </div>
            <div class="doc-title">
              <h1>${escapeReportCell(ghislainTypeLabel(item.movement_type))}</h1>
              <span class="badge">${money(item.amount_usd)}</span>
            </div>
          </header>
          <section class="box">
            <h2>Operation</h2>
            <div class="field-line"><strong>Date</strong><span>${escapeReportCell(dateText(item.entry_date))}</span></div>
            <div class="field-line"><strong>Libelle</strong><span>${escapeReportCell(item.title)}</span></div>
            <div class="field-line"><strong>Montant</strong><span>${money(item.amount_usd)}</span></div>
            <div class="field-line"><strong>Methode</strong><span>${escapeReportCell(item.payment_method || '-')}</span></div>
            <div class="field-line"><strong>Reference</strong><span>${escapeReportCell(item.reference || '-')}</span></div>
            <div class="field-line"><strong>Personne</strong><span>${escapeReportCell(item.third_party || '-')}</span></div>
            <div class="field-line"><strong>Note</strong><span>${escapeReportCell(item.notes || '-')}</span></div>
          </section>
          <section class="signature compact-signature">
            <div class="signature-box"><strong>Ghislain</strong><br/>Signature</div>
            <div class="signature-box"><strong>Administration</strong><br/>Verification</div>
          </section>
          <footer class="footer">LWASIVA_NET - Fiche imprimee depuis l'espace Ghislain</footer>
        </main>
      </body>
    </html>`;
  printHtml(`Fiche caisse - ${item.title}`, html);
}

function printGhislainBudget(entries, summary, byCategory = []) {
  const rows = entries.length === 0
    ? '<tr><td colspan="9">Aucune donnee</td></tr>'
    : entries.map((item) => `
      <tr>
        <td>${escapeReportCell(dateText(item.entry_date))}</td>
        <td>${escapeReportCell(item.budget_period || '-')}</td>
        <td>${escapeReportCell(ghislainTypeLabel(item.entry_type))}</td>
        <td>${escapeReportCell(item.category)}</td>
        <td>${escapeReportCell(item.title)}</td>
        <td>${escapeReportCell(money(item.planned_amount_usd))}</td>
        <td>${escapeReportCell(money(item.actual_amount_usd))}</td>
        <td>${escapeReportCell(money(item.variance_usd))}</td>
        <td>${escapeReportCell(ghislainTypeLabel(item.status))}</td>
      </tr>`).join('');
  const categoryRows = byCategory.length === 0
    ? '<tr><td colspan="4">Aucun total par categorie</td></tr>'
    : byCategory.map((item) => `<tr><td>${escapeReportCell(ghislainTypeLabel(item.entry_type))}</td><td>${escapeReportCell(item.category)}</td><td>${money(item.planned_usd)}</td><td>${money(item.actual_usd)}</td></tr>`).join('');
  const html = `
    <html>
      <head><title>Fiche budgetaire Ghislain</title>${documentStyles()}</head>
      <body>
        <main class="doc">
          <header class="doc-header">
            <div>
              ${documentBrand()}
              <div class="brand-sub">Espace prive Ghislain</div>
              <div class="brand-sub">Imprime le ${todayDisplayDate()}</div>
            </div>
            <div class="doc-title">
              <h1>Fiche budgetaire</h1>
              <span class="badge">${entries.length} ligne(s)</span>
            </div>
          </header>
          <section class="report-meta">
            <div><span>Total prevu</span><strong>${money(summary.total_prevu_usd)}</strong></div>
            <div><span>Total realise</span><strong>${money(summary.total_realise_usd)}</strong></div>
            <div><span>Ecart</span><strong>${money(summary.ecart_usd)}</strong></div>
          </section>
          <h2>Details</h2>
          <table>
            <thead><tr><th>Date</th><th>Periode</th><th>Type</th><th>Categorie</th><th>Libelle</th><th>Prevu</th><th>Realise</th><th>Ecart</th><th>Statut</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <h2>Totaux par categorie</h2>
          <table>
            <thead><tr><th>Type</th><th>Categorie</th><th>Prevu</th><th>Realise</th></tr></thead>
            <tbody>${categoryRows}</tbody>
          </table>
          <section class="report-signatures">
            <div><strong>Etabli par Ghislain</strong>Nom, date et signature</div>
            <div><strong>Controle administratif</strong>Nom, date et signature</div>
          </section>
          <footer class="footer">LWASIVA_NET - Fiche budgetaire privee Ghislain</footer>
        </main>
      </body>
    </html>`;
  printHtml('Fiche budgetaire Ghislain', html);
}

function printGhislainBudgetSheet(item) {
  const html = `
    <html>
      <head><title>Fiche budgetaire - ${escapeReportCell(item.title)}</title>${documentStyles()}</head>
      <body>
        <main class="doc compact-doc">
          <header class="doc-header compact-header">
            <div>
              ${documentBrand()}
              <div class="brand-sub">Fiche budgetaire - Ghislain</div>
            </div>
            <div class="doc-title">
              <h1>${escapeReportCell(ghislainTypeLabel(item.entry_type))}</h1>
              <span class="badge">${escapeReportCell(ghislainTypeLabel(item.status))}</span>
            </div>
          </header>
          <section class="box">
            <h2>Ligne budgetaire</h2>
            <div class="field-line"><strong>Date</strong><span>${escapeReportCell(dateText(item.entry_date))}</span></div>
            <div class="field-line"><strong>Periode</strong><span>${escapeReportCell(item.budget_period || '-')}</span></div>
            <div class="field-line"><strong>Categorie</strong><span>${escapeReportCell(item.category)}</span></div>
            <div class="field-line"><strong>Libelle</strong><span>${escapeReportCell(item.title)}</span></div>
            <div class="field-line"><strong>Prevu</strong><span>${money(item.planned_amount_usd)}</span></div>
            <div class="field-line"><strong>Realise</strong><span>${money(item.actual_amount_usd)}</span></div>
            <div class="field-line"><strong>Ecart</strong><span>${money(item.variance_usd)}</span></div>
            <div class="field-line"><strong>Reference</strong><span>${escapeReportCell(item.reference || '-')}</span></div>
            <div class="field-line"><strong>Note</strong><span>${escapeReportCell(item.notes || '-')}</span></div>
          </section>
          <section class="signature compact-signature">
            <div class="signature-box"><strong>Ghislain</strong><br/>Signature</div>
            <div class="signature-box"><strong>Administration</strong><br/>Verification</div>
          </section>
          <footer class="footer">LWASIVA_NET - Fiche imprimee depuis l'espace Ghislain</footer>
        </main>
      </body>
    </html>`;
  printHtml(`Fiche budgetaire - ${item.title}`, html);
}

function GhislainWorkspace({ data, submit, mode }) {
  const [cashbookForm, setCashbookForm] = useState(emptyGhislainCashbookForm);
  const [budgetForm, setBudgetForm] = useState(emptyGhislainBudgetForm);
  const [cashbookTypeFilter, setCashbookTypeFilter] = useState('');
  const [cashbookMethodFilter, setCashbookMethodFilter] = useState('');
  const [budgetTypeFilter, setBudgetTypeFilter] = useState('');
  const [budgetCategoryFilter, setBudgetCategoryFilter] = useState('');
  const cashbookSummary = data.ghislainSummary?.cashbook || { total_entrees_usd: 0, total_sorties_usd: 0, solde_usd: 0 };
  const budgetSummary = data.ghislainSummary?.budget || { total_prevu_usd: 0, total_realise_usd: 0, ecart_usd: 0 };
  const byCategory = data.ghislainSummary?.byCategory || [];
  const cashbookEntries = data.ghislainCashbookEntries || [];
  const budgetEntries = data.ghislainBudgetEntries || [];
  const isCashbook = mode === 'cashbook';
  const cashbookEditing = Boolean(cashbookForm.id);
  const budgetEditing = Boolean(budgetForm.id);
  const filteredCashbookEntries = cashbookEntries.filter(item =>
    (!cashbookTypeFilter || item.movement_type === cashbookTypeFilter) &&
    (!cashbookMethodFilter || (item.payment_method || '__sans_methode__') === cashbookMethodFilter)
  );
  const cashbookMethods = [...new Set(cashbookEntries
    .filter(item => !cashbookTypeFilter || item.movement_type === cashbookTypeFilter)
    .map(item => item.payment_method || '__sans_methode__'))]
    .sort((a, b) => a.localeCompare(b, 'fr'));
  const filteredBudgetEntries = budgetEntries.filter(item =>
    (!budgetTypeFilter || item.entry_type === budgetTypeFilter) &&
    (!budgetCategoryFilter || (item.category || '__sans_categorie__') === budgetCategoryFilter)
  );
  const budgetCategories = [...new Set(budgetEntries
    .filter(item => !budgetTypeFilter || item.entry_type === budgetTypeFilter)
    .map(item => item.category || '__sans_categorie__'))]
    .sort((a, b) => a.localeCompare(b, 'fr'));
  const filteredCashbookSummary = filteredCashbookEntries.reduce((summary, item) => {
    const amount = Number(item.amount_usd || 0);
    if (item.movement_type === 'entree') summary.total_entrees_usd += amount;
    if (item.movement_type === 'sortie') summary.total_sorties_usd += amount;
    summary.solde_usd = summary.total_entrees_usd - summary.total_sorties_usd;
    return summary;
  }, { total_entrees_usd: 0, total_sorties_usd: 0, solde_usd: 0 });
  const filteredBudgetSummary = filteredBudgetEntries.reduce((summary, item) => {
    summary.total_prevu_usd += Number(item.planned_amount_usd || 0);
    summary.total_realise_usd += Number(item.actual_amount_usd || 0);
    summary.ecart_usd = summary.total_prevu_usd - summary.total_realise_usd;
    return summary;
  }, { total_prevu_usd: 0, total_realise_usd: 0, ecart_usd: 0 });
  const filteredBudgetByCategory = [...new Set(filteredBudgetEntries.map(item => `${item.entry_type}::${item.category || ''}`))].map(key => {
    const [entry_type, category] = key.split('::');
    const entries = filteredBudgetEntries.filter(item => item.entry_type === entry_type && (item.category || '') === category);
    return {
      entry_type,
      category: category || 'Sans categorie',
      planned_usd: entries.reduce((total, item) => total + Number(item.planned_amount_usd || 0), 0),
      actual_usd: entries.reduce((total, item) => total + Number(item.actual_amount_usd || 0), 0)
    };
  });

  function saveCashbookEntry() {
    const action = cashbookEditing
      ? () => api.updateGhislainCashbookEntry(cashbookForm.id, cashbookForm)
      : () => api.createGhislainCashbookEntry(cashbookForm);
    submit(action, cashbookEditing ? 'Ligne caisse modifiee' : 'Ligne caisse enregistree');
    setCashbookForm(emptyGhislainCashbookForm());
  }

  function editCashbookEntry(item) {
    setCashbookForm({
      id: item.id,
      movementType: item.movement_type,
      title: item.title,
      amountUsd: item.amount_usd,
      entryDate: dateInputValue(item.entry_date) || todayInputDate(),
      paymentMethod: item.payment_method || 'especes',
      reference: item.reference || '',
      thirdParty: item.third_party || '',
      notes: item.notes || ''
    });
  }

  function saveBudgetEntry() {
    const action = budgetEditing
      ? () => api.updateGhislainBudgetEntry(budgetForm.id, budgetForm)
      : () => api.createGhislainBudgetEntry(budgetForm);
    submit(action, budgetEditing ? 'Fiche budgetaire modifiee' : 'Fiche budgetaire enregistree');
    setBudgetForm(emptyGhislainBudgetForm());
  }

  function editBudgetEntry(item) {
    setBudgetForm({
      id: item.id,
      entryType: item.entry_type,
      category: item.category,
      title: item.title,
      plannedAmountUsd: item.planned_amount_usd,
      actualAmountUsd: item.actual_amount_usd,
      entryDate: dateInputValue(item.entry_date) || todayInputDate(),
      budgetPeriod: item.budget_period || '',
      status: item.status || 'prevu',
      reference: item.reference || '',
      notes: item.notes || ''
    });
  }

  return (
    <>
      <section className="ghislain-hero">
        <div>
          <span className="reports-eyebrow"><BookOpen size={14} /> Espace prive</span>
          <h2>{isCashbook ? 'Livre de caisse Ghislain' : 'Fiche budgetaire Ghislain'}</h2>
          <p>Ces fiches restent separees du budget et des rapports administratifs generaux.</p>
        </div>
        <div className="ghislain-hero-actions">
          <button className={`small-button ${isCashbook ? 'active' : ''}`} type="button" onClick={() => printGhislainCashbook(filteredCashbookEntries, filteredCashbookSummary)}>
            <Printer size={16} />
            Imprimer caisse
          </button>
          <button className={`small-button ${!isCashbook ? 'active' : ''}`} type="button" onClick={() => printGhislainBudget(filteredBudgetEntries, filteredBudgetSummary, filteredBudgetByCategory)}>
            <Printer size={16} />
            Imprimer budget
          </button>
        </div>
      </section>

      <div className="metric-grid ghislain-metric-grid">
        <div className="metric"><BadgeDollarSign size={20} /><span>Entrees caisse</span><strong>{money(cashbookSummary.total_entrees_usd)}</strong></div>
        <div className="metric"><Trash2 size={20} /><span>Sorties caisse</span><strong>{money(cashbookSummary.total_sorties_usd)}</strong></div>
        <div className="metric"><Building2 size={20} /><span>Solde caisse</span><strong>{money(cashbookSummary.solde_usd)}</strong></div>
        <div className="metric"><ClipboardList size={20} /><span>Budget prevu</span><strong>{money(budgetSummary.total_prevu_usd)}</strong></div>
        <div className="metric"><CheckCircle2 size={20} /><span>Budget realise</span><strong>{money(budgetSummary.total_realise_usd)}</strong></div>
        <div className="metric"><BarChart3 size={20} /><span>Ecart budget</span><strong>{money(budgetSummary.ecart_usd)}</strong></div>
      </div>

      {isCashbook ? (
        <>
          <QuickForm title={cashbookEditing ? 'Modifier une ligne du livre de caisse' : 'Nouvelle ligne du livre de caisse'} icon={BookOpen} onSubmit={saveCashbookEntry}>
            <SelectInput label="Type" value={cashbookForm.movementType} onChange={(movementType) => setCashbookForm({ ...cashbookForm, movementType })} options={[
              { value: 'entree', label: 'Entree caisse' },
              { value: 'sortie', label: 'Sortie caisse' }
            ]} />
            <TextInput label="Libelle" value={cashbookForm.title} onChange={(title) => setCashbookForm({ ...cashbookForm, title })} />
            <TextInput label="Montant USD" type="number" value={cashbookForm.amountUsd} onChange={(amountUsd) => setCashbookForm({ ...cashbookForm, amountUsd })} />
            <TextInput label="Date" type="date" value={cashbookForm.entryDate} onChange={(entryDate) => setCashbookForm({ ...cashbookForm, entryDate })} />
            <SelectInput label="Methode" value={cashbookForm.paymentMethod} onChange={(paymentMethod) => setCashbookForm({ ...cashbookForm, paymentMethod })} options={['especes', 'airtel_money', 'mpesa', 'orange_money', 'banque', 'autre']} />
            <TextInput label="Reference / piece" value={cashbookForm.reference} onChange={(reference) => setCashbookForm({ ...cashbookForm, reference })} />
            <TextInput label="Personne / service" value={cashbookForm.thirdParty} onChange={(thirdParty) => setCashbookForm({ ...cashbookForm, thirdParty })} />
            <TextAreaInput label="Note" value={cashbookForm.notes} onChange={(notes) => setCashbookForm({ ...cashbookForm, notes })} />
            {cashbookEditing && <button className="small-button" type="button" onClick={() => setCashbookForm(emptyGhislainCashbookForm())}><X size={17} /> Annuler</button>}
          </QuickForm>

          <div className="panel table-panel ghislain-panel">
            <div className="report-panel-header">
              <PanelHeader icon={BookOpen} title="Registre du livre de caisse" />
              <button className="small-button" type="button" onClick={() => printGhislainCashbook(filteredCashbookEntries, filteredCashbookSummary)}><Printer size={17} /> Imprimer</button>
            </div>
            <div className="ghislain-filters">
              <SelectInput label="Type de mouvement" value={cashbookTypeFilter} emptyLabel="Toutes les entrées et sorties" onChange={value => { setCashbookTypeFilter(value); setCashbookMethodFilter(''); }} options={[
                { value: 'entree', label: 'Recettes / entrées' }, { value: 'sortie', label: 'Dépenses / sorties' }
              ]} />
              <SelectInput label="Moyen de paiement" value={cashbookMethodFilter} emptyLabel="Tous les moyens" onChange={setCashbookMethodFilter} options={cashbookMethods.map(value => ({ value, label: value === '__sans_methode__' ? 'Sans moyen indiqué' : value.replaceAll('_', ' ') }))} />
              <span>{filteredCashbookEntries.length} ligne(s)</span>
            </div>
            <div className="quote-list">
              {cashbookEntries.length === 0 ? <p className="muted">Aucune ligne du livre de caisse.</p> : filteredCashbookEntries.length === 0 ? <p className="muted">Aucune ligne ne correspond à ces filtres.</p> : filteredCashbookEntries.map((item) => (
                <div className={`quote-item ghislain-record ${item.movement_type}`} key={item.id}>
                  <div>
                    <strong>{ghislainTypeLabel(item.movement_type)} - {item.title}</strong>
                    <span>{dateText(item.entry_date)} - {item.third_party || 'Sans personne'} - {item.reference || 'Sans reference'} - {item.payment_method}</span>
                  </div>
                  <div className="quote-actions">
                    <span className="status-chip">{money(item.amount_usd)}</span>
                    <button className="icon-button" title="Imprimer la fiche" onClick={() => printGhislainCashbookSheet(item)}><Printer size={17} /></button>
                    <button className="icon-button" title="Modifier" onClick={() => editCashbookEntry(item)}><Pencil size={17} /></button>
                    <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deleteGhislainCashbookEntry(item.id), 'Ligne caisse supprimee')}><Trash2 size={17} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <QuickForm title={budgetEditing ? 'Modifier une fiche budgetaire Ghislain' : 'Nouvelle fiche budgetaire Ghislain'} icon={Building2} onSubmit={saveBudgetEntry}>
            <SelectInput label="Type" value={budgetForm.entryType} onChange={(entryType) => setBudgetForm({ ...budgetForm, entryType })} options={[
              { value: 'recette', label: 'Recette prevue' },
              { value: 'depense', label: 'Depense prevue' }
            ]} />
            <TextInput label="Categorie" value={budgetForm.category} onChange={(category) => setBudgetForm({ ...budgetForm, category })} />
            <TextInput label="Libelle" value={budgetForm.title} onChange={(title) => setBudgetForm({ ...budgetForm, title })} />
            <TextInput label="Montant prevu USD" type="number" value={budgetForm.plannedAmountUsd} onChange={(plannedAmountUsd) => setBudgetForm({ ...budgetForm, plannedAmountUsd })} />
            <TextInput label="Montant realise USD" type="number" value={budgetForm.actualAmountUsd} onChange={(actualAmountUsd) => setBudgetForm({ ...budgetForm, actualAmountUsd })} />
            <TextInput label="Date" type="date" value={budgetForm.entryDate} onChange={(entryDate) => setBudgetForm({ ...budgetForm, entryDate })} />
            <TextInput label="Periode" value={budgetForm.budgetPeriod} onChange={(budgetPeriod) => setBudgetForm({ ...budgetForm, budgetPeriod })} />
            <SelectInput label="Statut" value={budgetForm.status} onChange={(status) => setBudgetForm({ ...budgetForm, status })} options={[
              { value: 'prevu', label: 'Prevu' },
              { value: 'engage', label: 'Engage' },
              { value: 'termine', label: 'Termine' }
            ]} />
            <TextInput label="Reference" value={budgetForm.reference} onChange={(reference) => setBudgetForm({ ...budgetForm, reference })} />
            <TextAreaInput label="Note" value={budgetForm.notes} onChange={(notes) => setBudgetForm({ ...budgetForm, notes })} />
            {budgetEditing && <button className="small-button" type="button" onClick={() => setBudgetForm(emptyGhislainBudgetForm())}><X size={17} /> Annuler</button>}
          </QuickForm>

          <div className="panel table-panel ghislain-panel">
            <div className="report-panel-header">
              <PanelHeader icon={Building2} title="Registre des fiches budgetaires Ghislain" />
              <button className="small-button" type="button" onClick={() => printGhislainBudget(filteredBudgetEntries, filteredBudgetSummary, filteredBudgetByCategory)}><Printer size={17} /> Imprimer</button>
            </div>
            <div className="ghislain-filters">
              <SelectInput label="Type d’opération" value={budgetTypeFilter} emptyLabel="Recettes et dépenses" onChange={value => { setBudgetTypeFilter(value); setBudgetCategoryFilter(''); }} options={[
                { value: 'recette', label: 'Recettes' }, { value: 'depense', label: 'Dépenses' }
              ]} />
              <SelectInput label="Catégorie" value={budgetCategoryFilter} emptyLabel="Toutes les catégories" onChange={setBudgetCategoryFilter} options={budgetCategories.map(value => ({ value, label: value === '__sans_categorie__' ? 'Sans catégorie' : value }))} />
              <span>{filteredBudgetEntries.length} fiche(s)</span>
            </div>
            <div className="quote-list">
              {budgetEntries.length === 0 ? <p className="muted">Aucune fiche budgetaire Ghislain.</p> : filteredBudgetEntries.length === 0 ? <p className="muted">Aucune fiche ne correspond à ces filtres.</p> : filteredBudgetEntries.map((item) => (
                <div className={`quote-item ghislain-record ${item.entry_type}`} key={item.id}>
                  <div>
                    <strong>{ghislainTypeLabel(item.entry_type)} - {item.category} - {item.title}</strong>
                    <span>{dateText(item.entry_date)} - {item.budget_period || 'Sans periode'} - prevu {money(item.planned_amount_usd)} - realise {money(item.actual_amount_usd)}</span>
                  </div>
                  <div className="quote-actions">
                    <span className="status-chip">{ghislainTypeLabel(item.status)}</span>
                    <button className="icon-button" title="Imprimer la fiche" onClick={() => printGhislainBudgetSheet(item)}><Printer size={17} /></button>
                    <button className="icon-button" title="Modifier" onClick={() => editBudgetEntry(item)}><Pencil size={17} /></button>
                    <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deleteGhislainBudgetEntry(item.id), 'Fiche budgetaire supprimee')}><Trash2 size={17} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <TablePanel title="Totaux budgetaires Ghislain par categorie" icon={BarChart3} columns={['Type', 'Categorie', 'Prevu', 'Realise']} rows={filteredBudgetByCategory.map((item) => [ghislainTypeLabel(item.entry_type), item.category, money(item.planned_usd), money(item.actual_usd)])} />
        </>
      )}
    </>
  );
}

function Equipment({ data, submit }) {
  const emptyAssignment = {
    id: '',
    contractId: '',
    equipmentKitId: '',
    equipmentName: '',
    cpeSerialNumber: '',
    routerSerialNumber: '',
    ipAddress: '',
    macAddress: '',
    installedAt: todayInputDate(),
    ownershipStatus: 'propriete_operateur',
    conditionStatus: 'bon',
    notes: ''
  };
  const [assignment, setAssignment] = useState(emptyAssignment);
  const [kitForm, setKitForm] = useState({ name: '', description: '', totalPriceUsd: 100, stockQuantity: 0 });
  const [installment, setInstallment] = useState({ contractId: '', installmentNumber: 1, amountUsd: 20, dueDate: '' });
  const isEditing = Boolean(assignment.id);
  const totalStock = data.kits.reduce((sum, kit) => sum + Number(kit.stock_quantity || 0), 0);
  const assignedStock = data.kits.reduce((sum, kit) => sum + Number(kit.assigned_count || 0), 0);
  const equipmentStatusByContract = new Map(data.equipmentStatus.map((item) => [String(item.contract_id), item]));
  const contractsWithKitBalance = data.contracts.filter((contract) => {
    const status = equipmentStatusByContract.get(String(contract.contract_id));
    const remaining = status ? Number(status.equipment_remaining_usd || 0) : Number(contract.equipment_total_price_usd || 100);
    return remaining > 0;
  });

  function editAssignment(item) {
    setAssignment({
      id: item.id,
      contractId: item.contract_id || '',
      equipmentKitId: item.equipment_kit_id || '',
      equipmentName: item.equipment_name || item.kit_name || '',
      cpeSerialNumber: item.cpe_serial_number || '',
      routerSerialNumber: item.router_serial_number || '',
      ipAddress: item.ip_address || '',
      macAddress: item.mac_address || '',
      installedAt: dateInputValue(item.installed_at) || todayInputDate(),
      ownershipStatus: item.ownership_status || 'propriete_operateur',
      conditionStatus: item.condition_status || 'bon',
      notes: item.notes || ''
    });
  }

  function saveAssignment() {
    const body = {
      contractId: assignment.contractId,
      equipmentKitId: assignment.equipmentKitId,
      equipmentName: assignment.equipmentName,
      cpeSerialNumber: assignment.cpeSerialNumber || undefined,
      routerSerialNumber: assignment.routerSerialNumber || undefined,
      ipAddress: assignment.ipAddress,
      macAddress: assignment.macAddress || undefined,
      installedAt: assignment.installedAt || undefined,
      ownershipStatus: assignment.ownershipStatus,
      conditionStatus: assignment.conditionStatus,
      notes: assignment.notes || undefined
    };
    const action = isEditing
      ? () => api.updateEquipmentAssignment(assignment.id, body)
      : () => api.assignEquipment(body);
    submit(action, isEditing ? 'Affectation materiel modifiee' : 'Equipement affecte au client');
    setAssignment(emptyAssignment);
  }

  return (
    <>
      <div className="metric-grid equipment-metrics">
        <div className="metric"><Router size={20} /><span>Equipements affectes</span><strong>{data.equipmentAssignments.length}</strong></div>
        <div className="metric"><Wifi size={20} /><span>Adresses IP renseignees</span><strong>{data.equipmentAssignments.filter((item) => item.ip_address).length}</strong></div>
        <div className="metric"><Boxes size={20} /><span>Materiel achete</span><strong>{totalStock}</strong></div>
        <div className="metric"><CheckCircle2 size={20} /><span>Stock disponible</span><strong>{Math.max(totalStock - assignedStock, 0)}</strong></div>
      </div>

      <QuickForm title="Categorie / stock materiel" icon={Boxes} onSubmit={() => submit(() => api.createKit(kitForm), 'Categorie materiel ajoutee')}>
        <TextInput label="Categorie" value={kitForm.name} onChange={(name) => setKitForm({ ...kitForm, name })} />
        <TextInput label="Quantite achetee" type="number" value={kitForm.stockQuantity} onChange={(stockQuantity) => setKitForm({ ...kitForm, stockQuantity })} />
        <TextInput label="Prix unitaire USD" type="number" value={kitForm.totalPriceUsd} onChange={(totalPriceUsd) => setKitForm({ ...kitForm, totalPriceUsd })} />
        <TextInput label="Description" value={kitForm.description} onChange={(description) => setKitForm({ ...kitForm, description })} />
      </QuickForm>

      <TablePanel title="Stock par categorie" icon={Boxes} columns={['Categorie', 'Achete', 'Affecte', 'Disponible']} rows={data.kits.map((item) => [item.name, item.stock_quantity || 0, item.assigned_count || 0, item.available_count || 0])} />

      <QuickForm title={isEditing ? 'Modifier l equipement client' : 'Enregistrer un equipement client'} icon={Router} onSubmit={saveAssignment}>
        <SelectInput label="Client / contrat" value={assignment.contractId} onChange={(contractId) => setAssignment({ ...assignment, contractId })} options={data.contracts.map((contract) => ({ value: contract.contract_id, label: `${contract.client_name} - ${contract.contract_number}` }))} />
        <SelectInput label="Kit" value={assignment.equipmentKitId} onChange={(equipmentKitId) => setAssignment({ ...assignment, equipmentKitId })} options={data.kits.map((kit) => ({ value: kit.id, label: kit.name }))} />
        <TextInput label="Nom / modele equipement" value={assignment.equipmentName} onChange={(equipmentName) => setAssignment({ ...assignment, equipmentName })} />
        <TextInput label="Adresse IP" value={assignment.ipAddress} onChange={(ipAddress) => setAssignment({ ...assignment, ipAddress })} />
        <TextInput label="Adresse MAC" value={assignment.macAddress} onChange={(macAddress) => setAssignment({ ...assignment, macAddress })} />
        <TextInput label="Serie CPE" value={assignment.cpeSerialNumber} onChange={(cpeSerialNumber) => setAssignment({ ...assignment, cpeSerialNumber })} />
        <TextInput label="Serie routeur" value={assignment.routerSerialNumber} onChange={(routerSerialNumber) => setAssignment({ ...assignment, routerSerialNumber })} />
        <TextInput label="Date installation" type="date" value={assignment.installedAt} onChange={(installedAt) => setAssignment({ ...assignment, installedAt })} />
        <SelectInput label="Propriete" value={assignment.ownershipStatus} onChange={(ownershipStatus) => setAssignment({ ...assignment, ownershipStatus })} options={[
          { value: 'propriete_operateur', label: 'Propriete LWASIVA_NET' },
          { value: 'propriete_client', label: 'Propriete client' }
        ]} />
        <SelectInput label="Etat" value={assignment.conditionStatus} onChange={(conditionStatus) => setAssignment({ ...assignment, conditionStatus })} options={[
          { value: 'neuf', label: 'Neuf' },
          { value: 'bon', label: 'Bon' },
          { value: 'a_reparer', label: 'A reparer' },
          { value: 'remplace', label: 'Remplace' },
          { value: 'recupere', label: 'Recupere' }
        ]} />
        <TextAreaInput label="Notes techniques" value={assignment.notes} onChange={(notes) => setAssignment({ ...assignment, notes })} />
        {isEditing && <button type="button" className="small-button" onClick={() => setAssignment(emptyAssignment)}><X size={17} /> Annuler</button>}
      </QuickForm>

      <div className="panel table-panel">
        <PanelHeader icon={Router} title="Registre equipements et adresses IP" />
        <div className="quote-list">
          {data.equipmentAssignments.length === 0 ? <p className="muted">Aucun equipement affecte.</p> : data.equipmentAssignments.map((item) => (
            <div className="quote-item equipment-record" key={item.id}>
              <div className="equipment-record-main">
                <strong>{item.client_name} - {item.equipment_name || item.kit_name}</strong>
                <span>{item.contract_number} - {item.plan_name} - Installe le {dateText(item.installed_at)}</span>
                <div className="network-identifiers">
                  <span><b>IP</b>{item.ip_address || '-'}</span>
                  <span><b>MAC</b>{item.mac_address || '-'}</span>
                  <span><b>CPE</b>{item.cpe_serial_number || '-'}</span>
                  <span><b>Routeur</b>{item.router_serial_number || '-'}</span>
                </div>
              </div>
              <div className="quote-actions">
                <span className={`equipment-state ${item.condition_status}`}>{item.condition_status}</span>
                <button className="icon-button" title="Modifier" onClick={() => editAssignment(item)}><Pencil size={17} /></button>
                <button className="icon-button danger" title="Supprimer" onClick={() => submit(() => api.deleteEquipmentAssignment(item.id), 'Affectation materiel supprimee')}><Trash2 size={17} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {contractsWithKitBalance.length > 0 ? (
        <QuickForm title="Paiement du kit internet" icon={Boxes} onSubmit={() => submit(() => api.createInstallment(installment), 'Paiement du kit cree')}>
          <SelectInput
            label="Contrat"
            value={installment.contractId}
            onChange={(contractId) => {
              const status = equipmentStatusByContract.get(String(contractId));
              setInstallment({
                ...installment,
                contractId,
                amountUsd: status ? Number(status.equipment_remaining_usd || installment.amountUsd) : installment.amountUsd
              });
            }}
            options={contractsWithKitBalance.map((contract) => {
              const status = equipmentStatusByContract.get(String(contract.contract_id));
              return {
                value: contract.contract_id,
                label: `${contract.contract_number} - ${contract.client_name} - reste ${money(status?.equipment_remaining_usd || contract.equipment_total_price_usd || 100)}`
              };
            })}
          />
          <TextInput label="Numero du paiement" type="number" value={installment.installmentNumber} onChange={(installmentNumber) => setInstallment({ ...installment, installmentNumber })} />
          <TextInput label="Montant USD" type="number" value={installment.amountUsd} onChange={(amountUsd) => setInstallment({ ...installment, amountUsd })} />
          <TextInput label="Date limite de paiement" type="date" value={installment.dueDate} onChange={(dueDate) => setInstallment({ ...installment, dueDate })} />
        </QuickForm>
      ) : (
        <div className="panel">
          <PanelHeader icon={CheckCircle2} title="Paiement du kit internet" />
          <p className="muted">Tous les kits enregistres sont en ordre. Aucun champ de paiement materiel a afficher.</p>
        </div>
      )}
      <TablePanel title="Etat materiel" icon={Router} columns={['Contrat', 'Client', 'Kit', 'Paye', 'Reste']} rows={data.equipmentStatus.map((item) => [item.contract_number, item.client_name, item.equipment_kit || '-', money(item.equipment_paid_usd), money(item.equipment_remaining_usd)])} />
    </>
  );
}

function Reports({ data, canExportGlobal }) {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  async function exportGlobal() {
    setExporting(true); setExportError('');
    try { await downloadGlobalReport(); } catch (error) { setExportError(error.message); } finally { setExporting(false); }
  }
  const now = new Date();
  const [selectedPaymentClientId, setSelectedPaymentClientId] = useState('all');
  const [activeReportId, setActiveReportId] = useState('client-payments');
  const [clientFinancials, setClientFinancials] = useState({ rows: [], totals: {} });
  const [clientFinancialsError, setClientFinancialsError] = useState('');
  useEffect(() => {
    let active = true;
    api.clientFinancialReports()
      .then(result => { if (active) setClientFinancials(result); })
      .catch(error => { if (active) setClientFinancialsError(error.message); });
    return () => { active = false; };
  }, []);
  const formatReportDate = (value, includeTime = false) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return includeTime ? date.toLocaleString('fr-FR') : date.toLocaleDateString('fr-FR');
  };
  const equipmentPaid = data.equipmentStatus.filter((item) => Number(item.equipment_remaining_usd || 0) <= 0 && Number(item.equipment_paid_usd || 0) > 0);
  const equipmentPending = data.equipmentStatus.filter((item) => Number(item.equipment_remaining_usd || 0) > 0);
  const unpaid = data.unpaidInvoices || [];
  const budgetSummary = data.budgetSummary?.summary || {};
  const deadlineRows = data.contracts
    .map((contract) => ({ contract, countdown: subscriptionCountdownForContract(contract, data.invoices, now) }))
    .filter((item) => item.countdown)
    .sort((a, b) => a.countdown.remainingMs - b.countdown.remainingMs);
  const paymentClients = data.clients
    .filter((client) => data.payments.some((payment) => String(payment.client_id) === String(client.id)))
    .sort((a, b) => String(a.full_name).localeCompare(String(b.full_name), 'fr'));
  const selectedPaymentClient = paymentClients.find((client) => String(client.id) === String(selectedPaymentClientId));
  const selectedClientPayments = data.payments.filter((payment) => selectedPaymentClientId === 'all' || String(payment.client_id) === String(selectedPaymentClientId));
  const selectedClientPaymentTotal = selectedClientPayments.reduce((total, payment) => total + Number(payment.amount_usd || 0), 0);
  const clientPaymentRows = selectedClientPayments.map((payment) => [
    formatReportDate(payment.paid_at, true),
    payment.payment_reference,
    payment.contract_number,
    payment.invoice_number || '-',
    invoiceTypeLabel(payment.invoice_type),
    payment.method,
    payment.transaction_number || '-',
    money(payment.amount_usd)
  ]);
  if (clientPaymentRows.length > 0) clientPaymentRows.push(['', '', '', '', '', '', 'TOTAL PAYE', money(selectedClientPaymentTotal)]);

  const reports = [
    {
      title: 'Abonnements et matériel par client',
      icon: Boxes,
      columns: ['Code', 'Client', 'Contrats', 'Abonnement payé estimé*', 'Coût matériel', 'Matériel payé', 'Reste matériel'],
      rows: [
        ...clientFinancials.rows.map(item => [item.client_code, item.client_name, item.contract_count, money(item.subscription_paid_usd), money(item.equipment_total_usd), money(item.equipment_paid_usd), money(item.equipment_remaining_usd)]),
        ...(clientFinancials.rows.length ? [['', 'TOTAL', '', money(clientFinancials.totals.subscription_paid_usd), money(clientFinancials.totals.equipment_total_usd), money(clientFinancials.totals.equipment_paid_usd), money(clientFinancials.totals.equipment_remaining_usd)]] : [])
      ]
    },
    {
      title: 'Rapport echeances abonnements',
      icon: Timer,
      columns: ['Client', 'Contrat', 'Bouquet', 'Echeance', 'Etat'],
      rows: deadlineRows.map(({ contract, countdown }) => [
        contract.client_name,
        contract.contract_number,
        contract.plan_name,
        countdown.expiresAt.toLocaleDateString('fr-FR', { timeZone: 'Africa/Lubumbashi' }),
        countdown.isPaused ? `En pause a ${countdown.days} j ${countdown.hours} h` : countdown.remainingMs <= 0 ? `Expire depuis ${countdown.days} j` : `${countdown.days} j ${countdown.hours} h restantes`
      ])
    },
    {
      title: 'Clients en ordre avec le kit',
      icon: CheckCircle2,
      columns: ['Client', 'Contrat', 'Kit', 'Paye', 'Reste'],
      rows: equipmentPaid.map((item) => [item.client_name, item.contract_number, item.equipment_kit || '-', money(item.equipment_paid_usd), money(item.equipment_remaining_usd)])
    },
    {
      title: 'Clients avec reste kit',
      icon: Boxes,
      columns: ['Client', 'Contrat', 'Kit', 'Paye', 'Reste'],
      rows: equipmentPending.map((item) => [item.client_name, item.contract_number, item.equipment_kit || '-', money(item.equipment_paid_usd), money(item.equipment_remaining_usd)])
    },
    {
      title: 'Rapport budget',
      icon: Building2,
      columns: ['Type', 'Categorie', 'Total'],
      rows: [
        ['Resume', 'Recettes', money(budgetSummary.total_recettes_usd)],
        ['Resume', 'Depenses', money(budgetSummary.total_depenses_usd)],
        ['Resume', 'Solde', money(budgetSummary.solde_usd)],
        ...(data.budgetSummary?.byCategory || []).map((item) => [item.entry_type, item.category_name, money(item.total_usd)])
      ]
    },
    {
      title: 'Liste clients',
      icon: Users,
      columns: ['Code', 'Nom', 'Telephone', 'Type', 'Adresse'],
      rows: data.clients.map((item) => [item.client_code, item.full_name, item.phone, item.client_type, item.address])
    },
    {
      title: 'Factures et abonnements a regulariser',
      icon: Receipt,
      columns: ['Client', 'Telephone', 'Facture', 'Type', 'Reste', 'Date limite'],
      rows: unpaid.map((item) => [item.client_name, item.client_phone, item.invoice_number, invoiceTypeLabel(item.invoice_type), money(item.remaining_amount_usd), item.due_date])
    },
    {
      title: 'Historique general des paiements',
      icon: BadgeDollarSign,
      columns: ['Date', 'Client', 'Telephone', 'Reference', 'Contrat', 'Facture', 'Methode', 'Montant'],
      rows: data.payments.map((item) => [formatReportDate(item.paid_at, true), item.client_name, item.client_phone, item.payment_reference, item.contract_number, item.invoice_number || '-', item.method, money(item.amount_usd)])
    },
    {
      title: 'Contrats et abonnements',
      icon: FileText,
      columns: ['Contrat', 'Client', 'Bouquet', 'Mise en service', 'Echeance effective', 'Statut'],
      rows: data.contracts.map((item) => {
        const countdown = subscriptionCountdownForContract(item, data.invoices, now);
        return [
          item.contract_number,
          item.client_name,
          item.plan_name || '-',
          formatReportDate(item.activated_at),
          countdown ? formatReportDate(countdown.expiresAt) : '-',
          item.status
        ];
      })
    },
    {
      title: 'Factures entierement payees',
      icon: CheckCircle2,
      columns: ['Facture', 'Client', 'Type', 'Montant', 'Echeance', 'Statut'],
      rows: data.invoices.filter((item) => item.status === 'payee').map((item) => [item.invoice_number, item.client_name, invoiceTypeLabel(item.invoice_type), money(item.total_amount_usd), formatReportDate(item.due_date), item.status])
    },
    {
      title: 'Suivi des tickets support',
      icon: Ticket,
      columns: ['Client', 'Contrat', 'Titre', 'Priorite', 'Statut', 'Ouverture'],
      rows: data.tickets.map((item) => [item.client_name, item.contract_number || '-', item.title, item.priority, item.status, formatReportDate(item.created_at, true)])
    },
    {
      title: 'Demandes de devis',
      icon: ClipboardList,
      columns: ['Numero', 'Client', 'Telephone', 'Bouquet', 'Statut', 'Date'],
      rows: data.quotes.map((item) => [item.quote_number, item.full_name, item.phone, item.plan_name || '-', item.status, formatReportDate(item.created_at, true)])
    },
    {
      title: 'Mouvements detailles du budget',
      icon: Building2,
      columns: ['Date', 'Type', 'Categorie', 'Libelle', 'Reference', 'Methode', 'Montant'],
      rows: (data.budgetEntries || []).map((item) => [formatReportDate(item.entry_date), item.entry_type, item.category_name || '-', item.title, item.reference || '-', item.payment_method || '-', money(item.amount_usd)])
    }
  ];

  const reportDescriptions = {
    'Abonnements et matériel par client': 'Montants payés sur les factures d’abonnement, coût et paiements du matériel, et solde matériel restant. Le matériel est ventilé depuis les échéances matériel enregistrées.',
    'Rapport echeances abonnements': 'Anticiper les expirations et les renouvellements.',
    'Clients en ordre avec le kit': 'Identifier les kits totalement regles.',
    'Clients avec reste kit': 'Suivre les soldes materiel encore ouverts.',
    'Rapport budget': 'Lire les recettes, depenses et le solde global.',
    'Liste clients': 'Exporter le registre administratif des clients.',
    'Factures et abonnements a regulariser': 'Prioriser les factures avec un montant restant.',
    'Historique general des paiements': 'Consulter toutes les transactions enregistrees.',
    'Contrats et abonnements': 'Verifier les contrats, bouquets et statuts.',
    'Factures entierement payees': 'Retrouver les factures deja soldees.',
    'Suivi des tickets support': 'Analyser les demandes et leur niveau de priorite.',
    'Demandes de devis': 'Suivre les prospects et demandes commerciales.',
    'Mouvements detailles du budget': 'Auditer chaque mouvement financier.'
  };
  const reportCatalog = [
    {
      id: 'client-payments',
      title: 'Paiements par client',
      description: 'Releve individuel avec dates, references et total paye.',
      icon: BadgeDollarSign,
      rows: clientPaymentRows
    },
    ...reports.map((report, index) => ({
      ...report,
      id: `report-${index}`,
      description: reportDescriptions[report.title] || 'Rapport administratif imprimable.'
    }))
  ];
  const activeReport = reportCatalog.find((report) => report.id === activeReportId) || reportCatalog[0];

  return (
    <>
      {clientFinancialsError && <div className="panel" role="alert">Le rapport abonnement et matériel n’a pas pu être chargé : {clientFinancialsError}</div>}
      {canExportGlobal && <section className="panel global-report-panel"><PanelHeader icon={FileText} title="Rapport global de l’entreprise" /><p>Tous les mois depuis les premières opérations enregistrées : recettes, dépenses, solde de trésorerie, clients, contrats et annexes complètes de tous les modules.</p><p className="muted">Matériel soldé ou restant à payer par client, répartition des contrats et suivi des factures. Les paiements et le budget restent distincts pour éviter les doubles comptes. Export réservé à l’administrateur.</p><button className="primary-button" disabled={exporting} onClick={exportGlobal}><FileText size={18} />{exporting ? 'Génération du PDF…' : 'Télécharger le rapport global PDF'}</button>{exportError && <p role="alert">{exportError}</p>}</section>}
      <section className="reports-hero">
        <div>
          <span className="reports-eyebrow"><BarChart3 size={14} /> Centre d'analyse</span>
          <h2>Rapports administratifs</h2>
          <p>Analysez l'activite de LWASIVA_NET, selectionnez un rapport puis imprimez un document pret a signer.</p>
        </div>
        <div className="reports-hero-status">
          <span><i /> Donnees actualisees</span>
          <strong>{reportCatalog.length} rapports</strong>
          <small>{now.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}</small>
        </div>
      </section>

      <div className="metric-grid reports-metric-grid">
        {[
          [Users, 'Clients', data.clients.length],
          [Timer, 'Abonnements expires', deadlineRows.filter((item) => item.countdown.remainingMs <= 0).length],
          [CheckCircle2, 'Kits en ordre', equipmentPaid.length],
          [Boxes, 'Kits avec reste', equipmentPending.length],
          [Receipt, 'Factures a suivre', unpaid.length],
          [Building2, 'Solde budget', money(budgetSummary.solde_usd)]
        ].map(([Icon, label, value], index) => (
          <div className="metric reports-metric" style={{ '--report-index': index }} key={label}><Icon size={20} /><span>{label}</span><strong>{value}</strong></div>
        ))}
      </div>

      <section className="panel report-library">
        <div className="report-library-heading">
          <div><PanelHeader icon={BarChart3} title="Bibliotheque de rapports" /><p className="muted">Choisissez le document que vous souhaitez consulter ou imprimer.</p></div>
          <span>{activeReport.rows.length} ligne(s) dans la selection</span>
        </div>
        <div className="report-catalog-grid">
          {reportCatalog.map((report, index) => {
            const Icon = report.icon || BarChart3;
            return (
              <button
                type="button"
                className={`report-catalog-card ${activeReportId === report.id ? 'active' : ''}`}
                style={{ '--report-card-index': index }}
                onClick={() => setActiveReportId(report.id)}
                key={report.id}
              >
                <span className="report-catalog-icon"><Icon size={19} /></span>
                <span><strong>{report.title}</strong><small>{report.description}</small></span>
                <b>{report.rows.length}</b>
              </button>
            );
          })}
        </div>
      </section>

      {activeReportId === 'client-payments' && (
        <div className="panel report-client-filter">
          <div>
            <PanelHeader icon={BadgeDollarSign} title="Releve des paiements par client" />
            <p className="muted">Selectionnez un client pour obtenir son historique complet, les dates, factures, references et le total paye.</p>
          </div>
          <SelectInput
            label="Client"
            value={selectedPaymentClientId}
            onChange={setSelectedPaymentClientId}
            options={[{ value: 'all', label: 'Tous les clients' }, ...paymentClients.map((client) => ({ value: client.id, label: `${client.full_name} - ${client.phone || 'sans telephone'}` }))]}
          />
          <div className="report-client-summary"><span>Transactions<strong>{selectedClientPayments.length}</strong></span><span>Total paye<strong>{money(selectedClientPaymentTotal)}</strong></span></div>
        </div>
      )}

      <ReportPanel
        key={`${activeReportId}-${selectedPaymentClientId}`}
        title={activeReportId === 'client-payments' ? `Releve paiements - ${selectedPaymentClient?.full_name || 'Tous les clients'}` : activeReport.title}
        icon={activeReport.icon}
        columns={activeReportId === 'client-payments' ? ['Date', 'Reference', 'Contrat', 'Facture', 'Type', 'Methode', 'Transaction', 'Montant'] : activeReport.columns}
        rows={activeReport.rows}
      />
      {activeReport.title === 'Abonnements et matériel par client' && <p className="muted">* Estimation fondée sur les montants payés sur les factures d’abonnement, plafonnés au montant d’abonnement facturé et diminués des paiements matériel identifiés. Les paiements sur facture ne sont pas ventilés ligne par ligne dans les données ; si une facture inclut aussi l’installation ou d’autres frais, le montant abonnement peut donc être approximatif. Les paiements sans facture ne sont pas inclus.</p>}
    </>
  );
}

function escapeReportCell(value) {
  return String(value ?? '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function printReport(title, columns, rows) {
  const head = columns.map((column) => `<th>${escapeReportCell(column)}</th>`).join('');
  const body = rows.length === 0
    ? `<tr><td colspan="${columns.length}">Aucune donnee</td></tr>`
    : rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeReportCell(cell)}</td>`).join('')}</tr>`).join('');
  const html = `
    <html>
      <head><title>${escapeReportCell(title)}</title>${documentStyles()}</head>
      <body>
        <main class="doc">
          <header class="doc-header">
            <div>
              ${documentBrand()}
              <div class="brand-sub">Rapport administratif</div>
              <div class="brand-sub">Imprime le ${todayDisplayDate()}</div>
            </div>
            <div class="doc-title">
              <h1>${escapeReportCell(title)}</h1>
              <span class="badge">${rows.length} ligne(s)</span>
            </div>
          </header>
          <section class="report-meta">
            <div><span>Document</span><strong>Rapport administratif</strong></div>
            <div><span>Date d'edition</span><strong>${todayDisplayDate()}</strong></div>
            <div><span>Statut</span><strong>Donnees verifiees</strong></div>
          </section>
          <table>
            <thead><tr>${head}</tr></thead>
            <tbody>${body}</tbody>
          </table>
          <section class="report-signatures">
            <div><strong>Etabli par</strong>Nom, date et signature</div>
            <div><strong>Verifie et approuve par</strong>Nom, date et signature</div>
          </section>
          <footer class="footer">LWASIVA_NET - Rapport imprime par l'administration</footer>
        </main>
      </body>
    </html>`;
  printHtml(title, html);
}

function ReportPanel({ title, icon, columns, rows }) {
  const Icon = icon || BarChart3;

  return (
    <div className="panel table-panel report-panel">
      <div className="report-panel-header">
        <PanelHeader icon={Icon} title={title} />
        <button className="small-button" type="button" onClick={() => printReport(title, columns, rows)}>
          <Printer size={17} />
          Imprimer
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length} className="empty-cell">Aucune donnee</td></tr>
            ) : rows.map((row, index) => (
              <tr key={`${title}-${index}`}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell || '-'}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Support({ data, submit }) {
  const [form, setForm] = useState({ clientId: '', contractId: '', title: '', description: '', priority: 'normale' });
  return (
    <>
      <QuickForm title="Nouveau ticket" icon={Ticket} onSubmit={() => submit(() => api.openTicket(form), 'Ticket ouvert')}>
        <SelectInput label="Client" value={form.clientId} onChange={(clientId) => setForm({ ...form, clientId })} options={data.clients.map((client) => ({ value: client.id, label: client.full_name }))} />
        <SelectInput label="Contrat" value={form.contractId} onChange={(contractId) => setForm({ ...form, contractId })} options={data.contracts.map((contract) => ({ value: contract.contract_id, label: contract.contract_number }))} />
        <TextInput label="Titre" value={form.title} onChange={(title) => setForm({ ...form, title })} />
        <SelectInput label="Priorite" value={form.priority} onChange={(priority) => setForm({ ...form, priority })} options={['basse', 'normale', 'haute', 'urgente']} />
        <TextInput label="Description" value={form.description} onChange={(description) => setForm({ ...form, description })} />
      </QuickForm>
      <TablePanel title="Tickets support" icon={Ticket} columns={['Client', 'Titre', 'Priorite', 'Statut']} rows={data.tickets.map((item) => [item.client_name, item.title, item.priority, item.status])} />
    </>
  );
}

function PanelHeader({ icon: Icon, title }) {
  return (
    <div className="panel-header">
      <Icon size={19} />
      <h2>{title}</h2>
    </div>
  );
}

function QuickForm({ title, icon, children, onSubmit }) {
  return (
    <div className="panel">
      <PanelHeader icon={icon} title={title} />
      <form className="form-grid" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
        {children}
        <button className="primary-button"><Plus size={17} /> Enregistrer</button>
      </form>
    </div>
  );
}

function TextInput({ label, value, onChange, type = 'text', placeholder }) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  return <label className="field"><span>{label}</span><div className={isPassword ? 'password-input' : 'text-input-wrap'}>
    <input type={isPassword && visible ? 'text' : type} value={value ?? ''} placeholder={placeholder} onChange={event => onChange(event.target.value)} />
    {isPassword && <button type="button" className="password-toggle" aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={visible} onClick={() => setVisible(v => !v)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button>}
  </div></label>;
}

function TextAreaInput({ label, value, onChange }) {
  return (
    <label className="field field-wide">
      <span>{label}</span>
      <textarea value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function SelectInput({ label, value, onChange, options, emptyLabel = 'Selectionner' }) {
  const normalized = options.map((option) => (typeof option === 'string' ? { value: option, label: option } : option));
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
        <option value="">{emptyLabel}</option>
        {normalized.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

function TablePanel({ title, icon, columns, rows }) {
  const Icon = icon || FileText;
  return (
    <div className="panel table-panel">
      <PanelHeader icon={Icon} title={title} />
      <div className="table-wrap">
        <table>
          <thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length} className="empty-cell">Aucune donnee</td></tr>
            ) : rows.map((row, index) => (
              <tr key={`${title}-${index}`}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell || '-'}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;
