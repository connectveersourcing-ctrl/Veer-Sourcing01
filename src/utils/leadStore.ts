import { DEFAULT_SITE_CONFIG, INITIAL_PROJECTS, ProjectItem, SiteConfig } from '../data/sourcingData';

export interface EnquiryRecord {
  srno: number;
  date: string;
  isoDate: string;
  name: string;
  phone: string;
  location: string;
  requirement: string;
  status: 'Not contacted' | 'Contacted';
  sheetRow: number;
  category: string;
  company: string;
  type: 'Buyer' | 'Supplier';
}

export interface SaveEnquiryInput {
  name: string;
  phone: string;
  location: string;
  requirement: string;
  category: string;
  company?: string;
  type: 'Buyer' | 'Supplier';
}

const KEYS = {
  enquiries: 'vs_enquiries_v1',
  projects: 'vs_projects_v1',
  config: 'vs_site_config_v1',
  dashAuth: 'vs_dash_auth_v1',
  dashTheme: 'sc-dash-theme',
};

export const SITE_CONTENT_EVENT = 'vs-site-content-updated';

export function sanitizeSheetFormula(val: string): string {
  const s = String(val ?? '').trim();
  return /^[=+\-@]/.test(s) ? `'${s}` : s;
}

export function formatISTNow(): { display: string; iso: string } {
  const now = new Date();
  const display = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(now);
  return { display, iso: now.toISOString() };
}

