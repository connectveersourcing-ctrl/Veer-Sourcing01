import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Cloud,
  Copy,
  Download,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { APPS_SCRIPT_CODE } from '../data/appsScriptTemplate';
import { ProjectItem, SiteConfig, SOURCING_CATEGORIES } from '../data/sourcingData';
import {
  fetchEnquiriesFromBackend,
  fetchLiveSiteContent,
  saveProjects,
  saveSiteConfig,
  syncSiteContentToBackend,
} from '../utils/leadStore';
import { buildHostingerZip } from '../utils/staticTemplates';
import { triggerDownload } from '../utils/exporters';
import { BrandMark } from './BrandMark';

interface AdminViewProps {
  config: SiteConfig;
  projects: ProjectItem[];
  onConfigChange: (next: SiteConfig) => void;
  onProjectsChange: (next: ProjectItem[]) => void;
  onGoHome: () => void;
  onGoDashboard: () => void;
}

const inputCls =
  'w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:bg-white focus:outline-none';

const EMPTY_PROJECT: Omit<ProjectItem, 'id'> = {
  title: '',
  category: SOURCING_CATEGORIES[0].shortName,
  location: '',
  summary: '',
  imageUrl: '',
  videoUrl: '',
  date: new Date().toISOString().slice(0, 10),
};

