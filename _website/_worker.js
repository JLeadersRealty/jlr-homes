// J. Leaders Realty site worker: old-URL forwards + scheduled blog posts (go live at midnight Central on their date)
const SCHED = {"/council-bluffs-or-omaha-which-side-of-the-river-should-you-buy-on/": "2026-12-02", "/should-you-sell-your-house-this-winter-in-council-bluffs-or-omaha/": "2026-11-30", "/iowa-vs-nebraska-closing-costs-whats-different-across-the-river/": "2026-11-27", "/sell-before-buying-in-the-council-bluffs-metro/": "2026-11-25", "/take-a-contingent-offer-in-the-omaha-council-bluffs-market/": "2026-11-23", "/council-bluffs-home-values-and-the-hollywood-casino-hotel/": "2026-11-20", "/data-centers-in-omaha-and-what-they-mean-for-investors/": "2026-11-20", "/selling-home-minden-iowa-price/": "2026-11-30", "/buying-home-sid-gretna-nebraska/": "2026-12-02", "/buying-land-build-house-treynor-iowa/": "2026-12-04", "/pricing-acreage-pottawattamie-county-few-comps/": "2026-12-07", "/interview-listing-agent-council-bluffs/": "2026-12-09", "/iowa-real-estate-license-council-bluffs/": "2026-12-11", "/pick-real-estate-agent-council-bluffs-omaha/": "2026-12-14", "/buying-home-minden-iowa/": "2026-12-16", "/selling-500k-home-pottawattamie-county/": "2026-12-18", "/acreage-farm-hunting-land-agent-council-bluffs/": "2026-12-21", "/small-brokerage-vs-big-name-council-bluffs/": "2026-12-23", "/selling-rural-land-acreage-shelby-iowa/": "2026-12-25", "/first-time-buyer-team-council-bluffs-omaha/": "2026-12-28", "/selling-hunting-ground-timber-council-bluffs/": "2026-12-30", "/selling-home-missouri-valley-iowa/": "2027-01-01", "/selling-acreage-shop-barn-council-bluffs/": "2027-01-04", "/days-on-market-sale-to-list-council-bluffs/": "2027-01-06", "/buying-rental-property-council-bluffs/": "2027-01-08"};
const REDIRECTS = [["/home-value", "/#value", 301], ["/home-value/", "/#value", 301], ["/ready-to-sell", "/#quiz", 301], ["/ready-to-sell/", "/#quiz", 301], ["/search", "https://jleadersrealty.idxbroker.com/idx/search/basic", 302], ["/search/", "https://jleadersrealty.idxbroker.com/idx/search/basic", 302], ["/about", "/#about", 301], ["/about/", "/#about", 301], ["/contact", "/#talk", 301], ["/contact/", "/#talk", 301], ["/harlan", "/communities/harlan/?utm_source=postcard&utm_medium=mail&utm_campaign=harlan-second-opinion#value", 302], ["/harlan/", "/communities/harlan/?utm_source=postcard&utm_medium=mail&utm_campaign=harlan-second-opinion#value", 302], ["/2026/12/02/council-bluffs-or-omaha-which-side-of-the-river-should-you-buy-on/", "/council-bluffs-or-omaha-which-side-of-the-river-should-you-buy-on/", 301], ["/2026/11/30/should-you-sell-your-house-this-winter-in-council-bluffs-or-omaha/", "/should-you-sell-your-house-this-winter-in-council-bluffs-or-omaha/", 301], ["/2026/11/27/iowa-vs-nebraska-closing-costs-whats-different-across-the-river/", "/iowa-vs-nebraska-closing-costs-whats-different-across-the-river/", 301], ["/2026/11/25/sell-before-buying-in-the-council-bluffs-metro/", "/sell-before-buying-in-the-council-bluffs-metro/", 301], ["/2026/11/23/take-a-contingent-offer-in-the-omaha-council-bluffs-market/", "/take-a-contingent-offer-in-the-omaha-council-bluffs-market/", 301], ["/2026/11/20/council-bluffs-home-values-and-the-hollywood-casino-hotel/", "/council-bluffs-home-values-and-the-hollywood-casino-hotel/", 301], ["/2026/11/20/data-centers-in-omaha-and-what-they-mean-for-investors/", "/data-centers-in-omaha-and-what-they-mean-for-investors/", 301], ["/2026/11/18/council-bluffs-home-underwater-can-you-still-sell-it/", "/council-bluffs-home-underwater-can-you-still-sell-it/", 301], ["/2026/11/16/what-iowa-sellers-must-disclose-about-a-home/", "/what-iowa-sellers-must-disclose-about-a-home/", 301], ["/2026/11/14/offer-on-an-iowa-home-accepted-what-happens-next/", "/offer-on-an-iowa-home-accepted-what-happens-next/", 301], ["/2026/11/14/acreage-around-council-bluffs-checklist-before-you-buy/", "/acreage-around-council-bluffs-checklist-before-you-buy/", 301], ["/2026/11/14/iowa-offer-falls-through-on-financing-seller-next-steps/", "/iowa-offer-falls-through-on-financing-seller-next-steps/", 301], ["/2026/11/06/selling-a-house-during-a-divorce-in-council-bluffs-or-omaha/", "/selling-a-house-during-a-divorce-in-council-bluffs-or-omaha/", 301], ["/2026/11/04/what-happens-if-your-home-appraisal-comes-in-low-in-council-bluffs/", "/what-happens-if-your-home-appraisal-comes-in-low-in-council-bluffs/", 301], ["/2026/10/13/sell-rental-tenants-council-bluffs/", "/sell-rental-tenants-council-bluffs/", 301], ["/2026/10/02/well-septic-inspections-for-iowa-nebraska-acreage-buyers-rural-acreage-buyers/", "/well-septic-inspections-for-iowa-nebraska-acreage-buyers-rural-acreage-buyers/", 301], ["/2026/10/02/1031-exchange-basics-for-iowa-and-nebraska-investors-investors/", "/1031-exchange-basics-for-iowa-and-nebraska-investors-investors/", 301], ["/2026/10/02/selling-an-inherited-house-in-iowa-or-nebraska-sellers-estate/", "/selling-an-inherited-house-in-iowa-or-nebraska-sellers-estate/", 301], ["/2026/09/25/why-carter-lake-iowa-nebraska-side-river/", "/why-carter-lake-iowa-nebraska-side-river/", 301], ["/iowa-2026-property-tax-reform-homeowners/", "/2026/09/23/iowa-2026-property-tax-reform-homeowners/", 301], ["/2026/09/23/repair-or-sell-as-is-council-bluffs/", "/repair-or-sell-as-is-council-bluffs/", 301], ["/2026/09/23/build-new-vs-buy-existing-council-bluffs/", "/build-new-vs-buy-existing-council-bluffs/", 301], ["/2026/09/18/sell-before-buy-council-bluffs/", "/sell-before-buy-council-bluffs/", 301], ["/2026/09/18/rental-property-investment-council-bluffs/", "/rental-property-investment-council-bluffs/", 301], ["/new-blog-post-mtuyv1zl/", "/why-mortgage-rates-just-jumped-omaha-council-bluffs/", 301], ["/2026/09/10/new-blog-post-mtuyv1zl/", "/why-mortgage-rates-just-jumped-omaha-council-bluffs/", 301], ["/2026/09/10/why-mortgage-rates-just-jumped-omaha-council-bluffs/", "/why-mortgage-rates-just-jumped-omaha-council-bluffs/", 301], ["/2026/09/10/down-payment-assistance-first-time-buyers/", "/down-payment-assistance-first-time-buyers/", 301], ["/hoo-doo-days-neola-iowa-2026/", "/2026/09/02/hoo-doo-days-neola-iowa-2026/", 301], ["/sell-home-days-market-council-bluffs/", "/2026/09/02/sell-home-days-market-council-bluffs/", 301], ["/wait-lower-mortgage-rates-buy-omaha/", "/2026/09/02/wait-lower-mortgage-rates-buy-omaha/", 301], ["/2026/08/29/buying-acreage-iowa-what-to-know/", "/buying-acreage-iowa-what-to-know/", 301], ["/2026/08/25/how-much-will-you-net-selling-your-home-in-iowa/", "/how-much-will-you-net-selling-your-home-in-iowa/", 301], ["/2026/08/19/could-you-take-your-mortgage-rate-with-you-what-the-new-portable-mortgage-bill-means-for-iowa-homeowners-2/", "/could-you-take-your-mortgage-rate-with-you-what-the-new-portable-mortgage-bill-means-for-iowa-homeowners-2/", 301], ["/homestead-tax-credit-exemption/", "/2024/06/25/homestead-tax-credit-exemption/", 301], ["/what-your-agent-should-do-for-you-2/", "/2024/06/20/what-your-agent-should-do-for-you-2/", 301], ["/5-common-mistakes-first-time-homebuyers-make-2/", "/2024/06/20/5-common-mistakes-first-time-homebuyers-make-2/", 301], ["/10-ways-to-make-your-home-energy-efficient-2/", "/2024/06/20/10-ways-to-make-your-home-energy-efficient-2/", 301], ["/no-title/", "/our-blog/", 301], ["/blog/", "/our-blog/", 301], ["/our-blog/page/*", "/our-blog/", 301], ["/category/*", "/our-blog/", 301], ["/author/*", "/our-blog/", 301], ["/home-valuation/", "/#value", 301], ["/area/home-valuation/", "/#value", 301], ["/privacy-policy/", "/privacy/", 301], ["/terms-and-conditions/", "/privacy/#sms", 301], ["/accessibility/", "/privacy/", 301], ["/dmca-compliance/", "/privacy/", 301], ["/responsible-business/", "/", 301], ["/about-us/", "/#about", 301], ["/sellers/", "/#sell", 301], ["/buyers/", "/#search", 301], ["/featured-listings/", "https://homes.jleadersrealty.org/", 301], ["/default/", "/", 301], ["/homepage-2/", "/", 301], ["/where-would-you-like-to-live/", "/#towns", 301], ["/recommended-lenders/", "/#faq", 301], ["/how-to-find-the-right-mortgage-lender/", "/#faq", 301], ["/testimonial/*", "/#about", 301], ["/feed/", "/our-blog/feed.xml", 301]];
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());
const MARK = /\s*<!--pub:(\d{4}-\d\d-\d\d)-->/;


