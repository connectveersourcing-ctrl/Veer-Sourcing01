import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Eye,
  EyeOff,
  Home,
  Inbox,
  Loader2,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Phone,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  Undo2,
  WifiOff,
} from 'lucide-react';
import { SiteConfig, SOURCING_CATEGORIES } from '../data/sourcingData';
import {
  deleteEnquiry,
  EnquiryRecord,
  fetchEnquiriesFromBackend,
  getSavedDashAuth,
  saveDashAuth,
  updateEnquiryStatus,
} from '../utils/leadStore';
import { createCsvBlob, createXlsxBlob, triggerDownload } from '../utils/exporters';
import { BrandMark } from './BrandMark';

interface DashboardViewProps {
  config: SiteConfig;
  onGoHome: () => void;
  onGoAdmin: () => void;
}

type DashTab = 'home' | 'enquiries' | 'insights' | 'more';
type ThemePref = 'auto' | 'light' | 'dark';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const CHART_COLORS = ['#1CB3A4', '#0F766E', '#38BDF8', '#F59E0B', '#A78BFA', '#22C55E', '#FB7185', '#94A3B8'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  config,
  onGoHome,
  onGoAdmin,
}) => {
  const [themePref, setThemePref] = useState<ThemePref>(() => {
    try {
      const s = localStorage.getItem('sc-dash-theme');
      if (s === 'light' || s === 'dark' || s === 'auto') return s;
    } catch {
      // ignore
    }
    return 'auto';
  });

  const resolvedTheme = useMemo(() => {
    if (themePref === 'light' || themePref === 'dark') return themePref;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  }, [themePref]);

  useEffect(() => {
    try {
      localStorage.setItem('sc-dash-theme', themePref);
      document.documentElement.dataset.dashTheme = resolvedTheme;
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', resolvedTheme === 'light' ? '#f3f7f6' : '#071010');
    } catch {
      // ignore
    }
  }, [themePref, resolvedTheme]);

  // Auth state
  const [creds, setCreds] = useState<{ id: string; password: string } | null>(null);
  const [loginId, setLoginId] = useState('admin');
  const [loginPw, setLoginPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [loginShake, setLoginShake] = useState(false);

  // Data state
  const [rows, setRows] = useState<EnquiryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [tab, setTab] = useState<DashTab>('home');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Not contacted' | 'Contacted' | 'Today'>('all');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Buyer' | 'Supplier'>('All');
  const [catFilter, setCatFilter] = useState('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(20);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EnquiryRecord | null>(null);
  const [deleteInput, setDeleteInput] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  // PWA install prompt
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onOn = () => setOnline(true);
    const onOff = () => setOnline(false);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('online', onOn);
    window.addEventListener('offline', onOff);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('online', onOn);
      window.removeEventListener('offline', onOff);
    };
  }, []);

  const showToast = (msg: string, undo?: () => void) => {
    setToast({ msg, undo });
    setTimeout(() => setToast((t) => (t?.msg === msg ? null : t)), 3500);
  };

  const refreshRows = async (id: string, password: string) => {
    setLoading(true);
    const res = await fetchEnquiriesFromBackend(id, password);
    setLoading(false);
    if (res.ok) {
      setRows((prev) => {
        if (prev.length > 0 && res.rows.length > prev.length) {
          showToast('New enquiry received');
          try {
            navigator.vibrate?.(120);
          } catch {
            // ignore
          }
        }
        return res.rows;
      });
    }
    return res;
  };

  // Auto-restore saved sign-in session
  useEffect(() => {
    const saved = getSavedDashAuth();
    if (saved && saved.keepSignedIn) {
      setCreds({ id: saved.id, password: saved.password });
      refreshRows(saved.id, saved.password);
    }
  }, []);

  // 60s auto-refresh + refresh on visibility change
  useEffect(() => {
    if (!creds) return;
    const timer = window.setInterval(() => {
      refreshRows(creds.id, creds.password);
    }, 60000);
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        refreshRows(creds.id, creds.password);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [creds]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginBusy) return;
    setLoginBusy(true);
    setLoginErr('');
    const res = await refreshRows(loginId, loginPw);
    setLoginBusy(false);
    if (!res.ok) {
      setLoginErr(res.error || 'Sign-in failed.');
      setLoginShake(true);
      setTimeout(() => setLoginShake(false), 380);
      return;
    }
    setCreds({ id: loginId, password: loginPw });
    saveDashAuth({ id: loginId, password: loginPw, keepSignedIn });
  };

  const handleSignOut = () => {
    saveDashAuth(null);
    setCreds(null);
    setRows([]);
    setLoginPw('');
  };

  const toggleStatus = async (item: EnquiryRecord) => {
    if (!creds) return;
    const prev = item.status;
    const next: 'Contacted' | 'Not contacted' = prev === 'Contacted' ? 'Not contacted' : 'Contacted';
    setRows((list) =>
      list.map((r) => (r.srno === item.srno && r.date === item.date ? { ...r, status: next } : r))
    );
    await updateEnquiryStatus(creds.id, creds.password, item, next);
    showToast(`Marked as ${next}`, async () => {
      setRows((list) =>
        list.map((r) => (r.srno === item.srno && r.date === item.date ? { ...r, status: prev } : r))
      );
      await updateEnquiryStatus(creds.id, creds.password, item, prev);
    });
  };

  const openDeleteModal = (item: EnquiryRecord) => {
    setDeleteTarget(item);
    setDeleteInput('');
  };

  const closeDeleteModal = () => {
    if (deleteBusy) return;
    setDeleteTarget(null);
    setDeleteInput('');
  };

  const confirmDeleteLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creds || !deleteTarget || deleteInput.trim().toLowerCase() !== 'delete' || deleteBusy) return;
    const target = deleteTarget;
    setDeleteBusy(true);
    const res = await deleteEnquiry(creds.id, creds.password, target);
    setDeleteBusy(false);
    setRows((list) =>
      list
        .filter((r) => !(r.srno === target.srno && r.date === target.date && r.phone === target.phone))
        .map((r) => (target.sheetRow >= 2 && r.sheetRow > target.sheetRow ? { ...r, sheetRow: r.sheetRow - 1 } : r))
    );
    setDeleteTarget(null);
    setDeleteInput('');
    if (res.deletedFromSheet) {
      showToast('Lead permanently deleted.');
    } else if (res.error) {
      showToast(res.error);
    } else {
      showToast('Lead deleted.');
    }
  };

  const LEAD_EXPORT_HEADERS = [
    'Sr.no',
    'Date',
    'Name',
    'Phone no',
    'Location',
    'Requirement',
    'Status',
    'Category',
    'Company',
    'Type',
  ];

  const buildExportRows = () =>
    rows.map((r) => [
      r.srno,
      r.date,
      r.name,
      r.phone,
      r.location,
      r.requirement,
      r.status,
      r.category,
      r.company,
      r.type,
    ]);

  const exportCsv = () => {
    const blob = createCsvBlob(LEAD_EXPORT_HEADERS, buildExportRows());
    triggerDownload(blob, 'veersourcing_leads.csv');
    showToast('veersourcing_leads.csv downloaded.');
  };

  const exportExcel = () => {
    const blob = createXlsxBlob(LEAD_EXPORT_HEADERS, buildExportRows());
    triggerDownload(blob, 'veersourcing_leads.xlsx');
    showToast('veersourcing_leads.xlsx downloaded.');
  };

  const handleInstall = async () => {
    if (installEvent) {
      await installEvent.prompt();
      setInstallEvent(null);
    } else {
      setShowIosHint(true);
    }
  };

  // Derived metrics & filters
  const todayKey = new Date().toISOString().slice(0, 10);
  const weekAgo = Date.now() - 7 * 86400000;

  const stats = useMemo(() => {
    const total = rows.length;
    const notContacted = rows.filter((r) => r.status === 'Not contacted').length;
    const contacted = total - notContacted;
    const today = rows.filter((r) => r.isoDate.slice(0, 10) === todayKey).length;
    const last7 = rows.filter((r) => new Date(r.isoDate).getTime() >= weekAgo).length;
    const contactedPct = total ? Math.round((contacted / total) * 100) : 0;
    const nextLead = rows.find((r) => r.status === 'Not contacted') || null;
    return { total, notContacted, contacted, today, last7, contactedPct, nextLead };
  }, [rows, todayKey, weekAgo]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter === 'Not contacted' && r.status !== 'Not contacted') return false;
      if (statusFilter === 'Contacted' && r.status !== 'Contacted') return false;
      if (statusFilter === 'Today' && r.isoDate.slice(0, 10) !== todayKey) return false;
      if (typeFilter !== 'All' && r.type !== typeFilter) return false;
      if (catFilter !== 'All' && r.category !== catFilter) return false;
      if (q) {
        const hay = `${r.name} ${r.phone} ${r.location} ${r.requirement} ${r.company} ${r.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, search, statusFilter, typeFilter, catFilter, todayKey]);

  const buildCounts = (keyFn: (r: EnquiryRecord) => string) => {
    const map = new Map<string, number>();
    rows.forEach((r) => {
      const k = keyFn(r) || 'Other';
      map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  };

  const renderDonut = (title: string, items: [string, number][]) => {
    const total = items.reduce((s, [, c]) => s + c, 0);
    let offset = 0;
    return (
      <div className="rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-5">
        <h3 className="font-display text-sm font-semibold">{title}</h3>
        {total === 0 ? (
          <p className="mt-4 text-xs text-[var(--d-muted)]">No leads yet.</p>
        ) : (
          <div className="mt-4 flex items-center gap-5">
            <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0 -rotate-90" aria-label={title}>
              {items.slice(0, 6).map(([lbl, val], idx) => {
                const frac = val / total;
                const dash = frac * 251.2;
                const el = (
                  <circle
                    key={lbl}
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                    strokeWidth="16"
                    strokeDasharray={`${dash} 251.2`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += dash;
                return el;
              })}
            </svg>
            <ul className="min-w-0 flex-1 space-y-1.5 text-xs">
              {items.slice(0, 6).map(([lbl, val], idx) => (
                <li key={lbl} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="truncate">{lbl}</span>
                  </span>
                  <span className="tabular-nums font-semibold">{val}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  if (!creds) {
    return (
      <div
        data-theme={resolvedTheme}
        className="dash-root flex min-h-screen flex-col items-center justify-center bg-[var(--d-bg)] px-4 py-10 text-[var(--d-text)]"
      >
        <div className={`w-full max-w-sm rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-7 shadow-[var(--d-shadow)] ${loginShake ? 'animate-shake' : ''}`}>
          <div className="flex justify-center">
            <BrandMark />
          </div>
          <h1 className="font-display mt-5 text-center text-xl font-bold">
            Veersourcing Leads
          </h1>
          <p className="mt-1 text-center text-xs text-[var(--d-muted)]">
            {config.sheetUrl
              ? 'Sign in with your Apps Script credentials.'
              : 'Local preview: ID "admin" and any password (4+ chars).'}
          </p>
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <input
              type="text"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder="Admin ID"
              className="w-full min-h-[44px] rounded-xl border border-[var(--d-border)] bg-[var(--d-surface-2)] px-3.5 text-sm text-[var(--d-text)] focus:border-[var(--d-accent)] focus:outline-none"
            />
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={loginPw}
                onChange={(e) => setLoginPw(e.target.value)}
                placeholder="Password"
                className="w-full min-h-[44px] rounded-xl border border-[var(--d-border)] bg-[var(--d-surface-2)] px-3.5 pr-11 text-sm text-[var(--d-text)] focus:border-[var(--d-accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[var(--d-muted)]"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--d-muted)]">
              <input
                type="checkbox"
                checked={keepSignedIn}
                onChange={(e) => setKeepSignedIn(e.target.checked)}
                className="h-4 w-4 accent-[#0B6E66]"
              />
              Keep me signed in on this phone
            </label>
            {loginErr && <p className="text-xs font-medium text-red-500">{loginErr}</p>}
            <button
              type="submit"
              disabled={loginBusy}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--d-accent)] text-sm font-semibold text-[var(--d-accent-ink)] disabled:opacity-60"
            >
              {loginBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign in
            </button>
          </form>
          <div className="mt-5 flex justify-center gap-5 text-xs text-[var(--d-muted)]">
            <button type="button" onClick={onGoHome}>Website</button>
            <button type="button" onClick={onGoAdmin}>Admin</button>
          </div>
        </div>
      </div>
    );
  }

  const navButtons: { id: DashTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'enquiries', label: 'Enquiries', Icon: Inbox },
    { id: 'insights', label: 'Insights', Icon: BarChart3 },
    { id: 'more', label: 'More', Icon: MoreHorizontal },
  ];

  // 14-day bars
  const dayBars = Array.from({ length: 14 }).map((_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const count = rows.filter((r) => r.isoDate.slice(0, 10) === key).length;
    return { key, label, count };
  });
  const maxBar = Math.max(1, ...dayBars.map((b) => b.count));

  return (
    <div
      data-theme={resolvedTheme}
      className="dash-root min-h-screen bg-[var(--d-bg)] text-[var(--d-text)] lg:flex"
    >
      {/* Desktop Side Rail (>=900px) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[var(--d-border)] bg-[var(--d-surface)] p-4 lg:flex">
        <button type="button" onClick={onGoHome} className="mb-6 flex justify-start">
          <BrandMark compact />
        </button>
        <nav className="flex flex-1 flex-col gap-1">
          {navButtons.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                tab === id
                  ? 'bg-[var(--d-accent-soft)] text-[var(--d-accent)]'
                  : 'text-[var(--d-muted)] hover:bg-[var(--d-surface-2)] hover:text-[var(--d-text)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 text-xs font-medium text-[var(--d-muted)] hover:text-[var(--d-text)]"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 pb-24 lg:pb-8">
        {!online && (
          <div className="flex items-center justify-center gap-2 bg-amber-500/90 px-4 py-2 text-xs font-semibold text-black">
            <WifiOff className="h-3.5 w-3.5" />
            Offline — showing cached leads
          </div>
        )}

        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--d-border)] bg-[var(--d-surface)]/95 px-4 py-3 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold capitalize">{tab}</span>
            {loading && <Loader2 className="h-4 w-4 animate-spin text-[var(--d-accent)]" />}
          </div>
          <button
            type="button"
            onClick={() => refreshRows(creds.id, creds.password)}
            aria-label="Refresh leads"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--d-border)] px-3.5 text-xs font-semibold text-[var(--d-text)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </header>

        <main className="mx-auto max-w-4xl px-4 py-6 md:px-6">
          {/* Home Tab */}
          {tab === 'home' && (
            <div className="space-y-6 tab-fade">
              <div className="rounded-2xl bg-[var(--d-accent)] p-6 text-[var(--d-accent-ink)] shadow-[var(--d-shadow)]">
                <p className="text-xs font-semibold opacity-85">Not contacted</p>
                <p className="font-display tabular-nums mt-1 text-5xl font-bold">
                  {stats.notContacted}
                </p>
                <p className="mt-2 text-xs opacity-90">
                  {stats.total === 0
                    ? 'Submit a form or Builder RFQ on the website to see live leads here.'
                    : 'Leads awaiting first follow-up'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Today', val: stats.today },
                  { label: 'Last 7 days', val: stats.last7 },
                  { label: 'Total', val: stats.total },
                  { label: 'Contacted', val: `${stats.contactedPct}%` },
                ].map((tile) => (
                  <div
                    key={tile.label}
                    className="rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-4"
                  >
                    <p className="text-xs text-[var(--d-muted)]">{tile.label}</p>
                    <p className="font-display tabular-nums mt-1 text-2xl font-bold">{tile.val}</p>
                  </div>
                ))}
              </div>

              {stats.nextLead && (
                <div className="rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-5">
                  <p className="text-xs font-semibold text-[var(--d-accent)]">Next to contact</p>
                  <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold truncate">{stats.nextLead.name}</h2>
                      <p className="text-xs text-[var(--d-muted)]">
                        {stats.nextLead.category} · {stats.nextLead.location} · {stats.nextLead.type}
                      </p>
                      <p className="mt-1.5 text-sm">{stats.nextLead.requirement}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`tel:+91${stats.nextLead.phone}`}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--d-accent)] px-4 text-xs font-semibold text-[var(--d-accent-ink)]"
                      >
                        <Phone className="h-3.5 w-3.5" /> Call
                      </a>
                      <a
                        href={`https://wa.me/91${stats.nextLead.phone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--d-border)] px-4 text-xs font-semibold"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Enquiries Tab */}
          {tab === 'enquiries' && (
            <div className="space-y-4 tab-fade">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--d-muted)]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, mobile, city, company, or requirement"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--d-border)] bg-[var(--d-surface)] pl-10 pr-4 text-sm text-[var(--d-text)] focus:border-[var(--d-accent)] focus:outline-none"
                />
              </div>

              {/* Status chips */}
              <div className="flex flex-wrap gap-2">
                {(['all', 'Not contacted', 'Contacted', 'Today'] as const).map((st) => {
                  const count =
                    st === 'all'
                      ? rows.length
                      : st === 'Today'
                      ? stats.today
                      : rows.filter((r) => r.status === st).length;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        statusFilter === st
                          ? 'bg-[var(--d-accent)] text-[var(--d-accent-ink)]'
                          : 'border border-[var(--d-border)] bg-[var(--d-surface)] text-[var(--d-muted)]'
                      }`}
                    >
                      {st === 'all' ? 'All' : st} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Type + Category filters */}
              <div className="grid grid-cols-2 gap-3 sm:max-w-md">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as 'All' | 'Buyer' | 'Supplier')}
                  className="min-h-[40px] rounded-xl border border-[var(--d-border)] bg-[var(--d-surface)] px-3 text-xs text-[var(--d-text)]"
                >
                  <option value="All">All types</option>
                  <option value="Buyer">Buyer</option>
                  <option value="Supplier">Supplier</option>
                </select>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-[var(--d-border)] bg-[var(--d-surface)] px-3 text-xs text-[var(--d-text)]"
                >
                  <option value="All">All categories</option>
                  {SOURCING_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.shortName}
                    </option>
                  ))}
                  <option value="Other">Other</option>
                </select>
              </div>

              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--d-border)] bg-[var(--d-surface)] p-10 text-center text-sm text-[var(--d-muted)]">
                  No enquiries match your current filters.
                </div>
              ) : (
                <div className="space-y-3">
                  {filtered.slice(0, visibleCount).map((r) => {
                    const key = `${r.srno}-${r.date}`;
                    const open = expandedId === key;
                    return (
                      <article
                        key={key}
                        className="rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] text-[var(--d-muted)]">
                              {r.date} · {r.type} · {r.category}
                              {r.company ? ` · ${r.company}` : ''}
                            </p>
                            <h3 className="font-display mt-0.5 text-base font-bold truncate">
                              {r.name}
                            </h3>
                            <p className="text-xs text-[var(--d-muted)]">
                              {r.location} · <span className="tabular-nums">{r.phone}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleStatus(r)}
                            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                              r.status === 'Contacted'
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-red-500/15 text-red-500'
                            }`}
                          >
                            {r.status}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedId(open ? null : key)}
                          className={`mt-2.5 block w-full text-left text-sm ${open ? '' : 'line-clamp-2'}`}
                        >
                          {r.requirement}
                        </button>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--d-border)] pt-3">
                          <div className="flex items-center gap-2">
                            <a
                              href={`tel:+91${r.phone}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--d-border)] px-3.5 text-xs font-semibold"
                            >
                              <Phone className="h-3.5 w-3.5" /> Call
                            </a>
                            <a
                              href={`https://wa.me/91${r.phone}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--d-border)] px-3.5 text-xs font-semibold"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                            </a>
                          </div>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(r)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-red-500/35 px-3.5 text-xs font-semibold text-red-500 transition-colors hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </div>
                      </article>
                    );
                  })}

                  {filtered.length > visibleCount && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((n) => n + 20)}
                      className="w-full min-h-[44px] rounded-full border border-[var(--d-border)] text-xs font-semibold"
                    >
                      Show more ({filtered.length - visibleCount} remaining)
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Insights Tab */}
          {tab === 'insights' && (
            <div className="space-y-6 tab-fade">
              <div className="rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-5">
                <h2 className="font-display text-sm font-semibold">Last 14 days enquiries</h2>
                <div className="mt-5 grid h-36 grid-cols-14 items-end gap-1.5">
                  {dayBars.map((b) => (
                    <div key={b.key} className="flex h-full flex-col items-center justify-end gap-1">
                      <div
                        className="w-full rounded-t bg-[var(--d-accent)] transition-all duration-300"
                        style={{ height: `${Math.max(4, (b.count / maxBar) * 100)}%`, opacity: b.count ? 1 : 0.18 }}
                        title={`${b.label}: ${b.count}`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-5">
                <div className="flex justify-between text-sm font-semibold">
                  <span>Follow-up progress</span>
                  <span className="tabular-nums">{stats.contactedPct}%</span>
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--d-surface-2)]">
                  <div
                    className="h-full rounded-full bg-[var(--d-accent)] transition-all duration-500"
                    style={{ width: `${stats.contactedPct}%` }}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {renderDonut('By Category', buildCounts((r) => r.category))}
                {renderDonut('By City', buildCounts((r) => r.location.split(',').pop()?.trim() || 'Other'))}
                {renderDonut('Buyer vs Supplier', buildCounts((r) => r.type))}
              </div>
            </div>
          )}

          {/* More Tab */}
          {tab === 'more' && (
            <div className="space-y-4 tab-fade">
              <div className="rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-5">
                <h2 className="font-display text-sm font-semibold">Appearance</h2>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(['auto', 'light', 'dark'] as ThemePref[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setThemePref(opt)}
                      className={`min-h-[42px] rounded-xl text-xs font-semibold capitalize ${
                        themePref === opt
                          ? 'bg-[var(--d-accent)] text-[var(--d-accent-ink)]'
                          : 'border border-[var(--d-border)] bg-[var(--d-surface-2)]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[var(--d-border)] rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)]">
                <button
                  type="button"
                  onClick={exportCsv}
                  className="flex min-h-[54px] w-full items-center justify-between px-5 text-sm font-medium"
                >
                  <span className="flex items-center gap-3">
                    <Download className="h-4 w-4 text-[var(--d-accent)]" />
                    Download CSV (veersourcing_leads.csv)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={exportExcel}
                  className="flex min-h-[54px] w-full items-center justify-between px-5 text-sm font-medium"
                >
                  <span className="flex items-center gap-3">
                    <Download className="h-4 w-4 text-[var(--d-accent)]" />
                    Download Excel (veersourcing_leads.xlsx)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleInstall}
                  className="flex min-h-[54px] w-full items-center justify-between px-5 text-sm font-medium"
                >
                  <span className="flex items-center gap-3">
                    <Smartphone className="h-4 w-4 text-[var(--d-accent)]" />
                    Install app on phone
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onGoAdmin}
                  className="flex min-h-[54px] w-full items-center justify-between px-5 text-sm font-medium"
                >
                  <span>Website Admin Panel</span>
                </button>
                <button
                  type="button"
                  onClick={onGoHome}
                  className="flex min-h-[54px] w-full items-center justify-between px-5 text-sm font-medium"
                >
                  <span>Back to public website</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex min-h-[54px] w-full items-center justify-between px-5 text-sm font-semibold text-red-500"
                >
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (<900px) */}
      <nav
        aria-label="Dashboard tabs"
        className="fixed bottom-0 inset-x-0 z-30 grid grid-cols-4 border-t border-[var(--d-border)] bg-[var(--d-surface)]/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur-md lg:hidden"
      >
        {navButtons.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold ${
              tab === id ? 'text-[var(--d-accent)]' : 'text-[var(--d-muted)]'
            }`}
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* 2-Step Delete Lead Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-lead-title"
          onClick={closeDeleteModal}
        >
          <form
            onSubmit={confirmDeleteLead}
            onClick={(e) => e.stopPropagation()}
            className="modal-animate w-full max-w-md rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-center gap-3 text-red-500">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/15">
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 id="delete-lead-title" className="font-display text-base font-bold text-[var(--d-text)]">
                  Delete lead permanently?
                </h3>
                <p className="text-xs text-[var(--d-muted)]">2-step verification required</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[var(--d-border)] bg-[var(--d-surface-2)] p-3.5 text-xs">
              <p className="font-semibold text-[var(--d-text)]">
                {deleteTarget.name} <span className="font-normal text-[var(--d-muted)]">({deleteTarget.phone})</span>
              </p>
              <p className="mt-0.5 text-[var(--d-muted)]">
                {deleteTarget.category} · {deleteTarget.location}
              </p>
              <p className="mt-1.5 line-clamp-2 text-[var(--d-text)]/90">{deleteTarget.requirement}</p>
            </div>

            <div className="mt-4">
              <label htmlFor="confirm-delete-input" className="mb-1.5 block text-xs font-medium text-[var(--d-muted)]">
                Type <strong className="text-red-500">delete</strong> below to confirm permanent removal:
              </label>
              <input
                id="confirm-delete-input"
                type="text"
                autoFocus
                autoComplete="off"
                value={deleteInput}
                onChange={(e) => setDeleteInput(e.target.value)}
                placeholder="Type delete"
                className="w-full min-h-[44px] rounded-xl border border-[var(--d-border)] bg-[var(--d-surface-2)] px-3.5 text-sm text-[var(--d-text)] focus:border-red-500 focus:outline-none"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleteBusy}
                className="min-h-[42px] rounded-full border border-[var(--d-border)] px-5 text-xs font-semibold text-[var(--d-text)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleteInput.trim().toLowerCase() !== 'delete' || deleteBusy}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-red-600 px-5 text-xs font-semibold text-white transition-opacity hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {deleteBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                Confirm delete
              </button>
            </div>
          </form>
        </div>
      )}

      {/* iOS Install Hint Modal */}
      {showIosHint && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowIosHint(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-[var(--d-border)] bg-[var(--d-surface)] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-base font-bold">Install on iPhone / Desktop</h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--d-muted)]">
              On iPhone Safari, tap Share then &ldquo;Add to Home Screen&rdquo;. On Chrome/Android, use browser menu &gt; &ldquo;Install app&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setShowIosHint(false)}
              className="mt-4 min-h-[40px] w-full rounded-full bg-[var(--d-accent)] text-xs font-semibold text-[var(--d-accent-ink)]"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Undo Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-[var(--d-border)] bg-[var(--d-surface)] px-4 py-2.5 text-xs font-semibold shadow-xl lg:bottom-6">
          <span>{toast.msg}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="inline-flex items-center gap-1 text-[var(--d-accent)]"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
};