export const AdminView: React.FC<AdminViewProps> = ({
  config,
  projects,
  onConfigChange,
  onProjectsChange,
  onGoHome,
  onGoDashboard,
}) => {
  const [authed, setAuthed] = useState(false);
  const [loginId, setLoginId] = useState('admin');
  const [loginPw, setLoginPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [loginShake, setLoginShake] = useState(false);

  const [tab, setTab] = useState<'projects' | 'text' | 'settings'>('projects');
  const [draftConfig, setDraftConfig] = useState<SiteConfig>(config);
  const [toast, setToast] = useState<string | null>(null);
  const [deletedUndo, setDeletedUndo] = useState<{ item: ProjectItem; index: number } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncNote, setSyncNote] = useState<string>('');

  // Keep draft inputs aligned if live content updates externally
  useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  // Add / Edit project form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formProj, setFormProj] = useState<Omit<ProjectItem, 'id'>>(EMPTY_PROJECT);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 3200);
  };

  const pushLive = async (nextConfig: SiteConfig, nextProjects: ProjectItem[], okMsg: string) => {
    // 1. Reflect immediately on website right now (no ZIP download needed)
    onConfigChange(nextConfig);
    onProjectsChange(nextProjects);
    saveSiteConfig(nextConfig);
    saveProjects(nextProjects);

    // 2. Sync live to Google Sheet so every visitor on every device sees updates
    if (!loginId.trim() || !loginPw.trim() || !nextConfig.sheetUrl.trim()) {
      setSyncNote('Live right now in this browser. Connect your Apps Script URL to sync across all devices.');
      showToast(okMsg);
      return;
    }

    setSyncBusy(true);
    const res = await syncSiteContentToBackend(loginId, loginPw, nextConfig, nextProjects);
    setSyncBusy(false);
    if (res.syncedToSheet) {
      setSyncNote('Live sync active — changes appear directly on the website for all visitors.');
      showToast(`${okMsg} (synced live)`);
    } else if (res.error) {
      setSyncNote(res.error);
      showToast(`${okMsg} (update Code.gs once for multi-device sync)`);
    } else {
      showToast(okMsg);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginBusy) return;
    setLoginBusy(true);
    setLoginErr('');
    const res = await fetchEnquiriesFromBackend(loginId, loginPw);
    setLoginBusy(false);
    if (!res.ok) {
      setLoginErr(res.error || 'Invalid credentials.');
      setLoginShake(true);
      setTimeout(() => setLoginShake(false), 380);
      return;
    }
    setAuthed(true);
    fetchLiveSiteContent().then((check) => {
      if (!check.ok && check.error) {
        setSyncNote(check.error);
      } else if (check.ok) {
        setSyncNote('Google Sheet live sync is connected and active.');
      }
    });
  };

  const handleLocalImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      showToast('Please choose an image under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormProj((p) => ({ ...p, imageUrl: reader.result as string }));
        showToast('Photo loaded. Click Save project.');
      }
    };
    reader.readAsDataURL(file);
  };

  const submitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formProj.title.trim()) {
      showToast('Enter a project title first.');
      return;
    }
    if (editingId) {
      const next = projects.map((p) => (p.id === editingId ? { ...formProj, id: editingId } : p));
      setEditingId(null);
      setFormProj(EMPTY_PROJECT);
      await pushLive(config, next, 'Project updated directly on website.');
      return;
    }
    const item: ProjectItem = { ...formProj, id: `p-${Date.now()}` };
    const next = [item, ...projects];
    setFormProj(EMPTY_PROJECT);
    await pushLive(config, next, 'Project published directly on website.');
  };

  const startEdit = (p: ProjectItem) => {
    setEditingId(p.id);
    setFormProj({
      title: p.title,
      category: p.category,
      location: p.location,
      summary: p.summary,
      imageUrl: p.imageUrl,
      videoUrl: p.videoUrl || '',
      date: p.date,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const moveProject = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    await pushLive(config, copy, 'Project order updated live.');
  };

  const removeProject = async (idx: number) => {
    const item = projects[idx];
    const next = projects.filter((_, i) => i !== idx);
    setDeletedUndo({ item, index: idx });
    await pushLive(config, next, 'Project removed from website.');
  };

  const undoDelete = async () => {
    if (!deletedUndo) return;
    const next = [...projects];
    next.splice(deletedUndo.index, 0, deletedUndo.item);
    setDeletedUndo(null);
    await pushLive(config, next, 'Project restored live.');
  };

  const handleSaveConfig = async () => {
    await pushLive(draftConfig, projects, 'Changes are live on your website.');
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      setCopiedCode(true);
      showToast('Apps Script copied.');
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      showToast('Could not copy automatically. Select code manually.');
    }
  };

  const handleDownloadZip = async () => {
    setZipBusy(true);
    try {
      const blob = await buildHostingerZip(draftConfig, projects);
      triggerDownload(blob, 'Website.zip');
      showToast('Website.zip downloaded.');
    } catch {
      showToast('Failed to build ZIP.');
    } finally {
      setZipBusy(false);
    }
  };

  if (!authed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--surface-alt)] px-4 py-10">
        <div className={`w-full max-w-md rounded-2xl border border-[var(--border)] bg-white p-7 shadow-[var(--shadow-soft)] ${loginShake ? 'animate-shake' : ''}`}>
          <div className="flex justify-center">
            <BrandMark />
          </div>
          <h1 className="font-display mt-4 text-center text-2xl font-bold text-[var(--brand-dark)]">
            Admin Panel
          </h1>
          <p className="mt-1 text-center text-xs text-[var(--muted)]">
            Update projects, website text, address, and contact details directly on your live website.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="adm-id" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Admin ID
              </label>
              <input
                id="adm-id"
                type="text"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                className={inputCls}
                autoComplete="username"
              />
            </div>
            <div>
              <label htmlFor="adm-pw" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Password
              </label>
              <div className="relative">
                <input
                  id="adm-pw"
                  type={showPw ? 'text' : 'password'}
                  value={loginPw}
                  onChange={(e) => setLoginPw(e.target.value)}
                  className={`${inputCls} pr-11`}
                  placeholder="Enter password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[var(--muted)] hover:text-[var(--brand-dark)]"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {loginErr && (
              <div className="rounded-xl border border-[var(--danger)]/30 bg-red-50 p-3 text-xs leading-relaxed text-[var(--danger)]">
                <p className="font-medium">{loginErr}</p>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="mt-2 inline-flex items-center gap-1.5 font-semibold text-[var(--brand-dark)] underline underline-offset-2"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCode ? 'Copied Code.gs' : 'Copy Veersourcing Code.gs'}
                </button>
              </div>
            )}
            <button
              type="submit"
              disabled={loginBusy}
              className="vs-btn-motion inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] disabled:opacity-60"
            >
              {loginBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Sign in to Admin
            </button>
          </form>

          <div className="mt-5 flex justify-center gap-5 border-t border-[var(--border)] pt-4 text-xs text-[var(--muted)]">
            <button type="button" onClick={onGoHome} className="hover:text-[var(--accent)]">
              Back to website
            </button>
            <button type="button" onClick={onGoDashboard} className="hover:text-[var(--accent)]">
              Open Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: 'projects' | 'text' | 'settings'; label: string }[] = [
    { id: 'projects', label: '1. Projects' },
    { id: 'text', label: '2. Website Text' },
    { id: 'settings', label: '3. Contact & Live Sync' },
  ];
  const activeIdx = tabs.findIndex((t) => t.id === tab);

  return (
    <div className="min-h-screen bg-[var(--surface-alt)] text-[var(--text)]">
      {/* Clean top bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 py-2 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={onGoHome} className="shrink-0">
              <BrandMark compact />
            </button>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="whitespace-nowrap rounded-full border border-[var(--border)] px-3.5 py-2 text-xs font-semibold text-[var(--brand-dark)] hover:border-[var(--accent)]"
            >
              View Site
            </button>
            <button
              type="button"
              onClick={onGoDashboard}
              className="whitespace-nowrap rounded-full bg-[var(--brand-dark)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent)]"
            >
              Leads
            </button>
            <button
              type="button"
              onClick={() => setAuthed(false)}
              aria-label="Log out"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] p-2 text-[var(--muted)] hover:text-[var(--brand-dark)]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-4 py-7 md:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)]/60 px-4 py-2.5 text-xs text-[var(--brand-dark)]">
          <div className="flex items-center gap-2">
            {syncBusy ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" aria-hidden="true" />
            ) : (
              <Cloud className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            )}
            <span>
              {syncNote ||
                'Direct Live Publishing enabled — saved edits reflect immediately on your website and sync via Google Sheet.'}
            </span>
          </div>
        </div>

        {/* Simple 3-step segmented tab bar */}
        <div className="relative grid grid-cols-3 rounded-full border border-[var(--border)] bg-white p-1 shadow-sm">
          <div
            aria-hidden="true"
            className="absolute bottom-1 top-1 w-[calc(33.333%-4px)] rounded-full bg-[var(--accent)] transition-transform duration-300 ease-out"
            style={{ transform: `translateX(calc(${activeIdx * 100}% + ${activeIdx * 2}px))` }}
          />
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative z-10 min-h-[42px] truncate rounded-full px-2 text-xs font-semibold transition-colors sm:text-sm ${
                tab === t.id ? 'text-white' : 'text-[var(--muted)] hover:text-[var(--brand-dark)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Easy Projects Add / Edit */}
        {tab === 'projects' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12 tab-fade">
            <form
              onSubmit={submitProject}
              className="space-y-4 rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[var(--brand-dark)]">
                  {editingId ? 'Edit project' : 'Add a new project'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setFormProj(EMPTY_PROJECT);
                    }}
                    className="text-xs font-medium text-[var(--muted)] underline"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
              <p className="text-xs text-[var(--muted)]">
                Projects stay hidden on the homepage until you publish at least one here.
              </p>

              <input
                type="text"
                placeholder="Project title *"
                value={formProj.title}
                onChange={(e) => setFormProj((p) => ({ ...p, title: e.target.value }))}
                className={inputCls}
              />

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={formProj.category}
                  onChange={(e) => setFormProj((p) => ({ ...p, category: e.target.value }))}
                  className={inputCls}
                >
                  {SOURCING_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.shortName}>
                      {c.shortName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="City / Country"
                  value={formProj.location}
                  onChange={(e) => setFormProj((p) => ({ ...p, location: e.target.value }))}
                  className={inputCls}
                />
              </div>

              <textarea
                rows={3}
                placeholder="Short summary of what was sourced"
                value={formProj.summary}
                onChange={(e) => setFormProj((p) => ({ ...p, summary: e.target.value }))}
                className={inputCls}
              />

              <div className="space-y-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-alt)]/60 p-3">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-3 py-2.5 text-xs font-semibold text-[var(--brand-dark)] shadow-sm hover:text-[var(--accent)]">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Upload photo from device (optional)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLocalImagePick}
                    className="hidden"
                  />
                </label>
                <input
                  type="url"
                  placeholder="Or paste photo URL (https://...)"
                  value={formProj.imageUrl.startsWith('data:') ? '' : formProj.imageUrl}
                  onChange={(e) => setFormProj((p) => ({ ...p, imageUrl: e.target.value }))}
                  className={inputCls}
                />
                {formProj.imageUrl && (
                  <img
                    src={formProj.imageUrl}
                    alt="Preview"
                    className="h-28 w-full rounded-lg object-cover border border-[var(--border)]"
                  />
                )}
              </div>

              <input
                type="url"
                placeholder="Video or YouTube link (optional)"
                value={formProj.videoUrl}
                onChange={(e) => setFormProj((p) => ({ ...p, videoUrl: e.target.value }))}
                className={inputCls}
              />

              <button
                type="submit"
                className="vs-btn-motion inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {editingId ? 'Save changes' : 'Publish project'}
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              <h2 className="font-display text-lg font-bold text-[var(--brand-dark)]">
                Published on website ({projects.length})
              </h2>
              {projects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-white p-10 text-center text-sm text-[var(--muted)]">
                  No projects published yet. The Projects area on your homepage stays cleanly hidden until you add one.
                </div>
              ) : (
                projects.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      {p.imageUrl && (
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="h-14 w-16 shrink-0 rounded-lg object-cover border border-[var(--border)]"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--accent)]">
                          {p.category} {p.location ? `· ${p.location}` : ''}
                        </p>
                        <h3 className="truncate font-semibold text-[var(--brand-dark)]">{p.title}</h3>
                        <p className="truncate text-xs text-[var(--muted)]">{p.summary}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        aria-label="Edit project"
                        className="rounded-lg border border-[var(--border)] p-2 text-[var(--brand-dark)] hover:border-[var(--accent)]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveProject(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move up"
                        className="rounded-lg border border-[var(--border)] p-2 disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveProject(idx, 1)}
                        disabled={idx === projects.length - 1}
                        aria-label="Move down"
                        className="rounded-lg border border-[var(--border)] p-2 disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeProject(idx)}
                        aria-label="Remove project"
                        className="rounded-lg border border-[var(--danger)]/35 p-2 text-[var(--danger)] hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Live website text editor */}
        {tab === 'text' && (
          <div className="mt-6 space-y-5 rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm tab-fade">
            <h2 className="font-display text-lg font-bold text-[var(--brand-dark)]">Website text editor</h2>
            <p className="text-xs text-[var(--muted)]">
              Changes reflect directly on your live website as soon as you click Save — no ZIP download required.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Hero headline</label>
                <input
                  type="text"
                  value={draftConfig.heroHeadline}
                  onChange={(e) => setDraftConfig((c) => ({ ...c, heroHeadline: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Response timeline text</label>
                <input
                  type="text"
                  value={draftConfig.responseTimeText}
                  onChange={(e) => setDraftConfig((c) => ({ ...c, responseTimeText: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Hero subheadline</label>
                <textarea
                  rows={2}
                  value={draftConfig.heroSubheadline}
                  onChange={(e) => setDraftConfig((c) => ({ ...c, heroSubheadline: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">About heading</label>
                <input
                  type="text"
                  value={draftConfig.aboutHeading}
                  onChange={(e) => setDraftConfig((c) => ({ ...c, aboutHeading: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">About body copy</label>
                <textarea
                  rows={4}
                  value={draftConfig.aboutBody}
                  onChange={(e) => setDraftConfig((c) => ({ ...c, aboutBody: e.target.value }))}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveConfig}
                className="vs-btn-motion min-h-[44px] rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-white"
              >
                Save text changes
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Contact details, Live Sync & Apps Script */}
        {tab === 'settings' && (
          <div className="mt-6 space-y-6 tab-fade">
            <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--brand-dark)]">
                  Business details &amp; live sync
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Every change you save here updates your website directly — no ZIP download required.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Address / Locations</label>
                  <input
                    type="text"
                    placeholder="Pune & Kolhapur, Maharashtra, India"
                    value={draftConfig.address}
                    onChange={(e) => setDraftConfig((c) => ({ ...c, address: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">WhatsApp number (with 91)</label>
                  <input
                    type="text"
                    placeholder="917676873015"
                    value={draftConfig.whatsappNumber}
                    onChange={(e) => setDraftConfig((c) => ({ ...c, whatsappNumber: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Phone(s)</label>
                  <input
                    type="text"
                    placeholder="+91 7676873015"
                    value={draftConfig.phones}
                    onChange={(e) => setDraftConfig((c) => ({ ...c, phones: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Email</label>
                  <input
                    type="email"
                    value={draftConfig.email}
                    onChange={(e) => setDraftConfig((c) => ({ ...c, email: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">GSTIN (optional)</label>
                  <input
                    type="text"
                    placeholder="Optional GSTIN"
                    value={draftConfig.gstin}
                    onChange={(e) => setDraftConfig((c) => ({ ...c, gstin: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Google Apps Script /exec URL</label>
                  <input
                    type="url"
                    placeholder="https://script.google.com/macros/s/.../exec"
                    value={draftConfig.sheetUrl}
                    onChange={(e) => setDraftConfig((c) => ({ ...c, sheetUrl: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Domain (https://...)</label>
                  <input
                    type="url"
                    value={draftConfig.domain}
                    onChange={(e) => setDraftConfig((c) => ({ ...c, domain: e.target.value }))}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={zipBusy}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-4 text-xs font-medium text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--brand-dark)] disabled:opacity-60"
                >
                  {zipBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  Optional: Export static backup ZIP
                </button>
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  disabled={syncBusy}
                  className="vs-btn-motion inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {syncBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save live to website
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--brand-dark)]">Google Apps Script backend</h2>
                  <p className="text-xs text-[var(--muted)]">
                    Copy into Extensions &gt; Apps Script, run <code>setupStatusColumn()</code> once, then deploy as Web app.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--border-strong)] px-4 text-xs font-semibold hover:border-[var(--accent)]"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCode ? 'Copied' : 'Copy Code.gs'}
                </button>
              </div>
              <pre className="font-mono-num mt-4 max-h-80 overflow-auto rounded-xl border border-[var(--border)] bg-[#072826] p-4 text-[11px] leading-relaxed text-[#dff3f0]">
                {APPS_SCRIPT_CODE}
              </pre>
            </div>
          </div>
        )}
      </main>

      {/* Toast + Undo */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-full border border-[var(--border-strong)] bg-white px-5 py-3 text-xs font-medium text-[var(--brand-dark)] shadow-xl">
          <span>{toast}</span>
          {deletedUndo && (
            <button
              type="button"
              onClick={undoDelete}
              className="inline-flex items-center gap-1 text-[var(--accent)] underline underline-offset-2"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
};