// Agent pages: reviews, local picks and social links pulled live from the "JLR Agent Pages — Updates" sheet (published CSV)
const SHEET_CSV = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwpLyFx2e0y_A_ehhLxfEvdbhbRFoo699hb0VMVrr08b9eBf_eQgmtA5dsQMqHvMG-U8I_V4D9NB1u/pub?gid=0&single=true&output=csv";
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
async function liveRows() {
  if (!SHEET_CSV) return [];
  try {
    const r = await fetch(SHEET_CSV, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!r.ok) return [];
    return parseCSV(await r.text()).slice(1).filter(x => x.length >= 9 && x[1]);
  } catch (e) { return []; }
}
const HIDDEN = /needs jamie|skipped|declined/i;
const SOC = /^https:\/\/(www\.)?(instagram\.com|facebook\.com|tiktok\.com|youtube\.com|youtu\.be|linkedin\.com|zillow\.com|realtor\.com|share\.google|g\.page|x\.com|twitter\.com|pinterest\.com)\//i;
function agentLive(rows, name) {
  const all = rows.filter(x => x[1].trim().toLowerCase() === name.trim().toLowerCase() && !HIDDEN.test(x[8] || ''));
  const rem = all.filter(x => (x[2] || '').trim().toLowerCase() === 'remove' && (x[3] || '').trim().length >= 3);
  const removed = x => rem.some(r => { const kind = (r[4] || '').trim().toLowerCase(), q = r[3].trim().toLowerCase();
    return (!kind || kind === (x[2] || '').trim().toLowerCase()) && [x[3], x[4]].some(v => (v || '').toLowerCase().includes(q)); });
  const mine = all.filter(x => !removed(x));
  const of = t => mine.filter(x => (x[2] || '').trim().toLowerCase() === t);
  const reviews = of('review').filter(x => /^y/i.test((x[7] || '').trim()) && x[3]).slice(-3).reverse().map(x =>
    `<figure><div class="st" aria-label="5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div><blockquote>${esc(x[3])}</blockquote><figcaption>${esc(x[4])}${x[5] ? ' · ' + esc(x[5]) : ''}${x[6] ? ' · ' + esc(x[6]) : ''}</figcaption></figure>`).join('');
  const picks = of('local pick').filter(x => x[4]).slice(-6).map(x =>
    `<div><div class="k">${esc(x[6] || 'Local pick')}${x[5] ? ' · ' + esc(x[5]) : ''}</div><h3>${esc(x[4])}</h3><p>${esc(x[3])}</p></div>`).join('');
  const seen = {}; const socials = of('social link').filter(x => SOC.test((x[3] || '').trim())).reverse()
    .filter(x => { const k = (x[4] || x[3]).toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; }).reverse()
    .map(x => `<a href="${esc(x[3].trim())}" target="_blank" rel="noopener">${esc(x[4] || 'Social')}</a>`).join('');
  const vids = of('video').map(x => { const m = (x[3] || '').match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/); return m ? [m[1], x[4] || ''] : null; }).filter(Boolean).slice(-6).reverse();
  const videos = vids.map(([id, title]) => `<div><button type="button" class="yt" data-yt="${id}" aria-label="Play: ${esc(title || 'video')}" style="background-image:url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)"></button>${title ? `<h3>${esc(title)}</h3>` : ''}</div>`).join('');
  return { reviews, picks, socials, videos, vidIds: vids.map(v => v[0]) };
}

