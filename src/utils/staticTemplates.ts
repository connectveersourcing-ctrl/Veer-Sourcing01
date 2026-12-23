import { APPS_SCRIPT_CODE } from '../data/appsScriptTemplate';
import { COUNTRIES, ProjectItem, SiteConfig, SOURCING_CATEGORIES } from '../data/sourcingData';
import { createZipBlob, ZipFileEntry } from './exporters';

function esc(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugifyCity(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/\[to confirm\]/gi, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'city'
  );
}

function makeSeoHead(opts: {
  title: string;
  description: string;
  canonical: string;
  sheetUrl: string;
  robots?: string;
}): string {
  return `<meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${esc(opts.title.slice(0, 60))}</title>
  <meta name="description" content="${esc(opts.description.slice(0, 160))}" />
  <meta name="sheet-url" content="${esc(opts.sheetUrl)}" />
  <meta name="robots" content="${opts.robots || 'index, follow'}" />
  <meta name="geo.region" content="IN" />
  <link rel="canonical" href="${esc(opts.canonical)}" />
  <link rel="alternate" hreflang="en-IN" href="${esc(opts.canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(opts.title.slice(0, 60))}" />
  <meta property="og:description" content="${esc(opts.description.slice(0, 160))}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="theme-color" content="#ffffff" />
  <link rel="icon" type="image/jpeg" href="img/logo.jpeg" />
  <link rel="apple-touch-icon" href="img/logo.jpeg" />
  <link rel="stylesheet" href="style.css" />`;
}