export function tidyReq(raw: string): string {
  const text = String(raw || '').replace(/^'/, '').trim();
  if (!text) return 'General enquiry';
  // Clean legacy WhatsApp dumps or repeated whitespace
  return text
    .replace(/https?:\/\/wa\.me\/\S+/gi, '')
    .replace(/\s*\n+\s*/g, ' · ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function validateIndianMobile(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(phone.trim());
}

export function validateGSTIN(gstin: string): boolean {
  if (!gstin.trim()) return true; // Optional field
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(gstin.trim());
}

export function composeLocation(city: string, otherCity: string, area: string): string {
  const resolvedCity = city === 'Other' ? otherCity.trim() : city.trim();
  const cleanArea = area.trim();
  if (cleanArea && resolvedCity) return `${cleanArea}, ${resolvedCity}`;
  return resolvedCity || cleanArea;
}

export function getSiteConfig(): SiteConfig {
  try {
    const raw = localStorage.getItem(KEYS.config);
    if (!raw) return DEFAULT_SITE_CONFIG;
    const parsed = JSON.parse(raw);
    const oldUrl = 'https://script.google.com/macros/s/AKfycbySAZbwzR69nqAIeqtXvtNHUD1YA_IYGqVgpUwBP8VbYjhqrjNzlz-1nRqDwpJ08fJL3g/exec';
    const resolvedUrl =
      typeof parsed.sheetUrl === 'string' &&
      parsed.sheetUrl.trim().startsWith('https://') &&
      parsed.sheetUrl.trim() !== oldUrl
        ? parsed.sheetUrl.trim()
        : DEFAULT_SITE_CONFIG.sheetUrl;
    return {
      ...DEFAULT_SITE_CONFIG,
      ...parsed,
      phones: parsed.phones || DEFAULT_SITE_CONFIG.phones,
      whatsappNumber: parsed.whatsappNumber || DEFAULT_SITE_CONFIG.whatsappNumber,
      address: parsed.address || DEFAULT_SITE_CONFIG.address,
      sheetUrl: resolvedUrl,
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export function saveSiteConfig(cfg: SiteConfig): void {
  localStorage.setItem(KEYS.config, JSON.stringify(cfg));
  const meta = document.querySelector('meta[name="sheet-url"]');
  if (meta) meta.setAttribute('content', cfg.sheetUrl || '');
  window.dispatchEvent(new CustomEvent(SITE_CONTENT_EVENT));
}

export function getProjects(): ProjectItem[] {
  try {
    const raw = localStorage.getItem(KEYS.projects);
    if (!raw) return INITIAL_PROJECTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_PROJECTS;
  } catch {
    return INITIAL_PROJECTS;
  }
}

export function saveProjects(projects: ProjectItem[]): void {
  localStorage.setItem(KEYS.projects, JSON.stringify(projects));
  window.dispatchEvent(new CustomEvent(SITE_CONTENT_EVENT));
}

export async function fetchLiveSiteContent(): Promise<{
  ok: boolean;
  config?: SiteConfig;
  projects?: ProjectItem[];
  updatedAt?: string;
  error?: string;
}> {
  const sheetUrl = getEffectiveSheetUrl();
  if (!sheetUrl) return { ok: false, error: 'No Google Apps Script URL configured.' };
  try {
    const sep = sheetUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${sheetUrl}${sep}action=content&t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const text = await res.text();
    let json: {
      ok?: boolean;
      config?: Partial<SiteConfig> | null;
      projects?: ProjectItem[] | null;
      updatedAt?: string;
      error?: string;
    };
    try {
      json = JSON.parse(text);
    } catch {
      const missingDoGet = text.includes('Script function not found: doGet');
      return {
        ok: false,
        error: missingDoGet
          ? 'Your Google Sheet script needs the updated Code.gs (missing doGet). Copy it from Tab 3, paste into Extensions > Apps Script, and click Deploy > Manage deployments > Edit > New version.'
          : 'Your /exec URL returned HTML instead of JSON. Check that "Who has access" is set to "Anyone".',
      };
    }
    if (json.ok !== true) return { ok: false, error: json.error || 'Could not read live sheet content.' };
    let nextConfig: SiteConfig | undefined;
    let nextProjects: ProjectItem[] | undefined;
    if (json.config && typeof json.config === 'object') {
      const current = getSiteConfig();
      nextConfig = {
        ...current,
        ...json.config,
        sheetUrl: json.config.sheetUrl || current.sheetUrl,
        phones: json.config.phones || current.phones,
        whatsappNumber: json.config.whatsappNumber || current.whatsappNumber,
        address: json.config.address || current.address,
      };
      saveSiteConfig(nextConfig);
    }
    if (Array.isArray(json.projects)) {
      nextProjects = json.projects;
      saveProjects(nextProjects);
    }
    return { ok: true, config: nextConfig, projects: nextProjects, updatedAt: json.updatedAt };
  } catch {
    return { ok: false, error: 'Could not reach the Google Apps Script URL.' };
  }
}

export async function syncSiteContentToBackend(
  id: string,
  password: string,
  config: SiteConfig,
  projects: ProjectItem[]
): Promise<{ ok: boolean; syncedToSheet: boolean; error?: string }> {
  const sheetUrl = config.sheetUrl?.startsWith('http') ? config.sheetUrl : getEffectiveSheetUrl();
  if (!sheetUrl || !id.trim() || !password.trim()) {
    return { ok: true, syncedToSheet: false };
  }
  try {
    const res = await fetch(sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'saveContent',
        id: id.trim(),
        password: password.trim(),
        config,
        projects,
      }),
    });
    const raw = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = JSON.parse(raw);
    } catch {
      return {
        ok: false,
        syncedToSheet: false,
        error: 'Update Apps Script Code.gs once and deploy a New version to sync live to all visitors.',
      };
    }
    if (json.ok !== true) {
      const msg = typeof json.error === 'string' ? json.error : 'Update Code.gs once for live cloud sync.';
      return { ok: false, syncedToSheet: false, error: msg };
    }
    return { ok: true, syncedToSheet: true };
  } catch {
    return {
      ok: false,
      syncedToSheet: false,
      error: 'Saved live in this browser; could not reach Apps Script to sync across devices.',
    };
  }
}

export function getLocalEnquiries(): EnquiryRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.enquiries);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalEnquiries(rows: EnquiryRecord[]): void {
  localStorage.setItem(KEYS.enquiries, JSON.stringify(rows));
}

function getEffectiveSheetUrl(): string {
  const cfg = getSiteConfig();
  if (cfg.sheetUrl && cfg.sheetUrl.startsWith('http')) return cfg.sheetUrl;
  const meta = document.querySelector('meta[name="sheet-url"]')?.getAttribute('content') || '';
  return meta.startsWith('http') ? meta : '';
}

let lastSubmissionFingerprint = '';
let lastSubmissionTime = 0;

/**
 * Shared lead-capture entry point for all four paths:
 * 1) Contact enquiry form (#eform)
 * 2) 5-step Requirement Builder
 * 3) Supplier application dialog
 * 4) WhatsApp gate dialog
 */
