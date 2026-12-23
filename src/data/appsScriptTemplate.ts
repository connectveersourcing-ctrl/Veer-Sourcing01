export const APPS_SCRIPT_CODE = `/**
 * Veersourcing Lead Capture, Live Website Sync & Dashboard API (Google Apps Script)
 *
 * SETUP STEPS (Beginner Friendly):
 * 1. Open your Google Sheet > Extensions > Apps Script.
 * 2. Delete ALL old code in Code.gs and paste this entire file.
 * 3. Change ADMIN_PASSWORD below to your own strong password.
 * 4. Run setupStatusColumn() ONCE from the toolbar and click "Review permissions" > Allow.
 * 5. Click Deploy > Manage deployments > Edit (pencil icon) > Version: "New version" > Deploy.
 *    (If deploying for the first time: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.)
 * 6. Keep the same /exec URL in Admin > 3. Contact & Live Sync.
 *
 * WHAT THIS ENABLES:
 * - Buyer RFQs, WhatsApp enquiries & supplier applications -> "Leads" tab
 * - Live Admin Panel updates (Projects, Text, Address, Contact) -> "SiteContent" tab
 *   (reflected directly on your website for all visitors without downloading any ZIP)
 */

const ADMIN_ID = 'admin';
const ADMIN_PASSWORD = 'CHANGE_THIS_STRONG_PASSWORD';
const STATUS_COL = 7; // Column G = Status
const SHEET_NAME = 'veersourcing_leads';
const ALT_SHEET_NAME = 'Leads';
const CONTENT_SHEET_NAME = 'SiteContent';
const CHUNK_SIZE = 40000; // Safe below Google Sheets 50,000-char cell limit
const LOCK_LIMIT = 5;
const LOCK_SECONDS = 600; // 10 minutes

const HEADERS = [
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

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME) || ss.getSheetByName(ALT_SHEET_NAME);
  if (!sh) {
    sh = ss.getSheets()[0];
    sh.setName(SHEET_NAME);
  }
  return sh;
}

function getContentSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONTENT_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(CONTENT_SHEET_NAME);
    sh.getRange(1, 1, 1, 3).setValues([['Key', 'ChunkIndex', 'Value']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function saveContentKey(sh, key, valueStr) {
  const lastRow = sh.getLastRow();
  if (lastRow >= 2) {
    const keys = sh.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = keys.length - 1; i >= 0; i--) {
      if (String(keys[i][0]) === key) {
        sh.deleteRow(i + 2);
      }
    }
  }
  const rows = [];
  const str = String(valueStr || '');
  if (!str.length) {
    rows.push([key, 0, '']);
  } else {
    for (let i = 0, idx = 0; i < str.length; i += CHUNK_SIZE, idx++) {
      rows.push([key, idx, str.slice(i, i + CHUNK_SIZE)]);
    }
  }
  const insertAt = sh.getLastRow() + 1;
  sh.getRange(insertAt, 1, rows.length, 3).setValues(rows);
}

function readAllContent() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(CONTENT_SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) {
    return { ok: true, config: null, projects: null, updatedAt: '' };
  }
  const data = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues();
  const buckets = {};
  data.forEach(function (r) {
    const key = String(r[0] || '');
    const idx = Number(r[1] || 0);
    const val = String(r[2] == null ? '' : r[2]);
    if (!key) return;
    if (!buckets[key]) buckets[key] = [];
    buckets[key].push({ idx: idx, val: val });
  });
  function joinKey(k) {
    if (!buckets[k]) return null;
    buckets[k].sort(function (a, b) { return a.idx - b.idx; });
    return buckets[k].map(function (c) { return c.val; }).join('');
  }
  let config = null;
  let projects = null;
  const rawConfig = joinKey('config');
  const rawProjects = joinKey('projects');
  const updatedAt = joinKey('updatedAt') || '';
  try { if (rawConfig) config = JSON.parse(rawConfig); } catch (e) {}
  try { if (rawProjects) projects = JSON.parse(rawProjects); } catch (e) {}
  return { ok: true, config: config, projects: projects, updatedAt: updatedAt };
}

// Prevents Google Sheets from interpreting user text as formulas
function safeText(val) {
  const s = String(val == null ? '' : val).trim();
  if (/^[=+\\-@]/.test(s)) return "'" + s;
  return s;
}

function nowIST() {
  return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm a');
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function appendLeadRow(p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = getSheet();
    if (sh.getLastRow() === 0) setupStatusColumn();
    const nextSr = Math.max(1, sh.getLastRow());
    sh.appendRow([
      nextSr,
      nowIST(),
      safeText(p.name),
      safeText(p.phone),
      safeText(p.location),
      safeText(p.requirement),
      'Not contacted',
      safeText(p.category || 'Other'),
      safeText(p.company || ''),
      safeText(p.type === 'Supplier' ? 'Supplier' : 'Buyer'),
    ]);
    return nextSr;
  } finally {
    lock.releaseLock();
  }
}

function parseFormBody(raw) {
  const out = {};
  if (!raw) return out;
  String(raw).split('&').forEach(function (pair) {
    if (!pair) return;
    const eq = pair.indexOf('=');
    const k = eq >= 0 ? pair.slice(0, eq) : pair;
    const v = eq >= 0 ? pair.slice(eq + 1) : '';
    try {
      out[decodeURIComponent(k.replace(/\\+/g, ' '))] = decodeURIComponent(v.replace(/\\+/g, ' '));
    } catch (e) {}
  });
  return out;
}

// Checks admin credentials with 10-minute lockout after 5 wrong attempts
function auth(id, password) {
  const cache = CacheService.getScriptCache();
  const lockKey = 'vs_auth_lock';
  const failsKey = 'vs_auth_fails';
  if (cache.get(lockKey)) {
    return { ok: false, error: 'Too many wrong attempts. Locked for 10 minutes.' };
  }
  if (String(id || '').trim() === ADMIN_ID && String(password || '').trim() === ADMIN_PASSWORD) {
    cache.remove(failsKey);
    return { ok: true };
  }
  const fails = Number(cache.get(failsKey) || 0) + 1;
  cache.put(failsKey, String(fails), LOCK_SECONDS);
  if (fails >= LOCK_LIMIT) {
    cache.put(lockKey, '1', LOCK_SECONDS);
    return { ok: false, error: 'Locked for 10 minutes after 5 failed attempts.' };
  }
  return { ok: false, error: 'Invalid ID or password.' };
}

// Public read-only endpoint for live website content (never exposes leads or passwords)
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || '';
    if (action === 'content') {
      return jsonOut(readAllContent());
    }
    return jsonOut({ ok: true, service: 'Veersourcing API' });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const contentType = (e && e.postData && e.postData.type) || '';
    const raw = (e && e.postData && e.postData.contents) || '';

    // 1. JSON API calls sent as text/plain (avoids CORS preflight)
    if (contentType.indexOf('text/plain') !== -1 || raw.trim().startsWith('{')) {
      const payload = JSON.parse(raw || '{}');

      // Public lead submission via JSON
      if (payload.action === 'submit') {
        const srno = appendLeadRow(payload);
        return jsonOut({ ok: true, srno: srno });
      }

      // Admin/Dashboard calls require authentication
      const check = auth(payload.id, payload.password);
      if (!check.ok) return jsonOut(check);

      if (payload.action === 'saveContent') {
        const csh = getContentSheet();
        if (payload.config && typeof payload.config === 'object') {
          saveContentKey(csh, 'config', JSON.stringify(payload.config));
        }
        if (Array.isArray(payload.projects)) {
          saveContentKey(csh, 'projects', JSON.stringify(payload.projects));
        }
        const updatedAt = new Date().toISOString();
        saveContentKey(csh, 'updatedAt', updatedAt);
        return jsonOut({ ok: true, updatedAt: updatedAt });
      }

      const sh = getSheet();

      if (payload.action === 'list') {
        const lastRow = sh.getLastRow();
        if (lastRow < 2) return jsonOut({ ok: true, rows: [] });
        const values = sh.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
        const rows = values.map(function (r, idx) {
          return [
            r[0],                  // srno
            String(r[1] || ''),    // date
            String(r[2] || ''),    // name
            String(r[3] || ''),    // phone
            String(r[4] || ''),    // location
            String(r[5] || ''),    // requirement
            String(r[6] || 'Not contacted'), // status
            idx + 2,               // sheetRow
            String(r[7] || 'Other'), // category
            String(r[8] || ''),    // company
            String(r[9] || 'Buyer'), // type
          ];
        });
        return jsonOut({ ok: true, rows: rows });
      }

      if (payload.action === 'status') {
        const row = Number(payload.row);
        const status = payload.status === 'Contacted' ? 'Contacted' : 'Not contacted';
        if (!row || row < 2 || row > sh.getLastRow()) {
          return jsonOut({ ok: false, error: 'Invalid row.' });
        }
        sh.getRange(row, STATUS_COL).setValue(status);
        return jsonOut({ ok: true, row: row, status: status });
      }

      if (payload.action === 'delete') {
        const lock = LockService.getScriptLock();
        lock.waitLock(10000);
        try {
          const row = Number(payload.row);
          if (!row || row < 2 || row > sh.getLastRow()) {
            return jsonOut({ ok: false, error: 'Invalid row.' });
          }
          sh.deleteRow(row);
          return jsonOut({ ok: true, deletedRow: row });
        } finally {
          lock.releaseLock();
        }
      }

      return jsonOut({ ok: false, error: 'Unknown action.' });
    }

    // 2. Public form submission (application/x-www-form-urlencoded)
    const params = (e && e.parameter && Object.keys(e.parameter).length > 0)
      ? e.parameter
      : parseFormBody(raw);
    const srno = appendLeadRow(params);
    return jsonOut({ ok: true, srno: srno });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

/**
 * Run this function ONCE in Apps Script Editor to set up headers,
 * Status dropdown validation, red/green conditional formatting, and SiteContent tab.
 */
function setupStatusColumn() {
  const sh = getSheet();
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sh.setFrozenRows(1);

  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Not contacted', 'Contacted'], true)
    .setAllowInvalid(false)
    .build();
  const statusRange = sh.getRange(2, STATUS_COL, 999, 1);
  statusRange.setDataValidation(rule);

  const rules = [
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Not contacted')
      .setBackground('#FEE2E2')
      .setFontColor('#991B1B')
      .setRanges([statusRange])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Contacted')
      .setBackground('#DCFCE7')
      .setFontColor('#166534')
      .setRanges([statusRange])
      .build(),
  ];
  sh.setConditionalFormatRules(rules);

  const lastRow = sh.getLastRow();
  if (lastRow >= 2) {
    const vals = sh.getRange(2, STATUS_COL, lastRow - 1, 1).getValues();
    for (let i = 0; i < vals.length; i++) {
      if (!vals[i][0]) sh.getRange(i + 2, STATUS_COL).setValue('Not contacted');
    }
  }

  getContentSheet();
}
`;