export async function buildHostingerZip(config: SiteConfig, projects: ProjectItem[]): Promise<Blob> {
  const domain = config.domain.replace(/\/+$/, '') || 'https://veersourcing.com';
  const catSlugs = SOURCING_CATEGORIES.map((c) => `category-${c.slug}.html`);
  const cityFiles = config.cityPages.map((city, i) => ({
    city,
    file: `city-${slugifyCity(city) || i + 1}.html`,
  }));

  const styleCss = `:root{--bg:#ffffff;--surface:#f2f7f6;--text:#072826;--muted:#45625e;--accent:#0d7f76;--brand:#0a4b47;--success:#15803d;--warning:#b45309;--danger:#dc2626;--r:14px}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:Manrope,system-ui,sans-serif;line-height:1.6}
a{color:var(--accent);text-decoration:none}header{position:sticky;top:0;background:rgba(255,255,255,.92);backdrop-filter:blur(12px);border-bottom:1px solid rgba(10,75,71,.12);padding:14px 20px;display:flex;justify-content:space-between;align-items:center}
main{max-width:1120px;margin:0 auto;padding:48px 20px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
.card{background:#fff;border:1px solid rgba(10,75,71,.14);border-radius:var(--r);padding:20px}.btn{display:inline-block;background:var(--accent);color:#fff;font-weight:700;padding:12px 22px;border-radius:999px;border:0;cursor:pointer}
footer{border-top:1px solid rgba(10,75,71,.12);padding:32px 20px;color:var(--muted);font-size:14px}input,select,textarea{width:100%;padding:12px;border-radius:10px;border:1px solid rgba(10,75,71,.18);background:#f6faf9;color:var(--text);margin-bottom:12px}`;

  const dataJs = `window.VS_CONFIG = ${JSON.stringify(config, null, 2)};\nwindow.VS_COUNTRIES = ${JSON.stringify(COUNTRIES)};\nwindow.VS_CATEGORIES = ${JSON.stringify(SOURCING_CATEGORIES, null, 2)};\n`;
  const projectsJs = `window.VS_PROJECTS = ${JSON.stringify(projects, null, 2)};\n`;

  const scriptJs = `window.saveEnquiry = async function(payload){
  var meta = document.querySelector('meta[name="sheet-url"]');
  var url = meta ? meta.getAttribute('content') : '';
  if(!url) { console.warn('Set sheet-url meta tag'); return { ok:false }; }
  await fetch(url, { method:'POST', mode:'no-cors', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body: new URLSearchParams(payload) });
  return { ok:true };
};`;

  const finderJs = `document.addEventListener('DOMContentLoaded', function(){
  var form = document.getElementById('eform');
  if(!form) return;
  var busy = false;
  form.addEventListener('submit', async function(e){
    e.preventDefault();
    if(busy) return;
    var phone = form.phone.value.trim();
    if(!/^[6-9]\\d{9}$/.test(phone)){ alert('Enter a valid 10-digit Indian mobile number.'); return; }
    busy = true;
    await window.saveEnquiry({
      name: form.name.value.trim(),
      phone: phone,
      location: form.location.value.trim(),
      category: form.category.value,
      company: form.company.value.trim(),
      requirement: form.category.value + ' - ' + form.item.value.trim(),
      type: 'Buyer'
    });
    form.reset();
    document.getElementById('eform-msg').textContent = 'Enquiry submitted. Thank you.';
    busy = false;
  });
});`;

  const staticHeader = `<header><a href="index.html"><strong>${esc(config.companyName)}</strong></a><nav><a href="index.html#categories">Categories</a> &nbsp; <a href="about.html">About</a> &nbsp; <a href="index.html#contact" class="btn">Send requirement</a></nav></header>`;
  const staticFooter = `<footer><p>&copy; ${new Date().getFullYear()} ${esc(config.companyName)} — ${esc(config.tagline)}.${config.address ? ` ${esc(config.address)}.` : ''} Email: ${esc(config.email)}</p><p><a href="about.html">About</a> · <a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a> · ${catSlugs.map((f, i) => `<a href="${f}">${esc(SOURCING_CATEGORIES[i].shortName)}</a>`).join(' · ')} · ${cityFiles.map((c) => `<a href="${c.file}">${esc(c.city)}</a>`).join(' · ')}</p></footer>`;

  const staticIndex = `<!doctype html><html lang="en-IN"><head>${makeSeoHead({
    title: `${config.companyName} – B2B Industrial & Farm Produce Sourcing`,
    description:
      'Source farm produce, CNC/VMC machining, packaging, polymers, electronics, electrical components, and textiles with Veersourcing.',
    canonical: `${domain}/`,
    sheetUrl: config.sheetUrl,
  })}</head><body>${staticHeader}<main><h1>${esc(config.heroHeadline)}</h1><p>${esc(config.heroSubheadline)}</p><p><a class="btn" href="#contact">Send requirement</a></p><section id="categories"><h2>Sourcing Categories</h2><div class="grid">${SOURCING_CATEGORIES.map(
    (c, idx) =>
      `<article class="card"><h3>${esc(c.name)}</h3><p>${esc(c.summary)}</p><a href="${catSlugs[idx]}">Explore category →</a></article>`
  ).join('')}</div></section><section id="contact" style="margin-top:48px"><h2>Send Enquiry</h2><form id="eform" class="card"><input name="name" placeholder="Full Name" required/><input name="phone" placeholder="10-digit Indian mobile" required/><input name="location" placeholder="Area, City" required/><input name="company" placeholder="Company (optional)"/><select name="category">${SOURCING_CATEGORIES.map((c) => `<option>${esc(c.name)}</option>`).join('')}<option>Other</option></select><textarea name="item" placeholder="What do you need?" required></textarea><button class="btn" type="submit">Send requirement</button><p id="eform-msg"></p></form></section></main>${staticFooter}<script src="data.js"></script><script src="projects.js"></script><script src="script.js"></script><script src="finder.js"></script></body></html>`;

  const publicUrls = [
    `${domain}/`,
    `${domain}/about.html`,
    `${domain}/privacy.html`,
    `${domain}/terms.html`,
    ...catSlugs.map((f) => `${domain}/${f}`),
    ...cityFiles.map((c) => `${domain}/${c.file}`),
  ];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publicUrls
    .map((u) => `  <url><loc>${esc(u)}</loc></url>`)
    .join('\n')}\n</urlset>`;

  const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /dashboard.html\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nSitemap: ${domain}/sitemap.xml\n`;

  const htaccessTxt = `# Rename this file to .htaccess after uploading to Hostinger public_html.
# If a 500 Internal Server Error appears, delete this file immediately.
<IfModule mod_headers.c>
  Header add Link "<${domain}/llms.txt>; rel=\\"describedby\\""
  Header add Link "<${domain}/sitemap.xml>; rel=\\"sitemap\\""
</IfModule>
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{HTTP:Accept} text/markdown [NC]
  RewriteRule ^$ /index.md [L]
</IfModule>`;

  const indexMd = `# ${config.companyName}\n\n> ${config.tagline}\n\n${config.heroHeadline}\n\n${config.heroSubheadline}\n\n## Sourcing Categories\n${SOURCING_CATEGORIES.map((c) => `- **${c.name}**: ${c.summary}`).join('\n')}\n\n## Contact\n- Email: ${config.email}\n- Phone: ${config.phones || '+91 7676873015'}\n- WhatsApp: ${config.whatsappNumber || '917676873015'}\n${config.address ? `- Address: ${config.address}\n` : ''}${config.gstin ? `- GSTIN: ${config.gstin}\n` : ''}`;

  const entries: ZipFileEntry[] = [
    { name: 'img', content: '', isDir: true },
    { name: 'index.html', content: staticIndex },
    { name: 'style.css', content: styleCss },
    { name: 'script.js', content: scriptJs },
    { name: 'finder.js', content: finderJs },
    { name: 'data.js', content: dataJs },
    { name: 'projects.js', content: projectsJs },
    { name: 'apps-script-Code.gs', content: APPS_SCRIPT_CODE },
    { name: 'htaccess.txt', content: htaccessTxt },
    { name: 'robots.txt', content: robotsTxt },
    { name: 'sitemap.xml', content: sitemapXml },
    { name: 'llms.txt', content: indexMd },
    { name: 'index.md', content: indexMd },
    {
      name: 'manifest.json',
      content: JSON.stringify(
        {
          id: '/dashboard.html',
          name: `${config.companyName} Leads`,
          short_name: 'VeerLeads',
          start_url: '/dashboard.html',
          display: 'standalone',
          background_color: '#071010',
          theme_color: '#0A4B47',
        },
        null,
        2
      ),
    },
    {
      name: 'sw.js',
      content: `const C='vs-v1';self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['/dashboard.html','/style.css']))));self.addEventListener('fetch',e=>{e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));});`,
    },
    {
      name: 'about.html',
      content: `<!doctype html><html lang="en-IN"><head>${makeSeoHead({
        title: `About ${config.companyName}`,
        description: `Learn how ${config.companyName} coordinates B2B sourcing across seven industrial and farm produce categories.`,
        canonical: `${domain}/about.html`,
        sheetUrl: config.sheetUrl,
      })}</head><body>${staticHeader}<main><h1>${esc(config.aboutHeading)}</h1><p>${esc(config.aboutBody)}</p></main>${staticFooter}</body></html>`,
    },
    {
      name: 'privacy.html',
      content: `<!doctype html><html lang="en-IN"><head>${makeSeoHead({
        title: `Privacy Policy – ${config.companyName}`,
        description: `Privacy policy explaining how ${config.companyName} collects and handles buyer RFQs and supplier applications.`,
        canonical: `${domain}/privacy.html`,
        sheetUrl: config.sheetUrl,
      })}</head><body>${staticHeader}<main><h1>Privacy Policy</h1><p>Enquiry details submitted on this website are used solely to respond to your sourcing or supplier onboarding request.</p></main>${staticFooter}</body></html>`,
    },
    {
      name: 'terms.html',
      content: `<!doctype html><html lang="en-IN"><head>${makeSeoHead({
        title: `Terms of Use – ${config.companyName}`,
        description: `Terms governing the use of ${config.companyName} RFQ and supplier application services.`,
        canonical: `${domain}/terms.html`,
        sheetUrl: config.sheetUrl,
      })}</head><body>${staticHeader}<main><h1>Terms of Use</h1><p>This website does not publish prices or binding offers. All sourcing engagements are confirmed separately in writing.</p></main>${staticFooter}</body></html>`,
    },
    {
      name: 'admin.html',
      content: `<!doctype html><html lang="en-IN"><head>${makeSeoHead({
        title: `Admin – ${config.companyName}`,
        description: 'Private admin console',
        canonical: `${domain}/admin.html`,
        sheetUrl: config.sheetUrl,
        robots: 'noindex, nofollow',
      })}</head><body>${staticHeader}<main><h1>Website Admin Panel</h1><p>Upload projects.js and data.js updates exported from your Veersourcing workspace, and connect your Google Apps Script /exec URL in <code>&lt;meta name="sheet-url"&gt;</code> across your HTML files.</p></main>${staticFooter}</body></html>`,
    },
    {
      name: 'dashboard.html',
      content: `<!doctype html><html lang="en-IN"><head>${makeSeoHead({
        title: `Leads Dashboard – ${config.companyName}`,
        description: 'Private PWA leads dashboard',
        canonical: `${domain}/dashboard.html`,
        sheetUrl: config.sheetUrl,
        robots: 'noindex, nofollow',
      })}</head><body>${staticHeader}<main><h1>Leads Dashboard</h1><p>Connect your Google Apps Script /exec URL to view live buyer RFQs and supplier applications.</p></main>${staticFooter}</body></html>`,
    },
  ];

  // Add 7 unique category pages
  SOURCING_CATEGORIES.forEach((cat, idx) => {
    entries.push({
      name: catSlugs[idx],
      content: `<!doctype html><html lang="en-IN"><head>${makeSeoHead({
        title: `${cat.shortName} Sourcing – ${config.companyName}`,
        description: cat.summary,
        canonical: `${domain}/${catSlugs[idx]}`,
        sheetUrl: config.sheetUrl,
      })}</head><body>${staticHeader}<main><h1>${esc(cat.name)} Sourcing</h1><p>${esc(cat.summary)}</p><h2>Item scope</h2><ul>${cat.itemExamples.map((i) => `<li>${esc(i)}</li>`).join('')}</ul><h2>Details needed for a quote</h2><ul>${cat.quoteChecklist.map((q) => `<li>${esc(q)}</li>`).join('')}</ul><p><a class="btn" href="index.html#contact">Send ${esc(cat.shortName)} requirement</a></p></main>${staticFooter}</body></html>`,
    });
  });

  // Add 3 city landing pages
  cityFiles.forEach((c) => {
    entries.push({
      name: c.file,
      content: `<!doctype html><html lang="en-IN"><head>${makeSeoHead({
        title: `B2B Sourcing in ${c.city} – ${config.companyName}`,
        description: `Submit buyer RFQs or apply as a supplier in ${c.city} across seven industrial and agricultural categories.`,
        canonical: `${domain}/${c.file}`,
        sheetUrl: config.sheetUrl,
      })}</head><body>${staticHeader}<main><h1>B2B Sourcing in ${esc(c.city)}</h1><p>Veersourcing operates online to coordinate buyer enquiries and supplier onboarding across farm produce, CNC/VMC machining, packaging, polymers, electronics, electrical components, and textiles.</p><p><a class="btn" href="index.html#contact">Send requirement</a></p></main>${staticFooter}</body></html>`,
    });
  });

  // Try including the exact brand logo image bytes into /img/logo.jpeg
  try {
    const res = await fetch('/assets/aistudio/WhatsApp_Image_2026-12-23_at_7.09.49_PM_253d8f8b.jpeg');
    if (res.ok) {
      const buf = new Uint8Array(await res.arrayBuffer());
      entries.push({ name: 'img/logo.jpeg', content: buf });
    }
  } catch {
    // Non-blocking if unreachable
  }

  return createZipBlob(entries);
}