export async function saveEnquiry(
  input: SaveEnquiryInput
): Promise<{ ok: boolean; record: EnquiryRecord; sentToSheet: boolean; sheetError?: string }> {
  const fingerprint = `${input.type}|${input.phone}|${input.category}|${input.requirement}`;
  const now = Date.now();
  // Hard deduplication guard against accidental double submits
  if (fingerprint === lastSubmissionFingerprint && now - lastSubmissionTime < 2500) {
    throw new Error('Duplicate submission blocked.');
  }
  lastSubmissionFingerprint = fingerprint;
  lastSubmissionTime = now;

  const { display, iso } = formatISTNow();
  const existing = getLocalEnquiries();
  const srno = existing.length + 1;

  const record: EnquiryRecord = {
    srno,
    date: display,
    isoDate: iso,
    name: input.name.trim(),
    phone: input.phone.trim(),
    location: input.location.trim(),
    requirement: tidyReq(input.requirement),
    status: 'Not contacted',
    sheetRow: srno + 1,
    category: input.category.trim() || 'Other',
    company: (input.company || '').trim(),
    type: input.type,
  };

  saveLocalEnquiries([record, ...existing]);

  const sheetUrl = getEffectiveSheetUrl();
  let sentToSheet = false;
  let sheetError: string | undefined;
  if (sheetUrl) {
    try {
      const body = new URLSearchParams({
        name: sanitizeSheetFormula(record.name),
        phone: sanitizeSheetFormula(record.phone),
        location: sanitizeSheetFormula(record.location),
        requirement: sanitizeSheetFormula(record.requirement),
        category: sanitizeSheetFormula(record.category),
        company: sanitizeSheetFormula(record.company),
        type: record.type,
      });
      const res = await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: body.toString(),
      });
      const text = await res.text();
      try {
        const json = JSON.parse(text) as { ok?: boolean; error?: string };
        if (json.ok === true) {
          sentToSheet = true;
        } else {
          sheetError = json.error || 'Apps Script rejected the submission.';
        }
      } catch {
        sheetError = 'Apps Script returned HTML instead of JSON. Redeploy as "Anyone" with a New version.';
      }
    } catch {
      sheetError = 'Could not reach the Google Sheet URL.';
    }
  }

  return { ok: true, record, sentToSheet, sheetError };
}

export async function fetchEnquiriesFromBackend(
  id: string,
  password: string
): Promise<{ ok: boolean; rows: EnquiryRecord[]; source: 'sheet' | 'local'; error?: string }> {
  const cleanId = id.trim();
  const cleanPw = password.trim();
  const sheetUrl = getEffectiveSheetUrl();
  if (sheetUrl) {
    try {
      const res = await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'list', id: cleanId, password: cleanPw }),
      });
      const rawText = await res.text();
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(rawText);
      } catch {
        return {
          ok: false,
          rows: [],
          source: 'sheet',
          error:
            'Your /exec URL returned HTML instead of JSON. In Apps Script, ensure "Who has access" is set to "Anyone" and deploy a New version.',
        };
      }
      if (json.ok !== true) {
        if (typeof json.error === 'string' && json.error) {
          return { ok: false, rows: [], source: 'sheet', error: json.error };
        }
        return {
          ok: false,
          rows: [],
          source: 'sheet',
          error:
            'Your deployed /exec URL is running an older script format. Paste the Veersourcing Code.gs into Apps Script, then click Deploy > Manage deployments > Edit > Version: New version > Deploy.',
        };
      }
      const rows: EnquiryRecord[] = ((json.rows as unknown[][]) || []).map((r: unknown[]) => ({
        srno: Number(r[0] || 0),
        date: String(r[1] || ''),
        isoDate: parseDateFallback(String(r[1] || '')),
        name: String(r[2] || ''),
        phone: String(r[3] || ''),
        location: String(r[4] || ''),
        requirement: tidyReq(String(r[5] || '')),
        status: r[6] === 'Contacted' ? 'Contacted' : 'Not contacted',
        sheetRow: Number(r[7] || 0),
        category: String(r[8] || 'Other') || 'Other',
        company: String(r[9] || ''),
        type: r[10] === 'Supplier' ? 'Supplier' : 'Buyer',
      }));
      saveLocalEnquiries(rows);
      return { ok: true, rows: rows.reverse(), source: 'sheet' };
    } catch {
      return {
        ok: false,
        rows: [],
        source: 'sheet',
        error: 'Could not reach the Google Apps Script URL. Check that it is deployed with "Who has access: Anyone".',
      };
    }
  }

  // Local workspace preview mode when no Apps Script URL is connected yet
  if (id.trim() === 'admin' && password.length >= 4) {
    return { ok: true, rows: getLocalEnquiries(), source: 'local' };
  }
  return {
    ok: false,
    rows: [],
    source: 'local',
    error: 'Local preview credentials: ID "admin" and any password (4+ chars). Connect your Apps Script URL in Admin > Settings for live sheet login.',
  };
}