// Agent profile basics from the Updates sheet (bio, headshot, towns): newest row of each type wins.
const COMM = new Set("anita arnolds-park atlantic audubon avoca bellevue bennington blair boys-town brayton carson carter-lake council-bluffs crescent defiance dow-city dunlap earling elk-horn elkhorn elliott emerson exira fort-calhoun glenwood gretna griswold hancock harlan hastings henderson iowa-great-lakes irwin kimballton kirkman la-vista lewis little-sioux logan macedonia magnolia malvern manilla manning marne mcclelland milford minden mineola missouri-valley modale mondamin moorhead neola oakland okoboji omaha-metro pacific-junction panama papillion persia pisgah plattsmouth portsmouth ralston shelby silver-city spirit-lake springfield treynor underwood walnut west-okoboji westphalia wiota woodbine".split(' '));
const agentSlug = n => String(n || '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
function photoUrl(x) {
  const all = [x[3] || '', x[9] || ''].join(' ');
  const d = all.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
  if (d) return 'https://lh3.googleusercontent.com/d/' + d[1] + '=w900';
  const u = all.match(/https:\/\/[^\s"'<>]+\.(?:jpe?g|png|webp)(?:\?[^\s"'<>]*)?/i);
  return u ? u[0] : '';
}
// Agent fields: Bio / Headshot / Towns rows plus "Field" rows (column E = field key, column D = value).
// Newest row wins; a value of "clear" puts the page's original back. Stats are never taken from here:
// they come only from the Stats tab, which Claude fills from Jamie's Real Estate Transactions sheet.
const STAT_KEYS = new Set(['total_sales', 'closed_sales', 'sales', 'volume', 'sales_volume', 'recent_sale', 'sold_list', 'stats', 'ranking_stat']);
const fkey = k => String(k || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
function agentFields(rows, slug) {
  const out = {};
  for (const x of rows) {
    if (agentSlug(x[1]) !== slug || HIDDEN.test(x[8] || '')) continue;
    const t = (x[2] || '').trim().toLowerCase(); let k;
    if (t === 'field') k = fkey(x[4]); else if (t === 'bio' || t === 'headshot' || t === 'towns') k = t; else continue;
    if (!k || STAT_KEYS.has(k)) continue;
    const v = (x[3] || '').trim();
    if (/^clear$/i.test(v)) { delete out[k]; continue; }
    if (k === 'headshot') { const u = photoUrl(x); if (u) out.headshot = u; continue; }
    if (v) out[k] = v.slice(0, 1500);
  }
  return out;
}
const digits = v => String(v || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
const fmtPhone = d => d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6);
const list = v => String(v || '').split(/[,;\n]+/).map(t => t.trim()).filter(Boolean);
function townsHtml(v) {
  return list(v).slice(0, 14).map(t => { let s = agentSlug(t.replace(/(,\s*|\s+)(ia|iowa|ne|nebraska)$/i, '')); if (s === 'omaha') s = 'omaha-metro'; return /acreage/i.test(t) ? '<a href="/acreages/">Acreages</a>' : COMM.has(s) ? `<a href="/communities/${s}/">${esc(t)}</a>` : `<span>${esc(t)}</span>`; }).join('');
}
// What one field looks like in one spot on the page: returns {html} or {text}, plus href for links. null = leave the original.
function fieldOut(k, v, el) {
  const tpl = el.getAttribute('data-tpl') || '{}';
  if (k === 'phone') { const d = digits(v); if (d.length !== 10) return null; return { text: tpl.replace('{}', fmtPhone(d)), href: 'tel:+1' + d }; }
  if (k === 'email') { const e = v.trim().toLowerCase(); if (!/^[a-z0-9._+-]+@jleadersrealty\.org$/.test(e)) return null; return { text: e, href: 'mailto:' + e }; }
  if (k === 'since_year') { if (!/^([A-Z][a-z]{2} )?(19|20)\d\d$/.test(v.trim())) return null; return { text: tpl.replace('{}', v.trim()) }; }
  if (k === 'specialties' || k === 'languages') return { text: list(v).slice(0, 12).join(' · ') };
  if (el.getAttribute('data-f-html') === 'promise') { const [a, ...b] = v.split('|'); if (!b.length) return null; return { html: `<h3>${esc(a.trim())}</h3><p>${esc(b.join('|').trim())}</p>` }; }
  return { text: tpl.replace('{}', v) };
}
function licenseLine(text, f) {
  let t = text;
  if (f.license_ia) t = /IA\s+[A-Z0-9]+/.test(t) ? t.replace(/IA\s+[A-Z0-9]+/, 'IA ' + f.license_ia) : 'IA ' + f.license_ia + (t.trim() ? ' · ' + t.trim() : '');
  if (f.license_ne) t = /NE\s+[A-Z0-9]+/.test(t) ? t.replace(/NE\s+[A-Z0-9]+/, 'NE ' + f.license_ne) : (t.trim() ? t.trim() + ' · ' : '') + 'NE ' + f.license_ne;
  return t;
}
// Google's hidden profile info (schema): keep it matching what the page shows.
function fixSchema(json, fieldsFor) {
  try {
    const data = JSON.parse(json);
    const walk = o => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== 'object') return;
      const types = [].concat(o['@type'] || []);
      if (types.includes('Person') && o.name) {
        const f = fieldsFor(agentSlug(o.name));
        if (f) {
          const d = digits(f.phone); if (d.length === 10) o.telephone = '+1-' + d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
          if (/^[a-z0-9._+-]+@jleadersrealty\.org$/i.test(f.email || '')) o.email = f.email.toLowerCase();
          if (f.title) o.jobTitle = f.title.split('·')[0].trim();
          if (f.name) o.name = f.name;
          if (f.headshot) o.image = f.headshot;
          if (f.bio) o.description = f.bio;
          if (f.towns) o.areaServed = list(f.towns).filter(t => !/acreage/i.test(t)).map(t => ({ '@type': 'City', name: t }));
          if (f.specialties) o.knowsAbout = list(f.specialties);
          if (f.languages) o.knowsLanguage = list(f.languages);
        }
      }
      Object.values(o).forEach(walk);
    };
    walk(data); return JSON.stringify(data);
  } catch (e) { return null; }
}
// Stats tab (published CSV of the same sheet). Agent | Closed sides | Volume | Period | Updated | Notes
const STATS_CSV = SHEET_CSV.replace(/gid=\d+/, 'gid=2');
async function statRows() {
  try {
    const r = await fetch(STATS_CSV, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!r.ok) return {};
    const t = await r.text(); if (/<html/i.test(t.slice(0, 200))) return {};
    const out = {};
    for (const x of parseCSV(t).slice(1)) {
      const n = parseInt(String(x[1] || '').replace(/[^\d]/g, ''), 10), v = parseFloat(String(x[2] || '').replace(/[^\d.]/g, ''));
      if (x[0] && n > 0) out[agentSlug(x[0])] = { sales: n, volume: v > 0 ? v : 0, period: (x[3] || '').trim() };
    }
    return out;
  } catch (e) { return {}; }
}
function volumeHtml(v) {
  const m = v >= 1e6, n = m ? (v / 1e6).toFixed(1) : Math.round(v / 1e3), dec = m ? 1 : 0;
  return `<span class="u" style="margin:0 2px 0 0">$</span><span class="count" data-to="${n}" data-dec="${dec}">${n}</span><span class="u">${m ? 'M' : 'K'}</span>`;
}
// Swap every marked spot (data-f) on a page. pageSlug = the agent whose page this is ('' on other pages).
function applyFields(rw, fieldsFor, pageSlug, stats) {
  const who = el => { const a = el.getAttribute('data-agent'); return a ? agentSlug(a) : pageSlug; };
  rw = rw.on('[data-f]', {
    element(el) {
      const slug = who(el); if (!slug) return;
      const f = fieldsFor(slug); if (!f) return;
      const k = el.getAttribute('data-f');
      if (k === 'license_line') return;
      if (k === 'headshot') { if (f.headshot) { const o = el.getAttribute('src') || ''; el.setAttribute('src', f.headshot); el.setAttribute('referrerpolicy', 'no-referrer'); if (o) el.setAttribute('onerror', "this.onerror=null;this.src='" + o.replace(/'/g, '') + "'"); } return; }
      const v = f[k]; if (!v) return;
      const out = fieldOut(k, v, el); if (!out) return;
      if (out.href && el.tagName === 'a') el.setAttribute('href', out.href);
      if (out.html) el.setInnerContent(out.html, { html: true });
      else if (out.href && el.tagName !== 'a') el.setInnerContent(`<a href="${esc(out.href)}">${esc(out.text)}</a>`, { html: true });
      else el.setInnerContent(out.text);
      el.removeAttribute('hidden');
    }
  }).on('[data-f-row]', { element(el) { const f = fieldsFor(who(el)); if (f && f[el.getAttribute('data-f-row')]) el.removeAttribute('hidden'); } });
  let lic = '';
  rw = rw.on('[data-f="license_line"]', {
    text(t) { lic += t.text; if (t.lastInTextNode) { const el_f = fieldsFor(curLic); t.replace(el_f && (el_f.license_ia || el_f.license_ne) ? esc(licenseLine(lic, el_f)) : lic, { html: true }); lic = ''; } else t.remove(); },
    element(el) { curLic = who(el); }
  });
  let curLic = '', ld = '';
  rw = rw.on('script[type="application/ld+json"]', {
    text(t) { ld += t.text; if (t.lastInTextNode) { t.replace(fixSchema(ld, fieldsFor) || ld, { html: true }); ld = ''; } else t.remove(); }
  });
  if (pageSlug) {
    const f = fieldsFor(pageSlug) || {}, st = stats[pageSlug];
    if (f.page_title) rw = rw.on('title', { element(el) { el.setInnerContent(f.page_title.slice(0, 120)); } });
    if (f.page_description) rw = rw.on('meta[name="description"]', { element(el) { el.setAttribute('content', f.page_description.slice(0, 300)); } });
    if (f.bio) rw = rw.on('meta[property="og:description"]', { element(el) { el.setAttribute('content', f.bio.slice(0, 300)); } });
    if (f.towns) rw = rw.on('#towns .towns2', { element(el) { el.setInnerContent(townsHtml(f.towns), { html: true }); } });
    if (f.headshot) rw = rw.on('.aport img', { element(el) { const o = el.getAttribute('src') || ''; el.setAttribute('src', f.headshot); el.setAttribute('referrerpolicy', 'no-referrer'); if (o) el.setAttribute('onerror', "this.onerror=null;this.src='" + o.replace(/'/g, '') + "'"); } });
    if (st) {
      rw = rw.on('[data-stat="sales"] .count', { element(el) { el.setAttribute('data-to', String(st.sales)); el.setInnerContent(String(st.sales)); } });
      if (st.volume) rw = rw.on('[data-stat="volume"] .num', { element(el) { el.setInnerContent(volumeHtml(st.volume), { html: true }); } });
      if (st.period) rw = rw.on('[data-stat="sales"] .note', { element(el) { el.setInnerContent(st.period); } });
    }
  }
  return rw;
}
// YouTube channel feeds (public RSS, no key): agents' newest uploads + town guides
const CHANNELS = {"Jamie Leaders": "UCU0lVY1ylYaoj6XO1aNbakQ"};
const decode = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const cleanTitle = s => decode(s).replace(/(^|\s)#[\w-]+/g, '').replace(/\s{2,}/g, ' ').trim();
async function channelVideos(id) {
  if (!/^UC[\w-]{22}$/.test(id || '')) return [];
  try {
    const r = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + id, { cf: { cacheTtl: 3600, cacheEverything: true } });
    if (!r.ok) return [];
    const x = await r.text();
    return (x.match(/<entry>[\s\S]*?<\/entry>/g) || []).map(e => [(e.match(/<yt:videoId>([\w-]{11})</) || [])[1], cleanTitle((e.match(/<media:title>([\s\S]*?)<\/media:title>/) || [])[1])]).filter(v => v[0]);
  } catch (e) { return []; }
}
const vidCard = ([id, title]) => `<div><button type="button" class="yt" data-yt="${id}" aria-label="Play: ${esc(title || 'video')}" style="background-image:url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)"></button>${title ? `<h3>${esc(title)}</h3>` : ''}</div>`;
const TOWN_VIDS = {
  '/communities/council-bluffs/': ['Council Bluffs'], '/communities/minden/': ['Minden'], '/communities/neola/': ['Neola'],
  '/communities/avoca/': ['Avoca'], '/communities/underwood/': ['Underwood'], '/communities/shelby/': ['Shelby'], '/communities/persia/': ['Persia'], '/communities/harlan/': ['Harlan'], '/communities/walnut/': ['Walnut'], '/communities/treynor/': ['Treynor'], '/communities/missouri-valley/': ['Missouri Valley'], '/communities/glenwood/': ['Glenwood'], '/communities/carter-lake/': ['Carter Lake'], '/communities/crescent/': ['Crescent', 'Honey Creek'], '/communities/logan/': ['Logan'], '/communities/malvern/': ['Malvern'], '/communities/omaha-metro/': ['Omaha', 'Elkhorn', 'Papillion', 'La Vista', 'Gretna', 'Bellevue'], '/acreages/': ['acre']
};
const YT_CSS = '<style>.ytg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(18px,2.6vw,30px);margin-top:30px}.ytg .yt{position:relative;aspect-ratio:16/9;background:#0B1B2B center/cover no-repeat;border:0;padding:0;cursor:pointer;display:block;width:100%}.ytg .yt::after{content:"";position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:rgba(11,27,43,.78) url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath fill=%27%23fff%27 d=%27M8 5v14l11-7z%27/%3E%3C/svg%3E") center/28px no-repeat}.ytg iframe{width:100%;aspect-ratio:16/9;border:0;display:block}.ytg h3{font-size:19px;line-height:1.25;margin-top:12px}@media(max-width:860px){.ytg{grid-template-columns:1fr}}</style>';
const YT_JS = "<script>document.addEventListener('click',function(e){var y=e.target.closest&&e.target.closest('.yt[data-yt]');if(!y||y.dataset.done)return;y.dataset.done=1;var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+y.getAttribute('data-yt')+'?autoplay=1&rel=0';f.allow='accelerometer; autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;y.replaceWith(f);});</script>";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname, slash = p.endsWith('/') ? p : p + '/', t = today();
    for (const [src, dst, code] of REDIRECTS) {
      const hit = src.endsWith('*') ? p.startsWith(src.slice(0, -1)) : (p === src || slash === src);
      if (hit) return Response.redirect(new URL(dst, url).toString(), code);
    }
    if (SCHED[slash] && SCHED[slash] > t) {
      const nf = await env.ASSETS.fetch(new Request(new URL('/__not-found__/', url), request));
      return new Response(nf.body, { status: 404, headers: nf.headers });
    }
    const res = await env.ASSETS.fetch(request);
    const type = res.headers.get('content-type') || '';
    if (type.includes('text/html')) {
      let rw = new HTMLRewriter().on('[data-pub]', { element(el) { if (el.getAttribute('data-pub') > t) el.remove(); } });
      const towns = TOWN_VIDS[slash];
      if (towns) {
        const all = (await Promise.all(Object.values(CHANNELS).map(channelVideos))).flat();
        const seen = {}; const hits = all.filter(v => !seen[v[0]] && (seen[v[0]] = 1) && towns.some(t => v[1].toLowerCase().includes(t.toLowerCase()))).slice(0, 6);
        if (hits.length) {
          const place = towns[0] === 'acre' ? 'acreage' : towns[0];
          const sec = YT_CSS + `<section class="band" id="videos"><div class="wrap"><div class="label"><span class="dot"></span>Watch</div><h2 style="margin-top:14px">${esc(place === 'acreage' ? 'Acreage' : place)} home tours from our team</h2><div class="ytg">${hits.map(vidCard).join('')}</div></div></section>` + YT_JS;
          rw = rw.on('footer', { element(el) { el.before(sec, { html: true }); } });
        }
        return rw.transform(res);
      }
      if (p.startsWith('/agents/')) {
        const rows = await liveRows(); const cache = {};
        const ch = {}; for (const [name, id] of Object.entries(CHANNELS)) if (p.startsWith('/agents/' + name.toLowerCase().replace(/[^a-z]+/g, '-'))) ch[name] = await channelVideos(id);
        const get = n => {
          if (cache[n]) return cache[n];
          const live = agentLive(rows, n), pinned = live.vidIds || [], feed = (ch[n] || []).filter(v => !pinned.includes(v[0]));
          const extra = feed.slice(0, Math.max(0, 6 - pinned.length)).map(vidCard).join('');
          live.videos = (live.videos || '') + extra; return (cache[n] = live);
        };
        const slug = (p.split('/')[2] || ''); const stats = await statRows(); const fc = {};
        rw = applyFields(rw, sl => (fc[sl] = fc[sl] || agentFields(rows, sl)), slug, stats);
        rw = rw.on('[data-live]', { element(el) { const v = get(el.getAttribute('data-agent') || '')[el.getAttribute('data-live')]; if (v) el.setInnerContent(v, { html: true }); } })
               .on('[data-live-sec]', { element(el) { if (get(el.getAttribute('data-agent') || '')[el.getAttribute('data-live-sec')]) el.removeAttribute('hidden'); } });
        const out = rw.transform(res); const h = new Headers(out.headers); h.set('cache-control', 'public, max-age=60');
        return new Response(out.body, { status: out.status, headers: h });
      }
      if (p === '/' || p === '/index.html') {
        const rows = await liveRows(); const fc = {};
        if (rows.length) rw = applyFields(rw, sl => (fc[sl] = fc[sl] || agentFields(rows, sl)), '', {});
      }
      return rw.transform(res);
    }
    if (/(\/sitemap\.xml|\/llms\.txt|\/feed\.xml)$/.test(p) && res.ok) {
      const body = (await res.text()).split('\n').map(line => {
        const m = line.match(MARK);
        if (!m) return line;
        return m[1] > t ? null : line.replace(MARK, '');
      }).filter(l => l !== null).join('\n');
      const h = new Headers(res.headers); h.delete('content-length');
      return new Response(body, { status: res.status, headers: h });
    }
    return res;
  }
};
