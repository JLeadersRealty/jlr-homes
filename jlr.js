/* J. Leaders Realty listing sites: shared tracking + lead forms.
   Every listing page loads this one file, so IDs only ever change here. */
(function () {
  var CFG = window.JLR_CONFIG = {
    ga4: 'G-0Q0RWN3NFC',             // Google Analytics 4 measurement ID, e.g. G-XXXXXXX
    metaPixel: '2822795091494139', // Meta Pixel ("JLR Listing Websites" dataset)
    fubPixel: 'WT-OIINTZCR', // Follow Up Boss Pixel ID (FUB Admin → Integrations → Pixel). Its form capture turns form fills into FUB leads.
    leadsEndpoint: 'https://jlr-leads.jamieleare.workers.dev/',     // Cloudflare Worker URL that sends form leads to FUB
    turnstileSiteKey: ''   // Cloudflare Turnstile site key (spam check)
  };

  function load(src, attrs) {
    var s = document.createElement('script'); s.async = true; s.src = src;
    for (var k in (attrs || {})) s.setAttribute(k, attrs[k]);
    document.head.appendChild(s); return s;
  }

  /* ---------- Google Analytics 4 ---------- */
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };
  if (CFG.ga4) {
    load('https://www.googletagmanager.com/gtag/js?id=' + CFG.ga4);
    gtag('js', new Date()); gtag('config', CFG.ga4);
  }

  /* ---------- Meta Pixel ---------- */
  if (CFG.metaPixel) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', CFG.metaPixel); fbq('track', 'PageView');
  }

  /* ---------- Follow Up Boss Pixel ---------- */
  if (CFG.fubPixel) {
    (function (w, i, d, g, e, t) { w['WidgetTrackerObject'] = g; (w[g] = w[g] || function () { (w[g].q = w[g].q || []).push(arguments); }), (w[g].ds = 1 * new Date());
      (e = 'script'), (t = d.createElement(e)), (e = d.getElementsByTagName(e)[0]); t.async = 1; t.src = i; e.parentNode.insertBefore(t, e); })(window, 'https://widgetbe.com/agent', document, 'widgetTracker');
    window.widgetTracker('create', CFG.fubPixel); window.widgetTracker('send', 'pageview');
  }

  /* ---------- Listing traffic for seller reports (our own, no cookies) ----------
     Sends a tiny beacon to the jlr-leads Worker: which listing, what happened, where the visit came from
     (ad, Google, QR piece, text link...) and phone vs computer. Cloudflare adds the approximate city.
     No names, emails or IP addresses are stored. Weekly report: "Listing traffic report" GitHub action. */
  var SLUG = (function () {
    var b = document.getElementById('jlr-leads'), s = b && b.dataset.slug;
    if (!s && location.hostname === 'homes.jleadersrealty.org') { var p = location.pathname.split('/')[1]; if (/^\d/.test(p)) s = p; }
    return s || '';
  })();
  var VISIT = (function () {
    var q = new URLSearchParams(location.search), src = (q.get('utm_source') || '').toLowerCase(), r = '';
    try { r = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (!src) {
      src = /facebook|fb\.|messenger/.test(r) ? 'facebook' : /instagram/.test(r) ? 'instagram' : /google/.test(r) ? 'google'
        : /bing|duckduckgo|yahoo/.test(r) ? 'other-search' : /zillow/.test(r) ? 'zillow' : /realtor\.com/.test(r) ? 'realtor.com'
        : /tiktok/.test(r) ? 'tiktok' : /youtube/.test(r) ? 'youtube' : /jleadersrealty\.org$/.test(r) ? 'jlr-website'
        : /chatgpt|openai|perplexity|claude|gemini|copilot/.test(r) ? 'ai-search' : r ? 'other-site' : 'direct-or-text';
      try { var keep = sessionStorage.getItem('jlr_src'); if (keep && (src === 'direct-or-text' || src === 'jlr-website')) src = keep; } catch (e) {}
    }
    try { sessionStorage.setItem('jlr_src', src); } catch (e) {}
    var w = Math.min(screen.width, screen.height), dev = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'phone' : (w < 1000 && 'ontouchstart' in window) ? 'tablet' : 'computer';
    var vid = '', fresh = 0;
    try { vid = localStorage.getItem('jlr_vid'); if (!vid) { vid = Math.random().toString(36).slice(2, 12); localStorage.setItem('jlr_vid', vid); fresh = 1; } } catch (e) {}
    return { r: src, d: dev, v: vid, n: fresh };
  })();
  var BEACON = CFG.leadsEndpoint ? CFG.leadsEndpoint.replace(/\/$/, '') + '/t' : '';
  var sent = {};
  function beacon(ev, extra, once) {
    if (!SLUG || !BEACON || /^test/i.test(SLUG)) return;
    if (once) { if (sent[ev + extra]) return; sent[ev + extra] = 1; }
    var body = JSON.stringify({ s: SLUG, e: ev, x: extra || '', r: VISIT.r, d: VISIT.d, v: VISIT.v, n: ev === 'view' ? VISIT.n : 0 });
    try { if (navigator.sendBeacon && navigator.sendBeacon(BEACON, body)) return; } catch (e) {}
    try { fetch(BEACON, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' }); } catch (e) {}
  }
  window.JLR_beacon = beacon;
  beacon('view');
  setTimeout(function () { if (document.visibilityState === 'visible') beacon('engaged_30s', '', true); }, 30000);
  var BEACON_EVENTS = { click_call: 1, click_text: 1, click_email: 1, generate_lead: 1, video_play: 1, photo_open: 1, share: 1, directions: 1 };

  function track(name, params) {
    try { gtag('event', name, params || {}); } catch (e) {}
    try { if (window.fbq) fbq('trackCustom', name, params || {}); } catch (e) {}
    if (BEACON_EVENTS[name]) beacon(name, (params && (params.form || params.piece)) || '', name !== 'generate_lead');
    if (name === 'scroll_depth' && params && params.percent === 100) beacon('scrolled_all', '', true);
  }
  window.JLR_track = track;

  /* ---------- Click tracking: call / text / email / scroll depth ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href');
    if (h.indexOf('tel:') === 0) { track('click_call', { link: h }); if (window.fbq) fbq('track', 'Contact'); }
    else if (h.indexOf('sms:') === 0) { track('click_text', { link: h }); if (window.fbq) fbq('track', 'Contact'); }
    else if (h.indexOf('mailto:') === 0) track('click_email', { link: h });
    else if (/maps\.(google|apple)\.com|goo\.gl\/maps|maps\.app/.test(h)) track('directions', {});
    else if (/\.(jpe?g|png|webp)(\?|$)/i.test(h)) track('photo_open', {});
  });
  /* Photo gallery: the listing photos are a swipe strip, not links, so count a visitor as "looked through the photos"
     once they swipe past the first photo or tap one. Counted once per visit. */
  var galSeen = false;
  function galOpen() { if (!galSeen) { galSeen = true; track('photo_open', {}); } }
  document.addEventListener('scroll', function (e) {
    if (galSeen) return;
    var g = e.target; if (!g || !g.classList || !g.classList.contains('gal')) return;
    var f = g.querySelector('figure'); if (f && g.scrollLeft > f.offsetWidth * 0.5) galOpen();
  }, true);
  document.addEventListener('click', function (e) {
    if (e.target && e.target.tagName === 'IMG' && e.target.closest && e.target.closest('.gal')) galOpen();
  });
  document.addEventListener('play', function (e) {          // tour/walkthrough videos (not the scroll-driven hero clip)
    if (e.target && e.target.tagName === 'VIDEO' && e.target.id !== 'jlrlHeroVid') track('video_play', {});
  }, true);
  addEventListener('blur', function () {                     // YouTube/Vimeo tours are iframes: a tap into one moves focus to it
    setTimeout(function () {
      var f = document.activeElement;
      if (f && f.tagName === 'IFRAME' && /youtube|vimeo/.test(f.src)) { if (!f.closest('.jlr-tour')) track('video_play', {}); }
      else if (f && f.tagName === 'IFRAME' && /maps/.test(f.src)) track('directions', {});
    }, 0);
  });
  var marks = [25, 50, 75, 100], hit = {};
  window.addEventListener('scroll', function () {
    var d = document.documentElement, p = Math.round((d.scrollTop + innerHeight) / d.scrollHeight * 100);
    marks.forEach(function (m) { if (p >= m && !hit[m]) { hit[m] = 1; track('scroll_depth', { percent: m }); } });
  }, { passive: true });

  /* ---------- Listing-agent contact bar (replaces FUB's bar, which shows whoever a contact is assigned to) ---------- */
  function agentBar() {
    var box = document.getElementById('jlr-leads'); if (!box || !box.dataset.agent) return;
    var D = box.dataset, css = document.createElement('style');
    css.textContent =
      'body>iframe:not([src]){display:none!important}' +
      '.jlr-bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:50;background:#0B1B2B;color:#fff;border-radius:12px;padding:10px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);font:500 14px/1.3 Inter,Helvetica,Arial,sans-serif;transform:translateY(140%);transition:transform .3s}' +
      '.jlr-bar.on{transform:none}.jlr-bar .who{flex:1;min-width:0}.jlr-bar .who b{display:block;font-weight:600}.jlr-bar .who span{opacity:.75;font-size:12px}' +
      '.jlr-bar a{color:#0B1B2B;background:#fff;text-decoration:none;font-weight:600;padding:9px 12px;border-radius:8px;white-space:nowrap}' +
      '.jlr-bar a.alt{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5)}' +
      '@media(min-width:900px){.jlr-bar{left:auto;right:20px;bottom:20px;max-width:460px}}';
    document.head.appendChild(css);
    var bar = document.createElement('div'); bar.className = 'jlr-bar';
    bar.innerHTML = '<div class="who"><b>' + D.agent + '</b><span>Listing agent · ' + (D.agentPhone || '') + '</span></div>' +
      '<a href="tel:+14027738511">Call</a><a class="alt" href="sms:+1' + (String(D.agentPhone || '').replace(/\D/g, '').slice(-10) || '4023066255') + '">Text</a>';
    document.body.appendChild(bar);
    var show = function () { bar.classList.toggle('on', scrollY > innerHeight * 0.8); };
    addEventListener('scroll', show, { passive: true }); show();
    // keep FUB's injected bar hidden even if it is added later
    new MutationObserver(function () {
      document.querySelectorAll('body>iframe:not([src])').forEach(function (f) { f.style.setProperty('display', 'none', 'important'); });
    }).observe(document.body, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', agentBar); else agentBar();

  /* ---------- Hero video: iPhones only draw frames after one play() ---------- */
  function primeHero() {
    var v = document.getElementById('jlrlHeroVid'); if (!v) return;
    v.muted = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    var prime = function () {
      var p = v.play(); if (p && p.then) p.then(function () { v.pause(); }).catch(function () {});
    };
    if (v.readyState >= 1) prime(); else v.addEventListener('loadedmetadata', prime, { once: true });
    // first touch anywhere also unlocks it on stricter phones
    window.addEventListener('touchstart', prime, { once: true, passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', primeHero); else primeHero();

  /* ---------- Lead forms ---------- */
  // Calls/emails about their request come with submitting. Texting is a separate, optional, unchecked box (carrier best practice).
  var CONSENT = 'By sending this, you agree J. Leaders Realty LLC may contact you by phone and email about your request. ' +
    'You can unsubscribe from emails anytime. <a href="/privacy/">Privacy Policy &amp; SMS Terms</a>';
  var SMS = '<label class="jlr-sms" style="display:flex!important;gap:10px;align-items:flex-start;margin-top:10px;cursor:pointer;font-weight:400">' +
    '<input type="checkbox" name="sms_consent" value="yes" style="width:18px!important;height:18px;padding:0!important;margin:1px 0 0!important;flex:none;accent-color:#0B1B2B">' +
    '<span style="display:block;font-size:12px;line-height:1.45"><b>Text me too (optional).</b> I agree to receive text messages from J. Leaders Realty LLC at the number above about my request, ' +
    'property searches, listings, showings, appointments and market updates. Message frequency varies. Message and data rates may apply. ' +
    'Reply STOP to opt out or HELP for help. Consent is not a condition of any purchase or service.</span></label>';
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function validPhone(s) { var d = digits(s); return d.length === 10 || (d.length === 11 && d[0] === '1'); }
  function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim()); }
  // Where this visitor came from. Google Ads clicks arrive with Google's own IDs (gclid, gad_campaignid) instead of
  // utm labels, so we read those too and remember an ad click for 90 days on both jleadersrealty.org and homes.*.
  // The jlr-leads Worker turns this into the "Google Ads" tag + campaign name in Follow Up Boss.
  function adClick() {
    var q = new URLSearchParams(location.search), a = null;
    try {
      var id = q.get('gclid') || q.get('gbraid') || q.get('wbraid') || '', paid = q.get('utm_source') === 'google' && /^(cpc|ppc|paid)$/i.test(q.get('utm_medium') || '');
      if (id || q.get('gad_campaignid') || paid) {
        a = { c: (q.get('gad_campaignid') || '').replace(/\D/g, '').slice(0, 20), n: (q.get('utm_campaign') || '').replace(/[^\w .-]/g, '').slice(0, 60), g: id.replace(/[^\w-]/g, '').slice(0, 200), d: new Date().toLocaleDateString('en-CA') };
        document.cookie = 'jlr_gad=' + encodeURIComponent(JSON.stringify(a)) + ';max-age=7776000;path=/;SameSite=Lax' + (/(^|\.)jleadersrealty\.org$/.test(location.hostname) ? ';domain=.jleadersrealty.org;Secure' : '');
        return a;
      }
      var m = document.cookie.match(/(?:^|; )jlr_gad=([^;]+)/);
      if (m) a = JSON.parse(decodeURIComponent(m[1]));
    } catch (e) {}
    return a;
  }
  function utm() {
    var q = new URLSearchParams(location.search), o = {};
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { if (q.get(k)) o[k] = q.get(k); });
    try { if (Object.keys(o).length) sessionStorage.setItem('jlr_utm', JSON.stringify(o)); else o = JSON.parse(sessionStorage.getItem('jlr_utm') || '{}'); } catch (e) {}
    var a = adClick(); if (a) o.google_ad = a;
    return o;
  }
  utm();
  window.JLR_utm = utm;

  // Home-value form: Zillow-style instant estimate (from the jlr-leads Worker) + what happens next.
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function facts(h) { return [h.beds && h.beds + ' bd', h.baths && h.baths + ' ba', h.sqft && Number(h.sqft).toLocaleString('en-US') + ' sq ft'].filter(Boolean).join(' · '); }
  var FINE = '<p class="jlr-fine">This is an automated estimate, not an appraisal or a market analysis by a licensed agent. It\'s based on public records and nearby listings, ' +
    'can miss updates, condition and land, and isn\'t a guarantee of what your home will sell for. The most accurate number comes from someone seeing the home in person. ' +
    'Questions? Call or text <a href="tel:+14027738511">402.773.8511</a>.</p>';
  // Automated estimates miss badly on acreages and rural homes (tested 11/18: an $800K Persia acreage showed $422K).
  // Never show a number when: the home isn't found in records, the lot is over ~1 acre, or it's an Iowa rural address
  // (5-digit house number or a 100th+ numbered road). Those go to a hand-built range from a local agent.
  function trustEstimate(est, data) {
    var h = est.home || {};
    if (!h.sqft && !h.beds) return false;
    var lot = Number(h.lotSize || h.lotSqft || h.lot || 0);
    if (lot > 43560) return false;
    var addr = String(data.property_address || h.address || '').trim();
    var ia = String(data.property_state || h.state || 'IA').toUpperCase() === 'IA';
    if (ia && /^\d{5,}\b/.test(addr)) return false;
    var road = addr.match(/\b(\d{3,})(st|nd|rd|th)\b/i);
    if (ia && road && Number(road[1]) >= 100) return false;
    return true;
  }
  function valueResult(D, data, est) {
    var first = esc(String(data.name || '').trim().split(/\s+/)[0]);
    var who = D.agent ? esc(String(D.agent).split(' ')[0]) : 'Jamie';
    var how = data.email ? 'email' : 'text';
    var full = esc([data.property_address, data.property_city, data.property_state].filter(Boolean).join(', '));
    if (est && !trustEstimate(est, data)) est = null;   // acreage / rural / home not found: hand-built range instead
    if (!est) {
      return '<div class="jlr-value"><p class="jlr-done">Thanks' + (first ? ', ' + first : '') + '. We looked up <b>' + full + '</b>, but we\'re not showing an instant number for this one.</p>' +
        '<p class="jlr-next"><b>Why no number?</b> Online estimates work best where lots of similar homes have sold recently. Acreages, rural homes, small towns and one-of-a-kind houses usually don\'t have enough true matches nearby, so the computer\'s range comes back too wide to trust. ' +
        'Rather than show you a number that could be way off, ' + who + ' will put together your estimated value range by hand and ' + how + ' it to you within 1 business day.</p>' +
        '<p class="jlr-fine">Questions sooner? Call or text <a href="tel:+14027738511">402.773.8511</a>.</p></div>';
    }
    var h = est.home || {}, comps = (est.comps || []).map(function (c) {
      var st = /active/i.test(c.status) && !/inactive/i.test(c.status) ? 'For sale' : 'Recently listed';
      return '<li><div><b>' + money(c.price) + '</b><span>' + esc(c.address) + '</span><span>' + esc(facts(c)) + '</span></div><em>' + st +
        (c.miles != null ? '<br>' + Number(c.miles).toFixed(1) + ' mi' : '') + '</em></li>';
    }).join('');
    return '<div class="jlr-value"><p class="jlr-est-l">Estimated value' + (first ? ' for ' + first : '') + '</p>' +
      '<p class="jlr-est">' + money(est.price) + '</p>' +
      '<div class="jlr-rng"><span>' + money(est.low) + '</span><i></i><span>' + money(est.high) + '</span></div>' +
      '<p class="jlr-home"><b>' + esc(h.address || full) + '</b><br>' + esc(facts(h)) + (h.year ? ' · Built ' + esc(h.year) : '') +
      '<br><small>Details wrong or recently updated? ' + who + ' will factor that in.</small></p>' +
      (comps ? '<p class="jlr-snap-h">Nearby homes used for this estimate</p><ul class="jlr-comps">' + comps + '</ul>' : '') +
      '<p class="jlr-next"><b>What\'s next:</b> ' + who + ' will ' + how + ' you within 1 business day with a closer look based on recent local sales. No pressure, no obligation.</p>' +
      FINE + '</div>';
  }
  function snapCss() {
    var st = document.createElement('style');
    st.textContent = '.jlr-est-l{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#6b6e73;margin:0}' +
      '.jlr-est{font-family:"DM Serif Display",Georgia,serif;font-size:clamp(40px,8vw,56px);line-height:1.05;color:#0B1B2B;margin:4px 0 12px}' +
      '.jlr-rng{display:flex;align-items:center;gap:10px;font-size:14px;color:#2B2D31;margin-bottom:16px}.jlr-rng i{flex:1;height:6px;border-radius:3px;background:linear-gradient(90deg,#d6d3cd,#0B1B2B 50%,#d6d3cd)}' +
      '.jlr-home{font-size:15px;line-height:1.5;margin:0 0 6px}.jlr-home small{color:#6b6e73;font-size:12px}' +
      '.jlr-snap-h{font-weight:600;margin:20px 0 8px}.jlr-comps{list-style:none;margin:0;padding:0;border-top:1px solid #e7e5e1}' +
      '.jlr-comps li{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #e7e5e1;font-size:14px}' +
      '.jlr-comps b{display:block;font-size:16px}.jlr-comps span{display:block;color:#6b6e73;font-size:13px}.jlr-comps em{font-style:normal;font-size:12px;color:#6b6e73;text-align:right;white-space:nowrap}' +
      '.jlr-next{margin:18px 0 0;font-size:15px}.jlr-fine{font-size:12px;color:#6b6e73;margin:14px 0 0;line-height:1.5}' +
      '.jlr-addr2{display:grid;gap:12px;grid-template-columns:2fr 1fr 1fr}@media(max-width:559px){.jlr-addr2{grid-template-columns:1fr 1fr}.jlr-addr2 label:first-child{grid-column:1/-1}}' +
      '.jlr-addr2 select{font:inherit;font-size:16px;padding:12px 10px;border:1px solid #d6d3cd;border-radius:6px;background:#fff;width:100%}';
    document.head.appendChild(st);
  }
  // Older pages only have a street field: add City / State / ZIP so the estimate can find the home.
  function addrFields(f) {
    var pa = f.querySelector('[name=property_address]'); if (!pa || f.querySelector('[name=property_city]')) return;
    pa.closest('label').firstChild.textContent = 'Street address';
    var row = document.createElement('div'); row.className = 'jlr-addr2';
    row.innerHTML = '<label>City<input name="property_city" autocomplete="address-level2" required></label>' +
      '<label>State<select name="property_state" autocomplete="address-level1"><option>IA</option><option>NE</option></select></label>' +
      '<label>ZIP<input name="property_zip" inputmode="numeric" autocomplete="postal-code" maxlength="5" required></label>';
    pa.closest('label').after(row);
  }

  function initForms() {
    var box = document.getElementById('jlr-leads'); if (!box) return; snapCss();
    if (CFG.leadsEndpoint) {   // Worker mode: our script sends the lead, so stop the Pixel from capturing it twice
      addEventListener('submit', function (e) { if (box.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); e.target.dispatchEvent(new CustomEvent('jlr-submit')); } }, true);
    }
    var pixelMode = !CFG.leadsEndpoint && !!CFG.fubPixel;     // no Worker yet: the FUB Pixel captures the form fill
    if (!CFG.leadsEndpoint && !pixelMode) { box.hidden = true; return; }
    box.hidden = false;
    if (CFG.turnstileSiteKey) load('https://challenges.cloudflare.com/turnstile/v0/api.js');

    var tabs = box.querySelectorAll('[data-tab]'), panes = box.querySelectorAll('.wrap > form[data-form]');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t); });
        panes.forEach(function (f) { f.hidden = f.getAttribute('data-form') !== t.getAttribute('data-tab'); });
      });
    });

    box.querySelectorAll('form[data-form]').forEach(function (f) {
      // Phone and email are each optional, but we need at least one real way to reach them
      f.querySelectorAll('[name=phone],[name=email]').forEach(function (i) { i.required = false; });
      addrFields(f);
      var ph = f.querySelector('[name=phone]'), em = f.querySelector('[name=email]');
      if (ph) ph.closest('label').firstChild.textContent = 'Phone';
      if (em) em.closest('label').firstChild.textContent = 'Email';
      var c = f.querySelector('.consent'); if (c) c.innerHTML = CONSENT + SMS;
      else { c = document.createElement('p'); c.className = 'consent'; c.innerHTML = CONSENT + SMS; f.querySelector('.jlr-submit').before(c); }
      if (f.getAttribute('data-form') === 'text_signup') {   // the whole point of this form is texting: phone + box required
        var sb = f.querySelector('[name=sms_consent]'); sb.required = true;
        sb.nextSibling.querySelector('b').textContent = 'Yes, text me (required to sign up).';
        if (ph) { ph.required = true; ph.closest('label').firstChild.textContent = 'Mobile number'; }
      }
      if (CFG.turnstileSiteKey) {
        var w = document.createElement('div'); w.className = 'cf-turnstile';
        w.setAttribute('data-sitekey', CFG.turnstileSiteKey); w.setAttribute('data-size', 'flexible');
        f.querySelector('.jlr-submit').before(w);
      }
      // Summary line the FUB Pixel can pick up as the lead's message (says which home and what they want)
      if (!f.querySelector('[name=message]')) {
        var hm = document.createElement('input'); hm.type = 'hidden'; hm.name = 'message'; f.appendChild(hm);
        var label = { showing: 'Showing request', alerts: 'Price/status alerts', home_value: 'Home value request', text_signup: 'Text updates sign-up' }[f.getAttribute('data-form')] || 'Inquiry';
        var sync = function () {
          var D = box.dataset, w = f.querySelector('[name=when]'), pa = f.querySelector('[name=property_address]');
          hm.value = label + (D.address ? ' from the ' + D.address + ', ' + D.city + ' listing site' : ' from the JLR website') +
            (w && w.value ? '. Best time: ' + w.value : '') + (pa && pa.value ? '. Their home: ' + pa.value : '') + '. ' + location.href;
        };
        f.addEventListener('input', sync); sync();
      }
      f.addEventListener(CFG.leadsEndpoint ? 'jlr-submit' : 'submit', function (e) {
        if (e.preventDefault) e.preventDefault();
        var btn = f.querySelector('button[type=submit]'), msg = f.querySelector('.jlr-msg');
        var data = Object.fromEntries(new FormData(f).entries());
        if (data.website) return;                            // honeypot
        msg.textContent = '';
        var okPhone = validPhone(data.phone), okEmail = validEmail(data.email);
        if (data.phone && !okPhone) { msg.textContent = 'That phone number doesn\'t look right. Please use a 10-digit number.'; ph && ph.focus(); return; }
        if (data.email && !okEmail) { msg.textContent = 'That email doesn\'t look right. Please double-check it.'; em && em.focus(); return; }
        if (f.getAttribute('data-form') === 'text_signup' && (!okPhone || data.sms_consent !== 'yes')) { msg.textContent = 'To get texts, add your mobile number and check the box.'; return; }
        if (!okPhone && !okEmail) { msg.textContent = 'Please give us a phone number or email so we can get back to you.'; (ph || em).focus(); return; }
        data.form = f.getAttribute('data-form');
        data.listing = Object.assign({}, box.dataset);                           // slug, address, city, state, zip, mls, price
        data.page = location.href; data.utm = utm();
        btn.disabled = true; btn.textContent = data.form === 'home_value' ? 'Looking up your home…' : 'Sending…';
        var send = pixelMode
          ? new Promise(function (ok) { setTimeout(function () { ok({ ok: true }); }, 1500); })   // give the Pixel time to send
          : fetch(CFG.leadsEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
            .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw j; return j; }); });
        send.then(function (res) {
            f.innerHTML = data.form === 'home_value' ? valueResult(box.dataset, data, res && res.estimate)
              : data.form === 'text_signup' ? '<p class="jlr-done">You\'re in! Texts will come from <b>402.773.8511</b>. Reply STOP anytime to opt out, or HELP for help.</p>'
              : '<p class="jlr-done">Got it, thank you. We\'ll be in touch shortly. Need us sooner? Call or text <a href="tel:+14027738511">402.773.8511</a>.</p>';
            track('generate_lead', { form: data.form, listing: data.listing.slug });
            if (window.fbq) fbq('track', 'Lead', { content_name: data.listing.slug });
          })
          .catch(function () {
            btn.disabled = false; btn.textContent = 'Try again';
            msg.textContent = 'That didn\'t go through. Please call 402.773.8511 or text 402.306.6255 and we\'ll get you taken care of.';
          });
      });
    });
  }
  /* ---------- "Watch the Video Tour" button: plays the full tour full-screen over the page ----------
     Any link with data-tour opens the page's YouTube/Vimeo tour in a pop-up player. No tour on the page = the button hides itself. */
  function initTour() {
    var links = document.querySelectorAll('[data-tour]'); if (!links.length) return;
    var f = document.querySelector('iframe[src*="youtube"],iframe[src*="vimeo"]');
    if (!f) { links.forEach(function (a) { a.hidden = true; a.style.display = 'none'; }); return; }
    var css = document.createElement('style');
    css.textContent = '.jlr-tour{position:fixed;inset:0;z-index:100;background:rgba(5,10,16,.94);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.jlr-tour[hidden]{display:none}.jlr-tour .box{position:relative;width:min(1100px,100%,calc((100vh - 90px) * 16 / 9));aspect-ratio:16/9;background:#000;border-radius:6px;overflow:hidden}' +
      '.jlr-tour .box.tall{aspect-ratio:9/16;width:min(420px,100%,calc((100vh - 90px) * 9 / 16))}' +
      '.jlr-tour iframe{position:absolute;inset:0;width:100%;height:100%;border:0}' +
      '.jlr-tour .x{position:absolute;top:max(12px,env(safe-area-inset-top));right:14px;background:none;border:0;color:#fff;font:300 40px/1 Inter,Arial,sans-serif;cursor:pointer;padding:6px 10px}' +
      '.jlr-tour .x:focus-visible{outline:2px solid #D4A017}';
    document.head.appendChild(css);
    var m = document.createElement('div'); m.className = 'jlr-tour'; m.hidden = true;
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Video tour');
    m.innerHTML = '<button class="x" aria-label="Close the video">&times;</button><div class="box"></div>';
    document.body.appendChild(m);
    var box = m.querySelector('.box'), last = null;
    function close() { m.hidden = true; box.innerHTML = ''; document.documentElement.style.overflow = ''; if (last) last.focus(); }
    m.addEventListener('click', function (e) { if (e.target === m || e.target.classList.contains('x')) close(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.hidden) close(); });
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault(); last = a;
        var src = f.src + (f.src.indexOf('?') < 0 ? '?' : '&') + 'autoplay=1&rel=0&playsinline=1';
        box.classList.toggle('tall', f.offsetHeight > f.offsetWidth);   // YouTube Shorts / vertical tours
        box.innerHTML = '<iframe src="' + src + '" title="' + (f.title || 'Video tour') + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
        m.hidden = false; document.documentElement.style.overflow = 'hidden'; m.querySelector('.x').focus();
        track('video_play', { piece: 'hero-button' });
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTour); else initTour();

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initForms); else initForms();
})();