export async function updateEnquiryStatus(
  id: string,
  password: string,
  row: EnquiryRecord,
  nextStatus: 'Contacted' | 'Not contacted'
): Promise<{ ok: boolean; error?: string }> {
  const local = getLocalEnquiries().map((item) =>
    item.srno === row.srno && item.date === row.date
      ? { ...item, status: nextStatus }
      : item
  );
  saveLocalEnquiries(local);

  const sheetUrl = getEffectiveSheetUrl();
  if (sheetUrl && row.sheetRow >= 2) {
    try {
      const res = await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'status',
          id,
          password,
          row: row.sheetRow,
          status: nextStatus,
        }),
      });
      const json = await res.json();
      if (!json.ok) return { ok: false, error: json.error || 'Sheet update failed.' };
    } catch {
      return { ok: false, error: 'Saved locally; could not sync status to Google Sheet.' };
    }
  }
  return { ok: true };
}

export async function deleteEnquiry(
  id: string,
  password: string,
  row: EnquiryRecord
): Promise<{ ok: boolean; deletedFromSheet: boolean; error?: string }> {
  const remaining = getLocalEnquiries()
    .filter((item) => !(item.srno === row.srno && item.date === row.date && item.phone === row.phone))
    .map((item) =>
      row.sheetRow >= 2 && item.sheetRow > row.sheetRow
        ? { ...item, sheetRow: item.sheetRow - 1 }
        : item
    );
  saveLocalEnquiries(remaining);

  const sheetUrl = getEffectiveSheetUrl();
  if (!sheetUrl || row.sheetRow < 2) {
    return { ok: true, deletedFromSheet: false };
  }
  try {
    const res = await fetch(sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'delete',
        id: id.trim(),
        password: password.trim(),
        row: row.sheetRow,
      }),
    });
    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = JSON.parse(text);
    } catch {
      return {
        ok: false,
        deletedFromSheet: false,
        error: 'Deleted in dashboard; redeploy updated Code.gs to delete rows from Google Sheet.',
      };
    }
    if (json.ok !== true) {
      return {
        ok: false,
        deletedFromSheet: false,
        error: typeof json.error === 'string' ? json.error : 'Update Code.gs once to delete rows from Google Sheet.',
      };
    }
    return { ok: true, deletedFromSheet: true };
  } catch {
    return {
      ok: false,
      deletedFromSheet: false,
      error: 'Deleted locally; could not reach Google Sheet.',
    };
  }
}

function parseDateFallback(dateStr: string): string {
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

// Register WebMCP tool where supported by modern AI browsers
export function registerWebMCPTool(): void {
  try {
    const nav = navigator as unknown as {
      modelContext?: {
        registerTool?: (tool: {
          name: string;
          description: string;
          inputSchema: Record<string, unknown>;
          execute: (args: SaveEnquiryInput) => Promise<unknown>;
        }) => void;
      };
    };
    if (nav.modelContext && typeof nav.modelContext.registerTool === 'function') {
      nav.modelContext.registerTool({
        name: 'send_enquiry',
        description: 'Submit a B2B sourcing enquiry or supplier application to Veersourcing (no pricing fields).',
        inputSchema: {
          type: 'object',
          required: ['name', 'phone', 'location', 'requirement', 'category', 'type'],
          properties: {
            name: { type: 'string' },
            phone: { type: 'string', description: '10-digit Indian mobile number' },
            location: { type: 'string' },
            requirement: { type: 'string' },
            category: { type: 'string' },
            company: { type: 'string' },
            type: { type: 'string', enum: ['Buyer', 'Supplier'] },
          },
        },
        execute: async (args) => {
          if (!validateIndianMobile(args.phone)) {
            return { ok: false, error: 'Invalid 10-digit Indian mobile number.' };
          }
          return saveEnquiry(args);
        },
      });
    }
  } catch {
    // WebMCP is optional and progressive enhancement only
  }
}

export function getSavedDashAuth(): { id: string; password: string; keepSignedIn: boolean } | null {
  try {
    const raw = localStorage.getItem(KEYS.dashAuth);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveDashAuth(auth: { id: string; password: string; keepSignedIn: boolean } | null): void {
  if (!auth || !auth.keepSignedIn) {
    localStorage.removeItem(KEYS.dashAuth);
    return;
  }
  localStorage.setItem(KEYS.dashAuth, JSON.stringify(auth));
}
